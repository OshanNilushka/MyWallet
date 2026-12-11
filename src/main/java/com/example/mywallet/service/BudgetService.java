package com.example.mywallet.service;

import com.example.mywallet.dto.BudgetDtos.BudgetRequest;
import com.example.mywallet.dto.BudgetDtos.BudgetSummaryResponse;
import com.example.mywallet.exception.ApiException;
import com.example.mywallet.model.Budget;
import com.example.mywallet.model.Transaction;
import com.example.mywallet.repository.BudgetRepository;
import com.example.mywallet.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class BudgetService {

    private final BudgetRepository budgetRepository;
    private final TransactionRepository transactionRepository;

    @Transactional(readOnly = true)
    public List<Budget> listRawBudgets(String username) {
        return budgetRepository.findByUsernameOrderByCategoryAsc(username);
    }

    @Transactional(readOnly = true)
    public List<BudgetSummaryResponse> getBudgetSummaries(String username, Integer year, Integer month) {
        YearMonth targetMonth = resolveYearMonth(year, month);
        LocalDate start = targetMonth.atDay(1);
        LocalDate end = targetMonth.atEndOfMonth();

        List<Budget> budgets = budgetRepository.findByUsernameOrderByCategoryAsc(username);
        List<Transaction> monthTransactions = transactionRepository
                .findByUsernameAndDateBetweenOrderByDateDescIdDesc(username, start, end);

        Map<String, BigDecimal> spendByCategory = new HashMap<>();
        for (Transaction t : monthTransactions) {
            if ("EXPENSE".equals(t.getType())) {
                spendByCategory.merge(t.getCategory(), t.getAmount(), BigDecimal::add);
            }
        }

        return budgets.stream()
                .map(b -> buildSummary(b, spendByCategory.getOrDefault(b.getCategory(), BigDecimal.ZERO)))
                .toList();
    }

    @Transactional
    public Budget saveOrUpdateBudget(String username, BudgetRequest request) {
        if (request == null) {
            throw ApiException.badRequest("Budget details are required.");
        }
        String category = request.category() != null ? request.category().trim() : "";
        if (category.isEmpty()) {
            throw ApiException.badRequest("Category is required.");
        }
        if (category.length() > 60) {
            throw ApiException.badRequest("Category cannot exceed 60 characters.");
        }
        if (request.limitAmount() == null || request.limitAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw ApiException.badRequest("Limit amount must be greater than zero.");
        }

        BigDecimal normalizedLimit = request.limitAmount().setScale(2, RoundingMode.HALF_UP);

        Budget budget = budgetRepository.findByUsernameAndCategory(username, category)
                .orElseGet(() -> {
                    Budget b = new Budget();
                    b.setUsername(username);
                    b.setCategory(category);
                    return b;
                });

        budget.setLimitAmount(normalizedLimit);
        return budgetRepository.save(budget);
    }

    @Transactional
    public void deleteBudget(String username, Long id) {
        Budget budget = budgetRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Budget not found."));

        if (!budget.getUsername().equals(username)) {
            throw ApiException.forbidden("Forbidden. You do not own this budget.");
        }

        budgetRepository.delete(budget);
    }

    private YearMonth resolveYearMonth(Integer year, Integer month) {
        YearMonth now = YearMonth.now();
        int resolvedYear = (year != null) ? year : now.getYear();
        int resolvedMonth = (month != null) ? month : now.getMonthValue();
        if (resolvedMonth < 1 || resolvedMonth > 12 || resolvedYear < 2000 || resolvedYear > 2100) {
            throw ApiException.badRequest("Invalid year or month parameter.");
        }
        return YearMonth.of(resolvedYear, resolvedMonth);
    }

    private BudgetSummaryResponse buildSummary(Budget budget, BigDecimal spent) {
        BigDecimal limit = budget.getLimitAmount().setScale(2, RoundingMode.HALF_UP);
        BigDecimal normalizedSpent = spent.setScale(2, RoundingMode.HALF_UP);
        BigDecimal remaining = limit.subtract(normalizedSpent).setScale(2, RoundingMode.HALF_UP);

        double pct = limit.compareTo(BigDecimal.ZERO) > 0
                ? normalizedSpent.multiply(BigDecimal.valueOf(100))
                    .divide(limit, 1, RoundingMode.HALF_UP)
                    .doubleValue()
                : 0.0;

        String status;
        if (pct >= 100.0) {
            status = "OVERSPENT";
        } else if (pct >= 90.0) {
            status = "CRITICAL";
        } else if (pct >= 70.0) {
            status = "WARNING";
        } else {
            status = "ON_TRACK";
        }

        return new BudgetSummaryResponse(
                budget.getId(),
                budget.getCategory(),
                limit,
                normalizedSpent,
                remaining,
                pct,
                status
        );
    }
}
