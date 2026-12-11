package com.example.mywallet.controller;

import com.example.mywallet.dto.AnalyticsDtos.DashboardAnalyticsResponse;
import com.example.mywallet.service.AnalyticsService;
import com.example.mywallet.service.SessionAuthService;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
public class AnalyticsController {

    private final AnalyticsService analyticsService;
    private final SessionAuthService sessionAuthService;

    @GetMapping("/summary")
    public ResponseEntity<DashboardAnalyticsResponse> getSummary(HttpSession session) {
        String username = sessionAuthService.requireUsername(session);
        return ResponseEntity.ok(analyticsService.getDashboardAnalytics(username));
    }
}
