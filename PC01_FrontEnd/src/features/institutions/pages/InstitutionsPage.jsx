/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          InstitutionsPage.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Presenta la gestión y consulta de las instituciones del sistema.
 */

import { fetchAllPages } from '../../../utils/pagination';
import { EntityImage, EntityImagePicker, entityImagePayload } from '../../../components/ui/EntityImage';
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Ban, BookOpen, CheckCircle2, Download, ImageOff, Pencil, Plus, RefreshCw, Save, Undo2 } from "lucide-react";
import { apiBlob, apiRequest, toQuery, unwrapPage } from "../../../api/client";
import { useAuth } from "../../auth/context/AuthContext";
import {
  EDUCATION_MODALITIES,
  ENTITY_RELATIONS,
  INSTITUTION_SUPPORTS,
  INSTITUTION_TYPES,
  SCHOOL_REGIMES,
} from "../../../config/resources";
import { Alert } from "../../../components/ui/Alert";
import {
  ActionBar,
  PrimaryButton,
  SecondaryButton,
} from "../../../components/ui/ActionBar";
import { ActionMenu } from "../../../components/ui/ActionMenu";
import { useConfirm } from "../../../components/ui/ConfirmDialog";
import { DataTable } from "../../../components/ui/DataTable";
import { EntitySelect } from "../../../components/ui/EntitySelect";
import { FilterPanel } from "../../../components/ui/FilterPanel";
import { Field, FileInput, Input, Select, Textarea } from "../../../components/ui/FormControls";
import { Modal } from "../../../components/ui/Modal";
import { PageHeader } from "../../../components/ui/PageHeader";
import { SectionCard } from "../../../components/ui/SectionCard";
import { StatusBadge } from "../../../components/ui/StatusBadge";
import { booleanSelectValue, buildSelectOptions, matchesOpenSearch } from "../../../utils/filtering";
import { filterInactiveForNonAdmin } from "../../../utils/visibility";

const BASE_INITIAL_FORM = {
  code: "",
  name: "",
  type: "",
  support: "",
  address: "",
  phone: "",
  email: "",
  website: "",
  agreementActive: false,
  acceptsInterns: false,
  provinceId: "",
  cantonId: "",
  parishId: "",
  regime: "",
  modality: "",
  teacherCount: "",
  studentCount: "",
  mission: "",
  vision: "",
  institutionalValues: "",
  educationLevels: [],
};

const INITIAL_FILTERS = {
  query: "",
  type: "",
  support: "",
  active: "",
  agreementActive: "",
  acceptsInterns: "",
  province: "",
  canton: "",
  parish: "",
  regime: "",
  modality: "",
};

const PRACTICE_INSTITUTION_TYPES = INSTITUTION_TYPES.filter((type) => type !== "UNIVERSIDAD");
const UNIVERSITY_INSTITUTION_TYPES = ["UNIVERSIDAD"];
const DIRECTOR_PRACTICE_TYPES = ["ESCUELA", "COLEGIO"];
const UNIVERSITY_SUPPORTS = ["PUBLICO", "PRIVADO"];
const EDUCATION_LEVEL_OPTIONS = [
  { value: "EI", label: "Educación Inicial" },
  { value: "EGB", label: "Educación General Básica" },
  { value: "BGU", label: "Bachillerato" },
];

function buildInitialForm(type = "ESCUELA") {
  return {
    ...BASE_INITIAL_FORM,
    type,
  };
}

