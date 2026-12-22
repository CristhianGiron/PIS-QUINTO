/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          DidacticPlansPage.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Gestiona las planificaciones didácticas y sus recomendaciones dentro del alcance del usuario.
 */

import { UserContent } from '../../../components/ui/UserContent';

import { DidacticPlanContinuity } from '../components/DidacticPlanContinuity';


import { usePracticeRequest, usePracticeWorkspace } from '../../practices/context/PracticeWorkspaceContext';
import { workflowCopy } from '../../../config/roleExperience';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Download,
  ArrowLeft,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import { apiBlob } from '../../../api/client';
import { useAuth } from '../../auth/context/AuthContext';
import { Alert } from '../../../components/ui/Alert';
import { ActionBar, DangerButton, PrimaryButton, SecondaryButton } from '../../../components/ui/ActionBar';
import { ActionMenu } from '../../../components/ui/ActionMenu';
import { DataTable } from '../../../components/ui/DataTable';
import { Field, FileInput, Textarea } from '../../../components/ui/FormControls';
import { SearchableSelect } from '../../../components/ui/SearchableSelect';
import { ModuleTab, ModuleTabs } from '../../../components/ui/ModuleTabs';
import { PageHeader } from '../../../components/ui/PageHeader';
import { SectionCard } from '../../../components/ui/SectionCard';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { PersonCell } from '../../../components/PersonCell';
import { useConfirm } from '../../../components/ui/ConfirmDialog';

const EMPTY_DRAFT = { enrollmentId: '', title: '' };

