import * as db from "./db";
import { firebase } from "./firebase";

/**
 * Send notification to user and save to database
 */
export async function sendNotificationToUser(
  userId: number,
  type: "order" | "promotion" | "system" | "payment" | "delivery",
  title: string,
  message: string,
  data?: Record<string, any>
) {
  try {
    // Save notification to database
    const notificationId = await db.createNotification({
      userId,
      type,
      title,
      message,
      data: data ? JSON.stringify(data) : undefined,
      isRead: false,
    } as any);

    // Get user's push subscriptions
    const subscriptions = await db.getUserPushSubscriptions(userId);
    
    if (subscriptions && subscriptions.length > 0) {
      const deviceTokens = subscriptions
        .filter((sub: any) => sub.isActive)
        .map((sub: any) => sub.endpoint);

      if (deviceTokens.length > 0) {
        // Send push notifications
        try {
          await firebase.sendNotificationToMultipleDevices(
            deviceTokens,
            title,
            message,
            {
              type,
              notificationId: notificationId.toString(),
              ...data,
            }
          );
        } catch (error) {
          console.error("[NotificationService] Failed to send push notification:", error);
          // Continue even if push notification fails
        }
      }
    }

    return notificationId;
  } catch (error) {
    console.error("[NotificationService] Failed to send notification:", error);
    throw error;
  }
}

/**
 * Send notification to multiple users
 */
export async function sendNotificationToUsers(
  userIds: number[],
  type: "order" | "promotion" | "system" | "payment" | "delivery",
  title: string,
  message: string,
  data?: Record<string, any>
) {
  try {
    const results = await Promise.allSettled(
      userIds.map((userId) =>
        sendNotificationToUser(userId, type, title, message, data)
      )
    );

    const successful = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.filter((r) => r.status === "rejected").length;

    console.log(`[NotificationService] Sent to ${successful} users, ${failed} failed`);
    return { successful, failed };
  } catch (error) {
    console.error("[NotificationService] Failed to send notifications to users:", error);
    throw error;
  }
}

/**
 * Send order notification
 */
export async function sendOrderNotification(
  userId: number,
  orderId: number,
  status: string,
  message: string
) {
  const statusMessages: Record<string, { title: string; type: any }> = {
    pending: { title: "تم استقبال طلبك", type: "order" },
    confirmed: { title: "تم تأكيد الطلب", type: "order" },
    shipped: { title: "تم شحن الطلب", type: "delivery" },
    delivered: { title: "تم توصيل الطلب", type: "delivery" },
    cancelled: { title: "تم إلغاء الطلب", type: "system" },
  };

  const config = statusMessages[status] || { title: "تحديث الطلب", type: "order" };

  return sendNotificationToUser(userId, config.type, config.title, message, {
    orderId,
    status,
  });
}

/**
 * Send promotion notification
 */
export async function sendPromotionNotification(
  userIds: number[],
  title: string,
  message: string,
  couponCode?: string,
  discountValue?: number
) {
  return sendNotificationToUsers(userIds, "promotion", title, message, {
    couponCode,
    discountValue,
  });
}

/**
 * Send payment notification
 */
export async function sendPaymentNotification(
  userId: number,
  orderId: number,
  status: "pending" | "completed" | "failed",
  amount: number
) {
  const messages: Record<string, string> = {
    pending: "جاري معالجة الدفع...",
    completed: `تم استقبال دفعتك بنجاح - ${amount} ر.س`,
    failed: "فشل الدفع. يرجى المحاولة مرة أخرى",
  };

  return sendNotificationToUser(
    userId,
    "payment",
    "تحديث الدفع",
    messages[status],
    {
      orderId,
      status,
      amount,
    }
  );
}

/**
 * Send delivery notification
 */
export async function sendDeliveryNotification(
  userId: number,
  orderId: number,
  status: string,
  trackingNumber?: string,
  estimatedDelivery?: string
) {
  const messages: Record<string, string> = {
    processing: "جاري تجهيز طلبك للشحن",
    shipped: "تم شحن طلبك",
    in_transit: "طلبك في الطريق إليك",
    out_for_delivery: "سيتم توصيل طلبك اليوم",
    delivered: "تم توصيل طلبك بنجاح",
  };

  return sendNotificationToUser(
    userId,
    "delivery",
    "تحديث التوصيل",
    messages[status] || "تحديث حالة التوصيل",
    {
      orderId,
      status,
      trackingNumber,
      estimatedDelivery,
    }
  );
}

/**
 * Send new product notification
 */
export async function sendNewProductNotification(
  userIds: number[],
  productName: string,
  productId: number,
  imageUrl?: string
) {
  return sendNotificationToUsers(
    userIds,
    "promotion",
    "منتج جديد",
    `تم إضافة منتج جديد: ${productName}`,
    {
      productId,
      imageUrl,
    }
  );
}

/**
 * Send back in stock notification
 */
export async function sendBackInStockNotification(
  userIds: number[],
  productName: string,
  productId: number,
  price?: number
) {
  return sendNotificationToUsers(
    userIds,
    "promotion",
    "المنتج متوفر الآن",
    `${productName} متوفر الآن`,
    {
      productId,
      price,
    }
  );
}

export const notificationService = {
  sendNotificationToUser,
  sendNotificationToUsers,
  sendOrderNotification,
  sendPromotionNotification,
  sendPaymentNotification,
  sendDeliveryNotification,
  sendNewProductNotification,
  sendBackInStockNotification,
};
