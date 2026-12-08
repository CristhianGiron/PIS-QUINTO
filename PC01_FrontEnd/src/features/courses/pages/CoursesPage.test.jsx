/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          CoursesPage.test.jsx
 * @fecha         2026-12-06 23:43:08
 * @nota          Comprueba el comportamiento de los paralelos académicos mediante pruebas de regresión.
 */

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { CoursesPage } from './CoursesPage';
import { apiRequest } from '../../../api/client';

const mockAuth = { token: 'fixture', roles: ['ROLE_ADMIN'], profile: { username: 'admin' } };
const course = { id: 10, name: 'Paralelo de prueba', code: 'A', active: true, locked: false };
jest.mock('../../auth/context/AuthContext', () => ({ useAuth: () => mockAuth }));
jest.mock('../../../contexts/InstitutionalContext', () => ({ useInstitutionalContext: () => ({}) }));
jest.mock('../../../api/client', () => ({ apiRequest: jest.fn(), toQuery: () => '', unwrapPage: value => Array.isArray(value) ? value : value?.content || [] }));
jest.mock('../../../components/ui/ConfirmDialog', () => ({ useConfirm: () => jest.fn().mockResolvedValue(true) }));
jest.mock('../../../components/ui/PageHeader', () => ({ PageHeader: ({ title, action }) => <header><h1>{title}</h1>{action}</header> }));
jest.mock('../../../components/ui/EntityImage', () => ({ EntityImage: () => null, EntityImagePicker: () => <input aria-label="Archivo de portada" type="file" />, entityImagePayload: value => value }));
jest.mock('../../../components/ui/EntitySelect', () => ({ EntitySelect: () => <select aria-label="Selector de entidad"><option value="">Seleccionar</option></select> }));
jest.mock('../../../components/ui/ActionMenu', () => ({ ActionMenu: ({ actions }) => <div>{actions.map(action => <button key={action.key} onClick={action.onClick}>{action.label}</button>)}</div> }));
jest.mock('../components/PracticeOfferingsPanel', () => ({ PracticeOfferingsPanel: () => <div>Listado de prácticas</div> }));
jest.mock('../components/CourseRoster', () => ({ CourseRoster: () => <div>Listado académico</div> }));

beforeEach(() => {
  window.location.hash = '#/courses';
  mockAuth.roles = ['ROLE_ADMIN'];
  apiRequest.mockReset().mockImplementation(async path => path.startsWith('/api/courses/search') || path.startsWith('/api/courses?') || path === '/api/courses' ? [course] : []);
});

test('management shows one task at a time and keeps settings forms inside dialogs', async () => {
  render(<CoursesPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Abrir gestión' }));
  await screen.findByText('Listado de prácticas');
  expect(screen.queryByText('Listado académico')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Archivo de portada')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: 'Estudiantes' }));
  expect(screen.getByText('Listado académico')).toBeInTheDocument();
  expect(screen.queryByText('Listado de prácticas')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: 'Configuración' }));
  expect(screen.queryByText('Listado académico')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Cambiar portada' }));
  expect(screen.getByRole('dialog')).toHaveAccessibleName('Portada del paralelo');
  fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
  expect(screen.queryByLabelText('Archivo de portada')).not.toBeInTheDocument();
  expect(apiRequest.mock.calls.every(([, options]) => !options?.method || options.method === 'GET')).toBe(true);
});

test('the practices tutor cannot access roster changes or administrative settings', async () => {
  mockAuth.roles = ['ROLE_TUTOR_PRACTICAS'];
  // The course must belong to the signed-in tutor.
  apiRequest.mockImplementation(async path => path.startsWith('/api/courses/search') ? [{ ...course, practiceTutor: 'admin' }] : []);
  render(<CoursesPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Abrir gestión' }));
  await screen.findByText('Listado de prácticas');
  expect(screen.queryByRole('tab', { name: 'Estudiantes' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('tab', { name: 'Configuración' }));
  expect(screen.queryByRole('button', { name: 'Cambiar portada' })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Asignar tutor de prácticas' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Editar datos comunes' })).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});
