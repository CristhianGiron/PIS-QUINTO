/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          userErrorMessage.js
 * @fecha         2026-11-11 11:23:42
 * @nota          Proporciona las funciones de userErrorMessage utilizadas por la interfaz del SGP.
 */

const TEMPORARY_ERROR = 'No pudimos completar la solicitud. Inténtalo de nuevo en unos momentos. Si el problema continúa, comunícalo a administración.';
const STATUS_MESSAGES = {
  400: 'No pudimos completar la solicitud con esos datos. Revisa la información e inténtalo de nuevo.',
  401: 'Tu sesión ya no es válida. Vuelve a iniciar sesión para continuar.',
  403: 'No tienes permiso para realizar esta acción. Si crees que deberías tener acceso, consulta con administración.',
  404: 'No encontramos la información solicitada. Actualiza la página y vuelve a intentarlo.',
  409: 'La información cambió o entra en conflicto con otro registro. Actualiza la página y revisa los datos antes de intentarlo de nuevo.',
  413: 'El archivo es demasiado grande. Selecciona uno más pequeño e inténtalo de nuevo.',
  429: 'Has realizado varios intentos seguidos. Espera un momento antes de volver a intentarlo.',
  502: 'El sistema no está disponible en este momento. Espera unos momentos y vuelve a intentarlo.',
  503: 'El sistema no está disponible en este momento. Espera unos momentos y vuelve a intentarlo.',
  504: 'El sistema está tardando más de lo esperado. Espera unos momentos y vuelve a intentarlo.',
};

// A proxy or an older backend may still return an exception or HTML instead of a user message.
const TECHNICAL_MESSAGE = /jdbc|sql(?:exception|grammar|state| syntax)|hibernate|java\.[\w.]|org\.[\w.]|exception\b|stack\s*trace|\bselect\b[\s\S]*\bfrom\b|\b(insert into|update\s+\w+\s+set|delete from|for update|constraint|could not execute|failed to fetch|networkerror|internal server error|bad gateway|service unavailable)\b|<!doctype|<html|<body|\bat\s+[\w.$]+\([^)]*\.java:\d+\)/i;

const FIELD_LABELS = {
  username: 'Usuario', initialPassword: 'Contraseña inicial', password: 'Contraseña',
  currentPassword: 'Contraseña actual', newPassword: 'Contraseña nueva',
  names: 'Nombres', lastNames: 'Apellidos', idNumber: 'Cédula',
  institutionalEmail: 'Correo institucional', email: 'Correo', phone: 'Teléfono',
  address: 'Dirección', role: 'Rol', roles: 'Roles', institutionId: 'Institución educativa',
  gradeId: 'Grado', gradeParallelId: 'Paralelo', code: 'Código', name: 'Nombre',
  type: 'Tipo', support: 'Sostenimiento', educationLevels: 'Niveles educativos',
};

function fieldLabel(path) {
  const leaf = String(path).split('.').pop().replace(/\[\d+\]/g, '');
  if (FIELD_LABELS[leaf]) return FIELD_LABELS[leaf];
  return leaf.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/^./, value => value.toUpperCase());
}

function fieldValidationMessage(fieldErrors) {
  if (!fieldErrors || typeof fieldErrors !== 'object' || Array.isArray(fieldErrors)) return '';
  const entries = Object.entries(fieldErrors).filter(([, reason]) => typeof reason === 'string' && reason.trim());
  if (!entries.length) return '';
  const details = entries.slice(0, 6).map(([field, reason]) => {
    const safeReason = reason.trim().slice(0, 240);
    return `${fieldLabel(field)}: ${TECHNICAL_MESSAGE.test(safeReason) ? 'Revisa este dato e inténtalo de nuevo.' : safeReason}`;
  });
  const remaining = entries.length - details.length;
  return `Corrige estos campos: ${details.join('; ')}${remaining > 0 ? `; y ${remaining} más` : ''}.`;
}

function requestTarget(path) {
  const route = String(path).split('?')[0];
  if (/^\/api\/institutions\/[^/]+\/logo$/.test(route)) return 'el logotipo de la institución';
  const targets = [
    [/^\/api\/auth\/register(?:\/|$)/, 'la cuenta de estudiante'],
    [/^\/api\/admin\/accounts(?:\/|$)/, 'el usuario'],
    [/^\/api\/account(?:\/|$)/, 'la cuenta'],
    [/^\/api\/institutions(?:\/|$)/, 'la institución'],
    [/^\/api\/subjects(?:\/|$)/, 'la asignatura'],
    [/^\/api\/grade-parallels(?:\/|$)/, 'el paralelo'],
    [/^\/api\/grades(?:\/|$)/, 'el grado'],
    [/^\/api\/courses(?:\/|$)/, 'el curso'],
    [/^\/api\/practice-offerings(?:\/|$)/, 'la oferta de práctica'],
    [/^\/api\/activity-plans(?:\/|$)/, 'la planificación de actividades'],
    [/^\/api\/practice-forms(?:\/|$)/, 'el formulario de prácticas'],
    [/^\/api\/practice-reports(?:\/|$)/, 'el informe de prácticas'],
    [/^\/api\/practice-schedules(?:\/|$)/, 'el horario de prácticas'],
    [/^\/api\/practice-photos(?:\/|$)/, 'la evidencia fotográfica'],
    [/^\/api\/faculties(?:\/|$)/, 'la facultad'],
    [/^\/api\/careers(?:\/|$)/, 'la carrera'],
    [/^\/api\/academic-cycles(?:\/|$)/, 'el ciclo académico'],
    [/^\/api\/enrollments(?:\/|$)/, 'la práctica'],
  ];
  return targets.find(([pattern]) => pattern.test(route))?.[1] || 'esta solicitud';
}

