export function getDisabledSidebarItems(pathname) {
  switch (pathname) {
    case "/planificador-subir":
      return ["planificador-previsualizacion", "planificador-resultado"];
    case "/planificador-manual":
      return ["planificador-previsualizacion", "planificador-resultado"];
    case "/planificador-previsualizacion":
      return ["planificador-manual", "planificador-resultado"];
    case "/planificador-resultado":
      return ["planificador-previsualizacion"];
    case "/progreso-subir":
      return ["progreso-simular"];
    default:
      return [];
  }
}
