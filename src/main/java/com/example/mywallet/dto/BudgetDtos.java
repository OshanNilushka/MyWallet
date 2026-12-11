package com.example.mywallet.dto;

import java.math.BigDecimal;

public final class BudgetDtos {

    private BudgetDtos() {
    }

    public record BudgetRequest(
            String category,
            BigDecimal limitAmount
    ) {
    }

    public record BudgetSummaryResponse(
            Long id,
            String category,
            BigDecimal limitAmount,
            BigDecimal spentAmount,
            BigDecimal remainingAmount,
            double percentageUsed,
            String status
    ) {
    }
}
