package com.example.mywallet.controller;

import com.example.mywallet.dto.AuthDtos.*;
import com.example.mywallet.service.AuthService;
import com.example.mywallet.service.SessionAuthService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final SessionAuthService sessionAuthService;

    @PostMapping("/register")
    public ResponseEntity<UserProfileResponse> register(@RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<UserProfileResponse> login(@RequestBody LoginRequest request, HttpServletRequest httpRequest) {
        UserProfileResponse profile = authService.authenticate(request);
        sessionAuthService.establishSession(httpRequest, profile.username());
        return ResponseEntity.ok(profile);
    }

    @GetMapping("/me")
    public ResponseEntity<UserProfileResponse> getCurrentUser(HttpServletRequest httpRequest) {
        String username = sessionAuthService.requireUsername(httpRequest);
        return ResponseEntity.ok(authService.getProfile(username));
    }

    @PutMapping("/profile")
    public ResponseEntity<UserProfileResponse> updateProfile(
            @RequestBody UpdateProfileRequest request,
            HttpServletRequest httpRequest
    ) {
        String username = sessionAuthService.requireUsername(httpRequest);
        return ResponseEntity.ok(authService.updateProfile(username, request));
    }

    @PutMapping("/change-password")
    public ResponseEntity<Map<String, String>> changePassword(
            @RequestBody ChangePasswordRequest request,
            HttpServletRequest httpRequest
    ) {
        String username = sessionAuthService.requireUsername(httpRequest);
        authService.changePassword(username, request);
        return ResponseEntity.ok(Map.of("message", "Password updated successfully."));
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(HttpServletRequest httpRequest) {
        sessionAuthService.clearSession(httpRequest);
        return ResponseEntity.ok(Map.of("message", "Logged out successfully."));
    }
}
