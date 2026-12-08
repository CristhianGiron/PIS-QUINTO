/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          UserContent.jsx
 * @fecha         2026-12-06 22:13:04
 * @nota          Implementa el componente UserContent de la interfaz del SGP.
 */

// Preserve record text, even when it is identical to a translated interface label.
export function UserContent({ children }) {
  return <span data-sgp-no-translate="" translate="no">{children}</span>;
}

export function isInterfaceValueKey(key = '') {
  return /^(status|state|enabled|active|locked|archived|deleted|visible|read|type|role|roles|targetRole|authorRole)$/i.test(key)
    || /(?:Status|State)$/.test(key);
}
