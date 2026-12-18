/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          LanguageContext.jsx
 * @fecha         2026-12-06 22:13:04
 * @nota          Gestiona el estado y la integración de LanguageContext en la interfaz React.
 */

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { cardMessages, countMessages } from '../i18n/cardMessages';
import { workflowMessages } from '../i18n/workflowMessages';
import { interfaceMessages } from '../i18n/interfaceMessages';

export const SUPPORTED_LANGUAGES = [
  { code: 'es', label: 'Español', shortLabel: 'ES' },
  { code: 'en', label: 'English', shortLabel: 'EN' },
  { code: 'qu', label: 'Kichwa', shortLabel: 'QU' },
  { code: 'fr', label: 'Français', shortLabel: 'FR' },
];

const messages = {
  es: {
    'language.selector': 'Seleccionar idioma',
    'common.home': 'Inicio',
    'common.search': 'Buscar en la plataforma',
    'common.searchPlaceholder': 'Buscar pantallas, módulos, textos o acciones',
    'common.clearSearch': 'Limpiar búsqueda',
    'common.noResults': 'No hay coincidencias. Prueba con el nombre de una pantalla, módulo o acción.',
    'common.user': 'Usuario',
    'common.logout': 'Cerrar sesión',
    'common.openMenu': 'Abrir menu',
    'common.closeMenu': 'Cerrar menu',
    'common.skipContent': 'Saltar al contenido',
    'common.currentLocation': 'Ubicación actual',
    'login.title': 'Iniciar sesión',
    'login.username': 'Usuario o correo',
    'login.usernamePlaceholder': 'Tu usuario o correo registrado',
    'login.password': 'Contraseña',
    'login.passwordPlaceholder': 'Tu contraseña',
    'login.submit': 'Entrar al sistema',
    'login.loading': 'Ingresando…',
    'login.register': 'Registrar estudiante',
    'login.noAccount': '¿Aún no tienes una cuenta?',
    'login.capsLock': 'Bloq Mayús está activado.',
    'nav.dashboard': 'Inicio',
    'nav.notifications': 'Notificaciones',
    'nav.profile': 'Perfil',
    'nav.photos': 'Evidencias',
    'nav.forms': 'Entrevistas',
    'nav.observation-forms': 'Fichas de observación',
    'nav.courses': 'Asignaciones y grupos',
    'nav.practice-archive': 'Archivo de prácticas',
    'nav.didactic-plans': 'Planificaciones didácticas',
    'nav.documents': 'Documentos de práctica',
    'nav.schedules': 'Jornadas y asistencias',
    'nav.institutions': 'Instituciones',
    'nav.universities': 'Universidades',
    'nav.accounts': 'Usuarios',
    'nav.locations': 'Territorio',
    'nav.reports': 'Seguimiento general',
    'nav.practices': 'Prácticas',
    'nav.overview': 'Mis pendientes',
  },
  en: {
    'language.selector': 'Select language',
    'common.home': 'Home',
    'common.search': 'Search the platform',
    'common.searchPlaceholder': 'Search screens, modules, text or actions',
    'common.clearSearch': 'Clear search',
    'common.noResults': 'No matches found. Try a screen, module or action name.',
    'common.user': 'User',
    'common.logout': 'Sign out',
    'common.openMenu': 'Open menu',
    'common.closeMenu': 'Close menu',
    'common.skipContent': 'Skip to content',
    'common.currentLocation': 'Current location',
    'login.title': 'Sign in',
    'login.username': 'Username or email',
    'login.usernamePlaceholder': 'Your registered username or email',
    'login.password': 'Password',
    'login.passwordPlaceholder': 'Your password',
    'login.submit': 'Sign in',
    'login.loading': 'Signing in…',
    'login.register': 'Register student',
    'login.noAccount': 'Do not have an account yet?',
    'login.capsLock': 'Caps Lock is on.',
    'nav.dashboard': 'Home',
    'nav.notifications': 'Notifications',
    'nav.profile': 'Profile',
    'nav.photos': 'Evidence',
    'nav.forms': 'Interviews',
    'nav.observation-forms': 'Observation forms',
    'nav.courses': 'Classes and practices',
    'nav.practice-archive': 'Practice archive',
    'nav.didactic-plans': 'Didactic plans',
    'nav.documents': 'Practice documents',
    'nav.schedules': 'Schedules and attendance',
    'nav.institutions': 'Institutions',
    'nav.universities': 'Universities',
    'nav.accounts': 'Users',
    'nav.locations': 'Locations',
    'nav.reports': 'Overall tracking',
    'nav.practices': 'Practices',
    'nav.overview': 'My tasks',
  },
  qu: {
    'language.selector': 'Shimikuna akllay',
    'common.home': 'Wasi',
    'common.search': 'Sistema ukhupi maskay',
    'common.searchPlaceholder': 'Pantallakunata, ñankunata, qillqakunata utaq ruraykunata maskay',
    'common.clearSearch': 'Maskasqata pichay',
    'common.noResults': 'Mana taririnchu. Pantalla, módulo utaq ruray shutita maskay.',
    'common.user': 'Rurak',
    'common.logout': 'Yaykushqamanta lluqsiy',
    'common.openMenu': 'Menu kichay',
    'common.closeMenu': 'Menu wichqay',
    'common.skipContent': 'Samichi qillqaman ririy',
    'common.currentLocation': 'Kunan tiyay',
    'login.title': 'Yaykuy',
    'login.username': 'Rurak shutiyki utaq correo',
    'login.usernamePlaceholder': 'Qillqasqa rurak shutiyki utaq correo',
    'login.password': 'Pakasqa rimay',
    'login.passwordPlaceholder': 'Pakasqa rimayniyki',
    'login.submit': 'Sistema-man yaykuy',
    'login.loading': 'Yaykuchkan…',
    'login.register': 'Yachaqta qillqachiy',
    'login.noAccount': 'Manaraqcu yupayniyki tiyanchu?',
    'login.capsLock': 'Mayúsculas aktibo.',
    'nav.dashboard': 'Wasi',
    'nav.notifications': 'Willakuykuna',
    'nav.profile': 'Rurak willay',
    'nav.photos': 'Rikuchiykuna',
    'nav.forms': 'Tapukuykuna',
    'nav.observation-forms': 'Qhaway hoja-kuna',
    'nav.courses': 'Kursukuna, ruraykuna',
    'nav.practice-archive': 'Ruray archivuy',
    'nav.didactic-plans': 'Yachachiy plan-kuna',
    'nav.documents': 'Ruray qillqakuna',
    'nav.schedules': 'Pacha, haykuy',
    'nav.institutions': 'Institucionkuna',
    'nav.universities': 'Universidadkuna',
    'nav.accounts': 'Rurakkuna',
    'nav.locations': 'Tiyaykuna',
    'nav.reports': 'Katikuy general',
    'nav.practices': 'Ruraykuna',
    'nav.overview': 'Ñuqap ruraykuna',
  },
  fr: {
    'language.selector': 'Choisir la langue',
    'common.home': 'Accueil',
    'common.search': 'Rechercher dans la plateforme',
    'common.searchPlaceholder': 'Rechercher des écrans, modules, textes ou actions',
    'common.clearSearch': 'Effacer la recherche',
    'common.noResults': 'Aucun résultat. Essayez le nom d’un écran, module ou action.',
    'common.user': 'Utilisateur',
    'common.logout': 'Se déconnecter',
    'common.openMenu': 'Ouvrir le menu',
    'common.closeMenu': 'Fermer le menu',
    'common.skipContent': 'Aller au contenu',
    'common.currentLocation': 'Emplacement actuel',
    'login.title': 'Se connecter',
    'login.username': 'Nom d’utilisateur ou e-mail',
    'login.usernamePlaceholder': 'Votre nom d’utilisateur ou e-mail enregistré',
    'login.password': 'Mot de passe',
    'login.passwordPlaceholder': 'Votre mot de passe',
    'login.submit': 'Entrer dans le système',
    'login.loading': 'Connexion…',
    'login.register': 'Inscrire un étudiant',
    'login.noAccount': 'Vous n’avez pas encore de compte ?',
    'login.capsLock': 'Verrouillage majuscule activé.',
    'nav.dashboard': 'Accueil',
    'nav.notifications': 'Notifications',
    'nav.profile': 'Profil',
    'nav.photos': 'Pièces justificatives',
    'nav.forms': 'Entretiens',
    'nav.observation-forms': 'Fiches d’observation',
    'nav.courses': 'Cours et pratiques',
    'nav.practice-archive': 'Archives des pratiques',
    'nav.didactic-plans': 'Plans didactiques',
    'nav.documents': 'Documents de pratique',
    'nav.schedules': 'Horaires et présences',
    'nav.institutions': 'Institutions',
    'nav.universities': 'Universités',
    'nav.accounts': 'Utilisateurs',
    'nav.locations': 'Territoire',
    'nav.reports': 'Suivi général',
    'nav.practices': 'Pratiques',
    'nav.overview': 'Mes tâches',
  },
};

