import { eq, and, gte, lte, like, desc, asc, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  products,
  InsertProduct,
  Product,
  cartItems,
  InsertCartItem,
  CartItem,
  orders,
  InsertOrder,
  Order,
  coupons,
  InsertCoupon,
  Coupon,
  reviews,
  InsertReview,
  Review,
  favorites,
  InsertFavorite,
  userAddresses,
  InsertUserAddress,
  UserAddress,
  notifications,
  InsertNotification,
  Notification,
  pushSubscriptions,
  InsertPushSubscription,
  notificationPreferences,
  InsertNotificationPreference,
  roles,
  InsertRole,
  Role,
  permissions,
  InsertPermission,
  Permission,
  rolePermissions,
  InsertRolePermission,
  userRoles,
  InsertUserRole,
  auditLogs,
  InsertAuditLog,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ============ PRODUCTS ============

export async function getAllProducts(limit = 50, offset = 0) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(products).limit(limit).offset(offset);
}

export async function getProductById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function searchProducts(query: string, limit = 50) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(products)
    .where(like(products.name, `%${query}%`))
    .limit(limit);
}

export async function getProductsByCategory(category: string, limit = 50) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(products).where(eq(products.category, category)).limit(limit);
}

export async function filterProducts(
  minPrice?: number,
  maxPrice?: number,
  category?: string,
  sortBy: "price" | "rating" | "newest" = "newest"
) {
  const db = await getDb();
  if (!db) return [];

  const conditions: any[] = [];

  if (minPrice !== undefined) conditions.push(gte(products.price, minPrice.toString()));
  if (maxPrice !== undefined) conditions.push(lte(products.price, maxPrice.toString()));
  if (category) conditions.push(eq(products.category, category));

  let query = db.select().from(products);

  if (conditions.length > 0) {
    query = query.where(and(...conditions)) as any;
  }

  switch (sortBy) {
    case "price":
      return (query as any).orderBy(asc(products.price));
    case "rating":
      return (query as any).orderBy(desc(products.rating));
    case "newest":
    default:
      return (query as any).orderBy(desc(products.createdAt));
  }
}

export async function createProduct(data: InsertProduct) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(products).values(data);
  return result[0]?.insertId || 0;
}

export async function updateProduct(id: number, data: Partial<InsertProduct>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(products).set(data).where(eq(products.id, id));
}

export async function deleteProduct(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(products).where(eq(products.id, id));
}

// ============ CART ============

export async function getCartItems(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(cartItems).where(eq(cartItems.userId, userId));
}

export async function addToCart(data: InsertCartItem) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(cartItems).values(data);
  return result[0]?.insertId || 0;
}

export async function updateCartItem(id: number, quantity: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(cartItems).set({ quantity }).where(eq(cartItems.id, id));
}

export async function removeFromCart(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(cartItems).where(eq(cartItems.id, id));
}

export async function clearCart(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(cartItems).where(eq(cartItems.userId, userId));
}

// ============ ORDERS ============

export async function getUserOrders(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
}

export async function getOrderById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createOrder(data: InsertOrder) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(orders).values(data);
  return result[0]?.insertId || 0;
}

export async function updateOrderStatus(id: number, status: string, paymentStatus?: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const updateData: any = { status };
  if (paymentStatus) updateData.paymentStatus = paymentStatus;
  await db.update(orders).set(updateData).where(eq(orders.id, id));
}

export async function getAllOrders(limit = 100, offset = 0) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(orders).orderBy(desc(orders.createdAt)).limit(limit).offset(offset);
}

// ============ COUPONS ============

export async function getCouponByCode(code: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(coupons).where(eq(coupons.code, code)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function validateCoupon(code: string, orderAmount: number) {
  const coupon = await getCouponByCode(code);
  if (!coupon) return { valid: false, message: "كوبون غير صحيح" };
  if (!coupon.isActive) return { valid: false, message: "الكوبون غير نشط" };
  if (coupon.expiryDate && new Date() > coupon.expiryDate) {
    return { valid: false, message: "انتهت صلاحية الكوبون" };
  }
  if (coupon.usageLimit && (coupon.usageCount ?? 0) >= coupon.usageLimit) {
    return { valid: false, message: "تم استنفاد حد الاستخدام" };
  }
  if (coupon.minOrderAmount && orderAmount < parseFloat(coupon.minOrderAmount.toString())) {
    return { valid: false, message: `الحد الأدنى للطلب: ${coupon.minOrderAmount}` };
  }
  return { valid: true, coupon };
}

export async function getAllCoupons(limit = 50, offset = 0) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(coupons).limit(limit).offset(offset).orderBy(desc(coupons.createdAt));
}

export async function createCoupon(data: InsertCoupon) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(coupons).values(data);
  return result[0]?.insertId || 0;
}

