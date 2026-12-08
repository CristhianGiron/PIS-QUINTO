package com.sgp.systemsgp.config;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.mock.web.MockHttpServletRequest;
import static org.junit.jupiter.api.Assertions.*;

class ProductionOriginsTest {
    @Test void explicitProductionOriginDoesNotInheritDevelopmentOrigins() {
        var environment = new MockEnvironment();
        environment.setActiveProfiles("loxasmart", "prod");
        var config = new SecurityConfig(null, null).corsConfigurationSource(
                "localhost", "3000", List.of("https://www.loxasmart.com"), environment)
                .getCorsConfiguration(new MockHttpServletRequest("GET", "/api/public/institutional-defaults"));
        assertNotNull(config);
        assertEquals("https://www.loxasmart.com", config.checkOrigin("https://www.loxasmart.com"));
        assertNull(config.checkOrigin("http://localhost:3000"));
        assertNull(config.checkOrigin("https://www.loxasmart.com.attacker.invalid"));
    }
}
