package com.example.mywallet.service;

import com.example.mywallet.dto.AnalyticsDtos.*;
import com.example.mywallet.dto.BudgetDtos.BudgetSummaryResponse;
import com.example.mywallet.model.SavingsGoal;
import com.example.mywallet.model.Transaction;
import com.example.mywallet.repository.SavingsGoalRepository;
import com.example.mywallet.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private static final DateTimeFormatter MONTH_LABEL_FMT = DateTimeFormatter.ofPattern("MMM yyyy", Locale.ENGLISH);

    private final TransactionRepository transactionRepository;
    private final SavingsGoalRepository savingsGoalRepository;
    private final BudgetService budgetService;

    @Transactional(readOnly = true)
    public DashboardAnalyticsResponse getDashboardAnalytics(String username) {
        List<Transaction> allTransactions = transactionRepository.findByUsernameOrderByDateDescIdDesc(username);
        List<SavingsGoal> goals = savingsGoalRepository.findByUsernameOrderByCreatedAtDescIdDesc(username);

        YearMonth currentMonth = YearMonth.now();
        YearMonth previousMonth = currentMonth.minusMonths(1);

        BigDecimal totalIncome = BigDecimal.ZERO;
        BigDecimal totalExpense = BigDecimal.ZERO;
        long incomeCount = 0;
        long expenseCount = 0;

        BigDecimal currentMonthIncome = BigDecimal.ZERO;
        BigDecimal currentMonthExpense = BigDecimal.ZERO;
        BigDecimal previousMonthExpense = BigDecimal.ZERO;

        Map<String, BigDecimal> expenseCategoryTotals = new HashMap<>();

        // Prepare last 6 months buckets
        Map<YearMonth, BigDecimal[]> monthlyBuckets = new LinkedHashMap<>();
        for (int i = 5; i >= 0; i--) {
            monthlyBuckets.put(currentMonth.minusMonths(i), new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO});
        }

        for (Transaction t : allTransactions) {
            BigDecimal amount = t.getAmount() != null ? t.getAmount() : BigDecimal.ZERO;
            YearMonth txMonth = t.getDate() != null ? YearMonth.from(t.getDate()) : null;

            if ("INCOME".equals(t.getType())) {
                totalIncome = totalIncome.add(amount);
                incomeCount++;
                if (currentMonth.equals(txMonth)) {
                    currentMonthIncome = currentMonthIncome.add(amount);
                }
                if (txMonth != null && monthlyBuckets.containsKey(txMonth)) {
                    monthlyBuckets.get(txMonth)[0] = monthlyBuckets.get(txMonth)[0].add(amount);
                }
            } else {
                totalExpense = totalExpense.add(amount);
                expenseCount++;
                expenseCategoryTotals.merge(t.getCategory(), amount, BigDecimal::add);
                if (currentMonth.equals(txMonth)) {
                    currentMonthExpense = currentMonthExpense.add(amount);
                } else if (previousMonth.equals(txMonth)) {
                    previousMonthExpense = previousMonthExpense.add(amount);
                }
                if (txMonth != null && monthlyBuckets.containsKey(txMonth)) {
                    monthlyBuckets.get(txMonth)[1] = monthlyBuckets.get(txMonth)[1].add(amount);
                }
            }
        }

        BigDecimal totalBalance = totalIncome.subtract(totalExpense).setScale(2, RoundingMode.HALF_UP);
        BigDecimal currentMonthNet = currentMonthIncome.subtract(currentMonthExpense).setScale(2, RoundingMode.HALF_UP);

        // Monthly savings rate: (monthIncome - monthExpense) / monthIncome * 100
        double savingsRate = 0.0;
        if (currentMonthIncome.compareTo(BigDecimal.ZERO) > 0) {
            savingsRate = currentMonthNet.multiply(BigDecimal.valueOf(100))
                    .divide(currentMonthIncome, 1, RoundingMode.HALF_UP)
                    .doubleValue();
        }

        // Month-over-month expense change %
        Double expenseChangePercent = null;
        if (previousMonthExpense.compareTo(BigDecimal.ZERO) > 0) {
            expenseChangePercent = currentMonthExpense.subtract(previousMonthExpense)
                    .multiply(BigDecimal.valueOf(100))
                    .divide(previousMonthExpense, 1, RoundingMode.HALF_UP)
                    .doubleValue();
        }

        // Expense category breakdown sorted descending
        BigDecimal finalTotalExpense = totalExpense;
        List<CategoryBreakdown> breakdown = expenseCategoryTotals.entrySet().stream()
                .sorted(Map.Entry.<String, BigDecimal>comparingByValue().reversed())
                .map(e -> {
                    double pct = finalTotalExpense.compareTo(BigDecimal.ZERO) > 0
                            ? e.getValue().multiply(BigDecimal.valueOf(100))
                                .divide(finalTotalExpense, 1, RoundingMode.HALF_UP)
                                .doubleValue()
                            : 0.0;
                    return new CategoryBreakdown(e.getKey(), e.getValue().setScale(2, RoundingMode.HALF_UP), pct);
                })
                .toList();

        String topCategory = breakdown.isEmpty() ? null : breakdown.get(0).category();
        BigDecimal topCategoryAmount = breakdown.isEmpty() ? BigDecimal.ZERO : breakdown.get(0).amount();

        // Monthly trend list
        List<MonthlyTrendPoint> trend = monthlyBuckets.entrySet().stream()
                .map(entry -> {
                    BigDecimal inc = entry.getValue()[0].setScale(2, RoundingMode.HALF_UP);
                    BigDecimal exp = entry.getValue()[1].setScale(2, RoundingMode.HALF_UP);
                    return new MonthlyTrendPoint(
                            entry.getKey().toString(),
                            entry.getKey().format(MONTH_LABEL_FMT),
                            inc,
                            exp,
                            inc.subtract(exp).setScale(2, RoundingMode.HALF_UP)
                    );
                })
                .toList();

        // Savings goals totals
        BigDecimal goalsCurrent = BigDecimal.ZERO;
        BigDecimal goalsTarget = BigDecimal.ZERO;
        for (SavingsGoal g : goals) {
            goalsCurrent = goalsCurrent.add(g.getCurrentAmount() != null ? g.getCurrentAmount() : BigDecimal.ZERO);
            goalsTarget = goalsTarget.add(g.getTargetAmount() != null ? g.getTargetAmount() : BigDecimal.ZERO);
        }

        // Smart financial insights
        List<BudgetSummaryResponse> budgetSummaries = budgetService.getBudgetSummaries(
                username, currentMonth.getYear(), currentMonth.getMonthValue());
        List<InsightItem> insights = buildInsights(
                totalBalance, currentMonthIncome, currentMonthExpense, savingsRate,
                expenseChangePercent, topCategory, budgetSummaries, goals
        );

        return new DashboardAnalyticsResponse(
                totalBalance,
                totalIncome.setScale(2, RoundingMode.HALF_UP),
                totalExpense.setScale(2, RoundingMode.HALF_UP),
                incomeCount,
                expenseCount,
                currentMonthIncome.setScale(2, RoundingMode.HALF_UP),
                currentMonthExpense.setScale(2, RoundingMode.HALF_UP),
                currentMonthNet,
                savingsRate,
                expenseChangePercent,
                goalsCurrent.setScale(2, RoundingMode.HALF_UP),
                goalsTarget.setScale(2, RoundingMode.HALF_UP),
                topCategory,
                topCategoryAmount.setScale(2, RoundingMode.HALF_UP),
                breakdown,
                trend,
                insights
        );
    }

    private List<InsightItem> buildInsights(
            BigDecimal totalBalance,
            BigDecimal monthIncome,
            BigDecimal monthExpense,
            double savingsRate,
            Double expenseChangePercent,
            String topCategory,
            List<BudgetSummaryResponse> budgetSummaries,
            List<SavingsGoal> goals
    ) {
        List<InsightItem> insights = new ArrayList<>();

        // 1. Overspent or critical budgets take highest priority
        for (BudgetSummaryResponse b : budgetSummaries) {
            if ("OVERSPENT".equals(b.status())) {
                insights.add(new InsightItem(
                        "danger",
                        b.category() + " budget exceeded",
                        String.format("You have used %.0f%% of your %s monthly budget.", b.percentageUsed(), b.category())
                ));
            } else if ("CRITICAL".equals(b.status())) {
                insights.add(new InsightItem(
                        "warning",
                        b.category() + " nearing limit",
                        String.format("You are at %.0f%% of your %s monthly cap.", b.percentageUsed(), b.category())
                ));
            }
        }

        // 2. Balance warning
        if (totalBalance.compareTo(BigDecimal.ZERO) < 0) {
            insights.add(new InsightItem(
                    "danger",
                    "Negative cashflow balance",
                    "Your total expenses currently exceed your recorded income."
            ));
        }

        // 3. Savings rate feedback
        if (monthIncome.compareTo(BigDecimal.ZERO) > 0) {
            if (savingsRate >= 25.0) {
                insights.add(new InsightItem(
                        "success",
                        "Strong monthly savings rate",
                        String.format("You are saving %.1f%% of this month's income — well above the 20%% benchmark.", savingsRate)
                ));
            } else if (savingsRate < 0) {
                insights.add(new InsightItem(
                        "warning",
                        "Monthly deficit detected",
                        "This month's expenses are higher than your recorded monthly income."
                ));
            }
        }

        // 4. Month-over-month spending delta
        if (expenseChangePercent != null) {
            if (expenseChangePercent >= 20.0) {
                insights.add(new InsightItem(
                        "warning",
                        "Spending rose vs. last month",
                        String.format("Expenses are up %.1f%% compared to last month.", expenseChangePercent)
                ));
            } else if (expenseChangePercent <= -10.0) {
                insights.add(new InsightItem(
                        "success",
                        "Lower spending this month",
                        String.format("Expenses dropped %.1f%% compared to last month. Great discipline!", Math.abs(expenseChangePercent))
                ));
            }
        }

        // 5. Top category callout if space remains
        if (topCategory != null && insights.size() < 3) {
            insights.add(new InsightItem(
                    "info",
                    "Top expense category: " + topCategory,
                    "Consider setting a monthly cap on " + topCategory + " to maximize savings."
            ));
        }

        // 6. Welcome tip for brand new users
        if (insights.isEmpty()) {
            if (monthExpense.compareTo(BigDecimal.ZERO) == 0 && monthIncome.compareTo(BigDecimal.ZERO) == 0) {
                insights.add(new InsightItem(
                        "info",
                        "Start tracking your cashflow",
                        "Add your first income or expense, or create a savings goal to unlock smart financial insights."
                ));
            } else if (goals.isEmpty()) {
                insights.add(new InsightItem(
                        "info",
                        "Create a savings goal",
                        "Set a target in the Savings Goals tab to track milestones like an emergency fund or trip."
                ));
            }
        }

        return insights.size() > 4 ? insights.subList(0, 4) : insights;
    }
}
