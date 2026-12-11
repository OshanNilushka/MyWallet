package com.example.mywallet.service;

import com.example.mywallet.dto.SavingsGoalDtos.GoalContributionRequest;
import com.example.mywallet.dto.SavingsGoalDtos.SavingsGoalRequest;
import com.example.mywallet.dto.SavingsGoalDtos.SavingsGoalResponse;
import com.example.mywallet.exception.ApiException;
import com.example.mywallet.model.SavingsGoal;
import com.example.mywallet.model.Transaction;
import com.example.mywallet.repository.SavingsGoalRepository;
import com.example.mywallet.repository.TransactionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SavingsGoalService {

    private final SavingsGoalRepository savingsGoalRepository;
    private final TransactionRepository transactionRepository;

    @Transactional(readOnly = true)
    public List<SavingsGoalResponse> listGoals(String username) {
        return savingsGoalRepository.findByUsernameOrderByCreatedAtDescIdDesc(username).stream()
                .map(SavingsGoalResponse::from)
                .toList();
    }

    @Transactional
    public SavingsGoalResponse createGoal(String username, SavingsGoalRequest request) {
        validateGoalRequest(request);

        SavingsGoal goal = new SavingsGoal();
        applyGoalRequest(goal, request);
        goal.setUsername(username);
        if (goal.getCurrentAmount() == null) {
            goal.setCurrentAmount(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
        }

        return SavingsGoalResponse.from(savingsGoalRepository.save(goal));
    }

    @Transactional
    public SavingsGoalResponse updateGoal(String username, Long id, SavingsGoalRequest request) {
        validateGoalRequest(request);

        SavingsGoal goal = savingsGoalRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Savings goal not found."));
        if (!goal.getUsername().equals(username)) {
            throw ApiException.forbidden("Forbidden. You do not own this savings goal.");
        }

        applyGoalRequest(goal, request);
        return SavingsGoalResponse.from(savingsGoalRepository.save(goal));
    }

    @Transactional
    public SavingsGoalResponse contribute(String username, Long id, GoalContributionRequest request) {
        if (request == null || request.amount() == null || request.amount().compareTo(BigDecimal.ZERO) <= 0) {
            throw ApiException.badRequest("Contribution amount must be greater than zero.");
        }
        String action = request.action() != null ? request.action().trim().toUpperCase() : "DEPOSIT";
        if (!"DEPOSIT".equals(action) && !"WITHDRAW".equals(action)) {
            throw ApiException.badRequest("Action must be either DEPOSIT or WITHDRAW.");
        }

        SavingsGoal goal = savingsGoalRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Savings goal not found."));
        if (!goal.getUsername().equals(username)) {
            throw ApiException.forbidden("Forbidden. You do not own this savings goal.");
        }

        BigDecimal delta = request.amount().setScale(2, RoundingMode.HALF_UP);
        BigDecimal current = goal.getCurrentAmount() != null ? goal.getCurrentAmount() : BigDecimal.ZERO;

        if ("WITHDRAW".equals(action)) {
            if (delta.compareTo(current) > 0) {
                throw ApiException.badRequest("Withdrawal amount exceeds current saved balance for this goal.");
            }
            goal.setCurrentAmount(current.subtract(delta).setScale(2, RoundingMode.HALF_UP));
        } else {
            goal.setCurrentAmount(current.add(delta).setScale(2, RoundingMode.HALF_UP));
        }

        SavingsGoal savedGoal = savingsGoalRepository.save(goal);

        if (request.recordTransaction()) {
            Transaction tx = new Transaction();
            tx.setUsername(username);
            tx.setAmount(delta);
            tx.setDate(LocalDate.now());
            tx.setCategory("Savings".equalsIgnoreCase(goal.getName()) ? "Investments" : "Other");
            if ("DEPOSIT".equals(action)) {
                tx.setType("EXPENSE");
                tx.setDescription("Savings Goal: " + goal.getName());
                tx.setNotes("Auto-recorded deposit to savings goal '" + goal.getName() + "'");
            } else {
                tx.setType("INCOME");
                tx.setDescription("Goal Withdrawal: " + goal.getName());
                tx.setNotes("Auto-recorded withdrawal from savings goal '" + goal.getName() + "'");
            }
            transactionRepository.save(tx);
        }

        return SavingsGoalResponse.from(savedGoal);
    }

    @Transactional
    public void deleteGoal(String username, Long id) {
        SavingsGoal goal = savingsGoalRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Savings goal not found."));
        if (!goal.getUsername().equals(username)) {
            throw ApiException.forbidden("Forbidden. You do not own this savings goal.");
        }
        savingsGoalRepository.delete(goal);
    }

    private void validateGoalRequest(SavingsGoalRequest request) {
        if (request == null) {
            throw ApiException.badRequest("Goal details are required.");
        }
        if (request.name() == null || request.name().trim().isEmpty()) {
            throw ApiException.badRequest("Goal name is required.");
        }
        if (request.name().trim().length() > 100) {
            throw ApiException.badRequest("Goal name cannot exceed 100 characters.");
        }
        if (request.targetAmount() == null || request.targetAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw ApiException.badRequest("Target amount must be greater than zero.");
        }
        if (request.currentAmount() != null && request.currentAmount().compareTo(BigDecimal.ZERO) < 0) {
            throw ApiException.badRequest("Current saved amount cannot be negative.");
        }
        if (request.notes() != null && request.notes().trim().length() > 250) {
            throw ApiException.badRequest("Notes cannot exceed 250 characters.");
        }
    }

    private void applyGoalRequest(SavingsGoal goal, SavingsGoalRequest request) {
        goal.setName(request.name().trim());
        goal.setTargetAmount(request.targetAmount().setScale(2, RoundingMode.HALF_UP));
        if (request.currentAmount() != null) {
            goal.setCurrentAmount(request.currentAmount().setScale(2, RoundingMode.HALF_UP));
        }
        goal.setTargetDate(request.targetDate());
        if (request.icon() != null && !request.icon().isBlank()) {
            goal.setIcon(request.icon().trim());
        }
        if (request.color() != null && !request.color().isBlank()) {
            goal.setColor(request.color().trim());
        }
        goal.setNotes(request.notes() != null && !request.notes().trim().isEmpty() ? request.notes().trim() : null);
    }
}
