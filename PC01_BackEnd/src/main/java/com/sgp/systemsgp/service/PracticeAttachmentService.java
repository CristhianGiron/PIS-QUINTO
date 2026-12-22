package com.sgp.systemsgp.service;

import com.sgp.systemsgp.dto.practicephoto.PracticeAttachmentResponse;
import com.sgp.systemsgp.dto.practicephoto.PracticePhotoFileResponse;
import com.sgp.systemsgp.exception.BadRequestException;
import com.sgp.systemsgp.exception.NotFoundException;
import com.sgp.systemsgp.model.*;
import com.sgp.systemsgp.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.time.LocalDateTime;
import java.util.*;

@Service @RequiredArgsConstructor
public class PracticeAttachmentService {
    private static final long MAX_SIZE = 10L * 1024 * 1024;
    private final PracticeAttachmentRepository repository;
    private final EnrollmentRepository enrollmentRepository;
    private final AccountRepository accountRepository;
    private final PracticeAccessService access;

    @Transactional
    public PracticeAttachmentResponse upload(String username, Long enrollmentId, MultipartFile file, String description) {
        Account account = account(username);
        Enrollment enrollment = enrollment(enrollmentId);
        if (!access.isStudentForEnrollment(enrollment, account)) throw new AccessDeniedException("Solo puedes adjuntar documentos a tu propia práctica.");
        PracticeAccessService.requireOperationalEnrollment(enrollment);
        validate(file);
        try {
            PracticeAttachment item = repository.save(PracticeAttachment.builder().enrollment(enrollment).uploadedBy(account)
                    .originalFilename(filename(file)).description(clean(description)).fileSize(file.getSize()).data(file.getBytes())
                    .uploadedAt(LocalDateTime.now()).build());
            return map(item);
        } catch (IOException e) { throw new BadRequestException("No se pudo leer el PDF seleccionado."); }
    }

    @Transactional(readOnly = true)
    public List<PracticeAttachmentResponse> mine(String username) {
        return repository.findByEnrollment_Account_UsernameAndDeletedFalseOrderByUploadedAtDesc(username).stream().map(this::map).toList();
    }

    @Transactional(readOnly = true)
    public List<PracticeAttachmentResponse> review(String username) {
        Account reviewer = account(username);
        List<PracticeAttachment> found = new ArrayList<>();
        if (access.isAdmin(reviewer) || reviewer.getRoles().stream().anyMatch(r -> "ROLE_DIRECTOR_PRACTICAS".equals(r.getName()))) found.addAll(repository.findByDeletedFalseOrderByUploadedAtDesc());
        else if (reviewer.getRoles().stream().anyMatch(r -> "ROLE_TUTOR_PRACTICAS".equals(r.getName()))) found.addAll(repository.findByEnrollment_Course_PracticeTutor_UsernameAndDeletedFalseOrderByUploadedAtDesc(username));
        else if (reviewer.getRoles().stream().anyMatch(r -> "ROLE_TUTOR_INSTITUCIONAL".equals(r.getName()))) {
            found.addAll(repository.findByEnrollment_Group_InstitutionalTutor_UsernameAndDeletedFalseOrderByUploadedAtDesc(username));
            found.addAll(repository.findByEnrollment_Course_InstitutionalTutor_UsernameAndDeletedFalseOrderByUploadedAtDesc(username));
        } else throw new AccessDeniedException("No tienes acceso a la revisión de anexos.");
        return found.stream().filter(a -> access.canViewEnrollment(a.getEnrollment(), reviewer)).collect(java.util.stream.Collectors.toMap(PracticeAttachment::getId, a -> a, (a,b) -> a, LinkedHashMap::new)).values().stream().map(this::map).toList();
    }

    @Transactional(readOnly = true)
    public List<PracticeAttachmentResponse> forEnrollment(Long enrollmentId, String username) {
        Enrollment enrollment = enrollment(enrollmentId); Account user = account(username);
        if (!access.canViewEnrollment(enrollment, user)) throw new AccessDeniedException("No tienes acceso a los anexos de esta práctica.");
        return repository.findByEnrollment_IdAndDeletedFalseOrderByUploadedAtDesc(enrollmentId).stream().map(this::map).toList();
    }

