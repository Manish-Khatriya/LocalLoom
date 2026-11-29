package com.localservice.security;

import com.localservice.config.AppProperties;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.Arrays;
import java.util.Optional;

@Component
@RequiredArgsConstructor
public class CookieUtil {

    public static final String ACCESS_COOKIE = "LS_ACCESS_TOKEN";
    public static final String REFRESH_COOKIE = "LS_REFRESH_TOKEN";
    public static final String ADMIN_ACCESS_COOKIE = "LS_ADMIN_ACCESS_TOKEN";
    public static final String ADMIN_REFRESH_COOKIE = "LS_ADMIN_REFRESH_TOKEN";

    private final AppProperties appProperties;

    public boolean isAdminContext(HttpServletRequest request) {
        String client = request.getHeader("X-App-Client");
        if ("ADMIN".equalsIgnoreCase(client)) return true;
        if ("CUSTOMER".equalsIgnoreCase(client)) return false;
        String path = request.getServletPath();
        return path != null && (path.startsWith("/admin") || path.startsWith("/auth/admin"));
    }

    public Optional<String> getAccessToken(HttpServletRequest request) {
        String client = request.getHeader("X-App-Client");
        if ("ADMIN".equalsIgnoreCase(client)) {
            return getCookieValue(request, ADMIN_ACCESS_COOKIE);
        }
        if ("CUSTOMER".equalsIgnoreCase(client)) {
            return getCookieValue(request, ACCESS_COOKIE);
        }
        if (isAdminContext(request)) {
            return getCookieValue(request, ADMIN_ACCESS_COOKIE);
        }
        return getCookieValue(request, ACCESS_COOKIE)
                .or(() -> getCookieValue(request, ADMIN_ACCESS_COOKIE));
    }

    public Optional<String> getRefreshToken(HttpServletRequest request) {
        return getCookieValue(request, isAdminContext(request) ? ADMIN_REFRESH_COOKIE : REFRESH_COOKIE);
    }

    public void addAccessTokenCookie(HttpServletResponse response, String token, boolean isAdmin) {
        addCookie(response, isAdmin ? ADMIN_ACCESS_COOKIE : ACCESS_COOKIE, token,
                Duration.ofMillis(appProperties.getJwt().getAccessExpirationMs()), "/");
    }

    public void addRefreshTokenCookie(HttpServletResponse response, String token, boolean isAdmin) {
        addCookie(response, isAdmin ? ADMIN_REFRESH_COOKIE : REFRESH_COOKIE, token,
                Duration.ofMillis(appProperties.getJwt().getRefreshExpirationMs()), "/");
    }

    public void clearAuthCookies(HttpServletResponse response, boolean isAdmin) {
        addCookie(response, isAdmin ? ADMIN_ACCESS_COOKIE : ACCESS_COOKIE, "", Duration.ZERO, "/");
        addCookie(response, isAdmin ? ADMIN_REFRESH_COOKIE : REFRESH_COOKIE, "", Duration.ZERO, "/");
    }

    public Optional<String> getCookieValue(HttpServletRequest request, String name) {
        if (request.getCookies() == null) return Optional.empty();
        return Arrays.stream(request.getCookies())
                .filter(c -> name.equals(c.getName()))
                .map(Cookie::getValue)
                .filter(v -> v != null && !v.isBlank())
                .findFirst();
    }

    private void addCookie(HttpServletResponse response, String name, String value, Duration maxAge, String path) {
        ResponseCookie cookie = ResponseCookie.from(name, value)
                .httpOnly(true)
                .secure(appProperties.getCookie().isSecure())
                .sameSite(appProperties.getCookie().getSameSite())
                .path(path)
                .maxAge(maxAge)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
