package com.localservice.notification;

import com.localservice.common.ApiResponse;
import com.localservice.common.PageResponse;
import com.localservice.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping("/notifications")
    public ApiResponse<Map<String, Object>> myNotifications(@AuthenticationPrincipal CustomUserDetails user) {
        List<Map<String, Object>> items = notificationService.getUserNotifications(user.getId());
        long unread = notificationService.getUnreadCount(user.getId());
        return ApiResponse.ok(Map.of("items", items, "unreadCount", unread));
    }

    @PatchMapping("/notifications/{id}/read")
    public ApiResponse<Void> markRead(@PathVariable Long id, @AuthenticationPrincipal CustomUserDetails user) {
        notificationService.markRead(id, user.getId());
        return ApiResponse.ok("Marked as read", null);
    }

    @PatchMapping("/notifications/read-all")
    public ApiResponse<Void> markAllRead(@AuthenticationPrincipal CustomUserDetails user) {
        notificationService.markAllRead(user.getId());
        return ApiResponse.ok("All notifications marked as read", null);
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/notifications")
    public ApiResponse<PageResponse<Map<String, Object>>> adminList(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        var result = notificationService.getAllForAdmin(PageRequest.of(page, size, Sort.by("createdAt").descending()));
        return ApiResponse.ok(PageResponse.from(result));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/admin/notifications/broadcast")
    public ApiResponse<Map<String, Object>> broadcast(@RequestBody Map<String, String> body) {
        String title = body.getOrDefault("title", "LocalService Update");
        String message = body.getOrDefault("message", "");
        String type = body.getOrDefault("type", "ANNOUNCEMENT");
        int count = notificationService.broadcastToAllCustomers(title, message, type);
        return ApiResponse.ok("Notification sent", Map.of("recipients", count));
    }
}
