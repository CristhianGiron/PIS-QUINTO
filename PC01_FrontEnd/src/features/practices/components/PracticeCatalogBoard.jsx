import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, Plus, Pencil } from 'lucide-react';
import { apiRequest, toQuery, unwrapPage } from '../../../api/client';
import { fetchAllPages } from '../../../utils/pagination';
import { useAuth } from '../../auth/context/AuthContext';
import { EntitySelect } from '../../../components/ui/EntitySelect';
import { SearchableSelect } from '../../../components/ui/SearchableSelect';
import { WorkflowCard } from '../../../components/ui/WorkflowCard';
import { IconButton } from '../../../components/ui/IconButton';
import { PageHeader } from '../../../components/ui/PageHeader';
import { ListToolbar } from '../../../components/ui/ListToolbar';
import { Input, PasswordInput, Textarea, Field } from '../../../components/ui/FormControls';
import { PrimaryButton, SecondaryButton } from '../../../components/ui/ActionBar';
import { Modal } from '../../../components/ui/Modal';
import { Alert } from '../../../components/ui/Alert';
import { SectionCard } from '../../../components/ui/SectionCard';
import { EntityImagePicker } from '../../../components/ui/EntityImage';
import { ActionMenu } from '../../../components/ui/ActionMenu';
import { setHashRoute } from '../../../utils/routes';
import { useConfirm } from '../../../components/ui/ConfirmDialog';

const DEFAULT_PRACTICE_COLOR = '#355C7D';

