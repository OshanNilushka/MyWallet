package com.example.mywallet;

import com.example.mywallet.security.HashUtils;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class HashUtilsTest {

    @Test
    void hashesAndVerifiesModernPbkdf2Password() {
        String salt = HashUtils.generateSalt();
        String hash = HashUtils.hashPassword("SecretPass123!", salt);

        assertTrue(HashUtils.isModernHash(hash));
        assertTrue(HashUtils.verifyPassword("SecretPass123!", hash, salt));
        assertFalse(HashUtils.verifyPassword("WrongPass", hash, salt));
    }

    @Test
    void verifiesLegacySaltedAndUnsaltedHashesForMigration() {
        String salt = "legacySaltValue";
        String legacySalted = HashUtils.hashPasswordSaltedSha256Legacy("OldPass123", salt);
        assertFalse(HashUtils.isModernHash(legacySalted));
        assertTrue(HashUtils.verifyPassword("OldPass123", legacySalted, salt));
        assertFalse(HashUtils.verifyPassword("Nope", legacySalted, salt));

        String legacyUnsalted = HashUtils.hashPasswordLegacy("AncientPass");
        assertFalse(HashUtils.isModernHash(legacyUnsalted));
        assertTrue(HashUtils.verifyPassword("AncientPass", legacyUnsalted, null));
    }
}
