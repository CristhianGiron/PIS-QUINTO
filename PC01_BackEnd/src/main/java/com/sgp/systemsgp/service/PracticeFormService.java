/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          PracticeFormService.java
 * @fecha         2026-11-09 11:08:16
 * @nota          Implementa la lógica de aplicación de los instrumentos de entrevista y observación.
 */

package com.sgp.systemsgp.service;

import com.sgp.systemsgp.dto.practiceform.CreatePracticeFormOptionRequest;
import com.sgp.systemsgp.dto.practiceform.CreatePracticeFormQuestionRequest;
import com.sgp.systemsgp.dto.practiceform.CreatePracticeFormRequest;
import com.sgp.systemsgp.dto.practiceform.PracticeFormOptionResponse;
import com.sgp.systemsgp.dto.practiceform.PracticeFormQuestionResponse;
import com.sgp.systemsgp.dto.practiceform.PracticeFormResponse;
import com.sgp.systemsgp.enums.EnrollmentStatus;
import com.sgp.systemsgp.enums.InstitutionType;
import com.sgp.systemsgp.enums.PracticeFormKind;
import com.sgp.systemsgp.enums.PracticeFormQuestionType;
import com.sgp.systemsgp.enums.PracticeFormStatus;
import com.sgp.systemsgp.enums.PracticeFormTargetRole;
import com.sgp.systemsgp.enums.RoleName;
import com.sgp.systemsgp.exception.BadRequestException;
import com.sgp.systemsgp.exception.NotFoundException;
import com.sgp.systemsgp.model.Account;
import com.sgp.systemsgp.model.Course;
import com.sgp.systemsgp.model.Enrollment;
import com.sgp.systemsgp.model.Institution;
import com.sgp.systemsgp.model.Person;
import com.sgp.systemsgp.model.StudentPracticeForm;
import com.sgp.systemsgp.model.StudentPracticeFormOption;
import com.sgp.systemsgp.model.StudentPracticeFormQuestion;
import com.sgp.systemsgp.model.StudentPracticeFormPdf;
import com.sgp.systemsgp.service.pdf.PdfExportService;
import com.sgp.systemsgp.repository.AccountRepository;
import com.sgp.systemsgp.repository.EnrollmentRepository;
import com.sgp.systemsgp.repository.StudentPracticeFormRepository;
import com.sgp.systemsgp.repository.StudentPracticeFormPdfRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PracticeFormService {

    private static final int MAX_SCALE_RANGE = 20;
    private static final long MAX_COMPLETED_PDF_SIZE = 20L * 1024L * 1024L;

    private final StudentPracticeFormRepository practiceFormRepository;
    private final StudentPracticeFormPdfRepository practiceFormPdfRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final AccountRepository accountRepository;
    private final PracticeAccessService practiceAccessService;
    private final PdfExportService pdfExportService;

    @Transactional
    public PracticeFormResponse create(
            String username,
            CreatePracticeFormRequest request) {

        return createForm(username, request, PracticeFormKind.INTERVIEW);
    }

    @Transactional
    public PracticeFormResponse createObservation(
            String username,
            CreatePracticeFormRequest request) {

        return createForm(username, request, PracticeFormKind.OBSERVATION);
    }

    private PracticeFormResponse createForm(
            String username,
            CreatePracticeFormRequest request,
            PracticeFormKind formKind) {

        Account student = getAccount(username);
        Enrollment enrollment = getEnrollment(request.getEnrollmentId());

        validateStudentOwnsEnrollment(student, enrollment);
        validateEnrollmentApproved(enrollment);

        Institution institution = resolveEducationalInstitution(enrollment);
        PracticeFormTargetRole targetRole = resolveTargetRole(formKind, request.getTargetRole());
        Account target = resolveTarget(student, enrollment, targetRole, institution);

        StudentPracticeForm form = StudentPracticeForm.builder()
                .enrollment(enrollment)
                .student(student)
                .targetAccount(target)
                .educationalInstitution(institution)
                .formKind(formKind)
                .targetRole(targetRole)
                .status(Boolean.TRUE.equals(request.getDraft())
                        ? PracticeFormStatus.DRAFT
                        : PracticeFormStatus.SENT)
                .title(normalizeRequiredText(request.getTitle(), "El título del formulario es obligatorio"))
                .description(normalizeText(request.getDescription()))
                .build();

        replaceQuestions(form, request.getQuestions());

        practiceFormRepository.save(form);

        return mapToResponse(form, true);
    }

    public List<PracticeFormResponse> myForms(String username) {

        return practiceFormRepository
                .findByStudent_UsernameAndFormKindAndDeletedFalseOrderByCreatedAtDesc(
                        username,
                        PracticeFormKind.INTERVIEW)
                .stream()
                .map(form -> mapToResponse(form, false))
                .toList();
    }

    public List<PracticeFormResponse> myObservationForms(String username) {

        return practiceFormRepository
                .findByStudent_UsernameAndFormKindAndDeletedFalseOrderByCreatedAtDesc(
                        username,
                        PracticeFormKind.OBSERVATION)
                .stream()
                .map(form -> mapToResponse(form, false))
                .toList();
    }

    public List<PracticeFormResponse> assignedForms(String username) {

        return practiceFormRepository
                .findByTargetAccount_UsernameAndFormKindAndStatusInAndDeletedFalseOrderByCreatedAtDesc(
                        username,
                        PracticeFormKind.INTERVIEW,
                        List.of(PracticeFormStatus.SENT, PracticeFormStatus.PDF_RECEIVED))
                .stream()
                .map(form -> mapToResponse(form, false))
                .toList();
    }

    public List<PracticeFormResponse> managedForms(String username) {

        return managedFormsByKind(username, PracticeFormKind.INTERVIEW);
    }

    public List<PracticeFormResponse> managedObservationForms(String username) {

        return managedFormsByKind(username, PracticeFormKind.OBSERVATION);
    }

    public PracticeFormResponse getById(
            Long id,
            String username) {

        StudentPracticeForm form = getForm(id);
        Account account = getAccount(username);

        validateCanView(form, account);

        return mapToResponse(form, true);
    }

    public byte[] exportPdf(Long id, String username) {
        PracticeFormResponse form = getById(id, username);
        if (form.getCompletedPdfUrl() != null) return completedPdf(id, username).data();
        return exportBlankPdf(id, username);
    }

    public byte[] exportBlankPdf(Long id, String username) {
        PracticeFormResponse form = getById(id, username);
        if (form.getFormKind() != PracticeFormKind.INTERVIEW
                && form.getFormKind() != PracticeFormKind.OBSERVATION) {
            throw new BadRequestException("La descarga en blanco no está disponible para este instrumento.");
        }
        List<PdfExportService.PdfInterviewQuestion> questions = (form.getQuestions() == null
                ? List.<PracticeFormQuestionResponse>of() : form.getQuestions()).stream()
                .map(question -> new PdfExportService.PdfInterviewQuestion(
                        question.getOrder(), question.getPrompt(), "", question.getType().name(),
                        question.getOptions() == null ? List.of() : question.getOptions().stream()
                                .map(PracticeFormOptionResponse::getLabel).toList(),
                        question.getScaleMin(), question.getScaleMax(), question.getObservationSection(),
                        question.getAnswerLabel()))
                .toList();
        boolean observation = form.getFormKind() == PracticeFormKind.OBSERVATION;
        String studentName = observation ? form.getStudentFullName() : null;
        String tutorName = observation ? form.getInstitutionalTutorName() : null;
        return pdfExportService.createPracticeFormPdf(form.getTitle(), questions, studentName, tutorName, null,
                true, observation,
                form.getEducationalInstitutionName(), form.getCourseName());
    }

    @Transactional
    public PracticeFormResponse uploadCompletedPdf(Long id, String username, MultipartFile file) {
        StudentPracticeForm form = getForm(id);
        Account uploader = getAccount(username);
        validateCanUploadPdf(form, uploader);
        PracticeAccessService.requireOperationalEnrollment(form.getEnrollment());
        if (form.getStatus() != PracticeFormStatus.SENT && form.getStatus() != PracticeFormStatus.PDF_RECEIVED) {
            throw new BadRequestException("El formulario debe estar enviado antes de adjuntar el PDF firmado");
        }
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Selecciona el PDF completado y firmado");
        }
        if (file.getSize() > MAX_COMPLETED_PDF_SIZE) {
            throw new BadRequestException("El PDF escaneado no puede superar 20 MB");
        }
        String filename = StringUtils.cleanPath(Objects.requireNonNullElse(file.getOriginalFilename(), "formulario-firmado.pdf"));
        if (filename.contains("..") || !filename.toLowerCase(Locale.ROOT).endsWith(".pdf")) {
            throw new BadRequestException("El archivo debe ser un PDF válido");
        }
        try {
            byte[] data = file.getBytes();
            if (data.length < 5 || data[0] != '%' || data[1] != 'P' || data[2] != 'D' || data[3] != 'F' || data[4] != '-') {
                throw new BadRequestException("El archivo seleccionado no contiene un documento PDF válido");
            }
            form.setCompletedPdfFilename(filename);
            form.setCompletedPdfSize((long) data.length);
            form.setCompletedPdfUploadedBy(uploader);
            form.setCompletedPdfUploadedAt(LocalDateTime.now());
            form.setStatus(PracticeFormStatus.PDF_RECEIVED);
            practiceFormRepository.save(form);
            StudentPracticeFormPdf pdf = practiceFormPdfRepository.findByFormId(form.getId())
                    .orElseGet(() -> new StudentPracticeFormPdf(form, data));
            pdf.setData(data);
            practiceFormPdfRepository.save(pdf);
            return mapToResponse(form, true);
        } catch (java.io.IOException exception) {
            throw new BadRequestException("No se pudo leer el PDF seleccionado");
        }
    }

    public CompletedPdf completedPdf(Long id, String username) {
        StudentPracticeForm form = getForm(id);
        validateCanView(form, getAccount(username));
        StudentPracticeFormPdf pdf = practiceFormPdfRepository.findByFormId(form.getId())
                .orElseThrow(() -> new NotFoundException("Todavía no se ha subido el PDF completado"));
        if (pdf.getData() == null) {
            throw new NotFoundException("Todavía no se ha subido el PDF completado");
        }
        return new CompletedPdf(pdf.getData(), form.getCompletedPdfFilename(), form.getCompletedPdfSize());
    }

    public record CompletedPdf(byte[] data, String filename, Long size) { }

    public byte[] exportPdfForEnrollment(Long id, Long enrollmentId, String username) {
        PracticeFormResponse form = getById(id, username);
        if (!Objects.equals(form.getEnrollmentId(), enrollmentId)) {
            throw new AccessDeniedException("El instrumento no pertenece a esta práctica");
        }
        if (form.getCompletedPdfUrl() != null) return completedPdf(id, username).data();
        return exportBlankPdf(id, username);
    }

    @Transactional
    public PracticeFormResponse updateDraft(
            Long id,
            String username,
            CreatePracticeFormRequest request) {

        StudentPracticeForm form = getForm(id);
        Account student = getAccount(username);

        validateStudentOwnsForm(student, form);
        PracticeAccessService.requireOperationalEnrollment(form.getEnrollment());
        validateDraftEditable(form);

        Enrollment enrollment = getEnrollment(request.getEnrollmentId());

        validateStudentOwnsEnrollment(student, enrollment);
        validateEnrollmentApproved(enrollment);

        Institution institution = resolveEducationalInstitution(enrollment);
        PracticeFormTargetRole targetRole = resolveTargetRole(form.getFormKind(), request.getTargetRole());
        Account target = resolveTarget(student, enrollment, targetRole, institution);

        form.setEnrollment(enrollment);
        form.setTargetAccount(target);
        form.setEducationalInstitution(institution);
        form.setTargetRole(targetRole);
        form.setTitle(normalizeRequiredText(request.getTitle(), "El título del formulario es obligatorio"));
        form.setDescription(normalizeText(request.getDescription()));
        replaceQuestions(form, request.getQuestions());

        practiceFormRepository.save(form);

        return mapToResponse(form, true);
    }

    @Transactional
    public PracticeFormResponse sendDraft(
            Long id,
            String username) {

        StudentPracticeForm form = getForm(id);
        Account student = getAccount(username);

        validateStudentOwnsForm(student, form);
        PracticeAccessService.requireOperationalEnrollment(form.getEnrollment());
        validateDraftEditable(form);
        validateReadyToSend(form);

        form.setStatus(PracticeFormStatus.SENT);

        practiceFormRepository.save(form);

        return mapToResponse(form, true);
    }

    @Transactional
    public PracticeFormResponse duplicate(
            Long id,
            String username) {

        StudentPracticeForm source = getForm(id);
        Account student = getAccount(username);

        validateStudentOwnsForm(student, source);
        PracticeAccessService.requireOperationalEnrollment(source.getEnrollment());

        StudentPracticeForm copy = StudentPracticeForm.builder()
                .enrollment(source.getEnrollment())
                .student(student)
                .targetAccount(source.getFormKind() == PracticeFormKind.OBSERVATION
                        ? student
                        : source.getTargetAccount())
                .educationalInstitution(source.getEducationalInstitution())
                .formKind(source.getFormKind())
                .targetRole(source.getTargetRole())
                .status(PracticeFormStatus.SENT)
                .title(buildCopyTitle(source.getTitle()))
                .description(source.getDescription())
                .build();

        copyQuestions(source, copy);

        practiceFormRepository.save(copy);

        return mapToResponse(copy, true);
    }

    @Transactional
    public void deleteForm(Long id, String username) {
        StudentPracticeForm form = getForm(id);
        Account student = getAccount(username);
        validateStudentOwnsForm(student, form);
        PracticeAccessService.requireOperationalEnrollment(form.getEnrollment());
        if (form.getStatus() == PracticeFormStatus.PDF_RECEIVED && form.getFormKind() == PracticeFormKind.INTERVIEW) {
            throw new BadRequestException("Los documentos firmados recibidos se conservan en el historial y no se pueden eliminar.");
        }
        form.setDeleted(true);
        form.setDeletedAt(LocalDateTime.now());
        form.setUpdatedAt(LocalDateTime.now());
        practiceFormRepository.save(form);
    }

    private Account getAccount(String username) {

        return accountRepository
                .findByUsernameAndDeletedFalse(username)
                .orElseThrow(() -> new NotFoundException(
                        "Cuenta no encontrada"));
    }

    private Enrollment getEnrollment(Long id) {

        return enrollmentRepository
                .findById(id)
                .orElseThrow(() -> new NotFoundException(
                        "Inscripción no encontrada"));
    }

    private StudentPracticeForm getForm(Long id) {

        return practiceFormRepository
                .findByIdAndDeletedFalse(id)
                .orElseThrow(() -> new NotFoundException(
                        "Formulario de práctica no encontrado"));
    }

    private void validateStudentOwnsEnrollment(
            Account student,
            Enrollment enrollment) {

        if (enrollment.getAccount() == null
                || !Objects.equals(enrollment.getAccount().getId(), student.getId())) {
            throw new AccessDeniedException(
                    "No puedes crear formularios para una inscripción que no te pertenece");
        }
    }

    private void validateStudentOwnsForm(
            Account student,
            StudentPracticeForm form) {

        if (form.getStudent() == null
                || !Objects.equals(form.getStudent().getId(), student.getId())) {
            throw new AccessDeniedException(
                    "Solo el estudiante creador puede modificar este formulario");
        }
    }

    private void validateDraftEditable(StudentPracticeForm form) {

        if (form.getStatus() != PracticeFormStatus.DRAFT) {
            throw new BadRequestException(
                    "Solo se pueden editar formularios en borrador");
        }
    }

    private void validateReadyToSend(StudentPracticeForm form) {

        if (!StringUtils.hasText(form.getTitle())) {
            throw new BadRequestException(
                    "El título del formulario es obligatorio");
        }

        if (form.getQuestions() == null || form.getQuestions().isEmpty()) {
            throw new BadRequestException(
                    "Debe agregar al menos una pregunta antes de enviar");
        }
    }

    private void validateEnrollmentApproved(Enrollment enrollment) {

        if (enrollment.getStatus() != EnrollmentStatus.APPROVED) {
            throw new BadRequestException(
                    "Solo se pueden crear formularios para inscripciones aprobadas");
        }
        PracticeAccessService.requireOperationalEnrollment(enrollment);


    }

    private Institution resolveEducationalInstitution(Enrollment enrollment) {

        Institution institution = InstitutionalAssignmentResolver.educationalInstitution(enrollment);

        if (institution == null) {
            throw new BadRequestException(
                    "La inscripción debe tener tutor institucional con institución educativa asignada");
        }

        validateEducationalInstitution(institution);

        return institution;
    }

    private void validateEducationalInstitution(Institution institution) {

        if (!institution.isActive() || institution.isDeleted()) {
            throw new BadRequestException(
                    "La institución educativa receptora no está activa");
        }

        if (institution.getType() != InstitutionType.ESCUELA
                && institution.getType() != InstitutionType.COLEGIO) {
            throw new BadRequestException(
                    "La institución receptora debe ser una escuela o colegio");
        }
    }

    private Account resolveTarget(
            Account student,
            Enrollment enrollment,
            PracticeFormTargetRole targetRole,
            Institution institution) {

        if (targetRole == PracticeFormTargetRole.STUDENT_SELF) {
            return student;
        }

        if (targetRole == PracticeFormTargetRole.INSTITUTIONAL_TUTOR) {
            Account tutor = InstitutionalAssignmentResolver.institutionalTutor(enrollment);

            if (tutor == null) {
                throw new BadRequestException(
                        "La inscripción no tiene tutor institucional asignado");
            }

            validateActiveAccount(tutor, "El tutor institucional asignado no está disponible");
            return tutor;
        }

        if (targetRole == PracticeFormTargetRole.INSTITUTION_DIRECTOR) {
            List<Account> directors = accountRepository
                    .findByInstitution_IdAndRoles_NameAndDeletedFalseAndEnabledTrueAndLockedFalse(
                            institution.getId(),
                            RoleName.ROLE_DIRECTORA_INSTITUCION.name());

            return directors
                    .stream()
                    .min(Comparator.comparing(Account::getId))
                    .orElseThrow(() -> new BadRequestException(
                            "La institución educativa no tiene directora activa asignada"));
        }

        throw new BadRequestException(
                "Debe seleccionar el destinatario del formulario");
    }

    private void validateActiveAccount(
            Account account,
            String message) {

        if (account.isDeleted()
                || !account.isEnabled()
                || account.isLocked()) {
            throw new BadRequestException(message);
        }
    }

    private void validateCanView(
            StudentPracticeForm form,
            Account account) {

        if (isStudentOwner(form, account)
                || isTargetAccount(form, account)
                || isAssignedPracticeTutor(form, account)
                || hasRole(account, RoleName.ROLE_ADMIN)
                || practiceAccessService.isDirectorForCourse(
                        form.getEnrollment() != null ? form.getEnrollment().getCourse() : null,
                        account)) {
            return;
        }

        throw new AccessDeniedException(
                "No puedes ver este formulario de práctica");
    }

    private void validateCanUploadPdf(
            StudentPracticeForm form,
            Account recipient) {

        if (!isTargetAccount(form, recipient)) {
            throw new AccessDeniedException(
                    "Solo el destinatario asignado puede cargar el PDF firmado");
        }
    }

    private boolean isStudentOwner(
            StudentPracticeForm form,
            Account account) {

        return form.getStudent() != null
                && account != null
                && Objects.equals(form.getStudent().getId(), account.getId());
    }

    private boolean isTargetAccount(
            StudentPracticeForm form,
            Account account) {

        return form.getTargetAccount() != null
                && account != null
                && Objects.equals(form.getTargetAccount().getId(), account.getId());
    }

    private boolean isAssignedPracticeTutor(
            StudentPracticeForm form,
            Account account) {

        Course course = form.getEnrollment() != null
                ? form.getEnrollment().getCourse()
                : null;

        return course != null
                && course.getPracticeTutor() != null
                && account != null
                && Objects.equals(course.getPracticeTutor().getId(), account.getId());
    }

    private boolean hasRole(
            Account account,
            RoleName roleName) {

        return account.getRoles() != null
                && account.getRoles()
                        .stream()
                        .anyMatch(role -> roleName.name().equals(role.getName()));
    }

    private List<PracticeFormResponse> managedFormsByKind(
            String username,
            PracticeFormKind formKind) {

        Account account = getAccount(username);
        boolean globalAccess = hasRole(account, RoleName.ROLE_ADMIN)
                || hasRole(account, RoleName.ROLE_DIRECTOR_PRACTICAS);

        return practiceFormRepository
                .findManagedByFormKindAndStatus(
                        username,
                        globalAccess,
                        formKind,
                        PracticeFormStatus.PDF_RECEIVED)
                .stream()
                .filter(form -> canViewManagedForm(form, account))
                .map(form -> mapToResponse(form, false))
                .toList();
    }

    private boolean canViewManagedForm(StudentPracticeForm form, Account account) {

        return hasRole(account, RoleName.ROLE_ADMIN)
                || isAssignedPracticeTutor(form, account)
                || practiceAccessService.isDirectorForCourse(
                        form.getEnrollment() != null ? form.getEnrollment().getCourse() : null,
                        account);
    }

    private PracticeFormTargetRole resolveTargetRole(
            PracticeFormKind formKind,
            PracticeFormTargetRole requestedTargetRole) {

        if (formKind == PracticeFormKind.OBSERVATION) {
            if (requestedTargetRole != null
                    && requestedTargetRole != PracticeFormTargetRole.STUDENT_SELF) {
                throw new BadRequestException(
                        "El destinatario de la ficha de observación es el estudiante creador");
            }

            return PracticeFormTargetRole.STUDENT_SELF;
        }

        if (requestedTargetRole == null
                || requestedTargetRole == PracticeFormTargetRole.STUDENT_SELF) {
            throw new BadRequestException(
                    "Debe seleccionar el destinatario del formulario");
        }

        return requestedTargetRole;
    }

    private void copyQuestions(
            StudentPracticeForm source,
            StudentPracticeForm copy) {

        for (StudentPracticeFormQuestion sourceQuestion : sortedQuestions(source)) {
            StudentPracticeFormQuestion copiedQuestion = StudentPracticeFormQuestion.builder()
                    .form(copy)
                    .questionOrder(sourceQuestion.getQuestionOrder())
                    .type(sourceQuestion.getType())
                    .prompt(sourceQuestion.getPrompt())
                    .observationSection(sourceQuestion.getObservationSection())
                    .answerLabel(sourceQuestion.getAnswerLabel())
                    .required(sourceQuestion.isRequired())
                    .scaleMin(sourceQuestion.getScaleMin())
                    .scaleMax(sourceQuestion.getScaleMax())
                    .build();

            for (StudentPracticeFormOption sourceOption : sortedOptions(sourceQuestion)) {
                copiedQuestion.getOptions().add(StudentPracticeFormOption.builder()
                        .question(copiedQuestion)
                        .label(sourceOption.getLabel())
                        .optionOrder(sourceOption.getOptionOrder())
                        .build());
            }

            copy.getQuestions().add(copiedQuestion);
        }
    }

    private String buildCopyTitle(String title) {

        String normalizedTitle = normalizeText(title);

        if (!StringUtils.hasText(normalizedTitle)) {
            return "Copia";
        }

        String suffix = " (copia)";
        int maxBaseLength = Math.max(1, 160 - suffix.length());

        return normalizedTitle.length() > maxBaseLength
                ? normalizedTitle.substring(0, maxBaseLength) + suffix
                : normalizedTitle + suffix;
    }

    private void replaceQuestions(
            StudentPracticeForm form,
            List<CreatePracticeFormQuestionRequest> questionRequests) {

        if (questionRequests == null || questionRequests.isEmpty()) {
            throw new BadRequestException(
                    "Debe agregar al menos una pregunta");
        }

        form.getQuestions().clear();

        for (int index = 0; index < questionRequests.size(); index++) {
            CreatePracticeFormQuestionRequest request = questionRequests.get(index);
            int questionOrder = index + 1;
            PracticeFormQuestionType type = request.getType();

            String observationSection = normalizeText(request.getObservationSection());
            if (StringUtils.hasText(observationSection)
                    && !Set.of("B", "C", "D").contains(observationSection.toUpperCase(Locale.ROOT))) {
                throw new BadRequestException("El apartado de observación debe ser B, C o D.");
            }

            validateQuestionRequest(request, questionOrder);

            StudentPracticeFormQuestion question = StudentPracticeFormQuestion.builder()
                    .form(form)
                    .questionOrder(questionOrder)
                    .type(type)
                    .prompt(normalizeRequiredText(
                            request.getPrompt(),
                            "La pregunta " + questionOrder + " es obligatoria"))
                    .observationSection(StringUtils.hasText(observationSection)
                            ? observationSection.toUpperCase(Locale.ROOT) : null)
                    .answerLabel(normalizeText(request.getAnswerLabel()))
                    .required(request.getRequired() == null || request.getRequired())
                    .scaleMin(type == PracticeFormQuestionType.SCALE ? request.getScaleMin() : null)
                    .scaleMax(type == PracticeFormQuestionType.SCALE ? request.getScaleMax() : null)
                    .build();

            if (requiresOptions(type)) {
                List<String> labels = normalizeOptionLabels(request.getOptions());

                for (int optionIndex = 0; optionIndex < labels.size(); optionIndex++) {
                    question.getOptions().add(StudentPracticeFormOption.builder()
                            .question(question)
                            .label(labels.get(optionIndex))
                            .optionOrder(optionIndex + 1)
                            .build());
                }
            }

            form.getQuestions().add(question);
        }
    }

    private void validateQuestionRequest(
            CreatePracticeFormQuestionRequest request,
            int questionOrder) {

        if (request == null) {
            throw new BadRequestException(
                    "La pregunta " + questionOrder + " no puede estar vacía");
        }

        if (request.getType() == null) {
            throw new BadRequestException(
                    "Debe seleccionar el tipo de la pregunta " + questionOrder);
        }

        normalizeRequiredText(
                request.getPrompt(),
                "La pregunta " + questionOrder + " es obligatoria");

        if (requiresOptions(request.getType())) {
            List<String> labels = normalizeOptionLabels(request.getOptions());

            if (labels.size() < 2) {
                throw new BadRequestException(
                        "La pregunta " + questionOrder + " debe tener al menos dos opciones");
            }

            return;
        }

        if (request.getType() == PracticeFormQuestionType.SCALE) {
            validateScale(request, questionOrder);
        }
    }

    private void validateScale(
            CreatePracticeFormQuestionRequest request,
            int questionOrder) {

        if (request.getScaleMin() == null || request.getScaleMax() == null) {
            throw new BadRequestException(
                    "La pregunta " + questionOrder + " debe indicar mínimo y máximo de escala");
        }

        if (request.getScaleMin() >= request.getScaleMax()) {
            throw new BadRequestException(
                    "La escala de la pregunta " + questionOrder + " debe tener mínimo menor que máximo");
        }

        if (request.getScaleMax() - request.getScaleMin() > MAX_SCALE_RANGE) {
            throw new BadRequestException(
                    "La escala de la pregunta " + questionOrder + " no puede superar "
                            + MAX_SCALE_RANGE + " valores");
        }
    }

    private boolean requiresOptions(PracticeFormQuestionType type) {

        return type == PracticeFormQuestionType.SINGLE_CHOICE
                || type == PracticeFormQuestionType.MULTIPLE_CHOICE;
    }

    private List<String> normalizeOptionLabels(List<CreatePracticeFormOptionRequest> options) {

        if (options == null) {
            return List.of();
        }

        List<String> labels = options
                .stream()
                .map(option -> option != null ? option.getLabel() : null)
                .map(this::normalizeText)
                .filter(StringUtils::hasText)
                .toList();

        Set<String> uniqueLabels = new LinkedHashSet<>(labels);

        if (uniqueLabels.size() != labels.size()) {
            throw new BadRequestException(
                    "Las opciones de una pregunta no pueden repetirse");
        }

        return new ArrayList<>(uniqueLabels);
    }

    private List<StudentPracticeFormQuestion> sortedQuestions(StudentPracticeForm form) {

        return form.getQuestions()
                .stream()
                .sorted(Comparator.comparing(StudentPracticeFormQuestion::getQuestionOrder))
                .toList();
    }

    private List<StudentPracticeFormOption> sortedOptions(StudentPracticeFormQuestion question) {

        return question.getOptions()
                .stream()
                .sorted(Comparator.comparing(StudentPracticeFormOption::getOptionOrder))
                .toList();
    }

    private String normalizeRequiredText(
            String value,
            String message) {

        String normalized = normalizeText(value);

        if (!StringUtils.hasText(normalized)) {
            throw new BadRequestException(message);
        }

        return normalized;
    }

    private String normalizeText(String value) {

        return StringUtils.hasText(value)
                ? value.trim()
                : null;
    }

    private PracticeFormResponse mapToResponse(
            StudentPracticeForm form,
            boolean includeQuestions) {

        Enrollment enrollment = form.getEnrollment();
        Course course = enrollment != null
                ? enrollment.getCourse()
                : null;
        Account student = form.getStudent();
        Person person = student != null
                ? student.getPerson()
                : null;

        return PracticeFormResponse.builder()
                .id(form.getId())
                .enrollmentId(enrollment != null ? enrollment.getId() : null)
                .courseId(course != null ? course.getId() : null)
                .courseName(course != null ? course.getName() : null)
                .practiceName(enrollment != null && enrollment.getPractice() != null ? enrollment.getPractice().getName() : null)
                .coverImageUrl(EntityImageService.practiceCoverUrl(enrollment != null ? enrollment.getPractice() : null))
                .student(student != null ? student.getUsername() : null)
                .studentFullName(person != null ? joinNames(person.getNames(), person.getLastNames()) : null)
                .institutionalTutorName(fullNameOrUsername(
                        InstitutionalAssignmentResolver.institutionalTutor(enrollment)))
                .educationalInstitutionId(
                        form.getEducationalInstitution() != null
                                ? form.getEducationalInstitution().getId()
                                : null)
                .educationalInstitutionName(
                        form.getEducationalInstitution() != null
                                ? form.getEducationalInstitution().getName()
                                : null)
                .targetRole(form.getTargetRole())
                .formKind(form.getFormKind())
                .target(fullNameOrUsername(form.getTargetAccount()))
                .status(form.getStatus())
                .title(form.getTitle())
                .description(form.getDescription())
                .createdAt(form.getCreatedAt())
                .completedPdfFilename(form.getCompletedPdfFilename())
                .completedPdfSize(form.getCompletedPdfSize())
                .completedPdfUploadedAt(form.getCompletedPdfUploadedAt())
                .completedPdfUploadedBy(form.getCompletedPdfUploadedBy() == null ? null : form.getCompletedPdfUploadedBy().getUsername())
                .completedPdfUrl(form.getCompletedPdfFilename() == null ? null : "/api/practice-forms/" + form.getId() + "/completed-pdf")
                .questions(includeQuestions ? mapQuestions(form) : List.of())
                .build();
    }

    private List<PracticeFormQuestionResponse> mapQuestions(StudentPracticeForm form) {
        return sortedQuestions(form).stream().map(this::mapQuestion).toList();
    }

    private PracticeFormQuestionResponse mapQuestion(StudentPracticeFormQuestion question) {
        return PracticeFormQuestionResponse.builder()
                .id(question.getId())
                .order(question.getQuestionOrder())
                .type(question.getType())
                .prompt(question.getPrompt())
                .observationSection(question.getObservationSection())
                .answerLabel(question.getAnswerLabel())
                .required(question.isRequired())
                .scaleMin(question.getScaleMin())
                .scaleMax(question.getScaleMax())
                .options(mapOptions(question))
                .build();
    }

    private List<PracticeFormOptionResponse> mapOptions(StudentPracticeFormQuestion question) {

        return sortedOptions(question)
                .stream()
                .map(option -> PracticeFormOptionResponse.builder()
                        .id(option.getId())
                        .label(option.getLabel())
                        .order(option.getOptionOrder())
                        .build())
                .toList();
    }

    private String fullNameOrUsername(Account account) {
        return account == null ? null : DocumentPdfData.name(account);
    }

    private String joinNames(
            String names,
            String lastNames) {

        String joined = ((names != null ? names : "")
                + " "
                + (lastNames != null ? lastNames : ""))
                .trim();

        return joined.isBlank() ? null : joined;
    }
}
