/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          StatusBadge.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Implementa el componente StatusBadge de la interfaz del SGP.
 */

import { formatEnum } from '../../utils/format';

const TONE_CLASSES = {
  neutral: 'border-line bg-panel-soft text-body dark:border-line dark:bg-surface-soft dark:text-ink',
  success: 'border-success bg-success-soft text-success-strong dark:border-success/40 dark:bg-success-soft dark:text-success-strong',
  warning: 'border-warning bg-warning-soft text-warning-strong dark:border-warning/40 dark:bg-warning-soft dark:text-warning-strong',
  info: 'border-info bg-info-soft text-info-strong dark:border-info/40 dark:bg-info-soft dark:text-info-strong',
  danger: 'border-danger bg-danger-soft text-danger-strong dark:border-danger/40 dark:bg-danger-soft dark:text-danger-strong',
};

const baseClass =
  'sgp-status-badge inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold leading-none';

const aliases = { approved: 'success', observed: 'warning', corrected: 'info', idle: 'neutral', error: 'danger' };

export function Badge({ tone = 'neutral', children, indicator = true, ...props }) {
  const resolved = aliases[tone] || (TONE_CLASSES[tone] ? tone : 'neutral');
  return <span {...props} data-tone={resolved} className={`${baseClass} ${TONE_CLASSES[resolved]}`}>
    {indicator && <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />}
    {children}
  </span>;
}

export function StatusBadge({ status, label, title }) {
  const value = typeof status === 'boolean' ? (status ? 'ACTIVE' : 'INACTIVE') : status;
  const tone = ['APPROVED','ACTIVE','PRESENT','PDF_RECEIVED','COMPLETED'].includes(value) ? 'success'
    : ['PENDING','NEEDS_CORRECTION','SUSPENDED','LATE'].includes(value) ? 'warning'
    : ['SUBMITTED','SENT','JUSTIFIED'].includes(value) ? 'info'
    : ['LOCKED','REJECTED','ABSENT'].includes(value) ? 'danger' : 'neutral';
  return <Badge tone={tone} data-status={value} title={title}>{label || formatEnum(value)}</Badge>;
}