function normalizeLanguage(value) {
  const code = String(value || '').toLowerCase().split(/[-_]/)[0];
  return SUPPORTED_LANGUAGES.some((language) => language.code === code) ? code : 'es';
}

const sharedTranslations = {
  en: {
    'Apariencia': 'Appearance',
    'Idioma': 'Language',
    'Modo de pantalla': 'Screen mode',
    'Paleta de colores': 'Color palette',
    'Claro': 'Light',
    'Oscuro': 'Dark',
    'Sistema': 'System',
    'Mi perfil': 'My profile',
    'Consulta y actualiza tus datos': 'View and update your details',
    'Cuenta y apariencia': 'Account and appearance',
    'Menú de cuenta': 'Account menu',
    'Cuenta y preferencias': 'Account and preferences',
    'Cerrar menú de cuenta': 'Close account menu',
    'Roles de la cuenta': 'Account roles',
    'Buscar': 'Search',
    'Cancelar': 'Cancel',
    'Guardar': 'Save',
    'Guardar cambios': 'Save changes',
    'Editar': 'Edit',
    'Eliminar': 'Delete',
    'Agregar': 'Add',
    'Añadir': 'Add',
    'Crear': 'Create',
    'Crear usuario': 'Create user',
    'Nuevo': 'New',
    'Cerrar': 'Close',
    'Confirmar': 'Confirm',
    'Aceptar': 'Accept',
    'Salir': 'Exit',
    'Volver': 'Back',
    'Anterior': 'Previous',
    'Siguiente': 'Next',
    'Enviar': 'Submit',
    'Revisar': 'Review',
    'Consultar': 'View',
    'Descargar': 'Download',
    'Subir': 'Upload',
    'Filtrar': 'Filter',
    'Filtros': 'Filters',
    'Limpiar': 'Clear',
    'Actualizar': 'Refresh',
    'Acciones': 'Actions',
    'Detalles': 'Details',
    'Información': 'Information',
    'Nombre': 'Name',
    'Apellidos': 'Last names',
    'Nombres': 'Names',
    'Correo': 'Email',
    'Correo electrónico': 'Email',
    'Usuario': 'User',
    'Estado': 'Status',
    'Activo': 'Active',
    'Inactivo': 'Inactive',
    'Activo/a': 'Active',
    'Pendiente': 'Pending',
    'Aprobado': 'Approved',
    'Rechazado': 'Rejected',
    'Observaciones': 'Observations',
    'Descripción': 'Description',
    'Fecha': 'Date',
    'Desde': 'From',
    'Hasta': 'To',
    'Hora': 'Time',
    'Tipo': 'Type',
    'Total': 'Total',
    'Sí': 'Yes',
    'No': 'No',
    'Todos': 'All',
    'Sin datos': 'No data',
    'No hay datos': 'No data',
    'No hay coincidencias': 'No matches',
    'No hay registros': 'No records',
    'Cargando…': 'Loading…',
    'Cargando': 'Loading',
    'Obligatorio': 'Required',
    'Opcional': 'Optional',
    'Estudiante': 'Student',
    'Estudiantes': 'Students',
    'Tutor': 'Tutor',
    'Docente': 'Teacher',
    'Institución': 'Institution',
    'Instituciones': 'Institutions',
    'Universidad': 'University',
    'Universidades': 'Universities',
    'Facultad': 'Faculty',
    'Carrera': 'Degree program',
    'Ciclo académico': 'Academic term',
    'Curso': 'Course',
    'Cursos': 'Courses',
    'Paralelo': 'Class group',
    'Paralelos': 'Class groups',
    'Práctica': 'Practice',
    'Prácticas': 'Practices',
    'Mis prácticas': 'My practices',
    'Prácticas y estudiantes': 'Practices and students',
    'Documento': 'Document',
    'Documentos': 'Documents',
    'Documentos de práctica': 'Practice documents',
    'Informe': 'Report',
    'Informes': 'Reports',
    'Reportes': 'Reports',
    'Evidencias': 'Evidence',
    'Mis evidencias': 'My evidence',
    'Evidencia': 'Evidence',
    'Foto': 'Photo',
    'Fotos': 'Photos',
    'Entrevista': 'Interview',
    'Entrevistas': 'Interviews',
    'Entrevistas asignadas': 'Assigned interviews',
    'Formulario': 'Form',
    'Formularios': 'Forms',
    'Ficha': 'Form',
    'Fichas': 'Forms',
    'Fichas de observación': 'Observation forms',
    'Mis fichas de observación': 'My observation forms',
    'Planificación': 'Planning',
    'Planificaciones': 'Plans',
    'Planificaciones didácticas': 'Didactic plans',
    'Jornada': 'Schedule',
    'Jornadas': 'Schedules',
    'Jornadas y asistencias': 'Schedules and attendance',
    'Asistencia': 'Attendance',
    'Asistencias': 'Attendance',
    'Horario': 'Schedule',
    'Horarios': 'Schedules',
    'Notificaciones': 'Notifications',
    'Perfil': 'Profile',
    'Configuración': 'Settings',
    'Configuraciones': 'Settings',
    'Cuenta': 'Account',
    'Acceso': 'Access',
    'Iniciar sesión': 'Sign in',
    'Cerrar sesión': 'Sign out',
    'Registrar estudiante': 'Register student',
    'Usuario o correo': 'Username or email',
    'Contraseña': 'Password',
    'Entrar al sistema': 'Sign in',
    'Ingresando…': 'Signing in…',
    'Inicio': 'Home',
    'Mi trabajo': 'My work',
    'Resumen': 'Summary',
    'Mis pendientes': 'My tasks',
    'Seguimiento general': 'Overall tracking',
    'Mis estudiantes': 'My students',
    'Mis estudiantes institucionales': 'My institutional students',
    'Mi institución': 'My institution',
    'Historial': 'History',
    'Historial de prácticas': 'Practice history',
    'Archivo': 'Archive',
    'Archivo de prácticas': 'Practice archive',
    'Territorio': 'Locations',
    'Ubicaciones': 'Locations',
    'Provincia': 'Province',
    'Cantón': 'Canton',
    'Parroquia': 'Parish',
    'Organización': 'Organization',
    'Institución educativa': 'Educational institution',
  },
  fr: {
    'Apariencia': 'Apparence',
    'Idioma': 'Langue',
    'Modo de pantalla': 'Mode d’affichage',
    'Paleta de colores': 'Palette de couleurs',
    'Claro': 'Clair',
    'Oscuro': 'Sombre',
    'Sistema': 'Système',
    'Mi perfil': 'Mon profil',
    'Consulta y actualiza tus datos': 'Consultez et modifiez vos données',
    'Cuenta y apariencia': 'Compte et apparence',
    'Buscar': 'Rechercher',
    'Cancelar': 'Annuler',
    'Guardar': 'Enregistrer',
    'Guardar cambios': 'Enregistrer les modifications',
    'Editar': 'Modifier',
    'Eliminar': 'Supprimer',
    'Agregar': 'Ajouter',
    'Añadir': 'Ajouter',
    'Crear': 'Créer',
    'Nuevo': 'Nouveau',
    'Cerrar': 'Fermer',
    'Confirmar': 'Confirmer',
    'Aceptar': 'Accepter',
    'Volver': 'Retour',
    'Anterior': 'Précédent',
    'Siguiente': 'Suivant',
    'Enviar': 'Envoyer',
    'Revisar': 'Examiner',
    'Consultar': 'Consulter',
    'Descargar': 'Télécharger',
    'Subir': 'Téléverser',
    'Filtrar': 'Filtrer',
    'Filtros': 'Filtres',
    'Limpiar': 'Effacer',
    'Actualizar': 'Actualiser',
    'Acciones': 'Actions',
    'Detalles': 'Détails',
    'Información': 'Informations',
    'Nombre': 'Nom',
    'Apellidos': 'Noms de famille',
    'Nombres': 'Prénoms',
    'Correo': 'E-mail',
    'Correo electrónico': 'E-mail',
    'Usuario': 'Utilisateur',
    'Contraseña': 'Mot de passe',
    'Estado': 'Statut',
    'Activo': 'Actif',
    'Inactivo': 'Inactif',
    'Pendiente': 'En attente',
    'Aprobado': 'Approuvé',
    'Rechazado': 'Rejeté',
    'Observaciones': 'Observations',
    'Descripción': 'Description',
    'Fecha': 'Date',
    'Desde': 'Du',
    'Hasta': 'Au',
    'Hora': 'Heure',
    'Tipo': 'Type',
    'Total': 'Total',
    'Sí': 'Oui',
    'No': 'Non',
    'Todos': 'Tous',
    'Sin datos': 'Aucune donnée',
    'No hay datos': 'Aucune donnée',
    'No hay registros': 'Aucun registre',
    'Cargando…': 'Chargement…',
    'Cargando': 'Chargement',
    'Obligatorio': 'Obligatoire',
    'Opcional': 'Facultatif',
    'Estudiante': 'Étudiant',
    'Estudiantes': 'Étudiants',
    'Tutor': 'Tuteur',
    'Docente': 'Professeur',
    'Institución': 'Institution',
    'Instituciones': 'Institutions',
    'Universidad': 'Université',
    'Universidades': 'Universités',
    'Facultad': 'Faculté',
    'Carrera': 'Programme d’études',
    'Ciclo académico': 'Cycle universitaire',
    'Curso': 'Cours',
    'Cursos': 'Cours',
    'Paralelo': 'Groupe',
    'Paralelos': 'Groupes',
    'Práctica': 'Stage',
    'Prácticas': 'Stages',
    'Mis prácticas': 'Mes stages',
    'Documento': 'Document',
    'Documentos': 'Documents',
    'Documentos de práctica': 'Documents de stage',
    'Informe': 'Rapport',
    'Informes': 'Rapports',
    'Reportes': 'Rapports',
    'Evidencias': 'Pièces justificatives',
    'Mis evidencias': 'Mes pièces',
    'Evidencia': 'Pièce justificative',
    'Foto': 'Photo',
    'Fotos': 'Photos',
    'Entrevista': 'Entretien',
    'Entrevistas': 'Entretiens',
    'Formularios': 'Formulaires',
    'Fichas de observación': 'Fiches d’observation',
    'Mis fichas de observación': 'Mes fiches d’observation',
    'Planificaciones didácticas': 'Plans didactiques',
    'Jornada': 'Horaire',
    'Jornadas': 'Horaires',
    'Jornadas y asistencias': 'Horaires et présences',
    'Asistencia': 'Présence',
    'Asistencias': 'Présences',
    'Horario': 'Horaire',
    'Horarios': 'Horaires',
    'Notificaciones': 'Notifications',
    'Perfil': 'Profil',
    'Configuración': 'Paramètres',
    'Configuraciones': 'Paramètres',
    'Cuenta': 'Compte',
    'Iniciar sesión': 'Se connecter',
    'Cerrar sesión': 'Se déconnecter',
    'Registrar estudiante': 'Inscrire un étudiant',
    'Usuario o correo': 'Nom d’utilisateur ou e-mail',
    'Entrar al sistema': 'Entrer dans le système',
    'Ingresando…': 'Connexion…',
    'Inicio': 'Accueil',
    'Resumen': 'Résumé',
    'Mis pendientes': 'Mes tâches',
    'Seguimiento general': 'Suivi général',
    'Mis estudiantes': 'Mes étudiants',
    'Mis estudiantes institucionales': 'Mes étudiants institutionnels',
    'Mi institución': 'Mon institution',
    'Historial': 'Historique',
    'Archivo': 'Archive',
    'Archivo de prácticas': 'Archives des stages',
    'Territorio': 'Territoire',
    'Ubicaciones': 'Emplacements',
    'Provincia': 'Province',
    'Cantón': 'Canton',
    'Parroquia': 'Paroisse',
  },
  qu: {
    'Apariencia': 'Qaway rikuy',
    'Idioma': 'Shimi',
    'Modo de pantalla': 'Pantalla rikuchiy',
    'Paleta de colores': 'Kulur pankakuna',
    'Claro': 'Kanchay',
    'Oscuro': 'Yanay',
    'Sistema': 'Sistema',
    'Mi perfil': 'Ñuqap willay',
    'Cuenta y apariencia': 'Yupaywan qaway rikuy',
    'Buscar': 'Maskay',
    'Cancelar': 'Tarpuy',
    'Guardar': 'Waqaychay',
    'Guardar cambios': 'Tikraykunata waqaychay',
    'Editar': 'Allichay',
    'Eliminar': 'Chinkachiy',
    'Agregar': 'Yapay',
    'Añadir': 'Yapay',
    'Crear': 'Kamariy',
    'Nuevo': 'Musuq',
    'Cerrar': 'Wichqay',
    'Confirmar': 'Uyakuy',
    'Aceptar': 'Chaskiy',
    'Volver': 'Kutiy',
    'Anterior': 'Ñawpaq',
    'Siguiente': 'Qatiq',
    'Enviar': 'Kachay',
    'Revisar': 'Qhawariy',
    'Consultar': 'Qhaway',
    'Descargar': 'Urayachiy',
    'Subir': 'Wichay',
    'Filtrar': 'Challay',
    'Filtros': 'Challakuna',
    'Limpiar': 'Pichay',
    'Actualizar': 'Musuqyachiy',
    'Acciones': 'Ruraykuna',
    'Detalles': 'Chaskikuna',
    'Información': 'Willay',
    'Nombre': 'Shuti',
    'Apellidos': 'Taytamama shutikuna',
    'Nombres': 'Shutikuna',
    'Correo': 'Correo',
    'Correo electrónico': 'Correo electrónica',
    'Usuario': 'Rurak',
    'Contraseña': 'Pakasqa rimay',
    'Estado': 'Kay',
    'Activo': 'Rurachkan',
    'Inactivo': 'Mana rurachkan',
    'Pendiente': 'Suyachkan',
    'Aprobado': 'Uyakusqa',
    'Rechazado': 'Mana chaskisqa',
    'Observaciones': 'Rikuy willakuna',
    'Descripción': 'Willay',
    'Fecha': 'Pacha',
    'Desde': 'Paqariy',
    'Hasta': 'Chayana',
    'Hora': 'Hora',
    'Tipo': 'Niraq',
    'Total': 'Llapan',
    'Sí': 'Arí',
    'No': 'Mana',
    'Todos': 'Llapan',
    'Sin datos': 'Mana willaykuna',
    'No hay datos': 'Mana willaykuna',
    'No hay registros': 'Mana qillqakusqakuna',
    'Cargando…': 'Apachkakun…',
    'Cargando': 'Apachkakun',
    'Obligatorio': 'Ruranapaq',
    'Opcional': 'Akllanay',
    'Estudiante': 'Yachaq',
    'Estudiantes': 'Yachaqkuna',
    'Tutor': 'Yachachiq',
    'Docente': 'Yachachiq',
    'Institución': 'Institución',
    'Instituciones': 'Institucionkuna',
    'Universidad': 'Universidad',
    'Universidades': 'Universidadkuna',
    'Facultad': 'Facultad',
    'Carrera': 'Yachay ñan',
    'Ciclo académico': 'Yachay watap wira',
    'Curso': 'Yachay',
    'Cursos': 'Yachaykuna',
    'Paralelo': 'Hukllan',
    'Paralelos': 'Hukllankuna',
    'Práctica': 'Ruray',
    'Prácticas': 'Ruraykuna',
    'Mis prácticas': 'Ñuqap ruraykunay',
    'Documento': 'Qillqa',
    'Documentos': 'Qillqakuna',
    'Documentos de práctica': 'Ruray qillqakuna',
    'Informe': 'Willay qillqa',
    'Informes': 'Willay qillqakuna',
    'Reportes': 'Willakuykuna',
    'Evidencias': 'Rikuchiykuna',
    'Mis evidencias': 'Ñuqap rikuchiykunay',
    'Evidencia': 'Rikuchiy',
    'Foto': 'Fotografía',
    'Fotos': 'Fotografiakuna',
    'Entrevista': 'Tapukuy',
    'Entrevistas': 'Tapukuykuna',
    'Entrevistas asignadas': 'Churakusqa tapukuykuna',
    'Formularios': 'Formulario-kuna',
    'Fichas de observación': 'Qhaway fichakuna',
    'Mis fichas de observación': 'Ñuqap qhaway fichay',
    'Planificaciones didácticas': 'Yachachiy plankuna',
    'Jornada': 'Punchaw ruray',
    'Jornadas': 'Punchawkuna',
    'Jornadas y asistencias': 'Punchawkuna, hamuykuna',
    'Asistencia': 'Hamuy',
    'Asistencias': 'Hamuykuna',
    'Horario': 'Pacha',
    'Horarios': 'Pachakuna',
    'Notificaciones': 'Willakuykuna',
    'Perfil': 'Rurak willay',
    'Configuración': 'Churaykuna',
    'Configuraciones': 'Churaykuna',
    'Cuenta': 'Yupay',
    'Iniciar sesión': 'Yaykuy',
    'Cerrar sesión': 'Yaykushqamanta lluqsiy',
    'Registrar estudiante': 'Yachaqta qillqachiy',
    'Usuario o correo': 'Rurak shutiyki utaq correo',
    'Entrar al sistema': 'Sistema-man yaykuy',
    'Ingresando…': 'Yaykuchkan…',
    'Inicio': 'Wasi',
    'Resumen': 'Pisichay',
    'Mis pendientes': 'Ñuqap ruraykuna',
    'Seguimiento general': 'Katikuy general',
    'Mis estudiantes': 'Ñuqap yachaqkunay',
    'Mis estudiantes institucionales': 'Ñuqap institucion yachaqkunay',
    'Mi institución': 'Ñuqap institucionniy',
    'Historial': 'Ñawpa willay',
    'Archivo': 'Archivu',
    'Archivo de prácticas': 'Ruray archivuy',
    'Territorio': 'Tiyay',
    'Ubicaciones': 'Tiyaykuna',
    'Provincia': 'Provincia',
    'Cantón': 'Cantón',
    'Parroquia': 'Parroquia',
  },
};

