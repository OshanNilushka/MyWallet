package com.example.mywallet.service;

import com.example.mywallet.dto.TransactionDtos.TransactionRequest;
import com.example.mywallet.dto.TransactionDtos.TransactionResponse;
import com.example.mywallet.exception.ApiException;
import com.example.mywallet.model.Transaction;
import com.example.mywallet.repository.TransactionRepository;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class TransactionService {

    private final TransactionRepository transactionRepository;

    @Transactional(readOnly = true)
    public List<TransactionResponse> listTransactions(
            String username,
            String search,
            String type,
            String category,
            LocalDate startDate,
            LocalDate endDate
    ) {
        if (startDate != null && endDate != null && startDate.isAfter(endDate)) {
            throw ApiException.badRequest("Start date cannot be after end date.");
        }

        Specification<Transaction> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.equal(root.get("username"), username));

            if (type != null && !type.isBlank() && !"ALL".equalsIgnoreCase(type)) {
                predicates.add(cb.equal(root.get("type"), type.trim().toUpperCase()));
            }
            if (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category)) {
                predicates.add(cb.equal(root.get("category"), category.trim()));
            }
            if (startDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("date"), startDate));
            }
            if (endDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("date"), endDate));
            }
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                Predicate descMatch = cb.like(cb.lower(root.get("description")), pattern);
                Predicate catMatch = cb.like(cb.lower(root.get("category")), pattern);
                Predicate notesMatch = cb.like(cb.lower(cb.coalesce(root.get("notes"), "")), pattern);
                predicates.add(cb.or(descMatch, catMatch, notesMatch));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Sort sort = Sort.by(Sort.Order.desc("date"), Sort.Order.desc("id"));
        return transactionRepository.findAll(spec, sort).stream()
                .map(TransactionResponse::from)
                .toList();
    }

    @Transactional
    public TransactionResponse createTransaction(String username, TransactionRequest request) {
        validateRequest(request);

        Transaction transaction = new Transaction();
        applyRequest(transaction, request);
        transaction.setUsername(username);

        return TransactionResponse.from(transactionRepository.save(transaction));
    }

    @Transactional
    public TransactionResponse updateTransaction(String username, Long id, TransactionRequest request) {
        validateRequest(request);

        Transaction existing = transactionRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Transaction not found."));

        if (!existing.getUsername().equals(username)) {
            throw ApiException.forbidden("Forbidden. You do not own this transaction.");
        }

        applyRequest(existing, request);
        return TransactionResponse.from(transactionRepository.save(existing));
    }

    @Transactional
    public void deleteTransaction(String username, Long id) {
        Transaction existing = transactionRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Transaction not found."));

        if (!existing.getUsername().equals(username)) {
            throw ApiException.forbidden("Forbidden. You do not own this transaction.");
        }

        transactionRepository.delete(existing);
    }

    @Transactional(readOnly = true)
    public String exportCsv(
            String username,
            String search,
            String type,
            String category,
            LocalDate startDate,
            LocalDate endDate
    ) {
        List<TransactionResponse> items = listTransactions(username, search, type, category, startDate, endDate);
        StringBuilder sb = new StringBuilder();
        sb.append("Date,Description,Category,Type,Amount,Notes\n");
        for (TransactionResponse t : items) {
            sb.append(csvEscape(t.date() != null ? t.date().toString() : "")).append(',')
                    .append(csvEscape(t.description())).append(',')
                    .append(csvEscape(t.category())).append(',')
                    .append(csvEscape(t.type())).append(',')
                    .append(t.amount() != null ? t.amount().setScale(2, RoundingMode.HALF_UP).toPlainString() : "0.00").append(',')
                    .append(csvEscape(t.notes() != null ? t.notes() : "")).append('\n');
        }
        return sb.toString();
    }

    private void validateRequest(TransactionRequest request) {
        if (request == null) {
            throw ApiException.badRequest("Transaction details are required.");
        }
        if (request.description() == null || request.description().trim().isEmpty()) {
            throw ApiException.badRequest("Description cannot be empty.");
        }
        if (request.description().trim().length() > 120) {
            throw ApiException.badRequest("Description cannot exceed 120 characters.");
        }
        if (request.amount() == null || request.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw ApiException.badRequest("Amount must be greater than zero.");
        }
        if (request.type() == null || (!"INCOME".equalsIgnoreCase(request.type()) && !"EXPENSE".equalsIgnoreCase(request.type()))) {
            throw ApiException.badRequest("Type must be either INCOME or EXPENSE.");
        }
        if (request.date() == null) {
            throw ApiException.badRequest("Date is required.");
        }
        if (request.category() == null || request.category().trim().isEmpty()) {
            throw ApiException.badRequest("Category is required.");
        }
        if (request.category().trim().length() > 60) {
            throw ApiException.badRequest("Category cannot exceed 60 characters.");
        }
        if (request.notes() != null && request.notes().trim().length() > 300) {
            throw ApiException.badRequest("Notes cannot exceed 300 characters.");
        }
    }

    private void applyRequest(Transaction target, TransactionRequest request) {
        target.setDescription(request.description().trim());
        target.setAmount(request.amount().setScale(2, RoundingMode.HALF_UP));
        target.setType(request.type().trim().toUpperCase());
        target.setCategory(request.category().trim());
        target.setDate(request.date());
        target.setNotes(request.notes() != null && !request.notes().trim().isEmpty() ? request.notes().trim() : null);
    }

    private String csvEscape(String raw) {
        if (raw == null) {
            return "\"\"";
        }
        String safe = raw;
        // Neutralize spreadsheet formula injection characters
        if (!safe.isEmpty() && ("=+-@".indexOf(safe.charAt(0)) >= 0)) {
            safe = "'" + safe;
        }
        return "\"" + safe.replace("\"", "\"\"") + "\"";
    }
}
