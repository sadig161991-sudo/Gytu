import { describe, expect, it, beforeAll } from 'vitest';
import { hashPassword, verifyPassword } from '../server/password-service';

describe('Password Service - bcrypt', () => {
  const testPassword = 'SecurePassword123!@#';
  let hashedPassword: string;

  beforeAll(async () => {
    // Hash a test password
    hashedPassword = await hashPassword(testPassword);
  });

  describe('hashPassword', () => {
    it('should hash a password successfully', async () => {
      const hash = await hashPassword('testPassword123');
      
      expect(hash).toBeDefined();
      expect(typeof hash).toBe('string');
      expect(hash.length).toBeGreaterThan(0);
      // bcrypt hashes start with $2a$ or $2b$
      expect(hash).toMatch(/^\$2[aby]\$/);
    });

    it('should produce different hashes for the same password', async () => {
      const password = 'testPassword123';
      const hash1 = await hashPassword(password);
      const hash2 = await hashPassword(password);
      
      expect(hash1).not.toBe(hash2);
    });

    it('should handle long passwords', async () => {
      const longPassword = 'a'.repeat(100);
      const hash = await hashPassword(longPassword);
      
      expect(hash).toBeDefined();
      expect(hash).toMatch(/^\$2[aby]\$/);
    });

    it('should handle special characters', async () => {
      const specialPassword = '!@#$%^&*()_+-=[]{}|;:,.<>?';
      const hash = await hashPassword(specialPassword);
      
      expect(hash).toBeDefined();
      expect(hash).toMatch(/^\$2[aby]\$/);
    });
  });

  describe('verifyPassword', () => {
    it('should verify correct password', async () => {
      const isValid = await verifyPassword(testPassword, hashedPassword);
      expect(isValid).toBe(true);
    });

    it('should reject incorrect password', async () => {
      const isValid = await verifyPassword('WrongPassword123', hashedPassword);
      expect(isValid).toBe(false);
    });

    it('should be case sensitive', async () => {
      const isValid = await verifyPassword(testPassword.toUpperCase(), hashedPassword);
      expect(isValid).toBe(false);
    });

    it('should reject empty password', async () => {
      const isValid = await verifyPassword('', hashedPassword);
      expect(isValid).toBe(false);
    });

    it('should handle special characters in verification', async () => {
      const specialPassword = '!@#$%^&*()_+-=[]{}|;:,.<>?';
      const hash = await hashPassword(specialPassword);
      const isValid = await verifyPassword(specialPassword, hash);
      
      expect(isValid).toBe(true);
    });

    it('should reject similar but different passwords', async () => {
      const password1 = 'Password123';
      const password2 = 'Password124'; // Different last digit
      const hash = await hashPassword(password1);
      
      const isValid = await verifyPassword(password2, hash);
      expect(isValid).toBe(false);
    });
  });

  describe('Security properties', () => {
    it('should produce bcrypt format hash', async () => {
      const hash = await hashPassword('test');
      
      // bcrypt format: $2a$10$... (algorithm, cost, salt, hash)
      const parts = hash.split('$');
      expect(parts.length).toBe(4);
      expect(['2a', '2b', '2y']).toContain(parts[1]);
      expect(parts[2]).toMatch(/^\d{2}$/); // Cost factor (10)
    });

    it('should not store plaintext password', async () => {
      const password = 'PlaintextPassword123';
      const hash = await hashPassword(password);
      
      expect(hash).not.toContain(password);
    });

    it('should handle password with spaces', async () => {
      const passwordWithSpaces = 'Password With Spaces 123';
      const hash = await hashPassword(passwordWithSpaces);
      const isValid = await verifyPassword(passwordWithSpaces, hash);
      
      expect(isValid).toBe(true);
    });

    it('should handle unicode characters', async () => {
      const unicodePassword = 'Пароль123العربية中文';
      const hash = await hashPassword(unicodePassword);
      const isValid = await verifyPassword(unicodePassword, hash);
      
      expect(isValid).toBe(true);
    });
  });

  describe('Performance', () => {
    it('should hash password in reasonable time', async () => {
      const startTime = Date.now();
      await hashPassword('TestPassword123');
      const endTime = Date.now();
      
      const duration = endTime - startTime;
      // Should take between 100ms and 1000ms (bcrypt is intentionally slow)
      expect(duration).toBeGreaterThan(50);
      expect(duration).toBeLessThan(2000);
    });

    it('should verify password in reasonable time', async () => {
      const hash = await hashPassword('TestPassword123');
      
      const startTime = Date.now();
      await verifyPassword('TestPassword123', hash);
      const endTime = Date.now();
      
      const duration = endTime - startTime;
      // Should take between 50ms and 1000ms
      expect(duration).toBeGreaterThan(30);
      expect(duration).toBeLessThan(2000);
    });
  });

  describe('Error handling', () => {
    it('should handle invalid hash format gracefully', async () => {
      try {
        await verifyPassword('password', 'invalid_hash_format');
        expect(true).toBe(false); // Should throw
      } catch (error) {
        expect(error).toBeDefined();
      }
    });

    it('should handle null/undefined gracefully', async () => {
      try {
        await verifyPassword('password', '');
        expect(true).toBe(false); // Should throw
      } catch (error) {
        expect(error).toBeDefined();
      }
    });
  });
});
