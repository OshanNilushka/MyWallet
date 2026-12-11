package com.example.mywallet.security;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.security.spec.InvalidKeySpecException;
import java.util.Base64;

/**
 * Cryptographic password hashing utility.
 * Uses PBKDF2WithHmacSHA256 (65,536 iterations, 256-bit key) for all new passwords,
 * with automatic backward-compatible verification for legacy SHA-256 hashes.
 */
public final class HashUtils {

    private static final String PBKDF2_PREFIX = "pbkdf2_sha256$";
    private static final String PBKDF2_ALGORITHM = "PBKDF2WithHmacSHA256";
    private static final int PBKDF2_ITERATIONS = 65_536;
    private static final int PBKDF2_KEY_LENGTH = 256;
    private static final int SALT_BYTES = 16;

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private HashUtils() {
    }

    /** Generate a cryptographically secure random Base64 salt. */
    public static String generateSalt() {
        byte[] saltBytes = new byte[SALT_BYTES];
        SECURE_RANDOM.nextBytes(saltBytes);
        return Base64.getEncoder().encodeToString(saltBytes);
    }

    /** Hash password using PBKDF2-HMAC-SHA256 with the supplied salt. */
    public static String hashPassword(String password, String salt) {
        try {
            byte[] saltBytes = salt.getBytes(StandardCharsets.UTF_8);
            PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), saltBytes, PBKDF2_ITERATIONS, PBKDF2_KEY_LENGTH);
            SecretKeyFactory factory = SecretKeyFactory.getInstance(PBKDF2_ALGORITHM);
            byte[] derived = factory.generateSecret(spec).getEncoded();
            spec.clearPassword();
            return PBKDF2_PREFIX + PBKDF2_ITERATIONS + "$" + Base64.getEncoder().encodeToString(derived);
        } catch (NoSuchAlgorithmException | InvalidKeySpecException e) {
            throw new IllegalStateException("PBKDF2 password hashing failed", e);
        }
    }

    /** Returns true if the stored hash uses the modern PBKDF2 format. */
    public static boolean isModernHash(String storedHash) {
        return storedHash != null && storedHash.startsWith(PBKDF2_PREFIX);
    }

    /**
     * Constant-time password verification supporting:
     * 1) Modern PBKDF2WithHmacSHA256 hashes
     * 2) Legacy salted SHA-256 hashes
     * 3) Legacy unsalted SHA-256 hashes
     */
    public static boolean verifyPassword(String rawPassword, String storedHash, String salt) {
        if (rawPassword == null || storedHash == null) {
            return false;
        }
        if (isModernHash(storedHash)) {
            if (salt == null || salt.isBlank()) {
                return false;
            }
            String[] parts = storedHash.split("\\$");
            if (parts.length != 3) {
                return false;
            }
            try {
                int iterations = Integer.parseInt(parts[1]);
                byte[] expected = Base64.getDecoder().decode(parts[2]);
                PBEKeySpec spec = new PBEKeySpec(
                        rawPassword.toCharArray(),
                        salt.getBytes(StandardCharsets.UTF_8),
                        iterations,
                        expected.length * 8
                );
                SecretKeyFactory factory = SecretKeyFactory.getInstance(PBKDF2_ALGORITHM);
                byte[] actual = factory.generateSecret(spec).getEncoded();
                spec.clearPassword();
                return MessageDigest.isEqual(expected, actual);
            } catch (Exception e) {
                return false;
            }
        }

        // Legacy fallback verification
        String computed = (salt == null || salt.isBlank())
                ? hashPasswordLegacy(rawPassword)
                : hashPasswordSaltedSha256Legacy(rawPassword, salt);
        return MessageDigest.isEqual(
                computed.getBytes(StandardCharsets.UTF_8),
                storedHash.getBytes(StandardCharsets.UTF_8)
        );
    }

    /** Legacy salted SHA-256 for transparent migration of existing accounts. */
    public static String hashPasswordSaltedSha256Legacy(String password, String salt) {
        return sha256Hex(password + salt);
    }

    /** Legacy unsalted SHA-256 for transparent migration of oldest accounts. */
    public static String hashPasswordLegacy(String password) {
        return sha256Hex(password);
    }

    private static String sha256Hex(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            StringBuilder hexString = new StringBuilder(hash.length * 2);
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) {
                    hexString.append('0');
                }
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 algorithm not found", e);
        }
    }
}
