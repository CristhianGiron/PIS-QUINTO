/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          EntitySelect.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Implementa el componente EntitySelect de la interfaz del SGP.
 */

import { fetchAllPages } from '../../utils/pagination';
import { useEffect, useId, useMemo, useState } from 'react';
import { apiRequest, isAccessDeniedError, unwrapPage } from '../../api/client';
import { useAuth } from '../../features/auth/context/AuthContext';
import { joinText } from '../../utils/format';
import { filterInactiveForNonAdmin } from '../../utils/visibility';
import { setHashRoute } from '../../utils/routes';

import { SearchableSelect } from './SearchableSelect';
import { fieldClass } from './FormControls';

export function EntitySelect({
  value,
  onChange,
  path,
  rows,
  placeholder = 'Seleccionar registro',
  searchPlaceholder = 'Buscar por nombre',
  getOptionLabel = defaultOptionLabel,
  disabled = false,
  required = false,
  emptyText = 'No hay opciones disponibles',
  rowFilter,
  id,
  name,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
}) {
  const { token, roles } = useAuth();
  const generatedId = useId();
  const controlId = id || `sgp-entity-${generatedId}`;
  const [loadedRows, setLoadedRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const sourceRows = rows || loadedRows;
  const filteredRows = useMemo(
    () => (rowFilter ? sourceRows.filter(rowFilter) : sourceRows),
    [rowFilter, sourceRows]
  );
  const visibleRows = useMemo(
    () => filterInactiveForNonAdmin(filteredRows, roles),
    [roles, filteredRows]
  );
  const emptyDestination = emptyCatalogDestination(path, placeholder);

  useEffect(() => {
    let active = true;

    if (rows || !path) {
      return undefined;
    }

    async function loadRows() {
      setLoading(true);
      setError('');

      try {
        const payload = await fetchAllPages(apiRequest, path, { token });

        if (active) {
          setLoadedRows(unwrapPage(payload));
        }
      } catch (requestError) {
        if (active) {
          setError(isAccessDeniedError(requestError) ? '' : requestError.message);
          setLoadedRows([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadRows();

    return () => {
      active = false;
    };
  }, [path, rows, token]);


  useEffect(() => {
    if (required && !disabled && !loading && !error && visibleRows.length === 1 && (value === '' || value == null)) onChange(visibleRows[0].id);
  }, [required, disabled, loading, error, visibleRows, value, onChange]);

  if (required && !loading && !error && visibleRows.length === 1 && String(value) === String(visibleRows[0].id)) {
    return <input id={controlId} name={name} className={fieldClass} readOnly aria-readonly="true" aria-labelledby={labelledBy} aria-label={labelledBy ? undefined : placeholder} aria-describedby={describedBy} aria-invalid={invalid} value={getOptionLabel(visibleRows[0])} />;
  }

  return <div className="grid gap-2">
    <SearchableSelect options={visibleRows.map(row => ({ value: row.id, label: getOptionLabel(row) }))}
      id={controlId} name={name} value={value} onChange={next => onChange(next === '' ? '' : Number(next))}
      placeholder={error || (loading ? 'Cargando registros...' : placeholder)} searchPlaceholder={searchPlaceholder}
      disabled={disabled || loading || Boolean(error)} required={required} emptyText={emptyText}
      aria-label={placeholder} aria-labelledby={labelledBy} aria-describedby={describedBy} aria-invalid={invalid} />
    {!disabled && !loading && !error && !visibleRows.length && <div className="grid gap-1">
      <p className="text-xs text-body">{emptyText}</p>
      {emptyDestination && roles.includes('ROLE_ADMIN') && <button
        className="w-fit text-left text-xs font-semibold text-primary hover:underline"
        onClick={() => setHashRoute(emptyDestination.route)}
        type="button"
      >{emptyDestination.label}</button>}
      {emptyDestination && !roles.includes('ROLE_ADMIN') && <p className="text-xs text-body">Solicita al administrador que registre primero este dato.</p>}
    </div>}
  </div>;
}

EntitySelect.fieldControl = true;

function emptyCatalogDestination(path, placeholder = '') {
  const source = String(path || '').split('?')[0];
  if (source === '/api/institutions') {
    return /universidad/i.test(placeholder)
      ? { route: 'universities/universities', label: 'Ir a registrar universidades' }
      : { route: 'institutions/institutions', label: 'Ir a registrar instituciones' };
  }
  const destinations = {
    '/api/faculties': ['universities/faculties', 'Ir a registrar facultades'],
    '/api/careers': ['universities/careers', 'Ir a registrar carreras'],
    '/api/academic-cycles': ['universities/academic-cycles', 'Ir a registrar ciclos académicos'],
    '/api/grades': ['institutions/grades', 'Ir a registrar grados'],
    '/api/grade-parallels': ['institutions/grade-parallels', 'Ir a registrar paralelos'],
    '/api/locations/provinces': ['locations', 'Ir a registrar provincias'],
  };
  const destination = destinations[source];
  return destination ? { route: destination[0], label: destination[1] } : null;
}

export function defaultOptionLabel(row) {
  if (!row) {
    return 'Registro';
  }

  const fullName = joinText(row.names, row.lastNames);
  const student = row.studentFullName || row.studentEmail || '';
  const institution = row.institutionName || row.educationalInstitutionName || row.institution;
  const base =
    row.name ||
    row.title ||
    [row.practiceName, row.courseName].filter(Boolean).join(' · ') ||
    fullName ||
    row.institutionalEmail || row.studentEmail ||
    row.code ||
    institution ||
    student ||
    'Registro';

  const secondary =
    (row.code && row.code !== base && row.code) ||
    (student && student !== base && student) ||
    (institution && institution !== base && institution) ||
    '';

  return secondary ? `${base} - ${secondary}` : String(base);
}
