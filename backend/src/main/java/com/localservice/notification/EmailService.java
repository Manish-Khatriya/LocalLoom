
package com.localservice.notification;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.localservice.config.AppProperties;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
public class EmailService {

    private static final String BREVO_API_URL = "https://api.brevo.com/v3/smtp/email";

    private final AppProperties appProperties;
    private final TemplateEngine templateEngine;
    private final ObjectMapper objectMapper;

    @Value("${brevo.api-key:}")
    private String brevoApiKey;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(15))
            .build();

    public EmailService(
            AppProperties appProperties,
            TemplateEngine templateEngine,
            ObjectMapper objectMapper) {
        this.appProperties = appProperties;
        this.templateEngine = templateEngine;
        this.objectMapper = objectMapper;
    }

    @Async
    public void sendTemplateEmail(
            String to,
            String subject,
            String heading,
            String bodyText,
            Map<String, String> details,
            String ctaText,
            String ctaUrl) {

        if (!appProperties.getMail().isEnabled()
                || brevoApiKey == null
                || brevoApiKey.isBlank()) {

            log.info(
                    "[MAIL-LOG-ONLY] To={} | Subject={} | Heading={}",
                    to, subject, heading);
            return;
        }

        try {
            Context ctx = new Context();
            ctx.setVariable("heading", heading);
            ctx.setVariable("bodyText", bodyText);
            ctx.setVariable("details", details);
            ctx.setVariable("ctaText", ctaText);
            ctx.setVariable("ctaUrl", ctaUrl);

            String html = templateEngine.process(
                    "email/notification", ctx);

            Map<String, Object> sender = new LinkedHashMap<>();
            sender.put("name", "LocalLoom");
            sender.put("email", appProperties.getMail().getFrom());

            Map<String, Object> recipient = new LinkedHashMap<>();
            recipient.put("email", to);

            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("sender", sender);
            payload.put("to", List.of(recipient));
            payload.put("subject", subject);
            payload.put("htmlContent", html);

            String requestBody = objectMapper.writeValueAsString(payload);

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(BREVO_API_URL))
                    .timeout(Duration.ofSeconds(30))
                    .header("accept", "application/json")
                    .header("api-key", brevoApiKey)
                    .header("content-type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(requestBody))
                    .build();

            int maxAttempts = 3;

            for (int attempt = 1; attempt <= maxAttempts; attempt++) {
                try {
                    HttpResponse<String> response = httpClient.send(
                            request,
                            HttpResponse.BodyHandlers.ofString());

                    int status = response.statusCode();

                    if (status >= 200 && status < 300) {
                        log.info(
                                "Brevo email sent successfully to {} [{}]",
                                to, subject);
                        return;
                    }

                    log.error(
                            "Brevo API returned status {} for {}. Response: {}",
                            status, to, response.body());

                    // Client errors such as invalid sender or API key
                    // will not be fixed by retrying.
                    if (status >= 400 && status < 500) {
                        return;
                    }

                } catch (InterruptedException ex) {
                    Thread.currentThread().interrupt();
                    log.error("Email sending interrupted for {}", to);
                    return;

                } catch (IOException ex) {
                    log.warn(
                            "Email attempt {}/{} failed for {}: {}",
                            attempt, maxAttempts, to, ex.getMessage());
                }

                if (attempt < maxAttempts) {
                    try {
                        Thread.sleep(1000L * attempt);
                    } catch (InterruptedException ex) {
                        Thread.currentThread().interrupt();
                        return;
                    }
                }
            }

            log.error(
                    "Giving up sending email to {} after {} attempts. "
                            + "Booking/payment state remains unaffected.",
                    to, maxAttempts);

        } catch (Exception ex) {
            log.error(
                    "Unable to prepare email for {}: {}",
                    to, ex.getMessage(), ex);
        }
    }
}