export async function updateCoupon(id: number, data: Partial<InsertCoupon>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(coupons).set(data).where(eq(coupons.id, id));
}

export async function incrementCouponUsage(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const coupon = await db.select().from(coupons).where(eq(coupons.id, id)).limit(1);
  if (coupon && coupon.length > 0 && coupon[0]) {
    const currentCount = (coupon[0].usageCount ?? 0) as number;
    await db
      .update(coupons)
      .set({ usageCount: currentCount + 1 })
      .where(eq(coupons.id, id));
  }
}

// ============ REVIEWS ============

export async function getProductReviews(productId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(reviews).where(eq(reviews.productId, productId)).orderBy(desc(reviews.createdAt));
}

export async function createReview(data: InsertReview) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(reviews).values(data);
  return result[0]?.insertId || 0;
}

// ============ FAVORITES ============

export async function getUserFavorites(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(favorites).where(eq(favorites.userId, userId));
}

export async function addToFavorites(userId: number, productId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(favorites).values({ userId, productId });
  return result[0]?.insertId || 0;
}

export async function removeFromFavorites(userId: number, productId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(favorites).where(and(eq(favorites.userId, userId), eq(favorites.productId, productId)));
}

// ============ USER ADDRESSES ============

export async function getUserAddresses(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(userAddresses).where(eq(userAddresses.userId, userId));
}

export async function createUserAddress(data: InsertUserAddress) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(userAddresses).values(data);
  return result[0]?.insertId || 0;
}

export async function updateUserAddress(id: number, data: Partial<InsertUserAddress>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(userAddresses).set(data).where(eq(userAddresses.id, id));
}

export async function deleteUserAddress(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(userAddresses).where(eq(userAddresses.id, id));
}

// ============ ADMIN FUNCTIONS ============

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAllUsers(limit = 50, offset = 0) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(users).limit(limit).offset(offset);
}

export async function deleteUser(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(users).where(eq(users.id, id));
}

export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function createUser(data: InsertUser) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const result = await db.insert(users).values(data);
  const userId = (result as any).insertId || result[0];
  
  if (!userId) throw new Error('Failed to create user');
  
  const user = await getUserById(userId);
  if (!user) throw new Error('Failed to retrieve created user');
  
  return user;
}


// ============ NOTIFICATIONS ============

export async function getUserNotifications(userId: number, limit = 50, offset = 0) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function getUnreadNotificationsCount(userId: number) {
  const db = await getDb();
  if (!db) return 0;
  const result = await db
    .select()
    .from(notifications)
    .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
  return result.length;
}

export async function createNotification(data: InsertNotification) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(notifications).values(data);
  return result[0]?.insertId || 0;
}

export async function markNotificationAsRead(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .update(notifications)
    .set({ isRead: true, readAt: new Date() })
    .where(eq(notifications.id, id));
}

export async function markAllNotificationsAsRead(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .update(notifications)
    .set({ isRead: true, readAt: new Date() })
    .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
}

export async function deleteNotification(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(notifications).where(eq(notifications.id, id));
}

export async function deleteAllUserNotifications(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(notifications).where(eq(notifications.userId, userId));
}

// ============ PUSH SUBSCRIPTIONS ============

export async function subscribeToPushNotifications(data: InsertPushSubscription) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(pushSubscriptions).values(data);
  return result[0]?.insertId || 0;
}

export async function getUserPushSubscriptions(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId));
}

export async function unsubscribeFromPushNotifications(userId: number, endpoint: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .delete(pushSubscriptions)
    .where(and(eq(pushSubscriptions.userId, userId), eq(pushSubscriptions.endpoint, endpoint)));
}

// ============ NOTIFICATION PREFERENCES ============

