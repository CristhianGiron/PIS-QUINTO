/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          AccountService.java
 * @fecha         2026-11-09 11:08:16
 * @nota          Implementa la lógica de aplicación de las cuentas de usuario.
 */

package com.sgp.systemsgp.service;

import com.sgp.systemsgp.dto.account.AccountResponse;
import com.sgp.systemsgp.dto.account.AdminPasswordRecoveryRequest;
import com.sgp.systemsgp.dto.account.ChangePasswordRequest;
import com.sgp.systemsgp.dto.account.UpdateAccountRequest;

import com.sgp.systemsgp.enums.RoleName;
import com.sgp.systemsgp.exception.BadRequestException;
import com.sgp.systemsgp.exception.NotFoundException;

import com.sgp.systemsgp.model.Account;
import com.sgp.systemsgp.model.AcademicCycle;
import com.sgp.systemsgp.model.Career;
import com.sgp.systemsgp.model.Course;
import com.sgp.systemsgp.model.CourseGroup;
import com.sgp.systemsgp.model.Faculty;
import com.sgp.systemsgp.model.Grade;
import com.sgp.systemsgp.model.GradeParallel;
import com.sgp.systemsgp.model.Institution;
import com.sgp.systemsgp.model.Person;
import com.sgp.systemsgp.model.Role;

import com.sgp.systemsgp.repository.AccountRepository;
import com.sgp.systemsgp.repository.CourseGroupRepository;
import com.sgp.systemsgp.repository.CourseRepository;
import com.sgp.systemsgp.repository.CourseStudentMembershipRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.web.multipart.MultipartFile;
import org.springframework.beans.factory.annotation.Value;

