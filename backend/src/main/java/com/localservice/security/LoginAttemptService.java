package com.localservice.security;

import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class LoginAttemptService {

    private static final int MAX_ATTEMPTS = 5;
    private static final long LOCK_DURATION_SECONDS = 900; // 15 minutes

    private static class AttemptRecord {
        int count;
        Instant lockedUntil;
    }

    private final Map<String, AttemptRecord> attempts = new ConcurrentHashMap<>();

    public boolean isBlocked(String key) {
        AttemptRecord rec = attempts.get(key.toLowerCase());
        if (rec == null || rec.lockedUntil == null) return false;
        if (Instant.now().isAfter(rec.lockedUntil)) {
            attempts.remove(key.toLowerCase());
            return false;
        }
        return true;
    }

    public void recordFailure(String key) {
        String normalized = key.toLowerCase();
        attempts.compute(normalized, (k, rec) -> {
            if (rec == null) rec = new AttemptRecord();
            rec.count++;
            if (rec.count >= MAX_ATTEMPTS) {
                rec.lockedUntil = Instant.now().plusSeconds(LOCK_DURATION_SECONDS);
            }
            return rec;
        });
    }

    public void recordSuccess(String key) {
        attempts.remove(key.toLowerCase());
    }
}