export async function getNotificationPreferences(userId: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db
    .select()
    .from(notificationPreferences)
    .where(eq(notificationPreferences.userId, userId))
    .limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function createNotificationPreferences(data: InsertNotificationPreference) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(notificationPreferences).values(data);
  return result[0]?.insertId || 0;
}

export async function updateNotificationPreferences(userId: number, data: Partial<InsertNotificationPreference>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .update(notificationPreferences)
    .set(data)
    .where(eq(notificationPreferences.userId, userId));
}


// ============ ROLES ============

export async function getAllRoles() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(roles).orderBy(asc(roles.name));
}

export async function getRoleById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(roles).where(eq(roles.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function getRoleByName(name: string) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(roles).where(eq(roles.name, name)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function createRole(data: InsertRole) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(roles).values(data);
  return result[0]?.insertId || 0;
}

export async function updateRole(id: number, data: Partial<InsertRole>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(roles).set(data).where(eq(roles.id, id));
}

export async function deleteRole(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  // Check if role is system role
  const role = await getRoleById(id);
  if (role?.isSystem) throw new Error("Cannot delete system role");
  await db.delete(roles).where(eq(roles.id, id));
}

// ============ PERMISSIONS ============

export async function getAllPermissions() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(permissions).orderBy(asc(permissions.resource), asc(permissions.action));
}

export async function getPermissionById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(permissions).where(eq(permissions.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function createPermission(data: InsertPermission) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(permissions).values(data);
  return result[0]?.insertId || 0;
}

export async function deletePermission(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(permissions).where(eq(permissions.id, id));
}

// ============ ROLE PERMISSIONS ============

export async function getRolePermissions(roleId: number) {
  const db = await getDb();
  if (!db) return [];
  const rolePerms = await db
    .select()
    .from(rolePermissions)
    .where(eq(rolePermissions.roleId, roleId));
  
  const permIds = rolePerms.map((rp) => rp.permissionId);
  if (permIds.length === 0) return [];
  
  return db.select().from(permissions).where(inArray(permissions.id, permIds));
}

export async function addPermissionToRole(roleId: number, permissionId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(rolePermissions).values({ roleId, permissionId });
  return result[0]?.insertId || 0;
}

export async function removePermissionFromRole(roleId: number, permissionId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db
    .delete(rolePermissions)
    .where(and(eq(rolePermissions.roleId, roleId), eq(rolePermissions.permissionId, permissionId)));
}

// ============ USER ROLES ============

export async function getUserRoles(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const userRolesData = await db.select().from(userRoles).where(eq(userRoles.userId, userId));
  
  const roleIds = userRolesData.map((ur) => ur.roleId);
  if (roleIds.length === 0) return [];
  
  return db.select().from(roles).where(inArray(roles.id, roleIds));
}

export async function getUserPermissions(userId: number) {
  const db = await getDb();
  if (!db) return [];
  
  // Get all roles for user
  const userRolesData = await db.select().from(userRoles).where(eq(userRoles.userId, userId));
  const roleIds = userRolesData.map((ur) => ur.roleId);
  
  if (roleIds.length === 0) return [];
  
  // Get all permissions for those roles
  const rolePermsData = await db
    .select()
    .from(rolePermissions)
    .where(inArray(rolePermissions.roleId, roleIds));
  
  const permIds = rolePermsData.map((rp) => rp.permissionId);
  if (permIds.length === 0) return [];
  
  return db.select().from(permissions).where(inArray(permissions.id, permIds));
}

export async function hasPermission(userId: number, resource: string, action: string) {
  const permissions = await getUserPermissions(userId);
  return permissions.some((p: any) => p.resource === resource && p.action === action);
}

export async function assignRoleToUser(userId: number, roleId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(userRoles).values({ userId, roleId });
  return result[0]?.insertId || 0;
}

export async function removeRoleFromUser(userId: number, roleId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(userRoles).where(and(eq(userRoles.userId, userId), eq(userRoles.roleId, roleId)));
}

// ============ AUDIT LOGS ============

export async function createAuditLog(data: InsertAuditLog) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(auditLogs).values(data);
  return result[0]?.insertId || 0;
}

export async function getAuditLogs(limit = 100, offset = 0) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function getUserAuditLogs(userId: number, limit = 50, offset = 0) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.userId, userId))
    .orderBy(desc(auditLogs.createdAt))
    .limit(limit)
    .offset(offset);
}
