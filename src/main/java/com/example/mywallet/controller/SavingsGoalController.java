package com.example.mywallet.controller;

import com.example.mywallet.dto.SavingsGoalDtos.GoalContributionRequest;
import com.example.mywallet.dto.SavingsGoalDtos.SavingsGoalRequest;
import com.example.mywallet.dto.SavingsGoalDtos.SavingsGoalResponse;
import com.example.mywallet.service.SavingsGoalService;
import com.example.mywallet.service.SessionAuthService;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/goals")
@RequiredArgsConstructor
public class SavingsGoalController {

    private final SavingsGoalService savingsGoalService;
    private final SessionAuthService sessionAuthService;

    @GetMapping
    public ResponseEntity<List<SavingsGoalResponse>> listGoals(HttpSession session) {
        String username = sessionAuthService.requireUsername(session);
        return ResponseEntity.ok(savingsGoalService.listGoals(username));
    }

    @PostMapping
    public ResponseEntity<SavingsGoalResponse> createGoal(
            @RequestBody SavingsGoalRequest request,
            HttpSession session
    ) {
        String username = sessionAuthService.requireUsername(session);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(savingsGoalService.createGoal(username, request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<SavingsGoalResponse> updateGoal(
            @PathVariable Long id,
            @RequestBody SavingsGoalRequest request,
            HttpSession session
    ) {
        String username = sessionAuthService.requireUsername(session);
        return ResponseEntity.ok(savingsGoalService.updateGoal(username, id, request));
    }

    @PostMapping("/{id}/contribute")
    public ResponseEntity<SavingsGoalResponse> contribute(
            @PathVariable Long id,
            @RequestBody GoalContributionRequest request,
            HttpSession session
    ) {
        String username = sessionAuthService.requireUsername(session);
        return ResponseEntity.ok(savingsGoalService.contribute(username, id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteGoal(@PathVariable Long id, HttpSession session) {
        String username = sessionAuthService.requireUsername(session);
        savingsGoalService.deleteGoal(username, id);
        return ResponseEntity.noContent().build();
    }
}
