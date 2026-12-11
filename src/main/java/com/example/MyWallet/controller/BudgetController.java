package com.example.mywallet.controller;

import com.example.mywallet.dto.BudgetDtos.BudgetRequest;
import com.example.mywallet.dto.BudgetDtos.BudgetSummaryResponse;
import com.example.mywallet.model.Budget;
import com.example.mywallet.service.BudgetService;
import com.example.mywallet.service.SessionAuthService;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/budgets")
@RequiredArgsConstructor
public class BudgetController {

    private final BudgetService budgetService;
    private final SessionAuthService sessionAuthService;

    @GetMapping
    public ResponseEntity<List<Budget>> getBudgets(HttpSession session) {
        String username = sessionAuthService.requireUsername(session);
        return ResponseEntity.ok(budgetService.listRawBudgets(username));
    }

    @GetMapping("/summary")
    public ResponseEntity<List<BudgetSummaryResponse>> getBudgetSummary(
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) Integer month,
            HttpSession session
    ) {
        String username = sessionAuthService.requireUsername(session);
        return ResponseEntity.ok(budgetService.getBudgetSummaries(username, year, month));
    }

    @PostMapping
    public ResponseEntity<Budget> saveOrUpdateBudget(
            @RequestBody BudgetRequest request,
            HttpSession session
    ) {
        String username = sessionAuthService.requireUsername(session);
        return ResponseEntity.ok(budgetService.saveOrUpdateBudget(username, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBudget(@PathVariable Long id, HttpSession session) {
        String username = sessionAuthService.requireUsername(session);
        budgetService.deleteBudget(username, id);
        return ResponseEntity.noContent().build();
    }
}
