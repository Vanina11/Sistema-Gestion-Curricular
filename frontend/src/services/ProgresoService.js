export async function uploadFileProgress(file) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch("http://localhost:3001/upload-progreso", {
    method: "POST",
    body: formData
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "Error al subir el archivo de progreso");
  }
  return data;
}

export async function progressSimulator(datosMalla, cantidad) {
  const response = await fetch("http://localhost:3001/progress-simulator", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ ...datosMalla, cantidad })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Error al simular el avance de estudiantes');
  }

  return await response.json();
}