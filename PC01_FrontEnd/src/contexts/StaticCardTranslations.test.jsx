/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          StaticCardTranslations.test.jsx
 * @fecha         2026-12-06 22:13:04
 * @nota          Comprueba el comportamiento de el módulo Static Card Translations mediante pruebas de regresión.
 */

import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { LanguageProvider, useLanguage, translateUiText } from './LanguageContext';
import { StaffHomePage } from '../features/dashboard/pages/StaffHomePage';
import { SectionCard } from '../components/ui/SectionCard';
import { WorkflowCard } from '../components/ui/WorkflowCard';
import { DataTable } from '../components/ui/DataTable';
import { UserContent } from '../components/ui/UserContent';
import { DataInspector } from '../features/records/components/DataInspector';
import { workflowCopy } from '../config/roleExperience';

let mockRoles = ['ROLE_ADMIN'];
jest.mock('../features/auth/context/AuthContext', () => ({ useAuth: () => ({ token: 'fixture', roles: mockRoles }) }));
jest.mock('../api/client', () => ({ apiRequest: jest.fn(() => Promise.resolve([])), apiUrl: (path) => path, getApiBaseUrl: () => '' }));

function Controls() {
  const { setLanguage } = useLanguage();
  return <><button onClick={() => setLanguage('es')}>ES</button><button onClick={() => setLanguage('en')}>EN</button><button onClick={() => setLanguage('fr')}>FR</button><button onClick={() => setLanguage('qu')}>QU</button></>;
}
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)));
function mount(children, language = 'es') {
  localStorage.setItem('sgp-language', language);
  return render(<LanguageProvider><Controls />{children}</LanguageProvider>);
}
afterEach(() => { localStorage.removeItem('sgp-language'); });

test.each([
  ['en', 'Manage users', 'Choose a user type, then the account you need to manage.'],
  ['fr', 'Gérer les utilisateurs', 'Choisissez un type d’utilisateur, puis le compte à gérer.'],
  ['qu', 'Rurakkunata kamachiy', 'Rurak niraqta akllay, chaymanta kamachinayki yupayta akllay.'],
])('translates actual home card titles and full explanations in %s', async (language, title, description) => {
  mockRoles = ['ROLE_ADMIN'];
  mount(<StaffHomePage />, language);
  await settle();
  const card = screen.getByRole('button', { name: `${title} ${description}` });
  expect(within(card).getByText(description)).toBeInTheDocument();
  expect(screen.queryByText('Gestionar usuarios')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'ES', exact: true }));
  await settle();
  expect(screen.getByText('Gestionar usuarios')).toBeInTheDocument();
  expect(screen.getByText('Elige un tipo de usuario y después la cuenta que necesitas administrar.')).toBeInTheDocument();
});

test.each(['ROLE_DIRECTOR_PRACTICAS', 'ROLE_TUTOR_PRACTICAS', 'ROLE_TUTOR_INSTITUCIONAL'])('translates staff tasks without changing role permissions: %s', async (role) => {
  mockRoles = [role];
  mount(<StaffHomePage />, 'en');
  await settle();
  expect(screen.getByText('Progress and pending tasks')).toBeInTheDocument();
  expect(screen.getByText('View indicators and open the pending tasks in your queues.')).toBeInTheDocument();
  expect(screen.queryByText('Manage users')).not.toBeInTheDocument();
});

