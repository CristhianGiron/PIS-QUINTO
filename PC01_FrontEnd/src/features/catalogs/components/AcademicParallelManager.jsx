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

export function AcademicParallelManager({ academicCycleId, cycleName, careerId, institutionId, onOpenSubjects }) {
  const { token, roles } = useAuth();
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState(null);
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [periods, setPeriods] = useState([]);
  const [periodForm, setPeriodForm] = useState(emptyPeriodForm);
  const [periodDialog, setPeriodDialog] = useState(false);
  const [periodBusy, setPeriodBusy] = useState(false);
  const isAdmin = roles?.includes('ROLE_ADMIN');

  const loadPeriods = useCallback(async () => {
    const payload = await apiRequest(`/api/academic-periods/career/${encodeURIComponent(careerId)}`, { token });
    setPeriods(Array.isArray(payload) ? payload : []);
  }, [careerId, token]);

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

  useEffect(() => { loadPeriods().catch(requestError => setError(requestError.message)); }, [loadPeriods]);

  async function savePeriod(event) {
    event.preventDefault(); setPeriodBusy(true); setError('');
    try {
      const createdPeriod = await apiRequest('/api/academic-periods', { token, method: 'POST', body: {
        institutionId: Number(institutionId), code: periodForm.code.trim(), name: periodForm.name.trim(),
        startDate: periodForm.startDate || null, endDate: periodForm.endDate || null,
      } });
      await loadPeriods(); setPeriodDialog(false); setPeriodForm(emptyPeriodForm());
      setMessage(createdPeriod.active ? 'Periodo creado y activado. Ya puedes crear paralelos y gestionar las matrículas de este periodo.' : 'Periodo lectivo creado. Actívalo para habilitar la creación de paralelos y las matrículas.');
    } catch (requestError) { setError(requestError.message); }
    finally { setPeriodBusy(false); }
  }

  async function activatePeriod(id) {
    setPeriodBusy(true); setError(''); setMessage('');
    try {
      await apiRequest(`/api/academic-periods/${id}/activate`, { token, method: 'PATCH' });
      await Promise.all([loadPeriods(), load()]);
      setMessage('Periodo activado. Las pertenencias anteriores se conservaron como historial inactivo.');
    } catch (requestError) { setError(requestError.message); }
    finally { setPeriodBusy(false); }
  }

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
    <SectionCard title="Periodo lectivo" action={isAdmin && <SecondaryButton disabled={periodBusy} onClick={() => { setPeriodForm(emptyPeriodForm()); setPeriodDialog(true); }}>Crear periodo</SecondaryButton>}>
      {periods.length === 0
        ? <Alert tone="warning">No hay periodos lectivos registrados para esta universidad. {isAdmin ? 'Crea el periodo correcto y actívalo antes de crear paralelos.' : 'Solicita a administración que registre y active el periodo vigente.'}</Alert>
        : <div className="space-y-2">{periods.map(period => <div key={period.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
          <div><strong>{period.name}</strong><span className="ml-2 text-sm text-slate-500">{period.code}{period.startDate || period.endDate ? ` · ${period.startDate || '—'} a ${period.endDate || '—'}` : ''}</span>{period.active && <span className="ml-2 rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800">Vigente</span>}</div>
          {isAdmin && !period.active && <SecondaryButton disabled={periodBusy} onClick={() => activatePeriod(period.id)}>Activar</SecondaryButton>}
        </div>)}</div>}
    </SectionCard>
    {selected ? <>
      <SectionCard title={selected.name} action={<SecondaryButton onClick={() => setSelected(null)}>Volver a paralelos</SecondaryButton>}>
        <CourseRoster key={selected.id} courseId={selected.id} courseName={selected.name} readOnly={!selected.academicPeriodId || !periods.some(period => period.active && String(period.id) === String(selected.academicPeriodId))} />
      </SectionCard>
    </> : <SectionCard title={`Paralelos · ${cycleName}`} action={<PrimaryButton disabled={loading} onClick={() => { setForm(emptyForm()); setError(''); setCreating(true); }}>Crear paralelo</PrimaryButton>}>
      <DataTable loading={loading} rows={rows} emptyText="Todavía no hay paralelos en este ciclo. Puedes crear el primero aquí." columns={[
        { key: 'name', header: 'Paralelo' },
        { key: 'capacity', header: 'Cupos', render: row => row.capacity || '—' },
        { key: 'academicPeriod', header: 'Periodo lectivo', render: row => row.academicPeriod || 'Histórico anterior a periodos' },
        { key: 'actions', header: 'Acciones', render: row => <ActionMenu label={`Opciones de ${row.name}`} actions={[
          { key: 'students', label: 'Estudiantes del paralelo', onClick: () => { setSelected(row); setError(''); setMessage(''); } },
          ...(onOpenSubjects ? [{ key: 'subjects', label: 'Asignaturas del paralelo', onClick: () => onOpenSubjects(row) }] : []),
        ]} /> },
      ]} onRowClick={row => { setSelected(row); setError(''); setMessage(''); }} />
    </SectionCard>}

    <Modal open={creating} onClose={() => { if (!loading) { setCreating(false); setError(''); } }} title="Crear paralelo" description={`Se agregará a ${cycleName}.`} maxWidth="max-w-2xl">
      {error && <Alert tone="error">{error}</Alert>}
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={create}>
        <Field label="Nombre"><Input required maxLength={120} value={form.name} onChange={event => setForm(current => ({ ...current, name: event.target.value }))} /></Field>
        <Field label="Cupos"><Input required type="number" min="1" value={form.capacity} onChange={event => setForm(current => ({ ...current, capacity: event.target.value }))} /></Field>
        <Field className="sm:col-span-2" label="Descripción"><Textarea required maxLength={1200} value={form.description} onChange={event => setForm(current => ({ ...current, description: event.target.value }))} /></Field>
        <div className="sm:col-span-2"><PrimaryButton type="submit" loading={loading}>Guardar paralelo</PrimaryButton></div>
      </form>
    </Modal>

    <Modal open={periodDialog} onClose={() => { if (!periodBusy) { setPeriodDialog(false); setError(''); } }} title="Crear periodo lectivo" description="El periodo agrupa los ciclos y paralelos de este año o semestre. No cambia el ciclo curricular (1.º–8.º)." maxWidth="max-w-2xl">
      {error && <Alert tone="error">{error}</Alert>}
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={savePeriod}>
        <Field label="Código"><Input required maxLength={40} placeholder="2026-I" value={periodForm.code} onChange={event => setPeriodForm(current => ({ ...current, code: event.target.value }))} /></Field>
        <Field label="Nombre"><Input required maxLength={120} placeholder="Periodo académico 2026-I" value={periodForm.name} onChange={event => setPeriodForm(current => ({ ...current, name: event.target.value }))} /></Field>
        <Field label="Fecha de inicio"><Input type="date" value={periodForm.startDate} onChange={event => setPeriodForm(current => ({ ...current, startDate: event.target.value }))} /></Field>
        <Field label="Fecha de fin"><Input type="date" min={periodForm.startDate || undefined} value={periodForm.endDate} onChange={event => setPeriodForm(current => ({ ...current, endDate: event.target.value }))} /></Field>
        <div className="sm:col-span-2"><PrimaryButton type="submit" loading={periodBusy}>Guardar periodo</PrimaryButton></div>
      </form>
    </Modal>
  </div>;
}

function emptyForm() {
  return { name: '', description: '', capacity: '' };
}

function emptyPeriodForm() { return { code: '', name: '', startDate: '', endDate: '' }; }
