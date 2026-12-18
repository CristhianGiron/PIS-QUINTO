/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          PracticeStatusBadge.jsx
 * @fecha         2026-12-07 00:04:08
 * @nota          Implementa el componente PracticeStatusBadge de la interfaz del SGP.
 */

import { StatusBadge } from '../../../components/ui/StatusBadge';

// La habilitación de una práctica no equivale a aprobar sus documentos.
export function PracticeStatusBadge({ practice }) {
  const status = practice.archived ? 'ARCHIVED' : practice.status;
  const labels = {
    APPROVED: practice.courseActive === false ? 'Solo consulta' : 'En curso',
    PENDING: 'Pendiente de habilitación',
    COMPLETED: 'Finalizada',
    SUSPENDED: 'Pausada',
    WITHDRAWN: 'Retirada',
    ARCHIVED: 'Aprobada · en historial',
  };
  return <StatusBadge status={status} label={labels[status]}
    title={status === 'APPROVED' && practice.courseActive !== false
      ? 'Puedes trabajar en esta práctica. Sus documentos se aprueban por separado.'
      : undefined} />;
}
