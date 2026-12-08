/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          IconTile.jsx
 * @fecha         2026-12-07 01:24:11
 * @nota          Implementa el componente IconTile de la interfaz del SGP.
 */

export function IconTile({ icon: Icon, tone = 'brand', className = '', children }) {
  return <span className={`sgp-icon-tile ${className}`} data-tone={tone} aria-hidden="true">
    {Icon ? <Icon size={18} /> : children}
  </span>;
}
