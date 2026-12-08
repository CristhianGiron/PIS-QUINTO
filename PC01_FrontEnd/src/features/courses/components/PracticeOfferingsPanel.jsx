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
import { useAuth } from '../../auth/context/AuthContext';
import { apiRequest, unwrapPage } from '../../../api/client';
import { SectionCard } from '../../../components/ui/SectionCard';
import { Field, Input, Select } from '../../../components/ui/FormControls';
import { PrimaryButton, SecondaryButton } from '../../../components/ui/ActionBar';
import { Alert } from '../../../components/ui/Alert';
import { DataTable } from '../../../components/ui/DataTable';
import { ActionMenu } from '../../../components/ui/ActionMenu';
import { Modal } from '../../../components/ui/Modal';
import { useConfirm } from '../../../components/ui/ConfirmDialog';

export function PracticeOfferingsPanel({ courseId, canCreate, onAssigned }) {
  const { token } = useAuth();
  const confirm = useConfirm();
  const [practices, setPractices] = useState([]);
  const [roster, setRoster] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [groups, setGroups] = useState([]);
  const [practiceId, setPracticeId] = useState('');
  const [creating, setCreating] = useState(false);
  const [student, setStudent] = useState(null);
  const [groupId, setGroupId] = useState('');
  const [form, setForm] = useState({ name: '', capacity: '', startDate: '', endDate: '' });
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
  async function run(action, success) {
    setBusy(true); setError(''); setMessage('');
    try { await action(); apply(await load()); setMessage(success); return true; }
    catch (e) { setError(e.message); return false; } finally { setBusy(false); }
  }
  async function create(e) {
    e.preventDefault();
    const saved = await run(async () => {
      await apiRequest(`${base}/practice-offerings`, { token, method: 'POST', body: { name: form.name, capacity: Number(form.capacity), startDate: form.startDate || null, endDate: form.endDate || null } });
      setForm({ name: '', capacity: '', startDate: '', endDate: '' });
    }, 'Práctica creada. Ya puedes asignar estudiantes.');
    if (saved) setCreating(false);
  }
  async function assign(student) {
    if (!selected || !await confirm({ title: 'Asignar práctica al estudiante', description: 'La práctica quedará aprobada y habilitada para trabajar, con los tutores del paralelo y del grupo seleccionado.', details: `${student.username} · ${selected.name}`, confirmLabel: 'Asignar práctica' })) return;
    const saved = await run(async () => {
      await apiRequest(`/api/practice-offerings/${selected.id}/students`, { token, method: 'POST', body: { studentId: student.id, groupId: groupId ? Number(groupId) : null } });
      if (onAssigned) await onAssigned();
    }, 'Estudiante inscrito. Ya puede trabajar en su práctica.');
    if (saved) setStudent(null);
  }
  const isAssigned = row => enrollments.some(e => String(e.practiceId) === String(selected?.id) && e.student === row.username);
  return <>
    <SectionCard title={selected ? `Estudiantes de ${selected.name}` : 'Prácticas del paralelo'} contentTitle={Boolean(selected)} action={selected
      ? <SecondaryButton onClick={() => { setPracticeId(''); setError(''); setMessage(''); }}>Volver a prácticas</SecondaryButton>
      : canCreate && <PrimaryButton disabled={busy} onClick={() => { setError(''); setCreating(true); }}>Crear práctica</PrimaryButton>}>
      {error && <Alert tone="error">{error}</Alert>}{message && <Alert tone="success">{message}</Alert>}
      {selected ? <DataTable loading={busy} rows={roster} emptyText="Asigna primero estudiantes al paralelo desde el apartado Estudiantes." columns={[
        { key: 'username', header: 'Usuario' },
        { key: 'name', header: 'Estudiante', render: row => [row.names, row.lastNames].filter(Boolean).join(' ') || row.username },
        { key: 'state', header: 'Inscripción', render: row => isAssigned(row) ? 'Inscrito' : 'Sin inscribir' },
        { key: 'actions', header: 'Acciones', render: row => <SecondaryButton disabled={busy || isAssigned(row) || !selected.enrollmentOpen} aria-label={`${isAssigned(row) ? 'Inscrito' : 'Inscribir'} ${row.username}`} onClick={() => { setGroupId(''); setError(''); setStudent(row); }}>{isAssigned(row) ? 'Ya inscrito' : 'Inscribir'}</SecondaryButton> },
      ]} /> : <DataTable loading={busy} rows={practices} emptyText="Todavía no hay prácticas en este paralelo." columns={[
        { key: 'name', header: 'Práctica' },
        { key: 'assignedStudents', header: 'Inscritos', render: row => `${row.assignedStudents}/${row.capacity}` },
        { key: 'state', header: 'Inscripciones', render: row => row.enrollmentOpen ? 'Abiertas' : 'Cerradas' },
        { key: 'actions', header: 'Acciones', render: row => <ActionMenu actions={[
          { key: 'students', label: 'Asignar estudiantes', onClick: () => { setPracticeId(String(row.id)); setError(''); setMessage(''); } },
          { key: 'enrollment', label: row.enrollmentOpen ? 'Cerrar inscripciones de la práctica' : 'Abrir inscripciones de la práctica', onClick: () => run(() => apiRequest(`/api/practice-offerings/${row.id}/enrollment?open=${!row.enrollmentOpen}`, { token, method: 'PATCH' }), 'Período de inscripciones actualizado.') },
        ]} label={`Opciones de ${row.name}`} /> },
      ]} />}
    </SectionCard>
    <Modal open={creating && canCreate} onClose={() => { if (!busy) { setCreating(false); setError(''); } }} title="Crear práctica" maxWidth="max-w-2xl">
      {error && <Alert tone="error">{error}</Alert>}
      <form onSubmit={create} className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre de la práctica"><Input required maxLength={160} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Cupos de la práctica"><Input required type="number" min="1" value={form.capacity} onChange={e => setForm({ ...form, capacity: e.target.value })} /></Field>
        <Field label="Inicio de la práctica"><Input type="datetime-local" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} /></Field>
        <Field label="Fin de la práctica"><Input type="datetime-local" min={form.startDate || undefined} value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} /></Field>
        <PrimaryButton type="submit" disabled={busy}>Guardar práctica</PrimaryButton>
      </form>
    </Modal>
    <Modal open={Boolean(student && selected)} onClose={() => { if (!busy) { setStudent(null); setError(''); } }} title="Asignar práctica" description={student ? `${student.username} · ${selected?.name}` : ''} maxWidth="max-w-xl">
      {error && <Alert tone="error">{error}</Alert>}
      <form className="space-y-4" onSubmit={event => { event.preventDefault(); assign(student); }}>
        <Field label="Grupo para el estudiante"><Select value={groupId} disabled={busy} onChange={e => setGroupId(e.target.value)}><option value="">Usar tutor institucional del paralelo</option>{groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</Select></Field>
        <PrimaryButton type="submit" disabled={busy || !selected?.enrollmentOpen}>Asignar práctica</PrimaryButton>
      </form>
    </Modal>
  </>;
}