export function DidacticPlansPage() {
  const apiRequest = usePracticeRequest();
  const workspace = usePracticeWorkspace();
  const { token, roles, profile } = useAuth();
  const confirm = useConfirm();
  const isStudent = roles.includes('ROLE_ESTUDIANTE');
  const isInstitutionalTutor = roles.includes('ROLE_TUTOR_INSTITUCIONAL');
  const operational = !workspace || (workspace.status === 'APPROVED' && !workspace.archived && workspace.courseActive !== false);
  const canCreate = operational && (isStudent || isInstitutionalTutor);
  const canRecommend = operational && roles.some((role) =>
    ['ROLE_TUTOR_INSTITUCIONAL', 'ROLE_TUTOR_PRACTICAS', 'ROLE_DIRECTOR_PRACTICAS', 'ROLE_ADMIN'].includes(role),
  );

  const [plans, setPlans] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState(() => ({ ...EMPTY_DRAFT, enrollmentId: workspace?.id || '' }));
  const [recommendations, setRecommendations] = useState('');
  const [pdfFile, setPdfFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('list');
  function changeDraft(update) { setDraft(current => typeof update === 'function' ? update(current) : update); }

  const selectedPlan = useMemo(
    () => plans.find((plan) => String(plan.id) === String(selectedId)) || null,
    [plans, selectedId],
  );
  const selectedAuthorIsMe = selectedPlan?.authorId && profile?.id
    ? String(selectedPlan.authorId) === String(profile.id)
    : false;
  const canEditSelected = selectedPlan
    ? operational && selectedAuthorIsMe && selectedPlan.status !== 'SUBMITTED'
    : canCreate;
  const planColumns = useMemo(
    () => [
      { key: 'title', header: 'Planificación', render: (row) => row.title || row.planningUnitTitle || 'Planificación' },
      { key: 'courseName', header: 'Paralelo' },
      { key: 'authorName', header: 'Autor', secondary: isStudent },
      !isStudent && { key: 'studentIdentity', header: 'Estudiante', render: row => <PersonCell person={{ ...row, studentFullName: row.studentName }} fallback="Estudiante" /> },
      { key: 'status', header: 'Estado', render: (row) => <StatusBadge status={row.status} /> },
      {
        key: 'actions',
        header: 'Acciones',
        render: (row) => <ActionMenu label={`Opciones de ${row.title || 'planificación'}`} actions={[{ key: 'open', label: 'Abrir planificación', icon: Eye, onClick: () => { setSelectedId(row.id); setActiveTab('view'); } }]} />,
      },
    ].filter(Boolean),
    [isStudent],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [planPayload, enrollmentPayload] = await Promise.all([
        apiRequest(isStudent ? '/api/didactic-plans/me' : '/api/didactic-plans/managed', { token }),
        apiRequest(isStudent ? '/api/enrollments/me' : '/api/enrollments/managed', { token }),
      ]);

      setPlans(Array.isArray(planPayload) ? planPayload : []);
      setEnrollments((Array.isArray(enrollmentPayload) ? enrollmentPayload : [])
        .filter((enrollment) => enrollment.status === 'APPROVED'));
    } catch (requestError) {
      setError(requestError.message || 'No se pudieron cargar las planificaciones.');
    } finally {
      setLoading(false);
    }
  }, [isStudent, token, apiRequest]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (selectedPlan) {
      setDraft(planToDraft(selectedPlan));
      setRecommendations(selectedPlan.recommendations || '');
    }
  }, [selectedPlan]);

  useEffect(() => {
    if (activeTab !== 'form' || selectedId) return;
    const fixedId = workspace?.id ?? (enrollments.length === 1 ? enrollments[0].id : null);
    if (fixedId != null) setDraft(current => String(current.enrollmentId) === String(fixedId) ? current : { ...current, enrollmentId: fixedId });
  }, [activeTab, selectedId, workspace?.id, enrollments]);

  function startNewPlan() {
    setSelectedId(null);
    setDraft({ ...EMPTY_DRAFT, enrollmentId: workspace?.id || (enrollments.length === 1 ? enrollments[0].id : '') });
    setRecommendations('');
    setPdfFile(null);
    setMessage('');
    setError('');
    setActiveTab('form');
  }

  function updateDraft(field, value) {
    changeDraft((current) => ({ ...current, [field]: value }));
  }

  async function savePlan(asDraft = true) {
    setSaving(true);
    setError('');
    setMessage('');

    try {
      const enrollmentId = draft.enrollmentId || workspace?.id;
      if (!enrollmentId) throw new Error('Selecciona la práctica a la que pertenece la planificación.');
      if (!pdfFile && !selectedPlan?.hasUploadedPdf) throw new Error('Adjunta el PDF de planificación antes de continuar.');
      const shouldSubmit = !asDraft;
      const payload = { enrollmentId: Number(enrollmentId), title: pdfFile?.name || selectedPlan?.title || 'Planificación en PDF', draft: true };
      const saved = await apiRequest(
        selectedPlan ? `/api/didactic-plans/${selectedPlan.id}` : '/api/didactic-plans',
        {
          method: selectedPlan ? 'PUT' : 'POST',
          token,
          body: payload,
        },
      );

      setPlans((current) => [...current.filter((plan) => String(plan.id) !== String(saved.id)), saved]);
      setSelectedId(saved.id);

      if (pdfFile) {
        const formData = new FormData();
        formData.append('file', pdfFile);
        await apiRequest(`/api/didactic-plans/${saved.id}/pdf`, {
          method: 'POST',
          token,
          body: formData,
        });
      }

      if (shouldSubmit) {
        await apiRequest(`/api/didactic-plans/${saved.id}/submit`, {
          method: 'PATCH',
          token,
        });
      }

      setMessage(asDraft ? 'Borrador guardado.' : 'Planificación enviada.');
      setSelectedId(saved.id);
      setPdfFile(null);
      await loadData();
    } catch (requestError) {
      setError(requestError.message || 'No se pudo guardar la planificación.');
    } finally {
      setSaving(false);
    }
  }

  async function submitSelected() {
    await savePlan(false);
  }

  async function deleteSelected() {
    if (!selectedPlan) return;

    const accepted = await confirm({
      title: 'Eliminar planificación',
      description: 'Esta acción quitará la planificación del listado.',
      confirmLabel: 'Eliminar',
      tone: 'danger',
    });

    if (!accepted) return;

    try {
      await apiRequest(`/api/didactic-plans/${selectedPlan.id}`, {
        method: 'DELETE',
        token,
      });
      startNewPlan();
      await loadData();
    } catch (requestError) {
      setError(requestError.message || 'No se pudo eliminar la planificación.');
    }
  }

  async function sendRecommendations() {
    if (!selectedPlan) return;

    setSaving(true);
    setError('');
    setMessage('');

    try {
      await apiRequest(`/api/didactic-plans/${selectedPlan.id}/recommendations`, {
        method: 'PATCH',
        token,
        body: { recommendations },
      });
      setMessage('Recomendaciones enviadas.');
      await loadData();
    } catch (requestError) {
      setError(requestError.message || 'No se pudieron enviar las recomendaciones.');
    } finally {
      setSaving(false);
    }
  }

  async function downloadPdf() {
    if (!selectedPlan?.hasUploadedPdf) return;

    try {
      const blob = await apiBlob(`/api/didactic-plans/${selectedPlan.id}/pdf`, token);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = selectedPlan.uploadedPdfFilename || 'planificacion-didactica.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(requestError.message || 'No se pudo descargar el PDF.');
    }
  }

  const listActions = (
          <ActionBar>
            <SecondaryButton icon={RefreshCw} loading={loading} onClick={loadData}>
              Actualizar
            </SecondaryButton>
            {canCreate && (
              <PrimaryButton icon={Plus} onClick={startNewPlan}>
                Nueva planificación
              </PrimaryButton>
            )}
          </ActionBar>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Planificación didáctica"
        title="Planificaciones didácticas"
        description={workflowCopy('plans', roles)}
        helpText={workflowCopy('plans', roles)}
        action={activeTab !== 'list' ? listActions : undefined}
      />

      {message && <Alert tone="success">{message}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <ModuleTabs>
        {canCreate && <ModuleTab active={activeTab === 'form'} onClick={() => setActiveTab('form')}>Formulario</ModuleTab>}
        <ModuleTab active={activeTab === 'list'} onClick={() => setActiveTab('list')}>
          Tabla de planificaciones
        </ModuleTab>
        {selectedPlan && <ModuleTab active={activeTab === 'view'} onClick={() => setActiveTab('view')}>Vista de planificación</ModuleTab>}
      </ModuleTabs>

      {activeTab === 'list' && (
        <SectionCard title="Planificaciones" description={`${plans.length} registro(s)`}>
          <DataTable
            toolbarActions={listActions}
            columns={planColumns}
            emptyText="Aún no hay planificaciones registradas."
            loading={loading}
            rows={plans}
            onRowClick={row => { setSelectedId(row.id); setActiveTab('view'); }}
          />
        </SectionCard>
      )}

      {canCreate && activeTab === 'form' && (
        <SectionCard
          title={selectedPlan ? selectedPlan.title || 'Planificación' : 'Nueva planificación'}
          description={selectedPlan
            ? isStudent
              ? selectedAuthorIsMe ? 'Tu planificación' : 'Planificación de tu práctica'
              : `${selectedPlan.authorName} | ${selectedPlan.studentName}`
            : 'Adjunta el PDF con el formato de planificación que utiliza tu institución.'}
          action={selectedPlan && <StatusBadge status={selectedPlan.status} />}
        >
          <div className="max-w-3xl space-y-4">
            {selectedPlan?.recommendations && <Alert tone="warning">Recomendaciones de {selectedPlan.recommendedByName || 'revisor'}: {selectedPlan.recommendations}</Alert>}
            {!workspace && enrollments.length > 1 && <Field label="Práctica">
              <SearchableSelect options={enrollments.map(enrollment => ({ value: enrollment.id, label: [enrollment.studentFullName, enrollment.practiceName, enrollment.courseName, enrollment.educationalInstitutionName].filter(Boolean).join(' · ') }))}
                disabled={saving || !canEditSelected} value={draft.enrollmentId} onChange={value => updateDraft('enrollmentId', value)}
                placeholder="Selecciona una práctica" searchPlaceholder="Buscar práctica" />
            </Field>}
            <Field label="Documento de planificación (PDF)">
              <FileInput disabled={saving || !canEditSelected} accept="application/pdf,.pdf" onChange={event => setPdfFile(event.target.files?.[0] || null)} />
            </Field>
            <p className="text-sm text-muted">Usa el modelo que corresponda a tu institución. El archivo se conserva en el historial de la práctica.</p>
            {selectedPlan?.hasUploadedPdf && <p className="text-sm text-body">Archivo actual: {selectedPlan.uploadedPdfFilename || 'planificacion.pdf'}</p>}
            <ActionBar>
              {selectedPlan?.hasUploadedPdf && <SecondaryButton icon={Download} onClick={downloadPdf}>Descargar PDF actual</SecondaryButton>}
              {canEditSelected && <>
                <SecondaryButton icon={Save} loading={saving} disabled={!pdfFile && !selectedPlan?.hasUploadedPdf} onClick={() => savePlan(true)}>Guardar como borrador</SecondaryButton>
                <PrimaryButton icon={Send} loading={saving} disabled={!pdfFile && !selectedPlan?.hasUploadedPdf} onClick={submitSelected}>Enviar para revisión</PrimaryButton>
              </>}
              {selectedPlan && selectedAuthorIsMe && selectedPlan.status !== 'SUBMITTED' && <DangerButton icon={Trash2} onClick={deleteSelected}>Eliminar borrador</DangerButton>}
            </ActionBar>
          </div>
        </SectionCard>
      )}

      {activeTab === 'view' && (
        <SectionCard
          title={selectedPlan ? selectedPlan.title || 'Planificación' : 'Vista de planificación'}
          description={selectedPlan
            ? isStudent
              ? selectedAuthorIsMe ? 'Tu planificación' : 'Planificación de tu práctica'
              : `${selectedPlan.authorName} | ${selectedPlan.studentName}`
            : 'Selecciona una planificación desde la tabla.'}
          action={selectedPlan && <ActionBar>
            <StatusBadge status={selectedPlan.status} />
            {canEditSelected && selectedPlan.hasUploadedPdf && <PrimaryButton icon={Send} loading={saving} onClick={submitSelected}>Enviar para revisión</PrimaryButton>}
            <ActionMenu label="Más opciones de la planificación" actions={[
              ...(selectedPlan.hasUploadedPdf ? [{ key: 'download', label: 'Descargar PDF', icon: Download, onClick: downloadPdf }] : []),
              ...(canEditSelected ? [{ key: 'edit', label: 'Editar planificación', icon: Pencil, onClick: () => setActiveTab('form') }] : []),
              { key: 'back', label: 'Volver al listado', icon: ArrowLeft, onClick: () => setActiveTab('list') },
            ]} />
          </ActionBar>}
        >
          {selectedPlan ? (
            <div className="space-y-4">
              <PlanDetail
                hideAuthor={isStudent && selectedAuthorIsMe}
                hideStudent={isStudent}
                plan={selectedPlan}
              />

              <DidacticPlanContinuity plan={selectedPlan} operational={operational} onChanged={loadData} renderSnapshot={historical=><PlanDetail plan={historical} hideAuthor={false} hideStudent={false} />} />
              {canRecommend && selectedPlan.authorType === 'STUDENT' && selectedPlan.status !== 'DRAFT' && !selectedAuthorIsMe && (
                <div className="rounded-lg border border-warning bg-warning-soft p-3 dark:border-warning/40 dark:bg-warning-soft">
                  <Field label="Recomendaciones para corrección">
                    <Textarea value={recommendations} onChange={(event) => setRecommendations(event.target.value)} />
                  </Field>
                  <div className="mt-3 flex justify-end">
                    <SecondaryButton loading={saving} onClick={sendRecommendations}>
                      Enviar recomendaciones
                    </SecondaryButton>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Alert tone="info">Selecciona una planificación desde la tabla para visualizarla.</Alert>
          )}
        </SectionCard>
      )}
    </div>
  );
}

function planToDraft(plan) {
  return { enrollmentId: plan.enrollmentId || '', title: plan.title || 'Planificación en PDF' };
}

function PlanDetail({ plan, hideAuthor = false, hideStudent = false }) {
  return <div className="space-y-4">
    {plan.recommendations && <Alert tone="warning">Recomendaciones de {plan.recommendedByName || 'revisor'}: <UserContent>{plan.recommendations}</UserContent></Alert>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {!hideAuthor && <DetailValue label="Autor" value={plan.authorName} />}
      {!hideStudent && <DetailValue label="Estudiante" value={plan.studentName} />}
      <DetailValue label="Paralelo" value={plan.courseName} />
      <DetailValue label="Institución" value={plan.educationalInstitutionName} />
    </div>
    {plan.hasUploadedPdf ? <div className="rounded-lg border border-line bg-panel-soft p-4 text-sm text-body">Documento adjunto: <span className="font-semibold text-heading">{plan.uploadedPdfFilename || 'planificacion.pdf'}</span></div> : <Alert tone="info">Esta planificación no tiene un PDF adjunto.</Alert>}
  </div>;
}

function DetailValue({ label, value }) {
  return <div className="rounded-lg border border-line bg-panel-soft p-3"><p className="text-xs font-medium uppercase text-muted">{label}</p><p className="mt-1 break-words text-sm font-medium text-heading"><UserContent>{value || '—'}</UserContent></p></div>;
}
