/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          LanguageContext.test.jsx
 * @fecha         2026-12-06 22:13:04
 * @nota          Comprueba el comportamiento de el módulo Language Context mediante pruebas de regresión.
 */

import { act, fireEvent, render, screen } from '@testing-library/react';
import { LanguageProvider, useLanguage } from './LanguageContext';
import { useButtonTooltips } from '../hooks/useButtonTooltips';

function LanguageProbe({ label = 'Guardar cambios', title = 'Guardar', loading = false }) {
  const { language, setLanguage, t } = useLanguage();
  useButtonTooltips();
  return (
    <div>
      <span data-testid="label" title={title}>{label}</span>
      <button type="button" onClick={() => setLanguage('es')}>Español</button>
      <button type="button" onClick={() => setLanguage('en')}>English</button>
      <button type="button" onClick={() => setLanguage('fr')}>Français</button>
      <button type="button" onClick={() => setLanguage('qu')}>Kichwa</button>
      <button type="button" data-testid="submit">{t(loading ? 'login.loading' : 'login.submit')}</button>
      <input aria-label={title} placeholder={title} defaultValue="Guardar" />
      <div data-sgp-no-translate><span title="Guardar">Guardar</span></div>
      <output>{language}</output>
    </div>
  );
}

const nextTurn = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)));

beforeEach(() => {
  window.localStorage.setItem('sgp-language', 'es');
});

afterEach(() => {
  window.localStorage.removeItem('sgp-language');
  jest.restoreAllMocks();
});

function renderProbe(props = {}) {
  return render(<LanguageProvider><LanguageProbe {...props} /></LanguageProvider>);
}

test('translation observers settle and let the browser process its next task in every language', async () => {
  const NativeObserver = window.MutationObserver;
  const deliveries = [];
  jest.spyOn(window, 'MutationObserver').mockImplementation((callback) => {
    const counter = { count: 0 };
    deliveries.push(counter);
    const observer = new NativeObserver((records) => {
      counter.count += 1;
      // Bound a regression so the test can fail instead of starving Jest's timers.
      if (counter.count >= 20) {
        observer.disconnect();
        return;
      }
      callback(records, observer);
    });
    return observer;
  });
  renderProbe();

  for (const name of ['Español', 'English', 'Français', 'Kichwa', 'Español']) {
    fireEvent.click(screen.getByRole('button', { name }));
    screen.getByTestId('label').appendChild(document.createTextNode(' '));
    await nextTurn();
    expect(deliveries.every(({ count }) => count < 20)).toBe(true);
  }
});

test('applies translations and restores Spanish text and accessible attributes', async () => {
  renderProbe();
  fireEvent.click(screen.getByRole('button', { name: 'English' }));
  await nextTurn();
  expect(screen.getByTestId('label')).toHaveTextContent('Save changes');
  expect(screen.getByTestId('label')).toHaveAttribute('title', 'Save');
  expect(screen.getByRole('textbox')).toHaveAttribute('placeholder', 'Save');
  expect(document.documentElement).toHaveAttribute('lang', 'en');

  fireEvent.click(screen.getByRole('button', { name: 'Français' }));
  await nextTurn();
  expect(screen.getByTestId('label')).toHaveTextContent('Enregistrer les modifications');
  fireEvent.click(screen.getByRole('button', { name: 'Español' }));
  await nextTurn();
  expect(screen.getByTestId('label')).toHaveTextContent('Guardar cambios');
  expect(screen.getByTestId('label')).toHaveAttribute('title', 'Guardar');
  expect(screen.getByRole('textbox')).toHaveAttribute('placeholder', 'Guardar');
});

test('preserves React text and attribute updates instead of restoring stale values', async () => {
  const { rerender } = renderProbe();
  fireEvent.click(screen.getByRole('button', { name: 'English' }));
  rerender(<LanguageProvider><LanguageProbe label="Eliminar" title="Cerrar" loading /></LanguageProvider>);
  await nextTurn();
  expect(screen.getByTestId('label')).toHaveTextContent('Delete');
  expect(screen.getByTestId('label')).toHaveAttribute('title', 'Close');
  expect(screen.getByRole('textbox')).toHaveAttribute('aria-label', 'Close');
  expect(screen.getByTestId('submit')).toHaveTextContent('Signing in…');

  fireEvent.click(screen.getByRole('button', { name: 'Español' }));
  await nextTurn();
  expect(screen.getByTestId('label')).toHaveTextContent('Eliminar');
  expect(screen.getByTestId('label')).toHaveAttribute('title', 'Cerrar');
  expect(screen.getByTestId('submit')).toHaveTextContent('Ingresando…');
});

test('keeps changing Spanish content and translates asynchronously inserted UI', async () => {
  const { rerender } = renderProbe();
  rerender(<LanguageProvider><LanguageProbe label="Eliminar" title="Cerrar" loading /></LanguageProvider>);
  await nextTurn();
  expect(screen.getByTestId('label')).toHaveTextContent('Eliminar');
  expect(screen.getByTestId('submit')).toHaveTextContent('Ingresando…');
  fireEvent.click(screen.getByRole('button', { name: 'English' }));
  const added = document.createElement('span');
  added.textContent = 'Buscar';
  added.title = 'Buscar';
  screen.getByTestId('label').after(added);
  await nextTurn();
  expect(added).toHaveTextContent('Search');
  expect(added).toHaveAttribute('title', 'Search');
});

test('respects excluded content and input values', async () => {
  renderProbe();
  fireEvent.click(screen.getByRole('button', { name: 'English' }));
  await nextTurn();
  expect(document.querySelector('[data-sgp-no-translate] span')).toHaveTextContent('Guardar');
  expect(document.querySelector('[data-sgp-no-translate] span')).toHaveAttribute('title', 'Guardar');
  expect(screen.getByRole('textbox')).toHaveValue('Guardar');
});

test('loads the saved language and disconnects translation on unmount', async () => {
  window.localStorage.setItem('sgp-language', 'en');
  const { unmount } = renderProbe();
  await nextTurn();
  expect(screen.getByTestId('label')).toHaveTextContent('Save changes');
  unmount();
  const added = document.createElement('span');
  added.textContent = 'Guardar';
  document.body.appendChild(added);
  await nextTurn();
  expect(added).toHaveTextContent('Guardar');
  added.remove();
});
