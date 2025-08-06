import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import Header from "../layout/Header";
import Sidebar from "../layout/Sidebar";
import { getDisabledSidebarItems } from "../../services/SidebarRules";
import { uploadFile } from "../../services/PlanificadorService";
import uploadIcon from "../../assets/planificador/upload-icon.svg";
import infoIcon from "../../assets/planificador/info.svg";
import "../../styles/planificador/Cargar.css";

export default function CargarView() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const navigate = useNavigate();
  const disabledSidebarItems = getDisabledSidebarItems(location.pathname);
  const [archivo, setArchivo] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);
  const [showInfo, setShowInfo] = useState(false);
  const infoBoxRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (infoBoxRef.current && !infoBoxRef.current.contains(event.target)) {
        setShowInfo(false);
      }
    };
    if (showInfo) {
      document.addEventListener("mousedown", handleClickOutside);
    } else {
      document.removeEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showInfo]);

  // === Manejo de archivo ===
  const handleArchivo = (file) => {
    if (file && file.name.endsWith(".xlsx")) {
      setArchivo(file);
    } else {
      Swal.fire({
        icon: 'error',
        title: 'Archivo inválido',
        text: 'El archivo debe tener extensión .xlsx',
        confirmButtonColor: '#00A9A3'
      });
    }
  };

  const handleInputChange = (e) => {
    handleArchivo(e.target.files[0]);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    handleArchivo(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const toggleInfo = (e) => {
    e.stopPropagation();
    setShowInfo(!showInfo);
  };
  
  // === Subir archivo ===
  const handleSubir = async () => {
    if (!archivo) {
      Swal.fire({
        icon: 'warning',
        title: 'Ningún archivo seleccionado',
        text: 'Por favor selecciona un archivo antes de continuar.',
        confirmButtonColor: '#00A9A3'
      });
      return;
    }

    try {
      const resultado = await uploadFile(archivo);
      Swal.fire({
        icon: 'success',
        title: 'Archivo subido correctamente',
        text: `El archivo "${archivo.name}" se ha subido exitosamente.`,
        confirmButtonColor: '#00A9A3'
      }).then(() => {
        navigate("/planificador-previsualizacion", { state: { nombreArchivo: resultado.filename } });
      });
      setArchivo(null);
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: error.message,
        confirmButtonColor: '#00A9A3'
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
        <Sidebar sidebarOpen={sidebarOpen} active="subir" disabled={disabledSidebarItems} modulo="planificador" />
        <main className={`planificador-main ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}>
          <div className="card-planificador">
            <h2 className="planificador-title">Subir plan de estudios</h2>
            <p className="upload-instructions">
              <strong>Selecciona el archivo que contiene el plan de estudios</strong> y asegúrate de que incluya la información correspondiente a asignaturas, prerrequisitos y parámetros generales.
              <br />
              El archivo debe estar en formato <strong>.xlsx</strong> y debe contener las siguientes hojas, cada una con sus respectivas columnas:
            </p>
            <ul className="upload-details">
              <li>
                <strong>Hoja 1: Asignaturas</strong>
                <ul>
                  <li><code>codigo</code>: código único de la asignatura.</li>
                  <li><code>nombre</code>: nombre de la asignatura.</li>
                  <li><code>creditos</code>: créditos SCT de la asignatura.</li>
                  <li><code>periodo</code>: <em>(opcional)</em> semestre fijo en que debe impartirse la asignatura.</li>
                  <li><code>tel</code>: <em>(opcional)</em> horas de teoría, ejercicios y laboratorio. Por ejemplo, <code>6-0-2</code> debe ingresarse como <code>602</code></li>
                  <li className="upload-info-line">
                    <span>
                      <code>tipo</code>: identificador del departamento que imparte la asignatura.
                    </span>
                    <span className="info-icon-wrapper">
                      <img src={infoIcon} alt="info" className="info-tooltip-icon" onClick={toggleInfo} />
                      {showInfo && (
                        <div ref={infoBoxRef} className="mini-info-box">
                          <strong>Identificadores</strong>
                          <ul>                            
                            <li><code>1</code>: Plan común de Ingeniería</li>
                            <li><code>2</code>: Plan de innovación y emprendimiento</li>
                            <li><code>3</code>: Departamento de Ingeniería en Obras Civiles</li>
                            <li><code>4</code>: Departamento de Ingeniería en Minas</li>
                            <li><code>5</code>: Departamento de Ingeniería Metalúrgica</li>
                            <li><code>6</code>: Departamento de Ingeniería Mecánica</li>
                            <li><code>7</code>: Departamento de Ingeniería Informática</li>
                            <li><code>8</code>: Departamento de Ingeniería Industrial</li>
                            <li><code>9</code>: Departamento de Ingeniería Geoespacial y Ambiental</li>
                            <li><code>10</code>: Departamento de Ingeniería Eléctrica</li>
                            <li><code>11</code>: Departamento Multidisciplinario</li>
                            <li><code>12</code>: Departamento de Ingeniería Química y Bioprocesos</li>
                            <li><code>0</code>: Otro</li>
                          </ul>
                        </div>
                      )}
                    </span>
                  </li>
                  <li><code>tasa</code>: <em>(opcional)</em> tasa de reprobación de la asignatura.</li>
                </ul>
              </li>
              <br />
              <li>
                <strong>Hoja 2: Prerrequisitos</strong>
                <ul>
                  <li><code>prerrequisito</code>: código del curso que actúa como prerrequisito.</li>
                  <li><code>curso</code>: código del curso que se desbloquea al cumplir el prerrequisito.</li>
                </ul>
              </li>
              <br />
              <li>
                <strong>Hoja 3: Parámetros </strong>
                <ul>
                  <li><code>plan</code>: nombre del plan de estudios o programa académico.</li>
                  <li><code>periodos</code>: cantidad total de semestres del plan de estudios.</li>
                </ul>
              </li>
            </ul>
            <p className="upload-template">
              Puedes descargar una plantilla de ejemplo haciendo clic <a href="/archivos/Plantilla.xlsx" target="_blank" rel="noopener noreferrer" className="link">aquí</a>.
            </p>
            <div
              className={`planificador-upload-box ${dragOver ? "drag-active" : ""}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current.click()}
            >
              <div className="upload-content">
                <img src={uploadIcon} alt="Upload" className="upload-icon" />
                <span className="upload-text">
                  {archivo ? (
                    <>
                      <strong>Archivo seleccionado:</strong> {archivo.name}
                    </>
                  ) : (
                    <>
                      Selecciona un archivo <strong>.xlsx</strong>
                    </>
                  )}
                </span>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx"
                onChange={handleInputChange}
                className="hidden"
              />
            </div>
            <button className="btn-guardar" onClick={handleSubir}>
              Subir
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}