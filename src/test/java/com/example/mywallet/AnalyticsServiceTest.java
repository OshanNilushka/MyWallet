package com.example.mywallet;

import com.example.mywallet.dto.AnalyticsDtos.DashboardAnalyticsResponse;
import com.example.mywallet.dto.BudgetDtos.BudgetSummaryResponse;
import com.example.mywallet.model.SavingsGoal;
import com.example.mywallet.model.Transaction;
import com.example.mywallet.repository.SavingsGoalRepository;
import com.example.mywallet.repository.TransactionRepository;
import com.example.mywallet.service.AnalyticsService;
import com.example.mywallet.service.BudgetService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AnalyticsServiceTest {

    @Mock
    private TransactionRepository transactionRepository;

    @Mock
    private SavingsGoalRepository savingsGoalRepository;

    @Mock
    private BudgetService budgetService;

    @InjectMocks
    private AnalyticsService analyticsService;

    @Test
    void computesExactBigDecimalSummaryAndInsights() {
        LocalDate today = LocalDate.now();

        Transaction salary = new Transaction();
        salary.setType("INCOME");
        salary.setCategory("Salary");
        salary.setAmount(new BigDecimal("100000.50"));
        salary.setDate(today);

        Transaction food = new Transaction();
        food.setType("EXPENSE");
        food.setCategory("Food");
        food.setAmount(new BigDecimal("25000.25"));
        food.setDate(today);

        SavingsGoal goal = new SavingsGoal();
        goal.setName("Emergency Fund");
        goal.setCurrentAmount(new BigDecimal("50000.00"));
        goal.setTargetAmount(new BigDecimal("200000.00"));

        when(transactionRepository.findByUsernameOrderByDateDescIdDesc("oshan"))
                .thenReturn(List.of(salary, food));
        when(savingsGoalRepository.findByUsernameOrderByCreatedAtDescIdDesc("oshan"))
                .thenReturn(List.of(goal));
        when(budgetService.getBudgetSummaries(eq("oshan"), anyInt(), anyInt()))
                .thenReturn(List.of(new BudgetSummaryResponse(
                        1L, "Food", new BigDecimal("20000.00"), new BigDecimal("25000.25"),
                        new BigDecimal("-5000.25"), 125.0, "OVERSPENT"
                )));

        DashboardAnalyticsResponse res = analyticsService.getDashboardAnalytics("oshan");

        assertEquals(new BigDecimal("75000.25"), res.totalBalance());
        assertEquals(new BigDecimal("100000.50"), res.totalIncome());
        assertEquals(new BigDecimal("25000.25"), res.totalExpense());
        assertEquals(75.0, res.savingsRate());
        assertEquals("Food", res.topExpenseCategory());
        assertEquals(6, res.monthlyTrend().size());
        assertEquals(new BigDecimal("50000.00"), res.totalSavingsGoalsCurrent());
        assertTrue(res.insights().stream().anyMatch(i -> "danger".equals(i.severity()) && i.title().contains("Food")));
    }
}
