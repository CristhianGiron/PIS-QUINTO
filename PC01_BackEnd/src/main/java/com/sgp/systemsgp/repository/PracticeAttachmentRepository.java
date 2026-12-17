package com.sgp.systemsgp.repository;

import com.sgp.systemsgp.model.PracticeAttachment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PracticeAttachmentRepository extends JpaRepository<PracticeAttachment, Long> {
    Optional<PracticeAttachment> findByIdAndDeletedFalse(Long id);
    List<PracticeAttachment> findByEnrollment_Account_UsernameAndDeletedFalseOrderByUploadedAtDesc(String username);
    List<PracticeAttachment> findByEnrollment_IdAndDeletedFalseOrderByUploadedAtDesc(Long enrollmentId);
    List<PracticeAttachment> findByEnrollment_Course_PracticeTutor_UsernameAndDeletedFalseOrderByUploadedAtDesc(String username);
    List<PracticeAttachment> findByEnrollment_Group_InstitutionalTutor_UsernameAndDeletedFalseOrderByUploadedAtDesc(String username);
    List<PracticeAttachment> findByEnrollment_Course_InstitutionalTutor_UsernameAndDeletedFalseOrderByUploadedAtDesc(String username);
    List<PracticeAttachment> findByDeletedFalseOrderByUploadedAtDesc();
}
