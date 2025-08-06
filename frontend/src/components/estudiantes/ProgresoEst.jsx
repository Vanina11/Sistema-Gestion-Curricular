import { useState, useEffect } from "react";
import Header from "../layout/Header";
import "../../styles/estudiantes/ProgresoEst.css"
import Swal from "sweetalert2";
import { getMallaEstudiantes, studentsSimulator } from "../../services/EstudiantesService";
import { useNavigate } from 'react-router-dom';

export default function ProgresoEst() {
    // === Estados ===
    const [mallaID, setMallaID] = useState("");
    const [cursos, setCursos] = useState([]);
    const [parametros, setParametros] = useState([]);
    const [prerrequisitos, setPrerrequisitos] = useState([]);
    const [totalPeriodos, setTotalPeriodos] = useState(0);
    const [relacionesPrereq, setRelacionesPrereq] = useState({});
    const [aprobados, setAprobados] = useState(new Set());
    const [desbloqueados, setDesbloqueados] = useState(new Set());
    const [carreraSeleccionada, setCarreraSeleccionada] = useState("");
    const [planSeleccionado, setPlanSeleccionado] = useState("");
    const [semestresSeleccionado, SetSemestresSeleccionado] = useState(1);
    const navigate = useNavigate();

    const carreras = [
        { codigo: "16005", nombre: "INGENIERIA CIVIL EN MECANICA" },
        { codigo: "16015", nombre: "INGENIERIA DE EJECUCION EN MECANICA" },
        { codigo: "16021", nombre: "INGENIERIA DE EJECUCION EN CLIMATIZACION" },
        { codigo: "16004", nombre: "INGENIERIA CIVIL EN INFORMATICA" },
        { codigo: "16014", nombre: "INGENIERIA DE EJECUCION EN COMPUTACION E INFORMATICA" },
        { codigo: "16003", nombre: "INGENIERIA CIVIL INDUSTRIAL" },
        { codigo: "16013", nombre: "INGENIERIA DE EJECUCION INDUSTRIAL" },
        { codigo: "16009", nombre: "INGENIERIA CIVIL EN QUIMICA" },
        { codigo: "16019", nombre: "INGENIERIA DE EJECUCION EN QUIMICA" },
        { codigo: "16104", nombre: "INGENIERIA CIVIL EN BIOTECNOLOGIA" },
        { codigo: "16007", nombre: "INGENIERIA CIVIL EN MINAS" },
        { codigo: "16017", nombre: "INGENIERIA DE EJECUCION EN MINAS" },
        { codigo: "16008", nombre: "INGENIERIA CIVIL EN OBRAS CIVILES" },
        { codigo: "16101", nombre: "INGENIERIA CIVIL BIOMEDICA" },
        { codigo: "16102", nombre: "INGENIERIA CIVIL EN TELEMATICA" },
        { codigo: "16103", nombre: "INGENIERIA CIVIL MECATRONICA" },
        { codigo: "16107", nombre: "INGENIERIA CIVIL EN GEOMENSURA Y GEOMATICA" },
        { codigo: "16001", nombre: "INGENIERIA CIVIL EN ELECTRICIDAD" },
        { codigo: "16011", nombre: "INGENIERIA DE EJECUCION EN ELECTRICIDAD" },
        { codigo: "16006", nombre: "INGENIERIA CIVIL EN METALURGIA" },
        { codigo: "16016", nombre: "INGENIERIA DE EJECUCION EN METALURGIA" },
        { codigo: "16105", nombre: "INGENIERIA CIVIL EN AMBIENTE" },
        { codigo: "16111", nombre: "INGENIERIA CIVIL EN TERRITORIO Y MEDIOAMBIENTE" }
    ];

    // === Carga de datos ===
    async function handleBuscarMalla() {
        if (!carreraSeleccionada || !planSeleccionado) {
            Swal.fire({
                icon: 'warning',
                title: 'Campos incompletos',
                text: 'Debe seleccionar una carrera y plan curricular antes de continuar.',
                confirmButtonColor: '#00A9A3'
            });
            return;
        }
        try {
            setMallaID(carreraSeleccionada);
            const datosMalla = await getMallaEstudiantes(carreraSeleccionada);
            setCursos(datosMalla.cursos);
            setPrerrequisitos(datosMalla.prerrequisitos);
            setParametros(datosMalla.parametros);
        } catch (err) {
            console.error("Error al obtener la malla:", err);
            Swal.fire({
                icon: 'error',
                title: 'Error de carga',
                text: 'No se pudo cargar la malla curricular.',
                confirmButtonColor: '#00A9A3'
            });
        }
    }

    // === Procesamiento de parámetros ===
    useEffect(() => {
        // Semestres totales
        const total = parametros.find((p) => p.parametro === "periodos");
        if (total && total.valor) {
            const parsed = parseInt(total.valor);
            setTotalPeriodos(parsed);
        }
    }, [parametros]);

    // === Procesamiento de cursos ===
    const niveles = Array.from({ length: totalPeriodos }, (_, i) => i + 1);

    // === Malla interactiva ===
    // Para que los cursos se puedan marcar como aprobados o desbloqueados
    function toggleAprobado(codigo) {
        const codStr = String(codigo);
        if (!desbloqueados.has(codStr) && !aprobados.has(codStr)) return;
        setAprobados(prev => {
            const nuevo = new Set(prev);
            if (nuevo.has(codStr)) {
                nuevo.delete(codStr);
            } else {
                nuevo.add(codStr);
            }
            return nuevo;
        });
    }

    // Prerrequisitos
    useEffect(() => {
        const relaciones = {};
        prerrequisitos.forEach((rel) => {
            const course = String(rel.curso);
            const prerequisite = String(rel.prerrequisito);
            if (!relaciones[course]) {
                relaciones[course] = [];
            }
            relaciones[course].push(prerequisite);
        });
        setRelacionesPrereq(relaciones);
    }, [prerrequisitos]);

    // Para actualizar los cursos desbloqueados cuando cambian los aprobados o las relaciones de prerrequisitos
    useEffect(() => {
        const nuevos = new Set();
        cursos.forEach((curso) => {
            const cod = String(curso.codigo);
            const prerrequisitos = relacionesPrereq[cod] || [];
            const todosCumplidos = prerrequisitos.length === 0 || prerrequisitos.every(pr => aprobados.has(pr));
            if (todosCumplidos) {
                nuevos.add(cod);
            }
        });
        setDesbloqueados(nuevos);
    }, [aprobados, relacionesPrereq]);

    function calcularProfundidadMaxima(relacionesPrereq, cursos, aprobados) {
        const codigosAprobados = new Set([...aprobados]);
        const pendientes = cursos.filter(c => !codigosAprobados.has(String(c.codigo)));
        const pendientesSet = new Set(pendientes.map(c => String(c.codigo)));

        // Construir grafo inverso: curso -> cursos que lo tienen como prerrequisito
        const grafo = {};
        pendientes.forEach(c => {
            grafo[String(c.codigo)] = [];
        });

        Object.entries(relacionesPrereq).forEach(([curso, prereqs]) => {
            if (!pendientesSet.has(curso)) return; // si el curso ya está aprobado, ignorar
            prereqs.forEach(pr => {
                if (pendientesSet.has(pr)) {
                    if (!grafo[pr]) grafo[pr] = [];
                    grafo[pr].push(curso);
                }
            });
        });

        // DFS con memoización
        const memo = {};
        function dfs(cod) {
            if (memo[cod] !== undefined) return memo[cod];
            if (!grafo[cod] || grafo[cod].length === 0) return memo[cod] = 1;
            let max = 0;
            for (const dep of grafo[cod]) {
                max = Math.max(max, dfs(dep));
            }
            return memo[cod] = max + 1;
        }

        let maxProfundidad = 1;
        for (const curso of pendientes) {
            maxProfundidad = Math.max(maxProfundidad, dfs(String(curso.codigo)));
        }
        return maxProfundidad;
    }


    // === Generar ===
    async function handleExportarPendientes() {
        const profundidad = calcularProfundidadMaxima(relacionesPrereq, cursos, aprobados);

        if (semestresSeleccionado < profundidad) {
            Swal.fire({
                icon: 'warning',
                title: 'Cantidad insuficiente de semestres',
                text: `La planificación requiere al menos ${profundidad} semestres para cubrir los cursos pendientes según su dependencia de prerrequisitos.`,
                confirmButtonColor: '#00A9A3'
            });
            return;
        }

        const pendientes = cursos
            .filter(c => !aprobados.has(String(c.codigo)))
            .map(c => String(c.codigo));
        try {
            Swal.fire({
                title: 'Generando planificación',
                text: 'Esto puede tardar un momento.',
                allowOutsideClick: false,
                allowEscapeKey: false,
                didOpen: () => {
                    Swal.showLoading();
                }
            });
            const datosSimulador = {
                cursos: pendientes,
                semestres: semestresSeleccionado
            };
            console.log("Datos del simulador:", pendientes);

            const response = await studentsSimulator(mallaID, datosSimulador);
            Swal.close();
            navigate('/estudiantes-resultado', {
                state: {
                    resultados: response.data,
                }
            });

        } catch (err) {
            Swal.fire({
                icon: 'error',
                title: 'Error al generar la planificación',
                text: 'Ocurrió un problema mientras se generaba la planificación de cursos pendientes. Por favor, intente nuevamente.',
                confirmButtonColor: '#00A9A3'
            });

        }
    }

    return (
        <div className="planificador-container">
            <Header
                titulo="Simulador de Estudiantes"
                toggleSidebar={() => setSidebarOpen(!sidebarOpen)}
            />
            <div className="estudiantes-container">
                <div className="formulario-estudiantes">
                    <select
                        className="form-select"
                        value={carreraSeleccionada}
                        onChange={(e) => setCarreraSeleccionada(e.target.value)}
                        required
                    >
                        <option value="">Seleccione la carrera</option>
                        {carreras.map((carrera, index) => (
                            <option key={index} value={carrera.codigo}>
                                {carrera.codigo} - {carrera.nombre}
                            </option>
                        ))}
                    </select>
                    <select className={`form-select ${!carreraSeleccionada ? "disabled-select" : ""}`} disabled={!carreraSeleccionada} value={planSeleccionado} onChange={(e) => setPlanSeleccionado(e.target.value)} required>
                        <option value="">Seleccione el plan curricular</option>
                        <option value="2020">Plan 2020</option>
                        <option value="2023">Plan</option>
                    </select>
                    <button className="btn-guardar btn-buscar" onClick={handleBuscarMalla}>Buscar</button>
                </div>
                <div className="malla-container">
                    {!mallaID && (
                        <div className="empty-state-box">
                            <h3>No se ha cargado ninguna malla curricular</h3>
                            <p>Por favor, seleccione una carrera y un plan para comenzar.</p>
                        </div>
                    )}

                    {niveles.map((nivel) => {
                        const cursosEnNivel = cursos.filter((c) => c.periodo === nivel);
                        return (
                            <div className="nivel" key={nivel}>
                                <div className="nivel-titulo">Nivel {nivel}</div>
                                <div
                                    className="nivel-cursos"
                                    style={{
                                        display: "grid",
                                        gap: "0.5rem",
                                    }}
                                >
                                    {cursosEnNivel.map((curso) => {
                                        const codStr = String(curso.codigo);
                                        return (
                                            <div
                                                key={codStr}
                                                className={`asignatura ${aprobados.has(codStr)
                                                    ? "aprobado"
                                                    : desbloqueados.has(codStr)
                                                        ? "desbloqueado"
                                                        : "bloqueado"
                                                    }`}
                                                onClick={() => toggleAprobado(codStr)}
                                                style={{
                                                    cursor: (desbloqueados.has(codStr) || aprobados.has(codStr))
                                                        ? "pointer"
                                                        : "not-allowed"
                                                }}
                                            >
                                                <div className="codigo">{codStr}</div>
                                                <div className="nombre">{curso.nombre}</div>
                                                <div className="detalle">{curso.creditos} SCT&nbsp;&nbsp;{curso.tel != null
                                                    ? String(curso.tel).padStart(3, '0').split('').join('-')
                                                    : ''}</div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </div>
                {mallaID && (
                    <>
                        <div className="leyenda-container">
                            <div className="leyenda-item">
                                <span className="cuadro aprobado"></span>
                                Aprobado
                            </div>
                            <div className="leyenda-item">
                                <span className="cuadro desbloqueado"></span>
                                Desbloqueado
                            </div>
                            <div className="leyenda-item">
                                <span className="cuadro bloqueado"></span>
                                Bloqueado
                            </div>
                        </div>
                        <div className="fila-semestres">
                            <div className="grupo-semestres">
                                <label htmlFor="input-semestres">Ingrese la cantidad de semestres:</label>
                                <input
                                    id="input-semestres"
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={semestresSeleccionado}
                                    onChange={(e) => SetSemestresSeleccionado(e.target.value)}
                                    className="input-semestres"
                                />
                            </div>
                            <button onClick={handleExportarPendientes} className="btn-guardar">
                                Realizar planificación
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}