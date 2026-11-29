package com.localservice.notification;

import com.localservice.config.AppProperties;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

import java.nio.charset.StandardCharsets;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailService {

    private final AppProperties appProperties;
    private final TemplateEngine templateEngine;

    @Autowired(required = false)
    private JavaMailSender mailSender;

    @Async
    public void sendTemplateEmail(String to, String subject, String heading, String bodyText,
                                  Map<String, String> details, String ctaText, String ctaUrl) {
        if (!appProperties.getMail().isEnabled() || mailSender == null) {
            log.info("[MAIL-LOG-ONLY] To={} | Subject={} | Heading={} | Details={}", to, subject, heading, details);
            return;
        }
        int maxAttempts = 3;
        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                Context ctx = new Context();
                ctx.setVariable("heading", heading);
                ctx.setVariable("bodyText", bodyText);
                ctx.setVariable("details", details);
                ctx.setVariable("ctaText", ctaText);
                ctx.setVariable("ctaUrl", ctaUrl);
                String html = templateEngine.process("email/notification", ctx);

                MimeMessage mime = mailSender.createMimeMessage();
                MimeMessageHelper helper = new MimeMessageHelper(mime, true, StandardCharsets.UTF_8.name());
                helper.setFrom(appProperties.getMail().getFrom());
                helper.setTo(to);
                helper.setSubject(subject);
                helper.setText(html, true);
                mailSender.send(mime);
                log.info("Email sent successfully to {} [{}]", to, subject);
                return;
            } catch (Exception ex) {
                log.warn("Email attempt {}/{} failed for {}: {}", attempt, maxAttempts, to, ex.getMessage());
                if (attempt == maxAttempts) {
                    log.error("Giving up sending email to {} after {} attempts. Booking/payment state remains unaffected.", to, maxAttempts);
                }
            }
        }
    }
}
