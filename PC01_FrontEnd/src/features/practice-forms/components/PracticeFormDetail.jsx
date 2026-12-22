/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          PracticeFormDetail.jsx
 * @fecha         2026-11-11 10:29:41
 * @nota          Implementa el componente PracticeFormDetail de la interfaz del SGP.
 */

import { UserContent } from '../../../components/ui/UserContent';

import { ActionBar, PrimaryButton } from "../../../components/ui/ActionBar";
import { ActionMenu } from "../../../components/ui/ActionMenu";
import { Download, Pencil, Send } from "lucide-react";
import { EmptyState } from "../../../components/ui/EmptyState";
import { InfoLine } from "./FormInfo";
import { SectionCard } from "../../../components/ui/SectionCard";
import { StatusBadge } from "../../../components/ui/StatusBadge";
import { printableQuestionClass } from "../model/formConfig";
import { questionTypeLabel, targetRoleLabel } from "../model/formPayloads";
import { formatDateTime, formatEnum } from "../../../utils/format";

export function PracticeFormDetail({
  canEditDraft,
  canUploadSignedPdf,
  hideOwnIdentity,
  config,
  form,
  sendingDraft,
  onEditDraft,
  onDownloadBlankPdf,
  onDownloadCompletedPdf,
  onUploadCompletedPdf,
  uploadingCompletedPdf,
  completedPdfPreviewUrl,
  onSendDraft,
}) {
  if (!form) {
    return (
      <SectionCard title="Detalle">
        <EmptyState text={`Selecciona una ${config.singular} para ver el detalle.`} />
      </SectionCard>
    );
  }

  const questions = form.questions || [];
  const isObservation = config.documentLayout === 'observation';
  const documentActions = [
    canEditDraft && { label: 'Editar borrador', icon: Pencil, onClick: () => onEditDraft(form) },
    { label: 'Descargar formato PDF', icon: Download, onClick: onDownloadBlankPdf },
    form.completedPdfUrl && { label: 'Descargar PDF firmado', icon: Download, onClick: () => onDownloadCompletedPdf(form) },
  ].filter(Boolean);

  return (
    <SectionCard
      className="practice-form-print-card print:border-0 print:bg-panel print:p-0 print:shadow-none"
      title={`Detalle de la ${config.singular}`}
      action={
        <ActionBar>
          {canEditDraft && (
            <PrimaryButton className="print:hidden" icon={Send} loading={sendingDraft} onClick={onSendDraft} type="button">
              Enviar
            </PrimaryButton>
          )}
          {documentActions.length > 0 && (
            <span className="print:hidden">
              <ActionMenu actions={documentActions} label="Más opciones del documento" />
            </span>
          )}
        </ActionBar>
      }
    >
      <div>
        {isObservation || config.documentLayout === 'interview' ? (
          isObservation
            ? <ObservationDocumentPreview form={form} questions={questions} />
            : <InterviewDocumentPreview form={form} questions={questions} />
        ) : <div className="practice-form-print-document space-y-5 print:text-[11pt] print:text-heading">
          <header className="practice-form-print-header flex items-start justify-between gap-4 border-b border-border pb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase leading-tight tracking-wider text-muted print:hidden">
                Vista del documento
              </p>
              <p className="mt-1 text-xs font-semibold uppercase leading-tight tracking-normal text-primary dark:text-info-strong print:text-[10pt] print:text-table-ink">
                {config.singular}
              </p>
              <h2 className="text-2xl font-semibold leading-tight text-heading dark:text-heading print:text-[18pt] print:uppercase print:text-table-ink"><UserContent>{form.title}</UserContent></h2>
              {form.description && <p className="mt-2 text-sm leading-6 text-body dark:text-ink"><UserContent>{form.description}</UserContent></p>}
            </div>
            <span className="print:hidden">
              <StatusBadge status={form.status} />
            </span>
          </header>

          <div className="practice-form-print-meta grid gap-3 rounded-lg border border-line bg-panel-soft p-3 text-sm dark:border-line dark:bg-surface-soft md:grid-cols-2 print:grid-cols-2 print:gap-0 print:rounded-none print:border-black print:bg-panel print:p-0">
            <InfoLine label="Paralelo" value={form.courseName} />
            {!hideOwnIdentity && <InfoLine label="Estudiante" value={form.studentFullName || form.student} />}
            <InfoLine label="Institución" value={form.educationalInstitutionName} />
            {!(hideOwnIdentity && config.studentIsRecipient) && (
              <InfoLine label="Destinatario" value={form.target || targetRoleLabel(form.targetRole)} />
            )}
            <InfoLine staticValue label="Estado" value={formatEnum(form.status)} />
            <InfoLine label="Creado" value={formatDateTime(form.createdAt)} />
            {form.completedPdfUploadedAt && <InfoLine label="PDF recibido" value={formatDateTime(form.completedPdfUploadedAt)} />}
            {form.completedPdfUploadedBy && <InfoLine label="Subido por" value={form.completedPdfUploadedBy} />}
            {form.completedPdfFilename && <InfoLine staticValue label="Documento firmado" value={form.completedPdfFilename} />}
          </div>

          {canUploadSignedPdf && (form.status === 'SENT' || (form.status === 'PDF_RECEIVED' && !form.completedPdfUrl)) && (
            <section className="rounded-lg border border-line bg-panel-soft p-4 dark:bg-surface-soft">
              <h3 className="font-semibold text-heading">Recibir documento firmado</h3>
              <p className="mt-1 text-sm text-body">Descarga el formato en blanco, complétalo a mano, fírmalo y carga aquí el PDF escaneado.</p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <input
                  aria-label="PDF completado y firmado"
                  accept="application/pdf,.pdf"
                  className="max-w-full text-sm text-body file:mr-3 file:rounded-md file:border file:border-line file:bg-panel file:px-3 file:py-2 file:font-semibold file:text-heading"
                  disabled={uploadingCompletedPdf}
                  onChange={(event) => onUploadCompletedPdf(event.target.files?.[0] || null)}
                  type="file"
                />
                {uploadingCompletedPdf && <span className="text-sm text-body">Subiendo documento…</span>}
              </div>
            </section>
          )}

          {completedPdfPreviewUrl && (
            <section className="overflow-hidden rounded-lg border border-line bg-panel">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
                <div>
                  <h3 className="font-semibold text-heading">PDF completado y firmado</h3>
                  <p className="text-sm text-body">{form.completedPdfFilename}</p>
                </div>
                <a className="text-sm font-semibold text-primary underline" href={completedPdfPreviewUrl} target="_blank" rel="noreferrer">Abrir en otra pestaña</a>
              </div>
              <iframe title="Vista del formulario escaneado" src={completedPdfPreviewUrl} className="h-[min(75vh,900px)] w-full bg-panel" />
            </section>
          )}

          <div className="space-y-4">
            {questions.map((question) => <QuestionDetail key={question.id} question={question} />)}
          </div>
        </div>}

      </div>
    </SectionCard>
  );
}

