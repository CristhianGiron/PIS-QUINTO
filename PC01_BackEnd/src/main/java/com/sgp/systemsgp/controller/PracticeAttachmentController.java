package com.sgp.systemsgp.controller;

import com.sgp.systemsgp.dto.practicephoto.PracticeAttachmentResponse;
import com.sgp.systemsgp.dto.practicephoto.PracticePhotoFileResponse;
import com.sgp.systemsgp.service.PracticeAttachmentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;

@RestController @RequestMapping("/api/practice-attachments") @RequiredArgsConstructor
public class PracticeAttachmentController {
    private final PracticeAttachmentService service;
    @PostMapping(consumes=MediaType.MULTIPART_FORM_DATA_VALUE) @PreAuthorize("hasRole('ESTUDIANTE')")
    public PracticeAttachmentResponse upload(Authentication a,@RequestParam Long enrollmentId,@RequestParam MultipartFile file,@RequestParam(required=false) String description){return service.upload(a.getName(),enrollmentId,file,description);}
    @GetMapping("/me") @PreAuthorize("hasRole('ESTUDIANTE')") public List<PracticeAttachmentResponse> mine(Authentication a){return service.mine(a.getName());}
    @GetMapping("/review") @PreAuthorize("hasAnyRole('TUTOR_PRACTICAS','TUTOR_INSTITUCIONAL','DIRECTOR_PRACTICAS','ADMIN')") public List<PracticeAttachmentResponse> review(Authentication a){return service.review(a.getName());}
    @GetMapping("/enrollment/{id}") @PreAuthorize("hasAnyRole('ESTUDIANTE','TUTOR_PRACTICAS','TUTOR_INSTITUCIONAL','DIRECTOR_PRACTICAS','ADMIN')") public List<PracticeAttachmentResponse> enrollment(@PathVariable Long id,Authentication a){return service.forEnrollment(id,a.getName());}
    @DeleteMapping("/{id}") @PreAuthorize("hasRole('ESTUDIANTE')") public void delete(@PathVariable Long id,Authentication a){service.delete(id,a.getName());}
    @GetMapping("/{id}/content") @PreAuthorize("hasAnyRole('ESTUDIANTE','TUTOR_PRACTICAS','TUTOR_INSTITUCIONAL','DIRECTOR_PRACTICAS','ADMIN')")
    public ResponseEntity<byte[]> content(@PathVariable Long id,Authentication a){PracticePhotoFileResponse f=service.content(id,a.getName());return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF).contentLength(f.getFileSize()).header(HttpHeaders.CONTENT_DISPOSITION,ContentDisposition.attachment().filename(f.getOriginalFilename()).build().toString()).body(f.getData());}
}
