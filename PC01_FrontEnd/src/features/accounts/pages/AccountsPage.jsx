/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          AccountsPage.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Presenta la administración de cuentas, roles y estado de acceso al sistema.
 */

import { fetchAllPages } from '../../../utils/pagination';
import { WorkflowCard } from '../../../components/ui/WorkflowCard';
import { StudentDetails } from '../components/StudentDetails';
import { PersonCell } from '../../../components/PersonCell';
import { useInstitutionalContext } from '../../../contexts/InstitutionalContext';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Ban, CheckCircle2, Lock, RefreshCw, Unlock, UserPlus } from 'lucide-react';
import { apiRequest, toQuery, unwrapPage } from '../../../api/client';
import { useAuth } from '../../auth/context/AuthContext';
import { ENTITY_RELATIONS, ROLES } from '../../../config/resources';
import { Alert } from '../../../components/ui/Alert';
import { ActionMenu } from '../../../components/ui/ActionMenu';
import { PrimaryButton, SecondaryButton } from '../../../components/ui/ActionBar';
import { useConfirm } from '../../../components/ui/ConfirmDialog';
import { DataTable } from '../../../components/ui/DataTable';
import { EntitySelect } from '../../../components/ui/EntitySelect';
import { SearchableSelect } from '../../../components/ui/SearchableSelect';
import { FilterPanel } from '../../../components/ui/FilterPanel';
import { Field, Input, PasswordInput, Select, Textarea } from '../../../components/ui/FormControls';
import { Modal } from '../../../components/ui/Modal';
import { PageHeader } from '../../../components/ui/PageHeader';
import { SectionCard } from '../../../components/ui/SectionCard';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { booleanSelectValue, buildSelectOptions, matchesOpenSearch } from '../../../utils/filtering';
import { formatRole, joinText } from '../../../utils/format';

const INITIAL_FORM = {
  username: '',
  password: '',
  names: '',
  lastNames: '',
  cedula: '',
  institutionalEmail: '',
  phone: '',
  address: '',
  academicTitles: [],
  academicTitlesVerified: false,
  role: 'ROLE_ESTUDIANTE',
  alsoPracticeRole: false,
  facultyId: '',
  careerId: '',
  academicCycleId: '',
  institutionId: '',
  gradeId: '',
  gradeParallelId: '',
};

