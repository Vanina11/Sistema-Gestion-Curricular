import menuIcon from "../../assets/header/menu-icon.svg";
import "../../styles/layout/Header.css";

export default function Header({ titulo, toggleSidebar }) {
  const links = [
    { label: "Inicio", path: "/" },
    { label: "Planificador Curricular", path: "/planificador-subir" },
    { label: "Simulador de Progreso", path: "/progreso-subir" },
    { label: "Simulador de Estudiantes", path: "/estudiantes-progreso" },
  ];

  const filteredLinks = links.filter(link => link.label !== titulo);

  return (
    <header className="header">
      <div className="header-left">
        <button onClick={toggleSidebar} className="menu-button">
          {titulo === "Planificador Curricular" && (
            <img src={menuIcon} alt="Menu Icon" className="menu-icon" />
          )}
        </button>
        <h1 className="header-title">{titulo}</h1>
      </div>

      <nav className="header-nav">
        {filteredLinks.map((link, idx) => (
          <a key={idx} href={link.path} className="option-nav">
            {link.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
