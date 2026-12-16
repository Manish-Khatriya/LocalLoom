package com.localservice.security;

import com.localservice.audit.AuditService;
import com.localservice.config.AppProperties;
import com.localservice.exception.ApiException;
import com.localservice.notification.NotificationService;
import com.localservice.user.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CookieUtil cookieUtil;
    private final LoginAttemptService loginAttemptService;
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final AppProperties appProperties;

    @Transactional
    public AuthDtos.UserSummary register(AuthDtos.RegisterRequest req, HttpServletResponse response) {
        String email = req.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("An account with this email already exists");
        }

        Role customerRole = roleRepository.findByName(RoleName.CUSTOMER)
                .orElseGet(() -> roleRepository.save(Role.builder().name(RoleName.CUSTOMER).build()));

        User user = User.builder()
                .fullName(req.getFullName().trim())
                .email(email)
                .phone(req.getPhone().trim())
                .passwordHash(passwordEncoder.encode(req.getPassword()))
                .active(true)
                .roles(Set.of(customerRole))
                .build();
        user = userRepository.save(user);

        String token = issueTokens(user, false, response);

        notificationService.create(user, "Welcome to LocalService!",
                "Your account is ready. Browse trusted professionals and book your first service.",
                "ACCOUNT", String.valueOf(user.getId()));

        Map<String, String> details = new LinkedHashMap<>();
        details.put("Name", user.getFullName());
        details.put("Email", user.getEmail());
        notificationService.sendEmailSafe(
                user.getEmail(),
                "Welcome to LocalService",
                "Welcome aboard, " + user.getFullName() + "!",
                "Thank you for registering with LocalService. You can now book verified local professionals anytime.",
                details,
                "Explore Services",
                appProperties.getCustomerAppUrl() + "/services"
        );

        auditService.log(user.getEmail(), "USER_REGISTERED", "User", String.valueOf(user.getId()), "Customer registered");
        return toSummary(user, token);
    }

    @Transactional
    public AuthDtos.UserSummary login(AuthDtos.LoginRequest req, boolean requireAdmin, HttpServletResponse response) {
        String email = req.getEmail().trim().toLowerCase();
        if (loginAttemptService.isBlocked(email)) {
            throw ApiException.tooManyRequests("Too many failed login attempts. Please try again in 15 minutes.");
        }

        User user = userRepository.findByEmailIgnoreCase(email).orElse(null);
        if (user == null || !passwordEncoder.matches(req.getPassword(), user.getPasswordHash())) {
            loginAttemptService.recordFailure(email);
            throw ApiException.unauthorized("Invalid email or password");
        }

        if (!user.isActive()) {
            throw ApiException.forbidden("Your account has been deactivated. Contact support.");
        }

        if (requireAdmin && !user.hasRole(RoleName.ADMIN)) {
            throw ApiException.forbidden("Administrator privileges are required to sign in here");
        }

        loginAttemptService.recordSuccess(email);
        String token = issueTokens(user, requireAdmin, response);
        auditService.log(user.getEmail(), requireAdmin ? "ADMIN_LOGIN" : "USER_LOGIN", "User", String.valueOf(user.getId()), "Login successful");
        return toSummary(user, token);
    }

    @Transactional
    public AuthDtos.UserSummary refresh(HttpServletRequest request, HttpServletResponse response) {
        boolean isAdmin = cookieUtil.isAdminContext(request);
        String rawToken = cookieUtil.getRefreshToken(request)
                .orElseThrow(() -> ApiException.unauthorized("Refresh token missing"));

        String hash = jwtService.sha256Hex(rawToken);
        RefreshToken stored = refreshTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> ApiException.unauthorized("Invalid refresh token"));

        if (stored.isRevoked() || stored.getExpiresAt().isBefore(Instant.now())) {
            cookieUtil.clearAuthCookies(response, isAdmin);
            throw ApiException.unauthorized("Refresh token expired or revoked");
        }

        // Rotate refresh token
        stored.setRevoked(true);
        refreshTokenRepository.save(stored);

        User user = stored.getUser();
        if (!user.isActive()) {
            cookieUtil.clearAuthCookies(response, isAdmin);
            throw ApiException.forbidden("Account is inactive");
        }

        String token = issueTokens(user, isAdmin, response);
        return toSummary(user, token);
    }

    @Transactional
    public void logout(HttpServletRequest request, HttpServletResponse response) {
        boolean isAdmin = cookieUtil.isAdminContext(request);
        cookieUtil.getRefreshToken(request).ifPresent(raw -> {
            String hash = jwtService.sha256Hex(raw);
            refreshTokenRepository.findByTokenHash(hash).ifPresent(rt -> {
                rt.setRevoked(true);
                refreshTokenRepository.save(rt);
            });
        });
        cookieUtil.clearAuthCookies(response, isAdmin);
    }

    @Transactional
    public void forgotPassword(AuthDtos.ForgotPasswordRequest req) {
        String email = req.getEmail().trim().toLowerCase();
        userRepository.findByEmailIgnoreCase(email).ifPresent(user -> {
            String rawToken = jwtService.generateOpaqueToken();
            PasswordResetToken prt = PasswordResetToken.builder()
                    .user(user)
                    .tokenHash(jwtService.sha256Hex(rawToken))
                    .expiresAt(Instant.now().plusSeconds(1800)) // 30 mins
                    .used(false)
                    .build();
            passwordResetTokenRepository.save(prt);

            String resetUrl = appProperties.getCustomerAppUrl() + "/reset-password?token=" + rawToken;
            notificationService.sendEmailSafe(
                    user.getEmail(),
                    "Reset Your LocalService Password",
                    "Password Reset Request",
                    "We received a request to reset your password. This link expires in 30 minutes.",
                    Map.of("Account", user.getEmail()),
                    "Reset Password",
                    resetUrl
            );
            log.info("Password reset token generated for {} (URL: {})", user.getEmail(), resetUrl);
            auditService.log(user.getEmail(), "PASSWORD_RESET_REQUESTED", "User", String.valueOf(user.getId()), "Reset link sent");
        });
    }

    @Transactional
    public void resetPassword(AuthDtos.ResetPasswordRequest req) {
        String hash = jwtService.sha256Hex(req.getToken().trim());
        PasswordResetToken prt = passwordResetTokenRepository.findByTokenHash(hash)
                .orElseThrow(() -> ApiException.badRequest("Invalid or expired password reset token"));

        if (prt.isUsed() || prt.getExpiresAt().isBefore(Instant.now())) {
            throw ApiException.badRequest("Password reset token has expired or already been used");
        }

        User user = prt.getUser();
        user.setPasswordHash(passwordEncoder.encode(req.getNewPassword()));
        userRepository.save(user);

        prt.setUsed(true);
        passwordResetTokenRepository.save(prt);

        // Revoke all active refresh tokens for safety
        refreshTokenRepository.findByUserIdAndRevokedFalse(user.getId()).forEach(rt -> {
            rt.setRevoked(true);
            refreshTokenRepository.save(rt);
        });

        auditService.log(user.getEmail(), "PASSWORD_RESET_COMPLETED", "User", String.valueOf(user.getId()), "Password updated");
    }

    public AuthDtos.UserSummary getCurrentUser(CustomUserDetails principal) {
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> ApiException.notFound("User not found"));
        return toSummary(user);
    }

    private String issueTokens(User user, boolean isAdmin, HttpServletResponse response) {
        Set<String> roleNames = user.getRoles().stream()
                .map(r -> r.getName().name())
                .collect(Collectors.toSet());
        String accessToken = jwtService.generateAccessToken(user.getId(), user.getEmail(), roleNames);
        String rawRefresh = jwtService.generateOpaqueToken();

        RefreshToken rt = RefreshToken.builder()
                .user(user)
                .tokenHash(jwtService.sha256Hex(rawRefresh))
                .expiresAt(Instant.now().plusMillis(appProperties.getJwt().getRefreshExpirationMs()))
                .revoked(false)
                .build();
        refreshTokenRepository.save(rt);

        cookieUtil.addAccessTokenCookie(response, accessToken, isAdmin);
        cookieUtil.addRefreshTokenCookie(response, rawRefresh, isAdmin);
        return accessToken;
    }

    public static AuthDtos.UserSummary toSummary(User user) {
        return toSummary(user, null);
    }

    public static AuthDtos.UserSummary toSummary(User user, String accessToken) {
        return AuthDtos.UserSummary.builder()
                .id(user.getId())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .avatarUrl(user.getAvatarUrl())
                .roles(user.getRoles().stream().map(r -> r.getName().name()).collect(Collectors.toSet()))
                .active(user.isActive())
                .accessToken(accessToken)
                .build();
    }
}
