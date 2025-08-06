import "../../styles/planificador/AsignaturaForm.css";
import Swal from "sweetalert2";
import { useState } from "react";
import agregarIcon from "../../assets/planificador/plus.svg";
import eliminarIcon from "../../assets/planificador/cross.svg";

export default function AsignaturaForm({ curso, todasLasAsignaturas, prerrequisitosDelCurso, onClose, onGuardar, editable, totalSemestres, nueva }) {
  // Campos del formulario
  const [codigo, setCodigo] = useState(curso?.codigo || "");
  const [nombre, setNombre] = useState(curso?.nombre || "");
  const [sct, setSct] = useState(curso?.creditos || "");
  const [tel, setTel] = useState(curso?.tel || "");
  const [nivel, setNivel] = useState(curso?.periodo || "");
  const [tasa, setTasa] = useState(curso?.tasa || "");
  const [tipo, setTipo] = useState(curso?.tipo ?? "");
  const [prerrequisitos, setPrerrequisitos] = useState(
    prerrequisitosDelCurso ? JSON.parse(prerrequisitosDelCurso).map((p) => p.prerrequisito) : []
  );

  const [prerrequisito, setPrerrequisito] = useState("");
  const [edit, setEdit] = useState(editable);

  const opciones = todasLasAsignaturas
    .filter((a) => a.codigo !== codigo)
    .map((a) => ({ value: a.codigo, label: `${a.codigo} - ${a.nombre}` }));


  function verificarCodigoUnico() {
    const codigoExistente = todasLasAsignaturas.some(a => String(a.codigo) === String(codigo));
    if (codigoExistente) {
      Swal.fire({
        icon: "error",
        title: "Código duplicado",
        text: `El código "${codigo}" ya existe.`,
        confirmButtonColor: "#00A9A3"
      });
      return false;
    }
    return true;
  }

  // TEL: Formato 0-0-0
  function handleTelChange(e) {
    const raw = e.target.value.replace(/\D/g, "");
    let formatted = raw;
    if (raw.length > 1 && raw.length <= 2) {
      formatted = `${raw.slice(0, 1)}-${raw.slice(1)}`;
    } else if (raw.length > 2 && raw.length <= 3) {
      formatted = `${raw.slice(0, 1)}-${raw.slice(1, 2)}-${raw.slice(2)}`;
    } else if (raw.length > 3) {
      formatted = `${raw.slice(0, 1)}-${raw.slice(1, 2)}-${raw.slice(2, 3)}`;
    }
    setTel(formatted);
  }

  // Nivel: 1 a totalSemestres
  function handleNivelChange(e) {
    const val = parseInt(e.target.value, 10);
    if (!isNaN(val) && val >= 1 && val <= totalSemestres) {
      setNivel(val);
    } else if (e.target.value === "") {
      setNivel("");
    }
  }

  // Reprobación: 0 a 1
  function handleReprobacionChange(e) {
    const val = parseFloat(e.target.value);
    if (!isNaN(val) && val >= 0 && val <= 1) {
      setTasa(val);
    } else if (e.target.value === "") {
      setTasa("");
    }
  }

  // Prerrequisitos
  function agregarPrerrequisito() {
    if (prerrequisito && !prerrequisitos.includes(prerrequisito)) {
      setPrerrequisitos([...prerrequisitos, prerrequisito]);
      setPrerrequisito("");
    }
  }

  function eliminarPrerrequisito(cod) {
    setPrerrequisitos(prerrequisitos.filter((p) => p !== cod));
  }

  // Guardar cambios
  function verificarCampos() {
    if (!codigo || !nombre || !sct || tipo === "" || tipo === null || tipo === undefined) {
      Swal.fire({
        icon: "warning",
        title: "Campos obligatorios",
        text: "Por favor completa los campos requeridos.",
        confirmButtonColor: "#00A9A3"
      });
      return false;
    }
    return true;
  }

  // Editar asignatura
  function handleGuardarCambios() {
    if (!verificarCampos()) return;
    const asignaturaEditada = {
      ...curso,
      codigo: codigo,
      nombre: nombre,
      creditos: parseInt(sct),
      tel,
      periodo: nivel ? parseInt(nivel) : null,
      tasa,
      tipo: parseInt(tipo),
    };

    const nuevosPrerrequisitos = prerrequisitos.map((p) => ({
      curso: codigo,
      prerrequisito: p
    }));

    onGuardar(asignaturaEditada, nuevosPrerrequisitos);
    Swal.fire({
      icon: "success",
      title: "Asignatura agregada",
      text: `La asignatura "${nombre}" ha sido editada exitosamente.`,
      confirmButtonColor: "#00A9A3"
    });
    onClose();
  }

  // Agregar asignatura
  function handleAgregarAsignatura() {
    if (!verificarCodigoUnico()) return;
    if (!verificarCampos()) return;
    const nuevaAsignatura = {
      codigo: codigo,
      nombre: nombre,
      creditos: parseInt(sct),
      tel,
      tasa,
      tipo: parseInt(tipo),
      periodo: nivel ? parseInt(nivel, 10) : null
    };
    const nuevosPrerrequisitos = prerrequisitos.map((p) => ({
      curso: codigo,
      prerrequisito: p
    }));
    Swal.fire({
      icon: "success",
      title: "Asignatura agregada",
      text: `La asignatura "${nombre}" ha sido agregada exitosamente.`,
      confirmButtonColor: "#00A9A3"
    });
    onGuardar(nuevaAsignatura, nuevosPrerrequisitos);
  }

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h3 className="planificador-title ">{edit ? "Editar asignatura" : "Agregar asignatura"}</h3>
        <div className="form-grid fila-doble">
          <label className="upload-instructions">
            Código<span className="required">*</span>
            <input type="text" value={codigo} onChange={nueva ? (e) => setCodigo(e.target.value) : () => { }}
              disabled={!nueva}
              placeholder="00000"
              required={nueva} />
          </label>
          <label className="upload-instructions">
            Nombre<span className="required">*</span>
            <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ejemplo" required />
          </label>
        </div>

        <div className="form-grid fila-triple">
          <label className="upload-instructions">
            SCT<span className="required">*</span>
            <input type="number" min="1" value={sct} onChange={(e) => setSct(e.target.value)} placeholder="0" required />
          </label>
          <label className="upload-instructions">
            T–E–L
            <input
              type="text"
              inputMode="numeric"
              pattern="\d*"
              value={tel}
              onChange={handleTelChange}
              placeholder="0-0-0"
              maxLength={5}
            />
          </label>
          <label className="form-item">
            <span className="upload-instructions">Tipo<span className="required">*</span></span>
            <select
              className="select-tipo"
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
              required
            >
              {!nueva ? null : <option value="" disabled hidden>Selecciona un tipo</option>}
              <option value="1">Plan común de Ingeniería</option>
              <option value="2">Plan de innovación y emprendimiento</option>
              <option value="3">Departamento de Ingeniería en Obras Civiles</option>
              <option value="4">Departamento de Ingeniería en Minas</option>
              <option value="5">Departamento de Ingeniería Metalúrgica</option>
              <option value="6">Departamento de Ingeniería Mecánica</option>
              <option value="7">Departamento de Ingeniería Informática</option>
              <option value="8">Departamento de Ingeniería Industrial</option>
              <option value="9">Departamento de Ingeniería Geoespacial y Ambiental</option>
              <option value="10">Departamento de Ingeniería Eléctrica</option>
              <option value="11">Departamento Multidisciplinario</option>
              <option value="12">Departamento de Ingeniería Química y Bioprocresos</option>
              <option value="0">Otro</option>

            </select>
          </label>

        </div>

        <div className="form-grid fila-doble">
          <label className="upload-instructions">
            Nivel
            <input
              type="number"
              min="1"
              max={totalSemestres || undefined}
              value={nivel}
              placeholder="0"
              onChange={handleNivelChange}
            />
          </label>
          <label className="upload-instructions">
            Tasa de reprobación
            <input
              type="number"
              min="0"
              max="1"
              step="0.01"
              value={tasa}
              onChange={handleReprobacionChange}
              placeholder="0,25"
            />
          </label>
        </div>

        <div className="prerrequisito-section">
          <label className="form-item">
            <span className="upload-instructions">Código prerrequisito</span>
            <div className="prerreq-row">
              <select
                className="select-prerrequisito"
                value={prerrequisito}
                onChange={(e) => setPrerrequisito(e.target.value)}
              >
                <option value="" disabled hidden>Selecciona un código</option>
                {opciones.map((op) => (
                  <option
                    key={op.value}
                    value={op.value}
                    disabled={prerrequisitos.includes(String(op.value))} // 👈 evita duplicados
                  >
                    {op.label}
                  </option>
                ))}
              </select>
              <button onClick={agregarPrerrequisito} disabled={!prerrequisito}>
                <img src={agregarIcon} alt="Agregar" className="icon-svg" />
              </button>
            </div>
          </label>
          <div className="prerreq-tags">
            {prerrequisitos.map((p) => (
              <span key={p} className="tag">
                {p}
                <button onClick={() => eliminarPrerrequisito(p)}>
                  <img src={eliminarIcon} alt="Eliminar" className="eliminar-icon" />
                </button>
              </span>
            ))}
          </div>
        </div>
        <div className="group-buttons">
          {edit ?
            <button className="btn-guardar" onClick={handleGuardarCambios}>Guardar cambios</button>
            : <button className="btn-guardar" onClick={handleAgregarAsignatura}>Agregar</button>}
          <button className="btn-cancelar" onClick={onClose}>Cancelar</button>
        </div>
      </div>
    </div>
  );
}
