/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          PracticeWorkspacePage.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Presenta las prácticas asignadas y permite abrir las actividades de cada práctica.
 */

import { Input as SystemInput, Select as SystemSelect } from "../../../components/ui/FormControls";
import { UserContent } from '../../../components/ui/UserContent';

import { PracticeIncidentsPage } from './PracticeIncidentsPage';
import { PracticeDocumentVersionsPage } from '../../documents/pages/PracticeDocumentVersionsPage';
import { PracticeDeadlinesPage } from './PracticeDeadlinesPage';


import { usePracticeQueue, practiceQueueStep } from '../../../hooks/usePracticeQueue';
import { PracticeOverview } from '../components/PracticeOverview';
import { WorkflowCard } from '../../../components/ui/WorkflowCard';
import { RecordList, RecordRow } from '../../../components/ui/RecordList';
import { ListToolbar } from '../../../components/ui/ListToolbar';
import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { ArrowLeft, BookOpen, Search, RefreshCw, Download } from 'lucide-react';
import { apiRequest, apiBlob, unwrapPage } from '../../../api/client';
import { useAuth } from '../../auth/context/AuthContext';
import { PracticeWorkspaceContext } from '../context/PracticeWorkspaceContext';
import { groupPractices, practiceSections, workspaceRoute, practiceListRoute, PRACTICE_SECTION_HELP } from '../../../config/practiceWorkflow';
import { getRouteSegments, setHashRoute } from '../../../utils/routes';
import { PageHeader } from '../../../components/ui/PageHeader';
import { ActionMenu } from '../../../components/ui/ActionMenu';
import { SectionCard } from '../../../components/ui/SectionCard';
import { Alert } from '../../../components/ui/Alert';
import { PracticeStatusBadge } from '../components/PracticeStatusBadge';
import { SecondaryButton } from '../../../components/ui/ActionBar';
import { PhotosPage } from '../../evidence/pages/PhotosPage';
import { PracticeFormsPage, ObservationFormsPage } from '../../practice-forms/pages/PracticeFormsPage';
import { DidacticPlansPage } from '../../documents/pages/DidacticPlansPage';
import { DocumentsPage } from '../../documents/pages/DocumentsPage';
import { SchedulesPage } from '../../schedules/pages/SchedulesPage';
import { PracticeCatalogBoard } from '../components/PracticeCatalogBoard';

const pages = { incidents: PracticeIncidentsPage, 'document-versions': PracticeDocumentVersionsPage, deadlines: PracticeDeadlinesPage, photos: PhotosPage, forms: PracticeFormsPage, 'observation-forms': ObservationFormsPage, 'didactic-plans': DidacticPlansPage, documents: DocumentsPage, schedules: SchedulesPage };
const isStudentOnly = roles => roles.includes('ROLE_ESTUDIANTE') && !roles.some(role => ['ROLE_ADMIN', 'ROLE_DIRECTOR_PRACTICAS', 'ROLE_TUTOR_PRACTICAS', 'ROLE_TUTOR_INSTITUCIONAL', 'ROLE_DIRECTORA_INSTITUCION'].includes(role));

