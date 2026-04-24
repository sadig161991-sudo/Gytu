import bcrypt from 'bcryptjs';

/**
 * Password Service
 * Handles password hashing and verification using bcrypt
 */

const SALT_ROUNDS = 10;

/**
 * Hash a password using bcrypt
 * @param password - Plain text password
 * @returns Hashed password
 */
export async function hashPassword(password: string): Promise<string> {
  try {
    const salt = await bcrypt.genSalt(SALT_ROUNDS);
    const hashedPassword = await bcrypt.hash(password, salt);
    return hashedPassword;
  } catch (error) {
    console.error('Error hashing password:', error);
    throw new Error('Failed to hash password');
  }
}

/**
 * Verify a password against a hash
 * @param password - Plain text password to verify
 * @param hash - Hashed password from database
 * @returns True if password matches, false otherwise
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    const isMatch = await bcrypt.compare(password, hash);
    return isMatch;
  } catch (error) {
    console.error('Error verifying password:', error);
    throw new Error('Failed to verify password');
  }
}

/**
 * Check if a password hash needs to be updated (rehashed with new salt rounds)
 * @param hash - Current password hash
 * @returns True if hash should be updated
 */
export async function shouldUpdateHash(hash: string): Promise<boolean> {
  try {
    // Extract the cost factor from the hash (bcrypt format: $2a$10$...)
    const parts = hash.split('$');
    if (parts.length < 4) return false;
    
    const currentRounds = parseInt(parts[2], 10);
    return currentRounds < SALT_ROUNDS;
  } catch (error) {
    console.error('Error checking hash age:', error);
    return false;
  }
}
