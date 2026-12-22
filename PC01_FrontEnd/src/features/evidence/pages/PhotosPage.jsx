/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          PhotosPage.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Permite registrar y consultar las evidencias fotográficas de las prácticas.
 */

import { UserContent } from '../../../components/ui/UserContent';
import { PersonCell } from '../../../components/PersonCell';

import { useDialogFocus } from '../../../hooks/useDialogFocus';
import { usePracticeRequest, usePracticeWorkspace } from '../../practices/context/PracticeWorkspaceContext';
import { workflowCopy } from '../../../config/roleExperience';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, FileText, ImagePlus, Maximize2, RefreshCw, Trash2, X } from 'lucide-react';
import { apiBlob, unwrapPage } from '../../../api/client';
import { useAuth } from '../../auth/context/AuthContext';
import { Alert } from '../../../components/ui/Alert';
import { ActionBar, PrimaryButton, SecondaryButton } from '../../../components/ui/ActionBar';
import { ActionMenu } from '../../../components/ui/ActionMenu';
import { DataTable } from '../../../components/ui/DataTable';
import { SearchableSelect } from '../../../components/ui/SearchableSelect';
import { useConfirm } from '../../../components/ui/ConfirmDialog';
import { EmptyState } from '../../../components/ui/EmptyState';
import { FilterPanel } from '../../../components/ui/FilterPanel';
import { Field, FileInput, Input, Textarea } from '../../../components/ui/FormControls';
import { ModuleTab, ModuleTabs } from '../../../components/ui/ModuleTabs';
import { PageHeader } from '../../../components/ui/PageHeader';
import { SectionCard } from '../../../components/ui/SectionCard';
import { getPortalRoot } from '../../../utils/portal';
import { formatBytes } from '../../../utils/format';

const REVIEW_ROLES = [
  'ROLE_TUTOR_PRACTICAS',
  'ROLE_TUTOR_INSTITUCIONAL',
  'ROLE_DIRECTOR_PRACTICAS',
  'ROLE_ADMIN',
];

const GROUPED_REVIEW_ROLES = [
  'ROLE_TUTOR_PRACTICAS',
  'ROLE_TUTOR_INSTITUCIONAL',
  'ROLE_DIRECTOR_PRACTICAS',
  'ROLE_ADMIN',
];