import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class AccountService {

        private static final long MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5MB

        private static final Set<String> ALLOWED_IMAGE_TYPES = Set.of(
                        "image/jpeg",
                        "image/png",
                        "image/webp");

        private final AccountRepository accountRepository;
        private final CourseRepository courseRepository;
        private final CourseGroupRepository courseGroupRepository;
        private final CourseStudentMembershipRepository courseStudentMembershipRepository;
        private final PracticeAccessService practiceAccessService;
        private final PasswordEncoder passwordEncoder;

        @Value("${app.admin-recovery.enabled:false}")
        private boolean recoveryEnabled;

        @Value("${app.admin-recovery.secret:}")
        private String recoverySecret;

        /*
         * Buscar cuenta por username
         */
        private Account getByUsername(String username) {

                return accountRepository.findByUsernameAndDeletedFalse(username)
                                .orElseThrow(() -> new NotFoundException(
                                                "Cuenta no encontrada"));
        }

        /*
         * PERFIL ACTUAL
         */
        public AccountResponse getMyAccount(
                        String username) {

                Account account = getByUsername(username);

                return mapToResponse(account);
        }

        /*
         * Listar todos los usuarios
         */

        public Page<AccountResponse> getAll(
                        Pageable pageable) {

                return accountRepository
                                .findByDeletedFalse(pageable)

                                .map(this::mapToResponse);
        }

        /*
         * ACTUALIZAR PERFIL + IMAGEN OPCIONAL
         */
        public AccountResponse updateMyAccount(
                        String username,
                        UpdateAccountRequest request,
                        MultipartFile file) {

                Account account = getByUsername(username);

                Person person = account.getPerson();

                /*
                 * ACTUALIZAR SOLO CAMPOS ENVIADOS
                 */

                if (request.getNames() != null) {

                        person.setNames(
                                        request.getNames());
                }

                if (request.getLastNames() != null) {

                        person.setLastNames(
                                        request.getLastNames());
                }

                boolean academicStaff = account.getRoles().stream()
                                .anyMatch(role -> !"ROLE_ESTUDIANTE".equals(role.getName()));
                if (academicStaff && request.getAcademicTitles() != null) {
                        person.setAcademicTitles(request.getAcademicTitles().stream()
                                        .filter(title -> title != null)
                                        .map(String::trim)
                                        .filter(title -> !title.isBlank())
                                        .distinct()
                                        .toList());
                        person.setAcademicTitlesVerified(Boolean.TRUE.equals(request.getAcademicTitlesVerified())
                                        && !person.getAcademicTitles().isEmpty());
                } else if (academicStaff && Boolean.FALSE.equals(request.getAcademicTitlesVerified())) {
                        person.setAcademicTitlesVerified(false);
                }

                if (request.getPhone() != null) {

                        person.setPhone(
                                        request.getPhone());
                }

                if (request.getAddress() != null) {

                        person.setAddress(
                                        request.getAddress());
                }

                /*
                 * VALIDAR Y GUARDAR IMAGEN
                 */
                if (file != null && !file.isEmpty()) {

                        validateProfileImage(file);

                        try {

                                account.setProfileImage(
                                                file.getBytes());

                                account.setProfileImageType(
                                                file.getContentType());

                        } catch (Exception e) {

                                throw new BadRequestException(
                                                "Error al procesar imagen");
                        }
                }

                accountRepository.save(account);

                return mapToResponse(account);
        }

        /*
         * OBTENER IMAGEN PERFIL
         */
        public ResponseEntity<byte[]> getProfileImage(
                        Long id,
                        String requesterUsername,
                        boolean requesterAdmin) {

                Account account = accountRepository.findByIdAndDeletedFalse(id)
                                .orElseThrow(() -> new NotFoundException(
                                                "Cuenta no encontrada"));

                boolean isOwner = account.getUsername().equals(requesterUsername);
                boolean assignedPracticeStaff = false;
                if (!requesterAdmin && !isOwner) {
                        Account requester = getByUsername(requesterUsername);
                        assignedPracticeStaff = courseStudentMembershipRepository
                                        .findByStudent_IdAndActiveTrue(id).stream()
                                        .anyMatch(membership -> practiceAccessService.isPracticeTutorForCourse(
                                                        membership.getCourse(), requester)
                                                        || practiceAccessService.isDirectorForCourse(
                                                                        membership.getCourse(), requester));
                }

                if (!requesterAdmin && !isOwner && !assignedPracticeStaff) {

                        throw new AccessDeniedException(
                                        "No puedes acceder a esta imagen");
                }

                if (account.getProfileImage() == null) {

                        throw new NotFoundException(
                                        "La cuenta no tiene imagen");
                }

                MediaType mediaType = account.getProfileImageType() != null
                                ? MediaType.parseMediaType(
                                                account.getProfileImageType())
                                : MediaType.APPLICATION_OCTET_STREAM;

                return ResponseEntity.ok()

                                .contentType(mediaType)

                                .body(
                                                account.getProfileImage());
        }

        /*
         * VALIDAR IMAGEN
         */
        private void validateProfileImage(
                        MultipartFile file) {

                /*
                 * Tamaño máximo
                 */
                if (file.getSize() > MAX_IMAGE_SIZE) {

                        throw new BadRequestException(
                                        "La imagen supera el límite de 5MB");
                }

                /*
                 * Tipo permitido
                 */
                String type = file.getContentType();

                if (type == null
                                || !ALLOWED_IMAGE_TYPES.contains(type)) {

                        throw new BadRequestException(
                                        "Formato de imagen no permitido");
                }
        }

        /*
         * MAPPER
         */
        private AccountResponse mapToResponse(
                        Account account) {

                Person person = account.getPerson();
                AcademicCycle academicCycle = resolveAcademicCycle(account);
                Career career = academicCycle != null ? academicCycle.getCareer() : account.getCareer();
                Faculty faculty = career != null ? career.getFaculty() : null;
                Institution academicInstitution = faculty != null ? faculty.getInstitution() : null;
                Grade grade = account.getGrade();
                GradeParallel gradeParallel = account.getGradeParallel();

                String imageUrl = null;

                if (account.getProfileImage() != null) {

                        imageUrl = "/api/account/"
                                        + account.getId()
                                        + "/image";
                }

                return AccountResponse.builder()

                                .id(account.getId())

                                .username(account.getUsername())

                                .names(person.getNames())

                                .lastNames(person.getLastNames())

                                .academicTitles(person.getAcademicTitles())

                                .academicTitlesVerified(person.isAcademicTitlesVerified())

                                .cedula(person.getCedula())

                                .institutionalEmail(
                                                person.getInstitutionalEmail())

                                .phone(person.getPhone())

                                .address(person.getAddress())

                                .profileImageUrl(imageUrl)

                                .academicCycleId(
                                                academicCycle != null
                                                                ? academicCycle.getId()
                                                                : null)

                                .academicCycle(
                                                academicCycle != null
                                                                ? academicCycle.getName()
                                                                : null)

                                .careerId(
                                                career != null
                                                                ? career.getId()
                                                                : null)

                                .career(
                                                career != null
                                                                ? career.getName()
                                                                : null)

                                .facultyId(
                                                faculty != null
                                                                ? faculty.getId()
                                                                : null)

                                .faculty(
                                                faculty != null
                                                                ? faculty.getName()
                                                                : null)

                                .academicInstitutionId(
                                                academicInstitution != null
                                                                ? academicInstitution.getId()
                                                                : null)

                                .academicInstitution(
                                                academicInstitution != null
                                                                ? academicInstitution.getName()
                                                                : null)

                                .institutionId(
                                                account.getInstitution() != null
                                                                ? account.getInstitution().getId()
                                                                : null)

                                .institution(
                                                account.getInstitution() != null
                                                                ? account.getInstitution().getName()
                                                                : null)

                                .gradeId(
                                                grade != null
                                                                ? grade.getId()
                                                                : null)

                                .grade(
                                                grade != null
                                                                ? grade.getName()
                                                                : null)

                                .gradeParallelId(
                                                gradeParallel != null
                                                                ? gradeParallel.getId()
                                                                : null)

                                .gradeParallel(
                                                gradeParallel != null
                                                                ? gradeParallel.getName()
                                                                : null)

                                .enabled(account.isEnabled())

                                .locked(account.isLocked())

                                .deleted(account.isDeleted())

                                .passwordChangeRequired(account.isPasswordChangeRequired())

                                .createdAt(account.getCreatedAt())

                                .updatedAt(account.getUpdatedAt())

                                .roles(
                                                account.getRoles()
                                                                .stream()
                                                                .map(role -> role.getName())
                                                                .collect(Collectors.toSet()))

                                .build();
        }

        // CAMBIO DE CONTRASEÑA

        public void changePassword(
                        String username,
                        ChangePasswordRequest request) {

                Account account = accountRepository.lockForSecurityUpdate(username).orElseThrow(()->new NotFoundException("Cuenta no encontrada"));

                /*
                 * VALIDAR PASSWORD ACTUAL
                 */
                boolean matches = passwordEncoder.matches(
                                request.getCurrentPassword(),
                                account.getPassword());

                if (!matches) {

                        throw new BadRequestException(
                                        "La contraseña actual es incorrecta");
                }

                /*
                 * VALIDAR CONFIRMACIÓN
                 */
                if (!request.getNewPassword()
                                .equals(request.getConfirmPassword())) {

                        throw new BadRequestException(
                                        "Las contraseñas no coinciden");
                }

                /*
                 * EVITAR MISMA PASSWORD
                 */
                boolean samePassword = passwordEncoder.matches(
                                request.getNewPassword(),
                                account.getPassword());

                if (samePassword) {

                        throw new BadRequestException(
                                        "La nueva contraseña no puede ser igual a la actual");
                }

                /*
                 * ACTUALIZAR PASSWORD
                 */
                account.setPassword(

                                passwordEncoder.encode(
                                                request.getNewPassword()));

                account.setPasswordChangeRequired(false);
                account.setAuthVersion(account.getAuthVersion()+1);

                accountRepository.save(account);
        }

        public void recoverAdminPassword(AdminPasswordRecoveryRequest request) {

                if (!recoveryEnabled) {
                        throw new BadRequestException(
                                        "El endpoint de recuperación temporal está deshabilitado");
                }

                if (recoverySecret.isBlank() || !recoverySecret.equals(request.getRecoveryKey())) {
                        throw new BadRequestException("La clave de recuperación es inválida");
                }

                Account account = accountRepository.lockForSecurityUpdate(request.getUsername())
                                .orElseThrow(() -> new NotFoundException("Cuenta no encontrada"));

                boolean isAdmin = account.getRoles().stream()
                                .anyMatch(role -> RoleName.ROLE_ADMIN.name().equals(role.getName()));

                if (!isAdmin) {
                        throw new BadRequestException(
                                        "Solo los usuarios con rol ADMIN pueden recuperarse con este endpoint");
                }

                if (!request.getNewPassword().equals(request.getConfirmPassword())) {
                        throw new BadRequestException("Las contraseñas no coinciden");
                }

                boolean samePassword = passwordEncoder.matches(request.getNewPassword(), account.getPassword());

                if (samePassword) {
                        throw new BadRequestException("La nueva contraseña no puede ser igual a la actual");
                }

                account.setPassword(passwordEncoder.encode(request.getNewPassword()));
                account.setPasswordChangeRequired(false);
                account.setAuthVersion(account.getAuthVersion()+1);
                accountRepository.save(account);
        }

        private AcademicCycle resolveAcademicCycle(Account account) {

                if (account.getAcademicCycle() != null) {
                        return account.getAcademicCycle();
                }

                Course scopedCourse = resolveScopedCourse(account);

                return scopedCourse != null
                                ? scopedCourse.getAcademicCycle()
                                : null;
        }

        private Course resolveScopedCourse(Account account) {

                if (account == null || account.getCareer() != null) {
                        return null;
                }

                return courseRepository
                                .findByPracticeTutor_UsernameAndDeletedFalse(account.getUsername())
                                .stream()
                                .findFirst()
                                .or(() -> courseRepository
                                                .findByInstitutionalTutor_UsernameAndDeletedFalse(account.getUsername())
                                                .stream()
                                                .findFirst())
                                .or(() -> courseGroupRepository
                                                .findByInstitutionalTutor_UsernameAndDeletedFalse(account.getUsername())
                                                .stream()
                                                .map(CourseGroup::getCourse)
                                                .findFirst())
                                .orElse(null);
        }

        public Page<AccountResponse> searchForViewer(String viewer, String username, String email, String names, String lastNames,
                        String cedula, String role, Boolean enabled, Pageable pageable) {
            Account actor = accountRepository.findByUsernameAndDeletedFalse(viewer)
                    .orElseThrow(() -> new NotFoundException("Cuenta no encontrada"));
            boolean admin = actor.getRoles().stream().anyMatch(r -> r.getName().equals("ROLE_ADMIN"));
            Long universityId = null;
            if (!admin && actor.getRoles().stream().anyMatch(r -> r.getName().equals("ROLE_DIRECTOR_PRACTICAS"))) {
                com.sgp.systemsgp.model.Institution university = actor.getCareer() != null && actor.getCareer().getFaculty() != null
                        ? actor.getCareer().getFaculty().getInstitution() : null;
                universityId = university != null ? university.getId() : -1L;
            }
            return accountRepository.search(username, email, names, lastNames, cedula, role, admin ? enabled : Boolean.TRUE, universityId, pageable)
                    .map(account -> admin ? mapToResponse(account) : AccountResponse.builder()
                            .id(account.getId()).username(account.getUsername())
                            .names(account.getPerson() != null ? account.getPerson().getNames() : null)
                            .lastNames(account.getPerson() != null ? account.getPerson().getLastNames() : null)
                            .academicTitles(account.getPerson() != null ? account.getPerson().getAcademicTitles() : java.util.List.of())
                            .academicTitlesVerified(account.getPerson() != null && account.getPerson().isAcademicTitlesVerified())
                            .institutionId(account.getInstitution() != null ? account.getInstitution().getId() : null)
                            .institution(account.getInstitution() != null ? account.getInstitution().getName() : null)
                            .gradeId(account.getGrade() != null ? account.getGrade().getId() : null)
                            .gradeParallelId(account.getGradeParallel() != null ? account.getGradeParallel().getId() : null)
                            .enabled(account.isEnabled()).roles(account.getRoles().stream().map(com.sgp.systemsgp.model.Role::getName).collect(java.util.stream.Collectors.toSet())).build());
        }

        public Page<AccountResponse> search(

                        String username,

                        String email,

                        String names,

                        String lastNames,

                        String cedula,

                        String role,

                        Boolean enabled,

                        Pageable pageable) {

                return accountRepository
                                .search(
                                                username,
                                                email,
                                                names,
                                                lastNames,
                                                cedula,
                                                role,
                                                enabled,
                                                null,
                                                pageable)

                                .map(this::mapToResponse);
        }
}
