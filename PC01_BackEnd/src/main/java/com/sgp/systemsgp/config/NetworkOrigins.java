/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          NetworkOrigins.java
 * @fecha         2026-12-06 23:01:23
 * @nota          Configura los componentes de el módulo Network Origins en el backend.
 */

package com.sgp.systemsgp.config;

import java.net.Inet4Address;
import java.net.NetworkInterface;
import java.net.SocketException;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;

/** Exact frontend origins, shared by HTTP and WebSocket security. */
public final class NetworkOrigins {
    private NetworkOrigins() {}

    public static List<String> allowed(String host, String port, boolean development) {
        var origins = new LinkedHashSet<String>();
        origins.add("http://localhost:" + port);
        origins.add("http://127.0.0.1:" + port);
        origins.add("http://" + host + ":" + port);
        origins.add("https://sgpv1.netlify.app");
        // An explicit non-loopback host remains authoritative. Production never discovers hosts.
        if (development && ("localhost".equals(host) || "127.0.0.1".equals(host))) {
            try {
                var interfaces = NetworkInterface.getNetworkInterfaces();
                if (interfaces != null) {
                    for (var network : Collections.list(interfaces)) {
                        if (!network.isUp() || network.isLoopback()) continue;
                        for (var address : Collections.list(network.getInetAddresses())) {
                            if (address instanceof Inet4Address && !address.isLoopbackAddress()) {
                                origins.add("http://" + address.getHostAddress() + ":" + port);
                            }
                        }
                    }
                }
            } catch (SocketException ignored) {
                // Retain the configured origins if interface discovery is unavailable.
            }
        }
        return List.copyOf(origins);
    }
}
