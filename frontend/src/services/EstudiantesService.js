export async function getMallaEstudiantes(mallaID) {
  const res = await fetch("http://localhost:3001/get-malla-students/" + mallaID);
  if (!res.ok) throw new Error("Error al obtener la malla");
  return await res.json();
  
}

export async function studentsSimulator(mallaID, data) {
  const response = await fetch("http://localhost:3001/students-simulator/" + mallaID, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(data)
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Error al exportar cursos pendientes');
  }

  return await response.json(); 
}

