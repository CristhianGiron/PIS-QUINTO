import { Avatar } from '../../../components/Avatar';
import { useAuth } from '../../auth/context/AuthContext';

export function StudentDetails({ student }) {
  const { token } = useAuth();
  const name = [student?.names || student?.studentFullName, student?.lastNames].filter(Boolean).join(' ').trim();
  const email = student?.institutionalEmail || student?.studentEmail;
  const contact = [
    ['Correo institucional', email],
    ['Teléfono', student?.phone || student?.studentPhone],
    ['Cédula', student?.cedula || student?.studentIdentification],
    ['Dirección', student?.address || student?.studentAddress],
  ];
  const academic = [
    ['Títulos académicos', Array.isArray(student?.academicTitles) ? student.academicTitles.join('; ') : student?.academicTitles],
    ['Verificación de títulos', student?.academicTitles?.length ? (student.academicTitlesVerified ? 'Verificados' : 'Pendiente') : null],
    ['Facultad', student?.faculty || student?.facultyName],
    ['Carrera', student?.career || student?.careerName],
    ['Ciclo académico', student?.academicCycle || student?.academicCycleName || student?.studentAcademicCycle || student?.courseAcademicCycle],
    ['Paralelo', student?.courseName],
    ['Grupo', student?.groupName],
  ];
  const practice = [
    ['Práctica', student?.practiceName],
    ['Institución de acogida', student?.educationalInstitutionName || student?.institution],
    ['Tutor de prácticas', student?.practiceTutor],
    ['Tutor institucional', student?.institutionalTutor],
  ];
  const picture = student?.profileImageUrl || student?.studentProfileImageUrl;
  const avatarProfile = {
    id: student?.accountId || student?.studentId || student?.id,
    username: student?.student || student?.username,
    names: student?.names || student?.studentFullName,
    lastNames: student?.lastNames,
    profileImageUrl: picture,
  };

  return <div className="space-y-5">
    <header className="flex min-w-0 items-center gap-4 rounded-xl border border-line bg-panel-soft p-4">
      <Avatar profile={avatarProfile} token={token} size="lg" />
      <div className="min-w-0"><h2 className="break-words text-lg font-semibold text-heading">{name || 'Estudiante'}</h2>
        <p className="mt-1 break-all text-sm text-body">{email || 'Sin correo institucional registrado'}</p>
        {student?.status && <p className="mt-2 text-sm text-muted">Estado de inscripción: {student.status}</p>}
      </div>
    </header>
    <InfoSection title="Contacto" items={contact} />
    <InfoSection title="Pertenencia académica" items={academic} />
    <InfoSection title="Práctica" items={practice} />
  </div>;
}

function InfoSection({ title, items }) {
  const available = items.filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== '');
  if (!available.length) return null;
  return <section className="rounded-xl border border-line p-4">
    <h3 className="mb-3 text-sm font-semibold text-heading">{title}</h3>
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">{available.map(([label, value]) => <div className="min-w-0" key={label}>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 break-words text-sm text-heading">{value}</dd>
    </div>)}</dl>
  </section>;
}
