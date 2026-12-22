/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          DataInspector.jsx
 * @fecha         2026-11-11 10:29:41
 * @nota          Implementa el componente DataInspector de la interfaz del SGP.
 */

import { Badge } from '../../../components/ui/StatusBadge';
import { ActivityPlanScheduleMatrix, ActivityWeeksAcademicTable, isActivityPlanSchedule, isActivityWeeksCollection } from "./details/AcademicTables";
import { DataTable } from "../../../components/ui/DataTable";
import { DocumentApprovalStatus } from "./details/DocumentApprovalStatus";
import { DocumentTimeline, buildDocumentTimeline } from "./details/DocumentTimeline";
import { EmptyState } from "../../../components/ui/EmptyState";
import { SectionFeedbackThread, buildDetailGroups, buildSectionFeedbackThread, detailGroupDomId, feedbackInlineClass, feedbackMetaClass, formatFeedbackMeta, makeColumns, resolveSectionFeedbackStatus, sectionHasVisibleFeedback } from "./details/detailPresentation";
import { extractNestedCollections } from "../../../utils/format";
import { UserContent, isInterfaceValueKey } from '../../../components/ui/UserContent';
import { QuickDocumentPreview } from './details/QuickDocumentPreview';

export function DataInspector({ data, moduleId, token, emptyText }) {
  if (!data) {
    return <EmptyState text={emptyText || "Selecciona un documento para ver el detalle."} />;
  }

  const collections = extractNestedCollections(data)
    .filter((collection) => !['feedbackComments', 'feedbackHistory'].includes(collection.key));
  const timeline = buildDocumentTimeline(data, moduleId);
  const documentTitle = DOCUMENT_TITLES[moduleId];
  const groups = buildDetailGroups(data, moduleId, collections);
  const groupedCollectionKeys = new Set(
    groups.flatMap((group) => group.collections?.map((collection) => collection.key) || [])
  );
  const standaloneCollections = collections.filter((collection) => !groupedCollectionKeys.has(collection.key));

  if (documentTitle) {
    return (
      <div className="min-w-0 max-w-full">
        <QuickDocumentPreview data={data} moduleId={moduleId} groups={groups} standaloneCollections={standaloneCollections} />
      </div>
    );
  }

  return (
    <div className="min-w-0 max-w-full space-y-4">
      {timeline.length > 0 && <DocumentTimeline events={timeline} />}
      <DocumentApprovalStatus data={data} />

      {groups.length > 0 && (
        <div className="min-w-0 max-w-full space-y-4">
          {groups.map((group, groupIndex) => {
            const feedbackStatus = resolveSectionFeedbackStatus(data, group);
            const feedbackThread = buildSectionFeedbackThread(data, group);
            const showFeedbackThread = feedbackThread.length > 1
              || (feedbackThread.length === 1 && !sectionHasVisibleFeedback(group));

            return (
              <section
                className={documentTitle
                  ? "scroll-mt-24 mx-auto min-w-0 max-w-5xl border-b border-line-soft px-1 py-4 first:pt-0"
                  : "sgp-color-card scroll-mt-24 min-w-0 max-w-full rounded-lg border border-line bg-panel-soft p-3 dark:border-line dark:bg-surface-soft"}
                id={detailGroupDomId(group)}
                key={group.title}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className={documentTitle ? "flex min-w-0 items-baseline gap-3 font-serif text-lg font-bold uppercase tracking-wide text-slate-900" : "text-sm font-medium text-heading dark:text-heading"}>
                    {documentTitle && <span aria-hidden="true" className="shrink-0 font-sans text-xs font-semibold text-accent">{String(groupIndex + 1).padStart(2, '0')}</span>}
                    {group.title}
                  </h3>
                  {feedbackStatus && (
                    <Badge tone={feedbackStatus.tone}>
                      {feedbackStatus.label}
                    </Badge>
                  )}
                </div>
                {group.items.length > 0 && (
                  <dl className={documentTitle ? "mt-4 grid min-w-0 gap-x-8 gap-y-5 md:grid-cols-2" : "mt-3 space-y-2"}>
                    {group.items.map((item) => <DocumentField key={item.key} item={item} documentPreview={Boolean(documentTitle)} />)}
                  </dl>
                )}
                {group.collections?.map((collection) => (
                  <div className="mt-3 min-w-0 max-w-full" key={collection.key}>
                    <h4 className={documentTitle ? "mb-2 font-serif text-sm font-bold uppercase tracking-wide text-slate-900" : "text-xs font-semibold uppercase text-body dark:text-ink"}>{collection.title}</h4>
                    <div className="mt-2 min-w-0 max-w-full">
                      {isActivityWeeksCollection(collection.key) ? (
                        <ActivityWeeksAcademicTable weeks={collection.rows} />
                      ) : isActivityPlanSchedule(moduleId, collection.key) ? (
                        <ActivityPlanScheduleMatrix weeks={collection.rows} />
                      ) : (
                        <DataTable
                          columns={makeColumns(collection.rows, data, moduleId, token)}
                          emptyText="Aun no hay informacion agregada."
                          rows={collection.rows}
                        />
                      )}
                    </div>
                  </div>
                ))}
                {showFeedbackThread && <SectionFeedbackThread entries={feedbackThread} />}
              </section>
            );
          })}
        </div>
      )}

      {standaloneCollections.map((collection) => (
        <section className={documentTitle ? "mx-auto min-w-0 max-w-5xl border-b border-line-soft px-1 py-4" : "sgp-color-card min-w-0 max-w-full rounded-lg border border-line bg-panel p-3 dark:border-line dark:bg-surface"} key={collection.key}>
          <h3 className={documentTitle ? "font-serif text-lg font-bold uppercase tracking-wide text-heading" : "text-sm font-medium text-heading dark:text-heading"}>{collection.title}</h3>
          <div className="mt-3 min-w-0 max-w-full">
            {isActivityWeeksCollection(collection.key) ? (
              <ActivityWeeksAcademicTable weeks={collection.rows} />
            ) : isActivityPlanSchedule(moduleId, collection.key) ? (
              <ActivityPlanScheduleMatrix weeks={collection.rows} />
            ) : (
              <DataTable
                columns={makeColumns(collection.rows, data, moduleId, token)}
                emptyText="Aun no hay informacion agregada."
                rows={collection.rows}
              />
            )}
          </div>
        </section>
      ))}

    </div>
  );
}

