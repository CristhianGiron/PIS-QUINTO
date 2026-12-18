import { Avatar } from './Avatar';
import { useAuth } from '../features/auth/context/AuthContext';

export function PersonCell({ person, fallback = 'Usuario' }) {
  const { token } = useAuth();
  const fullName = [person?.names || person?.studentFullName || person?.studentName || person?.name, person?.lastNames]
    .filter(Boolean)
    .join(' ')
    .trim();
  const email = person?.institutionalEmail || person?.studentEmail || person?.email;
  const avatar = {
    id: person?.accountId || person?.studentId || person?.id,
    username: person?.student || person?.username,
    names: person?.names || person?.studentFullName || person?.studentName || person?.name,
    lastNames: person?.lastNames,
    profileImageUrl: person?.profileImageUrl || person?.studentProfileImageUrl,
  };

  return <span className="inline-flex min-w-0 items-center gap-3 py-0.5 text-left">
    <Avatar profile={avatar} token={token} size="sm" className="!h-8 !w-8 !shrink-0 !text-[0.65rem]" />
    <span className="grid min-w-0 gap-0.5">
      <span className="truncate font-medium text-heading">{fullName || email || fallback}</span>
      {email && <span className="truncate text-xs text-muted">{email}</span>}
    </span>
  </span>;
}
