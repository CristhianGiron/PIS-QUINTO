/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          client.test.js
 * @fecha         2026-11-09 11:08:16
 * @nota          Comprueba el comportamiento de el módulo client mediante pruebas de regresión.
 */

import { apiRequest, toQuery } from './client';

describe('Transporte de texto en español', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('conserva nombres, signos y tildes al enviar y recibir JSON', async () => {
    const payload = {
      nombre: 'María José Muñoz Peñafiel',
      pregunta: '¿Qué aprendió el niño? ¡Educación y lingüística!',
      pegado: 'Evaluacio\u0301n',
    };
    global.fetch = jest.fn(async (_url, request) => {
      expect(request.headers['Content-Type']).toBe('application/json; charset=UTF-8');
      expect(JSON.parse(request.body)).toEqual(payload);
      return {
        ok: true,
        headers: { get: () => 'application/json; charset=UTF-8' },
        json: async () => JSON.parse(request.body),
      };
    });

    await expect(apiRequest('/api/practice-forms', { method: 'POST', body: payload })).resolves.toEqual(payload);
  });

  test('mantiene los campos en español al adjuntar una imagen', async () => {
    const body = new FormData();
    body.append('nombre', 'Institución de Educación Básica');
    body.append('imagen', new Blob(['imagen']), 'membrete.png');
    global.fetch = jest.fn(async (_url, request) => {
      expect(request.body).toBe(body);
      expect(request.body.get('nombre')).toBe('Institución de Educación Básica');
      // El navegador debe generar el boundary de multipart/form-data.
      expect(request.headers['Content-Type']).toBeUndefined();
      return { ok: true, headers: { get: () => 'application/json' }, json: async () => ({ id: 1 }) };
    });

    await expect(apiRequest('/api/images', { method: 'POST', body })).resolves.toEqual({ id: 1 });
  });

  test('codifica las búsquedas sin perder ñ, ü ni tildes', () => {
    const search = 'Muñoz, pedagogía y lingüística';
    expect(new URLSearchParams(toQuery({ search })).get('search')).toBe(search);
  });
});

describe('Errores comprensibles para el usuario', () => {
  const originalFetch = global.fetch;
  afterEach(() => { global.fetch = originalFetch; });

  function reply(status, payload, contentType = 'application/json') {
    global.fetch = jest.fn(async () => ({
      ok: false, status, headers: { get: () => contentType },
      json: async () => payload, text: async () => payload,
    }));
  }

  test('un error SQL muestra una explicación y conserva el estado HTTP', async () => {
    reply(500, { message: 'JDBC exception executing SQL [select password from accounts for update of a1_0]' });
    const error = await apiRequest('/api/account/me/password', { method: 'PATCH' }).catch(value => value);
    expect(error.status).toBe(500);
    expect(error.message).toContain('No pudimos cambiar tu contraseña');
    expect(error.message).not.toMatch(/jdbc|select|password|a1_0/i);
  });

  test('mantiene los mensajes útiles de validación y los errores de campo', async () => {
    const payload = { message: 'La contraseña actual es incorrecta', fieldErrors: { currentPassword: 'Revisa tu contraseña actual' } };
    reply(400, payload);
    const error = await apiRequest('/api/account/me/password').catch(value => value);
    expect(error.message).toBe(payload.message);
    expect(error.payload.fieldErrors).toEqual(payload.fieldErrors);
  });

  test('los errores de red indican qué puede hacer el usuario', async () => {
    global.fetch = jest.fn(async () => { throw new TypeError('Failed to fetch'); });
    await expect(apiRequest('/api/courses')).rejects.toThrow('Comprueba tu conexión');
  });

  test('una respuesta HTML del proxy no se muestra en la pantalla', async () => {
    reply(502, '<html><body>Bad gateway nginx</body></html>', 'text/html');
    await expect(apiRequest('/api/courses')).rejects.toThrow('El sistema no está disponible');
  });

  test('un mensaje técnico también se oculta si el servidor lo clasifica como 400', async () => {
    reply(400, { message: 'could not execute statement; SQL constraint accounts_unique' });
    const error = await apiRequest('/api/courses').catch(value => value);
    expect(error.message).toContain('Revisa la información');
    expect(error.message).not.toContain('accounts_unique');
  });

  test('las descargas utilizan la misma explicación que los formularios', async () => {
    const { apiBlob } = await import('./client');
    reply(500, { message: 'org.hibernate.exception.SQLGrammarException: select * from accounts' });
    await expect(apiBlob('/api/documents/1/pdf')).rejects.toThrow('No pudimos completar la solicitud');
  });

  test('cancelar una petición conserva AbortError', async () => {
    global.fetch = jest.fn(async () => { throw new DOMException('Aborted', 'AbortError'); });
    await expect(apiRequest('/api/courses')).rejects.toHaveProperty('name', 'AbortError');
  });
});
