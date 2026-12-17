package com.sgp.systemsgp.service;

import com.sgp.systemsgp.dto.institution.InstitutionProfileResponse;
import com.sgp.systemsgp.dto.institution.InstitutionProfileUpdateRequest;
import com.sgp.systemsgp.enums.RoleName;
import com.sgp.systemsgp.exception.BadRequestException;
import com.sgp.systemsgp.exception.NotFoundException;
import com.sgp.systemsgp.model.Account;
import com.sgp.systemsgp.model.EntityImage;
import com.sgp.systemsgp.model.Institution;
import com.sgp.systemsgp.repository.AccountRepository;
import com.sgp.systemsgp.repository.EntityImageRepository;
import com.sgp.systemsgp.repository.InstitutionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
@Transactional
public class InstitutionProfileService {
    private final AccountRepository accounts;
    private final InstitutionRepository institutions;
    private final EntityImageRepository images;

    @Transactional(readOnly = true)
    public InstitutionProfileResponse get(String username) {
        return response(ownInstitution(username));
    }

    public InstitutionProfileResponse update(String username, InstitutionProfileUpdateRequest request) {
        Institution institution = ownInstitution(username);
        if (request.getAddress() != null) institution.setAddress(request.getAddress());
        if (request.getPhone() != null) institution.setPhone(request.getPhone());
        if (request.getEmail() != null) institution.setEmail(request.getEmail());
        if (request.getWebsite() != null) institution.setWebsite(request.getWebsite());
        institutions.save(institution);
        return response(institution);
    }

    public InstitutionProfileResponse updateLogo(String username, MultipartFile file) {
        Institution institution = ownInstitution(username);
        EntityImage replacement = EntityImageService.decode(file);
        EntityImage previous = institution.getLogoImage();
        institution.setLogoImage(images.save(replacement));
        institutions.flush();
        if (previous != null) images.delete(previous);
        return response(institution);
    }

    public void removeLogo(String username) {
        Institution institution = ownInstitution(username);
        EntityImage previous = institution.getLogoImage();
        institution.setLogoImage(null);
        institutions.flush();
        if (previous != null) images.delete(previous);
    }

    @Transactional(readOnly = true)
    public EntityImageService.ImageFile logo(String username) {
        EntityImage image = ownInstitution(username).getLogoImage();
        if (image == null) throw new NotFoundException("La institución no tiene logotipo");
        return new EntityImageService.ImageFile(image.getContentType(), image.getData());
    }

    private Institution ownInstitution(String username) {
        Account account = accounts.findByUsernameAndDeletedFalse(username)
                .orElseThrow(() -> new NotFoundException("Cuenta no encontrada"));
        boolean institutionalTutor = account.getRoles().stream()
                .anyMatch(role -> RoleName.ROLE_TUTOR_INSTITUCIONAL.name().equals(role.getName()));
        if (!institutionalTutor) throw new AccessDeniedException("Esta opción es solo para tutores institucionales");
        if (account.getInstitution() == null) {
            throw new BadRequestException("Tu cuenta no está vinculada a una institución; solicita que administración la asigne.");
        }
        return institutions.findByIdAndDeletedFalse(account.getInstitution().getId())
                .filter(Institution::isActive)
                .orElseThrow(() -> new NotFoundException("La institución asignada no está disponible"));
    }

    private InstitutionProfileResponse response(Institution institution) {
        return InstitutionProfileResponse.builder()
                .id(institution.getId())
                .code(institution.getCode())
                .name(institution.getName())
                .type(institution.getType() == null ? null : institution.getType().name())
                .support(institution.getSupport() == null ? null : institution.getSupport().name())
                .address(institution.getAddress())
                .phone(institution.getPhone())
                .email(institution.getEmail())
                .website(institution.getWebsite())
                .province(institution.getProvince() == null ? null : institution.getProvince().getName())
                .canton(institution.getCanton() == null ? null : institution.getCanton().getName())
                .parish(institution.getParish() == null ? null : institution.getParish().getName())
                .logoImageUrl(institution.getLogoImage() == null ? null : "/api/institutions/me/logo?v=" + institution.getLogoImage().getId())
                .build();
    }
}
