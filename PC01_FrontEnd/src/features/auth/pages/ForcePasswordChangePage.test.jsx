/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          ForcePasswordChangePage.test.jsx
 * @fecha         2026-11-11 11:32:36
 * @nota          Comprueba el comportamiento de el módulo Force Password Change Page mediante pruebas de regresión.
 */

import { fireEvent, render, screen } from '@testing-library/react';
import { ForcePasswordChangePage } from './ForcePasswordChangePage';

jest.mock('../context/AuthContext', () => ({ useAuth: () => ({
  token: 'fixture-token', profile: { names: 'Usuario de prueba' },
  logout: jest.fn(), refreshProfile: jest.fn(),
}) }));
jest.mock('../../../components/ui/PageHeader', () => ({ PageInfoButton: () => null }));
jest.mock('../../../components/ui/ThemeToggle', () => ({ ThemeToggle: () => null }));

const originalFetch = global.fetch;
afterEach(() => { global.fetch = originalFetch; });

test('el cambio de contraseña explica el fallo sin mostrar SQL ni cambiar la alerta', async () => {
  global.fetch = jest.fn(async () => ({
    ok: false, status: 500, headers: { get: () => 'application/json' },
    json: async () => ({ message: 'JDBC exception executing SQL [select password from accounts for update of a1_0]' }),
  }));
  render(<ForcePasswordChangePage />);
  fireEvent.change(screen.getByLabelText('Contraseña actual'), { target: { value: 'Temporary-42' } });
  fireEvent.change(screen.getByLabelText('Nueva contraseña'), { target: { value: 'Different-42' } });
  fireEvent.change(screen.getByLabelText('Confirmar contraseña'), { target: { value: 'Different-42' } });
  fireEvent.click(screen.getByRole('button', { name: 'Actualizar contraseña' }));
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent('No pudimos cambiar tu contraseña en este momento');
  expect(alert).toHaveTextContent('comunícalo a administración');
  expect(alert).not.toHaveTextContent(/JDBC|select|a1_0|accounts/);
  expect(screen.getByLabelText('Nueva contraseña')).toHaveValue('Different-42');
});
