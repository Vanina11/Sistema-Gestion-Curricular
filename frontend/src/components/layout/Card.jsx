import { Link } from "react-router-dom";
import "../../styles/layout/Card.css";

export default function Card({ title, description, icon, to }) {
  return (
    <Link to={to} className="card-box">
      <img src={icon} alt={title} className="card-icon" />
      <h2 className="card-title">{title}</h2>
      <p className="card-description">{description}</p>
    </Link>
  );
}