const countTranslations = countMessages.map(([source, ...translations]) => ({
  pattern: new RegExp(`^${source.split(/\{(?:count|other)\}/).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(\\d+)')}$`),
  translations,
}));

export function translateUiText(text, language) {
  const value = String(text || '');
  const trimmed = value.trim();
  if (!trimmed || language === 'es') return value;
  let translated = cardMessages[language]?.[trimmed] || interfaceMessages[language]?.[trimmed]
    || workflowMessages[language]?.[trimmed] || sharedTranslations[language]?.[trimmed];
  if (!translated) {
    const languageIndex = ['en', 'fr', 'qu'].indexOf(language);
    if (languageIndex < 0) return value;
    for (const entry of countTranslations) {
      const match = trimmed.match(entry.pattern);
      if (!match) continue;
      let index = 1;
      translated = entry.translations[languageIndex].replace(/\{(?:count|other)\}/g, () => match[index++]);
      break;
    }
  }
  if (!translated) return value;
  return value.replace(trimmed, () => translated);
}

const textTranslations = new WeakMap();
const attributeTranslations = new WeakMap();
const translatedAttributes = ['aria-label', 'title', 'placeholder', 'alt'];
// The app shell disables external browser translation. Only record-level
// translate="no" boundaries opt out of SGP's own language selector.
const excludedContent = 'script, style, [data-sgp-no-translate], [translate="no"]:not(html):not(body):not(#root):not(#portal-root)';

