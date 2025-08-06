import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { DndContext, closestCenter, useDraggable, useDroppable, DragOverlay } from "@dnd-kit/core";
import CondicionesGenerales from "./CondicionesGenerales";
import LeyendaCursos from "../layout/LeyendaCursos";
import Header from "../layout/Header";
import Sidebar from "../layout/Sidebar";
import AsignaturaForm from "./AsignaturaForm";
import { getMalla, crearNuevoArchivo, saveFile, executeNSGA2 } from "../../services/PlanificadorService";
import { getDisabledSidebarItems } from "../../services/SidebarRules";
import { getTipoAsignaturaLabel } from "../../services/tipoAsignatura";
import EditIcon from "../../assets/planificador/pencil.svg";
import DeleteIcon from "../../assets/planificador/cross.svg";
import agregarIcon from "../../assets/planificador/add-circle.svg";
import "../../styles/planificador/Previsualizacion.css";

export default function PrevisualizacionView() {
  // Nombre del archivo 
  const location = useLocation();
  const nombreArchivo = location.state?.nombreArchivo;
  // Barra lateral
  const [sidebarOpen, setSidebarOpen] = useState(true);
  // Estados para cursos, prerrequisitos y parámetros
  const [cursos, setCursos] = useState([]);
  const [prerrequisitos, setPrerrequisitos] = useState([]);
  // Condiciones generales
  const [totalPeriodos, setTotalPeriodos] = useState();
  const [nombreCarrera, setNombreCarrera] = useState("");
  // Condiciones originales
  const [originalTotalPeriodos, setOriginalTotalPeriodos] = useState(0);
  const [originalNombreCarrera, setOriginalNombreCarrera] = useState("Malla Curricular");
  // Curso drag and drop
  const [activeCurso, setActiveCurso] = useState(null);
  // Editar asignatura
  const [editando, setEditando] = useState(false);
  const [cursoEditando, setCursoEditando] = useState(null);
  // Agregar nueva asignatura
  const [agregandoNueva, setAgregandoNueva] = useState(false);
  // Navigate
  const navigate = useNavigate();
  const disabledSidebarItems = getDisabledSidebarItems(location.pathname);

  useEffect(() => {
    setEditando(location.pathname === "/planificador-manual");
  }, [location.pathname]);

  // === Carga de datos ===
  useEffect(() => {
    // Carga de la malla
    if (nombreArchivo) {
      getMalla(nombreArchivo)
        .then((data) => {
          setCursos(data.cursos);
          setPrerrequisitos(data.prerrequisitos);
          const total = data.parametros.find(p => p.parametro === "periodos");
          if (total && total.valor) {
            setTotalPeriodos(parseInt(total.valor));
            setOriginalTotalPeriodos(parseInt(total.valor));
          }
          const carrera = data.parametros.find(p => p.parametro === "plan");
          if (carrera && carrera.valor) {
            setNombreCarrera(carrera.valor);
            setOriginalNombreCarrera(carrera.valor);
          }
        })
        .catch((err) => console.error("Error cargando malla:", err));
    }
  }, [nombreArchivo]);

  // === Label de tipo de asignatura ===
  const tiposAsigMap = new Map();
  cursos.forEach(curso => {
    const [label, tag] = getTipoAsignaturaLabel(curso.tipo);
    if (label && tag && !tiposAsigMap.has(tag)) {
      tiposAsigMap.set(tag, label);
    }
  });
  const tiposAsig = Array.from(tiposAsigMap, ([tag, label]) => ({ label, tag }));

  // === Procesamiento de cursos ===
  const niveles = Array.from({ length: totalPeriodos }, (_, i) => i + 1);
  const sinNivel = cursos.filter((c) => !c.periodo);
  const maxCursosPorNivel = Math.max(
    ...niveles.map((nivel) => cursos.filter((c) => c.periodo === nivel).length),
    0
  );
  const filasPorNivel = maxCursosPorNivel + 1;

  // === Drag and Drop ===
  function handleDragStart(event) {
    const { active } = event;
    const curso = cursos.find((c) => c.codigo === active.id);
    setActiveCurso(curso);
  }

  function handleDragEnd(event) {
    const { active, over } = event;
    setActiveCurso(null);
    if (!over) return;
    const destino = over.id;
    console.log(destino);
    const nuevoPeriodo = destino === "sin-nivel"
      ? null
      : destino.startsWith("drop-")
        ? parseInt(destino.split("-")[1])
        : parseInt(destino);

    const cursoMovido = cursos.find((c) => c.codigo === active.id);
    if (!cursoMovido) return;
    if (nuevoPeriodo !== null) {
      // Valida si el curso es prerrequisito de otro
      const dependencias = prerrequisitos.filter(
        (r) => r.prerrequisito === cursoMovido.codigo
      );
      for (const dep of dependencias) {
        const cursoDependiente = cursos.find((c) => c.codigo === dep.curso);
        if (cursoDependiente && cursoDependiente.periodo !== null) {
          if (nuevoPeriodo >= parseInt(cursoDependiente.periodo)) {
            Swal.fire({
              icon: "error",
              title: "Movimiento inválido",
              text: `La asignatura "${cursoMovido.nombre}" es prerrequisito de "${cursoDependiente.nombre}" y no puede estar en el mismo o un semestre posterior.`,
              confirmButtonColor: "#00A9A3"
            });
            return;
          }
        }
      }
      // Valida si el curso tiene prerrequisitos 
      const requisitos = prerrequisitos.filter(
        (r) => r.codigo === cursoMovido.codigo
      );
      for (const req of requisitos) {
        const cursoRequisito = cursos.find((c) => c.codigo === req.prerrequisito);
        if (cursoRequisito && cursoRequisito.periodo !== null) {
          if (nuevoPeriodo <= cursoRequisito.periodo) {
            Swal.fire({
              icon: "error",
              title: "Movimiento inválido",
              text: `La asignatura "${cursoMovido.nombre}" depende de "${cursoRequisito.nombre}", que se encuentra en el mismo o un semestre posterior.`,
              confirmButtonColor: "#00A9A3"
            });
            return;
          }
        }
      }

      // Valida profundidad mínima según trayectoria
      const profundidadMinima = calcularProfundidad(cursoMovido.codigo, prerrequisitos);
      if (nuevoPeriodo < profundidadMinima) {
        Swal.fire({
          icon: "error",
          title: "Nivel insuficiente",
          text: `La asignatura "${cursoMovido.codigo}" requiere estar al menos en el nivel ${profundidadMinima} debido a su trayectoria de prerrequisitos.`,
          confirmButtonColor: "#00A9A3"
        });
        return;
      }
    }

    // Valida trayectoria hacia adelante
    const profundidadHacia = calcularProfundidadHacia(cursoMovido.codigo, prerrequisitos);
    const maxNivelPermitido = totalPeriodos - (profundidadHacia - 1);

    if (nuevoPeriodo !== null && nuevoPeriodo > maxNivelPermitido) {
      Swal.fire({
        icon: "error",
        title: "Ubicación demasiado tardía",
        text: `La asignatura "${cursoMovido.nombre}" tiene una trayectoria de ${profundidadHacia} cursos posteriores y no puede estar ubicada más allá del semestre ${maxNivelPermitido}.`,
        confirmButtonColor: "#00A9A3"
      });
      return;
    }

    // Actualiza el curso con el nuevo periodo
    setCursos((prev) =>
      prev.map((curso) =>
        curso.codigo === active.id
          ? { ...curso, periodo: nuevoPeriodo }
          : curso
      )
    );
  }

  function calcularProfundidad(cursoCodigo, prerrequisitos, memo = {}) {
    if (memo[cursoCodigo] !== undefined) return memo[cursoCodigo];
    const prereqs = prerrequisitos
      .filter((r) => r.curso === cursoCodigo)
      .map((r) => r.prerrequisito);
    if (prereqs.length === 0) {
      memo[cursoCodigo] = 1;
      return 1;
    }
    let maxProfundidad = 0;
    for (const prereq of prereqs) {
      const profundidad = calcularProfundidad(prereq, prerrequisitos, memo);
      if (profundidad > maxProfundidad) {
        maxProfundidad = profundidad;
      }
    }
    memo[cursoCodigo] = maxProfundidad + 1;
    return memo[cursoCodigo];
  }

  function calcularProfundidadHacia(cursoCodigo, prerrequisitos, memo = {}, path = []) {
    if (memo[cursoCodigo] !== undefined) return memo[cursoCodigo];
    const posteriores = prerrequisitos
      .filter((r) => r.prerrequisito === cursoCodigo)
      .map((r) => r.curso);
    if (posteriores.length === 0) {
      memo[cursoCodigo] = 1;
      return 1;
    }
    let maxProfundidad = 0;
    for (const sig of posteriores) {
      const profundidad = calcularProfundidadHacia(sig, prerrequisitos, memo, [...path, cursoCodigo]);
      if (profundidad > maxProfundidad) {
        maxProfundidad = profundidad;
      }
    }
    memo[cursoCodigo] = maxProfundidad + 1;
    return memo[cursoCodigo];
  }

  function DroppableNivel({ nivel, filas, children }) {
    const { setNodeRef } = useDroppable({ id: nivel.toString() });
    const style = {
      display: "grid",
      gridTemplateRows: `repeat(${filas}, 1fr)`,
      gap: "0.5rem",
    };
    return (
      <div className="nivel" ref={setNodeRef}>
        <div className="nivel-titulo">Nivel {nivel}</div>
        <div className="nivel-cursos" style={style}>
          {children}
        </div>
      </div>
    );
  }

  function DroppableSinNivel({ children }) {
    const { setNodeRef } = useDroppable({ id: "sin-nivel" });
    return (
      <div className="card-planificador">
        <h3 className="planificador-title">Asignaturas sin nivel</h3>
        <p className="upload-instructions">
          Estas asignaturas no tienen un nivel asignado actualmente y deben ser ubicadas en la estructura del plan de estudios según su carga, prerrequisitos u otras restricciones.
        </p>
        <div className="asignaturas-sin-nivel-grid" ref={setNodeRef}>
          {children}
        </div>
      </div>
    );
  }

  function DroppableEspacio({ nivel, index }) {
    const id = `drop-${nivel}-${index}`;
    const { setNodeRef, isOver } = useDroppable({ id });
    return (
      <div
        ref={setNodeRef}
        className={`asignatura-vacia ${isOver ? "hover-droppable" : ""}`}
      />
    );
  }

  function DraggableAsignatura({ curso, isOverlay = false, activeId = null }) {
    const { attributes, listeners, setNodeRef, transform } = useDraggable({
      id: curso.codigo,
    });
    const isActiveDragging = !isOverlay && curso.codigo === activeId;
    const style = isOverlay
      ? { pointerEvents: "none" }
      : {
        transform: transform
          ? `translate(${transform.x}px, ${transform.y}px)`
          : undefined,
        zIndex: 1,
        position: "relative",
        visibility: isActiveDragging ? "hidden" : "visible",
      };
    let [_, claseColor] = getTipoAsignaturaLabel(curso.tipo);
    return (
      <div
        ref={isOverlay ? null : setNodeRef}
        {...(!isOverlay ? listeners : {})}
        {...(!isOverlay ? attributes : {})}
        style={style}
        className={`asignatura ${claseColor}`}
      >
        <div className="asignatura-header">
          <img
            src={EditIcon}
            alt="Editar"
            className="asignatura-icon"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              setCursoEditando(curso);
            }}
          />
          <div className="codigo">{curso.codigo}</div>
          <img
            src={DeleteIcon}
            alt="Eliminar"
            className="asignatura-icon"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              handleEliminarCurso(curso);

            }}
          />
        </div>
        <div className="asignatura-superior">
          <div className="nombre">{curso.nombre}</div>
        </div>
        <div className="detalle">{curso.creditos} SCT&nbsp;&nbsp;{curso.tel != null
          ? String(curso.tel).padStart(3, '0').split('').join('-')
          : ''}</div>
      </div>
    );
  }

  // === Cursos ===
  // Eliminar curso
  function handleEliminarCurso(curso) {
    Swal.fire({
      title: "¿Deseas eliminar esta asignatura?",
      text: curso.nombre,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#00A9A3",
      cancelButtonColor: "#d33",
      confirmButtonText: "Sí, eliminar",
      cancelButtonText: "Cancelar"
    }).then((result) => {
      if (result.isConfirmed) {
        const cursosFiltrados = cursos.filter((c) => c.codigo !== curso.codigo);
        setCursos(cursosFiltrados);
        sincronizarPrerrequisitos(cursosFiltrados);
        Swal.fire({
          icon: "success",
          title: "Asignatura eliminada",
          showConfirmButton: false,
          timer: 1000
        });
      }
    });
  }

  // Actualizar prerrequisitos
  function sincronizarPrerrequisitos(cursosActualizados) {
    const codigosActuales = cursosActualizados.map(c => c.codigo);
    console.log("Codigos actuales:", codigosActuales);
    const prerrequisitosFiltrados = prerrequisitos.filter(
      (r) => codigosActuales.includes(r.curso) && codigosActuales.includes(r.prerrequisito)
    );
    setPrerrequisitos(prerrequisitosFiltrados);
    console.log("Prerrequisitos actualizados:", prerrequisitosFiltrados);
  }

  // Guardar parámetros
  function guardarParametros() {
    setOriginalTotalPeriodos(totalPeriodos);
    setOriginalNombreCarrera(nombreCarrera);
    setEditando(false);
  }

  function cancelarEdicion() {
    setTotalPeriodos(originalTotalPeriodos);
    setNombreCarrera(originalNombreCarrera);
    setEditando(false);
  }

  // Guardar información 
  function construirParametrosActualizados() {
    return [
      { parametro: "plan", valor: nombreCarrera },
      { parametro: "periodos", valor: totalPeriodos }
    ];
  }

  async function handleGuardar() {
    const parametrosActualizados = construirParametrosActualizados();
    const cursosFormateados = cursos.map(curso => ({
      ...curso,
      codigo: String(curso.codigo)
    }));
    const prerrequisitosFormateados = prerrequisitos.map(r => ({
      curso: String(r.curso),
      prerrequisito: String(r.prerrequisito)
    }));
    const datosActualizados = {
      cursos: cursosFormateados,
      prerrequisitos: prerrequisitosFormateados,
      parametros: parametrosActualizados
    };
    // Revisar si faltan datos
    if (!nombreCarrera || !totalPeriodos) {
      await Swal.fire({
        icon: "error",
        title: "Datos incompletos",
        text: "Por favor, completa el nombre del plan de estudios y la cantidad total de semestres.",
        confirmButtonColor: "#00A9A3"
      });
      return;
    }
    // Revisar si hay cursos 
    if (cursos.length === 0) {
      await Swal.fire({
        icon: "error",
        title: "No hay asignaturas",
        text: "Por favor, agrega al menos una asignatura antes de continuar.",
        confirmButtonColor: "#00A9A3"
      });
      return;
    }
    // Revisar si hay prerrequisitos
    if (prerrequisitos.length === 0) {
      await Swal.fire({
        icon: "error",
        title: "No hay prerrequisitos",
        text: "Por favor, agrega al menos un prerrequisito antes de continuar.",
        confirmButtonColor: "#00A9A3"
      });
      return;
    }
    try {
      let archivoAUsar = nombreArchivo || crearNuevoArchivo();
      saveFile(archivoAUsar, datosActualizados);
      Swal.fire({
        title: 'Generando planificación',
        text: 'Esto puede tardar un momento.',
        allowOutsideClick: false,
        allowEscapeKey: false,
        didOpen: () => {
          Swal.showLoading();
        }
      });
      console.time();
      const response = await executeNSGA2(archivoAUsar);
      console.timeEnd();
      Swal.close();
      await Swal.fire({
        icon: "success",
        title: "Planificación realizada",
        text: "La generación de la malla curricular se ha realizado correctamente.",
        confirmButtonColor: "#00A9A3",
      });
      navigate("/planificador-resultado", { state: { resultados: response.data } });
    } catch (err) {
      Swal.close();
      await Swal.fire({
        icon: "error",
        title: "Error",
        text: err.message || "Ocurrió un problema al generar la planificación curricular.",
        confirmButtonColor: "#00A9A3",
      });
    }
  }

  return (
    <div className="planificador-container">
      <Header
        titulo="Planificador Curricular"
        toggleSidebar={() => setSidebarOpen(!sidebarOpen)}
      />
      <div className="planificador-body">
        <Sidebar
          sidebarOpen={sidebarOpen}
          active={location.pathname === "/planificador-manual" ? "planificador-manual" : "preview"}
          disabled={disabledSidebarItems}
          modulo="planificador"
        />
        <main className={`planificador-main ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}>
          <div className="card-planificador">
            <h3 className="planificador-title">
              Condiciones generales
              {!editando && (
                <img
                  src={EditIcon}
                  alt="Editar"
                  onClick={() => setEditando(true)}
                  className="condiciones-edit-icon"
                />
              )}
            </h3>
            {editando ? (
              <>
                <CondicionesGenerales
                  totalPeriodos={totalPeriodos}
                  nombrePlan={nombreCarrera}
                  onChangeTotal={(e) => setTotalPeriodos(parseInt(e.target.value))}
                  onChangeNombre={(e) => setNombreCarrera(e.target.value)}
                />
                {location.pathname === "/planificador-previsualizacion" ? (
                  <div className="group-buttons">
                    <button className="btn-guardar" onClick={guardarParametros}>
                      Guardar
                    </button>
                    <button className="btn-cancelar" onClick={cancelarEdicion}>
                      Cancelar
                    </button>
                  </div>
                ) : null}

              </>
            ) : (
              <>
                <p className="upload-instructions">Nombre del plan de estudios: {nombreCarrera}</p>
                <p className="upload-instructions">Cantidad total de semestres: {totalPeriodos}</p>
              </>
            )}
          </div>
          <div className="card-planificador">
            <h3 className="planificador-title">
              Agregar asignatura
              <img
                src={agregarIcon}
                alt="Agregar"
                onClick={() => setAgregandoNueva(true)}
                className="agregar-icon"
              />
            </h3>
            <p className="upload-instructions">Haz clic en el ícono para ingresar una nueva asignatura.</p>
          </div>

          <DndContext
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <div className="card-planificador">
              <h3 className="planificador-title">Asignaturas fijas</h3>
              <p className="upload-instructions">
                Asignaturas que deben ser impartidas en el nivel especificado, según criterios académicos previamente definidos. No pueden ser modificadas por el planificador.
              </p>
              <div className="niveles-container">
                {niveles.map((nivel) => {
                  const cursosEnNivel = cursos.filter((c) => parseInt(c.periodo) === nivel);
                  const espaciosVacios = filasPorNivel - cursosEnNivel.length;
                  return (
                    <DroppableNivel key={nivel} nivel={nivel} filas={filasPorNivel}>
                      {cursosEnNivel.map((curso) => (
                        <DraggableAsignatura
                          key={curso.codigo}
                          curso={curso}
                          activeId={activeCurso?.codigo}
                        />
                      ))}
                      {Array.from({ length: espaciosVacios }).map((_, i) => (
                        <DroppableEspacio key={`empty-${nivel}-${i}`} nivel={nivel} index={i} />
                      ))}
                    </DroppableNivel>
                  );
                })}
              </div>
            </div>
            <DroppableSinNivel>
              {sinNivel.map((curso) => (
                <DraggableAsignatura
                  key={curso.codigo}
                  curso={curso}
                  activeId={activeCurso?.codigo}
                />
              ))}
            </DroppableSinNivel>
            <DragOverlay dropAnimation={null}>
              {activeCurso ? <DraggableAsignatura curso={activeCurso} isOverlay /> : null}
            </DragOverlay>
          </DndContext>
          <LeyendaCursos tipos={Array.from(tiposAsig)} />
          {cursoEditando && (
            <AsignaturaForm
              curso={cursoEditando}
              todasLasAsignaturas={cursos}
              prerrequisitosDelCurso={JSON.stringify(prerrequisitos.filter(
                (r) => r.curso === cursoEditando.codigo
              ))}
              onClose={() => setCursoEditando(null)}
              onGuardar={(cursoActualizado, nuevosPrerrequisitos) => {
                const nuevosCursos = cursos.map((c) =>
                  c.codigo === cursoActualizado.codigo ? cursoActualizado : c
                );
                setCursos(nuevosCursos);
                setPrerrequisitos((prev) => [
                  ...prev.filter((p) => p.curso !== cursoActualizado.codigo),
                  ...nuevosPrerrequisitos
                ]);
              }}
              editable={true}
              totalSemestres={totalPeriodos}
              nueva={false}
            />
          )}
          {agregandoNueva && (
            <AsignaturaForm
              curso={{
                codigo: "",
                nombre: "",
                creditos: "",
                tel: "",
                periodo: null,
                tasa: "",
                tipo: ""
              }}
              todasLasAsignaturas={cursos}
              prerrequisitosDelCurso={JSON.stringify([])}
              onClose={() => setAgregandoNueva(false)}
              onGuardar={(nuevaAsignatura, nuevosPrerrequisitos) => {
                const nuevosCursos = [...cursos, nuevaAsignatura];
                const prerrequisitosActualizados = [
                  ...prerrequisitos,
                  ...nuevosPrerrequisitos
                ];
                setCursos(nuevosCursos);
                setPrerrequisitos(prerrequisitosActualizados);
                setAgregandoNueva(false);
              }}
              editable={false}
              totalSemestres={totalPeriodos}
              nueva={true}
            />
          )}

          <div className="btn-box">
            <button onClick={handleGuardar} className="btn-guardar">
              Guardar y generar planificación
            </button>
          </div>


        </main>
      </div>
    </div>
  );
}
