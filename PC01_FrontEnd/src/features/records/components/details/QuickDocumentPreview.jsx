import { UserContent } from '../../../../components/ui/UserContent';
import { ActivityPlanScheduleMatrix } from './AcademicTables';

const CONTENT_FIELDS = {
  'practice-reports': ['presentation', 'generalObjective', 'specificObjective1', 'specificObjective2', 'specificObjective3', 'methodology', 'conclusion1', 'conclusion2', 'conclusion3', 'recommendation1', 'recommendation2', 'recommendation3'],
  'activity-plans': ['presentation', 'curricularOrganizationUnit', 'subjectDenomination', 'integrativeKnowledgeProject', 'teacherCount', 'studentCount', 'mission', 'vision', 'institutionalValues', 'generalObjective', 'specificObjective1', 'specificObjective2', 'specificObjective3', 'legalResources', 'humanResources', 'technologicalResources', 'physicalResources'],
  'final-reports': ['antecedents', 'objective', 'conclusion1', 'conclusion2', 'conclusion3', 'recommendation1', 'recommendation2', 'recommendation3'],
};

const CONTEXT_FIELDS = new Set([
  'courseName', 'studentFullName', 'educationalInstitutionName', 'academicPeriod',
  'practiceType', 'developmentMode', 'subjectDenomination',
]);

export function QuickDocumentPreview({ data, moduleId, groups, standaloneCollections }) {
  if (moduleId === 'activity-evaluations') return <EvaluationQuickPreview data={data} />;
  if (moduleId === 'follow-up') return <SessionsQuickPreview data={data} />;
  if (moduleId === 'completed-records') return <EntriesQuickPreview data={data} />;

  const fields = new Set(CONTENT_FIELDS[moduleId] || []);
  const allItems = groups.flatMap((group) => group.items);
  const contextItems = allItems.filter((item) => CONTEXT_FIELDS.has(item.key) && hasValue(item.value));
  const visibleGroups = groups.map((group) => ({
    ...group,
    items: group.items.filter((item) => fields.has(item.key) && !CONTEXT_FIELDS.has(item.key)),
    collections: (group.collections || []).filter((collection) => ['activityWeeks', 'scheduleWeeks'].includes(collection.key)),
  })).filter((group) => group.items.length || group.collections.length);
  const visibleStandalone = standaloneCollections.filter((collection) => ['activityWeeks', 'scheduleWeeks'].includes(collection.key));

  return <QuickShell>
    {contextItems.length > 0 && <DocumentContext items={contextItems} />}
    {visibleGroups.length || visibleStandalone.length ? <div className="space-y-4">
      {visibleGroups.map((group, index) => <QuickSection index={index + 1} key={group.title} title={group.title} items={group.items} collections={group.collections} />)}
      {visibleStandalone.map((collection) => collection.key === 'scheduleWeeks'
        ? <ActivityPlanScheduleMatrix key={collection.key} weeks={collection.rows} />
        : <QuickCollection key={collection.key} collection={collection} />)}
    </div> : <EmptyPreview />}
  </QuickShell>;
}

function EvaluationQuickPreview({ data }) {
  const aspects = Array.isArray(data.aspects) ? data.aspects : [];
  const general = aspects.filter((item) => String(item.aspectType).toUpperCase() === 'GENERAL');
  const specific = aspects.filter((item) => String(item.aspectType).toUpperCase() === 'ESPECIFICO');
  return <QuickShell>
    <DocumentContext items={contextFromData(data)} />
    <div className="grid gap-3 sm:grid-cols-2">
      <RatingGroup title="Aspectos generales" rows={general} />
      <RatingGroup title="Aspectos específicos" rows={specific} />
    </div>
    <div className="mt-3 flex flex-wrap gap-2 text-sm">
      <Metric label="Horas cumplidas" value={data.hoursCompleted} suffix=" h" />
      <Metric label="Actividades completadas" value={data.activitiesCompletionPercentage} suffix="%" />
      <Metric label="Evaluación" value={dateText(data.evaluationDate)} />
    </div>
  </QuickShell>;
}

function RatingGroup({ title, rows }) {
  return <section className="sgp-color-card overflow-hidden rounded-lg border border-line bg-panel-soft">
    <DocumentSectionHeading title={title} />
    {rows.length ? <ol className="divide-y divide-line-soft">{rows.map((row, index) => <li className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-start gap-2 px-3 py-2" key={row.id || index}>
      <span className="pt-0.5 text-xs text-muted">{index + 1}.</span>
      <span className="min-w-0 text-sm leading-5 text-body"><UserContent>{row.item || 'Aspecto sin descripción'}</UserContent></span>
      <span className="shrink-0 rounded-md border border-line bg-panel px-2 py-0.5 text-[11px] font-semibold text-heading">{row.level || 'Sin marcar'}</span>
    </li>)}</ol> : <p className="px-3 py-2 text-sm text-muted">Sin aspectos.</p>}
  </section>;
}