function translateValue(current, previous, language) {
  // React may have replaced the value since the last translation.
  const original = previous && current === previous.translated ? previous.original : current;
  return { original, translated: translateUiText(original, language) };
}

function translateDocument(document, language) {
  if (!document?.body) return;
  const textNodes = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (!parent || parent.closest(excludedContent)) continue;
    if (parent.closest('input, textarea, [contenteditable="true"]')) continue;
    if (parent.closest('select') && !parent.closest('[data-sgp-translate]')) continue;
    textNodes.push(node);
  }

  textNodes.forEach((textNode) => {
    const current = textNode.textContent;
    const translation = translateValue(current, textTranslations.get(textNode), language);
    textTranslations.set(textNode, translation);
    if (current !== translation.translated) {
      textNode.textContent = translation.translated;
    }
  });

  document.body.querySelectorAll('[aria-label], [title], [placeholder], [alt]').forEach((element) => {
    if (element.closest(excludedContent) || element.closest('[contenteditable="true"]')) return;
    const translations = attributeTranslations.get(element) || {};
    attributeTranslations.set(element, translations);
    translatedAttributes.forEach((attribute) => {
      if (!element.hasAttribute(attribute)) {
        delete translations[attribute];
        return;
      }
      const current = element.getAttribute(attribute);
      const translation = translateValue(current, translations[attribute], language);
      translations[attribute] = translation;
      if (current !== translation.translated) {
        element.setAttribute(attribute, translation.translated);
      }
    });
  });
}

const LanguageContext = createContext({
  language: 'es',
  setLanguage: () => {},
  t: (key) => messages.es[key] || key,
});

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    const stored = window.localStorage.getItem('sgp-language');
    if (stored) return normalizeLanguage(stored);
    return normalizeLanguage(window.navigator.language);
  });

  const setLanguage = (value) => setLanguageState(normalizeLanguage(value));

  useEffect(() => {
    window.localStorage.setItem('sgp-language', language);
    document.documentElement.lang = language;
    const observerOptions = {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: translatedAttributes,
    };
    const translate = () => {
      // Translation writes must never enqueue another translation pass.
      observer.disconnect();
      try {
        translateDocument(document, language);
      } finally {
        observer.observe(document.body, observerOptions);
      }
    };
    const observer = new MutationObserver(translate);
    translate();
    return () => observer.disconnect();
  }, [language]);

  const value = useMemo(() => ({
    language,
    setLanguage,
    t: (key) => messages[language]?.[key] || messages.es[key] || key,
  }), [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
