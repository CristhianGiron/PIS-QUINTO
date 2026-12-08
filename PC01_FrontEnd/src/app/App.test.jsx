/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          App.test.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Comprueba el comportamiento de el módulo App mediante pruebas de regresión.
 */

import { act, render, screen } from '@testing-library/react';
import App from './App';

afterEach(() => window.localStorage.removeItem('sgp-language'));

test.each([
  ['es', 'Iniciar sesión', 'Entrar al sistema'],
  ['en', 'Sign in', 'Sign in'],
  ['fr', 'Se connecter', 'Entrer dans le système'],
  ['qu', 'Yaykuy', 'Sistema-man yaykuy'],
])('renders a responsive login screen in %s', async (language, title, submit) => {
  window.localStorage.setItem('sgp-language', language);
  render(<App />);

  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
  expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: submit })).toBeInTheDocument();
});