function InterviewDocumentPreview({ form, questions }) {
  return <div className="practice-form-print-document space-y-5 print:text-[11pt] print:text-heading">
    <header className="border-b border-line pb-4 print:border-black">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted print:hidden">Vista del documento</p>
      <p className="mt-2 text-xs font-bold uppercase tracking-wide text-heading">Cuestionario de entrevista</p>
      <h2 className="mt-1 text-2xl font-semibold leading-tight text-heading print:text-[18pt]">{form.title}</h2>
      {form.description && <p className="mt-2 text-sm leading-6 text-body"><UserContent>{form.description}</UserContent></p>}
    </header>
    <ObservationSection title="Datos de la entrevista">
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {[
          ['Paralelo', form.courseName],
          ['Institución', form.educationalInstitutionName],
          ['Persona entrevistada', ''],
          ['Fecha', ''],
        ].map(([label, value]) => <div className="border-b border-line-soft pb-2" key={label}>
          <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
          <dd className="mt-1 min-h-6 text-sm text-heading">{value || <span className="text-muted">________________________________</span>}</dd>
        </div>)}
      </dl>
    </ObservationSection>
    <ObservationSection title="Preguntas">
      <div className="divide-y divide-line-soft">
        {questions.map((question, index) => <article className="py-4 first:pt-0 last:pb-0" key={question.id || question.order || index}>
          <p className="text-sm font-semibold leading-6 text-heading">{index + 1}. <UserContent>{question.prompt}</UserContent></p>
          {question.options?.length > 0 ? <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {question.options.map((option, optionIndex) => <li className="flex items-start gap-2 text-sm text-body" key={option.id || optionIndex}><span aria-hidden="true" className="mt-0.5 inline-block size-4 shrink-0 rounded-sm border border-heading" /><UserContent>{option.label}</UserContent></li>)}
          </ul> : question.type === 'YES_NO' ? <div className="mt-3 flex gap-6 text-sm text-body">{['Sí', 'No'].map(value => <span className="inline-flex items-center gap-2" key={value}><span aria-hidden="true" className="inline-block size-4 rounded-full border border-heading" />{value}</span>)}</div> : question.type === 'SCALE' ? <div className="mt-3 flex flex-wrap gap-3 text-sm text-body">{Array.from({ length: Math.max(0, Number(question.scaleMax || 5) - Number(question.scaleMin || 1) + 1) }, (_, valueIndex) => Number(question.scaleMin || 1) + valueIndex).map(value => <span className="inline-flex items-center gap-2" key={value}><span aria-hidden="true" className="inline-block size-4 rounded-sm border border-heading" />{value}</span>)}</div> : <div className="mt-3"><WritingLines count={3} /></div>}
        </article>)}
      </div>
    </ObservationSection>
    <div className="grid gap-10 pt-8 sm:grid-cols-2 print:grid-cols-2">
      {['Entrevistador/a', 'Persona entrevistada'].map(label => <div className="border-t border-heading pt-2 text-sm font-semibold uppercase text-heading" key={label}>{label}</div>)}
    </div>
  </div>;
}

