import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { notificationService } from "./notification-service";
import { authMiddleware } from "./middleware/auth-middleware";
import { hashPassword, verifyPassword } from "./password-service";

// Re-export for use in other modules
export { hashPassword, verifyPassword };

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    
    register: publicProcedure
      .input(z.object({
        name: z.string(),
        email: z.string().email(),
        password: z.string().min(6),
      }))
      .mutation(async ({ input }) => {
        try {
          // Check if user already exists
          const existingUser = await db.getUserByEmail(input.email);
          if (existingUser) {
            throw new Error('User with this email already exists');
          }
          
          // Hash the password
          const hashedPassword = await hashPassword(input.password);
          
          const user = await db.createUser({
            name: input.name,
            email: input.email,
            password: hashedPassword,
            loginMethod: 'email',
            openId: `email_${input.email}_${Date.now()}`, // Generate unique openId
          });
          return {
            success: true,
            user: {
              id: user.id,
              name: user.name,
              email: user.email,
            },
          };
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to register user';
          throw new Error(errorMessage);
        }
      }),
    
    login: publicProcedure
      .input(z.object({
        email: z.string().email(),
        password: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        try {
          const user = await db.getUserByEmail(input.email);
          if (!user) {
            throw new Error('Invalid email or password');
          }
          
          // Verify password using bcrypt
          if (!user.password) {
            throw new Error('Invalid email or password');
          }
          
          const isPasswordValid = await verifyPassword(input.password, user.password);
          if (!isPasswordValid) {
            throw new Error('Invalid email or password');
          }
          
          return {
            success: true,
            user: {
              id: user.id,
              name: user.name,
              email: user.email,
            },
          };
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Failed to login';
          throw new Error(errorMessage);
        }
      }),
    
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Products
  products: router({
    list: publicProcedure
      .input(z.object({ limit: z.number().default(50), offset: z.number().default(0) }).optional())
      .query(({ input }) => db.getAllProducts(input?.limit, input?.offset)),

    getById: publicProcedure
      .input(z.number())
      .query(({ input }) => db.getProductById(input)),

    search: publicProcedure
      .input(z.string())
      .query(({ input }) => db.searchProducts(input)),

    getByCategory: publicProcedure
      .input(z.string())
      .query(({ input }) => db.getProductsByCategory(input)),

    filter: publicProcedure
      .input(z.object({
        minPrice: z.number().optional(),
        maxPrice: z.number().optional(),
        category: z.string().optional(),
        sortBy: z.enum(["price", "rating", "newest"]).default("newest"),
      }))
      .query(({ input }) => db.filterProducts(input.minPrice, input.maxPrice, input.category, input.sortBy)),

    create: protectedProcedure
      .input(z.object({
        name: z.string(),
        description: z.string().optional(),
        price: z.number(),
        originalPrice: z.number().optional(),
        category: z.string(),
        image: z.string().optional(),
        images: z.string().optional(),
        stock: z.number().default(0),
      }))
      .mutation(({ input }) => db.createProduct(input as any)),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        data: z.object({
          name: z.string().optional(),
          description: z.string().optional(),
          price: z.number().optional(),
          stock: z.number().optional(),
        }),
      }))
      .mutation(({ input }) => db.updateProduct(input.id, input.data as any)),

    delete: protectedProcedure
      .input(z.number())
      .mutation(({ input }) => db.deleteProduct(input)),
  }),

  // Cart
  cart: router({
    getItems: protectedProcedure
      .query(({ ctx }) => db.getCartItems(ctx.user.id)),

    addItem: protectedProcedure
      .input(z.object({
        productId: z.number(),
        quantity: z.number().default(1),
        selectedOptions: z.string().optional(),
      }))
      .mutation(({ ctx, input }) => db.addToCart({
        userId: ctx.user.id,
        ...input,
      } as any)),

    updateItem: protectedProcedure
      .input(z.object({
        id: z.number(),
        quantity: z.number(),
      }))
      .mutation(({ input }) => db.updateCartItem(input.id, input.quantity)),

    removeItem: protectedProcedure
      .input(z.number())
      .mutation(({ input }) => db.removeFromCart(input)),

    clear: protectedProcedure
      .mutation(({ ctx }) => db.clearCart(ctx.user.id)),
  }),

  // Orders
  orders: router({
    list: protectedProcedure
      .query(({ ctx }) => db.getUserOrders(ctx.user.id)),

    getById: protectedProcedure
      .input(z.number())
      .query(({ input }) => db.getOrderById(input)),

    create: protectedProcedure
      .input(z.object({
        orderNumber: z.string(),
        totalAmount: z.number(),
        discountAmount: z.number().default(0),
        taxAmount: z.number().default(0),
        shippingAddress: z.string(),
        paymentMethod: z.string(),
        items: z.string(),
      }))
      .mutation(({ ctx, input }) => db.createOrder({
        userId: ctx.user.id,
        ...input,
      } as any)),

    updateStatus: protectedProcedure
      .input(z.object({
        id: z.number(),
        status: z.string(),
        paymentStatus: z.string().optional(),
      }))
      .mutation(({ input }) => db.updateOrderStatus(input.id, input.status, input.paymentStatus)),

    getAllOrders: protectedProcedure
      .input(z.object({ limit: z.number().default(100), offset: z.number().default(0) }).optional())
      .query(({ input }) => db.getAllOrders(input?.limit, input?.offset)),
  }),

  // Coupons
  coupons: router({
    getAllCoupons: publicProcedure
      .query(() => db.getAllCoupons()),

    validate: publicProcedure
      .input(z.object({
        code: z.string(),
        orderAmount: z.number(),
      }))
      .query(({ input }) => db.validateCoupon(input.code, input.orderAmount)),

    create: protectedProcedure
      .input(z.object({
        code: z.string(),
        description: z.string().optional(),
        discountType: z.enum(["percentage", "fixed"]),
        discountValue: z.number(),
        maxDiscount: z.number().optional(),
        minOrderAmount: z.number().optional(),
        usageLimit: z.number().optional(),
        expiryDate: z.string().optional(),
      }))
      .mutation(({ input }) => db.createCoupon({
        ...input,
        expiryDate: input.expiryDate ? new Date(input.expiryDate) : undefined,
      } as any)),
  }),

  // Reviews
  reviews: router({
    getProductReviews: publicProcedure
      .input(z.number())
      .query(({ input }) => db.getProductReviews(input)),

    create: protectedProcedure
      .input(z.object({
        productId: z.number(),
        rating: z.number().min(1).max(5),
        comment: z.string().optional(),
      }))
      .mutation(({ ctx, input }) => db.createReview({
        userId: ctx.user.id,
        ...input,
      } as any)),
  }),

  // Favorites
  favorites: router({
    list: protectedProcedure
      .query(({ ctx }) => db.getUserFavorites(ctx.user.id)),

    add: protectedProcedure
      .input(z.number())
      .mutation(({ ctx, input }) => db.addToFavorites(ctx.user.id, input)),

    remove: protectedProcedure
      .input(z.number())
      .mutation(({ ctx, input }) => db.removeFromFavorites(ctx.user.id, input)),
  }),

  // Admin Routes
  admin: router({
    getStats: protectedProcedure
      .query(async ({ ctx }) => {
        // Check if user is admin
        const user = await db.getUserById(ctx.user.id);
        if (user?.role !== "admin") throw new Error("Unauthorized");
        
        return {
          totalProducts: 0,
          totalOrders: 0,
          totalUsers: 0,
          totalRevenue: 0,
          pendingOrders: 0,
          completedOrders: 0,
        };
      }),

    getRecentOrders: protectedProcedure
      .query(async ({ ctx }) => {
        const user = await db.getUserById(ctx.user.id);
        if (user?.role !== "admin") throw new Error("Unauthorized");
        return db.getAllOrders(5, 0);
      }),

    getTopProducts: protectedProcedure
      .query(async ({ ctx }) => {
        const user = await db.getUserById(ctx.user.id);
        if (user?.role !== "admin") throw new Error("Unauthorized");
        return [];
      }),

    // Products Management
    updateProduct: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        description: z.string().optional(),
        price: z.number().optional(),
        stock: z.number().optional(),
        category: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const user = await db.getUserById(ctx.user.id);
        if (user?.role !== "admin") throw new Error("Unauthorized");
        return db.updateProduct(input.id, input as any);
      }),

    deleteProduct: protectedProcedure
      .input(z.number())
      .mutation(async ({ ctx, input }) => {
        const user = await db.getUserById(ctx.user.id);
        if (user?.role !== "admin") throw new Error("Unauthorized");
        return db.deleteProduct(input);
      }),

    // Orders Management
    updateOrderStatus: protectedProcedure
      .input(z.object({
        id: z.number(),
        status: z.enum(["pending", "confirmed", "shipped", "delivered", "cancelled"]),
      }))
      .mutation(async ({ ctx, input }) => {
        const user = await db.getUserById(ctx.user.id);
        if (user?.role !== "admin") throw new Error("Unauthorized");
        return db.updateOrderStatus(input.id, input.status);
      }),

    // Users Management
    getAllUsers: protectedProcedure
      .query(async ({ ctx }) => {
        const user = await db.getUserById(ctx.user.id);
        if (user?.role !== "admin") throw new Error("Unauthorized");
        return db.getAllUsers();
      }),

    deleteUser: protectedProcedure
      .input(z.number())
      .mutation(async ({ ctx, input }) => {
        const user = await db.getUserById(ctx.user.id);
        if (user?.role !== "admin") throw new Error("Unauthorized");
        return db.deleteUser(input);
      }),
  }),

  // Notifications
  notifications: router({
    list: protectedProcedure
      .input(z.object({ limit: z.number().default(50), offset: z.number().default(0) }).optional())
      .query(({ ctx, input }) => db.getUserNotifications(ctx.user.id, input?.limit, input?.offset)),

    unreadCount: protectedProcedure
      .query(({ ctx }) => db.getUnreadNotificationsCount(ctx.user.id)),

    markAsRead: protectedProcedure
      .input(z.number())
      .mutation(({ input }) => db.markNotificationAsRead(input)),

    markAllAsRead: protectedProcedure
      .mutation(({ ctx }) => db.markAllNotificationsAsRead(ctx.user.id)),

    delete: protectedProcedure
      .input(z.number())
      .mutation(({ input }) => db.deleteNotification(input)),

    deleteAll: protectedProcedure
      .mutation(({ ctx }) => db.deleteAllUserNotifications(ctx.user.id)),

    getPreferences: protectedProcedure
      .query(({ ctx }) => db.getNotificationPreferences(ctx.user.id)),

    updatePreferences: protectedProcedure
      .input(z.object({
        orderUpdates: z.boolean().optional(),
        promotions: z.boolean().optional(),
        newArrivals: z.boolean().optional(),
        paymentNotifications: z.boolean().optional(),
        deliveryUpdates: z.boolean().optional(),
        emailNotifications: z.boolean().optional(),
        pushNotifications: z.boolean().optional(),
      }))
      .mutation(({ ctx, input }) => db.updateNotificationPreferences(ctx.user.id, input as any)),
  }),

  // User Addresses
  addresses: router({
    list: protectedProcedure
      .query(({ ctx }) => db.getUserAddresses(ctx.user.id)),

    create: protectedProcedure
      .input(z.object({
        label: z.string().optional(),
        fullName: z.string(),
        phoneNumber: z.string(),
        street: z.string(),
        city: z.string(),
        state: z.string().optional(),
        postalCode: z.string().optional(),
        country: z.string(),
        isDefault: z.boolean().default(false),
      }))
      .mutation(({ ctx, input }) => db.createUserAddress({
        userId: ctx.user.id,
        ...input,
      } as any)),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        data: z.object({
          label: z.string().optional(),
          fullName: z.string().optional(),
          phoneNumber: z.string().optional(),
          street: z.string().optional(),
          city: z.string().optional(),
          isDefault: z.boolean().optional(),
        }),
      }))
      .mutation(({ input }) => db.updateUserAddress(input.id, input.data as any)),

    delete: protectedProcedure
      .input(z.number())
      .mutation(({ input }) => db.deleteUserAddress(input)),
  }),

  // Roles and Permissions Management
  roles: router({
    list: protectedProcedure
      .query(async ({ ctx }) => {
        // Check if user is admin
        const isAdmin = await authMiddleware.isAdmin(ctx.user.id);
        if (!isAdmin) throw new Error("Unauthorized");
        return db.getAllRoles();
      }),

    getById: protectedProcedure
      .input(z.number())
      .query(async ({ ctx, input }) => {
        const isAdmin = await authMiddleware.isAdmin(ctx.user.id);
        if (!isAdmin) throw new Error("Unauthorized");
        return db.getRoleById(input);
      }),

    create: protectedProcedure
      .input(z.object({
        name: z.string(),
        description: z.string().optional(),
        isSystem: z.boolean().default(false),
      }))
      .mutation(async ({ ctx, input }) => {
        const isAdmin = await authMiddleware.isAdmin(ctx.user.id);
        if (!isAdmin) throw new Error("Unauthorized");
        
        const roleId = await db.createRole(input as any);
        await authMiddleware.logAuditAction(ctx.user.id, "CREATE", "roles", roleId, input);
        return roleId;
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().optional(),
        description: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const isAdmin = await authMiddleware.isAdmin(ctx.user.id);
        if (!isAdmin) throw new Error("Unauthorized");
        
        await db.updateRole(input.id, input as any);
        await authMiddleware.logAuditAction(ctx.user.id, "UPDATE", "roles", input.id, input);
      }),

    delete: protectedProcedure
      .input(z.number())
      .mutation(async ({ ctx, input }) => {
        const isAdmin = await authMiddleware.isAdmin(ctx.user.id);
        if (!isAdmin) throw new Error("Unauthorized");
        
        await db.deleteRole(input);
        await authMiddleware.logAuditAction(ctx.user.id, "DELETE", "roles", input);
      }),
  }),

  permissions: router({
    list: protectedProcedure
      .query(async ({ ctx }) => {
        const isAdmin = await authMiddleware.isAdmin(ctx.user.id);
        if (!isAdmin) throw new Error("Unauthorized");
        return db.getAllPermissions();
      }),

    getRolePermissions: protectedProcedure
      .input(z.number())
      .query(async ({ ctx, input }) => {
        const isAdmin = await authMiddleware.isAdmin(ctx.user.id);
        if (!isAdmin) throw new Error("Unauthorized");
        return db.getRolePermissions(input);
      }),

    addToRole: protectedProcedure
      .input(z.object({ roleId: z.number(), permissionId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const isAdmin = await authMiddleware.isAdmin(ctx.user.id);
        if (!isAdmin) throw new Error("Unauthorized");
        
        await db.addPermissionToRole(input.roleId, input.permissionId);
        await authMiddleware.logAuditAction(ctx.user.id, "ADD_PERMISSION", "roles", input.roleId, input);
      }),

    removeFromRole: protectedProcedure
      .input(z.object({ roleId: z.number(), permissionId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const isAdmin = await authMiddleware.isAdmin(ctx.user.id);
        if (!isAdmin) throw new Error("Unauthorized");
        
        await db.removePermissionFromRole(input.roleId, input.permissionId);
        await authMiddleware.logAuditAction(ctx.user.id, "REMOVE_PERMISSION", "roles", input.roleId, input);
      }),
  }),

  userRoles: router({
    getUserRoles: protectedProcedure
      .input(z.number())
      .query(async ({ ctx, input }) => {
        const isAdmin = await authMiddleware.isAdmin(ctx.user.id);
        if (!isAdmin) throw new Error("Unauthorized");
        return db.getUserRoles(input);
      }),

    assignRole: protectedProcedure
      .input(z.object({ userId: z.number(), roleId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const isAdmin = await authMiddleware.isAdmin(ctx.user.id);
        if (!isAdmin) throw new Error("Unauthorized");
        
        await db.assignRoleToUser(input.userId, input.roleId);
        await authMiddleware.logAuditAction(ctx.user.id, "ASSIGN_ROLE", "users", input.userId, input);
      }),

    removeRole: protectedProcedure
      .input(z.object({ userId: z.number(), roleId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const isAdmin = await authMiddleware.isAdmin(ctx.user.id);
        if (!isAdmin) throw new Error("Unauthorized");
        
        await db.removeRoleFromUser(input.userId, input.roleId);
        await authMiddleware.logAuditAction(ctx.user.id, "REMOVE_ROLE", "users", input.userId, input);
      }),
  }),

  auditLogs: router({
    list: protectedProcedure
      .input(z.object({ limit: z.number().default(100), offset: z.number().default(0) }).optional())
      .query(async ({ ctx, input }) => {
        const isAdmin = await authMiddleware.isAdmin(ctx.user.id);
        if (!isAdmin) throw new Error("Unauthorized");
        return db.getAuditLogs(input?.limit, input?.offset);
      }),

    getUserLogs: protectedProcedure
      .input(z.object({ userId: z.number(), limit: z.number().default(50), offset: z.number().default(0) }))
      .query(async ({ ctx, input }) => {
        const isAdmin = await authMiddleware.isAdmin(ctx.user.id);
        if (!isAdmin) throw new Error("Unauthorized");
        return db.getUserAuditLogs(input.userId, input.limit, input.offset);
      }),
  }),

  // FCM Push Notifications
  fcm: router({
    registerDevice: protectedProcedure
      .input(z.object({
        endpoint: z.string(),
        auth: z.string(),
        p256dh: z.string(),
      }))
      .mutation(async ({ ctx, input }) => {
        // Check if subscription already exists
        const existing = await db.getUserPushSubscriptions(ctx.user.id);
        const alreadyExists = existing?.some((sub: any) => sub.endpoint === input.endpoint);
        
        if (!alreadyExists) {
          return db.subscribeToPushNotifications({
            userId: ctx.user.id,
            ...input,
            isActive: true,
          } as any);
        }
        return null;
      }),

    unregisterDevice: protectedProcedure
      .input(z.string())
      .mutation(({ ctx, input }) => db.unsubscribeFromPushNotifications(ctx.user.id, input)),

    getSubscriptions: protectedProcedure
      .query(({ ctx }) => db.getUserPushSubscriptions(ctx.user.id)),

    testNotification: protectedProcedure
      .mutation(async ({ ctx }) => {
        try {
          return await notificationService.sendNotificationToUser(
            ctx.user.id,
            "system",
            "اختبار الإشعارات",
            "هذا إشعار اختبار للتحقق من أن النظام يعمل بشكل صحيح"
          );
        } catch (error) {
          console.error("Test notification failed:", error);
          throw error;
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
