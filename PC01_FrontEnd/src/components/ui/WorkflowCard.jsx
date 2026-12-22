/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          WorkflowCard.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Implementa el componente WorkflowCard de la interfaz del SGP.
 */

import { ArrowRight, FolderOpen, Image as ImageIcon } from 'lucide-react';
import { IconTile } from './IconTile';
import { EntityImage } from './EntityImage';

export function WorkflowCard({ title, description, onClick, Icon = FolderOpen, area = 'practice', contentTitle = false, imagePath, coverColor = '#64748b', coverPlaceholder = '' }) {
  const showCover = Boolean(imagePath || coverPlaceholder);
  return (
    <button type="button" onClick={onClick} data-area={area} data-cover={showCover ? 'true' : undefined} className="sgp-workflow-card text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus">
      {imagePath ? <><EntityImage path={imagePath} className="sgp-workflow-cover" /><span aria-hidden="true" className="sgp-workflow-color-stripe" style={{ '--practice-cover-color': coverColor }} /></> : showCover ? <span className="sgp-workflow-cover-placeholder" style={{ '--practice-cover-color': coverColor }}><ImageIcon size={22} aria-hidden="true" /><span>{coverPlaceholder}</span></span> : <IconTile className="sgp-workflow-icon" icon={Icon} />}
      <span className="sgp-workflow-copy">
        <span translate={contentTitle ? 'no' : undefined} className="block font-semibold leading-snug text-heading">{title}</span>
        <span className="mt-2 block text-sm leading-6 text-body">{description}</span>
      </span>
      <span className="sgp-workflow-arrow" aria-hidden="true"><ArrowRight size={17} /></span>
    </button>
  );
}
