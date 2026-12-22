/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          workflowMessages.js
 * @fecha         2026-12-06 22:13:04
 * @nota          Implementa el componente workflowMessages de la interfaz del SGP.
 */

// Role-specific instructions contain only application-defined text and scopes.
const scopes = [
  ['del sistema', 'in the system', 'du système', 'sistemapi'],
  ['de tu carrera', 'in your degree program', 'de votre filière', 'yachay ñannikipi'],
  ['de tus paralelos asignados', 'in your assigned classes', 'de vos classes assignées', 'churashka yachay tantakunapi'],
  ['de tus prácticas asignadas', 'in your assigned practices', 'de vos stages assignés', 'churashka ruraykunapi'],
  ['de tu práctica', 'in your practice', 'de votre stage', 'ruraynikipi'],
];
const scoped = [
  ['Selecciona un documento para consultar los registros {scope}.', 'Select a document to view records {scope}.', 'Sélectionnez un document pour consulter les dossiers {scope}.', '{scope} qillqakunata rikunkapak shuk qillqata akllay.'],
  ['Registra y actualiza la información {scope}. Selecciona la práctica antes de completar los datos.', 'Record and update information {scope}. Select a practice before filling in the details.', 'Enregistrez et modifiez les informations {scope}. Sélectionnez le stage avant de remplir les données.', '{scope} willayta qillqay, mushukyachiy. Willayta huntachina ñawpak rurayta akllay.'],
  ['Selecciona un documento enviado {scope}, revisa sus apartados y registra tu decisión con observaciones.', 'Select a submitted document {scope}, review its sections and record your decision with feedback.', 'Sélectionnez un document envoyé {scope}, examinez ses rubriques et enregistrez votre décision avec vos observations.', '{scope} kachashka qillqata akllay, rakikunata rikupay, akllaynikita rikuy willaywan qillqay.'],
  ['Consulta el estado y el contenido de los documentos {scope}.', 'View the status and content of documents {scope}.', 'Consultez l’état et le contenu des documents {scope}.', '{scope} qillqakunapa kayta, willayta rikuy.'],
  ['Consulta las evidencias {scope}. Busca por estudiante, paralelo o descripción para localizar una fotografía.', 'View evidence {scope}. Search by student, class or description to find a photo.', 'Consultez les preuves {scope}. Recherchez par étudiant, classe ou description pour trouver une photo.', '{scope} rikuchiykunata rikuy. Yachakukwan, yachay tantawan utaq willaywan shuyuta maskay.'],
  ['Consulta los formularios y PDF firmados {scope}.', 'View forms and signed PDFs {scope}.', 'Consultez les formulaires et les PDF signés {scope}.', '{scope} qillqakunata, firmashka PDFkunata rikuy.'],
  ['Consulta las fichas y los PDF firmados recibidos {scope}.', 'View observation forms and received signed PDFs {scope}.', 'Consultez les fiches et les PDF signés reçus {scope}.', '{scope} rikuy pankakunata, chaskishka firmashka PDFkunata rikuy.'],
  ['Consulta las planificaciones de estudiantes {scope} y registra recomendaciones para su corrección.', 'View student plans {scope} and record recommendations for corrections.', 'Consultez les planifications des étudiants {scope} et enregistrez des recommandations de correction.', '{scope} yachakukkunapa ñankunata rikuy, allichina yuyaykunata qillqay.'],
  ['Consulta las prácticas actuales e históricas {scope}.', 'View current and past practices {scope}.', 'Consultez les stages actuels et passés {scope}.', '{scope} kunan, ñawpa ruraykunata rikuy.'],
  ['Consulta las jornadas y asistencias {scope}.', 'View schedules and attendance {scope}.', 'Consultez les journées et les présences {scope}.', '{scope} punchakunata, hamuykunata rikuy.'],
  ['Consulta la información {scope}.', 'View information {scope}.', 'Consultez les informations {scope}.', '{scope} willayta rikuy.'],
];
const fixed = [
  ['Selecciona un documento para consultar su estado y continuar tu práctica.', 'Select a document to check its status and continue your practice.', 'Sélectionnez un document pour consulter son état et poursuivre votre stage.', 'Qillqa kayta rikunkapak, rurayta katinkapak shuk qillqata akllay.'],
  ['Completa tu documento, guarda los cambios y envíalo a revisión. Las observaciones aparecen en su apartado correspondiente.', 'Complete your document, save your changes and submit it for review. Feedback appears in the relevant section.', 'Complétez votre document, enregistrez les modifications et envoyez-le en révision. Les observations figurent dans la rubrique concernée.', 'Qillqakita huntachiy, tikraykunata waqaychay, rikupankapak kachay. Rikuy willaykuna chay rakipi rikurin.'],
  ['Abre el informe de una práctica asignada para completar la sección institucional y registrar tu revisión.', 'Open the report for an assigned practice to complete the institutional section and record your review.', 'Ouvrez le rapport d’un stage assigné pour compléter la section institutionnelle et enregistrer votre révision.', 'Churashka ruraypa willayta kichay, institución rakita huntachinkapak, rikupayta qillqankapak.'],
  ['Añade fotografías de tu práctica activa y consulta tus evidencias registradas.', 'Add photos of your active practice and view your recorded evidence.', 'Ajoutez des photos de votre stage actif et consultez vos preuves enregistrées.', 'Ruraynikipa shuyukunata yapay, qillqashka rikuchiykunata rikuy.'],
  ['Prepara entrevistas, envía el PDF en blanco al destinatario y consulta el documento firmado que recibas.', 'Prepare interviews, send the blank PDF to the recipient, and view the signed document you receive.', 'Préparez des entretiens, envoyez-les au destinataire de votre stage et consultez les réponses et interprétations.', 'Tapuykunata allichiy, ruraynikipa chaskikman kachay, kutichiykunata, hamuktaykunata rikuy.'],
  ['Descarga los formularios asignados, complétalos a mano y carga el PDF firmado.', 'Download assigned forms, complete them by hand, and upload the signed PDF.', 'Consultez vos entretiens assignés et répondez à ceux en attente.', 'Churashka tapuykunata rikuy, shuyak tapuykunata kutichiy.'],
  ['Crea fichas de observación, envía el PDF en blanco y consulta el documento firmado recibido.', 'Create observation forms, send the blank PDF, and view the signed document you receive.', 'Créez des fiches, envoyez le PDF vierge et consultez le document signé reçu.', 'Rikuy pankakunata ruray, mana huntashka PDFta kachay, chaskishka firmashka qillqata rikuy.'],
  ['Crea tu planificación, toma como referencia la de tu tutora institucional y atiende las recomendaciones recibidas.', 'Create your plan using your institutional tutor’s plan as a reference and address the recommendations received.', 'Créez votre planification en prenant celle de votre tutrice institutionnelle comme référence et tenez compte des recommandations reçues.', 'Ñankita ruray, institución yachachikpa ñanta rikushpa, chaskishka yuyaykunata paktachiy.'],
  ['Prepara planificaciones institucionales para tus estudiantes asignados y recomienda mejoras en sus planificaciones.', 'Prepare institutional plans for your assigned students and recommend improvements to their plans.', 'Préparez des planifications institutionnelles pour vos étudiants assignés et recommandez des améliorations.', 'Churashka yachakukkunapak institución ñankunata allichiy, paykunapa ñankunata alliyachina yuyaykunata kuy.'],
  ['Consulta el historial y archiva o recupera prácticas concluidas, individualmente o por cohorte.', 'View history and archive or restore completed practices, individually or by cohort.', 'Consultez l’historique et archivez ou restaurez les stages terminés, individuellement ou par cohorte.', 'Ñawpa willayta rikuy, tukuchishka ruraykunata waqaychay utaq kutichiy, shuklla utaq tantapi.'],
  ['Consulta las prácticas de tu carrera y concluye o reabre las que corresponda.', 'View practices in your degree program and complete or reopen them as appropriate.', 'Consultez les stages de votre filière et terminez-les ou rouvrez-les selon le cas.', 'Yachay ñannikipa ruraykunata rikuy, mutsushkata tukuchiy utaq kutin kichay.'],
  ['Consulta tus prácticas actuales e históricas y su estado.', 'View your current and past practices and their status.', 'Consultez vos stages actuels et passés ainsi que leur état.', 'Kunan, ñawpa ruraykunakita, kayta rikuy.'],
  ['Organiza jornadas y registra la asistencia de tus estudiantes asignados.', 'Organize schedules and record attendance for your assigned students.', 'Organisez les journées et enregistrez la présence de vos étudiants assignés.', 'Punchakunata allichiy, churashka yachakukkunapa hamuyta qillqay.'],
  ['Consulta tus jornadas, registros de asistencia y tiempo asistido.', 'View your schedules, attendance records and attended time.', 'Consultez vos journées, vos présences et votre temps de présence.', 'Punchakunakita, hamuy qillqakunata, hamushka pachata rikuy.'],
  ['Consulta las jornadas y asistencias de estudiantes vinculados a tu institución educativa.', 'View schedules and attendance for students linked to your school.', 'Consultez les journées et les présences des étudiants liés à votre établissement.', 'Yachay wasinikiman watarishka yachakukkunapa punchakunata, hamuyta rikuy.'],
  ['Consulta las prácticas que te haya asignado el personal académico y trabaja en sus actividades.', 'View the practices assigned by academic staff and work on their activities.', 'Consultez les stages attribués par le personnel universitaire et réalisez leurs activités.', 'Yachachikkuna churashka ruraykunata rikuy, llamkaykunapi ruray.'],
  ['Administra paralelos, asignaciones e inscripciones del sistema.', 'Manage classes, assignments and registrations in the system.', 'Gérez les classes, affectations et inscriptions du système.', 'Sistemapa yachay tantakunata, churaykunata, qillqaykunata kamachiy.'],
  ['Gestiona los paralelos e inscripciones de tu carrera y concluye o reabre sus prácticas.', 'Manage classes and registrations in your degree program and complete or reopen practices.', 'Gérez les classes et inscriptions de votre filière et terminez ou rouvrez les stages.', 'Yachay ñannikipa tantakunata, qillqaykunata kamachiy, ruraykunata tukuchiy utaq kutin kichay.'],
  ['Organiza los grupos de tus paralelos asignados y asigna estudiantes a un tutor institucional.', 'Organize groups in your assigned classes and assign students to an institutional tutor.', 'Organisez les groupes de vos classes assignées et affectez les étudiants à un tuteur institutionnel.', 'Churashka yachay tantakunata allichiy, yachakukkunata institución yachachikman churay.'],
  ['Administra universidades, facultades, carreras, ciclos y asignaturas. Puedes incorporar nuevas instituciones desde estos catálogos.', 'Manage universities, faculties, degree programs, terms and subjects. Add new institutions from these catalogs.', 'Gérez les universités, facultés, filières, cycles et matières. Ajoutez de nouveaux établissements à partir de ces catalogues.', 'Universidadkunata, facultadkunata, yachay ñankunata, pachakunata, yachaykunata kamachiy. Kay listakunamanta mushuk wasikunata yapay.'],
  ['Consulta la universidad, facultad, carrera, ciclos y asignaturas de tu ámbito académico.', 'View the university, faculty, degree program, terms and subjects in your academic scope.', 'Consultez l’université, la faculté, la filière, les cycles et les matières de votre périmètre universitaire.', 'Yachay kuskanikipa universidadta, facultadta, yachay ñanta, pachakunata, yachaykunata rikuy.'],
];
export const workflowMessages = Object.fromEntries(['en', 'fr', 'qu'].map((language, index) => [language,
  Object.fromEntries([
    ...fixed.map(([source, ...translations]) => [source, translations[index]]),
    ...scoped.flatMap(([source, ...translations]) => scopes.map(([scope, ...translatedScopes]) => [
      source.replace('{scope}', scope), translations[index].replace('{scope}', translatedScopes[index]),
    ])),
  ]),
]));
