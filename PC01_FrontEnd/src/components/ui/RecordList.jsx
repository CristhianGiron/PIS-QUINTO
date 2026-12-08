/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          RecordList.jsx
 * @fecha         2026-12-07 11:08:36
 * @nota          Implementa el componente RecordList de la interfaz del SGP.
 */

import { ArrowRight } from 'lucide-react';

export function RecordList({ children, label = 'Registros disponibles', className = '' }) {
  return <div role="list" aria-label={label} className={`overflow-hidden rounded-[var(--sgp-radius-surface)] border border-line bg-panel ${className}`}>{children}</div>;
}

export function RecordRow({ title, detail, context, hint, status, onClick, actionLabel = 'Abrir práctica', className = '', ...props }) {
  return <div role="listitem" className="border-b border-line last:border-b-0">
    <button {...props} type="button" onClick={onClick}
      className={`sgp-record-row grid w-full min-w-0 gap-3 p-4 text-left hover:bg-panel-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-focus md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto] md:items-center ${className}`}>
      <span className="min-w-0">
        <span data-record-title className="block break-words text-sm font-semibold text-heading">{title}</span>
        {detail && <span className="mt-1 block text-xs leading-5 text-muted">{detail}</span>}
      </span>
      <span className="min-w-0">
        {context && <span className="block break-words text-sm text-body">{context}</span>}
        {hint && <span className="mt-1 block text-xs leading-5 text-muted">{hint}</span>}
      </span>
      <span className="flex flex-wrap items-center justify-between gap-3 md:flex-col md:items-end md:gap-2">
        {status}
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-primary">{actionLabel}<ArrowRight aria-hidden="true" size={16} /></span>
      </span>
    </button>
  </div>;
}
