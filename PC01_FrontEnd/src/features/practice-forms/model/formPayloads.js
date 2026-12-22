/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          formPayloads.js
 * @fecha         2026-11-11 10:29:41
 * @nota          Implementa el componente formPayloads de la interfaz del SGP.
 */

import { CHOICE_TYPES, FORM_MODES, QUESTION_TYPES, TARGET_ROLES } from "./formConfig";
import { formatEnum } from "../../../utils/format";

export function newQuestion(type = 'OPEN_TEXT') {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    type,
    prompt: '',
    observationSection: 'D',
    answerLabel: '',
    required: true,
    scaleMin: 1,
    scaleMax: 5,
    options: ['Opción 1', 'Opción 2'],
  };
}

export function emptyDraft(mode = 'interviews') {
  return {
    enrollmentId: '',
    targetRole: mode === 'observations' ? 'STUDENT_SELF' : 'INSTITUTIONAL_TUTOR',
    title: '',
    description: '',
    questions: [newQuestion()],
  };
}

export function formToDraft(form, mode = 'interviews') {
  return {
    enrollmentId: form?.enrollmentId ? String(form.enrollmentId) : '',
    targetRole: form?.targetRole || (mode === 'observations' ? 'STUDENT_SELF' : 'INSTITUTIONAL_TUTOR'),
    title: form?.title || '',
    description: form?.description || '',
    questions: (form?.questions || []).map((question) =>
      normalizeQuestion({
        key: question.id || `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        type: question.type || 'OPEN_TEXT',
        prompt: question.prompt || '',
        observationSection: question.observationSection || (mode === 'observations' ? legacyObservationSection(question) : ''),
        answerLabel: question.answerLabel || '',
        required: question.required !== false,
        scaleMin: question.scaleMin || 1,
        scaleMax: question.scaleMax || 5,
        options: (question.options || []).map((option) => option.label).filter(Boolean),
      })
    ),
  };
}

function legacyObservationSection(question) {
  const prefix = String(question.prompt || '').trim().match(/^([BCD])\d+/i);
  if (prefix) return prefix[1].toUpperCase();
  const order = Number(question.order);
  if (order > 0 && order <= 2) return 'B';
  if (order > 2 && order <= 6) return 'C';
  return 'D';
}

export function normalizeQuestion(question) {
  if (CHOICE_TYPES.has(question.type) && (!question.options || question.options.length < 2)) {
    return {
      ...question,
      options: ['Opción 1', 'Opción 2'],
    };
  }

  if (question.type === 'SCALE') {
    return {
      ...question,
      scaleMin: question.scaleMin || 1,
      scaleMax: question.scaleMax || 5,
    };
  }

  return question;
}

export function buildCreatePayload(draft, config = FORM_MODES.interviews) {
  if (!draft.enrollmentId) {
    throw new Error(`No se encontro una inscripción aprobada para crear la ${config.singular}.`);
  }

  if (!draft.title.trim()) {
    throw new Error(`El título de la ${config.singular} es obligatorio.`);
  }

  const questions = draft.questions.map((question, index) => {
    const prompt = question.prompt.trim();
    const observationLayout = config.singular === 'ficha de observación'
      ? { observationSection: question.observationSection || 'D', answerLabel: question.answerLabel?.trim() || null }
      : {};

    if (!prompt) {
      throw new Error(`La pregunta ${index + 1} no puede estar vacía.`);
    }

    if (CHOICE_TYPES.has(question.type)) {
      const options = question.options.map((option) => option.trim()).filter(Boolean);

      if (new Set(options).size !== options.length) {
        throw new Error(`La pregunta ${index + 1} tiene opciones repetidas.`);
      }

      if (options.length < 2) {
        throw new Error(`La pregunta ${index + 1} debe tener al menos dos opciones.`);
      }

      return {
        type: question.type,
        prompt,
        ...observationLayout,
        required: question.required,
        options: options.map((label) => ({ label })),
      };
    }

    if (question.type === 'SCALE') {
      const scaleMin = Number(question.scaleMin);
      const scaleMax = Number(question.scaleMax);

      if (!Number.isFinite(scaleMin) || !Number.isFinite(scaleMax) || scaleMin >= scaleMax) {
        throw new Error(`La escala de la pregunta ${index + 1} no es valida.`);
      }

      return {
        type: question.type,
        prompt,
        ...observationLayout,
        required: question.required,
        scaleMin,
        scaleMax,
      };
    }

    return {
      type: question.type,
      prompt,
      ...observationLayout,
      required: question.required,
    };
  });

  return {
    enrollmentId: Number(draft.enrollmentId),
    targetRole: draft.targetRole,
    title: draft.title.trim(),
    description: draft.description.trim() || null,
    questions,
  };
}

export function resolveDefaultEnrollment(enrollments) {
  return enrollments?.length === 1 ? enrollments[0] : null;
}

export function isApprovedEnrollment(enrollment) {
  const status = String(enrollment?.status || '').toUpperCase();

  return status === 'APPROVED' || status === 'APROBADA' || status === 'APROBADO';
}

export function targetOptionsForEnrollment(enrollment) {
  return [
    {
      value: 'INSTITUTIONAL_TUTOR',
      label: enrollment?.institutionalTutor
        ? `Tutor institucional: ${enrollment.institutionalTutor}`
        : 'Tutor institucional no asignado',
      disabled: !enrollment?.institutionalTutor,
    },
    {
      value: 'INSTITUTION_DIRECTOR',
      label: enrollment?.institutionDirector
        ? `Directora de la institución: ${enrollment.institutionDirector}`
        : 'Directora de la institución no asignada',
      disabled: !enrollment?.institutionDirector,
    },
  ];
}

export function scaleValues(question) {
  const min = Number(question.scaleMin);
  const max = Number(question.scaleMax);

  if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) {
    return [];
  }

  return Array.from({ length: max - min + 1 }, (_, index) => min + index);
}

export function questionTypeLabel(type) {
  return QUESTION_TYPES.find(([value]) => value === type)?.[1] || formatEnum(type);
}

export function targetRoleLabel(role) {
  return TARGET_ROLES.find(([value]) => value === role)?.[1] || formatEnum(role);
}

