import * as db from "../db";

/**
 * Check if user has a specific permission
 */
export async function checkPermission(userId: number, resource: string, action: string) {
  try {
    return await db.hasPermission(userId, resource, action);
  } catch (error) {
    console.error("[AuthMiddleware] Permission check failed:", error);
    return false;
  }
}

/**
 * Check if user has any of the specified roles
 */
export async function checkRole(userId: number, roleNames: string[]) {
  try {
    const userRoles = await db.getUserRoles(userId);
    return userRoles.some((role: any) => roleNames.includes(role.name));
  } catch (error) {
    console.error("[AuthMiddleware] Role check failed:", error);
    return false;
  }
}

/**
 * Check if user is admin
 */
export async function isAdmin(userId: number) {
  return checkRole(userId, ["admin", "super_admin"]);
}

/**
 * Check if user is moderator
 */
export async function isModerator(userId: number) {
  return checkRole(userId, ["moderator", "admin", "super_admin"]);
}

/**
 * Get user's permissions
 */
export async function getUserPermissions(userId: number) {
  try {
    return await db.getUserPermissions(userId);
  } catch (error) {
    console.error("[AuthMiddleware] Failed to get user permissions:", error);
    return [];
  }
}

/**
 * Get user's roles
 */
export async function getUserRoles(userId: number) {
  try {
    return await db.getUserRoles(userId);
  } catch (error) {
    console.error("[AuthMiddleware] Failed to get user roles:", error);
    return [];
  }
}

/**
 * Log audit action
 */
export async function logAuditAction(
  userId: number,
  action: string,
  resource: string,
  resourceId?: number,
  changes?: Record<string, any>,
  ipAddress?: string,
  userAgent?: string
) {
  try {
    await db.createAuditLog({
      userId,
      action,
      resource,
      resourceId,
      changes: changes ? JSON.stringify(changes) : undefined,
      ipAddress,
      userAgent,
    } as any);
  } catch (error) {
    console.error("[AuthMiddleware] Failed to log audit action:", error);
  }
}

export const authMiddleware = {
  checkPermission,
  checkRole,
  isAdmin,
  isModerator,
  getUserPermissions,
  getUserRoles,
  logAuditAction,
};
