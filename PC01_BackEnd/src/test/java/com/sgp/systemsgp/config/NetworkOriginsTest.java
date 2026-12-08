/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          NetworkOriginsTest.java
 * @fecha         2026-12-06 23:01:23
 * @nota          Comprueba el comportamiento de el módulo Network Origins Test mediante pruebas de regresión.
 */

package com.sgp.systemsgp.config;

import java.net.Inet4Address;
import java.net.NetworkInterface;
import java.util.Collections;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class NetworkOriginsTest {
    @Test void developmentAcceptsTheServersOwnAddressesAtTheFrontendPortOnly() throws Exception {
        var origins = NetworkOrigins.allowed("localhost", "3000", true);
        for (var network : Collections.list(NetworkInterface.getNetworkInterfaces())) {
            if (!network.isUp() || network.isLoopback()) continue;
            for (var address : Collections.list(network.getInetAddresses())) {
                if (address instanceof Inet4Address && !address.isLoopbackAddress()) {
                    var host = "http://" + address.getHostAddress();
                    assertTrue(origins.contains(host + ":3000"));
                    assertFalse(origins.contains(host + ":4000"));
                }
            }
        }
        assertFalse(origins.contains("http://192.0.2.123:3000"));
        assertFalse(origins.contains("*"));
    }

    @Test void productionKeepsOnlyConfiguredOrigins() {
        assertEquals(List.of("http://localhost:3000", "http://127.0.0.1:3000",
                "https://sgpv1.netlify.app"), NetworkOrigins.allowed("localhost", "3000", false));
    }

    @Test void anExplicitHostIsAuthoritativeAndSupportsCustomPorts() {
        assertEquals(List.of("http://localhost:4100", "http://127.0.0.1:4100",
                "http://192.0.2.50:4100", "https://sgpv1.netlify.app"),
                NetworkOrigins.allowed("192.0.2.50", "4100", true));
    }
}
