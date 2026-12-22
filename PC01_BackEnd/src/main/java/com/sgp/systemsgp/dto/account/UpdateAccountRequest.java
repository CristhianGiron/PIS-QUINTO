/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          UpdateAccountRequest.java
 * @fecha         2026-11-09 11:08:16
 * @nota          Define los datos de entrada para las cuentas de usuario.
 */

package com.sgp.systemsgp.dto.account;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

import lombok.Data;

@Data
public class UpdateAccountRequest {

    @Size(max = 80, message = "Los nombres no pueden superar 80 caracteres")
    private String names;

    @Size(max = 80, message = "Los apellidos no pueden superar 80 caracteres")
    private String lastNames;

    @Pattern(regexp = "^$|^[0-9]{10}$", message = "El teléfono debe tener 10 dígitos")
    private String phone;

    @Size(max = 255, message = "La dirección no puede superar 255 caracteres")
    private String address;

    @Size(max = 10, message = "Puedes registrar hasta 10 títulos académicos")
    private List<@Pattern(regexp = "^.{1,160}$", message = "Cada título puede tener hasta 160 caracteres") String> academicTitles;

    private Boolean academicTitlesVerified;
}
