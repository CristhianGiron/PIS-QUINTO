/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          InstitutionWorkPage.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Agrupa las tareas y asignaciones vinculadas al trabajo de la institución.
 */

import { Input as SystemInput } from "../../../components/ui/FormControls";
import { UserContent } from '../../../components/ui/UserContent';

import { ListToolbar } from '../../../components/ui/ListToolbar';
import { useEffect, useState, useRef } from 'react';
import { apiRequest, unwrapPage } from '../../../api/client';
import { useAuth } from '../../auth/context/AuthContext';
import { PracticeWorkspaceContext } from '../../practices/context/PracticeWorkspaceContext';
import { PageHeader } from '../../../components/ui/PageHeader';
import { WorkflowCard } from '../../../components/ui/WorkflowCard';
import { PrimaryButton, SecondaryButton } from '../../../components/ui/ActionBar';
import { Alert } from '../../../components/ui/Alert';
import { getRouteSegments, setHashRoute } from '../../../utils/routes';
import { PracticeFormsPage } from '../../practice-forms/pages/PracticeFormsPage';
import { SchedulesPage } from '../../schedules/pages/SchedulesPage';

export function institutionAssignments(forms, schedules) {
  const assignments = new Map();
  for (const row of [...forms, ...schedules]) {
    if (row.enrollmentId == null) continue;
    const key = String(row.enrollmentId);
    const current = assignments.get(key) || { id: row.enrollmentId, status: 'APPROVED', practiceName: row.practiceName || row.courseName, coverImageUrl: row.coverImageUrl, studentFullName: row.studentFullName || row.studentEmail || 'Estudiante asignado', courseName: row.courseName, educationalInstitutionName: row.educationalInstitutionName, forms: 0, pendingForms: 0, schedules: 0 };
    current.practiceName ||= row.practiceName || row.courseName;
    current.coverImageUrl ||= row.coverImageUrl;
    if (forms.includes(row)) { current.forms++; if (row.status === 'SENT') current.pendingForms++; } else current.schedules++;
    assignments.set(key, current);
  }
  return [...assignments.values()];
}
export function InstitutionWorkPage({ route = '' }) {
  const { token } = useAuth();
  const [state, setState] = useState({ rows: [], loading: true, error: '' });
  const [retry, setRetry] = useState(0);
  const [query, setQuery] = useState('');
  const lastListRoute = useRef('institution-work');
  useEffect(() => {
    let active = true;
    setState({ rows: [], loading: true, error: '' });
    Promise.all([apiRequest('/api/practice-forms/assigned', { token }), apiRequest('/api/practice-schedules/institution-review', { token })])
      .then(([forms, schedules]) => { if (active) setState({ rows: institutionAssignments(unwrapPage(forms), unwrapPage(schedules)), loading: false, error: '' }); })
      .catch(e => { if (active) setState({ rows: [], loading: false, error: e.message || 'No se pudieron cargar las asignaciones.' }); });
    return () => { active = false; };
  }, [token, retry]);
  const segments = getRouteSegments(route);
  const id = segments[0] === 'institution-work' ? segments[1] : null;
  const section = segments[2];
  useEffect(() => {
    const search = new URLSearchParams(route.split('?')[1] || '').get('q') || '';
    setQuery(search);
    const params = new URLSearchParams();
    if (search) params.set('q', search);
    lastListRoute.current = `institution-work${params.size ? '?' + params.toString() : ''}`;
  }, [route, id, token]);
  function assignmentRoute(id, section = '') {
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    return `institution-work/${id}${section ? '/' + section : ''}${params.size ? '?' + params.toString() : ''}`;
  }
  function openAssignment(id, section = '') {
    setHashRoute(assignmentRoute(id, section));
  }
  const visibleRows = state.rows.filter(row => `${row.practiceName || ''} ${row.studentFullName} ${row.courseName || ''}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const pending = visibleRows.reduce((total, row) => total + row.pendingForms, 0);
  const firstPending = visibleRows.find(row => row.pendingForms > 0);
  const selected = state.rows.find(row => String(row.id) === id);
  if (state.loading) return <><PageHeader title="Prácticas de mi institución" /><p role="status">Cargando prácticas asignadas…</p></>;
  if (state.error) return <><PageHeader title="Prácticas de mi institución" /><Alert tone="error">{state.error}</Alert><SecondaryButton onClick={() => setRetry(value => value + 1)}>Reintentar</SecondaryButton></>;
  if (id && !selected) return <><PageHeader title="Práctica no disponible" description="Esta práctica no aparece en tus entrevistas o jornadas asignadas." /><SecondaryButton onClick={() => setHashRoute('institution-work')}>Volver a prácticas</SecondaryButton></>;
  if (!selected) return <>
    <PageHeader title="Prácticas de mi institución" description="Abre una práctica para atender las entrevistas y jornadas vinculadas a su estudiante." />
    {pending > 0 && <section aria-label="PDF firmados pendientes" className="rounded-xl border border-info/30 bg-info-soft p-4">
      <h2 className="font-semibold text-heading">PDF firmados pendientes: {pending}</h2>
      <p className="mt-1 text-sm text-body">Descarga los formularios enviados, complétalos a mano y carga los PDF firmados.</p>
      <PrimaryButton className="mt-3" onClick={() => openAssignment(firstPending.id, 'forms')}>Revisar formularios pendientes</PrimaryButton>
    </section>}
    <ListToolbar search={<SystemInput aria-label="Buscar práctica" placeholder="Buscar práctica, estudiante o paralelo" className="w-full" value={query} onChange={e => setQuery(e.target.value)} />} actions={<SecondaryButton onClick={() => setRetry(value => value + 1)}>Actualizar</SecondaryButton>} />
    {!state.rows.length && <Alert tone="info">Las prácticas aparecerán cuando tengas formularios o jornadas vinculadas a estudiantes de tu institución.</Alert>}
    {state.rows.length > 0 && !visibleRows.length && <Alert tone="info">No hay prácticas con esta búsqueda. <button className="font-semibold underline" onClick={() => { setQuery(''); setHashRoute('institution-work'); }}>Limpiar búsqueda</button></Alert>}
    {visibleRows.length > 0 && <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visibleRows.map(row => <WorkflowCard key={row.id}
      contentTitle
      title={row.practiceName || row.courseName || 'Práctica asignada'}
      imagePath={row.coverImageUrl}
      coverPlaceholder="Esta práctica aún no tiene portada"
      description={<><span className="block">Estudiante: <UserContent>{row.studentFullName}</UserContent></span><span className="mt-1 block">{row.educationalInstitutionName || row.courseName}</span><span className="mt-2 block">{row.pendingForms ? `${row.pendingForms} PDF firmado(s) pendiente(s)` : 'Sin PDF pendientes'} · {row.schedules} jornada(s)</span></>}
      onClick={() => openAssignment(row.id)} />)}</div>}
  </>;
  return <PracticeWorkspaceContext.Provider value={selected}>
    <nav aria-label="Ruta institucional" className="flex flex-wrap gap-3 text-sm text-primary"><button onClick={() => setHashRoute(lastListRoute.current)}>Prácticas de mi institución</button><span>/</span><button onClick={() => setHashRoute(assignmentRoute(selected.id))}><UserContent>{selected.practiceName || selected.courseName || 'Práctica'}</UserContent></button></nav>
    <PageHeader headingLevel="h1" contentTitle contentDescription title={selected.practiceName || selected.courseName || 'Práctica'} bannerPlacement={null} description={[selected.studentFullName, selected.educationalInstitutionName].filter(Boolean).join(' · ')} />
    {section && <SecondaryButton onClick={() => setHashRoute(assignmentRoute(selected.id))}>Volver a la asignación</SecondaryButton>}
    {section === 'forms' ? <PracticeFormsPage key={selected.id} /> : section === 'schedules' ? <SchedulesPage key={selected.id} /> : section ? <Alert tone="warning">Este apartado no está disponible para tu rol.</Alert> : <div className="grid gap-4 md:grid-cols-2"><WorkflowCard title="Entrevistas asignadas" description="Consulta los formularios enviados y carga los PDF firmados." onClick={() => setHashRoute(assignmentRoute(selected.id, 'forms'))} /><WorkflowCard title="Jornadas y asistencias" description="Consulta la programación y las asistencias de este estudiante." onClick={() => setHashRoute(assignmentRoute(selected.id, 'schedules'))} /></div>}
  </PracticeWorkspaceContext.Provider>;
}
