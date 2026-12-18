/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          CatalogWorkflowPage.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Organiza la gestión de catálogos y sus relaciones en la interfaz.
 */

import { useEffect, useState } from 'react';
import { useAuth } from '../../auth/context/AuthContext';
import { apiRequest, unwrapPage } from '../../../api/client';
import { UNIVERSITY_CATALOG_RESOURCES, PRACTICE_CATALOG_RESOURCES } from '../../../config/resources';
import { setHashRoute } from '../../../utils/routes';
import { ResourceCrud } from '../components/ResourceCrud';
import { PageHeader } from '../../../components/ui/PageHeader';
import { SecondaryButton } from '../../../components/ui/ActionBar';
import { Alert } from '../../../components/ui/Alert';
import { WorkflowCard } from '../../../components/ui/WorkflowCard';
import { InstitutionsPage } from '../../institutions/pages/InstitutionsPage';
import { AcademicParallelManager } from '../components/AcademicParallelManager';

const same = (a, b) => a != null && b != null && String(a) === String(b);
export function scopedCatalogResource(resource, fixedValues, labels, openRecord, { parallelId } = {}) {
  fixedValues = Object.fromEntries(Object.entries(fixedValues).map(([key, value]) => [key, Number(value)]));
  const subjectParallelId = parallelId ?? fixedValues.gradeParallelId;
  return {
    ...resource, fixedValues, openRecord,
    columns: resource.columns.filter(column => !Object.entries({
      institutionId: ['institution', 'institutionName'], facultyId: ['faculty', 'facultyName'],
      careerId: ['career', 'careerName'], academicCycleId: ['academicCycle', 'academicCycleName'],
      courseId: ['course', 'courseName'],
      gradeId: ['grade', 'gradeName'], gradeParallelId: ['gradeParallel', 'gradeParallelName'],
    }).some(([key, columns]) => key in fixedValues && columns.includes(column.key))),
    rowFilter: row => {
      const inContext = (!resource.rowFilter || resource.rowFilter(row)) && Object.entries(fixedValues)
        .filter(([key]) => resource.id === 'careers' ? key === 'facultyId' : resource.id === 'academic-cycles' ? key === 'careerId' : resource.id === 'grade-parallels' ? key === 'gradeId' : resource.id === 'practice-subjects' ? ['gradeId', 'gradeParallelId'].includes(key) : resource.id === 'university-subjects' ? key === 'academicCycleId' : key === 'institutionId')
        .every(([key, value]) => same(row[key], value));
      const sharedOrSelectedParallel = resource.id !== 'practice-subjects'
        || !row.gradeParallelId
        || (subjectParallelId != null && same(row.gradeParallelId, subjectParallelId));
      return inContext && sharedOrSelectedParallel;
    },
    fields: resource.fields.map(field => Object.prototype.hasOwnProperty.call(fixedValues, field.name) ? { ...field, fixedLabel: labels[field.name] || String(fixedValues[field.name]) } : field),
  };
}

