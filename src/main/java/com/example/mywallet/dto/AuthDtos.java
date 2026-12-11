package com.example.mywallet.dto;

import java.time.LocalDateTime;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record RegisterRequest(
            String username,
            String email,
            String fullName,
            String password
    ) {
    }

    public record LoginRequest(
            String username,
            String password
    ) {
    }

    public record UpdateProfileRequest(
            String fullName,
            String email,
            String currency
    ) {
    }

    public record ChangePasswordRequest(
            String currentPassword,
            String newPassword
    ) {
    }

    public record UserProfileResponse(
            Long id,
            String username,
            String email,
            String fullName,
            String currency,
            LocalDateTime createdAt,
            long transactionCount,
            long budgetCount,
            long savingsGoalCount
    ) {
    }
}
