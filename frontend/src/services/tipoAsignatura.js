export const TIPOS_ASIGNATURA = [
  {
    value: 1,
    label: "Plan común de ingeniería",
    tag: "plan-comun",
  },
  {
    value: 2,
    label: "Plan de innovación y emprendimiento",
    tag: "innovacion",
  },
  {
    value: 3,
    label: "Departamento de Ingeniería en Obras Civiles",
    tag: "obras-civiles",
  },
  {
    value: 4,
    label: "Departamento de Ingeniería en Minas",
    tag: "minas",
  },
  {
    value: 5,
    label: "Departamento de Ingeniería Metalúrgica",
    tag: "metalurgia",
  },
  {
    value: 6,
    label: "Departamento de Ingeniería Mecánica",
    tag: "mecanica",
  },
  {
    value: 7,
    label: "Departamento de Ingeniería Informática",
    tag: "diinf",
  },
  {
    value: 8,
    label: "Departamento de Ingeniería Industrial",
    tag: "industrial",
  },
  {
    value: 9,
    label: "Departamento de Ingeniería Geoespacial y Ambiental",
    tag: "geoespacial",
  },
  {
    value: 10,
    label: "Departamento de Ingeniería Eléctrica",
    tag: "electrica",
  },
  {
    value: 11,
    label: "Departamento Multidisciplinario",
    tag: "multidisciplinario",
  },
  {
    value: 12,
    label: "Departamento de Ingeniería Química y Bioprocesos",
    tag: "quimica",
  },
  {
    value: 0,
    label: "Otro",
    tag: "otro",
  }
];


export const getTipoAsignaturaLabel = (value) => {
  const tipo = TIPOS_ASIGNATURA.find(t => t.value === value);
  return tipo ? [tipo.label, tipo.tag] : ["", ""];
}