export function AccountsPage({ route = '' }) {
  const defaults = useInstitutionalContext();
  const { token } = useAuth();
  const confirm = useConfirm();
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [filters, setFilters] = useState({
    query: '',
    role: '',
    enabled: '',
    locked: '',
    academicCycle: '',
    institution: '',
  });
  const [activeView, setActiveView] = useState('roles');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(route.split('?')[1] || '');
    const requestedRole = params.get('role');
    if (params.get('action') !== 'create' || !ROLES.includes(requestedRole)) return;
    setFilters(current => ({ ...current, role: requestedRole }));
    setForm(accountFormForRole(requestedRole, defaults));
    setActiveView('create');
  }, [defaults, route]);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const payload = await fetchAllPages(apiRequest,
        `/api/account${toQuery({ page: 0, size: 200 })}`,
        { token }
      );
      setRows(unwrapPage(payload));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  function setFormField(name, value) {
    setForm((current) => applyAccountFormChange(current, name, value, defaults));
  }

  async function createAccount(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      await apiRequest('/api/admin/accounts', {
        method: 'POST',
        token,
        body: cleanAccountPayload(form),
      });
      setForm(INITIAL_FORM);
      await loadAccounts();
      setActiveView('list');
      setMessage('Usuario creado correctamente.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  async function runAction(path, confirmation) {
    const accepted = await confirm(confirmation || {
      title: 'Confirmar acción',
      description: 'Esta acción modificara el acceso de la cuenta seleccionada.',
      confirmLabel: 'Confirmar',
      tone: 'warning',
    });

    if (!accepted) {
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      await apiRequest(path, {
        method: 'PATCH',
        token,
      });
      await loadAccounts();
      setMessage('Cambio aplicado.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  const columns = [
    {
      key: 'person',
      header: filters.role === 'ROLE_ESTUDIANTE' ? 'Estudiante' : 'Usuario',
      render: row => <PersonCell person={row} />,
    },
    {
      key: 'roles',
      header: 'Rol',
      render: (row) => (row.roles || []).map(formatRole).join(', '),
    },
    { key: 'enabled', header: 'Estado', render: (row) => <StatusBadge status={row.enabled} /> },
    {
      key: 'actions',
      header: 'Acciones',
      render: (row) => (
        <ActionMenu
          actions={[
            {
              key: row.enabled ? 'disable' : 'enable',
              label: row.enabled ? 'Desactivar' : 'Activar',
              icon: row.enabled ? Ban : CheckCircle2,
              onClick: () =>
                runAction(`/api/admin/accounts/${row.id}/${row.enabled ? 'disable' : 'enable'}`, {
                  title: row.enabled ? 'Desactivar usuario' : 'Activar usuario',
                  description: row.enabled
                    ? 'La cuenta no podra ingresar al sistema mientras este desactivada.'
                    : 'La cuenta podra ingresar nuevamente al sistema.',
                  details: joinText(row.names, row.lastNames) || row.institutionalEmail,
                  confirmLabel: row.enabled ? 'Desactivar' : 'Activar',
                  tone: row.enabled ? 'danger' : 'warning',
                }),
            },
            {
              key: row.locked ? 'unlock' : 'lock',
              label: row.locked ? 'Desbloquear' : 'Bloquear',
              icon: row.locked ? Unlock : Lock,
              onClick: () =>
                runAction(`/api/admin/accounts/${row.id}/${row.locked ? 'unlock' : 'lock'}`, {
                  title: row.locked ? 'Desbloquear usuario' : 'Bloquear usuario',
                  description: row.locked
                    ? 'La cuenta podra volver a operar segun sus permisos.'
                    : 'La cuenta quedará bloqueada hasta que sea desbloqueada.',
                  details: joinText(row.names, row.lastNames) || row.institutionalEmail,
                  confirmLabel: row.locked ? 'Desbloquear' : 'Bloquear',
                  tone: row.locked ? 'warning' : 'danger',
                }),
            },
          ]}
        />
      ),
    },
  ];
  const filterOptions = useMemo(
    () => ({
      roles: ROLES.filter((role) => rows.some((row) => (row.roles || []).includes(role))),
      academicCycles: buildSelectOptions(rows, (row) => row.academicCycle),
      institutions: buildSelectOptions(rows, (row) => row.institution),
    }),
    [rows]
  );
  const filteredRows = useMemo(
    () => rows.filter((row) => filterAccountRow(row, filters)),
    [filters, rows]
  );

  const accountColumns = columns.filter(column => column.key !== 'roles' || !filters.role || filteredRows.some(row => (row.roles || []).some(role => role !== filters.role)));
  if (activeView === 'roles') return <>
    <PageHeader title="Gestionar usuarios" description="Selecciona el tipo de usuario y después abre una cuenta para consultar sus datos y gestionar su acceso." />
    {error && <Alert tone="error">{error}</Alert>}
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{ROLES.map(role => <WorkflowCard key={role} title={formatRole(role)} description={loading || error ? 'Consultar cuentas de este rol.' : `${rows.filter(row => (row.roles || []).includes(role)).length} cuenta(s) cargada(s)`} onClick={() => { setFilters(current => ({ ...current, role })); setActiveView('list'); }} />)}</div>
    <SecondaryButton onClick={loadAccounts}>Actualizar usuarios</SecondaryButton>
  </>;
  return (
    <>
      <PageHeader
        eyebrow="Administración"
        title={filters.role ? formatRole(filters.role) : "Usuarios"}
        description="Abre una cuenta para gestionar su acceso, o crea una cuenta del tipo seleccionado."
      />

      <SecondaryButton onClick={() => setActiveView('roles')}>Volver a tipos de usuario</SecondaryButton>
      {error && <Alert tone="error">{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      <>
          <FilterPanel
            activeCount={countActiveFilters(filters, ['query'])}
            action={
              <div className="flex flex-wrap items-center gap-2">
                <SecondaryButton className="!w-auto" icon={RefreshCw} loading={loading} onClick={loadAccounts} type="button">
                  Actualizar
                </SecondaryButton>
                <PrimaryButton className="!w-auto" icon={UserPlus} onClick={() => { setForm(accountFormForRole(filters.role || INITIAL_FORM.role, defaults)); setActiveView('create'); }} type="button">
                  Crear usuario
                </PrimaryButton>
              </div>
            }
            hasActiveFilters={countActiveFilters(filters) > 0}
            onClear={() => setFilters({ query: '', role: '', enabled: '', locked: '', academicCycle: '', institution: '' })}
            search={(
              <Field label="Buscar">
                <Input
                  placeholder="Usuario, nombre, cédula, correo o institución"
                  type="search"
                  value={filters.query}
                  onChange={(event) => setFilters((current) => ({ ...current, query: event.target.value }))}
                />
              </Field>
            )}
            summary={`${filteredRows.length} de ${rows.length} usuarios`}
            title="Filtrar usuarios"
          >
              <Field label="Rol">
                <Select
                  value={filters.role}
                  onChange={(event) => setFilters((current) => ({ ...current, role: event.target.value }))}
                >
                  <option value="">Todos</option>
                  {filterOptions.roles.map((role) => (
                    <option key={role} value={role}>
                      {formatRole(role)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Estado">
                <Select
                  value={filters.enabled}
                  onChange={(event) => setFilters((current) => ({ ...current, enabled: event.target.value }))}
                >
                  <option value="">Todos</option>
                  <option value="true">Activos</option>
                  <option value="false">Inactivos</option>
                </Select>
              </Field>
              <Field label="Bloqueo">
                <Select
                  value={filters.locked}
                  onChange={(event) => setFilters((current) => ({ ...current, locked: event.target.value }))}
                >
                  <option value="">Todos</option>
                  <option value="true">Bloqueados</option>
                  <option value="false">Desbloqueados</option>
                </Select>
              </Field>
              <Field label="Ciclo académico">
                <SearchableSelect options={filterOptions.academicCycles} value={filters.academicCycle}
                  onChange={value => setFilters(current => ({ ...current, academicCycle: value }))}
                  placeholder="Todos" emptyLabel="Todos" searchPlaceholder="Buscar ciclo" />
              </Field>
              <Field label="Institución">
                <SearchableSelect options={filterOptions.institutions} value={filters.institution}
                  onChange={value => setFilters(current => ({ ...current, institution: value }))}
                  placeholder="Todas" emptyLabel="Todas" searchPlaceholder="Buscar institución" />
              </Field>
          </FilterPanel>

          <SectionCard title="Usuarios">
            <DataTable
              columns={accountColumns}
              emptyText={Object.values(filters).some(Boolean) ? "No se encontraron usuarios para esta búsqueda." : "Aún no hay usuarios registrados."}
              loading={loading}
              rows={filteredRows}
              detailsTitle="Ficha del usuario"
              detailsDescription="Datos principales de contacto y pertenencia del usuario."
              renderDetails={row => <StudentDetails student={row} />}
            />
          </SectionCard>
        </>

      <Modal
        description="Registra la cuenta y vuelve al listado sin cambiar de página."
        maxWidth="max-w-5xl"
        onClose={() => setActiveView('list')}
        open={activeView === 'create'}
        title="Crear usuario"
      >
        <form className="grid gap-4 md:grid-cols-3" onSubmit={createAccount}>
          {[
            ['username', 'Usuario'],
            ['password', 'Contraseña inicial'],
            ['names', 'Nombres'],
            ['lastNames', 'Apellidos'],
            ['cedula', 'Cédula'],
            ['institutionalEmail', 'Correo institucional'],
            ['phone', 'Teléfono'],
            ['address', 'Dirección'],
          ].map(([name, label]) => (
            <Field key={name} label={label}>
              {name === 'password' ? (
                <PasswordInput
                  autoComplete="new-password"
                  value={form[name]}
                  onChange={(event) => setFormField(name, event.target.value)}
                />
              ) : (
                <Input
                  type="text"
                  value={form[name]}
                  onChange={(event) => setFormField(name, event.target.value)}
                />
              )}
            </Field>
          ))}
          {form.role !== 'ROLE_ESTUDIANTE' && (
            <Field className="md:col-span-3" label="Títulos académicos">
              <Textarea
                aria-label="Títulos académicos"
                maxLength={1600}
                placeholder={'Un título por línea\nEj.: Magíster en Educación'}
                rows={3}
                value={(form.academicTitles || []).join('\n')}
                onChange={(event) => setForm((current) => ({
                  ...current,
                  academicTitles: event.target.value
                    .split('\n')
                    .map((title) => title.trim())
                    .filter(Boolean)
                    .slice(0, 10),
                  academicTitlesVerified: false,
                }))}
              />
              <span className="mt-1 block text-xs text-muted">Escribe cada denominación tal como consta en el título. No se inventan ni convierten abreviaturas.</span>
              {(form.academicTitles || []).length > 0 && (
                <div className="mt-3 space-y-2">
                  <label className="flex items-start gap-2 text-sm text-heading">
                    <input
                      checked={form.academicTitlesVerified}
                      className="mt-1 size-4 accent-primary"
                      onChange={(event) => setFormField('academicTitlesVerified', event.target.checked)}
                      type="checkbox"
                    />
                    <span>Confirmo que las denominaciones fueron verificadas en el registro oficial correspondiente.</span>
                  </label>
                  <a className="text-sm font-medium text-link underline" href="https://www.senescyt.gob.ec/consulta-titulos-web/faces/vista/consulta/consulta.xhtml" rel="noreferrer" target="_blank">
                    Consultar títulos en SENESCYT
                  </a>
                </div>
              )}
            </Field>
          )}
          {filters.role ? (
            <Field label="Rol">
              <Input aria-readonly="true" readOnly value={formatRole(form.role)} />
            </Field>
          ) : (
            <Field label="Rol">
              <Select value={form.role} onChange={(event) => setFormField('role', event.target.value)}>
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {formatRole(role)}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          {['ROLE_DIRECTOR_PRACTICAS', 'ROLE_TUTOR_PRACTICAS'].includes(form.role) && (
            <label className="flex min-h-11 items-center gap-2 text-sm text-heading md:col-span-3">
              <input
                checked={form.alsoPracticeRole}
                className="size-4 accent-primary"
                onChange={(event) => setFormField('alsoPracticeRole', event.target.checked)}
                type="checkbox"
              />
              {form.role === 'ROLE_DIRECTOR_PRACTICAS'
                ? 'También será tutor de prácticas y podrá asignarse manualmente a cursos de esta carrera'
                : 'También será director de prácticas de esta carrera'}
            </label>
          )}
          {accountFormUsesInstitution(form) && (
            <>
              <Field label={accountInstitutionLabel(form.role)}>
                <EntitySelect
                  path={ENTITY_RELATIONS.institutionId.path}
                  placeholder={accountInstitutionPlaceholder(form.role)}
                  value={form.institutionId}
                  rowFilter={accountInstitutionFilter(form.role)}
                  onChange={(value) => setFormField('institutionId', value)}
                  required
                />
              </Field>
              {accountRoleUsesGrade(form.role) && (
                <Field label="Grado">
                  <EntitySelect
                    disabled={!form.institutionId}
                    path={ENTITY_RELATIONS.gradeId.path}
                    placeholder={form.institutionId ? ENTITY_RELATIONS.gradeId.placeholder : 'Selecciona primero una institución educativa'}
                    value={form.gradeId}
                    rowFilter={(row) => hasMatchingId(row.institutionId, form.institutionId)}
                    onChange={(value) => setFormField('gradeId', value)}
                    required
                  />
                </Field>
              )}
              {accountRoleUsesGradeParallel(form.role) && (
                <Field label="Paralelo">
                  <EntitySelect
                    disabled={!form.gradeId}
                    path={ENTITY_RELATIONS.gradeParallelId.path}
                    placeholder={form.gradeId ? ENTITY_RELATIONS.gradeParallelId.placeholder : 'Selecciona primero un grado'}
                    value={form.gradeParallelId}
                    getOptionLabel={(row) => row.letter || row.name || 'Paralelo'}
                    rowFilter={(row) => hasMatchingId(row.gradeId, form.gradeId)}
                    onChange={(value) => setFormField('gradeParallelId', value)}
                    required
                  />
                </Field>
              )}
            </>
          )}
          {accountRoleUsesAcademicPath(form.role) && (
            <>
              <Field label="Facultad">
                <EntitySelect
                  path={ENTITY_RELATIONS.facultyId.path}
                  placeholder={ENTITY_RELATIONS.facultyId.placeholder}
                  value={form.facultyId}
                  onChange={(value) => setFormField('facultyId', value)}
                  required
                />
              </Field>
              <Field label="Carrera">
                <EntitySelect
                  disabled={!form.facultyId}
                  path={ENTITY_RELATIONS.careerId.path}
                  placeholder={form.facultyId ? ENTITY_RELATIONS.careerId.placeholder : 'Selecciona primero una facultad'}
                  value={form.careerId}
                  rowFilter={(row) => hasMatchingId(row.facultyId, form.facultyId)}
                  onChange={(value) => setFormField('careerId', value)}
                  required
                />
              </Field>
              {accountRoleUsesAcademicCycle(form.role) && (
                <Field label="Ciclo académico">
                  <EntitySelect
                    disabled={!form.careerId}
                    path={ENTITY_RELATIONS.academicCycleId.path}
                    placeholder={form.careerId ? ENTITY_RELATIONS.academicCycleId.placeholder : 'Selecciona primero una carrera'}
                    value={form.academicCycleId}
                    rowFilter={(row) => hasMatchingId(row.careerId, form.careerId)}
                    onChange={(value) => setFormField('academicCycleId', value)}
                    required
                  />
                </Field>
              )}
            </>
          )}
          <div className="md:col-span-3">
            <PrimaryButton icon={UserPlus} loading={loading} type="submit">Crear usuario</PrimaryButton>
          </div>
        </form>
      </Modal>
    </>
  );
}

function applyAccountFormChange(form, name, value, defaults = {}) {
  const next = { ...form, [name]: value };

  if (name === 'role') {
    return accountFormForRole(value, defaults);
  }

  if (name === 'facultyId') {
    next.careerId = '';
    next.academicCycleId = '';

    if (value && form.role !== 'ROLE_TUTOR_PRACTICAS') {
      next.institutionId = '';
    }
  }

  if (name === 'careerId') {
    next.academicCycleId = '';

    if (value && form.role !== 'ROLE_TUTOR_PRACTICAS') {
      next.institutionId = '';
    }
  }

  if (name === 'academicCycleId' && value) {
    next.institutionId = '';
  }

  if (name === 'institutionId' && value) {
    next.facultyId = '';
    next.careerId = '';
    next.academicCycleId = '';
    next.gradeId = '';
    next.gradeParallelId = '';
  }

  if (name === 'gradeId') {
    next.gradeParallelId = '';
  }

  return next;
}

function accountFormForRole(role, defaults = {}) {
  const form = { ...INITIAL_FORM, role };
  if (role === 'ROLE_TUTOR_PRACTICAS' || role === 'ROLE_DIRECTOR_PRACTICAS') {
    form.facultyId = defaults.facultyId || '';
    form.careerId = defaults.careerId || '';
  }
  if (['ROLE_TUTOR_PRACTICAS', 'ROLE_DIRECTOR_PRACTICAS'].includes(role)) {
    form.institutionId = defaults.universityId || '';
  }
  return form;
}

function accountFormUsesInstitution(form) {
  return accountRoleUsesInstitution(form.role)
    || (form.role === 'ROLE_DIRECTOR_PRACTICAS' && form.alsoPracticeRole);
}

function accountRoleUsesAcademicCycle(role) {
  return role === 'ROLE_ESTUDIANTE';
}

function accountRoleUsesAcademicPath(role) {
  return accountRoleUsesAcademicCycle(role) || ['ROLE_DIRECTOR_PRACTICAS', 'ROLE_TUTOR_PRACTICAS'].includes(role);
}

function accountRoleUsesInstitution(role) {
  return [
    'ROLE_ADMIN',
    'ROLE_TUTOR_PRACTICAS',
    'ROLE_DIRECTORA_INSTITUCION',
    'ROLE_TUTOR_INSTITUCIONAL',
  ].includes(role);
}

function accountInstitutionLabel(role) {
  return accountRoleUsesSchoolInstitution(role) ? 'Institución educativa' : 'Universidad';
}

function accountInstitutionPlaceholder(role) {
  return accountRoleUsesSchoolInstitution(role)
    ? 'Seleccionar escuela o colegio'
    : 'Seleccionar universidad';
}

function accountInstitutionFilter(role) {
  return accountRoleUsesSchoolInstitution(role)
    ? (row) => row?.type === 'ESCUELA' || row?.type === 'COLEGIO'
    : (row) => row?.type === 'UNIVERSIDAD';
}

function accountRoleUsesSchoolInstitution(role) {
  return role === 'ROLE_DIRECTORA_INSTITUCION' || role === 'ROLE_TUTOR_INSTITUCIONAL';
}

function accountRoleUsesGrade(role) {
  return role === 'ROLE_DIRECTORA_INSTITUCION' || role === 'ROLE_TUTOR_INSTITUCIONAL';
}

function accountRoleSubmitsGrade(role) {
  return role === 'ROLE_DIRECTORA_INSTITUCION';
}

function accountRoleUsesGradeParallel(role) {
  return role === 'ROLE_TUTOR_INSTITUCIONAL';
}

function hasMatchingId(left, right) {
  return Boolean(right) && String(left ?? '') === String(right ?? '');
}

function cleanAccountPayload(form) {
  const payload = Object.fromEntries(
    Object.entries(form)
      .filter(([key]) => key !== 'alsoPracticeRole')
      .filter(([key]) => key !== 'academicTitles' || form.role !== 'ROLE_ESTUDIANTE')
      .filter(([key]) => key !== 'facultyId' || ['ROLE_DIRECTOR_PRACTICAS', 'ROLE_TUTOR_PRACTICAS'].includes(form.role))
      .filter(([key]) => key !== 'careerId' || ['ROLE_DIRECTOR_PRACTICAS', 'ROLE_TUTOR_PRACTICAS'].includes(form.role))
      .filter(([key]) => key !== 'academicCycleId' || accountRoleUsesAcademicCycle(form.role))
      .filter(([key]) => key !== 'institutionId' || accountFormUsesInstitution(form))
      .filter(([key]) => key !== 'gradeId' || accountRoleSubmitsGrade(form.role))
      .filter(([key]) => key !== 'gradeParallelId' || accountRoleUsesGradeParallel(form.role))
      .map(([key, value]) => [
        key,
        key.endsWith('Id') ? (value ? Number(value) : null) : value || null,
      ])
  );
  const additionalPracticeRole = form.alsoPracticeRole
    ? form.role === 'ROLE_DIRECTOR_PRACTICAS'
      ? 'ROLE_TUTOR_PRACTICAS'
      : form.role === 'ROLE_TUTOR_PRACTICAS'
        ? 'ROLE_DIRECTOR_PRACTICAS'
        : null
    : null;
  payload.roles = [...new Set([form.role, additionalPracticeRole].filter(Boolean))];
  return payload;
}

function filterAccountRow(row, filters) {
  if (!matchesOpenSearch([
    row.username,
    row.names,
    row.lastNames,
    row.cedula,
    row.institutionalEmail,
    row.phone,
    row.address,
    row.academicCycle,
    row.institution,
    ...(row.roles || []),
  ], filters.query)) {
    return false;
  }

  if (filters.role && !(row.roles || []).includes(filters.role)) {
    return false;
  }

  if (filters.enabled && booleanSelectValue(row.enabled) !== filters.enabled) {
    return false;
  }

  if (filters.locked && booleanSelectValue(row.locked) !== filters.locked) {
    return false;
  }

  if (filters.academicCycle && row.academicCycle !== filters.academicCycle) {
    return false;
  }

  if (filters.institution && row.institution !== filters.institution) {
    return false;
  }

  return true;
}

function countActiveFilters(filters, excludeKeys = []) {
  return Object.entries(filters || {})
    .filter(([key]) => !excludeKeys.includes(key))
    .filter(([, value]) => String(value || '').trim())
    .length;
}
