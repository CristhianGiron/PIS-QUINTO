/*
 * @institucion   Universidad Nacional de Loja
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @file          AcademicParallelManager.jsx
 * @nota          Gestiona paralelos e integrantes desde la estructura académica.
 */

import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../../api/client';
import { useAuth } from '../../auth/context/AuthContext';
import { ActionMenu } from '../../../components/ui/ActionMenu';
import { Alert } from '../../../components/ui/Alert';
import { DataTable } from '../../../components/ui/DataTable';
import { Field, Input, Textarea } from '../../../components/ui/FormControls';
import { Modal } from '../../../components/ui/Modal';
import { PrimaryButton, SecondaryButton } from '../../../components/ui/ActionBar';
import { SectionCard } from '../../../components/ui/SectionCard';
import { CourseRoster } from '../../courses/components/CourseRoster';

export function AcademicParallelManager({ academicCycleId, cycleName, onOpenSubjects }) {
  const { token } = useAuth();
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState(null);
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [form, setForm] = useState(emptyForm);

  const load = useCallback(async () => {
    const payload = await apiRequest('/api/courses', { token });
    const courses = Array.isArray(payload) ? payload : [];
    return courses.filter(row => String(row.academicCycleId) === String(academicCycleId));
  }, [academicCycleId, token]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    load().then(data => { if (active) setRows(data); }).catch(requestError => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [load]);

  async function create(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      await apiRequest('/api/courses', {
        token,
        method: 'POST',
        body: {
          name: form.name.trim(),
          description: form.description.trim(),
          capacity: Number(form.capacity),
          startDate: form.startDate || null,
          endDate: form.endDate || null,
          academicCycleId: Number(academicCycleId),
        },
      });
      setRows(await load());
      setCreating(false);
      setForm(emptyForm());
      setMessage('Paralelo creado dentro del ciclo seleccionado.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return <div className="space-y-4">
    {error && <Alert tone="error">{error}</Alert>}
    {message && <Alert tone="success">{message}</Alert>}
    {selected ? <>
      <SectionCard title={selected.name} action={<SecondaryButton onClick={() => setSelected(null)}>Volver a paralelos</SecondaryButton>}>
        <CourseRoster key={selected.id} courseId={selected.id} courseName={selected.name} />
      </SectionCard>
    </> : <SectionCard title={`Paralelos · ${cycleName}`} action={<PrimaryButton disabled={loading} onClick={() => { setForm(emptyForm()); setError(''); setCreating(true); }}>Crear paralelo</PrimaryButton>}>
      <DataTable loading={loading} rows={rows} emptyText="Todavía no hay paralelos en este ciclo. Puedes crear el primero aquí." columns={[
        { key: 'name', header: 'Paralelo' },
        { key: 'capacity', header: 'Cupos', render: row => row.capacity || '—' },
        { key: 'career', header: 'Carrera', render: row => row.career || '—' },
        { key: 'actions', header: 'Acciones', render: row => <ActionMenu label={`Opciones de ${row.name}`} actions={[
          { key: 'students', label: 'Estudiantes del paralelo', onClick: () => { setSelected(row); setError(''); setMessage(''); } },
          ...(onOpenSubjects ? [{ key: 'subjects', label: 'Asignaturas del paralelo', onClick: () => onOpenSubjects(row) }] : []),
        ]} /> },
      ]} />
    </SectionCard>}

    <Modal open={creating} onClose={() => { if (!loading) { setCreating(false); setError(''); } }} title="Crear paralelo" description={`Se agregará a ${cycleName}.`} maxWidth="max-w-2xl">
      {error && <Alert tone="error">{error}</Alert>}
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={create}>
        <Field label="Nombre"><Input required maxLength={120} value={form.name} onChange={event => setForm(current => ({ ...current, name: event.target.value }))} /></Field>
        <Field label="Cupos"><Input required type="number" min="1" value={form.capacity} onChange={event => setForm(current => ({ ...current, capacity: event.target.value }))} /></Field>
        <Field label="Inicio"><Input type="datetime-local" value={form.startDate} onChange={event => setForm(current => ({ ...current, startDate: event.target.value }))} /></Field>
        <Field label="Fin"><Input type="datetime-local" min={form.startDate || undefined} value={form.endDate} onChange={event => setForm(current => ({ ...current, endDate: event.target.value }))} /></Field>
        <Field className="sm:col-span-2" label="Descripción"><Textarea required maxLength={1200} value={form.description} onChange={event => setForm(current => ({ ...current, description: event.target.value }))} /></Field>
        <div className="sm:col-span-2"><PrimaryButton type="submit" loading={loading}>Guardar paralelo</PrimaryButton></div>
      </form>
    </Modal>
  </div>;
}

function emptyForm() {
  return { name: '', description: '', capacity: '', startDate: '', endDate: '' };
}
