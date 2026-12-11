package com.example.mywallet.service;

import com.example.mywallet.dto.AuthDtos.*;
import com.example.mywallet.exception.ApiException;
import com.example.mywallet.model.User;
import com.example.mywallet.repository.BudgetRepository;
import com.example.mywallet.repository.SavingsGoalRepository;
import com.example.mywallet.repository.TransactionRepository;
import com.example.mywallet.repository.UserRepository;
import com.example.mywallet.security.HashUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class AuthService {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern USERNAME_PATTERN = Pattern.compile("^[A-Za-z0-9_.-]{3,50}$");
    private static final Set<String> ALLOWED_CURRENCIES = Set.of("Rs.", "LKR", "$", "€", "£", "₹");

    private final UserRepository userRepository;
    private final TransactionRepository transactionRepository;
    private final BudgetRepository budgetRepository;
    private final SavingsGoalRepository savingsGoalRepository;

    @Transactional
    public UserProfileResponse register(RegisterRequest request) {
        if (request == null) {
            throw ApiException.badRequest("Registration payload is required.");
        }
        String username = request.username() != null ? request.username().trim() : "";
        String email = request.email() != null ? request.email().trim().toLowerCase() : "";
        String fullName = request.fullName() != null ? request.fullName().trim() : null;
        String password = request.password();

        if (!USERNAME_PATTERN.matcher(username).matches()) {
            throw ApiException.badRequest("Username must be 3-50 characters (letters, numbers, ., _, - only).");
        }
        if (!EMAIL_PATTERN.matcher(email).matches()) {
            throw ApiException.badRequest("Please provide a valid email address.");
        }
        if (password == null || password.length() < 6) {
            throw ApiException.badRequest("Password must be at least 6 characters long.");
        }
        if (fullName != null && fullName.length() > 100) {
            throw ApiException.badRequest("Full name cannot exceed 100 characters.");
        }

        if (userRepository.findByUsernameIgnoreCase(username).isPresent()) {
            throw ApiException.conflict("Username is already taken.");
        }
        if (userRepository.findByEmailIgnoreCase(email).isPresent()) {
            throw ApiException.conflict("Email is already registered.");
        }

        User user = new User();
        user.setUsername(username);
        user.setEmail(email);
        user.setFullName((fullName != null && !fullName.isBlank()) ? fullName : username);
        user.setCurrency("Rs.");

        String salt = HashUtils.generateSalt();
        user.setSalt(salt);
        user.setPassword(HashUtils.hashPassword(password, salt));

        User saved = userRepository.save(user);
        return toProfile(saved);
    }

    @Transactional
    public UserProfileResponse authenticate(LoginRequest request) {
        if (request == null) {
            throw ApiException.badRequest("Login credentials are required.");
        }
        String loginInput = request.username() != null ? request.username().trim() : "";
        String password = request.password();

        if (loginInput.isEmpty() || password == null || password.isEmpty()) {
            throw ApiException.badRequest("Username/Email and Password are required.");
        }

        Optional<User> userOpt = userRepository.findByUsernameIgnoreCase(loginInput);
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByEmailIgnoreCase(loginInput);
        }

        User user = userOpt.orElseThrow(() -> ApiException.unauthorized("Invalid username/email or password."));

        if (!HashUtils.verifyPassword(password, user.getPassword(), user.getSalt())) {
            throw ApiException.unauthorized("Invalid username/email or password.");
        }

        // Transparently upgrade legacy SHA-256 hashes to PBKDF2-HMAC-SHA256
        if (!HashUtils.isModernHash(user.getPassword())) {
            String newSalt = HashUtils.generateSalt();
            user.setSalt(newSalt);
            user.setPassword(HashUtils.hashPassword(password, newSalt));
            userRepository.save(user);
        }

        return toProfile(user);
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> ApiException.unauthorized("User account not found."));
        return toProfile(user);
    }

    @Transactional
    public UserProfileResponse updateProfile(String username, UpdateProfileRequest request) {
        if (request == null) {
            throw ApiException.badRequest("Profile update data is required.");
        }
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> ApiException.notFound("User account not found."));

        if (request.fullName() != null) {
            String trimmedName = request.fullName().trim();
            if (trimmedName.isEmpty()) {
                throw ApiException.badRequest("Display name cannot be empty.");
            }
            if (trimmedName.length() > 100) {
                throw ApiException.badRequest("Display name cannot exceed 100 characters.");
            }
            user.setFullName(trimmedName);
        }

        if (request.email() != null) {
            String trimmedEmail = request.email().trim().toLowerCase();
            if (!EMAIL_PATTERN.matcher(trimmedEmail).matches()) {
                throw ApiException.badRequest("Please provide a valid email address.");
            }
            Optional<User> existing = userRepository.findByEmailIgnoreCase(trimmedEmail);
            if (existing.isPresent() && !existing.get().getId().equals(user.getId())) {
                throw ApiException.conflict("Email is already in use by another account.");
            }
            user.setEmail(trimmedEmail);
        }

        if (request.currency() != null && !request.currency().isBlank()) {
            String currency = request.currency().trim();
            if (!ALLOWED_CURRENCIES.contains(currency)) {
                throw ApiException.badRequest("Unsupported currency selection.");
            }
            user.setCurrency(currency);
        }

        return toProfile(userRepository.save(user));
    }

    @Transactional
    public void changePassword(String username, ChangePasswordRequest request) {
        if (request == null) {
            throw ApiException.badRequest("Password change request is required.");
        }
        String currentPassword = request.currentPassword();
        String newPassword = request.newPassword();

        if (currentPassword == null || currentPassword.isEmpty()) {
            throw ApiException.badRequest("Current password is required.");
        }
        if (newPassword == null || newPassword.length() < 6) {
            throw ApiException.badRequest("New password must be at least 6 characters long.");
        }
        if (newPassword.equals(currentPassword)) {
            throw ApiException.badRequest("New password must be different from your current password.");
        }

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> ApiException.notFound("User account not found."));

        if (!HashUtils.verifyPassword(currentPassword, user.getPassword(), user.getSalt())) {
            throw ApiException.badRequest("Current password is incorrect.");
        }

        String newSalt = HashUtils.generateSalt();
        user.setSalt(newSalt);
        user.setPassword(HashUtils.hashPassword(newPassword, newSalt));
        userRepository.save(user);
    }

    private UserProfileResponse toProfile(User user) {
        String displayName = (user.getFullName() != null && !user.getFullName().isBlank())
                ? user.getFullName()
                : user.getUsername();
        String currency = (user.getCurrency() != null && !user.getCurrency().isBlank())
                ? user.getCurrency()
                : "Rs.";

        return new UserProfileResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                displayName,
                currency,
                user.getCreatedAt(),
                transactionRepository.countByUsername(user.getUsername()),
                budgetRepository.countByUsername(user.getUsername()),
                savingsGoalRepository.countByUsername(user.getUsername())
        );
    }
}
