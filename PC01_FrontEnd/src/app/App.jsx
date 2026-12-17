/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          App.jsx
 * @fecha         2026-11-09 11:08:16
 * @nota          Compone la aplicación web y resuelve las rutas según la sesión y los permisos del usuario.
 */

import { StaffHomePage } from '../features/dashboard/pages/StaffHomePage';
import { InstitutionWorkPage } from '../features/institutions/pages/InstitutionWorkPage';
import { MyInstitutionProfilePage } from '../features/institutions/pages/MyInstitutionProfilePage';
import { PracticeWorkspacePage } from '../features/practices/pages/PracticeWorkspacePage';
/**
 * APP.JS - Componente Raíz de la Aplicación
 * 
 * Este es el componente principal de ReactJS que:
 * 1. Proporciona autenticación global mediante AuthProvider
 * 2. Controla la navegación entre páginas según roles
 * 3. Maneja el enrutamiento por hash (#)
 * 4. Verifica permisos de acceso para cada sección
 * 
 * Flujo:
 * - Verifica si usuario está autenticado (token)
 * - Si no: muestra LoginPage o RegisterPage
 * - Si sí: muestra AppLayout con la página correspondiente
 */
import { InstitutionalProvider } from "../contexts/InstitutionalContext";
import { LanguageProvider } from "../contexts/LanguageContext";
import { AuthProvider, useAuth } from "../features/auth/context/AuthContext";
import { canAccess, NAV_ITEMS } from "../config/navigation";
import { AppLayout } from "./layout/AppLayout";
import { AccountsPage } from "../features/accounts/pages/AccountsPage";
import { CoursesPage } from "../features/courses/pages/CoursesPage";
import { DashboardPage } from "../features/dashboard/pages/DashboardPage";
import { DidacticPlansPage } from "../features/documents/pages/DidacticPlansPage";
import { DocumentsPage } from "../features/documents/pages/DocumentsPage";
import { ForcePasswordChangePage } from "../features/auth/pages/ForcePasswordChangePage";
import { EvidenceViewerPage } from "../features/evidence/pages/EvidenceViewerPage";
import { LocationsPage } from "../features/catalogs/pages/LocationsPage";
import { LoginPage } from "../features/auth/pages/LoginPage";
import { NotificationsPage } from "../features/notifications/pages/NotificationsPage";
import { RegisterStudentPage } from "../features/auth/pages/RegisterStudentPage";
import { PhotosPage } from "../features/evidence/pages/PhotosPage";
import { ObservationFormsPage, PracticeFormsPage } from "../features/practice-forms/pages/PracticeFormsPage";
import { PracticeInstitutionsPage } from "../features/institutions/pages/PracticeInstitutionsPage";
import { PracticeArchivePage } from "../features/practices/pages/PracticeArchivePage";
import { ProfilePage } from "../features/accounts/pages/ProfilePage";
import { ReportsPage } from "../features/reports/pages/ReportsPage";
import { SchedulesPage } from "../features/schedules/pages/SchedulesPage";
import { UniversitiesPage } from "../features/catalogs/pages/UniversitiesPage";
import { Alert } from "../components/ui/Alert";
import { SecondaryButton } from "../components/ui/ActionBar";
import { ConfirmProvider } from "../components/ui/ConfirmDialog";
import { SectionCard } from "../components/ui/SectionCard";
import { Skeleton } from "../components/ui/Skeleton";
import { getBaseRoute, getNestedRoute, useHashRoute } from "../utils/routes";
import AccessibilityWidget from "../components/accessibility/AccessibilityWidget";
import { useButtonTooltips } from "../hooks/useButtonTooltips";
import { WorkflowCard } from "../components/ui/WorkflowCard";
import { setHashRoute } from "../utils/routes";
import { BookOpenCheck, GraduationCap } from 'lucide-react';
import { PageHeader } from '../components/ui/PageHeader';

/**
 * Mapeo de rutas a componentes
 * Las claves son los IDs de ruta (lo que va después de #/)
 * Los valores son los componentes a renderizar
 * Ejemplo: #/dashboard → renderiza DashboardPage
 */
const PAGES = {
  dashboard: StaffHomePage,
  'my-institution-profile': MyInstitutionProfilePage,
  "institution-work": InstitutionWorkPage,
  practices: PracticeWorkspacePage,
  overview: DashboardPage,
  notifications: NotificationsPage,
  profile: ProfilePage,
  photos: PhotosPage,
  forms: PracticeFormsPage,
  "observation-forms": ObservationFormsPage,
  courses: CoursesPage,
  "practice-archive": PracticeArchivePage,
  "didactic-plans": DidacticPlansPage,
  documents: DocumentsPage,
  schedules: SchedulesPage,
  institutions: PracticeInstitutionsPage,
  universities: UniversitiesPage,
  accounts: AccountsPage,
  locations: LocationsPage,
  reports: ReportsPage,
  //register: RegisterStudentPage,
};