export function PracticeWorkspacePage({ route = 'dashboard' }) {
  const { token, roles } = useAuth();
  const student = isStudentOnly(roles);
  const institutionalDirector = roles.includes('ROLE_DIRECTORA_INSTITUCION') && !roles.some(role => ['ROLE_ADMIN', 'ROLE_DIRECTOR_PRACTICAS', 'ROLE_TUTOR_PRACTICAS', 'ROLE_TUTOR_INSTITUCIONAL', 'ROLE_ESTUDIANTE'].includes(role));
  const [queueRevision, setQueueRevision] = useState(0);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  async function downloadArchive() {
    if (exporting || !practiceId) return;
    setExporting(true); setExportError('');
    try {
      const blob = await apiBlob(`/api/enrollments/${practiceId}/archive.zip`, token);
      const url = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = url; link.download = `expediente-practica-${practiceId}.zip`;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) { setExportError(error.message || 'No se pudo descargar el expediente.'); }
    finally { setExporting(false); }
  }
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('current');
  const [groupId, setGroupId] = useState('');
  const lastListRoute = useRef('practices');
  const segments = getRouteSegments(route);
  const routeAction = new URLSearchParams(route.split('?')[1] || '').get('action');
  const roleMode = new URLSearchParams(route.split('?')[1] || '').get('roleMode');
  const hasBothPracticeRoles = roles.includes('ROLE_DIRECTOR_PRACTICAS') && roles.includes('ROLE_TUTOR_PRACTICAS') && !roles.includes('ROLE_ADMIN');
  const activeRoleMode = hasBothPracticeRoles && ['director', 'tutor'].includes(roleMode) ? roleMode : '';
  const workspaceRoles = useMemo(() => activeRoleMode === 'tutor'
    ? roles.filter(role => role !== 'ROLE_DIRECTOR_PRACTICAS')
    : activeRoleMode === 'director'
      ? roles.filter(role => role !== 'ROLE_TUTOR_PRACTICAS')
      : roles, [activeRoleMode, roles]);
  const workspaceRouteFor = (id, section = '') => {
    const target = workspaceRoute(id, section);
    return activeRoleMode ? `${target}?roleMode=${activeRoleMode}` : target;
  };
  const practiceId = segments[0] === 'practices' ? segments[1] : null;
  const sectionId = segments.slice(2).join('/');
  useEffect(() => {
    if (practiceId) {
      if (activeRoleMode) lastListRoute.current = `practices?roleMode=${activeRoleMode}`;
      return;
    }
    const params = new URLSearchParams(route.split('?')[1] || '');
    setStatus(['current', 'history', 'all'].includes(params.get('status')) ? params.get('status') : 'current');
    setGroupId(params.get('course') || '');
    setQuery(params.get('q') || '');
    lastListRoute.current = route.startsWith('practices') ? route : 'practices';
  }, [route, practiceId, token, activeRoleMode]);
  function showList(nextStatus = status, nextGroup = groupId, nextQuery = query) {
    setStatus(nextStatus); setGroupId(nextGroup); setQuery(nextQuery);
    const baseTarget = practiceListRoute({ status: nextStatus, courseId: nextGroup, query: nextQuery });
    const target = activeRoleMode ? `${baseTarget}${baseTarget.includes('?') ? '&' : '?'}roleMode=${activeRoleMode}` : baseTarget;
    lastListRoute.current = target;
    setHashRoute(target);
  }

  const sections = useMemo(() => practiceSections(workspaceRoles), [workspaceRoles]);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setRows(unwrapPage(await apiRequest('/api/enrollments/practices', { token }))); setQueueRevision(value => value + 1); }
    catch (e) { setError(e.message || 'No se pudieron cargar las prácticas.'); setRows([]); }
    finally { setLoading(false); }
  }, [token]);
  useEffect(() => { if (!institutionalDirector) load(); else setLoading(false); }, [load, institutionalDirector]);
  const practice = rows.find(row => String(row.id) === String(practiceId));
  const filtered = rows.filter(row => {
    if (status === 'current' && (['COMPLETED','WITHDRAWN'].includes(row.status) || row.archived)) return false;
    if (status === 'history' && !['COMPLETED','WITHDRAWN'].includes(row.status) && !row.archived) return false;
    return [row.practiceName, row.courseName, row.studentFullName, row.student, row.educationalInstitutionName, row.groupName, row.academicCycleName].filter(Boolean).join(' ').toLocaleLowerCase().includes(query.toLocaleLowerCase());
  });
  const groups = groupPractices(filtered);
  const currentGroup = groupPractices(rows).find(group => group.id === groupId);
  const institutionalTutor = roles.includes('ROLE_TUTOR_INSTITUCIONAL') && !roles.some(role => ['ROLE_ADMIN','ROLE_DIRECTOR_PRACTICAS','ROLE_TUTOR_PRACTICAS','ROLE_ESTUDIANTE'].includes(role));
  const visibleRows = currentGroup ? filtered.filter(row => String(row.courseId ?? `practice-${row.id}`) === groupId) : student ? filtered : [];
  const queue = usePracticeQueue({ token, roles: workspaceRoles, revision: queueRevision,
    enabled: !institutionalDirector && !practiceId && (student || institutionalTutor || Boolean(currentGroup)) && rows.some(row => row.status === 'APPROVED' && !row.archived && row.courseActive !== false) });
  function openPractice(row) {
    const baseTarget = practiceListRoute({ status, courseId: groupId, query });
    lastListRoute.current = activeRoleMode ? `${baseTarget}${baseTarget.includes('?') ? '&' : '?'}roleMode=${activeRoleMode}` : baseTarget;
    setHashRoute(workspaceRouteFor(row.id));
  }
  const title = student ? 'Mis prácticas' : roles.includes('ROLE_TUTOR_INSTITUCIONAL') ? 'Prácticas de estudiantes asignados' : 'Prácticas asignadas';

  if (institutionalDirector) return <>
    <PageHeader title="Mi institución" description="Elige el trabajo que necesitas atender con los estudiantes de tu institución." />
    <div className="grid gap-4 md:grid-cols-2">
      <WorkCard title="Entrevistas asignadas" description="Consulta las entrevistas asignadas, descarga el PDF y carga el documento firmado." onClick={() => setHashRoute('forms')} />
      <WorkCard title="Jornadas de estudiantes" description="Consulta la programación y las asistencias de tu institución." onClick={() => setHashRoute('schedules')} />
    </div>
  </>;

  const hasDirectorRole = roles.includes('ROLE_DIRECTOR_PRACTICAS');
  const hasPracticeTutorRole = roles.includes('ROLE_TUTOR_PRACTICAS');
  const choosePracticeRole = !roles.includes('ROLE_ADMIN') && hasDirectorRole && hasPracticeTutorRole && !['director', 'tutor'].includes(roleMode);
  if (!practiceId && choosePracticeRole) return <>
    <PageHeader title="Prácticas" description="Elige desde qué función quieres trabajar. Cada espacio muestra las tareas propias de ese rol." />
    <div className="grid gap-4 md:grid-cols-2">
      <WorkCard title="Dirección de prácticas" description="Coordina las prácticas de la carrera, sus asignaciones y revisiones." onClick={() => setHashRoute('practices?roleMode=director')} />
      <WorkCard title="Tutoría de prácticas" description="Atiende las prácticas de los paralelos que tienes asignados como tutor." onClick={() => setHashRoute('practices?roleMode=tutor')} />
    </div>
  </>;
  if (!practiceId && roles.some(role => ['ROLE_ADMIN', 'ROLE_DIRECTOR_PRACTICAS', 'ROLE_TUTOR_PRACTICAS'].includes(role))) {
    return <PracticeCatalogBoard roleMode={roleMode} openCreateOnLoad={routeAction === 'create'} />;
  }

  if (!practiceId) return <>
    <PageHeader title={currentGroup?.label ? `Prácticas · ${currentGroup.label}` : title} contentTitle={Boolean(currentGroup)}
      description={currentGroup ? <><UserContent>{currentGroup.cycle}</UserContent>{currentGroup.cycle && ' · '}{visibleRows.length} de {currentGroup.rows.length} prácticas visibles</> : student ? 'Abre tu práctica para ver qué debes hacer y acceder a tus documentos y actividades.' : institutionalTutor ? 'Consulta directamente las prácticas de estudiantes asignados a tu institución.' : 'Abre un paralelo y después la práctica de un estudiante para consultar o atender su trabajo.'}
      helpText={currentGroup ? 'Consulta las prácticas de este paralelo. La búsqueda y el estado filtran esta lista sin cambiar el paralelo seleccionado.' : undefined} />
    {error && <Alert tone="error">{error}</Alert>}
    {groupId && <SecondaryButton icon={ArrowLeft} onClick={() => showList(status, '')}>Volver a paralelos</SecondaryButton>}
    <ListToolbar search={<label className="block relative"><Search size={17} className="absolute left-3 top-3 text-muted" /><SystemInput aria-label="Buscar prácticas" className="w-full pl-10 pr-3" placeholder={student ? 'Buscar por paralelo o institución' : 'Buscar estudiante, práctica o institución'} value={query} onChange={e => setQuery(e.target.value)} /></label>} actions={<>
      <SystemSelect aria-label="Estado de las prácticas" className="!w-auto" value={status} onChange={e => showList(e.target.value, groupId)}><option value="current">Actuales</option><option value="history">Historial</option><option value="all">Todas</option></SystemSelect>
      {query && <SecondaryButton intent="neutral" onClick={() => showList(status, groupId, '')}>Limpiar búsqueda</SecondaryButton>}
      <SecondaryButton icon={RefreshCw} loading={loading} onClick={load}>Actualizar</SecondaryButton>
    </>} />
    {loading ? <p role="status" className="py-10 text-body">Cargando prácticas…</p> : !error && groupId && !currentGroup ? <SectionCard title="Paralelo no disponible"><p className="text-sm text-body">Este paralelo no está entre tus asignaciones disponibles.</p></SectionCard>
      : !error && !(currentGroup ? visibleRows : filtered).length ? <SectionCard title={query ? 'Sin coincidencias' : 'Sin prácticas en esta vista'}>
        <p className="text-sm text-body">{query ? 'No hay coincidencias. Prueba otra búsqueda.' : rows.length ? 'No hay prácticas con estos filtros. Puedes mostrar todas para encontrar la que buscas.' : student ? 'Aquí encontrarás las prácticas que te asigne el personal académico. Cuando tengas una asignada, podrás abrirla y comenzar a trabajar.' : 'No hay prácticas asignadas en esta vista. Puedes cambiar el estado o volver a consultar más tarde.'}</p>
        {rows.length > 0 && !query && <SecondaryButton onClick={() => showList('all', groupId, '')}>Mostrar todas las prácticas</SecondaryButton>}
      </SectionCard> : null}
    {!student && !institutionalTutor && !groupId && <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{groups.map(group => <WorkCard key={group.id} contentTitle title={group.label} description={<>{group.cycle && <><UserContent>{group.cycle}</UserContent> · </>}{`${group.rows.length} práctica(s)`}</>} onClick={() => showList(status, group.id)} />)}</div>}
    {(student || institutionalTutor) && filtered.length > 0 && <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {filtered.map(row => <WorkCard key={row.id}
        imagePath={row.coverImageUrl}
        coverPlaceholder="Esta práctica aún no tiene portada"
        contentTitle
        title={row.practiceName || row.courseName || 'Práctica asignada'}
        description={<>
          <span className="block"><UserContent>{row.courseName || row.groupName || 'Paralelo asignado'}</UserContent>{row.educationalInstitutionName && <> · <UserContent>{row.educationalInstitutionName}</UserContent></>}</span>
          {institutionalTutor && <span className="mt-1 block">Estudiante: <UserContent>{row.studentFullName || row.studentEmail || 'Asignado a esta práctica'}</UserContent></span>}
          <span className="mt-1 block">{practiceQueueStep(row, workspaceRoles, queue).title}</span>
          <span className="mt-2 block"><PracticeStatusBadge practice={row} /></span>
        </>}
        onClick={() => openPractice(row)}
      />)}
    </div>}
    {!student && !institutionalTutor && currentGroup && <PracticeList rows={visibleRows} roles={workspaceRoles} queue={queue} onOpen={openPractice} />}
  </>;

  if (loading) return <p role="status">Cargando práctica…</p>;
  if (error || !practice) return <><PageHeader title="Práctica no disponible" description="No se pudo abrir esta práctica dentro de tus asignaciones." />{error && <Alert tone="error">{error}</Alert>}<SecondaryButton onClick={() => setHashRoute('practices')}>Volver a mis prácticas</SecondaryButton><SecondaryButton onClick={load}>Reintentar</SecondaryButton></>;
  const documentSections = sections.filter(item => item.id.startsWith('documents/'));
  const section = sectionId === 'documents' && documentSections.length ? { id: 'documents', label: 'Documentos y evaluación' } : sections.find(item => item.id === sectionId);
  const Page = section && section.id !== 'documents' ? pages[section.id.split('/')[0]] : null;
  const operational = practice.status === 'APPROVED' && !practice.archived && practice.courseActive !== false;
  return <PracticeWorkspaceContext.Provider value={practice}>
    {exportError && <Alert tone="error">{exportError}</Alert>}
    <section aria-label="Práctica seleccionada" className={`sgp-practice-context rounded-xl border border-line bg-panel ${sectionId ? 'space-y-2 p-3' : 'space-y-4 p-4 md:p-6'}`} style={{ '--practice-accent': practice.practiceColor || '#355C7D' }}>
      {sectionId && <h1 className="sr-only"><UserContent>{student ? practice.practiceName || practice.courseName : practice.studentFullName || practice.student}</UserContent></h1>}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
        <nav aria-label="Ruta de la práctica" className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-body"><button className="min-h-10 text-primary hover:underline" onClick={() => setHashRoute(lastListRoute.current)}>{title}</button><span aria-hidden="true">/</span><button className="min-h-10 text-primary hover:underline" onClick={() => setHashRoute(workspaceRouteFor(practice.id))}>{practice.practiceName || practice.courseName ? <UserContent>{practice.practiceName || practice.courseName}</UserContent> : 'Práctica'}</button>{section && <><span aria-hidden="true">/</span><span aria-current="page">{section.label}</span></>}</nav>
        <div className="flex flex-none items-center gap-2"><PracticeStatusBadge practice={practice} />{!institutionalDirector && <ActionMenu label="Acciones de la práctica" actions={[{key:'archive',label:exporting ? 'Preparando expediente…' : 'Descargar expediente',icon:Download,onClick:downloadArchive,disabled:exporting}]} />}</div>
      </div>
      {!sectionId ? <div><h1 className="text-2xl font-semibold tracking-tight text-heading"><UserContent>{student ? practice.practiceName || practice.courseName : practice.studentFullName || practice.student}</UserContent></h1><p className="mt-1 text-sm text-body">{practice.educationalInstitutionName ? <UserContent>{practice.educationalInstitutionName}</UserContent> : 'Institución por asignar'}</p><details className="mt-2 text-sm text-muted"><summary className="w-fit cursor-pointer py-1 font-medium">Datos de la práctica y tutores</summary><p className="mt-2 text-sm text-muted">{[practice.academicCycleName, practice.groupName, practice.practiceTutor && `Tutor de prácticas: ${practice.practiceTutor}`, practice.institutionalTutor && `Tutor institucional: ${practice.institutionalTutor}`].filter(Boolean).join(' · ')}</p></details></div>
       : <details className="text-sm text-body"><summary className="w-fit cursor-pointer rounded py-1 font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus">Datos de la práctica</summary><p className="mt-2">{[practice.studentFullName,practice.educationalInstitutionName || 'Institución por asignar',practice.academicCycleName,practice.groupName,practice.practiceTutor && `Tutor de prácticas: ${practice.practiceTutor}`,practice.institutionalTutor && `Tutor institucional: ${practice.institutionalTutor}`].filter(Boolean).join(' · ')}</p></details>}
      <nav aria-label="Secciones de la práctica" className="flex flex-wrap items-center gap-2 border-t border-line pt-2">
        <SectionButton active={!sectionId} onClick={() => setHashRoute(workspaceRouteFor(practice.id))}>{sectionId ? 'Volver al resumen' : 'Resumen de la práctica'}</SectionButton>
        <label className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-sm text-body"><span className={sectionId ? 'sr-only' : ''}>Ir a un apartado</span>
          <SystemSelect data-sgp-translate="" aria-label="Apartado de la práctica" className="w-full max-w-sm" value={sectionId} onChange={event => setHashRoute(workspaceRouteFor(practice.id, event.target.value))}>
            <option value="">{sectionId ? 'Resumen de la práctica' : 'Seleccionar apartado'}</option>
            {documentSections.length > 0 && <optgroup label="Documentos"><option value="documents">Documentos y evaluación</option>{documentSections.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</optgroup>}
            <optgroup label="Actividades">{sections.filter(item => !item.id.startsWith('documents/') && !['incidents','document-versions','deadlines'].includes(item.id)).map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</optgroup>
            <optgroup label="Consultas y cambios">{sections.filter(item => ['incidents','document-versions','deadlines'].includes(item.id)).map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</optgroup>
          </SystemSelect>
        </label>
      </nav>
    </section>
    {!operational && <Alert tone="info">{practice.status === 'PENDING' ? 'El personal académico debe habilitar esta práctica antes de que puedas trabajar.' : 'Esta práctica está disponible para consulta de sus registros. La creación de actividades requiere una práctica activa y aprobada.'}</Alert>}
    {sectionId && !section && <Alert tone="warning">Esta sección no está disponible para tu rol.</Alert>}
    {sectionId === 'documents' && documentSections.length > 0 && <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{documentSections.map(item => <WorkCard key={item.id} title={item.label} description="Consulta el estado del documento y las acciones disponibles para tu rol." onClick={() => setHashRoute(workspaceRouteFor(practice.id, item.id))} Icon={item.Icon} />)}</div>}
    {Page ? <div key={`${practice.id}/${sectionId}`} className="practice-workspace-content"><Page activeModuleId={section.id.split('/')[1]} onPracticeChanged={load} /></div> : !sectionId && <>
      <PracticeOverview key={practice.id} practice={practice}>
        <section aria-label="Actividades de la práctica" className="space-y-3">
          <h2 className="text-base font-semibold text-heading">¿Qué necesitas hacer?</h2>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {documentSections.length > 0 && <WorkCard title="Documentos y evaluación" description={student ? 'Prepara tus documentos, revisa su estado y atiende observaciones.' : 'Consulta documentos y su estado de revisión.'} onClick={() => setHashRoute(workspaceRouteFor(practice.id, 'documents'))} />}
            {sections.filter(item => !item.id.startsWith('documents/') && !['incidents','document-versions','deadlines'].includes(item.id)).map(item => <WorkCard key={item.id} title={item.label} description={PRACTICE_SECTION_HELP[item.id]} onClick={() => setHashRoute(workspaceRouteFor(practice.id, item.id))} Icon={item.Icon} />)}
          </div>
        </section>
        <SectionCard title="Consultas y cambios" collapsible defaultCollapsed>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{sections.filter(item => ['incidents','document-versions','deadlines'].includes(item.id)).map(item => <WorkCard key={item.id} title={item.label} description={PRACTICE_SECTION_HELP[item.id]} onClick={() => setHashRoute(workspaceRouteFor(practice.id, item.id))} Icon={item.Icon} />)}</div>
        </SectionCard>
      </PracticeOverview>
    </>}
  </PracticeWorkspaceContext.Provider>;
}
function SectionButton({ active, children, onClick }) { return <button type="button" onClick={onClick} aria-current={active ? 'page' : undefined} className={`min-h-11 shrink-0 rounded-md px-3 py-2 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus ${active ? 'bg-primary text-inverse' : 'text-body hover:bg-surface-soft'}`}>{children}</button>; }
function WorkCard({ Icon = BookOpen, ...props }) { return <WorkflowCard Icon={Icon} {...props} />; }

function PracticeList({ rows, student = false, roles, queue, onOpen }) {
  if (!rows.length) return null;
  return <RecordList label="Prácticas disponibles" className="sgp-practice-list">
    {rows.map(row => <RecordRow key={row.id} className="sgp-practice-row" onClick={() => onOpen(row)}
      data-state={row.archived ? 'ARCHIVED' : row.status}
      title={<UserContent>{row.practiceName || row.courseName || 'Práctica asignada'}</UserContent>}
      detail={!student && (row.studentFullName || row.studentEmail) ? <UserContent>{row.studentFullName || row.studentEmail}</UserContent> : row.groupName ? <UserContent>{row.groupName}</UserContent> : null}
      context={row.educationalInstitutionName ? <UserContent>{row.educationalInstitutionName}</UserContent> : 'Institución por asignar'}
      hint={<PracticeHint step={practiceQueueStep(row, roles, queue)} />} status={<PracticeStatusBadge practice={row} />} />)}
  </RecordList>;
}

function PracticeHint({ step }) {
  return <><span>{step.title}</span>{step.section?.startsWith('documents/') && step.description && <> · <span>{step.description}</span></>}</>;
}
