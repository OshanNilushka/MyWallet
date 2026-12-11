package com.example.mywallet.dto;

import com.example.mywallet.model.SavingsGoal;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

public final class SavingsGoalDtos {

    private SavingsGoalDtos() {
    }

    public record SavingsGoalRequest(
            String name,
            BigDecimal targetAmount,
            BigDecimal currentAmount,
            LocalDate targetDate,
            String icon,
            String color,
            String notes
    ) {
    }

    public record GoalContributionRequest(
            BigDecimal amount,
            String action, // "DEPOSIT" or "WITHDRAW"
            boolean recordTransaction
    ) {
    }

    public record SavingsGoalResponse(
            Long id,
            String name,
            BigDecimal targetAmount,
            BigDecimal currentAmount,
            BigDecimal remainingAmount,
            double progressPercent,
            LocalDate targetDate,
            Long daysRemaining,
            String icon,
            String color,
            String notes,
            boolean completed
    ) {
        public static SavingsGoalResponse from(SavingsGoal g) {
            BigDecimal current = g.getCurrentAmount() != null ? g.getCurrentAmount() : BigDecimal.ZERO;
            BigDecimal target = g.getTargetAmount() != null ? g.getTargetAmount() : BigDecimal.ZERO;
            BigDecimal remaining = target.subtract(current).max(BigDecimal.ZERO);
            double pct = target.compareTo(BigDecimal.ZERO) > 0
                    ? current.multiply(BigDecimal.valueOf(100))
                        .divide(target, 2, RoundingMode.HALF_UP)
                        .doubleValue()
                    : 0.0;
            Long daysLeft = g.getTargetDate() != null
                    ? ChronoUnit.DAYS.between(LocalDate.now(), g.getTargetDate())
                    : null;
            boolean completed = target.compareTo(BigDecimal.ZERO) > 0 && current.compareTo(target) >= 0;

            return new SavingsGoalResponse(
                    g.getId(),
                    g.getName(),
                    target,
                    current,
                    remaining,
                    Math.min(pct, 100.0),
                    g.getTargetDate(),
                    daysLeft,
                    g.getIcon(),
                    g.getColor(),
                    g.getNotes(),
                    completed
            );
        }
    }
}
