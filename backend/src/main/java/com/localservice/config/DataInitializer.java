package com.localservice.config;

import com.localservice.user.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final AddressRepository addressRepository;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties appProperties;

    @Override
    @Transactional
    public void run(String... args) {
        Role customerRole = ensureRole(RoleName.CUSTOMER);
        Role adminRole = ensureRole(RoleName.ADMIN);
        Role providerRole = ensureRole(RoleName.PROVIDER);

        bootstrapProductionAdmin(adminRole);

        if (!appProperties.getSeed().isDemoData()) {
            log.info("Demo account seeding disabled (SEED_DEMO_DATA=false).");
            return;
        }

        log.warn("SEED_DEMO_DATA=true — creating demo accounts with public passwords. Never enable this in production.");

        if (!userRepository.existsByEmailIgnoreCase("admin@localservice.com")) {
            userRepository.save(User.builder()
                    .fullName("Platform Admin")
                    .email("admin@localservice.com")
                    .phone("+91 98000 00001")
                    .passwordHash(passwordEncoder.encode("Admin@123"))
                    .active(true)
                    .emailVerified(true)
                    .roles(Set.of(adminRole))
                    .build());
            log.info("Seeded demo admin account: admin@localservice.com");
        }

        if (!userRepository.existsByEmailIgnoreCase("customer@localservice.com")) {
            User cust = userRepository.save(User.builder()
                    .fullName("Manish Khatiya")
                    .email("customer@localservice.com")
                    .phone("+91 98765 43210")
                    .passwordHash(passwordEncoder.encode("Customer@123"))
                    .active(true)
                    .emailVerified(true)
                    .roles(Set.of(customerRole))
                    .build());
            addressRepository.save(Address.builder()
                    .user(cust)
                    .label("Home")
                    .line1("402, Sapphire Heights, Link Road")
                    .line2("Andheri West")
                    .city("Mumbai")
                    .state("Maharashtra")
                    .postalCode("400053")
                    .landmark("Near Infiniti Mall")
                    .isDefault(true)
                    .build());
            log.info("Seeded demo customer account: customer@localservice.com");
        }

        if (!userRepository.existsByEmailIgnoreCase("rohit.provider@localservice.com")) {
            userRepository.save(User.builder()
                    .fullName("Rohit Sharma")
                    .email("rohit.provider@localservice.com")
                    .phone("+91 98111 22334")
                    .passwordHash(passwordEncoder.encode("Provider@123"))
                    .active(true)
                    .emailVerified(true)
                    .roles(Set.of(providerRole))
                    .build());
        }
    }

    /** Creates the first real admin from ADMIN_EMAIL / ADMIN_PASSWORD env vars (production-safe). */
    private void bootstrapProductionAdmin(Role adminRole) {
        String email = appProperties.getSeed().getAdminEmail();
        String password = appProperties.getSeed().getAdminPassword();
        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            return;
        }
        if (password.trim().length() < 8) {
            log.error("ADMIN_PASSWORD must be at least 8 characters. Admin bootstrap skipped.");
            return;
        }
        if (userRepository.existsByEmailIgnoreCase(email.trim())) {
            return;
        }
        userRepository.save(User.builder()
                .fullName("Platform Admin")
                .email(email.trim().toLowerCase())
                .passwordHash(passwordEncoder.encode(password.trim()))
                .active(true)
                .emailVerified(true)
                .roles(Set.of(adminRole))
                .build());
        log.info("Bootstrapped production admin account: {}", email.trim().toLowerCase());
    }

    private Role ensureRole(RoleName name) {
        return roleRepository.findByName(name)
                .orElseGet(() -> roleRepository.save(Role.builder().name(name).build()));
    }
}
