import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import LeyendaCursos from "../layout/LeyendaCursos";
import Header from "../layout/Header";
import Sidebar from "../layout/Sidebar";
import "../../styles/planificador/Generar.css";
import { getDisabledSidebarItems } from "../../services/SidebarRules";
import { getTipoAsignaturaLabel } from "../../services/tipoAsignatura";
import { descargarResultados } from "../../services/PlanificadorService";
import Dashboard from "./Dashboard";
import downloadIcon from "../../assets/planificador/download.svg";
import Swal from "sweetalert2";

export default function GenerarView() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const location = useLocation();
  const [cursos, setCursos] = useState([]);
  const [prerrequisitos, setPrerrequisitos] = useState([]);
  const [parametros, setParametros] = useState([]);
  const [totalPeriodos, setTotalPeriodos] = useState(0);
  const [nombreCarrera, setNombreCarrera] = useState("Malla Curricular");
  const disabledSidebarItems = getDisabledSidebarItems(location.pathname);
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

  useEffect(() => {
    const data = location.state?.resultados;
    if (data) {
      setCursos(data.cursosAsignados || []);
      setPrerrequisitos(data.prerrequisitos);
      setParametros(data.parametros || []);
      const paramP = data.parametros.find(p => p.parametro === 'periodos');
      setTotalPeriodos(paramP ? parseInt(paramP.valor) : 0);
      const paramPlan = data.parametros.find(p => p.parametro === 'plan');
      setNombreCarrera(paramPlan ? paramPlan.valor : "Malla Curricular");

      // Construir mapas de prerrequisitos y dependientes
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
  }, [location.state]);

  const tiposAsigMap = new Map();
  cursos.forEach(curso => {
    const [label, tag] = getTipoAsignaturaLabel(curso.tipo);
    if (label && tag && !tiposAsigMap.has(tag)) {
      tiposAsigMap.set(tag, label);
    }
  });
  const tiposAsig = Array.from(tiposAsigMap, ([tag, label]) => ({ label, tag }));

  const handleDescargar = async () => {
    try {
      await descargarResultados(cursos, prerrequisitos, parametros);
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "No se pudo descargar",
        text: err.message,
      });
    }
  };


  return (
    <div className="planificador-container">
      <Header
        titulo="Planificador Curricular"
        toggleSidebar={() => setSidebarOpen(!sidebarOpen)}
      />
      <div className="planificador-body">
        <Sidebar sidebarOpen={sidebarOpen} active="generar" disabled={disabledSidebarItems} modulo="planificador" />
        <main className={`planificador-main ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}>

          <div className="card-planificador">
            <div class="encabezado-carrera">
              <h3 className="carrera">{nombreCarrera}
                <img
                  src={downloadIcon}
                  alt={"Descargar resultados"}
                  onClick={handleDescargar}
                  className="condiciones-edit-icon"
                  title={"Descargar resultados"}
                /></h3>

              <button className="btn-guardar" onClick={() => {
                setMostrarRelaciones(!mostrarRelaciones);
                setCursoActivo(null);
              }}>
                {mostrarRelaciones ? "Ocultar relaciones" : "Ver relaciones entre asignaturas"}
              </button></div>
            <div className="niveles-container">
              {totalPeriodos === 0 ? (
                <div className="empty-state-box">
                  <h3>No hay resultados disponibles</h3>
                  <p>Ejecute una simulación para ver los cursos planificados.</p>
                </div>
              ) : (
                Array.from({ length: totalPeriodos }, (_, i) => i + 1).map((nivel) => {
                  const cursosEnNivel = cursos.filter(c => parseInt(c.periodo) === nivel);
                  const totalCreditos = cursosEnNivel.reduce((sum, c) => sum + Number(c.creditos), 0);
                  return (
                    <div className="nivel" key={nivel}>
                      <div className="nivel-titulo">Nivel {nivel}</div>
                      <div className="nivel-cursos" style={{ display: "grid", gap: "0.5rem" }}>
                        {cursosEnNivel.map((curso) => {
                          const codStr = String(curso.codigo);
                          const [, claseColor] = getTipoAsignaturaLabel(curso.tipo);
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
                              className={`asignatura ${claseColor} ${mostrarRelaciones ? colorExtra : ""}`}
                              style={{ cursor: mostrarRelaciones ? "pointer" : "default" }}
                              onClick={() => {
                                if (mostrarRelaciones) {
                                  setCursoActivo(cursoActivo?.codigo === curso.codigo ? null : curso);
                                }
                              }}
                            >
                              <div className="codigo">{codStr}</div>
                              <div className="nombre">{curso.nombre}</div>
                              <div className="detalle">
                                {curso.creditos} SCT&nbsp;&nbsp;
                                {curso.tel != null
                                  ? String(curso.tel).padStart(3, '0').split('').join('-')
                                  : ''}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      {totalCreditos > 0 && (
                        <div className="sct-total-por-nivel">
                          {totalCreditos} SCT
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
          <LeyendaCursos tipos={mostrarRelaciones ? leyendaRelaciones : tiposAsig} />
          <Dashboard cursos={cursos} totalPeriodos={totalPeriodos} />
        </main>
      </div>
    </div>
  );
}