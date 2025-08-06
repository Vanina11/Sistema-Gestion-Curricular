import * as XLSX from "xlsx";
import { v4 as uuidv4 } from "uuid";

// Fase 1: Carga
export async function uploadFile(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("http://localhost:3001/upload", {
    method: "POST",
    body: formData
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Error al subir el archivo");
  }
  return data;
}

// Fase 3: Previsualización
// Get
export async function getMalla(IDfile) {
  const res = await fetch("http://localhost:3001/get-malla/" + IDfile);
  if (!res.ok) throw new Error("Error al obtener la malla");
  return await res.json();
}

// Edición
export async function saveFile(IDfile, data) {
  const res = await fetch(`http://localhost:3001/save-file/${IDfile}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!res.ok) throw new Error("Error en el servidor");
  return await res.json();
}

export async function executeNSGA2(IDfile) {
  const res = await fetch(`http://localhost:3001/execute-nsga/${IDfile}`, {
    method: "POST",
  });

  if (!res.ok) {
    const errorText = await res.text();
    throw new Error(`Error al ejecutar NSGA: ${errorText}`);
  }

  const json = await res.json();
  return json;
}

export async function descargarResultados(cursos, prerrequisitos, parametros) {
  try {
    const wb = XLSX.utils.book_new();

    const encabezadoCursos = ["codigo", "nombre", "creditos", "periodo", "tipo", "tel", "tasa"];
    const hojaCursos = XLSX.utils.json_to_sheet(cursos, { header: encabezadoCursos });
    XLSX.utils.book_append_sheet(wb, hojaCursos, "Asignaturas");

    const hojaPrerreq = XLSX.utils.json_to_sheet(prerrequisitos, { header: ["prerrequisito", "curso"] });
    XLSX.utils.book_append_sheet(wb, hojaPrerreq, "Prerrequisitos");

    const hojaParametros = XLSX.utils.json_to_sheet(parametros, { header: ["parametro", "valor"] });
    XLSX.utils.book_append_sheet(wb, hojaParametros, "Parametros");
    const arrayBuffer = XLSX.write(wb, { bookType: "xlsx", type: "array" });

    // ✅ Crear el Blob manualmente
    const blob = new Blob([arrayBuffer], { type: "application/octet-stream" });

    const fileName = `resultados_planificador_${new Date().toISOString().slice(0, 10)}.xlsx`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    window.URL.revokeObjectURL(url);
    return fileName;
  } catch (error) {
    console.error("Error al generar el Excel:", error);
    throw new Error("No se pudo generar el archivo Excel");
  }
}

export function crearNuevoArchivo() {
  return uuidv4() + ".xlsx";
}