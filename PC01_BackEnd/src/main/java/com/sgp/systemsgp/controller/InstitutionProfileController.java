package com.sgp.systemsgp.controller;

import com.sgp.systemsgp.dto.institution.InstitutionProfileResponse;
import com.sgp.systemsgp.dto.institution.InstitutionProfileUpdateRequest;
import com.sgp.systemsgp.service.EntityImageService;
import com.sgp.systemsgp.service.InstitutionProfileService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/institutions/me")
@RequiredArgsConstructor
@PreAuthorize("hasRole('TUTOR_INSTITUCIONAL')")
public class InstitutionProfileController {
    private final InstitutionProfileService service;

    @GetMapping
    public InstitutionProfileResponse get(Authentication authentication) {
        return service.get(authentication.getName());
    }

    @PatchMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public InstitutionProfileResponse update(Authentication authentication,
            @Valid @org.springframework.web.bind.annotation.RequestBody InstitutionProfileUpdateRequest request) {
        return service.update(authentication.getName(), request);
    }

    @PutMapping(value = "/logo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public InstitutionProfileResponse updateLogo(Authentication authentication,
            @RequestPart("image") MultipartFile image) {
        return service.updateLogo(authentication.getName(), image);
    }

    @DeleteMapping("/logo")
    public void removeLogo(Authentication authentication) {
        service.removeLogo(authentication.getName());
    }

    @GetMapping("/logo")
    public ResponseEntity<byte[]> logo(Authentication authentication) {
        EntityImageService.ImageFile file = service.logo(authentication.getName());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .header("X-Content-Type-Options", "nosniff")
                .contentType(MediaType.parseMediaType(file.contentType()))
                .body(file.data());
    }
}
