/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          PracticeOfferingsPanel.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Permite crear prácticas del paralelo e inscribir a los estudiantes de su listado académico.
 */

import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useAuth } from '../../auth/context/AuthContext';
import { apiRequest, unwrapPage } from '../../../api/client';
import { SectionCard } from '../../../components/ui/SectionCard';
import { Field, Input, PasswordInput } from '../../../components/ui/FormControls';
import { IconButton } from '../../../components/ui/IconButton';
import { SearchableSelect } from '../../../components/ui/SearchableSelect';
import { PrimaryButton, SecondaryButton } from '../../../components/ui/ActionBar';
import { Alert } from '../../../components/ui/Alert';
import { DataTable } from '../../../components/ui/DataTable';
import { ActionMenu } from '../../../components/ui/ActionMenu';
import { Modal } from '../../../components/ui/Modal';
import { useConfirm } from '../../../components/ui/ConfirmDialog';
import { EntitySelect } from '../../../components/ui/EntitySelect';
import { setHashRoute } from '../../../utils/routes';
import { workspaceRoute } from '../../../config/practiceWorkflow';
import { EntityImagePicker } from '../../../components/ui/EntityImage';
import { StudentDetails } from '../../accounts/components/StudentDetails';
import { PersonCell } from '../../../components/PersonCell';

