package com.example.mywallet.dto;

import com.example.mywallet.model.Transaction;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public final class TransactionDtos {

    private TransactionDtos() {
    }

    public record TransactionRequest(
            String description,
            BigDecimal amount,
            String type,
            String category,
            LocalDate date,
            String notes
    ) {
    }

    public record TransactionResponse(
            Long id,
            String description,
            BigDecimal amount,
            String type,
            String category,
            LocalDate date,
            String notes,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
        public static TransactionResponse from(Transaction t) {
            return new TransactionResponse(
                    t.getId(),
                    t.getDescription(),
                    t.getAmount(),
                    t.getType(),
                    t.getCategory(),
                    t.getDate(),
                    t.getNotes(),
                    t.getCreatedAt(),
                    t.getUpdatedAt()
            );
        }
    }
}