const DOCUMENT_TITLES = {
  'practice-reports': 'L.1. Informe de actividades cumplidas',
  'activity-plans': 'L.2. Plan de actividades',
  'final-reports': 'L.3. Informe del tutor institucional',
  'activity-evaluations': 'L.4. Evaluación de actividades realizadas',
  'follow-up': 'L.5. Reporte de seguimiento de práctica preprofesional',
  'completed-records': 'L.6. Registro de las actividades cumplidas',
};

function DocumentField({ item, documentPreview }) {
  const longContent = /^(presentation|methodology|antecedents|objective|generalObjective|specificObjective\d|conclusion\d|recommendation\d|legalResources|humanResources|technologicalResources|physicalResources)$/i.test(item.key);
  const numbered = item.key.match(/^(specificObjective|conclusion|recommendation)(\d+)$/i);
  const content = isInterfaceValueKey(item.key) ? item.value : <UserContent>{item.value}</UserContent>;

  if (documentPreview && numbered) {
    return <div className="min-w-0 md:col-span-2">
      <dt className="sr-only">{item.label}</dt>
      <dd className="flex gap-3 font-serif text-[15px] leading-7 text-heading">
        <span aria-hidden="true" className="mt-1 inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-accent text-xs font-semibold">{numbered[2]}</span>
        <span className="min-w-0 whitespace-pre-wrap break-words">{content}</span>
      </dd>
      {item.feedbackMeta && <div className={feedbackMetaClass}>{formatFeedbackMeta(item.feedbackMeta)}</div>}
    </div>;
  }

  return <div className={`min-w-0 ${documentPreview && longContent ? 'md:col-span-2' : ''} ${item.feedback ? feedbackInlineClass : ''}`}>
    <dt className={documentPreview ? "mb-1 text-[11px] font-semibold uppercase tracking-wide text-body" : "min-w-0 break-words text-body dark:text-ink"}>{item.label}</dt>
    <dd className={documentPreview
      ? `min-w-0 whitespace-pre-wrap break-words text-heading ${longContent ? 'font-serif text-[15px] leading-7' : 'text-sm leading-6'}`
      : "min-w-0 whitespace-pre-wrap break-words font-medium text-heading dark:text-heading"}>
      <div className="min-w-0 break-words">{content}</div>
      {item.feedbackMeta && <div className={feedbackMetaClass}>{formatFeedbackMeta(item.feedbackMeta)}</div>}
    </dd>
  </div>;
}
export { DocumentApprovalStatus } from "./details/DocumentApprovalStatus";
export { ActivityPlanScheduleMatrix } from "./details/AcademicTables";
export { ActivityWeeksAcademicTable } from "./details/AcademicTables";
