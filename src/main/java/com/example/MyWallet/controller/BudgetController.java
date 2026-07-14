package com.example.mywallet.controller;

import com.example.mywallet.model.Budget;
import com.example.mywallet.repository.BudgetRepository;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/budgets")
@CrossOrigin(origins = "*")
public class BudgetController {

    @Autowired
    private BudgetRepository budgetRepository;

    @GetMapping
    public ResponseEntity<?> getBudgets(HttpSession session) {
        String username = (String) session.getAttribute("username");
        if (username == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Unauthorized. Please log in.");
        }
        return ResponseEntity.ok(budgetRepository.findByUsername(username));
    }

    @PostMapping
    public ResponseEntity<?> saveOrUpdateBudget(@RequestBody Budget budgetDetails, HttpSession session) {
        String username = (String) session.getAttribute("username");
        if (username == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Unauthorized. Please log in.");
        }
        budgetDetails.setUsername(username); // Set username from session
        
        if (budgetDetails.getCategory() == null || budgetDetails.getCategory().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Category is required.");
        }
        if (budgetDetails.getLimitAmount() == null || budgetDetails.getLimitAmount().compareTo(BigDecimal.ZERO) <= 0) {
            return ResponseEntity.badRequest().body("Limit amount must be greater than zero.");
        }

        // Check if a budget limit already exists for this category and user (upsert behavior)
        Optional<Budget> existingBudgetOpt = budgetRepository.findByUsernameAndCategory(
                username, budgetDetails.getCategory());

        if (existingBudgetOpt.isPresent()) {
            Budget existingBudget = existingBudgetOpt.get();
            existingBudget.setLimitAmount(budgetDetails.getLimitAmount());
            return ResponseEntity.ok(budgetRepository.save(existingBudget));
        } else {
            return ResponseEntity.ok(budgetRepository.save(budgetDetails));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteBudget(@PathVariable Long id, HttpSession session) {
        String username = (String) session.getAttribute("username");
        if (username == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Unauthorized. Please log in.");
        }
        return budgetRepository.findById(id)
                .map(budget -> {
                    if (!budget.getUsername().equals(username)) {
                        return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Forbidden.");
                    }
                    budgetRepository.delete(budget);
                    return ResponseEntity.ok().build();
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
