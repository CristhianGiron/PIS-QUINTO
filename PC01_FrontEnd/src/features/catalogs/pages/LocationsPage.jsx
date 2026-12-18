/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          LocationsPage.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Presenta los catálogos de ubicación geográfica utilizados por el sistema.
 */

import { useCallback, useEffect, useState } from 'react';
import { Eye, Plus, RefreshCw } from 'lucide-react';
import { apiRequest } from '../../../api/client';
import { useAuth } from '../../auth/context/AuthContext';
import { ENTITY_RELATIONS } from '../../../config/resources';
import { Alert } from '../../../components/ui/Alert';
import { ActionBar, PrimaryButton, SecondaryButton } from '../../../components/ui/ActionBar';
import { DataTable } from '../../../components/ui/DataTable';
import { EntitySelect } from '../../../components/ui/EntitySelect';
import { Field, Input } from '../../../components/ui/FormControls';
import { Modal } from '../../../components/ui/Modal';
import { ModuleTab, ModuleTabs } from '../../../components/ui/ModuleTabs';
import { PageHeader } from '../../../components/ui/PageHeader';
import { SectionCard } from '../../../components/ui/SectionCard';

export function LocationsPage() {
  const { token } = useAuth();
  const [provinces, setProvinces] = useState([]);
  const [cantons, setCantons] = useState([]);
  const [parishes, setParishes] = useState([]);
  const [provinceId, setProvinceId] = useState('');
  const [cantonId, setCantonId] = useState('');
  const [forms, setForms] = useState({
    province: { code: '', name: '' },
    canton: { code: '', name: '', provinceId: '' },
    parish: { code: '', name: '', provinceId: '', cantonId: '' },
  });
  const [activeKind, setActiveKind] = useState('province');
  const [activeView, setActiveView] = useState('list');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const loadProvinces = useCallback(async () => {
    setLoading(true);

    try {
      setProvinces(await apiRequest('/api/locations/provinces'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProvinces().catch((requestError) => setError(requestError.message));
  }, [loadProvinces]);

  async function loadCantons(id = provinceId) {
    if (!id) {
      return;
    }
    setLoading(true);
    setError('');

    try {
      setCantons(await apiRequest(`/api/locations/provinces/${id}/cantons`));
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function loadParishes(id = cantonId) {
    if (!id) {
      return;
    }
    setLoading(true);
    setError('');

    try {
      setParishes(await apiRequest(`/api/locations/cantons/${id}/parishes`));
      return true;
    } catch (requestError) {
      setError(requestError.message);
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function create(kind, path) {
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const body = cleanLocation(kind, forms[kind]);
      await apiRequest(path, {
        method: 'POST',
        token,
        body,
      });
      setForms((current) => ({
        ...current,
        [kind]: { code: '', name: '', provinceId: '', cantonId: '' },
      }));
      await refreshAfterCreate(kind, body);
      setActiveView('list');
      setMessage('Ubicación creada correctamente.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  async function refreshAfterCreate(kind, body) {
    await loadProvinces();

    if (kind === 'canton' && body.provinceId) {
      setProvinceId(String(body.provinceId));
      await loadCantons(body.provinceId);
    }

    if (kind === 'parish' && body.cantonId) {
      setCantonId(String(body.cantonId));
      await loadParishes(body.cantonId);
    }
  }

  function refreshActiveKind() {
    if (activeKind === 'province') {
      loadProvinces().catch((requestError) => setError(requestError.message));
      return;
    }

    if (activeKind === 'canton') {
      loadCantons();
      return;
    }

    loadParishes();
  }

  async function openLocationBranch(row) {
    if (activeKind === 'province') {
      setProvinceId(String(row.id));
      if (await loadCantons(row.id)) setActiveKind('canton');
    } else if (activeKind === 'canton') {
      setCantonId(String(row.id));
      if (await loadParishes(row.id)) setActiveKind('parish');
    }
  }

  function setForm(kind, name, value) {
    setForms((current) => ({
      ...current,
      [kind]: resetLocationChildren(kind, { ...current[kind], [name]: value }, name),
    }));
  }

  const simpleColumns = [
    { key: 'code', header: 'Código' },
    { key: 'name', header: 'Nombre' },
  ];
  const activeConfig = {
    province: {
      title: 'Provincias',
      rows: provinces,
      form: forms.province,
      path: '/api/locations/provinces',
    },
    canton: {
      title: 'Cantones',
      rows: cantons,
      form: forms.canton,
      path: '/api/locations/cantons',
      parentField: 'provinceId',
      parentLabel: 'Provincia',
      parentPath: ENTITY_RELATIONS.provinceId.path,
      listControl: (
        <Field label="Provincia para consultar">
          <div className="flex gap-2">
            <EntitySelect
              path={ENTITY_RELATIONS.provinceId.path}
              placeholder="Seleccionar provincia"
              value={provinceId}
              onChange={setProvinceId}
            />
            <SecondaryButton icon={Eye} loading={loading} onClick={() => loadCantons()} type="button">
              Ver
            </SecondaryButton>
          </div>
        </Field>
      ),
    },
    parish: {
      title: 'Parroquias',
      rows: parishes,
      form: forms.parish,
      path: '/api/locations/parishes',
      ancestorField: 'provinceId',
      ancestorLabel: 'Provincia',
      ancestorPath: ENTITY_RELATIONS.provinceId.path,
      parentField: 'cantonId',
      parentLabel: 'Cantón',
      parentDisabled: (form) => !form.provinceId,
      parentPath: (form) =>
        form.provinceId ? `/api/locations/provinces/${form.provinceId}/cantons` : '',
      parentPlaceholder: (form) =>
        form.provinceId ? 'Seleccionar cantón' : 'Selecciona primero una provincia',
      listControl: (
        <Field label="Cantón para consultar">
          <div className="flex gap-2">
            <EntitySelect
              rows={cantons}
              placeholder="Seleccionar cantón"
              value={cantonId}
              onChange={setCantonId}
            />
            <SecondaryButton icon={Eye} loading={loading} onClick={() => loadParishes()} type="button">
              Ver
            </SecondaryButton>
          </div>
        </Field>
      ),
    },
  }[activeKind];

  return (
    <>
      <PageHeader
        eyebrow="Catálogo territorial"
        title="Territorio"
        description="Administra provincias, cantones y parroquias para asociar instituciones correctamente."

      />

      {error && <Alert tone="error">{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      <SectionCard>
        <ModuleTabs>
          {[
            ['province', 'Provincias'],
            ['canton', 'Cantones'],
            ['parish', 'Parroquias'],
          ].map(([kind, label]) => (
            <ModuleTab
              active={activeKind === kind}
              key={kind}
              onClick={() => {
                setActiveKind(kind);
                setActiveView('list');
              }}
            >
              {label}
            </ModuleTab>
          ))}
        </ModuleTabs>
      </SectionCard>

      <LocationListPanel
        columns={simpleColumns}
        control={activeConfig.listControl}
        loading={loading}
        onRefresh={refreshActiveKind}
        onCreate={() => setActiveView('form')}
        onRowClick={activeKind === 'parish' ? undefined : openLocationBranch}
        rows={activeConfig.rows}
        title={activeConfig.title}
      />

      <LocationFormPanel
        config={activeConfig}
        loading={loading}
        open={activeView === 'form'}
        onClose={() => setActiveView('list')}
        onCreate={() => create(activeKind, activeConfig.path)}
        onField={(name, value) => setForm(activeKind, name, value)}
      />
    </>
  );
}

function LocationListPanel({
  title,
  rows,
  columns,
  control,
  loading,
  onCreate,
  onRowClick,
  onRefresh,
}) {
  return (
    <SectionCard
      title={title}

    >
      <div className="space-y-4">
        {control}
        <DataTable
          toolbarActions={<><PrimaryButton icon={Plus} onClick={onCreate}>Agregar</PrimaryButton><SecondaryButton icon={RefreshCw} loading={loading} onClick={onRefresh}>Actualizar</SecondaryButton></>}
          columns={columns}
          emptyText={`Aún no hay ${title.toLowerCase()} registrados.`}
          enableFilters
          loading={loading}
          rows={rows}
          onRowClick={onRowClick}
        />
      </div>
    </SectionCard>
  );
}

function LocationFormPanel({ config, loading, open, onClose, onCreate, onField }) {
  const {
    ancestorField,
    ancestorLabel,
    ancestorPath,
    form,
    parentDisabled,
    parentField,
    parentLabel,
    parentPath,
    parentPlaceholder,
    parentRows,
    title,
  } = config;
  const resolvedParentPath = typeof parentPath === 'function' ? parentPath(form) : parentPath;
  const resolvedParentDisabled = typeof parentDisabled === 'function' ? parentDisabled(form) : false;
  const resolvedParentPlaceholder =
    typeof parentPlaceholder === 'function'
      ? parentPlaceholder(form)
      : parentPlaceholder || `Seleccionar ${parentLabel?.toLowerCase()}`;

  return (
    <Modal
      maxWidth="max-w-3xl"
      onClose={onClose}
      open={open}
      title={`Agregar ${title.toLowerCase()}`}
    >
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Código">
          <Input value={form.code || ''} onChange={(event) => onField('code', event.target.value)} />
        </Field>
        <Field label="Nombre">
          <Input value={form.name || ''} onChange={(event) => onField('name', event.target.value)} />
        </Field>
        {ancestorField && (
          <Field label={ancestorLabel}>
            <EntitySelect
              path={ancestorPath}
              placeholder={`Seleccionar ${ancestorLabel.toLowerCase()}`}
              value={form[ancestorField] || ''}
              onChange={(value) => onField(ancestorField, value)}
            />
          </Field>
        )}
        {parentField && (
          <Field label={parentLabel}>
            <EntitySelect
              disabled={resolvedParentDisabled}
              path={resolvedParentPath}
              rows={parentRows}
              placeholder={resolvedParentPlaceholder}
              value={form[parentField] || ''}
              onChange={(value) => onField(parentField, value)}
            />
          </Field>
        )}
      </div>
      <div className="mt-4">
        <ActionBar>
          <PrimaryButton icon={Plus} loading={loading} onClick={onCreate} type="button">
            Guardar ubicación
          </PrimaryButton>
        </ActionBar>
      </div>
    </Modal>
  );
}

function resetLocationChildren(kind, form, changedField) {
  if (kind === 'parish' && changedField === 'provinceId') {
    return { ...form, cantonId: '' };
  }

  return form;
}

function cleanLocation(kind, form) {
  return Object.fromEntries(
    Object.entries(form)
      .filter(([key]) => !(kind === 'parish' && key === 'provinceId'))
      .filter(([, value]) => value !== '' && value !== null && value !== undefined)
      .map(([key, value]) => [key, key.endsWith('Id') ? Number(value) : value])
  );
}
