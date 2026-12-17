package com.sgp.systemsgp.dto.institution;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class InstitutionProfileUpdateRequest {
    @Size(max = 255, message = "La dirección no puede superar 255 caracteres")
    private String address;

    @Pattern(regexp = "^$|^[0-9+()\\s-]{7,20}$", message = "El teléfono institucional no tiene un formato válido")
    private String phone;

    @Email(message = "El correo institucional no tiene un formato válido")
    @Size(max = 120, message = "El correo institucional no puede superar 120 caracteres")
    private String email;

    @Pattern(regexp = "^$|^https?://.+", message = "El sitio web debe iniciar con http:// o https://")
    @Size(max = 180, message = "El sitio web no puede superar 180 caracteres")
    private String website;
}