export function PhotosPage() {
  const apiRequest = usePracticeRequest();
  const workspace = usePracticeWorkspace();
  const { token, roles } = useAuth();
  const confirm = useConfirm();
  const isStudent = roles.includes('ROLE_ESTUDIANTE');
  const canReview = REVIEW_ROLES.some((role) => roles.includes(role));
  const canGroupReviewPhotos = GROUPED_REVIEW_ROLES.some((role) => roles.includes(role));
  const [enrollments, setEnrollments] = useState([]);
  const [myPhotos, setMyPhotos] = useState([]);
  const [reviewPhotos, setReviewPhotos] = useState([]);
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [description, setDescription] = useState('');
  const [practiceDate, setPracticeDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [evidencePdfBusyId, setEvidencePdfBusyId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [activeView, setActiveView] = useState(isStudent ? 'mine' : 'review');
  const [reviewFilters, setReviewFilters] = useState({
    search: '',
    course: '',
    student: '',
    enrollment: '',
  });
  const [fullscreenPhoto, setFullscreenPhoto] = useState(null);

  const loadPhotos = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      if (isStudent) {
        const [studentEnrollments, studentPhotos] = await Promise.all([
          apiRequest('/api/enrollments/me', { token }),
          apiRequest('/api/practice-photos/me', { token }),
        ]);
        const loadedEnrollments = unwrapPage(studentEnrollments);
        const approvedActiveEnrollments = loadedEnrollments.filter(isActiveApprovedEnrollment);

        setEnrollments(loadedEnrollments);
        setMyPhotos(unwrapPage(studentPhotos));
        setSelectedEnrollmentId((current) =>
          approvedActiveEnrollments.some((enrollment) => String(enrollment.id) === String(current))
            ? current
            : approvedActiveEnrollments[0]?.id || ''
        );
      }

      if (canReview) {
        setReviewPhotos(await apiRequest('/api/practice-photos/review', { token }));
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [token, isStudent, canReview, apiRequest]);

  useEffect(() => {
    loadPhotos();
  }, [loadPhotos]);

  useEffect(() => {
    const availableViews = [
      isStudent && 'mine',
      isStudent && 'upload',
      canReview && 'review',
      (isStudent || canReview) && 'attachments',
    ].filter(Boolean);

    if (availableViews.length && !availableViews.includes(activeView)) {
      setActiveView(availableViews[0]);
    }
  }, [activeView, canReview, isStudent]);

  async function handleUpload(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const enrollmentId = workspace?.id ?? (approvedEnrollments.length === 1 ? approvedEnrollments[0].id : selectedEnrollmentId);

    if (!enrollmentId) {
      setError('Selecciona la inscripción a la que pertenece la fotografia');
      return;
    }

    if (!selectedFile) {
      setError('Selecciona una fotografia');
      return;
    }

    setUploading(true);
    setError('');
    setMessage('');

    try {
      const formData = new FormData();
      formData.append('enrollmentId', enrollmentId);
      formData.append('file', selectedFile);

      if (description.trim()) {
        formData.append('description', description.trim());
      }

      if (practiceDate) {
        formData.append('practiceDate', practiceDate);
      }

      const uploadedPhoto = await apiRequest('/api/practice-photos', {
        method: 'POST',
        token,
        body: formData,
      });

      setSelectedFile(null);
      setDescription('');
      setPracticeDate('');
      form?.reset();
      setMyPhotos((current) => [uploadedPhoto, ...current.filter((photo) => photo.id !== uploadedPhoto.id)]);
      setActiveView('mine');
      setMessage('Evidencia subida correctamente.');
      await loadPhotos();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(photo) {
    const accepted = await confirm({
      title: 'Eliminar evidencia',
      description: 'La evidencia fotografica se quitara del registro. Revisa antes de continuar.',
      details: photo?.originalFilename || photo?.description || `Evidencia ${photo?.id || ''}`,
      confirmLabel: 'Eliminar evidencia',
      tone: 'danger',
    });

    if (!accepted) {
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      await apiRequest(`/api/practice-photos/${photo.id}`, {
        method: 'DELETE',
        token,
      });
      await loadPhotos();
      setMessage('Evidencia quitada.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDownload(photo) {
    setError('');

    try {
      const blob = await apiBlob(photo.contentUrl, token);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = objectUrl;
      link.download = photo.originalFilename || `fotografia-${photo.id}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function handleDownloadEvidenceGrid(enrollmentId) {
    if (!enrollmentId) return;
    setError('');
    setEvidencePdfBusyId(String(enrollmentId));
    try {
      const blob = await apiBlob(`/api/practice-photos/enrollment/${enrollmentId}/pdf`, token);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = 'Evidencias-fotograficas-APA7.pdf';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (requestError) {
      setError(requestError.message || 'No se pudo generar el PDF de evidencias.');
    } finally {
      setEvidencePdfBusyId('');
    }
  }

  const approvedEnrollments = enrollments.filter(isActiveApprovedEnrollment);
  const filteredReviewPhotos = useMemo(
    () => filterPhotos(reviewPhotos, reviewFilters),
    [reviewFilters, reviewPhotos]
  );
  const reviewFilterOptions = useMemo(
    () => ({
      courses: buildOptions(reviewPhotos, (photo) => photo.courseName),
      students: buildOptions(reviewPhotos, (photo) => photo.studentFullName || photo.studentEmail),
      enrollments: buildOptions(reviewPhotos, (photo) => enrollmentLabelFromPhoto(photo)),
    }),
    [reviewPhotos]
  );
  useEffect(() => {
    setReviewFilters((current) => ({
      ...current,
      course: reviewFilterOptions.courses.length > 1 ? current.course : '',
      student: reviewFilterOptions.students.length > 1 ? current.student : '',
      enrollment: reviewFilterOptions.enrollments.length > 1 ? current.enrollment : '',
    }));
  }, [reviewFilterOptions.courses.length, reviewFilterOptions.students.length, reviewFilterOptions.enrollments.length]);

  return (
    <>
      <PageHeader
        eyebrow="Evidencias"
        title="Evidencias fotograficas"
        description={workflowCopy('photos', roles)}
        helpText={workflowCopy('photos', roles)}
      />

      {error && <Alert tone="error">{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      {canReview && activeView === 'review' && !isStudent ? (
        <PhotoReviewFilters
          action={
            <SecondaryButton
              className="!w-auto"
              icon={RefreshCw}
              loading={loading}
              onClick={loadPhotos}
              type="button"
            >
              Actualizar
            </SecondaryButton>
          }
          filters={reviewFilters}
          leading={<PhotoViewTabs canUpload={!workspace || (workspace.status === 'APPROVED' && !workspace.archived && workspace.courseActive !== false)} activeView={activeView} canReview={canReview} isStudent={isStudent} onChange={setActiveView} />}
          options={reviewFilterOptions}
          totalCount={reviewPhotos.length}
          visibleCount={filteredReviewPhotos.length}
          onChange={setReviewFilters}
        />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-panel-soft p-2.5 dark:bg-surface-soft">
          <PhotoViewTabs canUpload={!workspace || (workspace.status === 'APPROVED' && !workspace.archived && workspace.courseActive !== false)} activeView={activeView} canReview={canReview} isStudent={isStudent} onChange={setActiveView} />
          <SecondaryButton className="!w-auto" icon={RefreshCw} loading={loading} onClick={loadPhotos} type="button">
            Actualizar
          </SecondaryButton>
        </div>
      )}

      {isStudent && activeView === 'upload' && (
        <SectionCard
          title="Agregar evidencia"
        >
          {approvedEnrollments.length === 0 && (
            <Alert tone="info">Necesitas una inscripción aprobada en un paralelo activo para subir evidencias.</Alert>
          )}
          {approvedEnrollments.length > 0 && (
            <form className="grid gap-4 lg:grid-cols-2" onSubmit={handleUpload}>
              {!workspace && approvedEnrollments.length > 1 && <Field label="Paralelo de práctica">
                <SearchableSelect options={approvedEnrollments.map(enrollment => ({ value: enrollment.id, label: enrollmentLabel(enrollment) }))}
                  value={selectedEnrollmentId} onChange={setSelectedEnrollmentId}
                  placeholder="Seleccionar práctica" searchPlaceholder="Buscar práctica" required />
              </Field>}
              <Field label="Fecha">
                <Input
                  type="date"
                  value={practiceDate}
                  onChange={(event) => setPracticeDate(event.target.value)}
                />
              </Field>
              <Field label="Fotografía">
                <FileInput
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp,image/heic,image/heif"
                  onChange={(event) => setSelectedFile(event.target.files?.[0] || null)}
                />
              </Field>
              <Field className="lg:col-span-2" label="Descripción de la evidencia">
                <Textarea value={description} onChange={(event) => setDescription(event.target.value)} />
              </Field>
              <div className="lg:col-span-2">
                <PrimaryButton icon={ImagePlus} loading={uploading} type="submit">
                  {uploading ? 'Subiendo...' : 'Subir evidencia'}
                </PrimaryButton>
              </div>
            </form>
          )}
        </SectionCard>
      )}

      {isStudent && activeView === 'mine' && (
        <>
          {!workspace && approvedEnrollments.length > 1 && <div className="max-w-xl">
            <Field label="Práctica para consultar sus evidencias">
              <SearchableSelect options={approvedEnrollments.map(enrollment => ({ value: String(enrollment.id), label: enrollmentLabel(enrollment) }))}
                value={String(selectedEnrollmentId || '')} onChange={setSelectedEnrollmentId}
                placeholder="Seleccionar práctica" searchPlaceholder="Buscar práctica" />
            </Field>
          </div>}
          <PhotoSection
            canDelete={!workspace || (workspace.status === 'APPROVED' && !workspace.archived && workspace.courseActive !== false)}
            emptyText="Aún no has subido evidencias fotográficas a esta práctica."
            photos={myPhotos.filter(photo => String(photo.enrollmentId) === String(workspace?.id || selectedEnrollmentId || ''))}
            showStudent={false}
            title="Mis evidencias"
            token={token}
            pdfBusy={String(evidencePdfBusyId) === String(workspace?.id || selectedEnrollmentId || '')}
            onDownloadEvidenceGrid={() => handleDownloadEvidenceGrid(workspace?.id || selectedEnrollmentId)}
            onDelete={handleDelete}
            onDownload={handleDownload}
            onOpen={setFullscreenPhoto}
          />
        </>
      )}
      {canReview && activeView === 'review' && canGroupReviewPhotos && (
        <GroupedPhotoSection
          emptyText="No hay evidencias pendientes de revision."
          photos={filteredReviewPhotos}
          token={token}
          pdfBusyId={evidencePdfBusyId}
          onDownloadEvidenceGrid={handleDownloadEvidenceGrid}
          onDownload={handleDownload}
          onOpen={setFullscreenPhoto}
        />
      )}
      {canReview && activeView === 'review' && !canGroupReviewPhotos && (
        <PhotoSection
          emptyText="No hay evidencias pendientes de revision."
          photos={filteredReviewPhotos}
          title="Evidencias por revisar"
          token={token}
          onDownload={handleDownload}
          onOpen={setFullscreenPhoto}
        />
      )}
      {(isStudent || canReview) && activeView === 'attachments' && <PracticeAttachmentsPanel
        apiRequest={apiRequest} workspace={workspace} token={token} isStudent={isStudent} canReview={canReview}
        operational={!workspace || (workspace.status === 'APPROVED' && !workspace.archived && workspace.courseActive !== false)}
      />}
      {fullscreenPhoto && (
        <PhotoFullscreen photo={fullscreenPhoto} token={token} onClose={() => setFullscreenPhoto(null)} />
      )}
    </>
  );
}

function PhotoViewTabs({ canUpload = true, activeView, canReview, isStudent, onChange }) {
  return (
    <nav aria-label="Vistas de evidencias" className="min-w-0 max-w-full">
      <ModuleTabs className="gap-1.5">
        {[
          isStudent && ['mine', 'Mis evidencias'],
          isStudent && canUpload && ['upload', 'Subir evidencia'],
          canReview && ['review', 'Por revisar'],
          (isStudent || canReview) && ['attachments', 'Anexos PDF'],
        ]
          .filter(Boolean)
          .map(([id, label]) => (
            <ModuleTab active={activeView === id} key={id} onClick={() => onChange(id)}>
              {label}
            </ModuleTab>
          ))}
      </ModuleTabs>
    </nav>
  );
}

function PracticeAttachmentsPanel({ apiRequest, workspace, token, isStudent, canReview, operational }) {
  const [rows, setRows] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [enrollmentId, setEnrollmentId] = useState(workspace?.id || '');
  const [file, setFile] = useState(null);
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setError('');
    try {
      if (isStudent) {
        const [items, myEnrollments] = await Promise.all([
          workspace ? apiRequest(`/api/practice-attachments/enrollment/${workspace.id}`, { token }) : apiRequest('/api/practice-attachments/me', { token }),
          apiRequest('/api/enrollments/me', { token }),
        ]);
        setRows(items); const active = unwrapPage(myEnrollments).filter(isActiveApprovedEnrollment);
        setEnrollments(active); if (!workspace && !enrollmentId && active.length) setEnrollmentId(String(active[0].id));
      } else setRows(workspace ? await apiRequest(`/api/practice-attachments/enrollment/${workspace.id}`, { token }) : await apiRequest('/api/practice-attachments/review', { token }));
    } catch (e) { setError(e.message || 'No se pudieron cargar los anexos.'); }
  }, [apiRequest, token, isStudent, workspace, enrollmentId]);
  useEffect(() => { load(); }, [load]);
  async function upload(event) {
    event.preventDefault(); if (!file) { setError('Selecciona un archivo PDF.'); return; }
    const target = workspace?.id || enrollmentId; if (!target) { setError('Selecciona la práctica del anexo.'); return; }
    setBusy(true); setError('');
    try {
      const body = new FormData(); body.append('enrollmentId', target); body.append('file', file); if (description.trim()) body.append('description', description.trim());
      await apiRequest('/api/practice-attachments', { method: 'POST', token, body }); setFile(null); setDescription(''); event.currentTarget.reset(); await load();
    } catch (e) { setError(e.message || 'No se pudo subir el PDF.'); } finally { setBusy(false); }
  }
  async function download(row) {
    try { const blob = await apiBlob(row.contentUrl, token); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download=row.originalFilename || 'anexo.pdf'; a.click(); URL.revokeObjectURL(url); }
    catch (e) { setError(e.message || 'No se pudo descargar el PDF.'); }
  }
  return <SectionCard title="Anexos PDF" description="Documentos complementarios de la práctica, separados de las evidencias fotográficas.">
    {error && <Alert tone="error">{error}</Alert>}
    {isStudent && operational && <form className="mb-5 grid gap-3 md:grid-cols-2" onSubmit={upload}>
      {!workspace && enrollments.length > 1 && <Field label="Práctica"><SearchableSelect options={enrollments.map(enrollment => ({ value: enrollment.id, label: enrollmentLabel(enrollment) }))} value={enrollmentId} onChange={setEnrollmentId} placeholder="Seleccionar práctica" searchPlaceholder="Buscar práctica" required /></Field>}
      <Field label="Documento PDF"><FileInput accept="application/pdf,.pdf" onChange={e=>setFile(e.target.files?.[0]||null)} /></Field>
      <Field className="md:col-span-2" label="Descripción (opcional)"><Input value={description} onChange={e=>setDescription(e.target.value)} placeholder="Ej.: autorización, guía o material complementario" /></Field>
      <div><PrimaryButton type="submit" icon={FileText} loading={busy}>Subir anexo PDF</PrimaryButton></div>
    </form>}
    {isStudent && !operational && <Alert tone="info">La práctica está en consulta; no se pueden adjuntar archivos nuevos.</Alert>}
    {!rows.length ? <EmptyState text="Todavía no hay anexos PDF para mostrar." /> : <DataTable columns={[
      {key:'originalFilename',header:'Documento'}, ...(!isStudent ? [{key:'studentIdentity',header:'Estudiante',render:r=><PersonCell person={r} fallback="Estudiante"/>}] : []),
      {key:'courseName',header:'Paralelo'}, {key:'description',header:'Descripción',render:r=>r.description||'—'},
      {key:'uploadedAt',header:'Fecha',render:r=>r.uploadedAt?new Date(r.uploadedAt).toLocaleDateString():'—'},
      {key:'actions',header:'Acciones',render:r=><ActionMenu label={`Opciones de ${r.originalFilename || 'anexo'}`} actions={[{key:'download',label:'Descargar PDF',icon:Download,onClick:()=>download(r)}]} />},
    ]} rows={rows} emptyText="Todavía no hay anexos PDF." onRowClick={download} />}
  </SectionCard>
}

function isActiveApprovedEnrollment(enrollment) {
  return enrollment.status === 'APPROVED' && enrollment.courseActive !== false;
}

function PhotoSection({
  title,
  photos,
  token,
  emptyText,
  canDelete = false,
  showStudent = true,
  onDelete,
  onDownload,
  onDownloadEvidenceGrid,
  pdfBusy = false,
  onOpen,
}) {
  return (
    <SectionCard title={title} action={<div className="flex flex-wrap items-center gap-2"><span className="text-sm text-body">{photos.length}</span>{photos.length > 0 && onDownloadEvidenceGrid && <SecondaryButton className="!w-auto" icon={Download} loading={pdfBusy} onClick={onDownloadEvidenceGrid} type="button">PDF de evidencias</SecondaryButton>}</div>}>
      {photos.length === 0 ? (
        <EmptyState text={emptyText} />
      ) : (
        <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,18rem),1fr))]">
          {photos.map((photo) => (
            <PhotoCard
              canDelete={canDelete}
              key={photo.id}
              photo={photo}
              showStudent={showStudent}
              token={token}
              onDelete={onDelete}
              onDownload={onDownload}
              onOpen={onOpen}
            />
          ))}
        </div>
      )}
    </SectionCard>
  );
}

function PhotoReviewFilters({ action, filters, leading, options, totalCount, visibleCount, onChange }) {
  function setFilter(key, value) {
    onChange((current) => ({
      ...current,
      [key]: value,
    }));
  }

  return (
    <FilterPanel
      activeCount={countActiveFilters(filters, ['search'])}
      action={action}
      hasActiveFilters={countActiveFilters(filters) > 0}
      leading={leading}
      onClear={() => onChange({ search: '', course: '', student: '', enrollment: '' })}
      search={(
        <Field label="Buscar">
          <Input
            placeholder="Descripción, archivo, paralelo o estudiante"
            type="search"
            value={filters.search}
            onChange={(event) => setFilter('search', event.target.value)}
          />
        </Field>
      )}
      summary={`${visibleCount} de ${totalCount} fotografías`}
      title="Filtrar fotografías"
    >
        {options.courses.length > 1 && <Field label="Paralelo">
          <SearchableSelect options={options.courses} value={filters.course} onChange={value => setFilter('course', value)} placeholder="Todos" emptyLabel="Todos" searchPlaceholder="Buscar paralelo" />
        </Field>}
        {options.students.length > 1 && <Field label="Estudiante">
          <SearchableSelect options={options.students} value={filters.student} onChange={value => setFilter('student', value)} placeholder="Todos" emptyLabel="Todos" searchPlaceholder="Buscar estudiante" />
        </Field>}
        {options.enrollments.length > 1 && <Field label="Inscripción">
          <SearchableSelect options={options.enrollments} value={filters.enrollment} onChange={value => setFilter('enrollment', value)} placeholder="Todas" emptyLabel="Todas" searchPlaceholder="Buscar inscripción" />
        </Field>}
    </FilterPanel>
  );
}

function filterPhotos(photos, filters) {
  const terms = normalizeText(filters.search).split(/\s+/).filter(Boolean);

  return photos.filter((photo) => {
    if (filters.course && photo.courseName !== filters.course) {
      return false;
    }

    const student = photo.studentFullName || photo.studentEmail || 'Estudiante';
    if (filters.student && student !== filters.student) {
      return false;
    }

    if (filters.enrollment && enrollmentLabelFromPhoto(photo) !== filters.enrollment) {
      return false;
    }

    if (!terms.length) {
      return true;
    }

    const haystack = normalizeText([
      photo.enrollmentId,
      photo.courseName,
      photo.studentFullName,
      photo.studentUsername,
      photo.studentIdentification,
      photo.description,
      photo.originalFilename,
      photo.practiceDate,
    ].filter(Boolean).join(' '));

    return terms.every((term) => haystack.includes(term));
  });
}

function countActiveFilters(filters, excludeKeys = []) {
  return Object.entries(filters || {})
    .filter(([key]) => !excludeKeys.includes(key))
    .filter(([, value]) => String(value || '').trim())
    .length;
}

function buildOptions(items, getValue) {
  const options = new Map();

  items.forEach((item) => {
    const value = getValue(item);

    if (value && !options.has(value)) {
      options.set(value, {
        value,
        label: value,
      });
    }
  });

  return Array.from(options.values()).sort((a, b) => a.label.localeCompare(b.label, 'es'));
}

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[_-]/g, ' ')
    .toLowerCase()
    .trim();
}

function enrollmentLabel(enrollment) {
  const parts = [
    enrollment.practiceName,
    enrollment.courseName,
    enrollment.groupName && `Grupo ${enrollment.groupName}`,
  ].filter(Boolean);

  return parts.join(' - ') || 'Paralelo de práctica';
}

function enrollmentLabelFromPhoto(photo) {
  return [
    photo.courseName,
  ].filter(Boolean).join(' - ');
}

function GroupedPhotoSection({ photos, token, emptyText, onDownload, onOpen, onDownloadEvidenceGrid, pdfBusyId = '' }) {
  const groups = groupPhotosByEnrollment(photos);

  if (photos.length === 0) {
    return (
      <SectionCard title="Evidencias por estudiante" action={<span className="text-sm text-body">0</span>}>
        <EmptyState text={emptyText} />
      </SectionCard>
    );
  }

  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <SectionCard
          action={<div className="flex flex-wrap items-center gap-2"><span className="text-sm text-body">{group.photos.length}</span><SecondaryButton className="!w-auto" disabled={!group.photos.length} icon={Download} loading={String(pdfBusyId) === group.key} onClick={() => onDownloadEvidenceGrid?.(group.key)} type="button">PDF de evidencias</SecondaryButton></div>}
          description={group.description}
          key={group.key}
          title={group.label}
        >
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,18rem),1fr))]">
            {group.photos.map((photo) => (
              <PhotoCard
                key={photo.id}
                photo={photo}
                token={token}
                onDownload={onDownload}
                onOpen={onOpen}
              />
            ))}
          </div>
        </SectionCard>
      ))}
    </div>
  );
}

function groupPhotosByEnrollment(photos) {
  const groups = new Map();

  photos.forEach((photo) => {
    const key = String(photo.enrollmentId || photo.id);

    if (!groups.has(key)) {
      groups.set(key, {
        key,
        label: photo.studentFullName || photo.studentEmail || 'Estudiante',
        enrollmentLabel: enrollmentLabelFromPhoto(photo),
        photos: [],
      });
    }

    groups.get(key).photos.push(photo);
  });

  return Array.from(groups.values())
    .map((group) => ({
      ...group,
      description: group.enrollmentLabel,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, 'es'));
}

function PhotoCard({
  photo,
  token,
  canDelete = false,
  showStudent = true,
  onDelete,
  onDownload,
  onOpen,
}) {
  const actions = [
    {
      key: 'view',
      label: 'Ver',
      icon: Maximize2,
      onClick: () => onOpen?.(photo),
    },
    {
      key: 'download',
      label: 'Descargar',
      icon: Download,
      onClick: () => onDownload?.(photo),
    },
  ];

  if (canDelete) {
    actions.push({
      key: 'delete',
      label: 'Quitar',
      icon: Trash2,
      onClick: () => onDelete?.(photo),
    });
  }

  return (
    <article className="sgp-color-card overflow-hidden rounded-lg border border-line bg-panel dark:border-line dark:bg-surface">
      <PhotoPreview photo={photo} token={token} onOpen={onOpen} />
      <div className="space-y-3 p-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p translate="no" className="text-sm font-semibold text-heading dark:text-heading">{photo.courseName || photo.originalFilename}</p>
            {showStudent && <p translate="no" className="text-xs text-body">{photo.studentFullName || photo.studentEmail || 'Estudiante'}</p>}
            <p className="text-xs text-body">Evidencia de práctica</p>
          </div>
        </div>
        {photo.description && <p className="line-clamp-3 text-sm text-body dark:text-body"><UserContent>{photo.description}</UserContent></p>}
        <div className="flex items-center justify-between gap-3">
          <ActionBar>
            <span className="text-xs text-body">{photo.practiceDate || 'Sin fecha'}</span>
            <span className="text-xs text-body">{formatBytes(photo.fileSize)}</span>
          </ActionBar>
          <ActionMenu actions={actions} label="Acciones de evidencia" />
        </div>
      </div>
    </article>
  );
}

function PhotoPreview({ photo, token, onOpen }) {
  const [source, setSource] = useState('');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl = '';

    setSource('');
    setFailed(false);

    if (!photo.contentUrl) {
      setFailed(true);
      return undefined;
    }

    apiBlob(photo.contentUrl, token)
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);

        if (active) {
          setSource(objectUrl);
        }
      })
      .catch(() => {
        if (active) {
          setFailed(true);
        }
      });

    return () => {
      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [photo.contentUrl, token]);

  if (!source || failed) {
    return (
      <div className="flex aspect-[4/3] items-center justify-center bg-panel-soft text-sm font-medium text-body dark:bg-surface-soft">
        {failed ? 'Vista no disponible' : 'Cargando'}
      </div>
    );
  }

  return (
    <button
      aria-label="Ver fotografia en pantalla completa"
      className="block w-full bg-panel-soft dark:bg-surface-soft"
      onClick={() => onOpen?.(photo)}
      type="button"
    >
      <img
        alt={photo.description || photo.originalFilename || 'Fotografía de práctica'}
        className="aspect-[4/3] w-full object-cover"
        onError={() => setFailed(true)}
        src={source}
      />
    </button>
  );
}

function PhotoFullscreen({ photo, token, onClose }) {
  const dialogRef = useRef(null);
  useDialogFocus(true, dialogRef, onClose);
  const [source, setSource] = useState('');
  const [failed, setFailed] = useState(false);
  const portalRoot = getPortalRoot();

  useEffect(() => {
    let active = true;
    let objectUrl = '';

    setSource('');
    setFailed(false);

    apiBlob(photo.contentUrl, token)
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);

        if (active) {
          setSource(objectUrl);
        }
      })
      .catch(() => {
        if (active) {
          setFailed(true);
        }
      });

    return () => {
      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [photo.contentUrl, token]);

  if (!portalRoot) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100001] flex items-center justify-center overflow-auto overscroll-contain bg-black/75 p-4"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
      ref={dialogRef}
      tabIndex={-1}
      aria-label={`Fotografía: ${photo.description || photo.originalFilename || 'Evidencia de práctica'}`}
      role="dialog"
      aria-modal="true"
    >
      <div className="absolute right-4 top-4 z-10">
        <SecondaryButton icon={X} onClick={onClose} type="button">
          Cerrar
        </SecondaryButton>
      </div>
      <div className="max-h-full max-w-full" onMouseDown={(event) => event.stopPropagation()}>
        {!source || failed ? (
          <div className="flex h-80 w-[min(90vw,42rem)] items-center justify-center rounded-lg bg-surface text-sm font-medium text-body">
            {failed ? 'Vista no disponible' : 'Cargando'}
          </div>
        ) : (
          <img
            alt={photo.description || photo.originalFilename || 'Fotografía de práctica'}
            className="max-h-[88vh] max-w-[96vw] object-contain"
            onError={() => setFailed(true)}
            src={source}
          />
        )}
      </div>
    </div>,
    portalRoot
  );
}