function SessionsQuickPreview({ data }) {
  const rows = Array.isArray(data.sessions) ? data.sessions : [];
  return <QuickShell>
    <DocumentContext items={contextFromData(data)} />
    {rows.length ? <DocumentTable headers={['Visita', 'Fecha y horario', 'Actividades supervisadas', 'Observaciones']} widths={['8%', '20%', '48%', '24%']} rows={rows.map((row, index) => [
      <strong>{index + 1}</strong>,
      <span>{dateText(row.supervisionDate)}<br />{row.startTime || '—'}–{row.endTime || '—'}<br />{row.totalTime || minutesText(row.totalMinutes)}</span>,
      <UserContent>{row.supervisedActivities || '—'}</UserContent>,
      <UserContent>{row.observations || '—'}</UserContent>,
    ])} /> : <EmptyPreview />}
  </QuickShell>;
}

function EntriesQuickPreview({ data }) {
  const rows = Array.isArray(data.entries) ? data.entries : [];
  return <QuickShell>
    <DocumentContext items={contextFromData(data)} />
    {rows.length ? <DocumentTable headers={['Fecha', 'Horario', 'Actividades desarrolladas', 'Evidencia']} widths={['14%', '16%', '52%', '18%']} rows={rows.map((row) => [
      dateText(row.activityDate),
      <span>{row.startTime || '—'}–{row.endTime || '—'}<br />{row.totalTime || minutesText(row.totalMinutes)}</span>,
      <UserContent>{row.developedActivities || '—'}</UserContent>,
      row.evidenceLink ? <a className="font-semibold text-accent underline" href={row.evidenceLink} rel="noreferrer" target="_blank">Abrir evidencia</a> : '—',
    ])} /> : <EmptyPreview />}
    <div className="flex flex-wrap gap-2 text-sm"><Metric label="Tiempo total" value={data.totalTime || minutesText(data.totalMinutes)} /><Metric label="Fecha de entrega" value={dateText(data.deliveryDate)} /></div>
  </QuickShell>;
}

function QuickShell({ children }) {
  return <article className="sgp-color-card mx-auto min-w-0 max-w-5xl overflow-hidden rounded-[var(--sgp-radius-surface)] border border-line bg-panel text-heading shadow-card">
    <div className="space-y-4 p-4 sm:p-6">{children}</div>
  </article>;
}

function DocumentContext({ items }) {
  if (!items?.length) return null;
  return <dl className="grid gap-x-5 gap-y-2 border-y-2 border-slate-700/70 bg-panel-soft px-3 py-3 sm:grid-cols-2">
    {items.map((item) => <div className="min-w-0" key={item.key}>
      <dt className="text-[10px] font-bold uppercase tracking-wide text-muted">{item.label}</dt>
      <dd className="mt-0.5 break-words font-serif text-sm leading-5 text-heading"><UserContent>{item.value}</UserContent></dd>
    </div>)}
  </dl>;
}

