import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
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
});

export type AppRouter = typeof appRouter;