function ObservationDocumentPreview({ form, questions }) {
  const groups = ['B', 'C', 'D'].map((section) => ({
    section,
    questions: questions.filter((question, index) => getObservationSection(question, index) === section),
  }));
  const details = [
    ['Institución educativa', form.educationalInstitutionName],
    ['Docente', ''],
    ['Asignatura', ''],
    ['Grado / curso', form.courseName],
    ['Fecha', ''],
    ['Horario', ''],
    ['Estudiante observador/a', ''],
  ];

  return (
    <div className="practice-form-print-document space-y-5 print:text-[11pt] print:text-heading">
      <header className="border-b border-line pb-4 print:border-black">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted print:hidden">Vista del documento</p>
        <p className="mt-2 text-xs font-bold uppercase tracking-wide text-heading">Ficha de observación</p>
        <h2 className="mt-1 text-2xl font-semibold leading-tight text-heading print:text-[18pt]">{form.title}</h2>
        {form.description && <p className="mt-2 text-sm leading-6 text-body"><UserContent>{form.description}</UserContent></p>}
        <p className="mt-3 text-right text-sm text-body">Ficha N.° <span className="inline-block min-w-32 border-b border-line" /></p>
      </header>

      <ObservationSection title="A. Información general">
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div className="min-w-0 border-b border-line-soft pb-2" key={label}>
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
              <dd className="mt-1 min-h-6 break-words text-sm text-heading">{value || <span className="text-muted">________________________________</span>}</dd>
            </div>
          ))}
        </dl>
      </ObservationSection>

      {groups.filter(({ questions: sectionQuestions }) => sectionQuestions.length).map(({ section, questions: sectionQuestions }) => (
        <ObservationSection key={section} title={observationSectionTitle(section)}>
          {section === 'D' ? (
            <div className="overflow-hidden rounded-lg border border-line">
              <table className="w-full table-fixed border-collapse text-left text-sm">
                <thead className="bg-panel-soft text-xs font-semibold uppercase tracking-wide text-body">
                  <tr><th className="w-[38%] border-b border-r border-line px-3 py-2">Aspecto observado</th><th className="border-b border-line px-3 py-2">Registro de la clase</th></tr>
                </thead>
                <tbody>
                  {sectionQuestions.map((question, index) => (
                    <tr className="align-top [&:not(:last-child)>td]:border-b [&:not(:last-child)>td]:border-line" key={question.id || question.order || index}>
                      <td className="border-r border-line px-3 py-3 font-medium text-heading"><UserContent>{observationPrompt(question, section, index)}</UserContent></td>
                      <td className="px-3 py-3">
                        <p className="mb-2 text-xs font-semibold uppercase text-body">{question.answerLabel || observationAnswerLabel(question, index)}</p>
                        <WritingLines count={3} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="divide-y divide-line-soft">
              {sectionQuestions.map((question, index) => <ObservationPrompt key={question.id || question.order || index} question={question} section={section} index={index} />)}
            </div>
          )}
        </ObservationSection>
      ))}
      <ObservationSection title="Observaciones">
        <WritingLines count={5} />
      </ObservationSection>
      <div className="grid gap-10 pt-6 sm:grid-cols-2 print:grid-cols-2">
        {[['Docente tutor institucional', form.institutionalTutorName], ['Estudiante observador/a', '']].map(([role, name]) => (
          <div className="pt-8 text-center" key={role}>
            <div className="border-t border-heading pt-2 text-sm font-semibold uppercase text-heading">{name || role}</div>
            {name && <p className="mt-1 text-xs uppercase text-body">{role}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

function ObservationSection({ title, children }) {
  return <section className="overflow-hidden rounded-lg border border-line bg-panel print:break-inside-avoid print:rounded-none print:border-black">
    <h3 className="border-b border-line bg-panel-soft px-4 py-3 text-sm font-bold uppercase tracking-wide text-heading print:border-black print:bg-panel">{title}</h3>
    <div className="p-4">{children}</div>
  </section>;
}

function ObservationPrompt({ question, section, index }) {
  return <article className="py-4 first:pt-0 last:pb-0">
    <p className="text-sm font-semibold leading-6 text-heading"><UserContent>{observationPrompt(question, section, index)}</UserContent></p>
    {question.options?.length > 0 ? <ul className="mt-3 grid gap-2 sm:grid-cols-2">
      {question.options.map((option, optionIndex) => <li className="flex items-start gap-2 text-sm text-body" key={option.id || optionIndex}><span aria-hidden="true" className="mt-0.5 inline-block size-4 shrink-0 rounded-sm border border-heading" /><UserContent>{option.label}</UserContent></li>)}
    </ul> : question.type === 'YES_NO' ? <div className="mt-3 flex gap-6 text-sm text-body">{['Sí', 'No'].map(value => <span className="inline-flex items-center gap-2" key={value}><span aria-hidden="true" className="inline-block size-4 rounded-full border border-heading" />{value}</span>)}</div> : <div className="mt-3"><WritingLines count={section === 'B' ? 1 : 2} /></div>}
  </article>;
}

function WritingLines({ count }) {
  return <div aria-hidden="true" className="space-y-5">{Array.from({ length: count }, (_, index) => <div className="border-b border-line" key={index} />)}</div>;
}

function getObservationSection(question, index) {
  const explicit = String(question.observationSection || '').toUpperCase();
  if (['B', 'C', 'D'].includes(explicit)) return explicit;
  const prefix = String(question.prompt || '').trim().match(/^([BCD])\d+/i);
  if (prefix) return prefix[1].toUpperCase();
  const order = Number(question.order || index + 1);
  return order <= 2 ? 'B' : order <= 6 ? 'C' : 'D';
}

function observationSectionTitle(section) {
  return { B: 'B. Planificación microcurricular', C: 'C. Actitud del docente', D: 'D. Desarrollo de la clase' }[section];
}

function observationPrompt(question, section, index) {
  const prompt = String(question.prompt || '').trim();
  if (/^[BCD]\d+/i.test(prompt)) return prompt;
  return `${section}${index + 1}. ${prompt}`;
}

function observationAnswerLabel(question, index) {
  const prefix = String(question.prompt || '').trim().match(/^D(\d+)/i);
  const number = prefix ? Number(prefix[1]) : index + 1;
  return ({ 1: 'Tema', 2: 'Estrategias', 3: 'Orientaciones', 4: 'Objetivo', 5: 'Metodología', 6: 'Proceso', 10: 'Recursos' })[number] || 'Registro';
}

function QuestionDetail({ question }) {
  return (
    <article className={printableQuestionClass}>
      <div className="practice-form-print-question-header flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase text-body dark:text-ink">
            Pregunta {question.order} | {questionTypeLabel(question.type)}
          </p>
          <h3 className="mt-1 text-base font-semibold text-heading dark:text-heading"><UserContent>{question.prompt}</UserContent></h3>
        </div>
        <span className="inline-flex items-center rounded-full border border-line bg-panel-soft px-2.5 py-1 text-xs font-semibold leading-none text-body dark:border-line dark:bg-surface-soft dark:text-ink print:hidden">
          {question.required ? 'Obligatoria' : 'Opcional'}
        </span>
      </div>
      {question.options?.length > 0 && (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-body">
          {question.options.map((option) => <li key={option.id || option.order}><UserContent>{option.label}</UserContent></li>)}
        </ul>
      )}
    </article>
  );
}
