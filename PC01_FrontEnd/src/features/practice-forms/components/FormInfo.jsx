/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          FormInfo.jsx
 * @fecha         2026-11-11 10:29:41
 * @nota          Implementa el componente FormInfo de la interfaz del SGP.
 */

import { UserContent } from '../../../components/ui/UserContent';

export function InfoLine({ fallback = '-', label, value, staticValue = false }) {
  const display = value === 0 ? 0 : value || fallback;
  return (
    <div className="practice-form-print-info-line">
      <p className="text-xs font-semibold uppercase text-body">{label}</p>
      <p className="mt-1 font-semibold text-heading dark:text-heading">{staticValue ? display : <UserContent>{display}</UserContent>}</p>
    </div>
  );
}

