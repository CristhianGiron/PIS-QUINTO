/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          StaffHomePage.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Presenta los accesos a las tareas del personal autorizado según su rol.
 */

import { ArrowRight, GraduationCap, University, Building2, UserCog, Archive, Sparkles, Plus } from 'lucide-react';
import { useAuth } from '../../auth/context/AuthContext';
import { PageHeader } from '../../../components/ui/PageHeader';
import { SectionCard } from '../../../components/ui/SectionCard';
import { PrimaryButton, SecondaryButton } from '../../../components/ui/ActionBar';
import { WorkflowCard } from '../../../components/ui/WorkflowCard';
import { setHashRoute } from '../../../utils/routes';
import { PracticeWorkspacePage } from '../../practices/pages/PracticeWorkspacePage';
import { InstitutionWorkPage } from '../../institutions/pages/InstitutionWorkPage';
import { AdminQuickActions } from '../components/AdminQuickActions';
import { AdminAcademicPeriods } from '../components/AdminAcademicPeriods';

const TASK_ICONS = { practices: GraduationCap, universities: University, institutions: Building2, accounts: UserCog, 'practice-archive': Archive };

export function StaffHomePage(props) {
  const { roles, profile } = useAuth();
  const admin = roles.includes('ROLE_ADMIN');
  const director = roles.includes('ROLE_DIRECTOR_PRACTICAS');
  const tutor = roles.includes('ROLE_TUTOR_PRACTICAS');
  const institutional = roles.includes('ROLE_TUTOR_INSTITUCIONAL');
  const firstName = profile?.names?.trim().split(/\s+/)[0] || profile?.username || 'bienvenido';
  if (!admin && !director && !tutor && !institutional) {
    return roles.includes('ROLE_DIRECTORA_INSTITUCION') ? <InstitutionWorkPage {...props} /> : <PracticeWorkspacePage {...props} />;
  }
  const roleLabel = admin ? 'Administración del sistema' : director ? 'Dirección de prácticas' : tutor ? 'Tutoría de prácticas' : 'Tutoría institucional';
  const welcomeCopy = admin
    ? 'Coordina las prácticas del sistema y accede desde aquí a las tareas de gestión que las mantienen en marcha.'
    : director
      ? 'Coordina las prácticas de tu carrera y consulta desde aquí las tareas de seguimiento asignadas.'
      : institutional
        ? 'Atiende las prácticas vinculadas con tu institución y continúa con las actividades asignadas.'
        : 'Continúa con tus prácticas asignadas, documentos y actividades de seguimiento.';
  const tasks = director && !admin ? [{ title: 'Consultar mi estructura académica', description: 'Abre directamente la carrera asignada y sus ciclos, paralelos y asignaturas.', route: 'universities' }, { title: 'Centros de prácticas', description: 'Selecciona una escuela o colegio para trabajar dentro de su estructura.', route: 'institutions' }] : [];
  const renderTask = task => <WorkflowCard key={task.route} Icon={TASK_ICONS[task.route]} area={{ universities: 'academic', institutions: 'institution', accounts: 'people', 'practice-archive': 'records' }[task.route] || 'practice'} title={task.title} description={task.description} onClick={() => setHashRoute(task.route)} />;
  return <>
    <PageHeader bannerPlacement="PAGE_HEADER" eyebrow="Mi espacio" title={`Hola, ${firstName}`} description={welcomeCopy} />
    {admin && <AdminAcademicPeriods />}
    <section aria-label="Acceso a las prácticas" className="relative isolate overflow-hidden rounded-2xl border border-primary/20 p-6 shadow-card md:p-8" style={{background:'linear-gradient(112deg,var(--color-primary-strong) 0%,var(--color-primary) 62%,var(--color-info-strong) 100%)'}}>
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-4 -top-12 h-48 w-48 rounded-full border border-white/10" />
      <div className="relative flex items-center justify-between gap-6">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white/90"><Sparkles size={14} aria-hidden="true" />{roleLabel}</span>
          <h2 className="mt-4 max-w-xl text-2xl font-semibold leading-tight tracking-tight text-white md:text-3xl">Tus prácticas, en un solo lugar</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-white/85">Abre una práctica para continuar con sus estudiantes, documentos y actividades.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {admin || director ? <PrimaryButton icon={Plus} className="!border-white !bg-white !text-primary-strong hover:!bg-primary-soft" onClick={() => setHashRoute('practices?action=create')}>Nueva práctica</PrimaryButton> : <PrimaryButton icon={GraduationCap} className="!border-white !bg-white !text-primary-strong hover:!bg-primary-soft" onClick={() => setHashRoute('practices')}>Ver prácticas</PrimaryButton>}
            {(admin || director) && <SecondaryButton icon={GraduationCap} className="!border-white/35 !bg-white/10 !text-white hover:!bg-white/20" onClick={() => setHashRoute('practices')}>Ver prácticas</SecondaryButton>}
            <SecondaryButton icon={ArrowRight} className="!border-white/35 !bg-white/10 !text-white hover:!bg-white/20" onClick={() => setHashRoute('overview')}>Mis pendientes</SecondaryButton>
          </div>
        </div>
        <div aria-hidden="true" className="hidden flex-none items-center justify-center md:flex">
          <div className="grid h-36 w-36 place-items-center rounded-[2rem] border border-white/20 bg-white/10 text-white shadow-lg backdrop-blur-sm lg:h-44 lg:w-44">
            <GraduationCap className="h-20 w-20 lg:h-24 lg:w-24" strokeWidth={1.25} />
          </div>
        </div>
      </div>
    </section>
    {admin && <AdminQuickActions />}
    {tasks.length > 0 && <SectionCard title="Gestión y recursos de apoyo" collapsible defaultCollapsed>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{tasks.map(renderTask)}</div>
    </SectionCard>}
  </>;
}
