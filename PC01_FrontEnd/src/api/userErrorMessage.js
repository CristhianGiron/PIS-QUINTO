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

export function userErrorMessage(payload, status, path = '') {
  const value = typeof payload === 'string' ? payload : payload?.message;
  const message = typeof value === 'string' ? value.trim() : '';
  if (status >= 500) {
    if (STATUS_MESSAGES[status]) return STATUS_MESSAGES[status];
    if (path.startsWith('/api/account/me/password')) {
      return 'No pudimos cambiar tu contraseña en este momento. Inténtalo de nuevo en unos momentos. Si el problema continúa, comunícalo a administración.';
    }
    return TEMPORARY_ERROR;
  }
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