export function PracticeOfferingsPanel({ courseId, course, initialPracticeId = '', onAssigned, onPracticeSelected }) {
  const { token, roles } = useAuth();
  const isAdmin = roles.includes('ROLE_ADMIN');
  const canCreateGroups = isAdmin || roles.includes('ROLE_DIRECTOR_PRACTICAS') || roles.includes('ROLE_TUTOR_PRACTICAS');
  const confirm = useConfirm();
  const [practices, setPractices] = useState([]);
  const [roster, setRoster] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [groups, setGroups] = useState([]);
  const [practiceId, setPracticeId] = useState('');
  const [addingStudent, setAddingStudent] = useState(false);
  const [quickCreate, setQuickCreate] = useState('');
  const [quickError, setQuickError] = useState('');
  const [quickSaving, setQuickSaving] = useState(false);
  const [quickForm, setQuickForm] = useState({ username: '', password: '', names: '', lastNames: '', cedula: '', institutionalEmail: '', groupName: '', groupCapacity: '', institutionId: '', institutionalTutorId: '' });
  const [candidateId, setCandidateId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [coverPractice, setCoverPractice] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const base = `/api/courses/${courseId}`;
  const load = useCallback(async () => {
    const [p, r, e, g] = await Promise.all([
      apiRequest(`${base}/practice-offerings`, { token }), apiRequest(`${base}/practice-roster`, { token }),
      apiRequest(`${base}/enrollments`, { token }), apiRequest(`${base}/groups`, { token }),
    ]);
    return { p: unwrapPage(p), r: unwrapPage(r), e: unwrapPage(e), g: unwrapPage(g) };
  }, [base, token]);
  const apply = useCallback(({ p, r, e, g }) => { setPractices(p); setRoster(r); setEnrollments(e); setGroups(g.filter(row => row.active && !row.deleted)); }, []);
  useEffect(() => {
    let active = true;
    setBusy(true);
    load().then(data => { if (active) apply(data); }).catch(e => { if (active) setError(e.message); }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [load, apply]);
  const selected = practices.find(p => String(p.id) === String(practiceId));
  useEffect(() => { onPracticeSelected?.(selected || null); }, [onPracticeSelected, selected]);
  const isAssigned = row => enrollments.some(e => String(e.practiceId) === String(selected?.id) && e.student === row.username);
  const assignedRoster = roster.filter(isAssigned);
  const candidates = roster.filter(row => !isAssigned(row));
  useEffect(() => {
    if (initialPracticeId && practices.some(row => String(row.id) === String(initialPracticeId))) setPracticeId(String(initialPracticeId));
  }, [initialPracticeId, practices]);
  async function run(action, success) {
    setBusy(true); setError(''); setMessage('');
    try { await action(); apply(await load()); setMessage(success); return true; }
    catch (e) { setError(e.message); return false; } finally { setBusy(false); }
  }
  async function assign(student) {
    if (!selected || !await confirm({ title: 'Asignar práctica al estudiante', description: 'La práctica quedará aprobada y habilitada para trabajar, con los tutores del paralelo y del grupo seleccionado.', details: `${[student.names, student.lastNames].filter(Boolean).join(' ') || student.institutionalEmail || 'Estudiante'} · ${selected.name}`, confirmLabel: 'Asignar práctica' })) return;
    const saved = await run(async () => {
      await apiRequest(`/api/practice-offerings/${selected.id}/students`, { token, method: 'POST', body: { studentId: student.id, groupId: groupId ? Number(groupId) : null } });
      if (onAssigned) await onAssigned();
    }, 'Estudiante inscrito. Ya puede trabajar en su práctica.');
    if (saved) { setAddingStudent(false); setCandidateId(''); }
  }
  async function togglePracticeEnrollment(row) {
    const nextOpen = !row.enrollmentOpen;
    if (!await confirm({ title: nextOpen ? 'Abrir inscripciones de la práctica' : 'Cerrar inscripciones de la práctica', description: nextOpen ? 'Los estudiantes que cumplan los requisitos podrán ser asignados a esta práctica.' : 'Se impedirá asignar nuevos estudiantes hasta volver a abrir las inscripciones.', details: `${row.name} · ${course?.name || ''}`, confirmLabel: nextOpen ? 'Abrir inscripciones' : 'Cerrar inscripciones', impact: 'high' })) return;
    await run(() => apiRequest(`/api/practice-offerings/${row.id}/enrollment?open=${nextOpen}`, { token, method: 'PATCH' }), 'Período de inscripciones actualizado.');
  }
  function openQuickCreate(kind) {
    setQuickError('');
    setQuickForm({ username: '', password: '', names: '', lastNames: '', cedula: '', institutionalEmail: '', groupName: '', groupCapacity: '', institutionId: '', institutionalTutorId: '' });
    setQuickCreate(kind);
  }
  async function createQuickEntity(event) {
    event.preventDefault();
    setQuickSaving(true);
    setQuickError('');
    try {
      if (quickCreate === 'student') {
        if (!course?.academicCycleId) throw new Error('No se puede determinar el ciclo académico de este paralelo.');
        const studentId = await apiRequest('/api/admin/accounts', { token, method: 'POST', body: {
          username: quickForm.username.trim(), password: quickForm.password,
          names: quickForm.names.trim(), lastNames: quickForm.lastNames.trim(), cedula: quickForm.cedula.trim(),
          institutionalEmail: quickForm.institutionalEmail.trim() || null,
          role: 'ROLE_ESTUDIANTE', academicCycleId: Number(course.academicCycleId),
        } });
        const membership = await apiRequest(`${base}/students/${studentId}`, { token, method: 'PUT' });
        setRoster(current => [...current.filter(row => String(row.id) !== String(membership.id)), membership]);
        setCandidateId(String(membership.id));
      } else if (quickCreate === 'group') {
        const created = await apiRequest(`${base}/groups`, { token, method: 'POST', body: {
          name: quickForm.groupName.trim(), description: '', capacity: quickForm.groupCapacity ? Number(quickForm.groupCapacity) : null,
          institutionalTutorId: Number(quickForm.institutionalTutorId),
        } });
        setGroups(current => [...current, created]);
        setGroupId(String(created.id));
      }
      setQuickCreate('');
      setQuickError('');
    } catch (requestError) {
      setQuickError(requestError.message || 'No se pudo crear el registro.');
    } finally {
      setQuickSaving(false);
    }
  }
  async function savePracticeCover(remove = false) {
    if (!coverPractice || (!remove && !coverFile)) return;
    if (remove && !await confirm({ title: 'Quitar portada de la práctica', description: 'Las tarjetas de esta práctica volverán a mostrar la imagen predeterminada.', details: coverPractice.name, confirmLabel: 'Quitar portada', tone: 'danger' })) return;
    const body = new FormData(); if (!remove) body.append('image', coverFile);
    const saved = await run(() => apiRequest(`/api/practice-offerings/${coverPractice.id}/cover`, { token, method: remove ? 'DELETE' : 'PUT', ...(remove ? {} : {body}) }), remove ? 'Portada de práctica quitada.' : 'Portada de práctica actualizada.');
    if (saved) { setCoverPractice(null); setCoverFile(null); }
  }
  const candidate = candidates.find(row => String(row.id) === String(candidateId));
  const atCapacity = Boolean(selected && Number(selected.assignedStudents) >= Number(selected.capacity));
  return <>
    <SectionCard title={selected ? 'Estudiantes inscritos' : 'Prácticas del paralelo'} description={selected ? 'Gestiona aquí las personas asignadas a esta práctica.' : undefined} contentTitle={Boolean(selected)} action={selected
      ? <div className="flex flex-wrap gap-2"><PrimaryButton disabled={busy || atCapacity || !selected.enrollmentOpen} onClick={() => { setCandidateId(''); setGroupId(''); setAddingStudent(true); }}>Inscribir estudiante</PrimaryButton><SecondaryButton onClick={() => { if (initialPracticeId) setHashRoute('practices'); else setPracticeId(''); setError(''); setMessage(''); }}>Volver a prácticas</SecondaryButton></div>
      : null}>
      {selected && <p className="mb-3 text-sm text-body">{assignedRoster.length} de {selected.capacity} inscritos{!selected.enrollmentOpen ? ' · inscripciones cerradas' : ''}</p>}
      {error && <Alert tone="error">{error}</Alert>}{message && <Alert tone="success">{message}</Alert>}
      {selected ? <DataTable loading={busy} rows={assignedRoster} emptyText={roster.length ? 'Todavía no hay estudiantes inscritos en esta práctica.' : 'No hay estudiantes pertenecientes al paralelo. Añádelos desde Estructura académica.'} columns={[
        { key: 'studentIdentity', header: 'Estudiante', render: row => <PersonCell person={row} fallback="Estudiante" /> },
        { key: 'actions', header: 'Acciones', render: row => {
          const enrollment = enrollments.find(item => String(item.practiceId) === String(selected.id) && item.student === row.username);
          return <ActionMenu label={`Opciones de ${[row.names, row.lastNames].filter(Boolean).join(' ') || 'estudiante'}`} actions={[
            { key: 'open-practice', label: 'Abrir práctica', disabled: !enrollment, disabledReason: 'No se encontró la inscripción de esta práctica.', onClick: () => enrollment && setHashRoute(workspaceRoute(enrollment.id)) },
          ]} />;
        } },
      ]} detailsTitle="Ficha del estudiante" detailsDescription="Información de contacto, pertenencia académica y práctica asignada." renderDetails={row => <StudentDetails student={{ ...row, practiceName: selected?.name }} />} /> : <DataTable loading={busy} rows={practices} emptyText="Todavía no hay prácticas en este paralelo." onRowClick={row => { setPracticeId(String(row.id)); setError(''); setMessage(''); }} columns={[
        { key: 'name', header: 'Práctica' },
        { key: 'assignedStudents', header: 'Inscritos', render: row => `${row.assignedStudents}/${row.capacity}` },
        { key: 'state', header: 'Inscripciones', render: row => row.enrollmentOpen ? 'Abiertas' : 'Cerradas' },
        { key: 'actions', header: 'Acciones', render: row => <ActionMenu actions={[
          { key: 'open', label: 'Abrir práctica', section: 'consult', onClick: () => { setPracticeId(String(row.id)); setError(''); setMessage(''); } },
          { key: 'students', label: 'Asignar estudiantes', onClick: () => { setPracticeId(String(row.id)); setError(''); setMessage(''); } },
          { key: 'enrollment', label: row.enrollmentOpen ? 'Cerrar inscripciones de la práctica' : 'Abrir inscripciones de la práctica', onClick: () => togglePracticeEnrollment(row) },
          { key: 'cover', label: 'Cambiar portada de la práctica', onClick: () => { setCoverPractice(row); setCoverFile(null); setError(''); } },
        ]} label={`Opciones de ${row.name}`} /> },
      ]} />}
    </SectionCard>
    <Modal open={Boolean(addingStudent && selected)} onClose={() => { if (!busy) { setAddingStudent(false); setError(''); } }} title="Inscribir estudiante" description={selected?.name || ''} maxWidth="max-w-xl">
      {error && <Alert tone="error">{error}</Alert>}
      <form className="space-y-4" onSubmit={event => { event.preventDefault(); if (candidate) assign(candidate); }}>
        <Field label="Estudiante"><div className="flex items-center gap-2"><div className="min-w-0 flex-1"><EntitySelect rows={candidates} value={candidateId} onChange={value => setCandidateId(value)} placeholder="Seleccionar estudiante" getOptionLabel={row => { const name = [row.names, row.lastNames].filter(Boolean).join(' '); return name && row.institutionalEmail ? `${name} · ${row.institutionalEmail}` : name || row.institutionalEmail || 'Estudiante'; }} emptyText="Todos los estudiantes del paralelo ya están inscritos." /></div>{isAdmin && <IconButton className="shrink-0" label="Ir a usuarios y registrar estudiante" icon={Plus} onClick={() => setHashRoute('accounts?role=ROLE_ESTUDIANTE&action=create')} />}</div></Field>
        <Field label="Grupo para el estudiante"><div className="flex items-center gap-2"><div className="min-w-0 flex-1"><SearchableSelect options={groups.map(group => ({ value: group.id, label: group.name }))} value={groupId} disabled={busy} onChange={setGroupId} placeholder="Usar tutor institucional del paralelo" searchPlaceholder="Buscar grupo" /></div>{canCreateGroups && <IconButton className="shrink-0" label="Crear grupo" icon={Plus} disabled={busy} onClick={() => openQuickCreate('group')} />}</div></Field>
        <PrimaryButton type="submit" disabled={busy || !candidateId || !selected?.enrollmentOpen || atCapacity}>Inscribir estudiante</PrimaryButton>
      </form>
    </Modal>
    <Modal open={quickCreate === 'student'} onClose={() => !quickSaving && setQuickCreate('')} title="Crear estudiante" description={`Se añadirá a ${course?.name || 'este paralelo'} y quedará seleccionado para la inscripción.`} maxWidth="max-w-2xl">
      {quickError && <Alert tone="error" className="mb-4">{quickError}</Alert>}
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={createQuickEntity}>
        <Field label="Usuario"><Input required minLength={4} maxLength={50} value={quickForm.username} onChange={event => setQuickForm(current => ({ ...current, username: event.target.value }))} /></Field>
        <Field label="Contraseña inicial"><PasswordInput required minLength={8} maxLength={72} value={quickForm.password} onChange={event => setQuickForm(current => ({ ...current, password: event.target.value }))} /></Field>
        <Field label="Nombres"><Input required maxLength={80} value={quickForm.names} onChange={event => setQuickForm(current => ({ ...current, names: event.target.value }))} /></Field>
        <Field label="Apellidos"><Input required maxLength={80} value={quickForm.lastNames} onChange={event => setQuickForm(current => ({ ...current, lastNames: event.target.value }))} /></Field>
        <Field label="Cédula"><Input required inputMode="numeric" pattern="[0-9]{10}" maxLength={10} value={quickForm.cedula} onChange={event => setQuickForm(current => ({ ...current, cedula: event.target.value }))} /></Field>
        <Field label="Correo institucional"><Input type="email" maxLength={120} value={quickForm.institutionalEmail} onChange={event => setQuickForm(current => ({ ...current, institutionalEmail: event.target.value }))} /></Field>
        <div className="sm:col-span-2"><PrimaryButton type="submit" loading={quickSaving}>Crear y añadir al paralelo</PrimaryButton></div>
      </form>
    </Modal>
    <Modal open={quickCreate === 'group'} onClose={() => !quickSaving && setQuickCreate('')} title="Crear grupo" description={`Se añadirá a ${course?.name || 'este paralelo'} y quedará seleccionado para la inscripción.`} maxWidth="max-w-xl">
      {quickError && <Alert tone="error" className="mb-4">{quickError}</Alert>}
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={createQuickEntity}>
        <Field label="Nombre del grupo"><Input required maxLength={80} value={quickForm.groupName} onChange={event => setQuickForm(current => ({ ...current, groupName: event.target.value }))} placeholder="Ej.: Grupo A" /></Field>
        <Field label="Cupos"><Input type="number" min="1" max="500" value={quickForm.groupCapacity} onChange={event => setQuickForm(current => ({ ...current, groupCapacity: event.target.value }))} /></Field>
        <Field label="Institución de acogida" className="sm:col-span-2"><EntitySelect path="/api/institutions?page=0&size=200" required value={quickForm.institutionId} onChange={value => setQuickForm(current => ({ ...current, institutionId: value, institutionalTutorId: '' }))} placeholder="Seleccionar institución" rowFilter={row => row.active !== false && row.acceptsInterns && ['ESCUELA', 'COLEGIO'].includes(row.type)} emptyText="No hay instituciones activas que reciban practicantes." /></Field>
        <Field label="Tutor institucional" className="sm:col-span-2"><EntitySelect path="/api/account/search?role=ROLE_TUTOR_INSTITUCIONAL&size=200" required value={quickForm.institutionalTutorId} onChange={value => setQuickForm(current => ({ ...current, institutionalTutorId: value }))} placeholder={quickForm.institutionId ? 'Seleccionar tutor institucional' : 'Selecciona primero una institución'} disabled={!quickForm.institutionId} rowFilter={row => String(row.institutionId) === String(quickForm.institutionId) && row.enabled !== false && row.locked !== true && row.deleted !== true} getOptionLabel={row => [row.names, row.lastNames].filter(Boolean).join(' ') || row.institutionalEmail || 'Tutor institucional'} emptyText="No hay tutores institucionales habilitados en esta institución." /></Field>
        <p className="sm:col-span-2 text-sm text-muted">La institución y el tutor quedarán asociados al grupo desde su creación.</p>
        <div className="sm:col-span-2"><PrimaryButton type="submit" loading={quickSaving}>Crear y seleccionar grupo</PrimaryButton></div>
      </form>
    </Modal>
    <Modal open={Boolean(coverPractice)} onClose={() => { if (!busy) { setCoverPractice(null); setCoverFile(null); } }} title="Portada de la práctica" description={`${coverPractice?.name || ''}. Esta imagen es independiente de la portada del paralelo.`} maxWidth="max-w-xl">
      {error && <Alert tone="error">{error}</Alert>}
      {coverPractice && <EntityImagePicker label="Imagen de la práctica" file={coverFile} onChange={setCoverFile} currentPath={coverPractice.coverImageUrl} helpText="JPG o PNG, máximo 4 MB. Se mostrará en las tarjetas de esta práctica." />}
      <div className="mt-4 flex flex-wrap gap-2"><PrimaryButton disabled={!coverFile || busy} loading={busy} onClick={() => savePracticeCover()}>Guardar portada</PrimaryButton>{coverPractice?.coverImageUrl && <SecondaryButton disabled={busy} onClick={() => savePracticeCover(true)}>Quitar portada</SecondaryButton>}</div>
    </Modal>
  </>;
}
