/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          format.js
 * @fecha         2026-11-09 11:08:16
 * @nota          Proporciona las funciones de format utilizadas por la interfaz del SGP.
 */

export function joinText(...values) {
  return values.filter(Boolean).join(' ').trim();
}

export function formatRole(role) {
  return formatEnum(role.replace('ROLE_', ''));
}

export function formatBytes(value) {
  if (!value && value !== 0) {
    return '-';
  }

  if (value < 1024) {
    return `${value} B`;
  }

  if (value < 1024 * 1024) {
    return `${(value / 1024).toFixed(1)} KB`;
  }

  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

export function prettyJson(value) {
  return JSON.stringify(value, null, 2);
}

export function firstValue(record, keys) {
  for (const key of keys) {
    if (record?.[key] !== undefined && record?.[key] !== null && record?.[key] !== '') {
      return record[key];
    }
  }

  return '-';
}

export function formatEnum(value) {
  if (value === undefined || value === null || value === '') {
    return '-';
  }

  const normalized = String(value).trim();
  const labels = {
    MONDAY: 'Lunes',
    TUESDAY: 'Martes',
    WEDNESDAY: 'Miércoles',
    THURSDAY: 'Jueves',
    FRIDAY: 'Viernes',
    SATURDAY: 'Sábado',
    SUNDAY: 'Domingo',
    ABSENT: 'Ausente',
    ACTIVE: 'Activo',
    ALTO: 'Alto',
    ADMIN: 'Administrador',
    ACTIVITY_PLAN: 'Planificación de actividades',
    ANSWERED: 'Respondido',
    ASSIGNED: 'Asignado',
    APPROVED: 'Aprobado',
    ARCHIVED: 'Archivada',
    COMPLETED: 'Concluida',
    COMPLETED_ACTIVITY_RECORD: 'Registro de actividades cumplidas',
    CHANGE_INSTITUTION: 'Cambio de institución',
    CHANGE_INSTITUTIONAL_TUTOR: 'Cambio de tutor institucional',
    SUSPENDED: 'Suspendida',
    WITHDRAWN: 'Retirada',
    DIRECTOR_PRACTICAS: 'Director de prácticas',
    DIRECTORA_INSTITUCION: 'Directora de institución',
    DIRECTOR_REVIEW: 'Revisión de dirección de prácticas',
    DOCENTE: 'Docente',
    DRAFT: 'Borrador',
    ENABLED: 'Habilitado',
    ESPECIFICO: 'Específico',
    ONLINE: 'En línea',
    OTHER: 'Otro',
    ESCUELA: 'Escuela',
    ESTUDIANTE: 'Estudiante',
    EI: 'Educación Inicial',
    EGB: 'Educación General Básica',
    BGU: 'Bachillerato General Unificado',
    FINAL_REPORT: 'Informe final',
    GENERAL: 'General',
    INACTIVE: 'Inactivo',
    INSTITUTIONAL_REVIEW: 'Revisión institucional',
    INSTITUTION_DIRECTOR: 'Directora de institución',
    INSTITUTIONAL_TUTOR: 'Tutor institucional',
    INTERVIEW: 'Entrevista',
    L1: 'L.1. Informe de actividades cumplidas',
    L2: 'L.2. Planificación de actividades',
    L3: 'L.3. Informe del tutor institucional',
    L4: 'L.4. Evaluación de actividades',
    L5: 'L.5. Reporte de seguimiento',
    L6: 'L.6. Registro de actividades cumplidas',
    LOCKED: 'Bloqueado',
    MULTIPLE_CHOICE: 'Selección múltiple',
    MEDIO: 'Medio',
    NEEDS_CORRECTION: 'Necesita corrección',
    NUMBER: 'Número',
    OBSERVATION: 'Ficha de observación',
    OBSERVACION: 'Observación',
    ELABORACION: 'Elaboración',
    PUBLICO: 'Público',
    OPEN_TEXT: 'Respuesta abierta',
    OPEN: 'Abierta',
    PENDING: 'Pendiente',
    PRACTICE_REPORT: 'Informe de prácticas',
    PRACTICE_REVIEW: 'Revisión del tutor de prácticas',
    PRESENCIAL: 'Presencial',
    PRIVADO: 'Particular',
    PRESENT: 'Presente',
    LATE: 'Atraso',
    JUSTIFIED: 'Falta justificada',
    REJECTED: 'Rechazado',
    RESUMPTION: 'Reanudación',
    RESOLVED: 'Resuelto',
    ROLE_ADMIN: 'Administrador',
    ROLE_DIRECTOR_PRACTICAS: 'Director de prácticas',
    ROLE_DIRECTORA_INSTITUCION: 'Directora de institución',
    ROLE_ESTUDIANTE: 'Estudiante',
    ROLE_TUTOR_INSTITUCIONAL: 'Tutor institucional',
    ROLE_TUTOR_PRACTICAS: 'Tutor de prácticas',
    SCALE: 'Escala',
    SAVED: 'Guardado',
    SENT: 'Enviado',
    SINGLE_CHOICE: 'Opción única',
    STUDENT: 'Estudiante',
    STUDENT_SELF: 'Estudiante',
    SUSPENSION: 'Suspensión',
    SUBMITTED: 'Enviado a revisión',
    SUBMISSION: 'Envío',
    TUTOR_INSTITUCIONAL: 'Tutor institucional',
    TUTOR_PRACTICAS: 'Tutor de prácticas',
    UNDER_REVIEW: 'En revisión',
    UNLOCKED: 'Desbloqueado',
    WITHDRAWAL: 'Retiro',
    YES_NO: 'Sí / No',
  };

  if (labels[normalized]) {
    return labels[normalized];
  }

  return normalized
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
}

export function formatDate(value) {
  if (!value) {
    return '-';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('es-EC', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(date);
}

export function formatDateTime(value) {
  if (!value) {
    return '-';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat('es-EC', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function labelFromKey(key) {
  // Etiquetas visibles del detalle y tablas: agrega aquí el nombre legible
  // cuando un campo nuevo del documento/reporte se vea con una etiqueta fea.
  // Esto no muestra ni oculta campos; solo cambia cómo se leen en pantalla.
  const labels = {
    degreeTitle: 'Titulación',
    completedHours: 'Horas de práctica realizadas',
    completedMinutes: 'Minutos adicionales (0 a 59)',
    reportDate: 'Fecha del informe institucional',
    letterheadImageUrl: 'Membrete institucional',
    studentFullName: 'Nombre del estudiante',
    studentEmail: 'Correo del estudiante',
    studentPhone: 'Teléfono del estudiante',
    educationalInstitutionName: 'Institución educativa',
    educationalInstitutionCode: 'Código de la institución',
    educationalInstitutionAddress: 'Dirección de la institución',
    educationalInstitutionPhone: 'Teléfono de la institución',
    educationalInstitutionEmail: 'Correo de la institución',
    academicInstitution: 'Institución académica',
    aspects: 'Aspectos',
    aspectType: 'Tipo de aspecto',
    item: 'Ítem',
    level: 'Nivel',
    score: 'Puntaje',
    evaluatedBy: 'Evaluado por',
    evaluatedAt: 'Fecha de evaluación',
    academicCycleName: 'Ciclo académico',
    academicCycle: 'Ciclo académico',
    academicPeriodActive: 'Período académico activo',
    active: 'Estado',
    activeCycle: 'Ciclo activo',
    activePeriod: 'Período activo',
    address: 'Dirección',
    acceptsInterns: 'Recibe practicantes',
    activitiesCompletionPercentage: 'Porcentaje de actividades completadas',
    action: 'Acción',
    actor: 'Responsable',
    agreementActive: 'Convenio vigente',
    agreementDocumentFilename: 'Nombre del documento del convenio',
    agreementDocumentSize: 'Tamaño del documento del convenio',
    areaSubject: 'Área y asignatura',
    authorType: 'Tipo de autor',
    archived: 'Archivada',
    archivedAt: 'Fecha de archivo',
    averageReviewHours: 'Promedio de horas de revisión',
    averageScore: 'Puntaje promedio',
    booleanAnswer: 'Respuesta de sí o no',
    careerName: 'Carrera',
    capacity: 'Cupo',
    cedula: 'Cédula',
    code: 'Código',
    courseCode: 'Código del paralelo',
    courseAcademicCycle: 'Ciclo académico del paralelo',
    course: 'Paralelo',
    completedPracticeMinutes: 'Minutos de práctica realizados',
    conclusion1: 'Conclusión 1',
    conclusion2: 'Conclusión 2',
    conclusion3: 'Conclusión 3',
    content: 'Contenido',
    contents: 'Contenidos',
    credits: 'Créditos',
    coverImageUrl: 'Portada de la práctica',
    counts: 'Cantidades',
    courseActive: 'Paralelo activo',
    deadline: 'Fecha límite',
    deliveryDate: 'Fecha de entrega',
    durationCycles: 'Duración en ciclos',
    directorReviewedByName: 'Revisado por la dirección de prácticas',
    displayOrder: 'Orden de presentación',
    documentStatus: 'Estado del documento',
    educationLevel: 'Nivel educativo',
    educationLevels: 'Niveles educativos',
    effects: 'Efectos',
    email: 'Correo electrónico',
    endWeek: 'Semana de finalización',
    entries: 'Registros',
    enrolledAt: 'Fecha de inscripción',
    enrollmentOpen: 'Inscripciones abiertas',
    evaluationActivities: 'Actividades de evaluación',
    evaluationCriteria: 'Criterios de evaluación',
    evaluationDate: 'Fecha de evaluación',
    evaluationIndicators: 'Indicadores de evaluación',
    event: 'Evento',
    expiresAt: 'Fecha de vencimiento',
    facultyName: 'Facultad',
    feedbackComments: 'Observaciones de revisión',
    fileSize: 'Tamaño del archivo',
    grade: 'Curso',
    hasAgreementDocument: 'Tiene documento de convenio',
    hasUploadedPdf: 'Tiene un PDF adjunto',
    hoursCompleted: 'Horas de práctica realizadas',
    hours: 'Horas',
    institutionName: 'Institución',
    institution: 'Institución',
    faculty: 'Facultad',
    career: 'Carrera',
    subject: 'Asignatura',
    gradeCourse: 'Curso',
    gradeParallel: 'Paralelo',
    institutionDirector: 'Directora de la institución',
    institutionLogoUrl: 'Logotipo de la institución',
    institutionalTutorName: 'Tutor institucional',
    institutionalTutorUsername: 'Usuario del tutor institucional',
    institutionalEmail: 'Correo institucional',
    institutionalReviewedByName: 'Revisado por el tutor institucional',
    practiceReviewedByName: 'Revisado por el tutor de prácticas',
    authorUsername: 'Usuario de quien registró el documento',
    phone: 'Teléfono',
    province: 'Provincia',
    canton: 'Cantón',
    parish: 'Parroquia',
    regime: 'Régimen',
    support: 'Sostenimiento',
    type: 'Tipo',
    logoImageUrl: 'Logotipo institucional',
    letter: 'Paralelo',
    link: 'Enlace',
    modality: 'Modalidad',
    methodologyActivities: 'Actividades metodológicas',
    names: 'Nombres',
    lastNames: 'Apellidos',
    needsCorrection: 'Requiere correcciones',
    newStatus: 'Estado nuevo',
    objective: 'Objetivo',
    optionOrder: 'Orden de la opción',
    order: 'Orden',
    orderNumber: 'Número de orden',
    owner: 'Responsable',
    parallel: 'Paralelo',
    pending: 'Pendientes',
    phase: 'Etapa',
    placement: 'Ubicación',
    practiceDate: 'Fecha de práctica',
    practiceName: 'Nombre de la práctica',
    recommendation1: 'Recomendación 1',
    recommendation2: 'Recomendación 2',
    recommendation3: 'Recomendación 3',
    practiceTutorName: 'Tutor de prácticas',
    practiceTutorUsername: 'Usuario del tutor de prácticas',
    previousStatus: 'Estado anterior',
    prompt: 'Enunciado',
    question: 'Pregunta',
    questionOrder: 'Orden de la pregunta',
    questions: 'Preguntas',
    reason: 'Motivo',
    recipient: 'Destinatario',
    respondent: 'Persona que responde',
    response: 'Respuesta',
    responsible: 'Responsable',
    returnedAt: 'Fecha de devolución',
    returnedBy: 'Devuelto por',
    recommendedAt: 'Fecha de recomendación',
    recommendedByName: 'Recomendado por',
    reviewTimes: 'Tiempos de revisión',
    reviewedByName: 'Revisado por',
    revisionNumber: 'Número de versión',
    roles: 'Roles',
    savedAt: 'Fecha de guardado',
    scaleMax: 'Valor máximo de la escala',
    scaleMin: 'Valor mínimo de la escala',
    scope: 'Alcance',
    sentAt: 'Fecha de envío',
    sessions: 'Sesiones',
    skill: 'Destreza',
    sourcePlan: 'Planificación de referencia',
    stage: 'Etapa',
    studentName: 'Nombre del estudiante',
    studentAddress: 'Dirección del estudiante',
    studentAcademicCycle: 'Ciclo académico del estudiante',
    studentProfileImageUrl: 'Foto de perfil del estudiante',
    studentInterpretation: 'Interpretación del estudiante',
    subjectName: 'Asignatura',
    submitted: 'Enviado',
    suggestions: 'Sugerencias',
    summary: 'Resumen',
    supervisedActivities: 'Actividades supervisadas',
    supervisionDate: 'Fecha de supervisión',
    tabulable: 'Permite tabulación',
    tabulation: 'Tabulación',
    target: 'Destinatario',
    timestamp: 'Fecha y hora',
    total: 'Total',
    totalScore: 'Puntaje total',
    uploadedPdfFilename: 'Nombre del PDF adjunto',
    uploadedPdfSize: 'Tamaño del PDF adjunto',
    website: 'Sitio web',
    weeks: 'Semanas',
    weekPlans: 'Planificación semanal',
    startWeek: 'Semana de inicio',
    planningUnitTitle: 'Título de la unidad de planificación',
    curricularInsertions: 'Inserciones curriculares',
    duaPrinciples: 'Principios del Diseño Universal para el Aprendizaje',
    passwordChangeRequired: 'Debe cambiar la contraseña',
    profileImageUrl: 'Foto de perfil',
    name: 'Nombre',
    reviewedBy: 'Revisado por',
    directorReviewedBy: 'Revisado por la dirección de prácticas',
    practiceReviewedBy: 'Revisado por el tutor de prácticas',
    institutionalReviewedBy: 'Revisado por el tutor institucional',
    practiceTutor: 'Tutor de prácticas',
    institutionalTutor: 'Tutor institucional',
    student: 'Estudiante',
    answer: 'Respuesta',
    numberAnswer: 'Respuesta numérica',
    textAnswer: 'Respuesta escrita',
    selectedOptions: 'Opciones seleccionadas',
    required: 'Obligatorio',
    options: 'Opciones',
    read: 'Leída',
    numericAverage: 'Promedio numérico',
    numericCount: 'Cantidad de respuestas numéricas',
    numericMax: 'Valor máximo',
    numericMin: 'Valor mínimo',
    contentType: 'Tipo de archivo',
    contentUrl: 'Archivo',
    publicContentUrl: 'Archivo público',
    data: 'Datos',
    error: 'Error',
    fieldErrors: 'Errores de campos',
    referenceId: 'Código de referencia',
    reportedBy: 'Reportado por',
    reviewedDocuments: 'Documentos revisados',
    approvalsByCourse: 'Aprobaciones por paralelo',
    documentsByType: 'Documentos por tipo',
    approved: 'Aprobados',
    draft: 'Borradores',
    key: 'Clave',
    label: 'Etiqueta',
    value: 'Valor',
    createdBy: 'Creado por',
    updatedBy: 'Actualizado por',
    fileName: 'Nombre del archivo',
    originalFilename: 'Nombre original del archivo',
    imageUrl: 'Imagen',
    pdfFilename: 'Nombre del PDF',
    uploadedAt: 'Fecha de carga',
    uploadedBy: 'Cargado por',
    title: 'Título',
    description: 'Descripción',
    presentation: 'Presentación',
    objectives: 'Objetivos',
    methodology: 'Metodología',
    conclusions: 'Conclusiones',
    recommendations: 'Recomendaciones',
    resources: 'Recursos',
    legalResources: 'Recursos legales',
    humanResources: 'Recursos humanos',
    technologicalResources: 'Recursos tecnológicos',
    physicalResources: 'Recursos físicos',
    antecedents: 'Antecedentes',
    observations: 'Observaciones',
    notes: 'Notas',
    feedback: 'Retroalimentación',
    approval: 'Aprobación',
    developmentMode: 'Modalidad',
    learningObjectives: 'Objetivos de aprendizaje',
    teacherName: 'Docente',
    startTime: 'Hora de inicio',
    endTime: 'Hora de finalización',
    activityDate: 'Fecha de la actividad',
    developedActivities: 'Actividades desarrolladas',
    evidenceLink: 'Evidencia',
    dayOfWeek: 'Día de la semana',
    periods: 'Períodos programados',
    attendances: 'Asistencias',
    totalTime: 'Tiempo total',
    scheduledDayOfWeek: 'Día programado',
    scheduledStartTime: 'Hora de inicio programada',
    scheduledEndTime: 'Hora de finalización programada',
    attendanceDate: 'Fecha de asistencia',
    place: 'Lugar',
    scheduledBy: 'Programado por',
    registeredBy: 'Registrado por',
    registeredAt: 'Fecha de registro',
    totalMinutes: 'Tiempo total',
    status: 'Estado',
    enrollmentId: 'Inscripción',
    authorId: 'Autor',
    reviewedAt: 'Fecha de revisión',
    reviewDate: 'Fecha de revisión',
    reviewStatus: 'Estado de revisión',
    approvedAt: 'Fecha de aprobación',
    activityWeeks: 'Actividades por semana',
    weekNumber: 'Número de semana',
    weekStart: 'Inicio de semana',
    weekEnd: 'Fin de semana',
    startDate: 'Fecha de inicio',
    endDate: 'Fecha de finalización',
    activities: 'Actividades de la semana',
    scheduleWeeks: 'Cronograma semanal',
    scheduledActivities: 'Actividades planificadas',
    teacherCount: 'Docentes',
    studentCount: 'Estudiantes',
    studentUsername: 'Usuario del estudiante',
    studentIdentification: 'Identificación del estudiante',
    courseName: 'Paralelo',
    academicPeriod: 'Período académico',
    subjectDenomination: 'Denominación de la asignatura',
    mission: 'Misión',
    vision: 'Visión',
    institutionalValues: 'Valores institucionales',
    groupId: 'Grupo',
    groupName: 'Grupo',
    curricularOrganizationUnit: 'Unidad de organización curricular',
    integrativeKnowledgeProject: 'Proyecto integrador de saberes',
    practiceType: 'Tipo de práctica',
    generalObjective: 'Objetivo general',
    specificObjective1: 'Objetivo específico 1',
    specificObjective2: 'Objetivo específico 2',
    specificObjective3: 'Objetivo específico 3',
    feedbackHistory: 'Historial de retroalimentación',
    accreditationFeedback: 'Retroalimentación de acreditación',
    activitiesFeedback: 'Retroalimentación de actividades',
    approvalFeedback: 'Retroalimentación de aprobación',
    conclusionsFeedback: 'Retroalimentación de conclusiones',
    directorActivitiesFeedback: 'Retroalimentación de actividades del director',
    directorAntecedentsFeedback: 'Retroalimentación de antecedentes del director',
    directorApprovalFeedback: 'Retroalimentación de aprobación del director',
    directorConclusionsFeedback: 'Retroalimentación de conclusiones del director',
    directorGeneralInfoFeedback: 'Retroalimentación de datos generales del director',
    directorObjectiveFeedback: 'Retroalimentación de objetivo del director',
    directorRecommendationsFeedback: 'Retroalimentación de recomendaciones del director',
    generalInfoFeedback: 'Retroalimentación de datos generales',
    institutionalActivitiesFeedback: 'Retroalimentación de actividades institucional',
    institutionalAntecedentsFeedback: 'Retroalimentación de antecedentes institucional',
    institutionalApprovalFeedback: 'Retroalimentación de aprobación institucional',
    institutionalConclusionsFeedback: 'Retroalimentación de conclusiones institucional',
    institutionalGeneralInfoFeedback: 'Retroalimentación de datos generales institucional',
    institutionalObjectiveFeedback: 'Retroalimentación de objetivo institucional',
    institutionalRecommendationsFeedback: 'Retroalimentación de recomendaciones institucional',
    methodologyFeedback: 'Retroalimentación de metodología',
    objectivesFeedback: 'Retroalimentación de objetivos',
    practiceActivitiesFeedback: 'Retroalimentación de actividades del tutor de prácticas',
    practiceAntecedentsFeedback: 'Retroalimentación de antecedentes del tutor de prácticas',
    practiceApprovalFeedback: 'Retroalimentación de aprobación del tutor de prácticas',
    practiceConclusionsFeedback: 'Retroalimentación de conclusiones del tutor de prácticas',
    practiceGeneralInfoFeedback: 'Retroalimentación de datos generales del tutor de prácticas',
    practiceObjectiveFeedback: 'Retroalimentación de objetivo del tutor de prácticas',
    practiceRecommendationsFeedback: 'Retroalimentación de recomendaciones del tutor de prácticas',
    presentationFeedback: 'Retroalimentación de presentación',
    recommendationsFeedback: 'Retroalimentación de recomendaciones',
    resourcesFeedback: 'Retroalimentación de recursos',
    scheduleFeedback: 'Retroalimentación de cronograma',
    sectionKey: 'Sección',
    reviewCycle: 'Ciclo de revisión',
    authorName: 'Autor',
    authorRole: 'Rol',
    documentType: 'Documento',
    message: 'Mensaje',
    answeredAt: 'Respondido',
    createdAt: 'Creado',
    deletedAt: 'Eliminado',
    enabled: 'Habilitado',
    formKind: 'Tipo de formulario',
    locked: 'Bloqueado',
    submittedAt: 'Enviado',
    targetRole: 'Respondido por',
    updatedAt: 'Actualizado',
    directorApproved: 'Aprobación de dirección',
    directorReviewedAt: 'Fecha de revisión de dirección',
    practiceReviewedAt: 'Fecha de revisión del tutor de prácticas',
    institutionalReviewedAt: 'Fecha de revisión del tutor institucional',
    institutionalTutorApproved: 'Aprobación del tutor institucional',
    practiceTutorApproved: 'Aprobación del tutor de prácticas',
  };

  if (labels[key]) {
    return labels[key];
  }

  return String(key)
    .replace(/([A-Z])/g, ' $1')
    .replaceAll('_', ' ')
    .trim()
    .replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
}

export function formatValue(value, key = '') {
  if (value === undefined || value === null || value === '') {
    return '-';
  }

  if (typeof value === 'boolean') {
    return value ? 'Sí' : 'No';
  }

  if (typeof value === 'number') {
    return new Intl.NumberFormat('es-EC').format(value);
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return '-';
    }

    if (value.every((item) => typeof item !== 'object')) {
      return value.map(formatEnum).join(', ');
    }

    return `${value.length} registros`;
  }

  if (typeof value === 'object') {
    return 'Ver detalle';
  }

  if (/At$|Date$|fecha/i.test(key)) {
    return String(value).includes('T') ? formatDateTime(value) : formatDate(value);
  }

  if (/^(dayOfWeek|scheduledDayOfWeek)$/i.test(key)
      || /status|role|type|modality|regime|support|level|mode/i.test(key)) {
    return formatEnum(value);
  }

  return value;
}

export function initialsFromProfile(profile) {
  const source = joinText(profile?.names, profile?.lastNames) || profile?.username || 'SGP';
  const parts = source.split(/\s+/).filter(Boolean);

  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function summarizeEntity(entity) {
  if (!entity) {
    return [];
  }

  const groups = [
    {
      title: 'Identificación',
      keys: [
        'username',
        'studentUsername',
        'studentFullName',
        'studentIdentification',
        'cedula',
        'courseName',
        'code',
        'name',
      ],
    },
    {
      title: 'Institución',
      keys: [
        'educationalInstitutionName',
        'educationalInstitutionCode',
        'institution',
        'institutionName',
        'province',
        'canton',
        'parish',
      ],
    },
    {
      title: 'Estado y fechas',
      keys: [
        'status',
        'active',
        'locked',
        'practiceTutorApproved',
        'institutionalTutorApproved',
        'practiceDate',
        'deliveryDate',
        'submittedAt',
        'reviewedAt',
        'approvedAt',
        'createdAt',
        'updatedAt',
      ],
    },
    {
      title: 'Metricas',
      keys: [
        'capacity',
        'totalMinutes',
        'totalTime',
        'hoursCompleted',
        'activitiesCompletionPercentage',
        'averageScore',
        'totalScore',
        'fileSize',
      ],
    },
    {
      title: 'Retroalimentación',
      keys: Object.keys(entity).filter((key) => /feedback|suggestions/i.test(key)),
    },
  ];

  return groups
    .map((group) => ({
      ...group,
      items: group.keys
        .filter((key, index, keys) => keys.indexOf(key) === index)
        .filter((key) => entity[key] !== undefined && entity[key] !== null && entity[key] !== '')
        .map((key) => ({
          key,
          label: labelFromKey(key),
          value: formatValue(entity[key], key),
        })),
    }))
    .filter((group) => group.items.length > 0);
}

export function extractNestedCollections(entity) {
  if (!entity) {
    return [];
  }

  return Object.entries(entity)
    .filter(([, value]) => Array.isArray(value) && value.some((item) => typeof item === 'object'))
    .map(([key, value]) => ({
      key,
      title: labelFromKey(key),
      rows: value,
    }));
}
