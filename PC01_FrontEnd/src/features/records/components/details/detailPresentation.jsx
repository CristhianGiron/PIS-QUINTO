/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          detailPresentation.jsx
 * @fecha         2026-11-11 10:29:41
 * @nota          Implementa el componente detailPresentation de la interfaz del SGP.
 */

import { UserContent } from '../../../../components/ui/UserContent';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Lightbulb, MessageCircle, X } from 'lucide-react';

import { formatValue, labelFromKey } from "../../../../utils/format";
import { getApiBaseUrl } from "../../../../api/client";

export const feedbackInlineClass = 'rounded-lg border-l-[3px] border-accent bg-accent-soft p-3 dark:border-accent dark:bg-accent-soft';

export const feedbackMetaClass = 'mt-2 text-xs leading-5 text-accent-strong dark:text-accent-strong';

export function SectionFeedbackThread({ entries }) {
  return (
    <div className="mt-4 rounded-lg border-l-[3px] border-accent bg-success-soft p-3 dark:border-accent dark:bg-accent-soft">
      <h4 className="m-0 mb-2 text-xs font-semibold uppercase text-accent-strong dark:text-accent-strong">Retroalimentación de la sección</h4>
      <ol className="grid list-none gap-2 p-0 m-0">
        {entries.map((entry) => (
          <li className="border-t border-success/15 pt-2 first:border-t-0 first:pt-0 dark:border-accent/20" key={entry.id}>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold leading-5 text-success-strong dark:text-accent-strong">
              <span>{entry.meta ? formatFeedbackMeta(entry.meta) : 'Retroalimentación registrada'}</span>
              {entry.entryLabel && <span>{entry.entryLabel}</span>}
            </div>
            <p className="m-0 mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-body dark:text-heading"><UserContent>{entry.message}</UserContent></p>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function detailGroupDomId(group) {
  const primaryKey = group?.feedbackKeys?.[0] || group?.title || 'section';

  return detailSectionDomIdFromFeedbackKey(primaryKey);
}

export function detailSectionDomIdFromFeedbackKey(key) {
  return `detail-section-${normalizeDomId(feedbackSectionLabel(key))}`;
}

function normalizeDomId(value) {
  return String(value || 'documento')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}

export function feedbackSectionLabel(key) {
  if (!key) {
    return 'Documento';
  }

  const baseKey = key
    .replace(/Feedback$/i, '')
    .replace(/Suggestions$/i, 'Suggestions')
    .replace(/^(practice|institutional|director)/i, '');
  const normalizedKey = baseKey
    ? baseKey.charAt(0).toLowerCase() + baseKey.slice(1)
    : key;
  const labels = {
    accreditation: 'Acreditación',
    activities: 'Actividades',
    activity: 'Actividad',
    approval: 'Aprobación',
    antecedents: 'Antecedentes',
    conclusions: 'Conclusiones',
    feedback: 'Actividad',
    generalInfo: 'Datos generales',
    methodology: 'Metodología',
    objective: 'Objetivo',
    objectives: 'Objetivos',
    presentation: 'Presentación',
    recommendations: 'Recomendaciones',
    resources: 'Recursos',
    schedule: 'Cronograma',
    suggestions: 'Sugerencias',
  };

  return labels[normalizedKey] || labelFromKey(normalizedKey);
}

export function hasItems(value) {
  return Array.isArray(value) && value.length > 0;
}

export function resolveSectionFeedbackStatus(data, group) {
  const keys = sectionFeedbackKeys(group);

  if (keys.size === 0) {
    return null;
  }

  if (sectionHasVisibleFeedback(group) || feedbackItemsMatch(data.feedbackComments, keys)) {
    return {
      label: 'Observado',
      tone: 'observed',
    };
  }

  if (isApprovedDocument(data)) {
    return {
      label: 'Aprobado',
      tone: 'approved',
    };
  }

  if (feedbackItemsMatch(data.feedbackHistory, keys) && Number(data.reviewCycle || 0) > 1) {
    return {
      label: 'Corregido',
      tone: 'corrected',
    };
  }

  return {
    label: 'Sin retroalimentación',
    tone: 'idle',
  };
}

function sectionFeedbackKeys(group) {
  const keys = new Set(group.feedbackKeys || []);

  (group.items || []).forEach((item) => {
    if (item.feedback) {
      keys.add(item.key);
    }
  });

  (group.collections || []).forEach((collection) => {
    (collection.rows || []).forEach((row) => {
      Object.keys(row || {})
        .filter(isFeedbackKey)
        .forEach((key) => keys.add(key));
    });
  });

  return keys;
}

export function sectionHasVisibleFeedback(group) {
  return (group.items || []).some((item) => item.feedback && item.value);
}

function feedbackItemsMatch(items, keys) {
  return (items || []).some((item) => keys.has(item?.sectionKey));
}

export function buildSectionFeedbackThread(data, group) {
  const keys = sectionFeedbackKeys(group);

  if (keys.size === 0) {
    return [];
  }

  const feedbackItems = hasItems(data.feedbackHistory)
    ? data.feedbackHistory
    : data.feedbackComments || [];

  return feedbackItems
    .filter((item) => keys.has(item?.sectionKey) && item?.message)
    .map((item, index) => {
      const entryId = Number(item.entryId || 0);
      const sentAt = item.createdAt || item.updatedAt;

      return {
        id: `section-feedback-${item.id || index}-${item.sectionKey || 'general'}-${entryId}`,
        entryLabel: entryId > 0 ? `Registro: ${entryId}` : '',
        message: item.message,
        meta: compactFeedbackMeta({
          authorRole: item.authorRole,
          author: item.authorName || item.authorUsername,
          sentAt,
          reviewCycle: item.reviewCycle,
        }),
        sortAt: feedbackSortTime(sentAt),
      };
    })
    .sort((first, second) => first.sortAt - second.sortAt)
    .map(({ sortAt, ...entry }) => entry);
}

function feedbackSortTime(value) {
  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? Number.MAX_SAFE_INTEGER : date.getTime();
}

function isApprovedDocument(data) {
  return String(data.status || '').includes('APPROVED');
}

export function sectionStatusClass(tone) {
  switch (tone) {
    case 'approved':
      return 'bg-success-soft text-success-strong dark:bg-success-soft dark:text-success-strong';
    case 'corrected':
      return 'bg-info-soft text-info-strong dark:bg-info-soft dark:text-info-strong';
    case 'observed':
      return 'bg-warning-soft text-warning-strong dark:bg-warning-soft dark:text-warning-strong';
    default:
      return 'bg-panel-soft text-body dark:bg-surface-soft dark:text-ink';
  }
}

export function buildDetailGroups(data, moduleId, collections = []) {
  // Para agregar o quitar datos del detalle de documentos/reportes:
  // 1. isVisibleScalar decide si una propiedad se muestra u oculta globalmente.
  // 2. DETAIL_SECTIONS decide en qué bloque visual se agrupa cada propiedad.
  const scalarEntries = Object.entries(data)
    .filter(([key, value]) => isVisibleScalar(key, value))
    .map(([key, value]) => makeDetailItem(data, key, value, moduleId));
  const entriesByKey = new Map(scalarEntries.map((item) => [item.key, item]));
  const collectionsByKey = new Map(collections.map((collection) => [collection.key, collection]));
  const usedKeys = new Set();
  const sections = [];

  getModuleDetailSections(moduleId).forEach((section) => {
    const items = orderedSectionKeys(section)
      .map((key) => entriesByKey.get(key))
      .filter(Boolean);
    const sectionCollections = (section.collections || [])
      .map((key) => collectionsByKey.get(key))
      .filter(Boolean);
    items.forEach((item) => usedKeys.add(item.key));

    if (items.length > 0 || sectionCollections.length > 0) {
      sections.push({
        title: section.title,
        items,
        collections: sectionCollections,
        feedbackKeys: section.feedbackKeys || [],
      });
    }
  });

  DETAIL_SECTIONS.forEach((section) => {
    const items = scalarEntries.filter((item) => !usedKeys.has(item.key) && section.matches(item.key));
    items.forEach((item) => usedKeys.add(item.key));

    if (items.length > 0) {
      sections.push({
        title: section.title,
        items,
        feedbackKeys: items.filter((item) => item.feedback).map((item) => item.key),
      });
    }
  });

  const remainingItems = scalarEntries.filter((item) => !usedKeys.has(item.key));

  if (remainingItems.length > 0) {
    sections.push({
      title: 'Otros datos',
      items: remainingItems,
      feedbackKeys: remainingItems.filter((item) => item.feedback).map((item) => item.key),
    });
  }

  return sections;
}

function makeDetailItem(data, key, value, moduleId) {
  const feedback = isFeedbackKey(key);

  return {
    key,
    label: feedback ? feedbackLabel(key, moduleId) : labelFromKey(key),
    value: formatValue(value, key),
    feedback,
    feedbackMeta: feedback ? resolveFeedbackMeta(data, key, 0) : null,
  };
}

function orderedSectionKeys(section) {
  return [...(section.fields || []), ...(section.feedbackKeys || [])]
    .filter((key, index, keys) => keys.indexOf(key) === index);
}

const DETAIL_SECTIONS = [
  {
    title: 'Identificación',
    matches: (key) => /^(code|name|studentFullName|studentIdentification|studentEmail|studentPhone|email|phone)$/i.test(key),
  },
  {
    title: 'Paralelo y práctica',
    matches: (key) => /course|subject|academicPeriod|practiceType|developmentMode|curricularOrganizationUnit|integrativeKnowledgeProject|group/i.test(key),
  },
  {
    title: 'Institución',
    matches: (key) => /institution|educationalInstitution|teacherCount|studentCount|mission|vision|values|province|canton|parish|address/i.test(key),
  },
  {
    title: 'Retroalimentación',
    matches: (key) => isFeedbackKey(key),
  },
  {
    title: 'Objetivos',
    matches: (key) => !isFeedbackKey(key) && /objective/i.test(key),
  },
  {
    title: 'Contenido del documento',
    matches: (key) => !isFeedbackKey(key) && /presentation|antecedents|methodology|activities|resources|evidence|conclusion|recommendation|observation|note|description|summary|result/i.test(key),
  },
  {
    title: 'Estado y fechas',
    matches: (key) => /status|active|locked|approved|submitted|reviewed|reviewCycle|created|updated|date|At$/i.test(key),
  },
  {
    title: 'Metricas',
    matches: (key) => /capacity|minutes|time|hours|percentage|score|size|count|weekNumber/i.test(key),
  },
];

const COMMON_GENERAL_FIELDS = [
  'courseName',
  'studentFullName',
  'studentIdentification',
  'studentEmail',
  'studentPhone',
  'educationalInstitutionName',
  'educationalInstitutionCode',
  'educationalInstitutionAddress',
  'educationalInstitutionPhone',
  'educationalInstitutionEmail',
  'practiceType',
  'academicPeriod',
  'developmentMode',
];

const FINAL_FEEDBACK_SOURCES = [
  {
    prefix: 'practice',
    role: 'Tutor de prácticas',
    authorKey: 'practiceReviewedBy',
    atKey: 'practiceReviewedAt',
  },
  {
    prefix: 'institutional',
    role: 'Tutor institucional',
    authorKey: 'institutionalReviewedBy',
    atKey: 'institutionalReviewedAt',
  },
  {
    prefix: 'director',
    role: 'Director de prácticas',
    authorKey: 'directorReviewedBy',
    atKey: 'directorReviewedAt',
  },
];

const MODULE_DETAIL_SECTIONS = {
  'activity-plans': [
    detailSection('Datos generales', [
      ...COMMON_GENERAL_FIELDS,
      'curricularOrganizationUnit',
      'subjectDenomination',
      'integrativeKnowledgeProject',
      'teacherCount',
      'studentCount',
      'mission',
      'vision',
      'institutionalValues',
    ], ['generalInfoFeedback']),
    detailSection('Presentación', ['presentation'], ['presentationFeedback']),
    detailSection('Objetivos', ['generalObjective', 'specificObjective1', 'specificObjective2', 'specificObjective3'], ['objectivesFeedback']),
    detailSection('Actividades', [], ['activitiesFeedback'], ['activityWeeks']),
    detailSection('Cronograma', [], ['scheduleFeedback'], ['scheduleWeeks']),
    detailSection('Recursos', ['legalResources', 'humanResources', 'technologicalResources', 'physicalResources'], ['resourcesFeedback']),
    detailSection('Aprobación', [], ['approvalFeedback']),
  ],
  'practice-reports': [
    detailSection('Datos generales', COMMON_GENERAL_FIELDS, ['generalInfoFeedback']),
    detailSection('Presentación', ['presentation'], ['presentationFeedback']),
    detailSection('Objetivos', ['generalObjective', 'specificObjective1', 'specificObjective2', 'specificObjective3'], ['objectivesFeedback']),
    detailSection('Metodología', ['methodology'], ['methodologyFeedback']),
    detailSection('Actividades', [], ['activitiesFeedback'], ['activityWeeks']),
    detailSection('Conclusiones', ['conclusion1', 'conclusion2', 'conclusion3'], ['conclusionsFeedback']),
    detailSection('Recomendaciones', ['recommendation1', 'recommendation2', 'recommendation3'], ['recommendationsFeedback']),
    detailSection('Aprobación', [], ['approvalFeedback']),
  ],
  'final-reports': [
    detailSection('Datos generales', COMMON_GENERAL_FIELDS, finalFeedbackKeys('GeneralInfo')),
    detailSection('Antecedentes', ['antecedents'], finalFeedbackKeys('Antecedents')),
    detailSection('Objetivo', ['objective'], finalFeedbackKeys('Objective')),
    detailSection('Actividades', [], finalFeedbackKeys('Activities'), ['activityWeeks']),
    detailSection('Conclusiones', ['conclusion1', 'conclusion2', 'conclusion3'], finalFeedbackKeys('Conclusions')),
    detailSection('Recomendaciones', ['recommendation1', 'recommendation2', 'recommendation3'], finalFeedbackKeys('Recommendations')),
    detailSection('Aprobación', [], finalFeedbackKeys('Approval')),
  ],
  'completed-records': [
    detailSection('Datos generales', [...COMMON_GENERAL_FIELDS, 'deliveryDate'], ['generalInfoFeedback']),
    detailSection('Actividades', [], ['activitiesFeedback'], ['entries']),
      detailSection('Acreditación', ['totalMinutes', 'totalTime', 'deliveryDate'], ['accreditationFeedback']),
  ],
};

function detailSection(title, fields = [], feedbackKeys = [], collections = []) {
  return {
    title,
    fields,
    feedbackKeys,
    collections,
  };
}

function finalFeedbackKeys(sectionName) {
  return FINAL_FEEDBACK_SOURCES.map((source) => `${source.prefix}${sectionName}Feedback`);
}

function getModuleDetailSections(moduleId) {
  return MODULE_DETAIL_SECTIONS[moduleId] || [];
}

function isFeedbackKey(key) {
  return /feedback|suggestions/i.test(key);
}

function feedbackLabel(key) {
  if (/suggestions/i.test(key)) {
    return 'Sugerencias';
  }

  if (/recommendations/i.test(key)) {
    return 'Recomendaciones';
  }

  const source = finalFeedbackSource(key);

  if (source) {
    return `Retroalimentación - ${source.role}`;
  }

  return 'Retroalimentación';
}

function finalFeedbackSource(key) {
  return FINAL_FEEDBACK_SOURCES.find((source) =>
    key.startsWith(source.prefix) && key.endsWith('Feedback')
  );
}

function resolveFeedbackMeta(data, key, entryId = 0) {
  const comment = findFeedbackComment(data, key, entryId);

  if (comment) {
    return compactFeedbackMeta({
      authorRole: comment.authorRole,
      author: comment.authorName || comment.authorUsername,
      sentAt: comment.updatedAt || comment.createdAt,
      reviewCycle: comment.reviewCycle,
    });
  }

  const source = finalFeedbackSource(key);

  if (source) {
    return compactFeedbackMeta({
      authorRole: source.role,
      author: data[source.authorKey],
      sentAt: data[source.atKey],
      reviewCycle: data.reviewCycle,
    });
  }

  const genericSource = genericFeedbackSource(data);

  return compactFeedbackMeta({
    authorRole: genericSource.role,
    author: genericSource.author,
    sentAt: genericSource.sentAt,
    reviewCycle: data.reviewCycle,
  });
}

function findFeedbackComment(data, key, entryId = 0) {
  return (data.feedbackComments || []).find((comment) =>
    comment?.sectionKey === key && Number(comment?.entryId || 0) === Number(entryId || 0)
  );
}

function genericFeedbackSource(data) {
  const tutorAt = data.reviewedAt;
  const directorAt = data.directorReviewedAt;

  if (isAfter(directorAt, tutorAt)) {
    return {
      role: 'Director de prácticas',
      author: data.directorReviewedBy,
      sentAt: directorAt,
    };
  }

  if (data.reviewedBy || tutorAt) {
    return {
      role: 'Tutor de prácticas',
      author: data.reviewedBy,
      sentAt: tutorAt,
    };
  }

  if (data.directorReviewedBy || directorAt) {
    return {
      role: 'Director de prácticas',
      author: data.directorReviewedBy,
      sentAt: directorAt,
    };
  }

  return {
    role: 'Revisor',
    author: null,
    sentAt: null,
  };
}

function isAfter(firstValue, secondValue) {
  if (!firstValue) {
    return false;
  }

  if (!secondValue) {
    return true;
  }

  const firstDate = new Date(firstValue);
  const secondDate = new Date(secondValue);

  if (Number.isNaN(firstDate.getTime()) || Number.isNaN(secondDate.getTime())) {
    return false;
  }

  return firstDate.getTime() > secondDate.getTime();
}

function compactFeedbackMeta(meta) {
  return meta.authorRole || meta.author || meta.sentAt || meta.reviewCycle ? meta : null;
}

export function formatFeedbackMeta(meta) {
  const author = [meta.authorRole, meta.author].filter(Boolean).join(': ');
  const parts = [];

  if (author) {
    parts.push(`Por: ${author}`);
  }

  if (meta.sentAt) {
    parts.push(`Enviado: ${formatValue(meta.sentAt, 'reviewedAt')}`);
  }

  if (meta.reviewCycle) {
    parts.push(`Ciclo: ${meta.reviewCycle}`);
  }

  return parts.join(' | ');
}

function isVisibleScalar(key, value) {
  // Filtro global del detalle: si aquí devuelve false, el campo no aparece en ninguna sección.
  // Úsalo para ocultar datos técnicos como "deleted", ids internos o campos vacíos.
  // Cambio solicitado: los ids y usuarios técnicos no son relevantes para leer el documento.
  return !isTechnicalDocumentKey(key)
    && value !== undefined
    && value !== null
    && value !== ''
    && !Array.isArray(value)
    && typeof value !== 'object';
}

function isTechnicalDocumentKey(key) {
  return /^id$/i.test(key)
    || /Id$/i.test(key)
    || /^approval$/i.test(key)
    || /^(reviewedBy|directorReviewedBy|practiceReviewedBy|institutionalReviewedBy)$/i.test(key)
    || /username/i.test(key)
    || /deleted/i.test(key);
}

export function makeColumns(rows, parent, moduleId, token) {
  const keys = Array.from(
    new Set(rows.flatMap((row) => Object.keys(row || {}).filter((key) => !isTechnicalDocumentKey(key))))
  );
  const orderedKeys = orderCollectionKeys(keys);
  const feedbackKeys = orderedKeys.filter(isFeedbackKey);
  const regularKeys = orderedKeys.filter((key) => !isFeedbackKey(key));
  const regularLimit = feedbackKeys.length > 0 ? 5 : 6;
  const visibleKeys = [...regularKeys, ...feedbackKeys]
    .filter((key, index, values) => values.indexOf(key) === index);

  const preferredHost = regularKeys.find((key) => /developedActivities|activities|description|title|name/i.test(key));
  const noteHostKey = (preferredHost && regularKeys.indexOf(preferredHost) < regularLimit ? preferredHost : null)
    || regularKeys[0]
    || feedbackKeys[0];
  const columns = visibleKeys
    .filter((key) => !isFeedbackKey(key))
    .map((key) => ({
      key,
      secondary: regularKeys.indexOf(key) >= regularLimit,
      header: labelFromKey(key),
      ...collectionColumnSizing(key),
      render: (row) => (
        <div className="flex min-w-0 items-start gap-2">
          <div className="min-w-0 flex-1">{renderTableValue(row, key, parent, moduleId, token)}</div>
          {key === noteHostKey && <EntryNotes notes={feedbackKeys.map((noteKey) => ({ key: noteKey, label: feedbackLabel(noteKey), value: row[noteKey], meta: resolveFeedbackMeta(parent || {}, noteKey, row?.id || 0) }))} />}
        </div>
      ),
      renderFull: (row) => (
        <div className="space-y-3">
          <div>{renderTableValue(row, key, parent, moduleId, token, { fullText: true })}</div>
          {key === noteHostKey && feedbackKeys.map((noteKey) => row[noteKey] && (
            <div className="rounded-lg border border-line bg-panel-soft p-3" key={noteKey}>
              <p className="mb-1 text-xs font-semibold text-heading">{feedbackLabel(noteKey)}</p>
              {resolveFeedbackMeta(parent || {}, noteKey, row?.id || 0) && <p className="mb-2 text-xs text-muted">{formatFeedbackMeta(resolveFeedbackMeta(parent || {}, noteKey, row?.id || 0))}</p>}
              <p className="m-0 whitespace-pre-wrap break-words text-sm leading-6 text-body"><UserContent>{row[noteKey]}</UserContent></p>
            </div>
          ))}
        </div>
      ),
    }));

  if (columns.length === 0 && feedbackKeys.length > 0) {
    columns.push({
      key: 'observations',
      header: 'Registro',
      render: (row) => <EntryNotes notes={feedbackKeys.map((noteKey) => ({ key: noteKey, label: feedbackLabel(noteKey), value: row[noteKey], meta: resolveFeedbackMeta(parent || {}, noteKey, row?.id || 0) }))} />,
    });
  }

  return columns;
}

function collectionColumnSizing(key) {
  const normalized = key.toLowerCase();
  if (normalized === 'activitydate' || normalized === 'supervisiondate' || normalized === 'startdate') {
    return { width: '9rem', noWrap: true };
  }
  if (normalized === 'starttime' || normalized === 'endtime') {
    return { width: '6.75rem', noWrap: true };
  }
  if (normalized === 'totaltime' || normalized === 'totalminutes') {
    return { width: '7.25rem', noWrap: true };
  }
  if (normalized === 'developedactivities' || normalized === 'activities') {
    return { flexible: true };
  }
  return {};
}

const COLLECTION_KEY_PRIORITY = [
  'weekNumber',
  'activityDate',
  'supervisionDate',
  'startDate',
  'endDate',
  'startTime',
  'endTime',
  'totalTime',
  'developedActivities',
  'activities',
  'scheduledActivities',
  'supervisedActivities',
  'evidenceLink',
  'feedback',
  'suggestions',
];

function orderCollectionKeys(keys) {
  return [...keys].sort((firstKey, secondKey) => {
    const firstIndex = priorityIndex(firstKey, keys);
    const secondIndex = priorityIndex(secondKey, keys);

    return firstIndex - secondIndex;
  });
}

function priorityIndex(key, keys) {
  const index = COLLECTION_KEY_PRIORITY.indexOf(key);

  return index >= 0 ? index : COLLECTION_KEY_PRIORITY.length + keys.indexOf(key);
}

function renderTableValue(row, key, parent, moduleId, token, { fullText = false } = {}) {
  const value = formatValue(row[key], key);

  if (isExpandableTextKey(key) && row[key]) {
    if (fullText) {
      return <div className="whitespace-pre-wrap break-words"><UserContent>{value}</UserContent></div>;
    }
    return (
      <ExpandableText value={value} />
    );
  }

  if (key === 'evidenceLink' && row[key]) {
    return <EvidenceViewerLink url={row[key]} />;
  }

  if (!isFeedbackKey(key) || row[key] === undefined || row[key] === null || row[key] === '') {
    return value;
  }

  const meta = resolveFeedbackMeta(parent || {}, key, row?.id || 0);

  return (
    <div className="space-y-1">
      <div>{value}</div>
      {meta && <div className={feedbackMetaClass}>{formatFeedbackMeta(meta)}</div>}
    </div>
  );
}

function isExpandableTextKey(key) {
  return /activities|description|presentation|objective|methodology|antecedents|conclusion|recommendation|observation|notes|resources|summary|result/i.test(key)
    && !/evidence|feedback/i.test(key);
}

function anchorPopover(bounds, popoverHeight, preferredWidth) {
  const gutter = 12;
  const topbar = document.querySelector('.sgp-app-topbar')?.getBoundingClientRect();
  const safeTop = topbar && topbar.bottom > 0 && topbar.top <= gutter
    ? Math.max(gutter, topbar.bottom + 8)
    : gutter;
  const width = Math.min(preferredWidth, Math.max(1, window.innerWidth - gutter * 2));
  const below = Math.max(0, window.innerHeight - bounds.bottom - 8 - gutter);
  const above = Math.max(0, bounds.top - safeTop - 8);
  const viewportSpace = Math.max(90, window.innerHeight - safeTop - gutter);
  let top;
  let maxHeight;
  if (popoverHeight <= viewportSpace && below >= popoverHeight) {
    top = bounds.bottom + 8;
    maxHeight = popoverHeight;
  } else if (popoverHeight <= viewportSpace && above >= popoverHeight) {
    top = bounds.top - popoverHeight - 8;
    maxHeight = popoverHeight;
  } else if (popoverHeight <= viewportSpace) {
    maxHeight = popoverHeight;
    top = Math.max(safeTop, Math.min(bounds.top - Math.max(0, (popoverHeight - bounds.height) / 2), window.innerHeight - maxHeight - gutter));
  } else {
    top = safeTop;
    maxHeight = viewportSpace;
  }
  const left = Math.max(gutter, Math.min(bounds.left, window.innerWidth - width - gutter));
  return { top, left, maxHeight, scrollable: popoverHeight > viewportSpace };
}

function ExpandableText({ value }) {
  const [hasOverflow, setHasOverflow] = useState(false);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);
  const previewRef = useRef(null);
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  useEffect(() => {
    const element = previewRef.current;
    if (!element) return undefined;
    const measure = () => setHasOverflow(element.scrollHeight > element.clientHeight + 1);
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(element);
    return () => observer?.disconnect();
  }, [value]);

  useEffect(() => {
    if (!open) return undefined;
    const dismiss = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
      if (event.type === 'pointerdown' && !triggerRef.current?.contains(event.target) && !popoverRef.current?.contains(event.target)) setOpen(false);
      if (event.type === 'focusin' && !triggerRef.current?.contains(event.target) && !popoverRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('keydown', dismiss);
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('keydown', dismiss);
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [open]);

  const updatePosition = () => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const bounds = trigger.getBoundingClientRect();
    if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) {
      setOpen(false);
      return;
    }
    setPosition(anchorPopover(bounds, popoverRef.current?.scrollHeight || 320, 400));
  };

  useEffect(() => {
    if (!open) return undefined;
    const reposition = () => updatePosition();
    window.addEventListener('resize', reposition);
    document.addEventListener('scroll', reposition, true);
    return () => {
      window.removeEventListener('resize', reposition);
      document.removeEventListener('scroll', reposition, true);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (open) {
      updatePosition();
      popoverRef.current?.querySelector('button')?.focus({ preventScroll: true });
    }
  }, [open]);

  const showFullText = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    setPosition(anchorPopover(bounds, 320, 400));
    setOpen(true);
  };

  return (
    <div className="min-w-0">
      <div className="max-h-[4.5rem] min-w-0 overflow-hidden whitespace-pre-wrap break-words leading-6" ref={previewRef}>
        <UserContent>{value}</UserContent>
      </div>
      {hasOverflow && (
        <button
          aria-expanded={open}
          aria-haspopup="dialog"
          className="mt-0.5 inline-flex min-h-6 items-center text-sm font-semibold text-primary underline decoration-primary/50 underline-offset-2 hover:text-primary-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          onClick={(event) => (open ? setOpen(false) : showFullText(event))}
          ref={triggerRef}
          type="button"
        >
          Más
        </button>
      )}
      {open && position && createPortal(
        <div
          aria-label="Texto completo"
          className={`fixed z-[25] w-[min(25rem,calc(100vw-1.5rem))] ${position.scrollable ? 'overflow-y-auto' : 'overflow-y-visible'} rounded-xl border border-line bg-panel p-4 text-left shadow-xl`}
          ref={popoverRef}
          role="dialog"
          style={{ top: position.top, left: position.left, maxHeight: position.scrollable ? position.maxHeight : undefined }}
        >
          <div className="mb-2 flex items-center justify-between gap-3">
            <h4 className="m-0 text-sm font-semibold text-heading">Texto completo</h4>
            <button aria-label="Cerrar texto completo" className="rounded p-1 text-muted hover:bg-panel-soft hover:text-heading" onClick={() => { setOpen(false); triggerRef.current?.focus(); }} type="button"><X aria-hidden="true" size={17} /></button>
          </div>
          <p className="m-0 whitespace-pre-wrap break-words text-sm leading-6 text-body"><UserContent>{value}</UserContent></p>
        </div>,
        document.body,
      )}
    </div>
  );
}

function EntryNotes({ notes = [] }) {
  const [openKey, setOpenKey] = useState(null);
  const [position, setPosition] = useState(null);
  const triggersRef = useRef(null);
  const activeTriggerRef = useRef(null);
  const popoverRef = useRef(null);
  const messages = notes
    .filter((item) => typeof item.value === 'string' && item.value.trim())
    .map((item) => ({
      ...item,
      Icon: /suggestions|recommendations/i.test(item.key) ? Lightbulb : MessageCircle,
    }));

  useEffect(() => {
    if (!openKey) return undefined;
    const dismiss = (event) => {
      if (event.key === 'Escape') {
        setOpenKey(null);
        activeTriggerRef.current?.focus();
      }
      if (event.type === 'pointerdown' && !triggersRef.current?.contains(event.target) && !popoverRef.current?.contains(event.target)) setOpenKey(null);
      if (event.type === 'focusin' && !triggersRef.current?.contains(event.target) && !popoverRef.current?.contains(event.target)) setOpenKey(null);
    };
    document.addEventListener('keydown', dismiss);
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('keydown', dismiss);
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [openKey]);

  const updatePosition = () => {
    if (!activeTriggerRef.current) return;
    const bounds = activeTriggerRef.current.getBoundingClientRect();
    if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) {
      setOpenKey(null);
      return;
    }
    setPosition(anchorPopover(bounds, popoverRef.current?.scrollHeight || 220, 320));
  };

  useEffect(() => {
    if (!openKey) return undefined;
    const reposition = () => updatePosition();
    window.addEventListener('resize', reposition);
    document.addEventListener('scroll', reposition, true);
    return () => {
      window.removeEventListener('resize', reposition);
      document.removeEventListener('scroll', reposition, true);
    };
  }, [openKey]);

  useLayoutEffect(() => {
    if (openKey) {
      updatePosition();
      popoverRef.current?.querySelector('button')?.focus({ preventScroll: true });
    }
  }, [openKey]);

  if (!messages.length) return <span className="text-muted" aria-label="Sin recomendaciones">—</span>;

  const toggle = (event, key) => {
    if (openKey === key) {
      setOpenKey(null);
      return;
    }
    activeTriggerRef.current = event.currentTarget;
    setPosition(anchorPopover(event.currentTarget.getBoundingClientRect(), 220, 320));
    setOpenKey(key);
  };
  const active = messages.find((item) => item.key === openKey);

  return (
    <div className="inline-flex items-center gap-1" ref={triggersRef}>
      {messages.map(({ key, label, Icon }) => (
        <button
          aria-label={`Ver ${label.toLowerCase()}`}
          aria-expanded={openKey === key}
          className={`relative inline-flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-panel-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${openKey === key ? 'bg-panel-soft text-primary' : 'text-body'}`}
          key={key}
          onClick={(event) => toggle(event, key)}
          title={`Hay ${label.toLowerCase()}`}
          type="button"
        >
          <Icon aria-hidden="true" size={18} />
          <span aria-hidden="true" className="absolute right-1 top-1 h-2 w-2 rounded-full border border-panel bg-warning-strong" />
        </button>
      ))}
      {active && position && createPortal(
        <div
          className={`fixed z-[25] w-[min(20rem,calc(100vw-1.5rem))] ${position.scrollable ? 'overflow-y-auto' : 'overflow-y-visible'} rounded-xl border border-line bg-panel p-4 text-left shadow-xl`}
          ref={popoverRef}
          role="dialog"
          aria-label={active.label}
          style={{ top: position.top, left: position.left, maxHeight: position.scrollable ? position.maxHeight : undefined }}
        >
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-heading">
            <active.Icon aria-hidden="true" size={17} />
            {active.label}
            <button aria-label="Cerrar observación" className="ml-auto rounded p-1 text-muted hover:bg-panel-soft hover:text-heading" onClick={() => { setOpenKey(null); activeTriggerRef.current?.focus(); }} type="button"><X aria-hidden="true" size={16} /></button>
          </div>
          {active.meta && <p className="mb-2 text-xs text-muted">{formatFeedbackMeta(active.meta)}</p>}
          <ul className="m-0 list-disc space-y-2 pl-5 text-sm leading-5 text-body">
            {active.value.split(/\r?\n/).map((line, index) => line.trim() && <li key={`${index}-${line.slice(0, 24)}`}><UserContent>{line.trim()}</UserContent></li>)}
          </ul>
        </div>,
        document.body,
      )}
    </div>
  );
}

function EvidenceViewerLink({ url }) {
  const viewerLink = evidenceDisplayLink(url);

  return (
    <a
      className="break-all text-sm font-semibold text-primary hover:underline dark:text-accent-strong"
      href={viewerLink}
      rel="noreferrer"
      target="_blank"
    >
      {viewerLink}
    </a>
  );
}

function evidenceDisplayLink(url) {
  if (!url) {
    return '';
  }

  if (isPublicEvidenceUrl(url)) {
    return publicEvidenceUrl(url);
  }

  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  return `${window.location.origin}${window.location.pathname}#/evidence-viewer?src=${encodeURIComponent(url)}`;
}

function isPublicEvidenceUrl(url) {
  return String(url || '').includes('/api/public/practice-photos/');
}

function publicEvidenceUrl(path) {
  if (!path) {
    return '';
  }

  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const apiBase = getApiBaseUrl();

  if (/^https?:\/\//i.test(apiBase)) {
    return `${apiBase}${normalizedPath}`;
  }

  const { protocol, hostname, port, origin } = window.location;

  if ((hostname === 'localhost' || hostname === '127.0.0.1') && port === '3000') {
    return `${protocol}//${hostname}:8080${normalizedPath}`;
  }

  return `${origin}${apiBase}${normalizedPath}`;
}

