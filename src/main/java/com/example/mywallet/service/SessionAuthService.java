package com.example.mywallet.service;

import com.example.mywallet.exception.ApiException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Service;

@Service
public class SessionAuthService {

    public static final String SESSION_USERNAME_KEY = "username";

    public String requireUsername(HttpSession session) {
        if (session == null) {
            throw ApiException.unauthorized("Unauthorized. Please log in.");
        }
        Object value = session.getAttribute(SESSION_USERNAME_KEY);
        if (!(value instanceof String username) || username.isBlank()) {
            throw ApiException.unauthorized("Unauthorized. Please log in.");
        }
        return username;
    }

    public String requireUsername(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        return requireUsername(session);
    }

    public void establishSession(HttpServletRequest request, String username) {
        HttpSession existing = request.getSession(false);
        if (existing != null) {
            existing.invalidate();
        }
        HttpSession fresh = request.getSession(true);
        fresh.setAttribute(SESSION_USERNAME_KEY, username);
    }

    public void clearSession(HttpServletRequest request) {
        HttpSession existing = request.getSession(false);
        if (existing != null) {
            existing.invalidate();
        }
    }
}