/**
 * AppShell - Componente que gestiona la lógica de autenticación y navegación
 * - Obtiene la ruta actual del hash (#)
 * - Obtiene el token y roles del contexto de autenticación
 * - Decide qué mostrar basado en si está autenticado
 */
export function AppShell() {
  const route = useHashRoute();
  const baseRoute = getBaseRoute(route);
  const nestedRoute = getNestedRoute(route);
  const { token, roles, activeRole, needsPracticeRoleMode, setActiveRole, loadingProfile, profileError, profile, refreshProfile } = useAuth();

  // Si no hay token, mostrar páginas públicas (login, registro)
  if (!token) {
    if (route === "register") {
      return <RegisterStudentPage />;
    }
    // Por defecto, mostrar login
    return <LoginPage />;
  }

  // Do not mount a role-specific page while the authenticated profile is unknown.
  // The first render happens before AuthProvider's profile-loading effect.
  if (loadingProfile || !profile) {
    return <AppLayout route="dashboard">
      {profileError ? <SectionCard title="No se pudo cargar tu perfil">
        <Alert tone="error">{profileError}</Alert>
        <SecondaryButton onClick={refreshProfile}>Reintentar</SecondaryButton>
      </SectionCard> : <SectionCard><p role="status">Cargando tu perfil…</p><Skeleton lines={5} /></SectionCard>}
    </AppLayout>;
  }

  if (!loadingProfile && profile?.passwordChangeRequired) {
    return <ForcePasswordChangePage />;
  }

  if (needsPracticeRoleMode && !activeRole) {
    return <AppLayout route="dashboard">
      <section className="mx-auto grid w-full max-w-5xl gap-5 py-8">
        <PageHeader title="¿Cómo quieres trabajar hoy?" description="Tu cuenta tiene dos responsabilidades. Elige el espacio que necesitas; puedes cambiarlo desde el menú de tu cuenta." />
        <div className="grid gap-4 md:grid-cols-2">
          <WorkflowCard title="Dirección de prácticas" description="Consulta y coordina todas las prácticas de tu carrera, revisa pendientes y administra sus paralelos." Icon={GraduationCap} area="academic" onClick={() => { setActiveRole('ROLE_DIRECTOR_PRACTICAS'); setHashRoute('dashboard'); }} />
          <WorkflowCard title="Tutoría de prácticas" description="Entra a los cursos y paralelos que tienes asignados como tutor de prácticas." Icon={BookOpenCheck} area="practice" onClick={() => { setActiveRole('ROLE_TUTOR_PRACTICAS'); setHashRoute('dashboard'); }} />
        </div>
      </section>
    </AppLayout>;
  }

  if (baseRoute === "evidence-viewer") {
    return (
      <AppLayout route="photos">
        {profileError && <Alert tone="error">{profileError}</Alert>}
        {loadingProfile ? (
          <SectionCard>
            <Skeleton lines={5} />
          </SectionCard>
        ) : (
          <EvidenceViewerPage />
        )}
      </AppLayout>
    );
  }
  // Verificar que el usuario tenga acceso a la ruta actual según sus roles
  // Si no tiene acceso, redirigir a dashboard
  const navItem = NAV_ITEMS.find((item) => item.id === baseRoute);
  const nestedNavItem = navItem?.children?.find(
    (item) => item.id === `${baseRoute}/${nestedRoute}` || item.moduleId === nestedRoute
  );
  const safeRoute = navItem && canAccess(navItem, roles) ? baseRoute : "dashboard";
  const safeRouteChild =
    safeRoute === baseRoute && nestedNavItem && canAccess(nestedNavItem, roles)
      ? nestedNavItem.moduleId || nestedRoute
      : undefined;
  // Obtener el componente de página a renderizar
  const Page = PAGES[safeRoute] || DashboardPage;

  return (
    <AppLayout route={safeRoute} routeChild={safeRouteChild}>
      {profileError && <Alert tone="error">{profileError}</Alert>}
      {loadingProfile ? (
        <SectionCard>
          <Skeleton lines={5} />
        </SectionCard>
      ) : (
        <Page key={safeRoute} route={route} activeModuleId={safeRouteChild} />
      )}
    </AppLayout>
  );
}

/**
 * Componente App principal
 * Envuelve todo con AuthProvider para proporcionar autenticación global
 */
function App() {
  useButtonTooltips();

  return (
    <LanguageProvider>
      <InstitutionalProvider>
        <AuthProvider>
          <ConfirmProvider>
            <AppShell />
            <AccessibilityWidget />
          </ConfirmProvider>
        </AuthProvider>
      </InstitutionalProvider>
    </LanguageProvider>
  );
}

export default App;
