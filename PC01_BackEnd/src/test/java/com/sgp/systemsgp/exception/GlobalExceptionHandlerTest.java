/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          GlobalExceptionHandlerTest.java
 * @fecha         2026-11-11 11:23:42
 * @nota          Comprueba el comportamiento de el módulo Global Exception Handler Test mediante pruebas de regresión.
 */

package com.sgp.systemsgp.exception;

import org.junit.jupiter.api.Test;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.hamcrest.Matchers.*;

class GlobalExceptionHandlerTest {
    @RestController
    static class FailureController {
        @GetMapping("/unexpected")
        public String unexpected() {
            throw new IllegalStateException("JDBC exception executing SQL [select password from accounts for update of a1_0]");
        }
        @GetMapping("/duplicate-cycle")
        public String duplicateCycle() {
            throw new org.springframework.dao.DataIntegrityViolationException("database conflict",
                    new java.sql.SQLIntegrityConstraintViolationException("Duplicate entry private-value for key uk_cycle_career_name"));
        }
        @GetMapping("/invalid")
        public String invalid() {
            throw new BadRequestException("La contraseña actual es incorrecta");
        }
    }

    @Test
    void unexpectedFailureDoesNotExposeSqlOrExceptionDetails() throws Exception {
        MockMvcBuilders.standaloneSetup(new FailureController())
                .setControllerAdvice(new GlobalExceptionHandler()).build()
                .perform(get("/unexpected"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.message", containsString("No pudimos completar la solicitud")))
                .andExpect(content().string(not(containsString("select password"))))
                .andExpect(content().string(not(containsString("a1_0"))))
                .andExpect(content().string(not(containsString("IllegalStateException"))));
    }

    @Test
    void expectedValidationKeepsItsActionableExplanation() throws Exception {
        MockMvcBuilders.standaloneSetup(new FailureController())
                .setControllerAdvice(new GlobalExceptionHandler()).build()
                .perform(get("/invalid"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("La contraseña actual es incorrecta"));
    }

    @Test void concurrentBusinessKeyConflictHasSafeActionableResponse() throws Exception {
        MockMvcBuilders.standaloneSetup(new FailureController())
                .setControllerAdvice(new GlobalExceptionHandler()).build()
                .perform(get("/duplicate-cycle"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message", containsString("Ya existe un ciclo")))
                .andExpect(content().string(not(containsString("private-value"))))
                .andExpect(content().string(not(containsString("uk_cycle_career_name"))));
    }
}
