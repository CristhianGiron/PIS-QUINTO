import { useEffect, useMemo, useState } from 'react';
import { CalendarPlus, GraduationCap } from 'lucide-react';
import { apiRequest } from '../../../api/client';
import { useAuth } from '../../auth/context/AuthContext';
import { Alert } from '../../../components/ui/Alert';
import { WorkflowCard } from '../../../components/ui/WorkflowCard';
import { SectionCard } from '../../../components/ui/SectionCard';
import { Modal } from '../../../components/ui/Modal';
import { Field, Input } from '../../../components/ui/FormControls';
import { EntitySelect } from '../../../components/ui/EntitySelect';
import { SearchableSelect } from '../../../components/ui/SearchableSelect';
import { PrimaryButton } from '../../../components/ui/ActionBar';

const emptyPeriod = () => ({ institutionId: '', code: '', name: '', startDate: '', endDate: '' });

export function AdminQuickActions() {
  const { token, roles } = useAuth();
  const [action, setAction] = useState('');
  const [period, setPeriod] = useState(emptyPeriod);
  const [periodSaving, setPeriodSaving] = useState(false);
  const [periodError, setPeriodError] = useState('');
  const [periodMessage, setPeriodMessage] = useState('');
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentsSaving, setStudentsSaving] = useState(false);
  const [studentsError, setStudentsError] = useState('');
  const [studentsMessage, setStudentsMessage] = useState('');
  const [revision, setRevision] = useState(0);

  const currentCourses = useMemo(() => courses.filter(course => course.active !== false && course.academicPeriodActive), [courses]);
  const selectedCourse = currentCourses.find(course => String(course.id) === String(courseId));

  useEffect(() => {
    if (action !== 'add-student') return undefined;
    let active = true;
    setStudentsLoading(true); setStudentsError(''); setCourseId(''); setStudentId('');
    apiRequest('/api/courses', { token })
      .then(rows => { if (active) setCourses(Array.isArray(rows) ? rows : []); })
      .catch(error => { if (active) setStudentsError(error.message || 'No se pudieron cargar los paralelos del periodo vigente.'); })
      .finally(() => { if (active) setStudentsLoading(false); });
    return () => { active = false; };
  }, [action, token]);

  async function createPeriod(event) {
    event.preventDefault(); setPeriodSaving(true); setPeriodError(''); setPeriodMessage('');
    try {
      const saved = await apiRequest('/api/academic-periods', { token, method: 'POST', body: {
        institutionId: Number(period.institutionId), code: period.code.trim(), name: period.name.trim(),
        startDate: period.startDate || null, endDate: period.endDate || null,
      } });
      setPeriodMessage(saved.active
        ? `Se creó y activó “${saved.name}”. Ya puedes abrir sus ciclos y crear paralelos.`
        : `Se creó “${saved.name}”. Para empezar a usarlo, actívalo desde la gestión de periodos lectivos.`);
      setPeriod(emptyPeriod()); setAction('');
    } catch (error) { setPeriodError(error.message || 'No se pudo crear el periodo lectivo.'); }
    finally { setPeriodSaving(false); }
  }

  async function addStudent(event) {
    event.preventDefault(); if (!courseId || !studentId) return;
    setStudentsSaving(true); setStudentsError(''); setStudentsMessage('');
    try {
      const saved = await apiRequest(`/api/courses/${courseId}/students/${studentId}`, { token, method: 'PUT' });
      setStudentsMessage(`${[saved.names, saved.lastNames].filter(Boolean).join(' ') || 'El estudiante'} quedó asignado a ${selectedCourse?.name || 'este paralelo'}.`);
      setStudentId(''); setRevision(value => value + 1);
    } catch (error) { setStudentsError(error.message || 'No se pudo asignar el estudiante.'); }
    finally { setStudentsSaving(false); }
  }

  if (!roles.includes('ROLE_ADMIN')) return null;

  return <>
    <SectionCard title="Acciones rápidas" description="Inicia estas tareas directamente y completa solo los datos que dependen de tu decisión.">
      {(periodMessage || studentsMessage) && <div className="mb-4 space-y-2">{periodMessage && <Alert tone="success">{periodMessage}</Alert>}{studentsMessage && <Alert tone="success">{studentsMessage}</Alert>}</div>}
      <div className="grid gap-3 md:grid-cols-2">
        <WorkflowCard Icon={CalendarPlus} area="academic" title="Crear periodo lectivo" description="Registra un nuevo periodo para la universidad y luego actívalo cuando corresponda." onClick={() => { setPeriodError(''); setAction('create-period'); }} />
        <WorkflowCard Icon={GraduationCap} area="academic" title="Agregar estudiantes a un paralelo" description="Elige un paralelo vigente y asigna estudiantes sin recorrer toda la estructura académica." onClick={() => { setStudentsError(''); setStudentsMessage(''); setAction('add-student'); }} />
      </div>
    </SectionCard>

    <Modal open={action === 'create-period'} onClose={() => !periodSaving && setAction('')} title="Crear periodo lectivo" description="El periodo agrupa los paralelos de todos los ciclos de la universidad." maxWidth="max-w-2xl">
      {periodError && <Alert tone="error">{periodError}</Alert>}
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={createPeriod}>
        <Field className="sm:col-span-2" label="Universidad"><EntitySelect path="/api/institutions?page=0&size=200" placeholder="Seleccionar universidad" required value={period.institutionId} onChange={value => setPeriod(current => ({ ...current, institutionId: value }))} rowFilter={row => row.type === 'UNIVERSIDAD'} getOptionLabel={row => row.name || row.code} emptyText="No hay universidades registradas." /></Field>
        <Field label="Código"><Input required maxLength={40} placeholder="2026-2027" value={period.code} onChange={event => setPeriod(current => ({ ...current, code: event.target.value }))} /></Field>
        <Field label="Nombre"><Input required maxLength={120} placeholder="Septiembre 2026 - marzo 2027" value={period.name} onChange={event => setPeriod(current => ({ ...current, name: event.target.value }))} /></Field>
        <Field label="Fecha de inicio"><Input type="date" value={period.startDate} onChange={event => setPeriod(current => ({ ...current, startDate: event.target.value }))} /></Field>
        <Field label="Fecha de fin"><Input type="date" min={period.startDate || undefined} value={period.endDate} onChange={event => setPeriod(current => ({ ...current, endDate: event.target.value }))} /></Field>
        <div className="sm:col-span-2"><PrimaryButton type="submit" loading={periodSaving}>Crear periodo</PrimaryButton></div>
      </form>
    </Modal>

    <Modal open={action === 'add-student'} onClose={() => !studentsSaving && setAction('')} title="Agregar estudiantes a un paralelo" description="Solo aparecen paralelos de periodos vigentes. Cada estudiante puede tener una sola pertenencia activa en el periodo." maxWidth="max-w-2xl">
      {studentsError && <Alert tone="error">{studentsError}</Alert>}
      {studentsMessage && <Alert tone="success">{studentsMessage}</Alert>}
      <form className="space-y-4" onSubmit={addStudent}>
        <Field label="Paralelo vigente"><SearchableSelect required disabled={studentsLoading} value={courseId} onChange={value => { setCourseId(value); setStudentId(''); }} placeholder={studentsLoading ? 'Cargando paralelos…' : 'Seleccionar paralelo'} searchPlaceholder="Buscar carrera, ciclo o paralelo" options={currentCourses.map(course => ({ value: course.id, label: [course.career, course.academicCycle, course.name, course.academicPeriod].filter(Boolean).join(' · ') }))} emptyText="No hay paralelos de un periodo vigente. Crea o activa un periodo y prepara sus paralelos primero." /></Field>
        {selectedCourse && <Field label="Estudiante"><EntitySelect key={`${courseId}-${revision}`} path={`/api/courses/${courseId}/student-candidates?page=0&size=200`} placeholder="Buscar estudiante disponible" searchPlaceholder="Buscar por nombre" required value={studentId} onChange={setStudentId} getOptionLabel={row => [row.names, row.lastNames].filter(Boolean).join(' ') || row.institutionalEmail || row.username} emptyText="No hay estudiantes disponibles para este periodo." /></Field>}
        <PrimaryButton type="submit" disabled={studentsLoading || studentsSaving || !courseId || !studentId} loading={studentsSaving}>Asignar estudiante</PrimaryButton>
      </form>
    </Modal>
  </>;
}
