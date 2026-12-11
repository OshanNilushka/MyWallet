package com.example.mywallet.dto;

import java.math.BigDecimal;
import java.util.List;

public final class AnalyticsDtos {

    private AnalyticsDtos() {
    }

    public record CategoryBreakdown(
            String category,
            BigDecimal amount,
            double percentage
    ) {
    }

    public record MonthlyTrendPoint(
            String monthKey,
            String label,
            BigDecimal income,
            BigDecimal expense,
            BigDecimal net
    ) {
    }

    public record InsightItem(
            String severity, // "info", "success", "warning", "danger"
            String title,
            String message
    ) {
    }

    public record DashboardAnalyticsResponse(
            BigDecimal totalBalance,
            BigDecimal totalIncome,
            BigDecimal totalExpense,
            long incomeCount,
            long expenseCount,
            BigDecimal currentMonthIncome,
            BigDecimal currentMonthExpense,
            BigDecimal currentMonthNet,
            double savingsRate,
            Double expenseChangePercent,
            BigDecimal totalSavingsGoalsCurrent,
            BigDecimal totalSavingsGoalsTarget,
            String topExpenseCategory,
            BigDecimal topExpenseCategoryAmount,
            List<CategoryBreakdown> expenseByCategory,
            List<MonthlyTrendPoint> monthlyTrend,
            List<InsightItem> insights
    ) {
    }
}
