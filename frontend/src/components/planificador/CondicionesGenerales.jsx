import React from "react";

export default function CondicionesGenerales({
  totalPeriodos = "",
  nombrePlan = "",
  onChangeTotal,
  onChangeNombre
}) {
  return (
      <div className="form-row">
        <label>
          <span className="label-text upload-instructions">
            Nombre del plan de estudios<span className="required ">*</span>
          </span>
          <input
            type="text"
            value={nombrePlan}
            onChange={onChangeNombre}
            required
          />
        </label>
        <br />
        <br />
        <label>
          <span className="label-text upload-instructions">
            Cantidad total de semestres<span className="required ">*</span>
          </span>
          <input
            type="number"
            value={totalPeriodos}
            onChange={onChangeTotal}
            min="1"
            required
          />
        </label>
      </div>
  );
}