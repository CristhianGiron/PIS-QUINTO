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

import { RecordList, RecordRow } from '../../../components/ui/RecordList';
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
    const current = assignments.get(key) || { id: row.enrollmentId, status: 'APPROVED', studentFullName: row.studentFullName || row.studentUsername || row.student || 'Estudiante asignado', courseName: row.courseName, educationalInstitutionName: row.educationalInstitutionName, forms: 0, pendingForms: 0, schedules: 0 };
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
  const visibleRows = state.rows.filter(row => `${row.studentFullName} ${row.courseName || ''}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  const pending = visibleRows.reduce((total, row) => total + row.pendingForms, 0);
  const firstPending = visibleRows.find(row => row.pendingForms > 0);
  const selected = state.rows.find(row => String(row.id) === id);
  if (state.loading) return <><PageHeader title="Mi institución" /><p role="status">Cargando estudiantes y asignaciones…</p></>;
  if (state.error) return <><PageHeader title="Mi institución" /><Alert tone="error">{state.error}</Alert><SecondaryButton onClick={() => setRetry(value => value + 1)}>Reintentar</SecondaryButton></>;
  if (id && !selected) return <><PageHeader title="Asignación no disponible" description="Esta práctica no aparece en tus entrevistas o jornadas asignadas." /><SecondaryButton onClick={() => setHashRoute('institution-work')}>Volver a estudiantes</SecondaryButton></>;
  if (!selected) return <>
    <PageHeader title="Mi institución" description="Selecciona un estudiante para consultar sus jornadas y atender sus entrevistas asignadas." />
    {pending > 0 && <section aria-label="Entrevistas por responder" className="rounded-xl border border-info/30 bg-info-soft p-4">
      <h2 className="font-semibold text-heading">Entrevistas por responder: {pending}</h2>
      <p className="mt-1 text-sm text-body">Abre las entrevistas pendientes del estudiante y registra tus respuestas.</p>
      <PrimaryButton className="mt-3" onClick={() => openAssignment(firstPending.id, 'forms')}>Atender entrevistas pendientes</PrimaryButton>
    </section>}
    <ListToolbar search={<SystemInput aria-label="Buscar estudiante asignado" placeholder="Buscar estudiante o paralelo" className="w-full" value={query} onChange={e => setQuery(e.target.value)} />} actions={<SecondaryButton onClick={() => setRetry(value => value + 1)}>Actualizar</SecondaryButton>} />
    {!state.rows.length && <Alert tone="info">Los estudiantes aparecerán cuando tengas entrevistas o jornadas vinculadas a sus prácticas.</Alert>}
    {state.rows.length > 0 && !visibleRows.length && <Alert tone="info">No hay estudiantes con esta búsqueda. <button className="font-semibold underline" onClick={() => { setQuery(''); setHashRoute('institution-work'); }}>Limpiar búsqueda</button></Alert>}
    {visibleRows.length > 0 && <RecordList label="Estudiantes asignados">{visibleRows.map(row => <RecordRow key={row.id}
      title={<UserContent>{row.studentFullName}</UserContent>} detail={row.courseName && <UserContent>{row.courseName}</UserContent>}
      context={row.pendingForms ? `${row.pendingForms} entrevista(s) por responder` : 'Sin entrevistas pendientes'}
      hint={`${row.schedules} jornada(s) programada(s)`} actionLabel="Abrir asignación" onClick={() => openAssignment(row.id)} />)}</RecordList>}
  </>;
  return <PracticeWorkspaceContext.Provider value={selected}>
    <nav aria-label="Ruta institucional" className="flex flex-wrap gap-3 text-sm text-primary"><button onClick={() => setHashRoute(lastListRoute.current)}>Mis estudiantes</button><span>/</span><button onClick={() => setHashRoute(assignmentRoute(selected.id))}><UserContent>{selected.studentFullName}</UserContent></button></nav>
    <PageHeader headingLevel="h1" contentTitle contentDescription title={selected.studentFullName} bannerPlacement={null} description={[selected.courseName, selected.educationalInstitutionName].filter(Boolean).join(' · ')} />
    {section && <SecondaryButton onClick={() => setHashRoute(assignmentRoute(selected.id))}>Volver a la asignación</SecondaryButton>}
    {section === 'forms' ? <PracticeFormsPage key={selected.id} /> : section === 'schedules' ? <SchedulesPage key={selected.id} /> : section ? <Alert tone="warning">Este apartado no está disponible para tu rol.</Alert> : <div className="grid gap-4 md:grid-cols-2"><WorkflowCard title="Entrevistas asignadas" description="Consulta y responde las entrevistas de esta práctica." onClick={() => setHashRoute(assignmentRoute(selected.id, 'forms'))} /><WorkflowCard title="Jornadas y asistencias" description="Consulta la programación y las asistencias de este estudiante." onClick={() => setHashRoute(assignmentRoute(selected.id, 'schedules'))} /></div>}
  </PracticeWorkspaceContext.Provider>;
}
