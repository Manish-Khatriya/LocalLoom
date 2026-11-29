package com.localservice.security;

import com.localservice.common.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @GetMapping("/csrf")
    public ApiResponse<Map<String, String>> csrf(CsrfToken token) {
        return ApiResponse.ok(Map.of(
                "headerName", token.getHeaderName(),
                "token", token.getToken()
        ));
    }

    @PostMapping("/register")
    public ApiResponse<AuthDtos.UserSummary> register(@Valid @RequestBody AuthDtos.RegisterRequest req,
                                                      HttpServletResponse response) {
        return ApiResponse.ok("Registration successful", authService.register(req, response));
    }

    @PostMapping("/login")
    public ApiResponse<AuthDtos.UserSummary> login(@Valid @RequestBody AuthDtos.LoginRequest req,
                                                   HttpServletResponse response) {
        return ApiResponse.ok("Login successful", authService.login(req, false, response));
    }

    @PostMapping("/admin/login")
    public ApiResponse<AuthDtos.UserSummary> adminLogin(@Valid @RequestBody AuthDtos.LoginRequest req,
                                                        HttpServletResponse response) {
        return ApiResponse.ok("Admin login successful", authService.login(req, true, response));
    }

    @PostMapping("/refresh")
    public ApiResponse<AuthDtos.UserSummary> refresh(HttpServletRequest request, HttpServletResponse response) {
        return ApiResponse.ok("Session refreshed", authService.refresh(request, response));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(HttpServletRequest request, HttpServletResponse response) {
        authService.logout(request, response);
        return ApiResponse.ok("Logged out successfully", null);
    }

    @PostMapping("/forgot-password")
    public ApiResponse<Void> forgotPassword(@Valid @RequestBody AuthDtos.ForgotPasswordRequest req) {
        authService.forgotPassword(req);
        return ApiResponse.ok("If an account exists for that email, a password reset link has been sent.", null);
    }

    @PostMapping("/reset-password")
    public ApiResponse<Void> resetPassword(@Valid @RequestBody AuthDtos.ResetPasswordRequest req) {
        authService.resetPassword(req);
        return ApiResponse.ok("Password has been reset successfully. Please sign in.", null);
    }

    @GetMapping("/me")
    public ApiResponse<AuthDtos.UserSummary> me(@AuthenticationPrincipal CustomUserDetails principal) {
        if (principal == null) {
            return ApiResponse.ok(null);
        }
        return ApiResponse.ok(authService.getCurrentUser(principal));
    }
}
