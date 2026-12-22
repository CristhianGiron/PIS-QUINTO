/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          EndpointModule.jsx
 * @fecha         2026-11-11 10:29:41
 * @nota          Implementa el componente EndpointModule de la interfaz del SGP.
 */

import { ActionBar, PrimaryButton, SecondaryButton } from "../../../../components/ui/ActionBar";
import { ActionMenu } from "../../../../components/ui/ActionMenu";
import { Alert } from "../../../../components/ui/Alert";
import { CheckCircle2, Download, Eye, List, Pencil, Plus, RefreshCw, Save, Send } from "lucide-react";
import { DataInspector, DocumentApprovalStatus } from "../DataInspector";
import { DataTable } from "../../../../components/ui/DataTable";
import { DocumentDraftStatus, getDocumentReadiness } from "./DocumentReadiness";
import { DraftRecovery } from "../../../../components/ui/DraftRecovery";
import { EditorActions } from "../../../../components/ui/EditorActions";
import { EntitySelect } from "../../../../components/ui/EntitySelect";
import { Field } from "../../../../components/ui/FormControls";
import { FormFeedback } from "../../../../components/ui/FormFeedback";
import { GuidedForm } from "../../../../components/forms/GuidedForm";
import { ListFilters } from "./ListFilters";
import { ListToolbar } from "../../../../components/ui/ListToolbar";
import { ModuleTab, ModuleTabs } from "../../../../components/ui/ModuleTabs";
import { ReviewFeedbackForm, ReviewWorkspace } from "./DocumentReview";
import { SectionCard } from "../../../../components/ui/SectionCard";
import { StatusBadge } from "../../../../components/ui/StatusBadge";
import { PersonCell } from "../../../../components/PersonCell";
import { StructuredForm } from "../../../../components/forms/StructuredForm";
import { isFeedbackReviewBody, normalizeReviewBody } from "./reviewModel";
import { hasActiveFilters } from "./listFiltering";
import { canEditRecord, canExportPdfRecord, canReviewRecord, canRunExtraAction, canSubmitRecord } from "./documentPolicies";
import { enrollmentLabel, fillEnrollmentInstitutionFields, getOperationTitle, importantActionConfirmation, reviewDecisionConfirmation, secondaryLabel } from "./workspaceHelpers";
import { formatValue } from "../../../../utils/format";
import { useEndpointWorkspace } from "./useEndpointWorkspace";
import { Modal } from "../../../../components/ui/Modal";
import { PdfPreviewDialog } from "../../../../components/ui/PdfPreviewDialog";
import { apiBlob, apiRequest } from "../../../../api/client";
import { getStoredAuth } from "../../../auth/authStorage";
import { usePracticeRequest } from "../../../practices/context/PracticeWorkspaceContext";
import { useState } from "react";

