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

  const confirm = useCallback((options = {}) => {
    return new Promise((resolve) => {
      resolverRef.current?.(false);
      resolverRef.current = resolve;
      setRequest({
        cancelLabel: 'Cancelar',
        confirmLabel: 'Confirmar',
        description: 'Esta acción modificará información de la plataforma.',
        tone: 'warning',
        title: 'Confirmar acción',
        ...options,
      });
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
      {request && <ConfirmModal request={request} onClose={close} />}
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
  const Icon = request.tone === 'success' ? CheckCircle2 : AlertTriangle;
  const intent = resolveActionIntent(request.confirmLabel, request.tone === 'danger' ? 'danger' : undefined, request.tone === 'success' ? 'success' : 'info');
  return <Modal open layer="confirmation" maxWidth="max-w-lg"
    title={request.title} description={request.description}
    closeLabel="Cerrar confirmación" icon={Icon} tone={request.tone}
    onClose={() => onClose(false)}
    footer={<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <SecondaryButton intent="neutral" onClick={() => onClose(false)}>{request.cancelLabel}</SecondaryButton>
      <PrimaryButton intent={intent} onClick={() => onClose(true)}>{request.confirmLabel}</PrimaryButton>
    </div>}>
    {request.details && <p className="rounded-lg border border-line bg-panel-soft p-3 text-sm leading-6 text-body">{request.details}</p>}
  </Modal>;
}
