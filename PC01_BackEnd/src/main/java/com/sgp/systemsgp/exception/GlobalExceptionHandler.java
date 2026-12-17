/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          GlobalExceptionHandler.java
 * @fecha         2026-11-09 11:08:16
 * @nota          Define el tratamiento de errores de el módulo Global Exception Handler.
 */

package com.sgp.systemsgp.exception;

import com.sgp.systemsgp.dto.error.ErrorResponse;

import org.springframework.http.HttpStatus;

import org.springframework.security.access.AccessDeniedException;

import org.springframework.security.core.AuthenticationException;

import org.springframework.security.authentication.BadCredentialsException;

import org.springframework.security.authentication.DisabledException;

import org.springframework.security.authentication.LockedException;

import org.springframework.security.core.userdetails.UsernameNotFoundException;

import org.springframework.web.bind.MethodArgumentNotValidException;

import org.springframework.web.HttpRequestMethodNotSupportedException;

import org.springframework.web.bind.annotation.*;
import jakarta.servlet.http.HttpServletRequest;

import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.time.LocalDateTime;
import java.util.stream.Collectors;

@RestControllerAdvice
public class GlobalExceptionHandler {

        private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(GlobalExceptionHandler.class);

        @ExceptionHandler(org.springframework.web.server.ResponseStatusException.class)
        public org.springframework.http.ResponseEntity<ErrorResponse> handleStatus(org.springframework.web.server.ResponseStatusException ex) {
                return org.springframework.http.ResponseEntity.status(ex.getStatusCode())
                        .body(build(ex.getStatusCode().value(), "Solicitud no completada", ex.getReason()));
        }

        /*
         * VALIDACIONES DTO
         */
        @ExceptionHandler(MethodArgumentNotValidException.class)

        @ResponseStatus(HttpStatus.BAD_REQUEST)

        public ErrorResponse handleValidation(
                        MethodArgumentNotValidException ex) {

                return ErrorResponse.builder()

                                .status(400)

                                .error("Error de validación")

                                .fieldErrors(ex.getBindingResult().getFieldErrors().stream().collect(Collectors.toMap(
                                                org.springframework.validation.FieldError::getField,
                                                error -> error.getDefaultMessage() == null ? "Revisa este dato" : error.getDefaultMessage(),
                                                (first, duplicate) -> first, java.util.LinkedHashMap::new)))

                                .message(ex.getBindingResult()
                                                .getAllErrors()
                                                .stream()
                                                .map(error -> error.getDefaultMessage())
                                                .filter(message -> message != null && !message.isBlank())
                                                .distinct()
                                                .collect(Collectors.joining("; ")))

                                .timestamp(LocalDateTime.now())

                                .build();
        }

        /*
         * BAD REQUEST PERSONALIZADO
         */
        @ExceptionHandler(BadRequestException.class)

        @ResponseStatus(HttpStatus.BAD_REQUEST)

        public ErrorResponse handleBadRequest(
                        BadRequestException ex) {

                return build(
                                400,
                                "Solicitud inválida",
                                ex.getMessage());
        }

        /*
         * RECURSO NO ENCONTRADO
         */
        @ExceptionHandler(NotFoundException.class)

        @ResponseStatus(HttpStatus.NOT_FOUND)

        public ErrorResponse handleNotFound(
                        NotFoundException ex) {

                return build(
                                404,
                                "No encontrado",
                                ex.getMessage());
        }

        /*
         * LOGIN INCORRECTO
         */
        @ExceptionHandler(BadCredentialsException.class)

        @ResponseStatus(HttpStatus.UNAUTHORIZED)

        public ErrorResponse handleBadCredentials(
                        BadCredentialsException ex) {

                return build(
                                401,
                                "No autorizado",
                                "Credenciales incorrectas");
        }

        /*
         * CUENTA DESACTIVADA
         */
        @ExceptionHandler(DisabledException.class)

        @ResponseStatus(HttpStatus.FORBIDDEN)

        public ErrorResponse handleDisabled(
                        DisabledException ex) {

                return build(
                                403,
                                "Prohibido",
                                "Cuenta desactivada");
        }

        /*
         * CUENTA BLOQUEADA
         */
        @ExceptionHandler(LockedException.class)

        @ResponseStatus(HttpStatus.FORBIDDEN)