export function PracticeCatalogBoard({ openCreateOnLoad = false, roleMode = '' }) {
  const { token, roles, profile } = useAuth();
  const confirm = useConfirm();
  const admin = roles.includes('ROLE_ADMIN');
  const director = roles.includes('ROLE_DIRECTOR_PRACTICAS') && (!roleMode || roleMode === 'director');
  const tutor = roles.includes('ROLE_TUTOR_PRACTICAS') && (roleMode === 'tutor' || (!roles.includes('ROLE_DIRECTOR_PRACTICAS') && !admin));
  const canCreate = admin || director;
  const [items, setItems] = useState([]);
  const [courses, setCourses] = useState([]);
  const [cycles, setCycles] = useState([]);
  const [tutors, setTutors] = useState([]);
  const [loadingTutors, setLoadingTutors] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [quickCreate, setQuickCreate] = useState('');
  const [quickSaving, setQuickSaving] = useState(false);
  const [quickError, setQuickError] = useState('');
  const [quickForm, setQuickForm] = useState({ name: '', description: '', level: '', capacity: '', username: '', password: '', names: '', lastNames: '', cedula: '', institutionalEmail: '' });
  const [editingPractice, setEditingPractice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [coverFile, setCoverFile] = useState(null);
  const [editCoverFile, setEditCoverFile] = useState(null);
  const [removeEditCover, setRemoveEditCover] = useState(false);
  const [form, setForm] = useState({ careerId: profile?.careerId || '', cycleId: '', courseId: '', practiceTutorId: '', name: '', capacity: '', startDate: '', endDate: '', color: DEFAULT_PRACTICE_COLOR });
  const [editForm, setEditForm] = useState({ name: '', capacity: '', startDate: '', endDate: '', color: DEFAULT_PRACTICE_COLOR });

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const path = admin ? '/api/courses' : `/api/courses/search${toQuery({ active: true, practiceTutor: tutor ? profile?.username : undefined, size: 200 })}`;
      const [coursePayload, cyclePayload] = await Promise.all([
        fetchAllPages(apiRequest, path, { token }),
        fetchAllPages(apiRequest, '/api/academic-cycles?page=0&size=200', { token }),
      ]);
      const courses = unwrapPage(coursePayload);
      setCycles(unwrapPage(cyclePayload));
      setCourses(courses);
      const lists = await Promise.all(courses.map(async course => {
        try {
          const offerings = unwrapPage(await apiRequest(`/api/courses/${course.id}/practice-offerings`, { token }));
          return offerings.map(offering => ({ ...offering, course }));
        } catch { return []; }
      }));
      setItems(lists.flat());
    } catch (e) { setError(e.message || 'No se pudieron cargar las prácticas.'); setItems([]); }
    finally { setLoading(false); }
  }, [admin, profile?.username, token, tutor]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (openCreateOnLoad && canCreate) setCreating(true); }, [openCreateOnLoad, canCreate]);
  useEffect(() => { if (profile?.careerId && !admin) setForm(current => ({ ...current, careerId: profile.careerId })); }, [admin, profile?.careerId]);
  useEffect(() => {
    if (!creating || tutors.length) return;
    let active = true;
    setLoadingTutors(true);
    fetchAllPages(apiRequest, '/api/account/search?role=ROLE_TUTOR_PRACTICAS&size=200', { token })
      .then(payload => { if (active) setTutors(unwrapPage(payload)); })
      .catch(e => { if (active) setFormError(e.message || 'No se pudo cargar la lista de tutores.'); })
      .finally(() => { if (active) setLoadingTutors(false); });
    return () => { active = false; };
  }, [creating, token, tutors.length]);
  const selectedCourse = courses.find(course => String(course.id) === String(form.courseId));
  const selectedCycle = cycles.find(cycle => String(cycle.id) === String(form.cycleId));
  const conflictingTutorCourse = formError
    ? courses.find(course => String(course.id) !== String(form.courseId)
      && course.active !== false
      && formError.includes(`«${course.name}»`))
    : null;
  useEffect(() => {
    if (!selectedCourse?.practiceTutor || !tutors.length) return;
    const tutor = tutors.find(row => row.username === selectedCourse.practiceTutor);
    if (tutor) setForm(current => current.practiceTutorId ? current : { ...current, practiceTutorId: String(tutor.id) });
  }, [selectedCourse, tutors]);

  const visible = useMemo(() => items.filter(item => [item.name, item.course?.name, item.course?.career, item.course?.academicCycle].filter(Boolean).join(' ').toLocaleLowerCase().includes(query.toLocaleLowerCase())), [items, query]);
  async function create(event) {
    event.preventDefault();
    if (!form.practiceTutorId) { setFormError('Selecciona el tutor de prácticas que atenderá este paralelo.'); return; }
    if (!isHexColor(form.color)) { setFormError('Escribe un código hexadecimal válido, por ejemplo #355C7D.'); return; }
    setSaving(true); setFormError('');
    try {
      const saved = await apiRequest(`/api/courses/${form.courseId}/practice-offerings`, { token, method: 'POST', body: { name: form.name.trim(), capacity: Number(form.capacity), startDate: form.startDate || null, endDate: form.endDate || null, practiceTutorId: Number(form.practiceTutorId), color: form.color } });
      if (coverFile) { const image = new FormData(); image.append('image', coverFile); await apiRequest(`/api/practice-offerings/${saved.id}/cover`, { token, method: 'PUT', body: image }); }
      setCreating(false); setCoverFile(null); setForm({ careerId: admin ? '' : profile?.careerId || '', cycleId: '', courseId: '', practiceTutorId: '', name: '', capacity: '', startDate: '', endDate: '', color: DEFAULT_PRACTICE_COLOR });
      await load();
    } catch (e) { setFormError(e.message || 'No se pudo crear la práctica.'); }
    finally { setSaving(false); }
  }
  function openQuickCreate(kind) {
    setFormError('');
    setQuickError('');
    setQuickForm({ name: '', description: '', level: '', capacity: '', username: '', password: '', names: '', lastNames: '', cedula: '', institutionalEmail: '' });
    setQuickCreate(kind);
  }
  async function createQuickEntity(event) {
    event.preventDefault();
    setQuickSaving(true);
    setQuickError('');
    try {
      if (quickCreate === 'cycle') {
        const created = await apiRequest('/api/academic-cycles', { token, method: 'POST', body: { name: quickForm.name.trim(), level: Number(quickForm.level), careerId: Number(form.careerId) } });
        setCycles(current => [...current, created]);
        setForm(current => ({ ...current, cycleId: String(created.id), courseId: '', practiceTutorId: '' }));
      } else if (quickCreate === 'course') {
        const created = await apiRequest('/api/courses', { token, method: 'POST', body: { name: quickForm.name.trim(), description: quickForm.description.trim(), capacity: Number(quickForm.capacity), academicCycleId: Number(form.cycleId) } });
        setCourses(current => [...current, created]);
        setForm(current => ({ ...current, courseId: String(created.id), practiceTutorId: '' }));
      } else if (quickCreate === 'tutor') {
        const accountId = await apiRequest('/api/admin/accounts', { token, method: 'POST', body: { username: quickForm.username.trim(), password: quickForm.password, names: quickForm.names.trim(), lastNames: quickForm.lastNames.trim(), cedula: quickForm.cedula.trim(), institutionalEmail: quickForm.institutionalEmail.trim() || null, role: 'ROLE_TUTOR_PRACTICAS', careerId: Number(selectedCourse?.careerId), facultyId: Number(selectedCourse?.facultyId) } });
        const refreshedTutors = unwrapPage(await fetchAllPages(apiRequest, '/api/account/search?role=ROLE_TUTOR_PRACTICAS&size=200', { token }));
        setTutors(refreshedTutors);
        setForm(current => ({ ...current, practiceTutorId: String(accountId) }));
      }
      setQuickCreate('');
      setQuickError('');
    } catch (requestError) {
      setQuickError(requestError.message || 'No se pudo crear el registro.');
    } finally {
      setQuickSaving(false);
    }
  }
  function beginEdit(item) {
    setFormError('');
    setEditCoverFile(null);
    setRemoveEditCover(false);
    setEditForm({ name: item.name || '', capacity: String(item.capacity || ''), startDate: toLocalDateTime(item.startDate), endDate: toLocalDateTime(item.endDate), color: item.color || DEFAULT_PRACTICE_COLOR });
    setEditingPractice(item);
  }
  async function updatePractice(event) {
    event.preventDefault();
    if (!editingPractice) return;
    if (!isHexColor(editForm.color)) { setFormError('Escribe un código hexadecimal válido, por ejemplo #355C7D.'); return; }
    if (removeEditCover && !await confirm({ title: 'Quitar portada de la práctica', description: 'Las tarjetas de esta práctica volverán a mostrar la imagen predeterminada.', details: editingPractice.name, confirmLabel: 'Quitar portada', tone: 'danger' })) return;
    setSaving(true); setFormError('');
    try {
      await apiRequest(`/api/practice-offerings/${editingPractice.id}`, { token, method: 'PUT', body: {
        name: editForm.name.trim(), capacity: Number(editForm.capacity), startDate: editForm.startDate || null, endDate: editForm.endDate || null, color: editForm.color,
      } });
      if (editCoverFile) {
        const image = new FormData();
        image.append('image', editCoverFile);
        await apiRequest(`/api/practice-offerings/${editingPractice.id}/cover`, { token, method: 'PUT', body: image });
      } else if (removeEditCover) {
        await apiRequest(`/api/practice-offerings/${editingPractice.id}/cover`, { token, method: 'DELETE' });
      }
      setEditingPractice(null);
      setEditCoverFile(null);
      setRemoveEditCover(false);
      await load();
    } catch (e) { setFormError(e.message || 'No se pudieron guardar los cambios de la práctica.'); }
    finally { setSaving(false); }
  }
  const open = item => setHashRoute(`courses?courseId=${item.course.id}&view=manage&practiceId=${item.id}${roleMode ? `&roleMode=${roleMode}` : ''}`);

  return <>
    <PageHeader title="Prácticas" description={tutor ? 'Consulta las prácticas de tus paralelos asignados.' : 'Consulta las prácticas de tu carrera y abre una para gestionar sus estudiantes.'} />
    {error && <Alert tone="error">{error}</Alert>}
    <ListToolbar search={<label className="relative block"><Search size={17} className="absolute left-3 top-3 text-muted" /><Input aria-label="Buscar práctica" className="w-full pl-10" placeholder="Buscar práctica, carrera o paralelo" value={query} onChange={e => setQuery(e.target.value)} /></label>} actions={<>
      {canCreate && <PrimaryButton icon={Plus} onClick={() => { setFormError(''); setCreating(true); }}>Nueva práctica</PrimaryButton>}
      <SecondaryButton onClick={load} loading={loading}>Actualizar</SecondaryButton>
    </>} />
    {loading ? <p role="status" className="py-8 text-body">Cargando prácticas…</p> : visible.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visible.map(item => <div className="relative min-w-0" key={item.id}>
      <WorkflowCard title={item.name} contentTitle imagePath={item.coverImageUrl} coverColor={item.color} coverPlaceholder="Esta práctica aún no tiene portada" description={<>{item.course?.career && <>{item.course.career} · </>}{item.course?.academicCycle && <>{item.course.academicCycle} · </>}{item.course?.name || 'Paralelo'} · {item.assignedStudents || 0}/{item.capacity} estudiantes</>} onClick={() => open(item)} />
      {canCreate && <div className="absolute right-2 top-2 z-10" onClick={event => event.stopPropagation()}><ActionMenu label={`Opciones de ${item.name}`} actions={[
        { key: 'edit', label: 'Editar práctica', icon: Pencil, onClick: () => beginEdit(item) },
      ]} /></div>}
    </div>)}</div> : !error && <SectionCard title={query ? 'Sin coincidencias' : 'Aún no hay prácticas'}><p className="text-sm text-body">{query ? 'Prueba con otro nombre de práctica, carrera o paralelo.' : tutor ? 'Cuando el director registre una práctica para uno de tus paralelos asignados, aparecerá aquí.' : 'Crea una práctica y asígnala a un paralelo para comenzar.'}</p></SectionCard>}
    <Modal open={creating} onClose={() => !saving && setCreating(false)} title="Crear práctica" description="Selecciona la carrera, el ciclo y el paralelo donde se realizará." maxWidth="max-w-2xl">
      {formError && <Alert tone="error" className="mt-4">
        <div className="space-y-3">
          <p>{formError}</p>
          {conflictingTutorCourse && <button
            type="button"
            className="mt-1 inline-flex min-h-0 items-center p-0 text-sm font-medium text-primary underline underline-offset-4 hover:text-primary-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-soft"
            onClick={() => setHashRoute(`courses?courseId=${conflictingTutorCourse.id}&view=manage&section=settings`)}
          >Ir a desactivar el paralelo «{conflictingTutorCourse.name}»</button>}
        </div>
      </Alert>}
      <form onSubmit={create} className="grid gap-4 sm:grid-cols-2">
        {admin ? <Field label="Carrera"><EntitySelect path="/api/careers?page=0&size=200" placeholder="Seleccionar carrera" required value={form.careerId} onChange={value => setForm(current => ({ ...current, careerId: value, cycleId: '', courseId: '', practiceTutorId: '' }))} /></Field> : <Field label="Carrera"><Input readOnly value={profile?.career || 'Carrera asignada a tu cuenta'} /></Field>}
        <Field label="Ciclo académico"><div className="flex items-center gap-2"><div className="min-w-0 flex-1"><EntitySelect rows={cycles} placeholder="Seleccionar ciclo" required disabled={!form.careerId} rowFilter={row => row.active !== false && String(row.careerId) === String(form.careerId)} value={form.cycleId} onChange={value => setForm(current => ({ ...current, cycleId: value, courseId: '', practiceTutorId: '' }))} /></div>{admin && <IconButton className="shrink-0" label="Crear ciclo académico" icon={Plus} disabled={!form.careerId} onClick={() => openQuickCreate('cycle')} />}</div></Field>
        <Field label="Curso y paralelo" className="sm:col-span-2"><div className="flex items-center gap-2"><div className="min-w-0 flex-1"><SearchableSelect required disabled={!form.cycleId}
          options={courses.filter(course => course.active !== false && course.academicPeriodActive === true && String(course.careerId) === String(form.careerId) && String(course.academicCycleId) === String(form.cycleId)).map(course => ({ value: course.id, label: `${course.name} · ${course.academicCycle || 'Ciclo académico'}` }))}
          placeholder={form.cycleId ? 'Seleccionar curso y paralelo' : 'Selecciona primero el ciclo académico'} searchPlaceholder="Buscar paralelo"
          value={form.courseId} onChange={value => setForm(current => ({ ...current, courseId: value, practiceTutorId: '' }))} /></div>{canCreate && <IconButton className="shrink-0" label="Crear paralelo" icon={Plus} disabled={!form.cycleId} onClick={() => openQuickCreate('course')} />}</div></Field>
        <Field label="Tutor de prácticas" className="sm:col-span-2"><div className="flex items-center gap-2"><div className="min-w-0 flex-1"><EntitySelect rows={tutors} placeholder={loadingTutors ? 'Cargando tutores…' : 'Seleccionar tutor de prácticas'} disabled={!form.courseId || loadingTutors} rowFilter={row => !selectedCourse?.careerId || !row.careerId || String(row.careerId) === String(selectedCourse.careerId)} value={form.practiceTutorId} onChange={value => setForm(current => ({ ...current, practiceTutorId: value }))} getOptionLabel={row => [row.names, row.lastNames].filter(Boolean).join(' ') || row.institutionalEmail || 'Tutor de prácticas'} emptyText="No hay tutores activos de esta carrera. Registra primero un tutor de prácticas." /></div>{admin && <IconButton className="shrink-0" label="Crear tutor de prácticas" icon={Plus} disabled={!form.courseId || loadingTutors} onClick={() => openQuickCreate('tutor')} />}</div></Field>
        <Field label="Nombre de la práctica"><Input required maxLength={160} value={form.name} onChange={e => setForm(current => ({ ...current, name: e.target.value }))} /></Field>
        <Field label="Cupos"><Input required type="number" min="1" value={form.capacity} onChange={e => setForm(current => ({ ...current, capacity: e.target.value }))} /></Field>
        <Field label="Inicio de la práctica"><Input type="datetime-local" value={form.startDate} onChange={e => setForm(current => ({ ...current, startDate: e.target.value }))} /></Field>
        <Field label="Fin de la práctica"><Input type="datetime-local" min={form.startDate || undefined} value={form.endDate} onChange={e => setForm(current => ({ ...current, endDate: e.target.value }))} /></Field>
        <PracticeColorPicker value={form.color} onChange={color => setForm(current => ({ ...current, color }))} />
        <div className="sm:col-span-2"><EntityImagePicker label="Portada de la práctica (opcional)" file={coverFile} onChange={setCoverFile} helpText="Esta imagen identifica esta práctica en sus tarjetas. No cambia la portada del paralelo." /></div>
        <div className="sm:col-span-2"><PrimaryButton type="submit" disabled={saving || !form.courseId}>{saving ? 'Guardando…' : 'Crear práctica'}</PrimaryButton></div>
      </form>
    </Modal>
    <Modal open={Boolean(quickCreate)} onClose={() => !quickSaving && setQuickCreate('')} title={quickCreateTitle(quickCreate)} description={quickCreateDescription(quickCreate, selectedCycle?.name, selectedCourse?.name)} maxWidth="max-w-xl">
      {quickError && <Alert tone="error" className="mb-4">{quickError}</Alert>}
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={createQuickEntity}>
        {quickCreate === 'cycle' && <>
          <Field label="Nombre del ciclo académico" className="sm:col-span-2"><Input required maxLength={120} value={quickForm.name} onChange={event => setQuickForm(current => ({ ...current, name: event.target.value }))} placeholder="Ej.: Séptimo ciclo — Prácticas 2027" /></Field>
          <Field label="Nivel"><Input required type="number" min="1" max="20" value={quickForm.level} onChange={event => setQuickForm(current => ({ ...current, level: event.target.value }))} /></Field>
        </>}
        {quickCreate === 'course' && <>
          <Field label="Nombre del paralelo"><Input required maxLength={120} value={quickForm.name} onChange={event => setQuickForm(current => ({ ...current, name: event.target.value }))} placeholder="Ej.: Paralelo A" /></Field>
          <Field label="Cupos"><Input required type="number" min="1" value={quickForm.capacity} onChange={event => setQuickForm(current => ({ ...current, capacity: event.target.value }))} /></Field>
          <Field label="Descripción del paralelo" className="sm:col-span-2"><Textarea required maxLength={1200} rows={3} value={quickForm.description} onChange={event => setQuickForm(current => ({ ...current, description: event.target.value }))} placeholder="Describe este paralelo y su organización." /></Field>
        </>}
        {quickCreate === 'tutor' && <>
          <Field label="Usuario"><Input required minLength={4} maxLength={50} value={quickForm.username} onChange={event => setQuickForm(current => ({ ...current, username: event.target.value }))} /></Field>
          <Field label="Contraseña inicial"><PasswordInput required minLength={8} maxLength={72} value={quickForm.password} onChange={event => setQuickForm(current => ({ ...current, password: event.target.value }))} /></Field>
          <Field label="Nombres"><Input required maxLength={80} value={quickForm.names} onChange={event => setQuickForm(current => ({ ...current, names: event.target.value }))} /></Field>
          <Field label="Apellidos"><Input required maxLength={80} value={quickForm.lastNames} onChange={event => setQuickForm(current => ({ ...current, lastNames: event.target.value }))} /></Field>
          <Field label="Cédula"><Input required inputMode="numeric" pattern="[0-9]{10}" maxLength={10} value={quickForm.cedula} onChange={event => setQuickForm(current => ({ ...current, cedula: event.target.value }))} /></Field>
          <Field label="Correo institucional"><Input type="email" maxLength={120} value={quickForm.institutionalEmail} onChange={event => setQuickForm(current => ({ ...current, institutionalEmail: event.target.value }))} /></Field>
          <p className="sm:col-span-2 text-sm text-muted">Se registrará como tutor de prácticas de {selectedCourse?.career || 'la carrera seleccionada'} y quedará seleccionado para esta práctica.</p>
        </>}
        <div className="sm:col-span-2"><PrimaryButton type="submit" loading={quickSaving}>{quickCreateButtonLabel(quickCreate)}</PrimaryButton></div>
      </form>
    </Modal>
    <Modal open={Boolean(editingPractice)} onClose={() => !saving && setEditingPractice(null)} title="Editar práctica" description={`${editingPractice?.course?.name ? `Paralelo: ${editingPractice.course.name}. ` : ''}Los cambios se aplicarán a esta práctica.`} maxWidth="max-w-2xl">
      {formError && <Alert tone="error">{formError}</Alert>}
      <form onSubmit={updatePractice} className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre de la práctica" className="sm:col-span-2"><Input required maxLength={160} value={editForm.name} onChange={e => setEditForm(current => ({ ...current, name: e.target.value }))} /></Field>
        <Field label="Cupos"><Input required type="number" min={editingPractice?.assignedStudents || 1} value={editForm.capacity} onChange={e => setEditForm(current => ({ ...current, capacity: e.target.value }))} /></Field>
        <Field label="Inicio de la práctica"><Input type="datetime-local" value={editForm.startDate} onChange={e => setEditForm(current => ({ ...current, startDate: e.target.value }))} /></Field>
        <Field label="Fin de la práctica"><Input type="datetime-local" min={editForm.startDate || undefined} value={editForm.endDate} onChange={e => setEditForm(current => ({ ...current, endDate: e.target.value }))} /></Field>
        <PracticeColorPicker value={editForm.color} onChange={color => setEditForm(current => ({ ...current, color }))} />
        <div className="sm:col-span-2"><EntityImagePicker label="Portada de la práctica" file={editCoverFile} onChange={file => { setEditCoverFile(file); if (file) setRemoveEditCover(false); }} currentPath={removeEditCover ? null : editingPractice?.coverImageUrl} helpText="Esta imagen aparece en las tarjetas de la práctica. JPG o PNG, máximo 4 MB." /></div>
        {editingPractice?.coverImageUrl && !removeEditCover && <div className="sm:col-span-2"><SecondaryButton disabled={saving} onClick={() => { setEditCoverFile(null); setRemoveEditCover(true); }}>Quitar portada actual</SecondaryButton></div>}
        {removeEditCover && <div className="sm:col-span-2"><Alert tone="info">La portada se quitará al guardar los cambios.</Alert></div>}
        <div className="sm:col-span-2"><PrimaryButton type="submit" icon={Pencil} loading={saving}>Guardar cambios</PrimaryButton></div>
      </form>
    </Modal>
  </>;
}

