/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          ConfirmDialog.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Implementa el componente ConfirmDialog de la interfaz del SGP.
 */

import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { resolveActionIntent } from '../../utils/actionIntent';
import { Modal } from './Modal';
import { PrimaryButton, SecondaryButton } from './ActionBar';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null);
  const resolverRef = useRef(null);
  const requestIdRef = useRef(0);

  const confirm = useCallback((options = {}) => {
    return new Promise((resolve) => {
      resolverRef.current?.(false);
      resolverRef.current = resolve;
      const nextRequest = {
        cancelLabel: 'Cancelar',
        confirmLabel: 'Confirmar',
        description: 'Esta acción modificará información de la plataforma.',
        tone: 'warning',
        title: 'Confirmar acción',
        ...options,
      };
      nextRequest.id = ++requestIdRef.current;
      nextRequest.requiresDoubleConfirmation = requiresDoubleConfirmation(nextRequest);
      setRequest(nextRequest);
    });
  }, []);

  const close = useCallback((accepted) => {
    const resolver = resolverRef.current;
    resolverRef.current = null;
    setRequest(null);
    resolver?.(accepted);
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {request && <ConfirmModal key={request.id} request={request} onClose={close} />}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const confirm = useContext(ConfirmContext);

  if (!confirm) {
    throw new Error('useConfirm debe usarse dentro de ConfirmProvider');
  }

  return confirm;
}

function ConfirmModal({ request, onClose }) {
  const [finalStep, setFinalStep] = useState(false);
  const Icon = request.tone === 'success' ? CheckCircle2 : AlertTriangle;
  const intent = resolveActionIntent(request.confirmLabel, request.tone === 'danger' ? 'danger' : undefined, request.tone === 'success' ? 'success' : 'info');
  const confirmAction = () => {
    if (request.requiresDoubleConfirmation && !finalStep) {
      setFinalStep(true);
      return;
    }
    onClose(true);
  };
  return <Modal open layer="confirmation" maxWidth="max-w-lg"
    title={finalStep ? 'Confirmación final' : request.title}
    description={finalStep ? `Paso 2 de 2 · Confirma que deseas: ${request.confirmLabel}.` : request.requiresDoubleConfirmation ? `Paso 1 de 2 · ${request.description}` : request.description}
    closeLabel="Cerrar confirmación" icon={Icon} tone={request.tone}
    onClose={() => onClose(false)}
    footer={<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <SecondaryButton intent="neutral" onClick={() => onClose(false)}>{request.cancelLabel}</SecondaryButton>
      <PrimaryButton intent={intent} onClick={confirmAction}>{request.requiresDoubleConfirmation && !finalStep ? 'Continuar' : request.confirmLabel}</PrimaryButton>
    </div>}>
    {finalStep && <div className="mb-3 rounded-lg border border-warning bg-warning-soft p-3 text-sm leading-6 text-warning-strong dark:border-warning/40">Esta acción puede afectar información o accesos de forma importante. Revísala antes de confirmarla.</div>}
    {request.requiresDoubleConfirmation && <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">{finalStep ? 'Último paso · 2 de 2' : 'Confirmación requerida · 1 de 2'}</p>}
    {request.details && <p className="rounded-lg border border-line bg-panel-soft p-3 text-sm leading-6 text-body">{request.details}</p>}
  </Modal>;
}

function requiresDoubleConfirmation(request) {
  if (request.doubleConfirm === false) return false;
  if (request.doubleConfirm === true || request.impact === 'high' || request.tone === 'danger') return true;
  return /eliminar|borrar|retirar|desasignar|desactivar|suspender|bloquear|revocar|archivar|aprobar|rechazar|concluir|resolver y aplicar|asignar (?:la )?(?:práctica|estudiante|tutor)|cambiar (?:grupo|institución|tutor)|quitar (?:portada|logotipo|estudiante|tutor|institución|grupo)|cerrar todas|enviar(?:\s+(?:aviso|documento|formulario|borrador))?|activar (?:periodo|período|cuenta|usuario)|reabrir práctica/i
    .test(`${request.title || ''} ${request.confirmLabel || ''}`);
}
