/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          Modal.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Implementa el componente Modal de la interfaz del SGP.
 */

import { useDialogFocus } from '../../hooks/useDialogFocus';
import { useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { IconButton } from './IconButton';
import { IconTile } from './IconTile';
import { getPortalRoot } from '../../utils/portal';

function cx(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function Modal({
  children,
  closeLabel = 'Cerrar',
  icon,
  tone = 'brand',
  layer = 'dialog',
  className = '',
  description,
  footer,
  labelledBy,
  maxWidth = 'max-w-4xl',
  onClose,
  open,
  title,
}) {
  const confirmation = layer === 'confirmation';
  const portalRoot = getPortalRoot();
  const dialogRef = useRef(null);

  const generatedId = useId();
  const titleId = labelledBy || `sgp-dialog-${generatedId}`;
  useDialogFocus(open, dialogRef, onClose);

  if (!open || !portalRoot) {
    return null;
  }

  return createPortal(
    <>
      <div
        aria-hidden="true"
        className="sgp-dialog-backdrop fixed inset-0 bg-black/45 dark:bg-black/65"
        data-confirm-overlay={confirmation || undefined}
        style={{ zIndex: confirmation ? 100002 : 100000 }}
      />
      <div
        aria-labelledby={title ? titleId : undefined}
        aria-label={!title ? "Diálogo" : undefined}
        aria-modal="true"
        aria-describedby={description ? `${titleId}-description` : undefined}
        data-confirm-dialog={confirmation || undefined}
        className="sgp-modal-dialog fixed inset-0 flex items-center justify-center px-3 py-4 sm:px-4 sm:py-6"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) {
            onClose?.();
          }
        }}
        role="dialog"
        tabIndex={-1}
        ref={dialogRef}
        style={{ zIndex: confirmation ? 100003 : 100001 }}
      >
        <div
          className={cx(
            'sgp-dialog-panel flex max-h-[calc(100vh-2rem)] w-full flex-col overflow-hidden rounded-[var(--sgp-radius-surface)] border border-line bg-panel text-ink shadow-soft dark:border-line dark:bg-surface dark:text-ink dark:shadow-soft sm:max-h-[calc(100vh-3rem)]',
            maxWidth,
            className,
          )}
        >
          {(title || description || onClose) && (
            <div className="sgp-dialog-header flex items-start gap-3 border-b border-line p-4">
              {icon && <IconTile icon={icon} tone={tone} />}
              <div className="min-w-0 flex-1">
                {title && (
                  <h2
                    className="text-base font-semibold leading-tight text-heading"
                    id={titleId}
                  >
                    {title}
                  </h2>
                )}
                {description && (
                  <p id={`${titleId}-description`} className="mt-1 text-sm leading-6 text-body">
                    {description}
                  </p>
                )}
              </div>
              {onClose && (
                <IconButton label={closeLabel} icon={X} onClick={onClose} />
              )}
            </div>
          )}
          <div className="sgp-dialog-content min-h-0 overflow-y-auto p-4">
            {children}
          </div>
          {footer && (
            <div className="sgp-dialog-footer border-t border-line p-4">
              {footer}
            </div>
          )}
        </div>
      </div>
    </>,
    portalRoot,
  );
}
