import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, Plus } from 'lucide-react';
import { apiRequest, toQuery, unwrapPage } from '../../../api/client';
import { fetchAllPages } from '../../../utils/pagination';
import { useAuth } from '../../auth/context/AuthContext';
import { EntitySelect } from '../../../components/ui/EntitySelect';
import { WorkflowCard } from '../../../components/ui/WorkflowCard';
import { PageHeader } from '../../../components/ui/PageHeader';
import { ListToolbar } from '../../../components/ui/ListToolbar';
import { Input, Field, Select } from '../../../components/ui/FormControls';
import { PrimaryButton, SecondaryButton } from '../../../components/ui/ActionBar';
import { Modal } from '../../../components/ui/Modal';
import { Alert } from '../../../components/ui/Alert';
import { SectionCard } from '../../../components/ui/SectionCard';
import { EntityImagePicker } from '../../../components/ui/EntityImage';
import { setHashRoute } from '../../../utils/routes';

export function PracticeCatalogBoard() {
  const { token, roles, profile } = useAuth();
  const admin = roles.includes('ROLE_ADMIN');
  const director = roles.includes('ROLE_DIRECTOR_PRACTICAS');
  const tutor = roles.includes('ROLE_TUTOR_PRACTICAS') && !director && !admin;
  const canCreate = admin || director;
  const [items, setItems] = useState([]);
  const [courses, setCourses] = useState([]);
  const [tutors, setTutors] = useState([]);
  const [loadingTutors, setLoadingTutors] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [coverFile, setCoverFile] = useState(null);
  const [form, setForm] = useState({ careerId: profile?.careerId || '', cycleId: '', courseId: '', practiceTutorId: '', name: '', capacity: '' });

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const path = admin ? '/api/courses' : `/api/courses/search${toQuery({ active: true, practiceTutor: tutor ? profile?.username : undefined, size: 200 })}`;
      const courses = unwrapPage(await fetchAllPages(apiRequest, path, { token }));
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
  useEffect(() => {
    if (!selectedCourse?.practiceTutor || !tutors.length) return;
    const tutor = tutors.find(row => row.username === selectedCourse.practiceTutor);
    if (tutor) setForm(current => current.practiceTutorId ? current : { ...current, practiceTutorId: String(tutor.id) });
  }, [selectedCourse, tutors]);

  const visible = useMemo(() => items.filter(item => [item.name, item.course?.name, item.course?.career, item.course?.academicCycle].filter(Boolean).join(' ').toLocaleLowerCase().includes(query.toLocaleLowerCase())), [items, query]);
  async function create(event) {
    event.preventDefault();
    if (!form.practiceTutorId) { setFormError('Selecciona el tutor de prácticas que atenderá este paralelo.'); return; }
    setSaving(true); setFormError('');
    try {
      const saved = await apiRequest(`/api/courses/${form.courseId}/practice-offerings`, { token, method: 'POST', body: { name: form.name.trim(), capacity: Number(form.capacity), startDate: null, endDate: null, practiceTutorId: Number(form.practiceTutorId) } });
      if (coverFile) { const image = new FormData(); image.append('image', coverFile); await apiRequest(`/api/practice-offerings/${saved.id}/cover`, { token, method: 'PUT', body: image }); }
      setCreating(false); setCoverFile(null); setForm({ careerId: admin ? '' : profile?.careerId || '', cycleId: '', courseId: '', practiceTutorId: '', name: '', capacity: '' });
      await load();
    } catch (e) { setFormError(e.message || 'No se pudo crear la práctica.'); }
    finally { setSaving(false); }
  }
  const open = item => setHashRoute(`courses?courseId=${item.course.id}&view=manage&practiceId=${item.id}`);

  return <>
    <PageHeader title="Prácticas" description={tutor ? 'Consulta las prácticas de tus paralelos asignados.' : 'Consulta las prácticas de tu carrera y abre una para gestionar sus estudiantes.'} />
    {error && <Alert tone="error">{error}</Alert>}
    <ListToolbar search={<label className="relative block"><Search size={17} className="absolute left-3 top-3 text-muted" /><Input aria-label="Buscar práctica" className="w-full pl-10" placeholder="Buscar práctica, carrera o paralelo" value={query} onChange={e => setQuery(e.target.value)} /></label>} actions={<>
      {canCreate && <PrimaryButton icon={Plus} onClick={() => { setFormError(''); setCreating(true); }}>Nueva práctica</PrimaryButton>}
      <SecondaryButton onClick={load} loading={loading}>Actualizar</SecondaryButton>
    </>} />
    {loading ? <p role="status" className="py-8 text-body">Cargando prácticas…</p> : visible.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visible.map(item => <WorkflowCard key={item.id} title={item.name} contentTitle imagePath={item.coverImageUrl} description={<>{item.course?.career && <>{item.course.career} · </>}{item.course?.academicCycle && <>{item.course.academicCycle} · </>}{item.course?.name || 'Paralelo'} · {item.assignedStudents || 0}/{item.capacity} estudiantes</>} onClick={() => open(item)} />)}</div> : !error && <SectionCard title={query ? 'Sin coincidencias' : 'Aún no hay prácticas'}><p className="text-sm text-body">{query ? 'Prueba con otro nombre de práctica, carrera o paralelo.' : tutor ? 'Cuando el director registre una práctica para uno de tus paralelos asignados, aparecerá aquí.' : 'Crea una práctica y asígnala a un paralelo para comenzar.'}</p></SectionCard>}
    <Modal open={creating} onClose={() => !saving && setCreating(false)} title="Crear práctica" description="Selecciona la carrera, el ciclo y el paralelo donde se realizará." maxWidth="max-w-2xl">
      {formError && <Alert tone="error">{formError}</Alert>}
      <form onSubmit={create} className="grid gap-4 sm:grid-cols-2">
        {admin ? <Field label="Carrera"><EntitySelect path="/api/careers?page=0&size=200" placeholder="Seleccionar carrera" required value={form.careerId} onChange={value => setForm(current => ({ ...current, careerId: value, cycleId: '', courseId: '', practiceTutorId: '' }))} /></Field> : <Field label="Carrera"><Input readOnly value={profile?.career || 'Carrera asignada a tu cuenta'} /></Field>}
        <Field label="Ciclo académico"><EntitySelect path="/api/academic-cycles?page=0&size=200" placeholder="Seleccionar ciclo" required disabled={!form.careerId} rowFilter={row => String(row.careerId) === String(form.careerId)} value={form.cycleId} onChange={value => setForm(current => ({ ...current, cycleId: value, courseId: '', practiceTutorId: '' }))} /></Field>
        <Field label="Curso y paralelo" className="sm:col-span-2"><Select required disabled={!form.cycleId} value={form.courseId} onChange={event => setForm(current => ({ ...current, courseId: event.target.value, practiceTutorId: '' }))}><option value="">{form.cycleId ? 'Seleccionar curso y paralelo' : 'Selecciona primero el ciclo académico'}</option>{courses.filter(course => course.active !== false && String(course.careerId) === String(form.careerId) && String(course.academicCycleId) === String(form.cycleId)).map(course => <option key={course.id} value={course.id}>{course.name} · {course.academicCycle || 'Ciclo académico'}</option>)}</Select></Field>
        <Field label="Tutor de prácticas" className="sm:col-span-2"><EntitySelect rows={tutors} placeholder={loadingTutors ? 'Cargando tutores…' : 'Seleccionar tutor de prácticas'} disabled={!form.courseId || loadingTutors} rowFilter={row => !selectedCourse?.careerId || !row.careerId || String(row.careerId) === String(selectedCourse.careerId)} value={form.practiceTutorId} onChange={value => setForm(current => ({ ...current, practiceTutorId: value }))} getOptionLabel={row => `${[row.names, row.lastNames].filter(Boolean).join(' ') || row.username}${row.username ? ` · ${row.username}` : ''}`} emptyText="No hay tutores activos de esta carrera. Registra primero un tutor de prácticas." /></Field>
        <Field label="Nombre de la práctica"><Input required maxLength={160} value={form.name} onChange={e => setForm(current => ({ ...current, name: e.target.value }))} /></Field>
        <Field label="Cupos"><Input required type="number" min="1" value={form.capacity} onChange={e => setForm(current => ({ ...current, capacity: e.target.value }))} /></Field>
        <div className="sm:col-span-2"><EntityImagePicker label="Portada de la práctica (opcional)" file={coverFile} onChange={setCoverFile} helpText="Esta imagen identifica esta práctica en sus tarjetas. No cambia la portada del paralelo." /></div>
        <div className="sm:col-span-2"><PrimaryButton type="submit" disabled={saving || !form.courseId}>{saving ? 'Guardando…' : 'Crear práctica'}</PrimaryButton></div>
      </form>
    </Modal>
  </>;
}
