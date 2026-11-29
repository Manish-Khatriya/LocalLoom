package com.localservice.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Data
@ConfigurationProperties(prefix = "app")
public class AppProperties {
    private String baseUrl = "http://localhost:8080/api";
    private String customerAppUrl = "http://localhost:5173";
    private String adminAppUrl = "http://localhost:5174";
    private Jwt jwt = new Jwt();
    private Cookie cookie = new Cookie();
    private Razorpay razorpay = new Razorpay();
    private Mail mail = new Mail();
    private Seed seed = new Seed();

    @Data
    public static class Seed {
        /** Create demo customer/admin/provider accounts. Must be false in production. */
        private boolean demoData = false;
        /** Optional production admin bootstrap (only created if the email does not exist yet). */
        private String adminEmail = "";
        private String adminPassword = "";
    }

    @Data
    public static class Jwt {
        private String secret;
        private long accessExpirationMs = 900_000L;
        private long refreshExpirationMs = 604_800_000L;
    }

    @Data
    public static class Cookie {
        private boolean secure = false;
        private String sameSite = "Lax";
    }

    @Data
    public static class Razorpay {
        private String mode = "TEST";
        private String keyId = "";
        private String keySecret = "";
        private String webhookSecret = "";
    }

    @Data
    public static class Mail {
        private String from = "noreply@localservice.com";
        private boolean enabled = false;
    }
}