function QuickSection({ index, title, items, collections }) {
  const scheduleOnly = items.length === 0 && collections.length === 1 && collections[0].key === 'scheduleWeeks';
  return <section className="min-w-0">
    {!scheduleOnly && <DocumentSectionHeading index={index} title={title} />}
    {items.length > 0 && <dl className="grid gap-x-5 gap-y-3 px-1 sm:grid-cols-2">{items.map((item) => {
      const numbered = item.key.match(/^(specificObjective|conclusion|recommendation)(\d+)$/i);
      return <div className={`min-w-0 ${numbered ? 'flex gap-3 sm:col-span-2' : ''}`} key={item.key}>
        {numbered && <span aria-hidden="true" className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-slate-400 font-serif text-xs">{numbered[2]}</span>}
        <div className="min-w-0">
          {!numbered && <dt className="text-[10px] font-bold uppercase tracking-wide text-muted">{item.label}</dt>}
          <dd className="m-0 whitespace-pre-wrap break-words font-serif text-[14px] leading-6 text-heading"><UserContent>{item.value}</UserContent></dd>
        </div>
      </div>;
    })}</dl>}
    {collections.map((collection) => collection.key === 'scheduleWeeks'
      ? <ActivityPlanScheduleMatrix key={collection.key} weeks={collection.rows} />
      : <QuickCollection collection={collection} key={collection.key} showTitle={false} />)}
  </section>;
}

function QuickCollection({ collection, showTitle = true }) {
  const rows = Array.isArray(collection.rows) ? collection.rows : [];
  return <div className={showTitle ? 'mt-4 border-t border-line pt-3' : 'mt-2'}>{showTitle && <DocumentSectionHeading title={collection.title} />}
    {rows.length ? <ol className="space-y-2">{rows.map((row, index) => <WeekBlock key={row.id || `${row.weekNumber || index}-${index}`} row={row} index={index} />)}</ol> : <p className="mt-1 text-sm text-slate-500">Aún no hay contenido.</p>}
  </div>;
}

function WeekBlock({ row, index }) {
  const activities = splitWeekActivities(row.activities);
  return <li className="sgp-color-card overflow-hidden border border-slate-400/70 bg-panel">
    <div className="grid gap-x-3 gap-y-1 border-b border-slate-400/70 bg-panel-soft px-3 py-2 sm:grid-cols-[8rem_minmax(0,1fr)]">
      <strong className="font-serif text-xs font-bold uppercase tracking-wide text-heading">Semana {String(row.weekNumber || index + 1).padStart(2, '0')}</strong>
      <span className="text-xs font-semibold uppercase text-body">{dateRange(row.startDate, row.endDate)}</span>
    </div>
    <div className="grid gap-x-3 px-3 py-3 sm:grid-cols-[8rem_minmax(0,1fr)]">
      <strong className="font-serif text-xs font-medium uppercase text-body">Actividades</strong>
      {activities.length ? <ul className="m-0 list-disc space-y-1 pl-5 font-serif text-sm leading-6 text-heading">{activities.map((activity, activityIndex) => <li className="pl-1" key={activityIndex}><UserContent>{activity}</UserContent></li>)}</ul> : <p className="m-0 text-sm italic text-muted">Sin actividades ingresadas.</p>}
    </div>
  </li>;
}

function splitWeekActivities(value) {
  const source = Array.isArray(value) ? value.join('\n') : String(value || '');
  return source.split(/\n|;/).map((item) => item.trim()).filter(Boolean);
}

function DocumentTable({ headers, widths, rows }) {
  return <div className="overflow-hidden border border-slate-400/70">
    <div className="overflow-x-auto">
      <table className="w-full min-w-[42rem] table-fixed border-collapse text-left font-serif text-[13px] leading-5 text-heading">
        <colgroup>{widths.map((width, index) => <col key={index} style={{ width }} />)}</colgroup>
        <thead><tr className="bg-panel-soft">{headers.map((header) => <th className="border border-slate-400/70 px-2.5 py-2 text-[10px] font-bold uppercase tracking-wide" key={header}>{header}</th>)}</tr></thead>
        <tbody>{rows.map((row, index) => <tr className="align-top even:bg-panel-soft/60" key={index}>{row.map((cell, cellIndex) => <td className="whitespace-pre-wrap break-words border border-slate-300 px-2.5 py-2.5" key={cellIndex}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
  </div>;
}

function contextFromData(data) {
  return [
    ['courseName', 'Paralelo'], ['studentFullName', 'Estudiante'],
    ['educationalInstitutionName', 'Institución'], ['academicPeriod', 'Período académico'],
    ['practiceType', 'Tipo de práctica'], ['developmentMode', 'Modalidad'],
  ].filter(([key]) => hasValue(data?.[key])).map(([key, label]) => ({ key, label, value: data[key] }));
}

function hasValue(value) { return value !== undefined && value !== null && String(value).trim() !== ''; }

function dateRange(start, end) {
  if (!start && !end) return 'Fechas por definir';
  const format = (value) => {
    const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
    return Number.isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat('es-EC', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
  };
  if (!start) return `Hasta ${format(end)}`;
  if (!end || start === end) return format(start);
  return `${format(start)} – ${format(end)}`;
}

function Metric({ label, value, suffix = '' }) { return <div className="rounded-md border border-line bg-panel-soft px-3 py-2"><span className="block text-[11px] text-muted">{label}</span><strong className="text-sm text-heading">{value == null || value === '' ? '—' : `${value}${suffix}`}</strong></div>; }
function EmptyPreview() { return <p className="rounded-lg border border-line bg-panel-soft px-3 py-4 text-sm text-muted">Todavía no hay contenido ingresado en este documento.</p>; }
function DocumentSectionHeading({ index, title }) { return <h3 className="mb-2 flex items-center gap-2 border-b border-line pb-1.5 text-sm font-semibold text-heading"><span aria-hidden="true" className="font-mono text-xs text-accent">{index ? String(index).padStart(2, '0') : '•'}</span>{title}</h3>; }
function dateText(value) { if (!value) return 'Sin fecha'; const [year, month, day] = String(value).slice(0, 10).split('-'); return year && month && day ? `${day}/${month}/${year}` : String(value); }
function minutesText(value) { if (value == null) return '—'; const minutes = Number(value); return `${Math.floor(minutes / 60)} h ${minutes % 60} min`; }
