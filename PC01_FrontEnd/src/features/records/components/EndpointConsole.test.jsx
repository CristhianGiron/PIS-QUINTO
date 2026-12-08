/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          EndpointConsole.test.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Comprueba el comportamiento de el módulo Endpoint Console mediante pruebas de regresión.
 */

import { render, renderHook, screen, waitFor, within } from '@testing-library/react';
import { useEndpointWorkspace } from './console/useEndpointWorkspace';
import { EndpointConsole } from './EndpointConsole';
import { apiRequest } from '../../../api/client';
import { DOCUMENT_MODULES } from '../../../config/endpointModules';
jest.mock('../../auth/context/AuthContext', () => ({ useAuth: () => ({ token: 'test', roles: ['ROLE_ADMIN'] }) }));
jest.mock('../../../api/client', () => ({ apiRequest: jest.fn(async () => []), unwrapPage: value => value || [], getApiBaseUrl: () => '' }));
jest.mock('../../../components/ui/ConfirmDialog', () => ({ useConfirm: () => jest.fn() }));

test.each([
 ['ROLE_ESTUDIANTE', '/api/enrollments/me', '/api/enrollments/managed'],
 ['ROLE_TUTOR_PRACTICAS', '/api/enrollments/managed', '/api/enrollments/me'],
])('document prefill uses the authorized enrollment endpoint for %s', async (role, expected, forbidden) => {
 apiRequest.mockClear();
 apiRequest.mockImplementation(async () => []);
 const module = DOCUMENT_MODULES.find(item => item.id === 'activity-plans');
 const roles = [role];
 renderHook(() => useEndpointWorkspace({ module, roles, token: 'test' }));
 await waitFor(() => expect(apiRequest).toHaveBeenCalledWith(expected, expect.objectContaining({token:'test'})));
 expect(apiRequest.mock.calls.some(([path]) => path === forbidden)).toBe(false);
});
test('L.6 keeps Enviados beside search and omits filters without alternatives', async () => {
 render(<EndpointConsole activeModuleId="completed-records" modules={DOCUMENT_MODULES} enableListFilters showModuleSwitcher={false} />);
 const toolbar = await screen.findByRole('group', { name: 'Búsqueda y acciones del listado' });
 expect(within(toolbar).getByRole('searchbox')).toBeInTheDocument();
 expect(within(toolbar).getByRole('button', { name: 'Enviados' })).toBeInTheDocument();
 expect(within(toolbar).queryByRole('button', { name: 'Filtros' })).not.toBeInTheDocument();
 expect(within(toolbar).getByRole('button', { name: 'Limpiar' })).toBeInTheDocument();
});


test('review filters remain available when students and document states differ', async () => {
 apiRequest.mockImplementation(async path => path.endsWith('/summary') ? [
  {id:1,studentFullName:'Ana',courseName:'Paralelo A',status:'SUBMITTED'},
  {id:2,studentFullName:'Luis',courseName:'Paralelo B',status:'APPROVED'},
 ] : []);
 render(<EndpointConsole activeModuleId="completed-records" modules={DOCUMENT_MODULES} enableListFilters showModuleSwitcher={false} />);
 expect(await screen.findByRole('button',{name:'Filtros'})).toBeInTheDocument();
});