export function CatalogWorkflowPage({ kind, route = '' }) {
  const { token, roles, profile } = useAuth();
  const academic = kind === 'universities';
  const params = new URLSearchParams(route.split('?')[1] || '');
  const keys = academic ? ['institutionId', 'facultyId', 'careerId', 'academicCycleId', 'courseId'] : ['institutionId', 'gradeId', 'gradeParallelId'];
  const careerScopedDirector = academic && roles.includes('ROLE_DIRECTOR_PRACTICAS') && !roles.includes('ROLE_ADMIN');
  const routeIds = Object.fromEntries(keys.filter(key => params.get(key)).map(key => [key, params.get(key)]));
  const ids = careerScopedDirector
    ? Object.fromEntries(Object.entries({
      institutionId: profile?.academicInstitutionId,
      facultyId: profile?.facultyId,
      careerId: profile?.careerId,
      academicCycleId: params.get('academicCycleId'),
      courseId: params.get('courseId'),
    }).filter(([, value]) => value != null && value !== ''))
    : routeIds;
  const view = params.get('view') || '';
  const selectionKey = JSON.stringify(ids);
  const [loaded, setLoaded] = useState({ key: '', entities: {}, error: '', parallelCount: null, parallelCountError: '' });
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    const paths = { institutionId: 'institutions', facultyId: 'faculties', careerId: 'careers', academicCycleId: 'academic-cycles', courseId: 'courses', gradeId: 'grades', gradeParallelId: 'grade-parallels' };
    const selected = JSON.parse(selectionKey);
    async function load() {
      try {
        const [entityEntries, parallelResult] = await Promise.all([
          Promise.all(Object.entries(selected).map(async ([key, id]) => [key, await apiRequest(`/api/${paths[key]}/${encodeURIComponent(id)}`, { token })])),
          !academic && selected.gradeId
            ? apiRequest('/api/grade-parallels', { token }).then(payload => ({ payload })).catch(error => ({ error }))
            : Promise.resolve(null),
        ]);
        const entities = Object.fromEntries(entityEntries);
        const parallelRows = parallelResult?.payload ? unwrapPage(parallelResult.payload) : [];
        const parallelCount = parallelResult?.error
          ? null
          : parallelResult ? parallelRows.filter(row => same(row.gradeId, selected.gradeId) && row.active !== false).length : null;
        const parallelCountError = parallelResult?.error ? 'No se pudo verificar si el grado tiene paralelos. Actualiza la página para intentar de nuevo.' : '';
        const institution = entities.institutionId;
        if (institution && (academic ? institution.type !== 'UNIVERSIDAD' : !['ESCUELA', 'COLEGIO'].includes(institution.type))) throw new Error('La institución no corresponde a este espacio de trabajo.');
        const parents = academic ? { facultyId: 'institutionId', careerId: 'facultyId', academicCycleId: 'careerId', courseId: 'academicCycleId' } : { gradeId: 'institutionId', gradeParallelId: 'gradeId' };
        for (const [child, parent] of Object.entries(parents)) {
          if (entities[child] && (!entities[parent] || !same(entities[child][parent], selected[parent]))) throw new Error('Los registros seleccionados no pertenecen a la misma estructura.');
        }
        if (active) setLoaded({ key: selectionKey, entities, error: '', parallelCount, parallelCountError });
      } catch (e) { if (active) setLoaded({ key: selectionKey, entities: {}, error: e.message || 'No se pudo cargar la selección.', parallelCount: null, parallelCountError: '' }); }
    }
    load(); return () => { active = false; };
  }, [selectionKey, academic, token, retry]);
  function go(values = {}, nextView = '') {
    const query = new URLSearchParams({ ...values, ...(nextView ? { view: nextView } : {}) });
    setHashRoute(`${kind}${query.size ? `?${query}` : ''}`);
  }
  const rootTitle = academic ? 'Estructura académica' : 'Centros de prácticas';
  if (careerScopedDirector && !profile?.careerId) return <>
    <PageHeader title="Carrera pendiente de asignación" description="Tu cuenta de dirección de prácticas todavía no tiene una carrera vinculada." />
    <Alert tone="warning">Solicita a administración que asigne tu carrera. Cuando esté vinculada, aquí aparecerán directamente sus ciclos, paralelos y asignaturas.</Alert>
  </>;
  if (!Object.keys(ids).length) return <>
    <PageHeader title={rootTitle} description={academic ? 'Selecciona una universidad para explorar sus facultades, carreras y ciclos.' : 'Selecciona una escuela o colegio para organizar su estructura educativa.'} />
    <InstitutionsPage embedded scope={academic ? 'universities' : 'practice'} onOpen={row => go({ institutionId: row.id })} />
  </>;
  if (loaded.key !== selectionKey) return <><PageHeader title={rootTitle} /><p role="status">Cargando selección…</p></>;
  if (loaded.error) return <><PageHeader title="Selección no disponible" /><Alert tone="error">{loaded.error}</Alert><SecondaryButton onClick={() => go()}>Volver al listado</SecondaryButton><SecondaryButton onClick={() => setRetry(value => value + 1)}>Reintentar</SecondaryButton></>;
  const entities = loaded.entities;
  const labels = Object.fromEntries(Object.entries(entities).map(([key, entity]) => [key, entity.name || entity.code]));
  const canManage = roles.includes('ROLE_ADMIN');
  let resourceId, openRecord;
  if (academic) {
    if (!ids.facultyId) { resourceId = 'faculties'; openRecord = row => go({ ...ids, facultyId: row.id }); }
    else if (!ids.careerId) { resourceId = 'careers'; openRecord = row => go({ ...ids, careerId: row.id }); }
    else if (view === 'subjects') resourceId = 'university-subjects';
    else if (!ids.academicCycleId) { resourceId = 'academic-cycles'; openRecord = row => go({ ...ids, academicCycleId: row.id }); }
  } else if (canManage) {
    if (!ids.gradeId) { resourceId = 'grades'; openRecord = row => go({ ...ids, gradeId: row.id }); }
    else if (view === 'subjects' || ids.gradeParallelId) resourceId = 'practice-subjects';
    else if (view === 'parallels') { resourceId = 'grade-parallels'; openRecord = row => go({ ...ids, gradeParallelId: row.id }); }
  }
  const baseResource = [...UNIVERSITY_CATALOG_RESOURCES, ...PRACTICE_CATALOG_RESOURCES].find(item => item.id === resourceId);
  const subjectListTitle = academic
    ? `Asignaturas · ${labels.academicCycleId || 'ciclo seleccionado'}`
    : ids.gradeParallelId
    ? `Asignaturas de ${labels.gradeParallel || 'este paralelo'}`
    : `Asignaturas de ${labels.grade || 'este grado'}`;
  const viewResource = ['practice-subjects', 'university-subjects'].includes(resourceId) && baseResource
    ? { ...baseResource, title: subjectListTitle }
    : baseResource;
  const resourceContext = ['practice-subjects', 'university-subjects'].includes(resourceId)
    ? Object.fromEntries(Object.entries(ids).filter(([key]) => key !== (resourceId === 'practice-subjects' ? 'gradeParallelId' : 'courseId')))
    : ids;
  const resource = viewResource
    ? scopedCatalogResource(viewResource, resourceContext, labels, openRecord, { parallelId: ids.gradeParallelId })
    : null;
  const resourceDescription = resourceId === 'practice-subjects'
    ? ids.gradeParallelId
      ? 'Esta lista incluye las asignaturas de este paralelo y las compartidas por todo el grado. Las nuevas asignaturas se aplicarán a todos los paralelos.'
      : 'Configura aquí las asignaturas una sola vez; se compartirán automáticamente con todos los paralelos del grado.'
      : resourceId === 'university-subjects'
        ? `Se configuran una sola vez para ${labels.academicCycleId} y están disponibles en todos sus paralelos${ids.courseId ? `, incluido ${labels.courseId}` : ''}.`
        : resource ? `${resource.title} de esta selección. Los nuevos registros conservarán este contexto.`
      : academic ? 'Elige qué necesitas consultar o gestionar dentro de esta carrera.' : 'Elige cómo organizar el grado seleccionado.';
  return <>
    <nav aria-label="Ruta de administración" className="flex flex-wrap gap-2 text-sm text-body"><button className="text-primary underline" onClick={() => go()}>{rootTitle}</button>{(careerScopedDirector ? ['careerId', 'academicCycleId'] : keys.filter(key => key !== 'courseId')).filter(key => ids[key]).map((key, index) => <span key={key}> / <button className="text-primary underline" onClick={() => careerScopedDirector ? go({}, 'cycles') : go(Object.fromEntries(keys.slice(0, index + 1).filter(k => ids[k] && k !== 'courseId').map(k => [k, ids[k]])), key === 'careerId' ? 'cycles' : '')} translate="no">{labels[key]}</button></span>)}{academic && !ids.academicCycleId && resourceId === 'academic-cycles' && <><span aria-hidden="true">/</span><span aria-current="page">Ciclos</span></>}{academic && ids.academicCycleId && <>{view === 'parallels' && <><span aria-hidden="true">/</span><span aria-current="page">Paralelos</span></>}{view === 'subjects' && <><span aria-hidden="true">/</span>{ids.courseId && <><button className="text-primary underline" onClick={() => go({ academicCycleId: ids.academicCycleId }, 'parallels')}>Paralelos</button><span aria-hidden="true">/</span><span translate="no">{labels.courseId}</span><span aria-hidden="true">/</span></>}<span aria-current="page">Asignaturas</span></>}{!view && <><span aria-hidden="true">/</span><span aria-current="page">Gestión del ciclo</span></>}</>}</nav>
    <PageHeader contentTitle title={resourceId === 'practice-subjects' || resourceId === 'academic-cycles' ? resource.title : resourceId === 'university-subjects' ? subjectListTitle : academic && ids.academicCycleId ? view === 'parallels' ? 'Paralelos' : view === 'subjects' ? subjectListTitle : 'Gestión del ciclo' : labels[keys.filter(key => ids[key] && key !== 'courseId').at(-1)]} description={resourceId === 'university-subjects' ? resourceDescription : academic && ids.academicCycleId ? view === 'parallels' ? `Gestiona los paralelos y sus estudiantes dentro de ${labels.academicCycleId}.` : view === 'subjects' ? resourceDescription : `Elige cómo gestionar ${labels.academicCycleId}.` : resourceDescription} />
    {academic && ids.academicCycleId && view === 'parallels' ? <AcademicParallelManager key={ids.academicCycleId} academicCycleId={ids.academicCycleId} cycleName={labels.academicCycleId} careerId={ids.careerId} institutionId={ids.institutionId} onOpenSubjects={row => go({ ...ids, courseId: row.id }, 'subjects')} /> : resource ? <>
    <ResourceCrud
      key={`${resource.id}/${selectionKey}`}
      resource={resource}
      createDisabled={resourceId === 'practice-subjects' && (loaded.parallelCount === 0 || Boolean(loaded.parallelCountError))}
      createDisabledReason={loaded.parallelCountError || 'Crea primero al menos un paralelo para este grado.'}
    />
    </> : <div className="grid gap-4 md:grid-cols-2">
      {academic && ids.academicCycleId ? <>
        <WorkflowCard title="Paralelos" description="Crea paralelos, organiza sus estudiantes y consulta sus asignaturas." onClick={() => go(ids, 'parallels')} />
        <WorkflowCard title="Asignaturas" description="Configura una sola lista para el ciclo; estará disponible en todos sus paralelos." onClick={() => go(ids, 'subjects')} />
      </> : academic ? <WorkflowCard title="Ciclos" description="Abre un ciclo para gestionar sus paralelos y asignaturas." onClick={() => go(ids, 'cycles')} /> : canManage ? <>
        <WorkflowCard title="Paralelos del grado" description="Administra sus paralelos. Las asignaturas se configuran una vez para todo el grado." onClick={() => go(ids, 'parallels')} />
        <WorkflowCard title="Asignaturas del grado" description="Configura una lista compartida automáticamente por todos sus paralelos." onClick={() => go(ids, 'subjects')} />
      </> : <p className="text-sm text-body">La configuración de grados y asignaturas corresponde a administración. Puedes gestionar los datos del centro desde su listado.</p>}
    </div>}
  </>;
}
