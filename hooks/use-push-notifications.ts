import { useEffect, useRef } from "react";
import * as Notifications from "expo-notifications";
import { useAuth } from "./use-auth";
import { trpc } from "@/lib/trpc";

/**
 * Configure notification handler
 */
(Notifications.setNotificationHandler as any)({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export function usePushNotifications() {
  const { isAuthenticated, user } = useAuth();
  const notificationListener = useRef<any>(null);
  const responseListener = useRef<any>(null);
  const registerDeviceMutation = trpc.fcm.registerDevice.useMutation();

  useEffect(() => {
    if (!isAuthenticated || !user) {
      return;
    }

    let isMounted = true;

    const setupPushNotifications = async () => {
      try {
        // Request notification permissions
        const { status: existingStatus } = await (Notifications.getPermissionsAsync as any)();
        let finalStatus = existingStatus;

        if (existingStatus !== "granted") {
          const { status } = await (Notifications.requestPermissionsAsync as any)();
          finalStatus = status;
        }

        if (finalStatus !== "granted") {
          console.log("[PushNotifications] Permission denied");
          return;
        }

        // Get device token
        const token = await Notifications.getExpoPushTokenAsync();
        console.log("[PushNotifications] Got token:", token.data);

        // Register device with backend
        if (isMounted) {
          try {
            await registerDeviceMutation.mutateAsync({
              endpoint: token.data,
              auth: "expo-auth", // Placeholder for Expo
              p256dh: "expo-p256dh", // Placeholder for Expo
            });
            console.log("[PushNotifications] Device registered successfully");
          } catch (error) {
            console.error("[PushNotifications] Failed to register device:", error);
          }
        }

        // Listen for incoming notifications
        notificationListener.current = Notifications.addNotificationReceivedListener(
          (notification: any) => {
            console.log("[PushNotifications] Received notification:", notification);
          }
        );

        // Listen for notification responses (when user taps notification)
        responseListener.current = Notifications.addNotificationResponseReceivedListener(
          (response: any) => {
            console.log("[PushNotifications] Notification response:", response);
            // Handle notification tap here
            const { notification } = response;
            const data = notification.request.content.data;

            // Navigate based on notification type
            if (data?.orderId) {
              // Navigate to order details
              console.log("Navigate to order:", data.orderId);
            }
          }
        );
      } catch (error) {
        console.error("[PushNotifications] Setup failed:", error);
      }
    };

    setupPushNotifications();

    return () => {
      isMounted = false;
      if (notificationListener.current) {
        notificationListener.current.remove();
      }
      if (responseListener.current) {
        responseListener.current.remove();
      }
    };
  }, [isAuthenticated, user]);

  return {
    sendTestNotification: async () => {
      try {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: "اختبار الإشعارات",
            body: "هذا إشعار اختباري",
            data: { test: true },
          },
          trigger: { type: "time", seconds: 1 } as any,
        });
      } catch (error) {
        console.error("[PushNotifications] Failed to send test notification:", error);
      }
    },
  };
}
