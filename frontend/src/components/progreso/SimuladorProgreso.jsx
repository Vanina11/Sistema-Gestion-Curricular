import { useEffect, useState, useMemo } from "react";
import { useLocation } from "react-router-dom";
import Header from "../layout/Header";
import Sidebar from "../layout/Sidebar";
import LeyendaCursos from "../layout/LeyendaCursos";
import { getDisabledSidebarItems } from "../../services/SidebarRules";
import { getTipoAsignaturaLabel } from "../../services/tipoAsignatura";
import Swal from "sweetalert2";
import "../../styles/progreso/SimuladorProgreso.css";
import eyeIcon from "../../assets/progreso/eye.svg";
import eyeOffIcon from "../../assets/progreso/eye-crossed.svg";
import { progressSimulator } from "../../services/ProgresoService";

export default function SimuladorProgreso() {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const disabledSidebarItems = getDisabledSidebarItems(location.pathname);
  const [cursos, setCursos] = useState([]);
  const [prerrequisitos, setPrerrequisitos] = useState([]);
  const [parametros, setParametros] = useState([]);
  const [cantidadEstudiantes, setCantidadEstudiantes] = useState("");
  const [estudiantes, setEstudiantes] = useState([]);
  const [mostrarRelaciones, setMostrarRelaciones] = useState(false);
  const [cursoActivo, setCursoActivo] = useState(null);
  const leyendaRelaciones = [
    { label: "Asignatura activa", tag: "amarillo" },
    { label: "Prerrequisitos", tag: "verde" },
    { label: "Asignaturas dependientes", tag: "azul" },
    { label: "Sin relación", tag: "gris" },
  ];
  const [mapaPrereq, setMapaPrereq] = useState({});
  const [mapaDependientes, setMapaDependientes] = useState({});

  const totalPeriodos = parseInt(parametros.find(p => p.parametro === "periodos")?.valor || "0");
  const nombreCarrera = parametros.find(p => p.parametro === "plan")?.valor || "Malla Curricular";
  const niveles = Array.from({ length: totalPeriodos }, (_, i) => i + 1);

  const [visible, setVisible] = useState(true);
  const [resumenSemestres, setResumenSemestres] = useState([]);
  const [semestreActual, setSemestreActual] = useState(1);

  const tiposAsig = useMemo(() => {
    const map = new Map();
    cursos.forEach(curso => {
      const [label, tag] = getTipoAsignaturaLabel(curso.tipo);
      if (label && tag && !map.has(tag)) {
        map.set(tag, label);
      }
    });
    return Array.from(map, ([tag, label]) => ({ label, tag }));
  }, [cursos]);

  useEffect(() => {
    const state = location.state;
    if (!state) return;
    const data = state.resultados;
    if (data) {
      setCursos(data.cursos || []);
      setPrerrequisitos(data.prerrequisitos);
      setParametros(data.parametros || []);

      const prereqMap = {};
      const dependientesMap = {};
      (data.prerrequisitos || []).forEach(({ curso, prerrequisito }) => {
        const c = String(curso);
        const p = String(prerrequisito);
        if (!prereqMap[c]) prereqMap[c] = [];
        prereqMap[c].push(p);
        if (!dependientesMap[p]) dependientesMap[p] = [];
        dependientesMap[p].push(c);
      });
      setMapaPrereq(prereqMap);
      setMapaDependientes(dependientesMap);
    }
  }, []);

  function simularAvanceEstudiantes(cursos, prerrequisitos, totalNiveles, nEstudiantes) {
    const estudiantes = Array.from({ length: nEstudiantes }, () => ({
      aprobados: new Set(),
      pendientes: new Set(),
      historia: []
    }));

    const prerreqMap = new Map();
    for (const { course, prerequisite } of prerrequisitos) {
      const courseStr = String(course);
      const prereqStr = String(prerequisite);
      if (!prerreqMap.has(courseStr)) prerreqMap.set(courseStr, []);
      prerreqMap.get(courseStr).push(prereqStr);
    }

    const resumenSemestres = [];

    for (let nivel = 1; nivel <= totalNiveles; nivel++) {
      const cursoStats = {};

      for (const est of estudiantes) {
        const resultadoNivel = { nivel, cursosTomados: [] };
        // Determinar todos los cursos disponibles para este estudiante
        const disponibles = cursos.filter(curso => {
          const cod = String(curso.codigo);
          const reqs = prerreqMap.get(cod) || [];
          return (
            reqs.every(r => est.aprobados.has(String(r))) &&
            !est.aprobados.has(cod)
          );
        });
        // Agrupar disponibles por nivel
        const disponiblesPorNivel = new Map();
        for (const curso of disponibles) {
          const nivelCurso = parseInt(curso.periodo);
          if (!disponiblesPorNivel.has(nivelCurso)) disponiblesPorNivel.set(nivelCurso, []);
          disponiblesPorNivel.get(nivelCurso).push(curso);
        }

        const nivelesDisponibles = Array.from(disponiblesPorNivel.keys()).sort((a, b) => a - b);
        if (nivelesDisponibles.length === 0) continue;

        const nivelMin = nivelesDisponibles[0];
        let cursosTomables = [];
        if (nivelMin === nivel) {
          // Va al día → solo puede tomar cursos del nivel actual
          cursosTomables = disponiblesPorNivel.get(nivel) || [];
        } else {
          // Está atrasado → debe tomar todos del nivel más bajo pendiente, más adicionales hasta (total + 1)
          const obligatorios = disponiblesPorNivel.get(nivelMin);
          const totalRamosNivel = cursos.filter(c => parseInt(c.periodo) === nivelMin).length;
          const maxCursos = totalRamosNivel + 1;

          const adicionales = nivelesDisponibles
            .filter(n => n > nivelMin)
            .flatMap(n => disponiblesPorNivel.get(n));

          const adicionalesPermitidos = adicionales.slice(0, Math.max(0, maxCursos - obligatorios.length));
          cursosTomables = [...obligatorios, ...adicionalesPermitidos];
        }

        for (const curso of cursosTomables) {
          const codigo = String(curso.codigo);
          const failRate = parseFloat(curso.tasa || 0);
          const aprobado = Math.random() > failRate;

          if (!cursoStats[codigo]) {
            cursoStats[codigo] = {
              nombre: curso.nombre,
              total: 0,
              aprobados: 0,
              reprobados: 0
            };
          }

          if (aprobado) {
            est.aprobados.add(codigo);
            est.pendientes.delete(codigo);
            cursoStats[codigo].aprobados += 1;
          } else {
            est.pendientes.add(codigo);
            cursoStats[codigo].reprobados += 1;
          }
          cursoStats[codigo].total += 1;
          resultadoNivel.cursosTomados.push({ codigo, aprobado });
        }
        est.historia.push(resultadoNivel);
      }
      resumenSemestres.push({
        semestre: nivel,
        cursos: Object.entries(cursoStats).map(([codigo, datos]) => ({
          codigo,
          ...datos
        }))
      });
    }
    return { estudiantes, resumenSemestres };
  }

  const handleSimular = async () => {
    const cantidad = parseInt(cantidadEstudiantes);
    if (!cantidad || isNaN(cantidad) || cantidad <= 0) {
      Swal.fire({
        icon: "error",
        title: "Cantidad inválida",
        text: "Debes ingresar un número válido de estudiantes para simular.",
        confirmButtonColor: "#00A9A3",
      });
      return;
    }

    const datosMalla = {
      cursos,
      prerrequisitos,
      totalPeriodos
    };

    const { estudiantes, resumenSemestres } = await progressSimulator(
      datosMalla,
      cantidad
    );

    setEstudiantes(estudiantes);
    setResumenSemestres(resumenSemestres);
    setSemestreActual(1);

    Swal.fire({
      icon: "success",
      title: "Simulación completada",
      text: `Se ha simulado el avance de ${cantidad} estudiantes.`,
      confirmButtonColor: "#00A9A3",
    });
  };

  return (
    <div className="planificador-container">
      <Header
        titulo="Simulador de Progreso"
        toggleSidebar={() => setSidebarOpen(!sidebarOpen)}
      />
      <div className="planificador-body">
        <Sidebar
          sidebarOpen={sidebarOpen}
          active="progreso-simular"
          disabled={disabledSidebarItems}
          modulo="progreso"
        />
        <main className={`planificador-main ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}>
          <div className="fila-semestres mb-8">
            <div className="grupo-semestres">
              <label htmlFor="input-semestres">Ingrese la cantidad de estudiantes:</label>
              <input
                id="input-semestres"
                type="number"
                min="1"
                step="1"
                value={cantidadEstudiantes}
                onChange={(e) => setCantidadEstudiantes(e.target.value)}
                className="input-semestres"
              />
            </div>
            <button onClick={handleSimular} className="btn-guardar">
              Simular
            </button>
          </div>

          <div className="card-planificador">
            <div className="encabezado-carrera">
              <h3 className="carrera">
                {nombreCarrera}
                <img
                  src={visible ? eyeIcon : eyeOffIcon}
                  alt={visible ? "Ocultar resultados" : "Mostrar resultados"}
                  onClick={() => setVisible(!visible)}
                  className="condiciones-edit-icon"
                  title={visible ? "Ocultar resultados" : "Mostrar resultados"}
                />
              </h3>
              <button className="btn-guardar" onClick={() => {
                setMostrarRelaciones(!mostrarRelaciones);
                setCursoActivo(null);
              }}>
                {mostrarRelaciones ? "Ocultar relaciones" : "Ver relaciones entre asignaturas"}
              </button>
            </div>
            <div className="niveles-container">
              {niveles.map((nivel) => {

                const cursosEnNivel = cursos.filter(c => parseInt(c.periodo) === nivel);
                return (
                  <div className="nivel" key={nivel}>
                    <div className="nivel-titulo">Nivel {nivel}</div>
                    <div className="nivel-cursos" style={{ display: "grid", gap: "0.5rem" }}>
                      {cursosEnNivel.map((curso) => {
                        const codStr = String(curso.codigo);
                        const [_, claseColor] = getTipoAsignaturaLabel(curso.tipo);
                        const resumenCurso = resumenSemestres[semestreActual - 1]?.cursos.find(c => String(c.codigo) === codStr);
                        let colorExtra = "";
                        if (mostrarRelaciones) {
                          const codCurso = String(curso.codigo);
                          const codActivo = String(cursoActivo?.codigo);

                          if (!cursoActivo) {
                            colorExtra = "asignatura-gris";
                          } else if (codCurso === codActivo) {
                            colorExtra = "asignatura-amarilla";
                          } else if (mapaPrereq[codActivo]?.includes(codCurso)) {
                            colorExtra = "asignatura-verde";
                          } else if (mapaDependientes[codActivo]?.includes(codCurso)) {
                            colorExtra = "asignatura-azul";
                          } else {
                            colorExtra = "asignatura-gris";
                          }
                        }
                        return (
                          <div
                            key={codStr}
                            className={`asignatura ${claseColor} ${visible ? "asignatura-expandida" : ""} ${mostrarRelaciones ? colorExtra : ""}`}
                            style={{ cursor: mostrarRelaciones ? "pointer" : "default", position: "relative" }}
                            onClick={() => {
                              if (mostrarRelaciones) {
                                setCursoActivo(cursoActivo?.codigo === curso.codigo ? null : curso);
                              }
                            }}
                          >
                            <div className="codigo">{codStr}</div>
                            <div className="nombre">{curso.nombre}</div>
                            <div className="detalle">
                              {curso.creditos} SCT&nbsp;&nbsp;{curso.tel != null
                                ? String(curso.tel).padStart(3, '0').split('').join('-')
                                : ''}
                            </div>
                            {visible && (
                              <div
                                className={`info-detallada-wrapper ${visible ? "expandido" : "colapsado"}`}
                              >
                                {resumenCurso ? (
                                  <div className="info-detallada">
                                    <div className="linea-info">
                                      Total: {resumenCurso.total}
                                    </div>
                                    <div className="linea-info">
                                      Aprobados: {resumenCurso.aprobados}
                                    </div>
                                    <div className="linea-info">
                                      Reprobados: {resumenCurso.reprobados}
                                    </div>
                                  </div>
                                ) : (
                                  <div className="info-detallada info-vacia">
                                    <div className="linea-info">
                                      Total: -
                                    </div>
                                    <div className="linea-info">
                                      Aprobados: -
                                    </div>
                                    <div className="linea-info">
                                      Reprobados: -
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            <LeyendaCursos tipos={mostrarRelaciones ? leyendaRelaciones : tiposAsig} />
            {resumenSemestres.length > 0 && (
              <>
                <div className="navegacion-semestres">
                  <button
                    onClick={() => setSemestreActual(s => s - 1)}
                    disabled={semestreActual === 1}
                    className="boton-flecha"
                  >
                    ←
                  </button>
                  <div className="semestre-central">
                    Semestre {semestreActual} de {resumenSemestres.length}
                  </div>
                  <button
                    onClick={() => setSemestreActual(s => s + 1)}
                    disabled={semestreActual === resumenSemestres.length}
                    className="boton-flecha"
                  >
                    →
                  </button>
                </div>
              </>
            )}
          </div>


        </main>
      </div>
    </div>
  );
}
