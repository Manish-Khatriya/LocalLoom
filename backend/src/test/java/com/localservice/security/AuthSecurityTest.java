package com.localservice.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthSecurityTest {

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;

    @Test
    void customerRegistrationSetsHttpOnlyCookiesAndBlocksAdminEndpoints() throws Exception {
        Map<String, String> reg = Map.of(
                "fullName", "Test User",
                "email", "test.security@example.com",
                "phone", "+91 90000 11111",
                "password", "Secure@123"
        );

        MvcResult result = mockMvc.perform(post("/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(reg)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.email").value("test.security@example.com"))
                .andReturn();

        Cookie accessCookie = result.getResponse().getCookie(CookieUtil.ACCESS_COOKIE);
        Cookie refreshCookie = result.getResponse().getCookie(CookieUtil.REFRESH_COOKIE);
        assertThat(accessCookie).isNotNull();
        assertThat(accessCookie.isHttpOnly()).isTrue();
        assertThat(refreshCookie).isNotNull();
        assertThat(refreshCookie.isHttpOnly()).isTrue();

        // Customer must NOT access /admin/dashboard
        mockMvc.perform(get("/admin/dashboard").cookie(accessCookie))
                .andExpect(status().isForbidden());

        // Refresh rotation must issue new cookies
        MvcResult refreshRes = mockMvc.perform(post("/auth/refresh").cookie(refreshCookie))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(refreshRes.getResponse().getCookie(CookieUtil.ACCESS_COOKIE)).isNotNull();

        // Reusing old revoked refresh token must fail
        mockMvc.perform(post("/auth/refresh").cookie(refreshCookie))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void adminLoginSucceedsForAdminAndFailsForCustomer() throws Exception {
        mockMvc.perform(post("/auth/admin/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "customer@localservice.com",
                                "password", "Customer@123"))))
                .andExpect(status().isForbidden());

        MvcResult adminRes = mockMvc.perform(post("/auth/admin/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "admin@localservice.com",
                                "password", "Admin@123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value("admin@localservice.com"))
                .andReturn();

        Cookie adminCookie = adminRes.getResponse().getCookie(CookieUtil.ADMIN_ACCESS_COOKIE);
        mockMvc.perform(get("/admin/dashboard").cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }
}