test('translates card copy and asynchronously loaded records while preserving colliding student text', async () => {
  const userText = 'Selecciona un paralelo y abre la práctica del estudiante que necesitas atender.';
  function Records({ text }) {
    return <>
      <WorkflowCard title="Paralelos y estudiantes" description={userText} />
      <WorkflowCard contentTitle title="Mis documentos" description="Consulta el estado del documento y las acciones disponibles para tu rol." />
      <SectionCard title="Mis documentos" description="Revisa el estado de tus documentos y la siguiente acción pendiente.">
        <p data-testid="student"><UserContent>{text}</UserContent></p>
        <DataTable columns={[{ key: 'description', header: 'Descripción' }, { key: 'status', header: 'Estado' }]}
          rows={[{ id: 1, description: userText, status: 'APPROVED' }]} />
      </SectionCard>
    </>;
  }
  const { rerender } = mount(<Records text="Guardar" />, 'en');
  await settle();
  expect(screen.getByText('Classes and students')).toBeInTheDocument();
  expect(screen.getByText('Select a class and open the practice of the student you need to assist.')).toBeInTheDocument();
  expect(screen.getByTestId('student')).toHaveTextContent('Guardar');
  expect(screen.getByText('Description')).toBeInTheDocument();
  expect(screen.getByText('Approved')).toBeInTheDocument();
  expect(screen.getByText(userText)).toHaveAttribute('translate', 'no');
  expect(screen.getByRole('button', { name: /^Mis documentos View the document status/ })).toBeInTheDocument();
  rerender(<LanguageProvider><Controls /><Records text={userText} /></LanguageProvider>);
  await settle();
  expect(screen.getByTestId('student')).toHaveTextContent(userText);
  fireEvent.click(screen.getByRole('button', { name: 'FR', exact: true }));
  await settle();
  expect(screen.getByTestId('student')).toHaveTextContent(userText);
  fireEvent.click(screen.getByRole('button', { name: 'ES', exact: true }));
  await settle();
  expect(screen.getByTestId('student')).toHaveTextContent(userText);
});

test('protects document paragraphs and tutor feedback while translating static detail headings', async () => {
  mount(<DataInspector data={{ id: 7, status: 'DRAFT', presentation: 'Guardar cambios', methodology: 'Mis documentos', conclusions: 'Resumen de actividad y tareas pendientes.' }} moduleId="activity-plans" />, 'en');
  await settle();
  expect(screen.getByText('Approval status')).toBeInTheDocument();
  expect(screen.getByText('Guardar cambios')).toBeInTheDocument();
  expect(screen.getByText('Mis documentos')).toBeInTheDocument();
  expect(screen.getByText('Resumen de actividad y tareas pendientes.')).toBeInTheDocument();
});

test('translates role instructions and numeric card summaries while preserving whitespace', () => {
  expect(translateUiText(workflowCopy('photos', ['ROLE_ESTUDIANTE']), 'en')).toBe('Add photos of your active practice and view your recorded evidence.');
  expect(translateUiText(workflowCopy('photos', ['ROLE_ADMIN']), 'en')).toBe('View evidence in the system. Search by student, class or description to find a photo.');
  expect(translateUiText('  12 práctica(s)\n', 'en')).toBe('  12 practice(s)\n');
  expect(translateUiText('3 entrevista(s) · 8 jornada(s)', 'fr')).toBe('3 entretien(s) · 8 journée(s)');
  expect(translateUiText('Hola, texto libre del estudiante', 'en')).toBe('Hola, texto libre del estudiante');
});

test('translates inside the actual app shell that disables external browser translation', async () => {
  document.documentElement.setAttribute('translate', 'no');
  document.body.setAttribute('translate', 'no');
  try {
    mount(<div id="root" translate="no"><SectionCard title="Mis documentos" description="Revisa el estado de tus documentos y la siguiente acción pendiente."><p translate="no">Guardar cambios</p></SectionCard></div>, 'en');
    await settle();
    expect(screen.getByText('My documents')).toBeInTheDocument();
    expect(screen.getByText('Check your document status and the next pending action.')).toBeInTheDocument();
    expect(screen.getByText('Guardar cambios')).toBeInTheDocument();
  } finally {
    document.documentElement.removeAttribute('translate');
    document.body.removeAttribute('translate');
  }
});

test('translates explicitly marked section choices and preserves data-backed choices', async () => {
  mount(<>
    <select data-sgp-translate="" aria-label="Apartado de la práctica"><option>Documentos y evaluación</option><option>Evidencias</option></select>
    <select aria-label="Paralelo"><option>Mis documentos</option></select>
  </>, 'en');
  await settle();
  expect(screen.getByRole('option', { name: 'Documents and assessment' })).toBeInTheDocument();
  expect(screen.getByRole('option', { name: 'Evidence' })).toBeInTheDocument();
  expect(screen.getByRole('option', { name: 'Mis documentos' })).toBeInTheDocument();
});
