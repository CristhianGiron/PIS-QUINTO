package com.sgp.systemsgp.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "practice_attachments")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class PracticeAttachment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "enrollment_id", nullable = false)
    private Enrollment enrollment;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "uploaded_by", nullable = false)
    private Account uploadedBy;
    @Column(nullable = false) private String originalFilename;
    @Lob @Column(columnDefinition = "LONGTEXT") private String description;
    @Column(nullable = false) private Long fileSize;
    @Lob @Column(nullable = false, columnDefinition = "LONGBLOB") private byte[] data;
    @Column(nullable = false) private LocalDateTime uploadedAt;
    @Builder.Default private boolean deleted = false;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime deletedAt;
}