function failedOperation(path, method) {
  const target = requestTarget(path);
  switch (String(method || 'GET').toUpperCase()) {
    case 'POST': return `No se pudo crear ${target}`;
    case 'PUT':
    case 'PATCH': return `No se pudieron guardar los cambios de ${target}`;
    case 'DELETE': return `No se pudo eliminar ${target}`;
    default: return `No se pudo consultar ${target}`;
  }
}

function serverErrorDetails(payload) {
  const raw = typeof payload?.message === 'string' ? payload.message.trim()
    : typeof payload?.detail === 'string' ? payload.detail.trim() : '';
  const reference = typeof payload?.referenceId === 'string' && /^[A-Z0-9-]{4,40}$/i.test(payload.referenceId)
    ? payload.referenceId
    : raw.match(/c[oó]digo de referencia\s*:\s*([A-Z0-9-]{4,40})/i)?.[1] || '';
  const generic = /no pudimos completar la solicitud|error interno del servidor|internal server error|no se guardaron los cambios|solicitud no completada/i;
  const detail = raw && raw.length <= 500 && !TECHNICAL_MESSAGE.test(raw) && !generic.test(raw) ? raw : '';
  return { detail, reference };
}

export function userErrorMessage(payload, status, path = '', method = 'GET') {
  const value = typeof payload === 'string' ? payload : payload?.message || payload?.detail;
  const message = typeof value === 'string' ? value.trim() : '';
  if (status === 413 && /^\/api\/institutions(?:\/|$)/.test(String(path).split('?')[0])) {
    return 'El servidor rechazó la carga del logotipo porque supera el límite permitido para esta solicitud. Aunque el formulario admite archivos de hasta 4 MB, el servidor puede tener un límite menor. Reduce el tamaño del JPG o PNG e inténtalo otra vez.';
  }
  if (status >= 500) {
    if (status === 500) {
      if (path.startsWith('/api/account/me/password')) {
        const reference = typeof payload?.referenceId === 'string' && /^[A-Z0-9-]{4,40}$/i.test(payload.referenceId)
          ? ` Código de referencia: ${payload.referenceId}. Compártelo con administración si vuelve a fallar.`
          : ' Si vuelve a fallar, indica a administración que ocurrió al cambiar la contraseña.';
        return `No se pudo cambiar tu contraseña. Los cambios no se guardaron.${reference}`;
      }
      if (/^\/api\/institutions(?:\/|$)/.test(String(path).split('?')[0])
          && ['POST', 'PUT', 'PATCH'].includes(String(method).toUpperCase())) {
        const { detail, reference } = serverErrorDetails(payload);
        if (detail) return `El servidor rechazó el guardado: ${detail}`;
        if (reference) return `No se pudo guardar la institución: el backend devolvió un error interno (${status}) y registró la excepción con el código ${reference}. La respuesta no contiene la causa concreta.`;
        return `No se pudo guardar la institución: el backend devolvió HTTP ${status}, pero no envió la excepción ni un código de referencia. El formulario no recibió información para identificar una causa más concreta.`;
      }
      const { detail, reference } = serverErrorDetails(payload);
      if (detail) return `${failedOperation(path, method)}: ${detail}`;
      const referenceText = reference ? ` Código de referencia: ${reference}.` : '';
      return `${failedOperation(path, method)}: el servidor devolvió HTTP ${status} sin incluir la causa.${referenceText}`;
    }
    if (STATUS_MESSAGES[status]) return STATUS_MESSAGES[status];
    return TEMPORARY_ERROR;
  }
  const fieldsMessage = fieldValidationMessage(payload?.fieldErrors);
  if (fieldsMessage) return fieldsMessage;
  if (message && message.length <= 700 && !TECHNICAL_MESSAGE.test(message)
      && !/^(error\s*\d+|unauthorized|forbidden|not found|bad request)$/i.test(message)) return message;
  if (status === 401 && path.startsWith('/api/auth/login')) {
    return 'El usuario o la contraseña no son correctos. Revisa los datos e inténtalo otra vez.';
  }
  return STATUS_MESSAGES[status] || TEMPORARY_ERROR;
}

export function connectionError(error) {
  // Aborting an obsolete request must remain distinguishable from an actual connection failure.
  if (error?.name === 'AbortError') return error;
  const friendly = new Error('No pudimos comunicarnos con el sistema. Comprueba tu conexión e inténtalo de nuevo.');
  friendly.status = 0;
  return friendly;
}