    @Transactional
    public void delete(Long id, String username) {
        PracticeAttachment a = item(id); Account user = account(username);
        if (!Objects.equals(a.getUploadedBy().getId(), user.getId())) throw new AccessDeniedException("Solo quien subió el anexo puede quitarlo.");
        PracticeAccessService.requireOperationalEnrollment(a.getEnrollment()); a.setDeleted(true); a.setDeletedAt(LocalDateTime.now()); a.setUpdatedAt(LocalDateTime.now()); repository.save(a);
    }

    @Transactional(readOnly = true)
    public PracticePhotoFileResponse content(Long id, String username) {
        PracticeAttachment a = item(id); Account user = account(username);
        if (!access.canViewEnrollment(a.getEnrollment(), user)) throw new AccessDeniedException("No tienes acceso a este anexo.");
        return new PracticePhotoFileResponse(a.getData(), "application/pdf", a.getOriginalFilename(), a.getFileSize());
    }

    @Transactional(readOnly = true)
    public PracticePhotoFileResponse contentForEnrollment(Long id, Long enrollmentId, String username) {
        PracticeAttachment attachment = item(id);
        if (!Objects.equals(attachment.getEnrollment().getId(), enrollmentId)) {
            throw new AccessDeniedException("El anexo no pertenece a esta práctica.");
        }
        return content(id, username);
    }

    private void validate(MultipartFile f) {
        if (f == null || f.isEmpty()) throw new BadRequestException("Selecciona un archivo PDF.");
        if (f.getSize() > MAX_SIZE) throw new BadRequestException("El PDF no puede superar 10 MB.");
        String name = filename(f);
        if (!name.toLowerCase(Locale.ROOT).endsWith(".pdf") || (StringUtils.hasText(f.getContentType()) && !"application/pdf".equalsIgnoreCase(f.getContentType()))) throw new BadRequestException("El anexo debe ser un archivo PDF.");
        try { byte[] b = f.getBytes(); if (b.length < 5 || b[0] != '%' || b[1] != 'P' || b[2] != 'D' || b[3] != 'F' || b[4] != '-') throw new BadRequestException("El archivo seleccionado no contiene una cabecera PDF válida."); }
        catch (IOException e) { throw new BadRequestException("No se pudo leer el PDF seleccionado."); }
    }
    private String filename(MultipartFile f) { return StringUtils.cleanPath(Objects.requireNonNullElse(f.getOriginalFilename(), "anexo.pdf")); }
    private String clean(String s) { return StringUtils.hasText(s) ? s.trim() : null; }
    private Account account(String u) { return accountRepository.findByUsernameAndDeletedFalse(u).orElseThrow(() -> new NotFoundException("Cuenta no encontrada.")); }
    private Enrollment enrollment(Long id) { return enrollmentRepository.findById(id).orElseThrow(() -> new NotFoundException("Práctica no encontrada.")); }
    private PracticeAttachment item(Long id) { return repository.findByIdAndDeletedFalse(id).orElseThrow(() -> new NotFoundException("Anexo no encontrado.")); }
    private PracticeAttachmentResponse map(PracticeAttachment a) {
        Enrollment e=a.getEnrollment(); Account student=e.getAccount(); String name=student.getPerson()==null?student.getUsername():String.join(" ", Arrays.asList(student.getPerson().getNames(),student.getPerson().getLastNames()).stream().filter(Objects::nonNull).toList());
        return new PracticeAttachmentResponse(a.getId(),e.getId(),name,e.getCourse()==null?null:e.getCourse().getName(),a.getOriginalFilename(),a.getDescription(),a.getFileSize(),a.getUploadedBy().getUsername(),a.getUploadedAt(),"/api/practice-attachments/"+a.getId()+"/content");
    }
}
