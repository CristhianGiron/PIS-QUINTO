/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          Canton.java
 * @fecha         2026-11-09 11:08:16
 * @nota          Representa los datos persistentes de el módulo Canton.
 */

package com.sgp.systemsgp.model;

import jakarta.persistence.*;

import lombok.*;

@Entity
@Table(name = "cantons", uniqueConstraints = @UniqueConstraint(name = "uk_canton_id_province", columnNames = {"id", "province_id"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Canton {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /*
     * Código INEC
     */
    @Column(nullable = false, unique = true)
    private String code;

    /*
     * Nombre
     */
    @Column(nullable = false)
    private String name;

    /*
     * Provincia
     */
    @ManyToOne(fetch = FetchType.LAZY)

    @JoinColumn(name = "province_id")

    private Province province;
}