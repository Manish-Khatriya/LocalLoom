package com.localservice.notification;

import com.localservice.exception.ApiException;
import com.localservice.user.User;
import com.localservice.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;

    @Transactional
    public Notification create(User user, String title, String message, String type, String referenceId) {
        return notificationRepository.save(Notification.builder()
                .user(user)
                .title(title)
                .message(message)
                .type(type)
                .referenceId(referenceId)
                .isRead(false)
                .build());
    }

    public List<Map<String, Object>> getUserNotifications(Long userId) {
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toDto)
                .toList();
    }

    public long getUnreadCount(Long userId) {
        return notificationRepository.countByUserIdAndIsReadFalse(userId);
    }

    @Transactional
    public void markRead(Long notificationId, Long userId) {
        Notification n = notificationRepository.findByIdAndUserId(notificationId, userId)
                .orElseThrow(() -> ApiException.notFound("Notification not found"));
        n.setRead(true);
        notificationRepository.save(n);
    }

    @Transactional
    public void markAllRead(Long userId) {
        List<Notification> list = notificationRepository.findByUserIdOrderByCreatedAtDesc(userId);
        list.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(list);
    }

    public Page<Map<String, Object>> getAllForAdmin(Pageable pageable) {
        return notificationRepository.findAll(pageable).map(this::toDto);
    }

    @Transactional
    public int broadcastToAllCustomers(String title, String message, String type) {
        List<User> users = userRepository.findAll();
        for (User u : users) {
            create(u, title, message, type != null ? type : "ANNOUNCEMENT", null);
        }
        return users.size();
    }

    public void sendEmailSafe(String to, String subject, String heading, String bodyText,
                              Map<String, String> details, String ctaText, String ctaUrl) {
        emailService.sendTemplateEmail(to, subject, heading, bodyText, details, ctaText, ctaUrl);
    }

    private Map<String, Object> toDto(Notification n) {
        return Map.of(
                "id", n.getId(),
                "title", n.getTitle(),
                "message", n.getMessage(),
                "type", n.getType(),
                "referenceId", n.getReferenceId() != null ? n.getReferenceId() : "",
                "read", n.isRead(),
                "createdAt", n.getCreatedAt() != null ? n.getCreatedAt().toString() : ""
        );
    }
}