        public ErrorResponse handleLocked(
                        LockedException ex) {

                return build(
                                403,
                                "Prohibido",
                                "Cuenta bloqueada");
        }

        /*
         * USUARIO NO ENCONTRADO
         */
        @ExceptionHandler(UsernameNotFoundException.class)

        @ResponseStatus(HttpStatus.NOT_FOUND)

        public ErrorResponse handleUserNotFound(
                        UsernameNotFoundException ex) {

                return build(
                                404,
                                "No encontrado",
                                ex.getMessage());
        }

        /*
         * SIN AUTENTICACIÓN
         */
        @ExceptionHandler(AuthenticationException.class)

        @ResponseStatus(HttpStatus.UNAUTHORIZED)

        public ErrorResponse handleAuthentication(
                        AuthenticationException ex) {

                return build(
                                401,
                                "No autorizado",
                                "No autenticado");
        }

        /*
         * SIN PERMISOS
         */
        @ExceptionHandler(AccessDeniedException.class)

        @ResponseStatus(HttpStatus.FORBIDDEN)

        public ErrorResponse handleAccessDenied(
                        AccessDeniedException ex) {

                return build(
                                403,
                                "Prohibido",
                                "Acceso denegado");
        }

        /*
         * METODO HTTP NO SOPORTADO
         */
        @ExceptionHandler(HttpRequestMethodNotSupportedException.class)

        @ResponseStatus(HttpStatus.METHOD_NOT_ALLOWED)

        public ErrorResponse handleMethodNotSupported(
                        HttpRequestMethodNotSupportedException ex) {

                return build(
                                405,
                                "Método no permitido",
                                "Método HTTP no soportado para esta ruta");
        }

        /*
         * RUTA NO ENCONTRADA
         */
        @ExceptionHandler(NoResourceFoundException.class)

        @ResponseStatus(HttpStatus.NOT_FOUND)

        public ErrorResponse handleNoResourceFound(
                        NoResourceFoundException ex) {

                return build(
                                404,
                                "No encontrado",
                                "Ruta no encontrada");
        }

        /*
         * EXCEPCIÓN GENERAL
         */
        @ExceptionHandler(Exception.class)

        @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)

        public ErrorResponse handleException(
                        Exception ex,
                        HttpServletRequest request) {

                String referenceId = java.util.UUID.randomUUID().toString().substring(0, 8).toUpperCase(java.util.Locale.ROOT);
                log.error("No se pudo completar {} {}. Código de referencia: {}",
                                request.getMethod(), request.getRequestURI(), referenceId, ex);
                return ErrorResponse.builder()
                                .status(500)
                                .error("Error interno del servidor")
                                .message("No pudimos completar la solicitud. No se guardaron los cambios. Código de referencia: "
                                                + referenceId
                                                + ". Si los datos son correctos, comparte este código con administración para revisar la causa.")
                                .referenceId(referenceId)
                                .timestamp(LocalDateTime.now())
                                .build();
        }

        /*
         * HELPER
         */
        private ErrorResponse build(

                        int status,

                        String error,

                        String message) {

                return ErrorResponse.builder()

                                .status(status)

                                .error(error)

                                .message(message)

                                .timestamp(LocalDateTime.now())

                                .build();
        }

    @ExceptionHandler(org.springframework.dao.DataIntegrityViolationException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public ErrorResponse integrityConflict(org.springframework.dao.DataIntegrityViolationException ex) {
        String detail = ex.getMostSpecificCause().getMessage();
        String message = "Los datos entran en conflicto con otro registro o con sus relaciones. Actualiza la vista y revisa los datos seleccionados.";
        if (detail != null && detail.contains("uk_cycle_career_name")) {
            message = "Ya existe un ciclo con ese nombre en la carrera. Usa otro nombre.";
        } else if (detail != null && detail.contains("uk_grade_code")) {
            message = "El código del grado ya existe. Usa otro código.";
        }
        return build(409, "Conflicto de datos", message);
    }

    @ExceptionHandler(org.springframework.orm.ObjectOptimisticLockingFailureException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public ErrorResponse concurrentUpdate(org.springframework.orm.ObjectOptimisticLockingFailureException ex) {
        return build(409,"Conflicto de actualización","El registro cambió mientras lo editabas. Actualiza la vista antes de volver a intentar.");
    }

}
