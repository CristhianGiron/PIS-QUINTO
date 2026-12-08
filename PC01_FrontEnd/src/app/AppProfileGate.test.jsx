/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          AppProfileGate.test.jsx
 * @fecha         2026-12-07 00:16:52
 * @nota          Comprueba el comportamiento de el módulo App Profile Gate mediante pruebas de regresión.
 */

import { fireEvent, render, screen } from '@testing-library/react';
import { AppShell } from './App';
const mockRefresh = jest.fn();
let mockAuth;
jest.mock('../features/auth/context/AuthContext', () => ({ useAuth: () => mockAuth }));
jest.mock('../utils/routes', () => ({ ...jest.requireActual('../utils/routes'), useHashRoute: () => 'dashboard' }));
jest.mock('./layout/AppLayout', () => ({ AppLayout: ({children}) => <main>{children}</main> }));
jest.mock('../features/dashboard/pages/StaffHomePage', () => ({ StaffHomePage: () => <p>Trabajo del rol cargado</p> }));
beforeEach(() => { mockRefresh.mockClear(); mockAuth={token:'fixture',roles:[],profile:null,loadingProfile:false,profileError:'',refreshProfile:mockRefresh}; });
test('does not mount a role page before the profile-loading effect begins', () => {
 const view=render(<AppShell />);
 expect(screen.getByRole('status')).toHaveTextContent('Cargando tu perfil');
 expect(screen.queryByText('Trabajo del rol cargado')).not.toBeInTheDocument();
 mockAuth={...mockAuth,roles:['ROLE_ADMIN'],profile:{id:1}};
 view.rerender(<AppShell />);
 expect(screen.getByText('Trabajo del rol cargado')).toBeInTheDocument();
});
test('a profile error offers retry without mounting a fallback page with unknown permissions', () => {
 mockAuth.profileError='No se pudo consultar el perfil';
 render(<AppShell />);
 expect(screen.queryByText('Trabajo del rol cargado')).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Reintentar'}));
 expect(mockRefresh).toHaveBeenCalledTimes(1);
});
