import React from "react";

export default function LeyendaCursos({ tipos = [] }) {
  return (
    <div className="leyenda-container">
      {tipos.map((tipo, idx) => (
        <div key={idx} className="leyenda-item">
          <div className={`cuadro ${tipo.tag}`} />
          <span>{tipo.label}</span>
        </div>
      ))}
    </div>
  );
}