export function InstitutionsPage({ scope = "practice", embedded = false, onOpen } = {}) {
  const { token, roles } = useAuth();
  const confirm = useConfirm();
  const isAdmin = roles.includes("ROLE_ADMIN");
  const isUniversityScope = scope === "universities";
  const canManage = isAdmin || !isUniversityScope;
  const allowedTypes = useMemo(
    () => (isUniversityScope
      ? UNIVERSITY_INSTITUTION_TYPES
      : isAdmin ? PRACTICE_INSTITUTION_TYPES : DIRECTOR_PRACTICE_TYPES),
    [isUniversityScope, isAdmin]
  );
  const allowedSupports = isUniversityScope ? UNIVERSITY_SUPPORTS : INSTITUTION_SUPPORTS;
  const defaultType = allowedTypes[0] || "ESCUELA";
  const pageCopy = isUniversityScope
      ? {
        eyebrow: "Universidades",
        title: "Universidades",
        description: "Administra las universidades vinculadas al proceso de prácticas.",
        listLabel: "Universidades",
        formNoun: "universidad",
      }
    : {
        eyebrow: "Instituciones",
        title: "Instituciones de práctica",
        description: "Administra los centros donde los estudiantes realizaran sus prácticas.",
        listLabel: "Instituciones de práctica",
        formNoun: "institucion",
      };
  const [rows, setRows] = useState([]);
  const [logoFile, setLogoFile] = useState(null);
  const [agreementFile, setAgreementFile] = useState(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [form, setForm] = useState(() => buildInitialForm(defaultType));
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [editingId, setEditingId] = useState("");
  const [locationPrefilling, setLocationPrefilling] = useState(false);
  const locationPrefillRequest = useRef(0);
  const [activeView, setActiveView] = useState("list");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadRows = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const payload = await fetchAllPages(apiRequest,
        `/api/institutions/search${toQuery({ active: !isAdmin ? true : undefined, page: 0, size: 200 })}`,
        { token },
      );
      setRows(
        filterInactiveForNonAdmin(unwrapPage(payload), roles).filter((row) =>
          allowedTypes.includes(row.type)
        )
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [token, roles, isAdmin, allowedTypes]);

  useEffect(() => {
    locationPrefillRequest.current += 1;
    setLocationPrefilling(false);
    setRows([]);
    setForm(buildInitialForm(defaultType));
    setFilters(INITIAL_FILTERS);
    setEditingId("");
    setActiveView("list");
  }, [defaultType]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  function edit(row) {
    const requestId = ++locationPrefillRequest.current;
    setLocationPrefilling(false);
    setLogoFile(null);
    setAgreementFile(null);
    setRemoveLogo(false);
    setError("");
    setEditingId(row.id);
    setActiveView("form");
    setForm({
      ...buildInitialForm(defaultType),
      ...row,
      provinceId: row.provinceId || "",
      cantonId: row.cantonId || "",
      parishId: row.parishId || "",
      educationLevels: row.educationLevels || [],
    });

    const hasLocationName = row.province || row.canton || row.parish;
    const needsLocationIds = (row.province && !row.provinceId)
      || (row.canton && !row.cantonId)
      || (row.parish && !row.parishId);
    if (!hasLocationName || !needsLocationIds) return;

    setLocationPrefilling(true);
    void (async () => {
      try {
        const normalize = (value) => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLocaleLowerCase();
        let provinceId = row.provinceId ? Number(row.provinceId) : null;
        let cantonId = row.cantonId ? Number(row.cantonId) : null;
        let parishId = row.parishId ? Number(row.parishId) : null;

        if (!provinceId && !row.province && (row.canton || row.parish)) {
          throw new Error("El registro tiene cantón o parroquia, pero no incluye la provincia asociada.");
        }

        if (!provinceId && row.province) {
          const provinces = await fetchAllPages(apiRequest, "/api/locations/provinces", { token });
          provinceId = provinces.find((item) => normalize(item.name) === normalize(row.province))?.id;
          if (!provinceId) throw new Error(`La provincia guardada «${row.province}» no aparece en el catálogo.`);
        }
        if (!cantonId && row.canton && provinceId) {
          const cantons = await fetchAllPages(apiRequest, `/api/locations/provinces/${provinceId}/cantons`, { token });
          cantonId = cantons.find((item) => normalize(item.name) === normalize(row.canton))?.id;
          if (!cantonId) throw new Error(`El cantón guardado «${row.canton}» no aparece bajo la provincia «${row.province}».`);
        }
        if (!parishId && row.parish && cantonId) {
          const parishes = await fetchAllPages(apiRequest, `/api/locations/cantons/${cantonId}/parishes`, { token });
          parishId = parishes.find((item) => normalize(item.name) === normalize(row.parish))?.id;
          if (!parishId) throw new Error(`La parroquia guardada «${row.parish}» no aparece bajo el cantón «${row.canton}».`);
        }

        if (locationPrefillRequest.current === requestId) {
          setForm((current) => current.id === row.id
            ? { ...current, provinceId: provinceId || "", cantonId: cantonId || "", parishId: parishId || "" }
            : current);
        }
      } catch (prefillError) {
        if (locationPrefillRequest.current === requestId) {
          setError(`No se pudo asociar la ubicación guardada: ${prefillError.message} Puedes seleccionar nuevamente provincia, cantón y parroquia.`);
        }
      } finally {
        if (locationPrefillRequest.current === requestId) setLocationPrefilling(false);
      }
    })();
  }

  function reset() {
    locationPrefillRequest.current += 1;
    setLocationPrefilling(false);
    setLogoFile(null);
    setAgreementFile(null);
    setRemoveLogo(false);
    setEditingId("");
    setForm(buildInitialForm(defaultType));
    setActiveView("form");
  }

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    if (!editingId && isSchoolOrCollege(form.type) && !/^\d{2}[A-Z]\d{5}$/.test(form.code.trim())) {
      setError("El código AMIE debe tener 8 caracteres: dos números, una letra mayúscula y cinco números (por ejemplo, 11H00000).");
      setLoading(false);
      return;
    }

    try {
      const saved = await apiRequest(
        editingId ? `/api/institutions/${editingId}` : "/api/institutions",
        {
          method: editingId ? "PATCH" : "POST",
          token,
          body: entityImagePayload(cleanInstitutionPayload(form, Boolean(editingId)), logoFile),
        },
      );
      const savedId = editingId || saved.id;
      if (agreementFile && !isUniversityScope) {
        const document = new FormData(); document.append("file", agreementFile);
        await apiRequest(`/api/institutions/${savedId}/agreement-document`, { method: "PUT", token, body: document });
      }
      if (editingId && removeLogo && !logoFile) {
        await apiRequest(`/api/institutions/${editingId}/logo`, { method: "DELETE", token });
      }
      reset();
      await loadRows();
      setActiveView("list");
      setMessage(editingId ? "Institución actualizada" : "Institución creada");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  async function downloadAgreement() {
    if (!editingId) return;
    try {
      const blob = await apiBlob(`/api/institutions/${editingId}/agreement-document`, token);
      const url = URL.createObjectURL(blob); const link = document.createElement("a");
      link.href = url; link.download = form.agreementDocumentFilename || "convenio-institucional.pdf";
      link.click(); URL.revokeObjectURL(url);
    } catch (requestError) { setError(requestError.message || "No se pudo descargar el documento."); }
  }

  async function action(path, method = "PATCH", confirmation) {
    const accepted = await confirm(confirmation || {
      title: "Confirmar acción",
      description: "Esta acción modificara el estado de la institución seleccionada.",
      confirmLabel: "Confirmar",
      tone: "warning",
    });

    if (!accepted) {
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      await apiRequest(path, { method, token });
      await loadRows();
      setMessage("Acción ejecutada");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  const columns = [
    { key: "id", header: "ID" },
    { key: "code", header: "Código" },
    { key: "name", header: "Nombre", render: row => <div className="flex items-center gap-3"><EntityImage path={row.logoImageUrl} logo className="h-12 w-12 shrink-0 rounded-lg border border-line bg-panel p-1" /><span>{row.name}</span></div> },
    ...(!isUniversityScope ? [{ key: "type", header: "Tipo" }] : []),
    ...(isUniversityScope
      ? []
      : [
          {
            key: "schoolProfile",
            secondary: true,
            header: "Comunidad",
            render: (row) =>
              isSchoolOrCollege(row.type)
                ? `${row.teacherCount ?? 0} docentes / ${row.studentCount ?? 0} estudiantes`
                : "-",
          },
        ]),
    {
      key: "active",
      header: "Estado",
      render: (row) => <StatusBadge status={row.active} />,
    },
    ...(canManage || onOpen ? [{
      key: "actions",
      header: "Acciones",
      render: (row) => (
        <ActionMenu
          actions={[
            ...(onOpen ? [{ key: "open", label: isUniversityScope ? "Abrir facultades" : "Abrir grados", icon: BookOpen, section: "consult", onClick: () => onOpen(row) }] : []),
            ...(canManage ? [
            {
              key: "edit",
              label: "Editar",
              icon: Pencil,
              section: "manage",
              onClick: () => edit(row),
            },
            {
              key: row.active ? "disable" : "enable",
              label: row.active ? "Desactivar" : "Activar",
              icon: row.active ? Ban : CheckCircle2,
              section: "manage",
              onClick: () =>
                action(`/api/institutions/${row.id}/${row.active ? "disable" : "enable"}`, "PATCH", {
                  title: row.active ? "Desactivar institución" : "Activar institución",
                  description: row.active
                    ? "La institución dejara de estar disponible para nuevos procesos."
                    : "La institución volvera a estar disponible.",
                  details: row.name,
                  confirmLabel: row.active ? "Desactivar" : "Activar",
                  tone: row.active ? "danger" : "warning",
                }),
            },
            ] : []),
          ]}
        />
      ),
    }] : []),
  ];
  const showSchoolProfileFields = isSchoolOrCollege(form.type);
  const filterOptions = useMemo(
    () => ({
      provinces: buildSelectOptions(rows, (row) => row.province),
      cantons: buildSelectOptions(rows, (row) => row.canton),
      parishes: buildSelectOptions(rows, (row) => row.parish),
      regimes: buildSelectOptions(rows, (row) => row.regime),
      modalities: buildSelectOptions(rows, (row) => row.modality),
    }),
    [rows]
  );
  const filteredRows = useMemo(
    () => rows.filter((row) => filterInstitutionRow(row, filters)),
    [filters, rows]
  );
  const listLabelLower = pageCopy.listLabel.toLowerCase();

  return (
    <>
      {!embedded && (
        <PageHeader
          eyebrow={pageCopy.eyebrow}
          title={pageCopy.title}
          description={pageCopy.description}
        />
      )}

      {error && activeView !== "form" && <Alert tone="error">{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      <>
          <FilterPanel
            activeCount={countActiveFilters(filters, ["query"])}
            action={
              <div className="flex flex-wrap items-center gap-2">
                <SecondaryButton className="!w-auto" icon={RefreshCw} loading={loading} onClick={loadRows} type="button">
                  Actualizar
                </SecondaryButton>
                {canManage && <PrimaryButton
                  className="!w-auto"
                  icon={Plus}
                  onClick={() => {
                    setLogoFile(null);
                    setEditingId("");
                    setForm(buildInitialForm(defaultType));
                    setActiveView("form");
                  }}
                  type="button"
                >
                  Crear
                </PrimaryButton>}
              </div>
            }
            hasActiveFilters={countActiveFilters(filters) > 0}
            onClear={() => setFilters(INITIAL_FILTERS)}
            search={(
              <Field label="Buscar">
                <Input
                  placeholder="Nombre, código, correo o ubicación"
                  type="search"
                  value={filters.query}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      query: event.target.value,
                    }))
                  }
                />
              </Field>
            )}
            summary={`${filteredRows.length} de ${rows.length} ${listLabelLower}`}
            title={`Filtrar ${listLabelLower}`}
          >
              {allowedTypes.length > 1 && (
                <Field label="Tipo">
                  <Select
                    value={filters.type}
                    onChange={(event) =>
                      setFilters((current) => ({
                        ...current,
                        type: event.target.value,
                      }))
                    }
                  >
                    <option value="">Todos</option>
                    {allowedTypes.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}
              <Field label="Sostenimiento">
                <Select
                  value={filters.support}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      support: event.target.value,
                    }))
                  }
                >
                  <option value="">Todos</option>
                  {allowedSupports.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Estado">
                <Select
                  disabled={!isAdmin}
                  value={!isAdmin ? "true" : filters.active}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      active: event.target.value,
                    }))
                  }
                >
                  {isAdmin && <option value="">Todos</option>}
                  <option value="true">Activas</option>
                  {isAdmin && <option value="false">Inactivas</option>}
                </Select>
              </Field>
              <Field label="Convenio">
                <Select
                  value={filters.agreementActive}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      agreementActive: event.target.value,
                    }))
                  }
                >
                  <option value="">Todos</option>
                  <option value="true">Activo</option>
                  <option value="false">Inactivo</option>
                </Select>
              </Field>
              <Field label="Practicantes">
                <Select
                  value={filters.acceptsInterns}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      acceptsInterns: event.target.value,
                    }))
                  }
                >
                  <option value="">Todos</option>
                  <option value="true">Acepta</option>
                  <option value="false">No acepta</option>
                </Select>
              </Field>
              <Field label="Provincia">
                <Select
                  value={filters.province}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      province: event.target.value,
                    }))
                  }
                >
                  <option value="">Todas</option>
                  {filterOptions.provinces.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Cantón">
                <Select
                  value={filters.canton}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      canton: event.target.value,
                    }))
                  }
                >
                  <option value="">Todos</option>
                  {filterOptions.cantons.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </Field>
              {!isUniversityScope && (
                <Field label="Regimen">
                  <Select
                    value={filters.regime}
                    onChange={(event) =>
                      setFilters((current) => ({
                        ...current,
                        regime: event.target.value,
                      }))
                    }
                  >
                    <option value="">Todos</option>
                    {filterOptions.regimes.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}
              {!isUniversityScope && (
                <Field label="Modalidad">
                  <Select
                    value={filters.modality}
                    onChange={(event) =>
                      setFilters((current) => ({
                        ...current,
                        modality: event.target.value,
                      }))
                    }
                  >
                    <option value="">Todas</option>
                    {filterOptions.modalities.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}
          </FilterPanel>

          <SectionCard title={pageCopy.listLabel}>
            <DataTable columns={columns} loading={loading} rows={filteredRows} />
          </SectionCard>
        </>

      <Modal
        description="Edita la información en una ventana enfocada y regresa al listado al guardar."
        maxWidth="max-w-5xl"
        onClose={() => { locationPrefillRequest.current += 1; setLocationPrefilling(false); setActiveView("list"); }}
        open={canManage && activeView === "form"}
        title={editingId ? `Editar ${pageCopy.formNoun}` : `Crear ${pageCopy.formNoun}`}
      >
          {error && <Alert tone="error">{error}</Alert>}
          <form className="space-y-4" onSubmit={submit}>
            <EntityImagePicker key={editingId || "new"} label="Logotipo institucional opcional" file={logoFile} onChange={(file) => { setLogoFile(file); if (file) setRemoveLogo(false); }} currentPath={form.logoImageUrl} logo />
            {editingId && form.logoImageUrl && !logoFile && (
              <div className="-mt-2 space-y-2">
                <SecondaryButton
                  disabled={loading}
                  icon={removeLogo ? Undo2 : ImageOff}
                  onClick={() => setRemoveLogo((current) => !current)}
                  type="button"
                >
                  {removeLogo ? "Conservar logotipo" : "Quitar logotipo"}
                </SecondaryButton>
                {removeLogo && <p className="text-sm text-muted">Se quitará al guardar los cambios.</p>}
              </div>
            )}
            {!isUniversityScope && <section className="rounded-lg border border-line bg-panel-soft p-3">
              <h3 className="text-sm font-semibold text-heading">Convenio u oficio de apertura</h3>
              <p className="mb-3 mt-1 text-sm text-muted">Adjunta el documento oficial en PDF, si existe. Máximo 10 MB.</p>
              <Field label="Documento PDF">
                <FileInput accept="application/pdf,.pdf" onChange={event => setAgreementFile(event.target.files?.[0] || null)} />
              </Field>
              {form.hasAgreementDocument && <div className="mt-2 flex flex-wrap items-center gap-3"><p className="text-sm text-body">Documento actual: {form.agreementDocumentFilename || "PDF adjunto"}</p><SecondaryButton icon={Download} onClick={downloadAgreement} type="button">Descargar actual</SecondaryButton></div>}
            </section>}
            <div className="grid lg:grid-cols-2 gap-4">
              {[
                ["code", "Código"],
                ["name", "Nombre"],
                ["address", "Dirección"],
                ["phone", "Teléfono"],
                ["email", "Correo"],
                ["website", "Sitio web"],
              ]
                .map(([name, label]) => (
                <Field className="" key={name} label={label}
                  hint={name === "code" && isSchoolOrCollege(form.type)
                    ? "Código AMIE: 2 números, 1 letra mayúscula y 5 números (ejemplo: 11H00000)."
                    : undefined}>
                  <Input
                    value={form[name] || ""}
                    onChange={(event) => setField(name, event.target.value)}
                  />
                </Field>
              ))}
            </div>

            {!isUniversityScope && isSchoolOrCollege(form.type) && (
              <Field label="Niveles educativos" hint="Marca todos los niveles que ofrece la institución.">
                <div aria-label="Niveles educativos" className="grid gap-2 sm:grid-cols-3" role="group">
                  {EDUCATION_LEVEL_OPTIONS.map(({ value, label }) => {
                    const selected = (form.educationLevels || []).includes(value);

                    return (
                      <label
                        className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
                          selected
                            ? "border-accent bg-accent-soft text-heading"
                            : "border-line bg-panel text-body hover:border-line-strong dark:bg-surface"
                        }`}
                        key={value}
                      >
                        <input
                          checked={selected}
                          className="h-4 w-4 shrink-0 accent-accent focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-focus-soft"
                          onChange={(event) => {
                            const checked = event.target.checked;
                            setForm((current) => {
                              const levels = current.educationLevels || [];
                              const educationLevels = checked
                                ? [...new Set([...levels, value])]
                                : levels.filter((level) => level !== value);
                              return { ...current, educationLevels };
                            });
                          }}
                          type="checkbox"
                          value={value}
                        />
                        <span>{label}</span>
                      </label>
                    );
                  })}
                </div>
              </Field>
            )}

            <div className="grid lg:grid-cols-2 gap-4">
              <Field label="Tipo">
                <Select
                  disabled={allowedTypes.length === 1}
                  value={form.type || ""}
                  onChange={(event) => setField("type", event.target.value)}
                >
                  {allowedTypes.length > 1 && <option value="">Seleccionar</option>}
                  {allowedTypes.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Sostenimiento">
                <Select
                  value={form.support || ""}
                  onChange={(event) => setField("support", event.target.value)}
                >
                  <option value="">Seleccionar</option>
                  {allowedSupports.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            {!isUniversityScope && (
              <div className="grid lg:grid-cols-2 gap-4">
                <Field label="Convenio vigente" hint="Selecciona Sí solo si existe un convenio confirmado y vigente.">
                  <Select
                    value={form.agreementActive ? "true" : "false"}
                    onChange={(event) => setField("agreementActive", event.target.value === "true")}
                  >
                    <option value="false">No</option>
                    <option value="true">Sí, vigente</option>
                  </Select>
                </Field>
                <Field label="Acepta practicantes" hint="Selecciona Sí cuando el centro haya confirmado que recibirá practicantes.">
                  <Select
                    value={form.acceptsInterns ? "true" : "false"}
                    onChange={(event) => setField("acceptsInterns", event.target.value === "true")}
                  >
                    <option value="false">No confirmado / No</option>
                    <option value="true">Sí</option>
                  </Select>
                </Field>
              </div>
            )}

            <div className="grid lg:grid-cols-3 gap-4">
              <Field label="Provincia">
                <EntitySelect
                  disabled={locationPrefilling}
                  path={ENTITY_RELATIONS.provinceId.path}
                  placeholder={ENTITY_RELATIONS.provinceId.placeholder}
                  value={form.provinceId}
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      provinceId: value,
                      cantonId: "",
                      parishId: "",
                    }))
                  }
                />
              </Field>
              <Field label="Cantón">
                <EntitySelect
                  disabled={locationPrefilling || !form.provinceId}
                  path={
                    form.provinceId
                      ? `/api/locations/provinces/${form.provinceId}/cantons`
                      : ""
                  }
                  placeholder={
                    form.provinceId
                      ? "Seleccionar cantón"
                      : "Selecciona primero una provincia"
                  }
                  value={form.cantonId}
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      cantonId: value,
                      parishId: "",
                    }))
                  }
                />
              </Field>
              <Field label="Parroquia">
                <EntitySelect
                  disabled={locationPrefilling || !form.cantonId}
                  path={
                    form.cantonId
                      ? `/api/locations/cantons/${form.cantonId}/parishes`
                      : ""
                  }
                  placeholder={
                    form.cantonId
                      ? "Seleccionar parroquia"
                      : "Selecciona primero un cantón"
                  }
                  value={form.parishId}
                  onChange={(value) => setField("parishId", value)}
                />
              </Field>
            </div>
            {!isUniversityScope && (
              <div className="grid grid-cols-2 gap-4">
                <Field label="Regimen">
                  <Select
                    value={form.regime || ""}
                    onChange={(event) => setField("regime", event.target.value)}
                  >
                    <option value="">Seleccionar</option>
                    {SCHOOL_REGIMES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Modalidad">
                  <Select
                    value={form.modality || ""}
                    onChange={(event) => setField("modality", event.target.value)}
                  >
                    <option value="">Seleccionar</option>
                    {EDUCATION_MODALITIES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            )}

            {showSchoolProfileFields && (
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Docentes">
                  <Input
                    min="0"
                    type="number"
                    value={form.teacherCount ?? ""}
                    onChange={(event) =>
                      setField("teacherCount", event.target.value)
                    }
                  />
                </Field>
                <Field label="Estudiantes">
                  <Input
                    min="0"
                    type="number"
                    value={form.studentCount ?? ""}
                    onChange={(event) =>
                      setField("studentCount", event.target.value)
                    }
                  />
                </Field>
                <Field className="md:col-span-2" label="Mision">
                  <Textarea
                    value={form.mission || ""}
                    onChange={(event) =>
                      setField("mission", event.target.value)
                    }
                  />
                </Field>
                <Field className="md:col-span-2" label="Vision">
                  <Textarea
                    value={form.vision || ""}
                    onChange={(event) => setField("vision", event.target.value)}
                  />
                </Field>
                <Field
                  className="md:col-span-2"
                  label="Valores institucionales"
                >
                  <Textarea
                    value={form.institutionalValues || ""}
                    onChange={(event) =>
                      setField("institutionalValues", event.target.value)
                    }
                  />
                </Field>
              </div>
            )}
            <ActionBar>
              <PrimaryButton disabled={locationPrefilling} icon={editingId ? Save : Plus} loading={loading || locationPrefilling} type="submit">
                {editingId ? "Guardar" : "Crear"}
              </PrimaryButton>
              {editingId && (
                <SecondaryButton icon={Plus} onClick={reset} type="button">
                  Nuevo
                </SecondaryButton>
              )}
            </ActionBar>
          </form>
      </Modal>
    </>
  );
}

function cleanInstitutionPayload(form, editing) {
  const payload = {};
  const schoolProfileFields = [
    "teacherCount",
    "studentCount",
    "mission",
    "vision",
    "institutionalValues",
  ];

  Object.entries(form).forEach(([key, value]) => {
    if (!Object.prototype.hasOwnProperty.call(BASE_INITIAL_FORM, key)) {
      return;
    }

    if (!isSchoolOrCollege(form.type) && schoolProfileFields.includes(key)) {
      return;
    }

    if (key === "educationLevels") {
      const levels = Array.isArray(value) ? value : [];
      if (levels.length) {
        payload.educationLevels = levels;
      }
      return;
    }

    if (value === "" || value === null || value === undefined) {
      return;
    }

    if (key.endsWith("Id")) {
      payload[key] = Number(value);
      return;
    }

    if (key === "teacherCount" || key === "studentCount") {
      payload[key] = Number(value);
      return;
    }

    payload[key] = value;
  });

  if (editing) {
    delete payload.code;
  }

  return payload;
}

function isSchoolOrCollege(type) {
  return type === "ESCUELA" || type === "COLEGIO";
}

function filterInstitutionRow(row, filters) {
  if (!matchesOpenSearch([
    row.code,
    row.name,
    row.type,
    row.support,
    row.address,
    row.phone,
    row.email,
    row.website,
    row.province,
    row.canton,
    row.parish,
    row.regime,
    row.modality,
    row.mission,
    row.vision,
    row.institutionalValues,
  ], filters.query)) {
    return false;
  }

  if (filters.type && row.type !== filters.type) {
    return false;
  }

  if (filters.support && row.support !== filters.support) {
    return false;
  }

  if (filters.active && booleanSelectValue(row.active) !== filters.active) {
    return false;
  }

  if (filters.agreementActive && booleanSelectValue(row.agreementActive) !== filters.agreementActive) {
    return false;
  }

  if (filters.acceptsInterns && booleanSelectValue(row.acceptsInterns) !== filters.acceptsInterns) {
    return false;
  }

  if (filters.province && row.province !== filters.province) {
    return false;
  }

  if (filters.canton && row.canton !== filters.canton) {
    return false;
  }

  if (filters.parish && row.parish !== filters.parish) {
    return false;
  }

  if (filters.regime && row.regime !== filters.regime) {
    return false;
  }

  if (filters.modality && row.modality !== filters.modality) {
    return false;
  }

  return true;
}

function countActiveFilters(filters, excludeKeys = []) {
  return Object.entries(filters || {})
    .filter(([key]) => !excludeKeys.includes(key))
    .filter(([, value]) => String(value || "").trim())
    .length;
}
