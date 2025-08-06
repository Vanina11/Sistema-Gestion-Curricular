import { Link } from "react-router-dom";
import fileIcon from "../../assets/sidebar/cargar-icon.svg";
import manualIcon from "../../assets/sidebar/ingreso-icon.svg";
import previewIcon from "../../assets/sidebar/visualizar-icon.svg";
import generateIcon from "../../assets/sidebar/generar-icon.svg";
import "../../styles/layout/Sidebar.css";

export default function Sidebar({ sidebarOpen, active, disabled = [], modulo }) {
  const isPlanificador = modulo === "planificador";

  return (
    <aside className={`sidebar ${sidebarOpen ? "open" : "closed"}`}>
      <nav className="sidebar-nav">
        {isPlanificador ? (
          <>
            <SidebarItem
              text="Subir archivo"
              icon={fileIcon}
              active={active === "planificador-subir"}
              to="/planificador-subir"
              disabled={disabled.includes("planificador-subir")}
            />
            <SidebarItem
              text="Ingreso manual"
              icon={manualIcon}
              active={active === "planificador-manual"}
              to="/planificador-manual"
              disabled={disabled.includes("planificador-manual")}
            />
            <SidebarItem
              text="Previsualización"
              icon={previewIcon}
              active={active === "planificador-previsualizacion"}
              to="/planificador-previsualizacion"
              disabled={disabled.includes("planificador-previsualizacion")}
            />
            <SidebarItem
              text="Generar"
              icon={generateIcon}
              active={active === "planificador-resultado"}
              to="/planificador-resultado"
              disabled={disabled.includes("planificador-resultado")}
            />
          </>
        ) : (
          <>
            <SidebarItem
              text="Subir archivo"
              icon={fileIcon}
              active={active === "progreso-subir"}
              to="/progreso-subir"
              disabled={disabled.includes("progreso-subir")}
            />
            <SidebarItem
              text="Simular"
              icon={generateIcon}
              active={active === "progreso-simular"}
              to="/progreso-simular"
              disabled={disabled.includes("progreso-simular")}
            />
          </>
        )}
      </nav>
    </aside>
  );
}

function SidebarItem({ text, icon, active, to = "#", disabled = false }) {
  return (
    <Link
      to={disabled ? "#" : to}
      className={`sidebar-item ${active ? "active" : ""} ${disabled ? "disabled" : ""}`}
      onClick={(e) => disabled && e.preventDefault()}
    >
      <img src={icon} alt={text} className="sidebar-icon" />
      <span className="sidebar-text">{text}</span>
    </Link>
  );
}
