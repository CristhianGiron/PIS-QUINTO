/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          PracticeFormsPage.jsx
 * @fecha         2026-11-11 10:29:41
 * @nota          Gestiona los formularios de entrevistas y observación asociados a las prácticas.
 */

import { Select as SystemSelect } from "../../../components/ui/FormControls";
import { SecondaryButton } from "../../../components/ui/ActionBar";
import { ActionMenu } from "../../../components/ui/ActionMenu";
import { Alert } from "../../../components/ui/Alert";
import { DataTable } from "../../../components/ui/DataTable";
import { DraftRecovery } from "../../../components/ui/DraftRecovery";
import { Eye, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { FORM_MODES } from "../model/formConfig";
import { ModuleTab, ModuleTabs } from "../../../components/ui/ModuleTabs";
import { PageHeader } from "../../../components/ui/PageHeader";
import { PracticeFormBuilder } from "../components/PracticeFormBuilder";
import { PracticeFormDetail } from "../components/PracticeFormDetail";
import { SectionCard } from "../../../components/ui/SectionCard";
import { StatusBadge } from "../../../components/ui/StatusBadge";
import { buildCreatePayload, emptyDraft, formToDraft, isApprovedEnrollment, targetRoleLabel } from "../model/formPayloads";
import { formatDateTime } from "../../../utils/format";
import { apiBlob, unwrapPage } from "../../../api/client";
import { useAuth } from "../../auth/context/AuthContext";
import { useCallback, useEffect, useRef, useState } from "react";
import { useConfirm } from "../../../components/ui/ConfirmDialog";
import { usePracticeRequest, usePracticeWorkspace } from "../../practices/context/PracticeWorkspaceContext";
import { useRecoverableDraft } from "../../../hooks/useRecoverableDraft";
import { workflowCopy } from "../../../config/roleExperience";
import { PersonCell } from '../../../components/PersonCell';

export function PracticeFormsPage({ mode = 'interviews' }) {
  const apiRequest = usePracticeRequest();
  const workspace = usePracticeWorkspace();
  const { token, roles } = useAuth();
  const confirm = useConfirm();
  const operational = !workspace || (workspace.status === 'APPROVED' && !workspace.archived && workspace.courseActive !== false);
  const config = FORM_MODES[mode] || FORM_MODES.interviews;
  const isStudent = roles.includes('ROLE_ESTUDIANTE');
  const canResolveAssigned =
    config.showAssigned &&
    (roles.includes('ROLE_TUTOR_INSTITUCIONAL') || roles.includes('ROLE_DIRECTORA_INSTITUCION'));
  const canReviewManaged =
    roles.includes('ROLE_TUTOR_PRACTICAS') ||
    roles.includes('ROLE_DIRECTOR_PRACTICAS') ||
    roles.includes('ROLE_ADMIN');
  const [activeView, setActiveView] = useState(
    isStudent ? 'mine' : canResolveAssigned ? 'assigned' : 'managed'
  );
  const [myForms, setMyForms] = useState([]);
  const [assignedForms, setAssignedForms] = useState([]);
  const [managedForms, setManagedForms] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [selectedForm, setSelectedForm] = useState(null);
  const detailSectionRef = useRef(null);
  const shouldScrollToDetailRef = useRef(false);
  const [editingForm, setEditingForm] = useState(null);
  const [draft, setDraft] = useState(() => emptyDraft(mode));
  const recovery = useRecoverableDraft(`practice-forms:${mode}:${workspace?.id || 'global'}:${editingForm?.id || 'new'}`, setDraft, activeView==='create');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sendingDraft, setSendingDraft] = useState(false);
  const [uploadingCompletedPdf, setUploadingCompletedPdf] = useState(false);
  const [completedPdfPreviewUrl, setCompletedPdfPreviewUrl] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (activeView === 'create' && !isStudent) {
      setActiveView(canResolveAssigned ? 'assigned' : canReviewManaged ? 'managed' : 'mine');
    }

    if (activeView === 'assigned' && !canResolveAssigned) {
      setActiveView(isStudent ? 'mine' : canReviewManaged ? 'managed' : 'mine');
    }

    if (activeView === 'managed' && !canReviewManaged) {
      setActiveView(isStudent ? 'mine' : canResolveAssigned ? 'assigned' : 'mine');
    }
  }, [activeView, canResolveAssigned, canReviewManaged, isStudent]);

  const loadFormDetail = useCallback(
    async (id) => {
      if (!id) {
        setSelectedForm(null);
        return null;
      }

      const payload = await apiRequest(`/api/practice-forms/${id}`, { token });
      setSelectedForm(payload);
      return payload;
    },
    [token, apiRequest]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      if (isStudent) {
        const [formsPayload, enrollmentsPayload] = await Promise.all([
          apiRequest(config.listEndpoint, { token }),
          apiRequest('/api/enrollments/me', { token }),
        ]);

        setMyForms(Array.isArray(formsPayload) ? formsPayload : []);
        setEnrollments(
          unwrapPage(enrollmentsPayload).filter(isApprovedEnrollment)
        );
      }

      if (canResolveAssigned) {
        const payload = await apiRequest('/api/practice-forms/assigned', { token });
        setAssignedForms(Array.isArray(payload) ? payload : []);
      }

      if (canReviewManaged) {
        const payload = await apiRequest(config.managedEndpoint, { token });
        setManagedForms(Array.isArray(payload) ? payload : []);
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [canResolveAssigned, canReviewManaged, config.listEndpoint, config.managedEndpoint, isStudent, token, apiRequest]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (shouldScrollToDetailRef.current && selectedForm) {
      shouldScrollToDetailRef.current = false;
      detailSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      detailSectionRef.current?.focus({ preventScroll: true });
    }
  }, [selectedForm]);

  useEffect(() => {
    let objectUrl = '';
    let cancelled = false;
    if (selectedForm?.completedPdfUrl) {
      apiBlob(selectedForm.completedPdfUrl, token).then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setCompletedPdfPreviewUrl(objectUrl);
      }).catch((requestError) => {
        if (!cancelled) setError(requestError.message || 'No se pudo abrir el PDF firmado.');
      });
    } else {
      setCompletedPdfPreviewUrl('');
    }
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [selectedForm?.id, selectedForm?.completedPdfUrl, token]);

  const [recipientView,setRecipientView]=useState('pending');
  const recipientForms=assignedForms.filter(form=>recipientView==='pending'?form.status==='SENT':form.status==='PDF_RECEIVED');
  const visibleForms = activeView === 'assigned' ? recipientForms : activeView === 'managed' ? managedForms : myForms;
  const selectedIsAssigned = assignedForms.some((form) => form.id === selectedForm?.id);
  const selectedIsMine = myForms.some((form) => form.id === selectedForm?.id);
  const canUploadSignedPdfSelected =
    operational && (selectedForm?.status === 'SENT' || (selectedForm?.status === 'PDF_RECEIVED' && !selectedForm?.completedPdfUrl)) &&
    ((canResolveAssigned && selectedIsAssigned) ||
      (config.studentIsRecipient && isStudent && selectedIsMine));
  const canEditDraftSelected = operational && isStudent && selectedIsMine && selectedForm?.status === 'DRAFT';

  async function handleViewForm(id) {
    shouldScrollToDetailRef.current = true;

    try {
      await loadFormDetail(id);
    } catch (requestError) {
      shouldScrollToDetailRef.current = false;
      setError(requestError.message);
    }
  }

  const formColumns = [
    { key: 'title', header: config.singular[0].toUpperCase() + config.singular.slice(1) },
    { key: 'courseName', header: 'Paralelo' },
    activeView === 'assigned'
      ? { key: 'studentIdentity', header: 'Estudiante', render: row => <PersonCell person={row} fallback="Estudiante" /> }
      : activeView === 'managed'
        ? { key: 'studentIdentity', header: 'Estudiante', render: row => <PersonCell person={row} fallback="Estudiante" /> }
      : config.studentIsRecipient
        ? activeView === 'mine'
          ? null
          : { key: 'target', header: 'Destinatario', render: () => 'Estudiante' }
        : { key: 'target', header: 'Asignado a', render: (row) => row.target || targetRoleLabel(row.targetRole) },
    {
      key: 'status',
      header: 'Estado',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'createdAt',
      header: 'Creado',
      render: (row) => formatDateTime(row.createdAt),
    },
    {
      key: 'actions',
      header: 'Acciones',
      render: (row) => (
        <ActionMenu label={`Opciones de ${config.singular}`} actions={[
          { key: 'view', label: 'Abrir', icon: Eye, onClick: () => handleViewForm(row.id) },
          ...(operational && isStudent && activeView === 'mine' && row.status === 'DRAFT'
            ? [{ key: 'edit', label: 'Editar borrador', icon: Pencil, onClick: () => handleEditDraft(row) }]
            : []),
          ...(operational && isStudent && activeView === 'mine' && (row.status !== 'PDF_RECEIVED' || config.studentIsRecipient)
            ? [{ key: 'delete', label: 'Eliminar', icon: Trash2, onClick: () => handleDeleteForm(row), tone: 'danger' }]
            : []),
        ]} />
      ),
    },
  ].filter(Boolean);

  async function persistDraft(nextDraft, asDraft) {
    const payload = {
      ...buildCreatePayload(nextDraft, config),
      draft: asDraft,
    };

    if (editingForm?.id) {
      const updated = await apiRequest(`/api/practice-forms/${editingForm.id}`, {
        method: 'PUT',
        token,
        body: { ...payload, draft: true },
      });

      if (!asDraft) {
        return apiRequest(`/api/practice-forms/${editingForm.id}/send`, {
          method: 'POST',
          token,
        });
      }

      return updated;
    }

    return apiRequest(config.createEndpoint, {
      method: 'POST',
      token,
      body: payload,
    });
  }

  async function handleSaveDraft(event) {
    event.preventDefault();

    const accepted = await confirm({
      title: `Guardar borrador`,
      description: `La ${config.singular} quedará privada y podrás editarla antes de enviarla.`,
      details: draft.title || config.singular,
      confirmLabel: 'Guardar borrador',
      tone: 'warning',
    });

    if (!accepted) {
      return;
    }

    setSaving(true);
    setError('');
    setMessage('');

    try {
      const saved = await persistDraft(draft, true);

      setMessage('Borrador guardado correctamente.');
      setEditingForm(saved);
      recovery.markClean();
      setDraft(emptyDraft(mode));
      setActiveView('mine');
      await loadData();
      await loadFormDetail(saved.id);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleSendForm(event) {
    event.preventDefault();

    const accepted = await confirm({
      title: editingForm?.id ? `Enviar borrador` : `Crear y enviar ${config.singular}`,
      description: config.studentIsRecipient
        ? 'La ficha quedará disponible para descargarla, completarla a mano y subir el PDF firmado.'
        : 'El PDF en blanco quedará disponible para el destinatario.',
      details: draft.title || config.singular,
      confirmLabel: 'Enviar',
      tone: 'warning',
    });

    if (!accepted) {
      return;
    }

    setSaving(true);
    setError('');
    setMessage('');

    try {
      const sent = await persistDraft(draft, false);

      setMessage(config.studentIsRecipient ? 'Ficha enviada correctamente.' : 'Entrevista enviada correctamente.');
      setEditingForm(null);
      recovery.markClean();
      setDraft(emptyDraft(mode));
      setActiveView('mine');
      await loadData();
      await loadFormDetail(sent.id);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleEditDraft(form) {
    if (!form?.id) return;

    setSaving(true);
    setError('');
    setMessage('');

    try {
      const detail = await loadFormDetail(form.id);
      setEditingForm(detail);
      setDraft(formToDraft(detail, mode));
      setActiveView('create');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  function handleNewDraft() {
    setEditingForm(null);
    setDraft(emptyDraft(mode));
    setSelectedForm(null);
    setActiveView('create');
  }

  async function handleSendSelectedDraft() {
    if (!selectedForm?.id) return;

    const accepted = await confirm({
      title: 'Enviar borrador',
      description: `La ${config.singular} dejara de ser editable y pasará al destinatario para completar en papel.`,
      details: selectedForm.title,
      confirmLabel: 'Enviar',
      tone: 'warning',
    });

    if (!accepted) return;

    setSendingDraft(true);
    setError('');
    setMessage('');

    try {
      const sent = await apiRequest(`/api/practice-forms/${selectedForm.id}/send`, {
        method: 'POST',
        token,
      });

      setMessage(`${config.singular[0].toUpperCase() + config.singular.slice(1)} enviada correctamente.`);
      await loadData();
      setSelectedForm(sent);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSendingDraft(false);
    }
  }

  async function handleDeleteForm(form) {
    if (!form?.id || !isStudent || activeView !== 'mine' || (form.status === 'PDF_RECEIVED' && !config.studentIsRecipient)) return;
    const accepted = await confirm({
      title: `Eliminar ${config.singular}`,
      description: 'Se quitará de tu lista. Los formularios con PDF firmado recibido se conservan en el historial.',
      details: form.title,
      confirmLabel: 'Eliminar',
      tone: 'danger',
    });
    if (!accepted) return;

    setSaving(true);
    setError('');
    setMessage('');
    try {
      await apiRequest(`/api/practice-forms/${form.id}`, { method: 'DELETE', token });
      if (selectedForm?.id === form.id) setSelectedForm(null);
      await loadData();
      setMessage(`${config.singular[0].toUpperCase() + config.singular.slice(1)} eliminada.`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDownloadBlankPdf() {
    if (!selectedForm?.id) return;
    try {
      const blob = await apiBlob(`/api/practice-forms/${selectedForm.id}/pdf/blank`, token);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Formato de ${config.singular} ${selectedForm.id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (requestError) {
      setError(requestError.message || 'No se pudo descargar la entrevista en blanco.');
    }
  }

  async function handleDownloadCompletedPdf(form = selectedForm) {
    if (!form?.completedPdfUrl) return;
    try {
      const blob = await apiBlob(form.completedPdfUrl, token);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = form.completedPdfFilename || `Documento firmado ${form.id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (requestError) {
      setError(requestError.message || 'No se pudo descargar el PDF firmado.');
    }
  }

  async function handleUploadCompletedPdf(file) {
    if (!selectedForm?.id || !file) return;
    setUploadingCompletedPdf(true);
    setError('');
    setMessage('');
    try {
      const body = new FormData();
      body.append('file', file);
      await apiRequest(`/api/practice-forms/${selectedForm.id}/completed-pdf`, {
        method: 'POST', token, body,
      });
      setMessage('PDF firmado recibido. Ya está disponible para visualizarlo.');
      await loadData();
      await loadFormDetail(selectedForm.id);
    } catch (requestError) {
      setError(requestError.message || 'No se pudo cargar el PDF firmado.');
    } finally {
      setUploadingCompletedPdf(false);
    }
  }

  const listActions = (
          <SecondaryButton icon={RefreshCw} loading={loading} onClick={loadData} type="button">
            Actualizar
          </SecondaryButton>
  );

  return (
    <>
      <PageHeader
        eyebrow={config.eyebrow}
        title={config.title}
        description={workflowCopy(mode === 'observations' ? 'observations' : 'forms', roles)}
        helpText={workflowCopy(mode === 'observations' ? 'observations' : 'forms', roles)}
        action={activeView === 'create' ? listActions : undefined}
      />

      {error && <Alert tone="error">{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      <SectionCard className="print:hidden">
        <ModuleTabs>
          {[
            isStudent && ['mine', config.mineTab],
            canResolveAssigned && ['assigned', 'Mis entrevistas'],
            canReviewManaged && ['managed', 'PDF recibidos'],
            isStudent && operational && ['create', config.createTab],
          ]
            .filter(Boolean)
            .map(([id, label]) => (
              <ModuleTab
                active={activeView === id}
                key={id}
                onClick={() => (id === 'create' ? handleNewDraft() : setActiveView(id))}
              >
                {label}
              </ModuleTab>
            ))}
        </ModuleTabs>
      </SectionCard>

      {activeView === 'create' ? (
        <div className="space-y-4"><DraftRecovery draft={recovery} disabled={saving} />
          <PracticeFormBuilder
            draft={draft}
            editing={Boolean(editingForm)}
            enrollments={enrollments}
            mode={mode}
            loading={loading}
            saving={saving}
            setDraft={setDraft}
            onDraftChange={recovery.change}
            config={config}
            onSaveDraft={handleSaveDraft}
            onSend={handleSendForm}
          /></div>
      ) : (
        <div className="grid grid-cols-1 gap-5">
          <SectionCard
            className="print:hidden"
            title={
              activeView === 'assigned'
                ? config.assignedTitle
                : activeView === 'managed'
                  ? `${config.plural[0].toUpperCase() + config.plural.slice(1)} con PDF recibido`
                  : config.createdTitle
            }
            description={
              activeView === 'assigned'
                ? `Consulta los documentos enviados y los PDF firmados que ya recibiste.`
                : activeView === 'managed'
                  ? `Selecciona una ${config.singular} para consultar el PDF y sus datos.`
                : `Selecciona una ${config.singular} para consultar el PDF y sus datos.`
            }
          >
            {activeView==='assigned'&&<div className="mb-4"><label className="text-sm text-body">Mostrar documentos<SystemSelect aria-label="Estado de los documentos asignados" className="ml-3 !w-auto" value={recipientView} onChange={e=>setRecipientView(e.target.value)}><option value="pending">Pendientes de recibir</option><option value="received">PDF recibidos</option></SystemSelect></label></div>}
            <DataTable
              toolbarActions={listActions}
              columns={formColumns}
              ownRecords={activeView === 'mine'}
              emptyText={loading ? `Cargando ${config.plural}` : config.emptyText}
              loading={loading}
              rows={visibleForms}
              detailsTitle={config.singular[0].toUpperCase() + config.singular.slice(1)}
              detailsDescription="Datos principales del instrumento seleccionado."
              renderDetails={row => (
                <dl className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2"><dt className="text-sm text-muted">Nombre</dt><dd className="mt-1 break-words text-heading">{row.title || '—'}</dd></div>
                  {row.description && <div className="sm:col-span-2"><dt className="text-sm text-muted">Descripción</dt><dd className="mt-1 whitespace-pre-wrap break-words text-heading">{row.description}</dd></div>}
                  <div><dt className="text-sm text-muted">Paralelo</dt><dd className="mt-1 text-heading">{row.courseName || '—'}</dd></div>
                  <div><dt className="text-sm text-muted">Destinatario</dt><dd className="mt-1 text-heading">{config.studentIsRecipient ? 'Estudiante' : row.target || targetRoleLabel(row.targetRole) || '—'}</dd></div>
                  <div><dt className="text-sm text-muted">Estado</dt><dd className="mt-1"><StatusBadge status={row.status} /></dd></div>
                  <div><dt className="text-sm text-muted">Creado</dt><dd className="mt-1 text-heading">{formatDateTime(row.createdAt)}</dd></div>
                  {row.completedPdfUploadedAt && <div><dt className="text-sm text-muted">PDF recibido</dt><dd className="mt-1 text-heading">{formatDateTime(row.completedPdfUploadedAt)}</dd></div>}
                </dl>
              )}
              onRowClick={row => handleViewForm(row.id)}
            />
          </SectionCard>

          <div
            className="scroll-mt-24"
            ref={detailSectionRef}
            tabIndex={-1}
          >
            <PracticeFormDetail
              canUploadSignedPdf={canUploadSignedPdfSelected}
              canEditDraft={canEditDraftSelected}
              hideOwnIdentity={isStudent && selectedIsMine}
              config={config}
              form={selectedForm}
              uploadingCompletedPdf={uploadingCompletedPdf}
              completedPdfPreviewUrl={completedPdfPreviewUrl}
              sendingDraft={sendingDraft}
              onEditDraft={handleEditDraft}
              onDownloadBlankPdf={handleDownloadBlankPdf}
              onDownloadCompletedPdf={handleDownloadCompletedPdf}
              onSendDraft={handleSendSelectedDraft}
              onUploadCompletedPdf={handleUploadCompletedPdf}
            />
          </div>
        </div>
      )}
    </>
  );
}

export function ObservationFormsPage() {
  return <PracticeFormsPage mode="observations" />;
}
