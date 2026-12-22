import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronUp } from 'lucide-react';
import { apiRequest, unwrapPage } from '../../../api/client';
import { useAuth } from '../../auth/context/AuthContext';
import { Alert } from '../../../components/ui/Alert';
import { DataTable } from '../../../components/ui/DataTable';
import { Field, Input } from '../../../components/ui/FormControls';
import { Modal } from '../../../components/ui/Modal';
import { PrimaryButton, SecondaryButton } from '../../../components/ui/ActionBar';
import { SectionCard } from '../../../components/ui/SectionCard';
import { SearchableSelect } from '../../../components/ui/SearchableSelect';
import { setHashRoute } from '../../../utils/routes';
import { useConfirm } from '../../../components/ui/ConfirmDialog';

const emptyPeriod = () => ({ code: '', name: '', startDate: '', endDate: '' });

export function AdminAcademicPeriods() {
  const { token } = useAuth();
  const confirm = useConfirm();
  const [universities, setUniversities] = useState([]);
  const [institutionId, setInstitutionId] = useState('');
  const [periods, setPeriods] = useState([]);
  const [periodForm, setPeriodForm] = useState(emptyPeriod);
  const [showHistory, setShowHistory] = useState(false);
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const current = periods.find(period => period.active);
  const history = useMemo(() => periods.filter(period => !period.active), [periods]);

  const loadPeriods = useCallback(async (id = institutionId) => {
    if (!id) { setPeriods([]); return; }
    const payload = await apiRequest(`/api/academic-periods/institution/${id}`, { token });
    setPeriods(Array.isArray(payload) ? payload : []);
  }, [institutionId, token]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest('/api/institutions?page=0&size=200', { token })
      .then(payload => {
        if (!active) return;
        const rows = unwrapPage(payload).filter(row => row.type === 'UNIVERSIDAD' && row.active !== false);
        setUniversities(rows);
        setInstitutionId(currentId => currentId && rows.some(row => String(row.id) === String(currentId)) ? currentId : String(rows[0]?.id || ''));
      })
      .catch(requestError => { if (active) setError(requestError.message || 'No se pudieron cargar las universidades.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    if (!institutionId) return;
    let active = true;
    setLoading(true);
    setError('');
    loadPeriods(institutionId)
      .catch(requestError => { if (active) setError(requestError.message || 'No se pudieron cargar los periodos lectivos.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [institutionId, loadPeriods]);

  async function createPeriod(event) {
    event.preventDefault();
    const universityName = universities.find(row => String(row.id) === String(institutionId))?.name || 'la universidad seleccionada';
    if (!await confirm({ title: 'Crear periodo lectivo', description: 'Se incorporará a la estructura académica. Si no existe otro periodo vigente, este quedará activo de inmediato.', details: `${periodForm.name.trim()} · ${universityName}`, confirmLabel: 'Crear periodo', impact: 'high' })) return;
    setSaving(true); setError(''); setMessage('');
    try {
      const created = await apiRequest('/api/academic-periods', { token, method: 'POST', body: {
        institutionId: Number(institutionId), code: periodForm.code.trim(), name: periodForm.name.trim(),
        startDate: periodForm.startDate || null, endDate: periodForm.endDate || null,
      } });
      await loadPeriods(institutionId);
      setCreating(false); setPeriodForm(emptyPeriod());
      if (!created.active) setShowHistory(true);
      setMessage(created.active
        ? `Se creó y activó “${created.name}”. Ya puedes continuar con la estructura académica.`
        : `Se creó “${created.name}”. Actívalo cuando corresponda para comenzar a preparar el nuevo periodo.`);
    } catch (requestError) { setError(requestError.message || 'No se pudo crear el periodo lectivo.'); }
    finally { setSaving(false); }
  }

  async function activatePeriod(period) {
    if (!await confirm({ title: 'Activar periodo lectivo', description: 'Este periodo pasará a ser el vigente y cambiará cuál estructura académica se usa para organizar el trabajo nuevo.', details: `${period.name} · ${period.institutionName || ''}`, confirmLabel: 'Activar periodo', impact: 'high' })) return;
    setSaving(true); setError(''); setMessage('');
    try {
      await apiRequest(`/api/academic-periods/${period.id}/activate`, { token, method: 'PATCH' });
      await loadPeriods(institutionId);
      setShowHistory(false);
      setMessage(`“${period.name}” quedó vigente. Los periodos y pertenencias anteriores se conservan en el historial.`);
    } catch (requestError) { setError(requestError.message || 'No se pudo activar el periodo.'); }
    finally { setSaving(false); }
  }

  const dateLabel = period => period.startDate || period.endDate
    ? `${period.startDate || 'Sin fecha de inicio'} – ${period.endDate || 'Sin fecha de fin'}`
    : 'Fechas no registradas';

  return <>
    <SectionCard title="Periodo lectivo vigente" description="Empieza por el periodo actual. Los periodos anteriores quedan guardados en el historial." action={<div className="flex flex-wrap gap-2">
      {universities.length > 1 && <div className="min-w-52"><SearchableSelect aria-label="Universidad" options={universities.map(row => ({ value: row.id, label: row.name || row.code }))} value={institutionId} onChange={value => setInstitutionId(String(value || ''))} placeholder="Seleccionar universidad" searchPlaceholder="Buscar universidad" /></div>}
      <SecondaryButton icon={CalendarDays} disabled={!institutionId || saving} onClick={() => { setPeriodForm(emptyPeriod()); setError(''); setCreating(true); }}>Crear periodo</SecondaryButton>
      <SecondaryButton onClick={() => setHashRoute(institutionId ? `universities?institutionId=${institutionId}` : 'universities')}>Abrir estructura académica</SecondaryButton>
    </div>}>
      {error && !creating && <Alert tone="error" className="mb-4">{error}</Alert>}
      {message && <Alert tone="success" className="mb-4">{message}</Alert>}
      {loading ? <p role="status" className="text-sm text-muted">Cargando periodo lectivo…</p> : error ? null : !universities.length
        ? <Alert tone="warning">No hay una universidad activa registrada. Registra o activa la universidad para gestionar sus periodos.</Alert>
        : current ? <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-soft p-4">
          <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><strong className="text-heading">{current.name}</strong><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">Vigente</span></div><p className="mt-1 text-sm text-body">{current.code} · {dateLabel(current)}</p><p className="mt-1 text-xs text-muted">{current.institutionName}</p></div>
        </div> : <Alert tone="warning">Todavía no hay un periodo vigente. Crea el primero para empezar a organizar ciclos, paralelos y matrículas.</Alert>}
      {history.length > 0 && <div className="mt-3">
        <button type="button" aria-expanded={showHistory} onClick={() => setShowHistory(value => !value)} className="inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-link hover:underline">
          {showHistory ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          {showHistory ? 'Ocultar periodos anteriores' : `Mostrar periodos anteriores (${history.length})`}
        </button>
        {showHistory && <DataTable className="mt-2" rows={history} loading={saving} emptyText="No hay periodos anteriores." columns={[
          { key: 'name', header: 'Periodo', render: row => <span><strong>{row.name}</strong><span className="mt-1 block text-xs text-muted">{row.code} · {dateLabel(row)}</span></span> },
          { key: 'institutionName', header: 'Universidad' },
          { key: 'actions', header: 'Acciones', render: row => <SecondaryButton disabled={saving} onClick={() => activatePeriod(row)}>Activar</SecondaryButton> },
        ]} />}
      </div>}
    </SectionCard>

    <Modal open={creating} onClose={() => { if (!saving) { setCreating(false); setError(''); } }} title="Crear periodo lectivo" description={`Se registrará para ${universities.find(row => String(row.id) === String(institutionId))?.name || 'la universidad seleccionada'}.`} maxWidth="max-w-2xl">
      {error && <Alert tone="error" className="mb-4">{error}</Alert>}
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={createPeriod}>
        <Field label="Código"><Input required maxLength={40} placeholder="2027-I" value={periodForm.code} onChange={event => setPeriodForm(currentForm => ({ ...currentForm, code: event.target.value }))} /></Field>
        <Field label="Nombre"><Input required maxLength={120} placeholder="Septiembre 2027 – marzo 2028" value={periodForm.name} onChange={event => setPeriodForm(currentForm => ({ ...currentForm, name: event.target.value }))} /></Field>
        <Field label="Fecha de inicio"><Input type="date" value={periodForm.startDate} onChange={event => setPeriodForm(currentForm => ({ ...currentForm, startDate: event.target.value }))} /></Field>
        <Field label="Fecha de fin"><Input type="date" min={periodForm.startDate || undefined} value={periodForm.endDate} onChange={event => setPeriodForm(currentForm => ({ ...currentForm, endDate: event.target.value }))} /></Field>
        <div className="sm:col-span-2"><PrimaryButton type="submit" loading={saving}>Crear periodo</PrimaryButton></div>
      </form>
    </Modal>
  </>;
}
