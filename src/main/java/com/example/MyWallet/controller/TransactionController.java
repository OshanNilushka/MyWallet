package com.example.mywallet.controller;

import com.example.mywallet.model.Transaction;
import com.example.mywallet.repository.TransactionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/transactions")
@CrossOrigin(origins = "*")
public class TransactionController {

    @Autowired
    private TransactionRepository transactionRepository;

    @GetMapping
    public List<Transaction> getAllTransactions(@RequestParam String username) {
        return transactionRepository.findByUsername(username);
    }

    private ResponseEntity<String> validateTransaction(Transaction t) {
        if (t.getAmount() == null || t.getAmount().compareTo(BigDecimal.ZERO) <= 0) {
            return ResponseEntity.badRequest().body("Amount must be greater than zero.");
        }
        if (t.getDescription() == null || t.getDescription().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Description cannot be empty.");
        }
        if (!"INCOME".equals(t.getType()) && !"EXPENSE".equals(t.getType())) {
            return ResponseEntity.badRequest().body("Type must be either INCOME or EXPENSE.");
        }
        if (t.getDate() == null) {
            return ResponseEntity.badRequest().body("Date is required.");
        }
        if (t.getCategory() == null || t.getCategory().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Category is required.");
        }
        if (t.getUsername() == null || t.getUsername().trim().isEmpty()) {
            return ResponseEntity.badRequest().body("Username is required.");
        }
        return null;
    }

    @PostMapping
    public ResponseEntity<?> createTransaction(@RequestBody Transaction transaction) {
        ResponseEntity<String> validationResult = validateTransaction(transaction);
        if (validationResult != null) {
            return validationResult;
        }
        return ResponseEntity.ok(transactionRepository.save(transaction));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateTransaction(@PathVariable Long id, @RequestBody Transaction transactionDetails) {
        ResponseEntity<String> validationResult = validateTransaction(transactionDetails);
        if (validationResult != null) {
            return validationResult;
        }
        return transactionRepository.findById(id)
                .map(transaction -> {
                    transaction.setDescription(transactionDetails.getDescription());
                    transaction.setAmount(transactionDetails.getAmount());
                    transaction.setType(transactionDetails.getType());
                    transaction.setCategory(transactionDetails.getCategory());
                    transaction.setDate(transactionDetails.getDate());
                    transaction.setUsername(transactionDetails.getUsername());
                    return ResponseEntity.ok(transactionRepository.save(transaction));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTransaction(@PathVariable Long id) {
        return transactionRepository.findById(id)
                .map(transaction -> {
                    transactionRepository.delete(transaction);
                    return ResponseEntity.ok().<Void>build();
                })
                .orElse(ResponseEntity.notFound().build());
    }
}