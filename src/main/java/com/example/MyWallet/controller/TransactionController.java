package com.example.mywallet.controller;

import com.example.mywallet.dto.TransactionDtos.TransactionRequest;
import com.example.mywallet.dto.TransactionDtos.TransactionResponse;
import com.example.mywallet.service.SessionAuthService;
import com.example.mywallet.service.TransactionService;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/transactions")
@RequiredArgsConstructor
public class TransactionController {

    private final TransactionService transactionService;
    private final SessionAuthService sessionAuthService;

    @GetMapping
    public ResponseEntity<List<TransactionResponse>> listTransactions(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            HttpSession session
    ) {
        String username = sessionAuthService.requireUsername(session);
        return ResponseEntity.ok(transactionService.listTransactions(username, search, type, category, startDate, endDate));
    }

    @GetMapping(value = "/export", produces = "text/csv")
    public ResponseEntity<byte[]> exportTransactionsCsv(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            HttpSession session
    ) {
        String username = sessionAuthService.requireUsername(session);
        String csv = transactionService.exportCsv(username, search, type, category, startDate, endDate);
        String filename = "MyWallet_" + username + "_" + LocalDate.now() + ".csv";

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(new MediaType("text", "csv", StandardCharsets.UTF_8));
        headers.setContentDisposition(ContentDisposition.attachment().filename(filename).build());

        return ResponseEntity.ok()
                .headers(headers)
                .body(csv.getBytes(StandardCharsets.UTF_8));
    }

    @PostMapping
    public ResponseEntity<TransactionResponse> createTransaction(
            @RequestBody TransactionRequest request,
            HttpSession session
    ) {
        String username = sessionAuthService.requireUsername(session);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(transactionService.createTransaction(username, request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<TransactionResponse> updateTransaction(
            @PathVariable Long id,
            @RequestBody TransactionRequest request,
            HttpSession session
    ) {
        String username = sessionAuthService.requireUsername(session);
        return ResponseEntity.ok(transactionService.updateTransaction(username, id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTransaction(@PathVariable Long id, HttpSession session) {
        String username = sessionAuthService.requireUsername(session);
        transactionService.deleteTransaction(username, id);
        return ResponseEntity.noContent().build();
    }
}
