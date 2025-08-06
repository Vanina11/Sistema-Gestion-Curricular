import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Card from "./components/layout/Card";
import planificadorIcon from './assets/home/planificador-icon.svg';
import progresoIcon from './assets/home/progreso-icon.svg';
import estudianteIcon from './assets/home/estudiante-icon.svg';
import CargarView from "./components/planificador/Cargar";
import PrevisualizacionView from "./components/planificador/Previsualizacion";
import GenerarView from "./components/planificador/Generar";
import ProgresoEst from "./components/estudiantes/ProgresoEst";
import './App.css'; 
import ResultadoEst from "./components/estudiantes/ResultadoEst";
import CargarProgreso from "./components/progreso/CargarProgreso";
import SimuladorProgreso from "./components/progreso/SimuladorProgreso";

function App() {
  const cards = [
    {
      title: "Planificador Curricular",
      description: "Ingresa un plan de estudios para generar mallas con carga balanceada.",
      icon: planificadorIcon,
      to: "planificador-subir",
    },
    {
      title: "Simulador de Progreso",
      description: "Simula el avance académico de mallas curriculares con tasas de reprobación.",
      icon: progresoIcon,
      to: "/progreso-subir",
    },
    {
      title: "Simulador de Estudiantes",
      description: "Planifica los próximos semestres a cursar según el avance académico.",
      icon: estudianteIcon,
      to: "/estudiantes-progreso",
    },
  ];

  return (
    <Router>
      <Routes>
        <Route path="/" element={
          <div className="app-container">
            <div className="app-inner">
              <h1 className="app-title">
                Herramienta de Gestión Curricular
              </h1>
              <p className="app-subtitle">
                Selecciona una opción para comenzar a planificar, simular o analizar cargas académicas.
              </p>
              <div className="card-grid">
                {cards.map((card, idx) => (
                  <Card key={idx} {...card} />
                ))}
              </div>
            </div>
          </div>
        } />
        <Route path="/planificador-subir" element={<CargarView />} />
        <Route path="/planificador-manual" element={<PrevisualizacionView />} />
        <Route path="/planificador-previsualizacion" element={<PrevisualizacionView />} />
        <Route path="/planificador-resultado" element={<GenerarView />} />

        <Route path="/estudiantes-progreso" element={<ProgresoEst />} />
        <Route path="/estudiantes-resultado" element={<ResultadoEst />} />
        
        <Route path="/progreso-subir" element={<CargarProgreso />} />
        <Route path="/progreso-simulador" element={<SimuladorProgreso />} />
      </Routes>
    </Router>
  );
}

export default App;