export function EndpointModule({ module, roles, token, enableListFilters }) {
  const scopedRequest = usePracticeRequest();
  const [annexDialog, setAnnexDialog] = useState(null);
  const [annexOptions, setAnnexOptions] = useState([]);
  const [annexAvailability, setAnnexAvailability] = useState({ agreementAvailable: false, photos: [], attachments: [] });
  const [selectedAnnexIds, setSelectedAnnexIds] = useState([]);
  const [annexOptionsLoading, setAnnexOptionsLoading] = useState(false);
  const [annexBusy, setAnnexBusy] = useState(false);
  const [annexError, setAnnexError] = useState("");
  const [pdfPreviewPath, setPdfPreviewPath] = useState("");
  const {
    workspace,
    confirm,
    isStudent,
    accessibleAltLists,
    visibleExtraActions,
    canCreate,
    canUpdate,
    canExportPdf,
    canSubmit,
    canReview,
    canListPrimary,
    studentReadOnlyDetailMode,
    studentScopedDocumentMode,
    rows,
    enrollmentRows,
    selected,
    id,
    secondaryId,
    setSecondaryId,
    letterheadFile,
    letterheadPicker,
    body,
    setBody,
    reviewBody,
    setReviewBody,
    actionBodies,
    setActionBodies,
    loading,
    enrollmentLoading,
    message,
    error,
    fieldErrors,
    setFieldErrors,
    validationAttempt,
    operationTabs,
    activeOperation,
    setActiveOperation,
    draft,
    listFilters,
    setListFilters,
    secondaryRows,
    studentCreateNeedsEnrollment,
    studentEnrollmentResolved,
    formHiddenFields,
    formRelations,
    customFormFields,
    filteredRows,
    selectedExtraActions,
    listFilterOptions,
    isOwnList,
    updateListFilter,
    clearListFilters,
    load,
    submitStructured,
    submitReviewPatch,
    submitRecord,
    downloadPdf,
    submitNoBody,
    selectRecord,
    openRecord,
    startCreate
  } = useEndpointWorkspace({ module, roles, token });

  async function openL1PdfOptions(record) {
    if (module.id !== "practice-reports") return false;
    setAnnexDialog({ record });
    setSelectedAnnexIds([]);
    setAnnexOptions([]);
    setAnnexAvailability({ agreementAvailable: false, photos: [], attachments: [] });
    setAnnexError("");
    if (!record?.enrollmentId) return true;
    setAnnexOptionsLoading(true);
    try {
      const requestToken = token || getStoredAuth()?.accessToken;
      if (isStudent) {
        await apiRequest(`/api/enrollments/${record.enrollmentId}/document-versions/baseline`, { method: "POST", token: requestToken });
      }
      const [versions, availability] = await Promise.all([
        scopedRequest(`/api/enrollments/${record.enrollmentId}/document-versions`, { token: requestToken }),
        scopedRequest(`/api/practice-reports/${record.id}/annex-options`, { token: requestToken }),
      ]);
      setAnnexAvailability(availability || { agreementAvailable: false, photos: [], attachments: [] });
      const latest = new Map();
      for (const version of versions || []) {
        if (version.hasPdf && ["L2", "L3", "L4", "L5", "L6"].includes(version.kind) && !latest.has(version.kind)) {
          latest.set(version.kind, { ...version, source: "version", key: `version-${version.id}`, order: Number(version.kind.slice(1)) });
        }
      }
      const available = [...latest.values()];
      if (availability?.agreementAvailable) available.push({ source: "agreement", key: "agreement", order: 1, kind: "AGREEMENT", label: "Convenio u oficio institucional" });
      for (const attachment of availability?.attachments || []) available.push({
        id: attachment.id,
        source: "attachment",
        key: `attachment-${attachment.id}`,
        order: 2,
        kind: "ATTACHMENT",
        label: attachment.description || attachment.filename || "Documento complementario",
        filename: attachment.filename,
      });
      if (availability?.photos?.length) available.push({ source: "photos", key: "photos", order: 7, kind: "PHOTOS", label: `Evidencias fotográficas (${availability.photos.length})` });
      if (isStudent) {
        const results = await Promise.allSettled([
          scopedRequest("/api/practice-forms/me", { token: requestToken }),
          scopedRequest("/api/practice-forms/observations/me", { token: requestToken }),
          scopedRequest("/api/didactic-plans/me", { token: requestToken }),
        ]);
        const [interviewsResult, observationsResult, plansResult] = results;
        const interviews = interviewsResult.status === "fulfilled" ? interviewsResult.value : [];
        const observations = observationsResult.status === "fulfilled" ? observationsResult.value : [];
        const plans = plansResult.status === "fulfilled" ? plansResult.value : [];
        if (results.some((result) => result.status === "rejected")) setAnnexError("Algunos adjuntos no pudieron consultarse; puedes continuar solo con los disponibles.");
        for (const form of interviews || []) if (Number(form.enrollmentId) === Number(record.enrollmentId)) available.push({ id: form.id, source: "form", key: `form-${form.id}`, order: 7, kind: "FORM", label: `Instrumento: ${form.title}` });
        for (const form of observations || []) if (Number(form.enrollmentId) === Number(record.enrollmentId)) available.push({ id: form.id, source: "form", key: `form-${form.id}`, order: 8, kind: "OBSERVATION", label: `Observación: ${form.title}` });
        for (const plan of plans || []) if (plan.hasUploadedPdf && Number(plan.enrollmentId) === Number(record.enrollmentId)) available.push({ id: plan.id, source: "plan", key: `plan-${plan.id}`, order: 9, kind: "DIDACTIC", label: `Planificación: ${plan.title || "PDF adjunto"}` });
      }
      setAnnexOptions(available.sort((a, b) => a.order - b.order));
    } catch (requestError) {
      setAnnexError(requestError.message || "No se pudieron consultar los documentos disponibles.");
    } finally {
      setAnnexOptionsLoading(false);
    }
    return true;
  }

  function annexQuery(keys = selectedAnnexIds) {
    const selected = annexOptions.filter((option) => keys.includes(option.key));
    const params = selected.flatMap((option) => {
      if (option.source === "agreement") return ["includeAgreement=true"];
      if (option.source === "photos") return (annexAvailability.photos || []).map((photo) => `annexPhotoIds=${encodeURIComponent(photo.id)}`);
      const name = option.source === "version" ? "annexVersionIds"
        : option.source === "form" ? "annexFormIds"
          : option.source === "plan" ? "annexPlanIds" : "annexAttachmentIds";
      return [`${name}=${encodeURIComponent(option.id)}`];
    });
    return params.length ? `?${params.join("&")}` : "";
  }

  async function continueL1Pdf() {
    if (!annexDialog?.record?.id) return;
    setAnnexBusy(true);
    setAnnexError("");
    const { record } = annexDialog;
    const query = annexQuery();
    const base = module.pdfPath(record.id);
    try {
      const blob = await apiBlob(`${base}${query}`, token);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = module.pdfFilename || "L.1.pdf";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setAnnexDialog(null);
    } catch (requestError) {
      setAnnexError(requestError.message || "No se pudo generar el PDF.");
    } finally {
      setAnnexBusy(false);
    }
  }

  async function handleDownloadPdf(record) {
    if (await openL1PdfOptions(record)) return;
    downloadPdf(record);
  }

  async function handlePreviewPdf(record) {
    if (!record?.id || !module.pdfPath) return;
    if (module.id === "practice-reports") {
      if (await openL1PdfOptions(record)) return;
    }
    setPdfPreviewPath(`${module.pdfPath(record.id)}/preview`);
  }

  function previewL1Pdf() {
    if (!annexDialog?.record?.id) return;
    const previewPath = `${module.pdfPath(annexDialog.record.id)}/preview${annexQuery()}`;
    setAnnexDialog(null);
    setPdfPreviewPath(previewPath);
  }
  const selectedDocumentActions = [
    module.pdfPath && selected?.id && {
      key: "preview-pdf",
      label: "Ver PDF",
      icon: Eye,
      onClick: () => handlePreviewPdf(selected),
    },
    canExportPdf && canExportPdfRecord(selected, module.id) && {
      key: "download-pdf",
      label: "Descargar PDF",
      icon: Download,
      onClick: () => handleDownloadPdf(selected),
    },
    canUpdate && canEditRecord(selected) && {
      key: "edit-document",
      label: "Editar",
      icon: Pencil,
      onClick: () => setActiveOperation("form"),
    },
  ].filter(Boolean);
  const columns = [
    { key: "record", header: module.id === 'practice-schedules' ? 'Jornada' : 'Documento', render: row => row.title || row.planningUnitTitle || [module.title, row.startDate ? formatValue(row.startDate, 'startDate') : row.createdAt ? formatValue(row.createdAt, 'createdAt') : null].filter(Boolean).join(' · ') },
    { key: 'createdAt', header: 'Creado', render: row => formatValue(row.createdAt, 'createdAt') },
    {
      key: "courseName",
      header: "Paralelo",
      render: (row) => row.courseName || row.name || "-",
    },
    !isOwnList && {
      key: "studentIdentity",
      header: "Estudiante",
      render: row => <PersonCell person={row} fallback="Estudiante" />,
    },
    {
      key: "status",
      header: "Estado",
      render: (row) => row.pendingStudentUpdate
        ? <StatusBadge status="DRAFT" label="Actualización pendiente" title="Se conserva aquí la última versión que el estudiante envió. Los cambios nuevos aún no se han enviado." />
        : <StatusBadge status={row.status || row.active} />,
    },
    {
      key: "actions",
      header: "Acciones",
      render: (row) => (
        <ActionMenu
          actions={[
            {
              key: "view",
              label: "Ver",
              icon: Eye,
              onClick: () => openRecord(row),
            },
            ...(canUpdate && canEditRecord(row)
              ? [
                  {
                    key: "edit",
                    label: "Editar",
                    icon: Pencil,
                    onClick: () => openRecord(row, "form"),
                  },
                ]
              : []),
            ...(canSubmit && canSubmitRecord(row)
              ? [
                  {
                    key: "submit",
                    label: "Enviar a revisión",
                    icon: Send,
                    onClick: () => {
                      window.setTimeout(() => {
                        submitRecord(row);
                      }, 0);
                    },
                  },
                ]
              : []),
            ...(canReview && canReviewRecord(row)
              ? [
                  {
                    key: "review",
                    label: "Revisar",
                    icon: CheckCircle2,
                    onClick: () => openRecord(row, "review"),
                  },
                ]
              : []),
            ...(canExportPdf && canExportPdfRecord(row, module.id)
              ? [
                  {
                    key: "pdf",
                    label: "Descargar PDF",
                    icon: Download,
                    onClick: () => handleDownloadPdf(row),
                  },
                ]
              : []),
            ...(visibleExtraActions.some((action) =>
              canRunExtraAction(row, action),
            )
              ? [
                  {
                    key: "extra-actions",
                    label: "Acciones",
                    icon: CheckCircle2,
                    onClick: () => openRecord(row, "actions"),
                  },
                ]
              : []),
          ]}
        />
      ),
    },
  ].filter(Boolean);

  const listActions = (
            <ActionBar>
              {canCreate && (
                <PrimaryButton icon={Plus} onClick={startCreate} type="button">
                  Crear
                </PrimaryButton>
              )}
              {canListPrimary && (
                <SecondaryButton
                  icon={List}
                  loading={loading}
                  onClick={() => load()}
                  type="button"
                >
                  Listar
                </SecondaryButton>
              )}
              {accessibleAltLists.map((item) => (
                <SecondaryButton
                  disabled={loading}
                  icon={RefreshCw}
                  key={item.label}
                  onClick={() => load(item.path)}
                  type="button"
                >
                  {item.label}
                </SecondaryButton>
              ))}
            </ActionBar>
  );

  const formActions = (
                <ActionBar>
                  {module.pdfPath && (id ? canUpdate : canCreate) && <SecondaryButton disabled={loading || !studentEnrollmentResolved} icon={Eye} onClick={async () => {
                    const saved = await submitStructured(id ? module.updatePath(id) : module.createPath,
                      id ? (module.updateMethod || 'PUT') : 'POST', body, 'Borrador guardado.');
                    if (saved?.id) setActiveOperation('detail');
                  }}>Guardar y ver documento</SecondaryButton>}
                  {(id ? canUpdate : canCreate) && (
                    <PrimaryButton
                      disabled={
                        loading ||
                        !studentEnrollmentResolved ||
                        (!id && !canCreate) ||
                        (id && !canUpdate)
                      }
                      icon={Save}
                      loading={loading}
                      onClick={async () => {
                        let result = false;

                        if (id && canUpdate) {
                          result = await submitStructured(
                            module.updatePath(id),
                            module.updateMethod || "PUT",
                            body,
                            "Borrador guardado. Puedes seguir completandolo cuando tengas más información.",
                          );
                        } else if (!id && canCreate) {
                          result = await submitStructured(
                            module.createPath,
                            "POST",
                            body,
                            "Borrador creado. Puedes seguir completandolo cuando tengas más información.",
                          );
                        }

                        if (result) {
                          setActiveOperation("detail");
                        }
                      }}
                      type="button"
                    >
                      {id ? "Guardar borrador" : "Crear borrador"}
                    </PrimaryButton>
                  )}
                </ActionBar>
  );

  return (
    <div className="sgp-document-workspace space-y-4">
      <Modal
        open={Boolean(annexDialog)}
        onClose={() => !annexBusy && setAnnexDialog(null)}
        title="Adjuntos del L.1"
        description="Elige documentos de esta práctica para añadirlos después del informe. Si no marcas ninguno, el PDF incluirá solo el L.1."
        maxWidth="max-w-xl"
        footer={<div className="flex flex-wrap justify-end gap-3"><SecondaryButton disabled={annexBusy} icon={Eye} onClick={previewL1Pdf}>Ver vista previa</SecondaryButton><SecondaryButton disabled={annexBusy || !canExportPdfRecord(annexDialog?.record, module.id)} icon={Download} loading={annexBusy} onClick={continueL1Pdf}>Descargar PDF</SecondaryButton></div>}
      >
        <div className="space-y-3">
          {annexError && <Alert tone="error">{annexError}</Alert>}
          {annexOptionsLoading && <p role="status" className="text-sm text-muted">Buscando documentos disponibles para esta práctica…</p>}
          {!annexOptionsLoading && !annexError && annexOptions.length === 0 && <p className="rounded-lg border border-line bg-panel-soft p-4 text-sm text-body">No hay otros documentos de esta práctica con un PDF disponible. Puedes continuar para generar el L.1 solo.</p>}
          <div className="grid gap-2 sm:grid-cols-2">
          {annexOptions.map((version) => {
            const labels = { L2: "Plan de actividades · L.2", L3: "Informe final del tutor institucional · L.3", L4: "Evaluación de actividades · L.4", L5: "Reporte de seguimiento · L.5", L6: "Registro de actividades cumplidas · L.6" };
            const checked = selectedAnnexIds.includes(version.key);
            return <label key={version.key} className="flex min-w-0 cursor-pointer items-center gap-2 rounded-md border border-line px-2.5 py-2 hover:bg-panel-soft">
              <input type="checkbox" className="h-4 w-4 shrink-0 accent-primary" checked={checked} onChange={(event) => setSelectedAnnexIds((current) => event.target.checked ? [...current, version.key] : current.filter((key) => key !== version.key))} />
              <span className="min-w-0"><span className="block truncate text-sm font-medium text-heading">{version.label || labels[version.kind]}</span><span className="block truncate text-xs text-muted">{version.source === "version" ? `Versión ${version.revisionNumber} · ${version.documentStatus === "APPROVED" ? "Aprobado" : version.documentStatus === "SUBMITTED" ? "En revisión" : "Borrador"}` : version.source === "plan" ? "PDF adjunto" : version.source === "agreement" ? "PDF de la institución" : version.source === "attachment" ? version.filename || "PDF adjunto a esta práctica" : version.source === "photos" ? `${annexAvailability.photos.length} fotografías` : "Formulario de esta práctica"}</span></span>
            </label>;
          })}
          </div>
        </div>
      </Modal>
      <PdfPreviewDialog path={pdfPreviewPath} onClose={() => setPdfPreviewPath("")} />
      <div className="flex min-w-0 items-center justify-between gap-3 border-b border-line">
        <ModuleTabs className="min-w-0 flex-1">
          {operationTabs.map((tab) => (
            <ModuleTab
              active={activeOperation === tab.id}
              key={tab.id}
              onClick={() => setActiveOperation(tab.id)}
            >
              {tab.label}
            </ModuleTab>
          ))}
        </ModuleTabs>
        {selected?.status && <StatusBadge status={selected.status} />}
      </div>

      {activeOperation === "list" && (
        <SectionCard
          title={module.title}
        >
          <div className="min-w-0 max-w-full space-y-3">
            {error && <Alert tone="error">{error}</Alert>}
            {message && !["Datos cargados", "Registro cargado"].includes(message) && <Alert tone="success">{message}</Alert>}
            {enableListFilters && (
              <ListFilters
                viewKey={module.id}
                onRestore={setListFilters}
                action={listActions}
                filters={listFilters}
                options={listFilterOptions}
                showStudentFilter={!isOwnList && !workspace}
                showCourseFilter={!workspace}
                totalCount={rows.length}
                visibleCount={filteredRows.length}
                onChange={updateListFilter}
                onClear={clearListFilters}
              />
            )}
            {!enableListFilters && <ListToolbar actions={listActions} />}
            <DataTable
              columns={columns}
              ownRecords={isOwnList}
              emptyText={
                hasActiveFilters(listFilters)
                  ? "No se encontraron resultados con los filtros aplicados."
                  : "Aún no hay documentos para mostrar."
              }
              loading={loading}
              rows={enableListFilters ? filteredRows : rows}
              onRowClick={openRecord}
            />
          </div>
        </SectionCard>
      )}

      {activeOperation !== "list" && (
        <SectionCard
          title={activeOperation === "form" ? undefined : activeOperation === "detail" ? `Detalle · ${module.title || "Documento"}` : getOperationTitle(activeOperation, selected)}
          action={activeOperation !== "form" && <ActionBar>
            {!studentScopedDocumentMode && (
              <SecondaryButton
                icon={List}
                onClick={() => setActiveOperation("list")}
                type="button"
              >
                Volver al listado
              </SecondaryButton>
            )}
            {activeOperation === "detail" && canSubmit && canSubmitRecord(selected) && (
              <PrimaryButton
                disabled={loading || !id}
                icon={Send}
                loading={loading}
                onClick={() => submitRecord(selected)}
                type="button"
              >
                Enviar a revisión
              </PrimaryButton>
            )}
            {activeOperation === "detail" && selectedDocumentActions.length > 0 && (
              <ActionMenu actions={selectedDocumentActions.map((action) => ({
                ...action,
                disabled: loading || (action.key === "download-pdf" && !id),
              }))} label="Más opciones del documento" />
            )}
          </ActionBar>}
        >
          <div className="min-w-0 max-w-full space-y-4">
            {error && <Alert tone="error">{error}</Alert>}
            {message && !["Datos cargados", "Registro cargado"].includes(message) && <Alert tone="success">{message}</Alert>}

            {activeOperation !== "detail" && (
              <div className="grid gap-3 sm:grid-cols-2">
                {!(isStudent && activeOperation === "form") && (
                  <Field label="Registro">
                    <EntitySelect
                      rows={rows}
                      placeholder="Seleccionar registro"
                      value={id}
                      onChange={selectRecord}
                    />
                  </Field>
                )}
                {module.secondaryLabel && (
                  <Field label={module.secondaryLabel}>
                    <EntitySelect
                      disabled={!secondaryRows.length}
                      getOptionLabel={secondaryLabel}
                      rows={secondaryRows}
                      placeholder={
                        secondaryRows.length
                          ? `Seleccionar ${module.secondaryLabel.toLowerCase()}`
                          : "Selecciona primero un registro"
                      }
                      value={secondaryId}
                      onChange={setSecondaryId}
                    />
                  </Field>
                )}
              </div>
            )}

            {activeOperation === "detail" && (
              <div className="min-w-0 max-w-full space-y-4">
                <DataInspector data={selected} emptyText={studentReadOnlyDetailMode ? module.studentReadOnlyDetailEmptyText : undefined} moduleId={module.id} token={token} />
                {canSubmit && canSubmitRecord(selected) && (
                  <DocumentDraftStatus
                    readiness={getDocumentReadiness(module.id, selected)}
                  />
                )}
              </div>
            )}

            {activeOperation === "form" && (
              <div className="space-y-4">
                {selected && selected.status !== "DRAFT" && <DocumentApprovalStatus data={selected} />}
                {studentCreateNeedsEnrollment && enrollmentLoading && (
                  <Alert tone="info">
                    Preparando los datos del paralelo activo...
                  </Alert>
                )}
                {studentCreateNeedsEnrollment &&
                  !enrollmentLoading &&
                  enrollmentRows.length === 0 && (
                    <Alert tone="info">
                      No tienes una inscripción aprobada en un paralelo activo para
                      completar este documento.
                    </Alert>
                  )}
                {studentCreateNeedsEnrollment &&
                  !enrollmentLoading &&
                  enrollmentRows.length > 1 && (
                    <Field label="Práctica">
                      <EntitySelect rows={enrollmentRows} value={body?.enrollmentId} placeholder="Selecciona la práctica" getOptionLabel={enrollmentLabel} onChange={enrollmentId => {
                        const next = { ...body, enrollmentId };
                        fillEnrollmentInstitutionFields(next, enrollmentRows.find(row => String(row.id) === String(enrollmentId)) || {});
                        setBody(next); draft.change(next);
                      }} />
                    </Field>
                  )}
                {studentEnrollmentResolved && (
                  <>
                    {module.submitPath && (
                      <>

                        <DocumentDraftStatus
                          editable
                          readiness={getDocumentReadiness(module.id, body)}
                        />
                      </>
                    )}
                    {module.id === 'final-reports' && letterheadPicker}
                    <DraftRecovery draft={draft} disabled={loading} showStatus={false} />
                    <FormFeedback errors={fieldErrors} attempt={validationAttempt}><fieldset disabled={loading}><GuidedForm
                      documentTitle={module.title}
                      hideMasthead
                      customFields={customFormFields}
                      hiddenFields={formHiddenFields}
                      readOnlyFields={module.readOnlyFields || []}
                      relations={formRelations}
                      value={body}
                      onChange={value => {
                        setFieldErrors(errors => Object.fromEntries(Object.entries(errors).filter(([path]) => {
                          const keys = path.replace(/\[(\d+)\]/g, '.$1').split('.');
                          const read = object => keys.reduce((current,key) => current?.[key], object);
                          return JSON.stringify(read(body)) === JSON.stringify(read(value));
                        })));
                        setBody(value); draft.change(value);
                      }}
                    /></fieldset></FormFeedback>
                  </>
                )}


              </div>
            )}

            {activeOperation === "review" && canReview && (
              <ReviewWorkspace record={selected} module={module} roles={roles} token={token}>
                <ReviewFeedbackForm
                  module={module}
                  record={selected}
                  value={reviewBody}
                  finalClosure={module.id === 'final-reports' && roles.includes('ROLE_DIRECTOR_PRACTICAS')}
                  onChange={setReviewBody}
                  onSendFeedback={submitReviewPatch}
                  onSubmitDecision={async (approved) => {
                    const accepted = await confirm(
                      reviewDecisionConfirmation(approved, module, module.id === 'final-reports' && roles.includes('ROLE_DIRECTOR_PRACTICAS')),
                    );

                    if (!accepted) {
                      return false;
                    }

                    return submitReviewPatch(
                      { ...reviewBody, approved },
                      approved
                        ? (module.id === 'final-reports' && roles.includes('ROLE_DIRECTOR_PRACTICAS') ? "Práctica aprobada y archivada en el historial" : "Documento aprobado")
                        : (module.id === 'final-reports' && roles.includes('ROLE_DIRECTOR_PRACTICAS') ? "Cierre devuelto al estudiante con observaciones" : "Documento devuelto con observaciones"),
                    );
                  }}
                />
              </ReviewWorkspace>
            )}

            {activeOperation === "actions" && (
              <div className="space-y-4">
                {selectedExtraActions.map((action) => (
                  <div
                    className="border-t border-line pt-4 first:border-t-0 first:pt-0 dark:border-line"
                    key={action.label}
                  >
                    {action.body ? (
                      <div className="space-y-3">
                        <h3 className="text-sm font-semibold text-heading dark:text-heading">
                          {action.label}
                        </h3>
                        {isFeedbackReviewBody(actionBodies[action.label]) ? (
                         <ReviewWorkspace record={selected} module={module} roles={roles} token={token}>
                          <ReviewFeedbackForm
                            module={module}
                            record={selected}
                            value={actionBodies[action.label] || {}}
                            onChange={(nextValue) =>
                              setActionBodies((current) => ({
                                ...current,
                                [action.label]: nextValue,
                              }))
                            }
                            onSendFeedback={(
                              patch,
                              successMessage = "Retroalimentación enviada",
                            ) =>
                              submitStructured(
                                action.path(id, secondaryId, roles),
                                action.method || "PATCH",
                                normalizeReviewBody(patch),
                                successMessage,
                              )
                            }
                            onSubmitDecision={async (approved) => {
                              const accepted = await confirm(
                                reviewDecisionConfirmation(approved, module),
                              );

                              if (!accepted) {
                                return false;
                              }

                              return submitStructured(
                                action.path(id, secondaryId, roles),
                                action.method || "PATCH",
                                normalizeReviewBody({ approved }),
                                approved
                                  ? "Decision guardada: documento aprobado"
                                  : "Decision guardada: se solicitaron correcciones",
                              );
                            }}
                            allowDecision={false}
                          />
                         </ReviewWorkspace>
                        ) : (
                          <StructuredForm
                            relations={formRelations}
                            value={actionBodies[action.label] || {}}
                            onChange={(nextValue) =>
                              setActionBodies((current) => ({
                                ...current,
                                [action.label]: nextValue,
                              }))
                            }
                          />
                        )}
                        {module.id === 'final-reports' && action.letterhead && letterheadPicker}
                        {!isFeedbackReviewBody(actionBodies[action.label]) && (
                          <SecondaryButton
                            disabled={
                              loading ||
                              (action.needsId && !id) ||
                              (action.letterhead && Object.keys(action.sample || {}).length === 0 && !letterheadFile) ||
                              (action.needsSecondaryId && !secondaryId)
                            }
                            icon={CheckCircle2}
                            onClick={async () => {
                              const accepted = await confirm(
                                importantActionConfirmation(
                                  action.label,
                                  module.title,
                                ),
                              );

                              if (!accepted) {
                                return;
                              }

                              return submitStructured(
                                action.path(id, secondaryId, roles),
                                action.method || "PATCH",
                                actionBodies[action.label] || {},
                                "Operacion completada",
                              );
                            }}
                            type="button"
                          >
                            {action.label}
                          </SecondaryButton>
                        )}
                      </div>
                    ) : (
                      <SecondaryButton
                        disabled={
                          loading ||
                          (action.needsId && !id) ||
                          (action.needsSecondaryId && !secondaryId)
                        }
                        icon={CheckCircle2}
                        onClick={async () => {
                          const accepted = await confirm(
                            importantActionConfirmation(
                              action.label,
                              module.title,
                            ),
                          );

                          if (!accepted) {
                            return;
                          }

                          submitNoBody(
                            action.path(id, secondaryId, roles),
                            action.method || "PATCH",
                          );
                        }}
                        type="button"
                      >
                        {action.label}
                      </SecondaryButton>
                    )}
                  </div>
                ))}
                {!selectedExtraActions.length && (
                  <Alert tone="info">
                    No hay acciones adicionales disponibles.
                  </Alert>
                )}
              </div>
            )}
          </div>
        </SectionCard>
      )}
      {activeOperation === 'form' && studentEnrollmentResolved && <EditorActions>
        {isStudent && module.submitPath && <p className="basis-full text-xs text-muted">Guardar borrador no envía el documento. Envíalo a revisión desde el detalle.</p>}
        <div className="min-w-0 flex-1"><p role="status" aria-live="polite" className="break-words text-sm text-body">{draft.status ? `${draft.status}${draft.status === 'Guardado en el servidor' ? ' · Copia privada' : ''}` : 'Guarda el borrador para actualizar el documento.'}</p><details className="mt-1 text-sm text-muted"><summary className="w-fit cursor-pointer rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus">Ayuda con el guardado</summary><p className="mt-2 max-w-prose">El autoguardado conserva una copia privada. Guardar borrador actualiza el documento. Guardar y ver documento abre su contenido en esta página; el envío a revisión se realiza desde el detalle.</p></details>{draft.retry && /No se pudo/.test(draft.status) && <SecondaryButton onClick={draft.retry} disabled={loading}>Reintentar autoguardado</SecondaryButton>}</div>
        {formActions}
      </EditorActions>}
    </div>
  );
}
