import { useEffect, useState } from "react";
import { Bar, Line } from "react-chartjs-2";
import "chart.js/auto";
import "../../styles/planificador/Dashboard.css";

export default function Dashboard({ cursos, totalPeriodos }) {
  const [resumen, setResumen] = useState([]);

  useEffect(() => {
    const data = Array.from({ length: totalPeriodos }, (_, i) => {
      const nivel = i + 1;
      const cursosNivel = cursos.filter((c) => parseInt(c.periodo) === nivel);
      const creditos = cursosNivel.map((c) => Number(c.creditos));
      const totalCreditos = creditos.reduce((a, b) => a + b, 0);
      const promedio = creditos.length ? totalCreditos / creditos.length : 0;
      const varianza = creditos.length
        ? creditos.reduce((acc, val) => acc + (val - promedio) ** 2, 0) / creditos.length
        : 0;
      return {
        nivel,
        cantidad: cursosNivel.length,
        totalCreditos,
        varianza: varianza.toFixed(2),
        desviacion: Math.sqrt(varianza).toFixed(2),
      };
    });
    setResumen(data);
  }, [cursos, totalPeriodos]);

  const niveles = resumen.map((r) => `Nivel ${r.nivel}`);

  const barData = {
    labels: niveles,
    datasets: [
      {
        label: "Asignaturas por nivel",
        data: resumen.map((r) => r.cantidad),
        backgroundColor: "#00A9A3",
      },
    ],
  };

  const lineData = {
    labels: niveles,
    datasets: [
      {
        label: "SCT por nivel",
        data: resumen.map((r) => r.totalCreditos),
        borderColor: "#00A9A3",
        backgroundColor: "#00A9A322",
        fill: true,
        tension: 0.3,
      },
    ],
  };

  const lineOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: "bottom",
      },
      title: {
        display: true,
        text: "SCT por nivel",
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        suggestedMax: Math.max(...resumen.map((r) => r.totalCreditos)) + 5,
      },
    },
  };

  return (
    <div className="dashboard">
      <div className="metric-cards">
        <div className="metric-card">
          <h4>Total niveles</h4>
          <p>{totalPeriodos}</p>
        </div>
        <div className="metric-card">
          <h4>Total asignaturas</h4>
          <p>{cursos.length}</p>
        </div>
        <div className="metric-card">
          <h4>SCT promedio/nivel</h4>
          <p>
            {
              resumen.length
                ? (
                    resumen.reduce((a, b) => a + b.totalCreditos, 0) / resumen.length
                  ).toFixed(1)
                : 0
            }
          </p>
        </div>
        <div className="metric-card">
          <h4>Desviación estándar promedio</h4>
          <p>
            {
              resumen.length
                ? (
                    resumen.reduce((a, b) => a + parseFloat(b.desviacion), 0) /
                    resumen.length
                  ).toFixed(2)
                : 0
            }
          </p>
        </div>
      </div>

      <div className="charts-row">
        <div className="chart-container">
          <Bar data={barData} />
        </div>
        <div className="chart-container">
          <Line data={lineData} options={lineOptions} />
        </div>
      </div>

      <div className="table-section">
        <table>
          <thead>
            <tr>
              <th>Nivel</th>
              <th>Asignaturas</th>
              <th>Total SCT</th>
              <th>Varianza</th>
              <th>Desviación</th>
            </tr>
          </thead>
          <tbody>
            {resumen.map((fila) => (
              <tr key={fila.nivel}>
                <td>{fila.nivel}</td>
                <td>{fila.cantidad}</td>
                <td>{fila.totalCreditos}</td>
                <td>{fila.varianza}</td>
                <td>{fila.desviacion}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