function toLocalDateTime(value) {
  return value ? String(value).slice(0, 16) : '';
}

function quickCreateTitle(kind) {
  return ({ cycle: 'Crear ciclo académico', course: 'Crear paralelo', tutor: 'Crear tutor de prácticas' })[kind] || '';
}

function quickCreateDescription(kind, cycleName, courseName) {
  if (kind === 'cycle') return 'Se añadirá a la carrera seleccionada y quedará elegido en la práctica.';
  if (kind === 'course') return `Se creará dentro de ${cycleName || 'el ciclo seleccionado'} y quedará elegido en la práctica.`;
  if (kind === 'tutor') return `Se creará para ${courseName || 'el paralelo seleccionado'} y quedará elegido en la práctica.`;
  return '';
}

function quickCreateButtonLabel(kind) {
  return ({ cycle: 'Crear y seleccionar ciclo', course: 'Crear y seleccionar paralelo', tutor: 'Crear y seleccionar tutor' })[kind] || 'Crear';
}

function PracticeColorPicker({ value, onChange }) {
  return <fieldset className="min-w-0 sm:col-span-2">
    <legend className="mb-2 text-sm font-medium text-heading">Color de la práctica</legend>
    <div className="flex flex-wrap items-center gap-3">
      <label className="inline-flex items-center gap-2 text-sm text-body">
        <span>Vista</span>
        <input aria-label="Elegir color visualmente" className="h-10 w-12 cursor-pointer rounded-md border border-line bg-panel p-1" onChange={event => onChange(event.target.value.toUpperCase())} type="color" value={isHexColor(value) ? value : DEFAULT_PRACTICE_COLOR} />
      </label>
      <label className="grid gap-1 text-xs font-semibold text-body">
        <span>Código hexadecimal</span>
        <Input aria-label="Código hexadecimal del color" autoCapitalize="characters" maxLength={7} pattern="^#[0-9A-Fa-f]{6}$" placeholder="#355C7D" required value={value} onChange={event => onChange(event.target.value.toUpperCase())} />
      </label>
      <span aria-hidden="true" className="mt-4 size-8 rounded-md border border-line shadow-inner" style={{ backgroundColor: isHexColor(value) ? value : 'transparent' }} />
    </div>
    <p className="mt-1.5 text-xs text-muted">Ingresa el código exacto, por ejemplo #2F6F8F. Se aplicará a la tarjeta de la práctica.</p>
  </fieldset>;
}

function isHexColor(value) { return /^#[0-9A-F]{6}$/i.test(String(value || '')); }
