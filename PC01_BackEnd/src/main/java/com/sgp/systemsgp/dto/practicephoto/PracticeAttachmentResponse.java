package com.sgp.systemsgp.dto.practicephoto;

import java.time.LocalDateTime;

public record PracticeAttachmentResponse(Long id, Long enrollmentId, String studentFullName,
        String courseName, String originalFilename, String description, Long fileSize,
        String uploadedBy, LocalDateTime uploadedAt, String contentUrl) { }
