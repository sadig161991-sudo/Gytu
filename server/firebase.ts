import * as admin from "firebase-admin";
import { ENV } from "./_core/env";

let firebaseApp: admin.app.App | null = null;

/**
 * Initialize Firebase Admin SDK
 * Requires FIREBASE_SERVICE_ACCOUNT_KEY environment variable
 */
export function initializeFirebase() {
  if (firebaseApp) {
    return firebaseApp;
  }

  try {
    const serviceAccountKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
    if (!serviceAccountKey) {
      console.warn("[Firebase] FIREBASE_SERVICE_ACCOUNT_KEY not provided");
      return null;
    }

    const serviceAccount = JSON.parse(serviceAccountKey);

    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: serviceAccount.project_id,
    });

    console.log("[Firebase] Initialized successfully");
    return firebaseApp;
  } catch (error) {
    console.error("[Firebase] Failed to initialize:", error);
    return null;
  }
}

/**
 * Send a notification to a single device
 */
export async function sendNotificationToDevice(
  deviceToken: string,
  title: string,
  body: string,
  data?: Record<string, string>
) {
  try {
    const app = initializeFirebase();
    if (!app) {
      throw new Error("Firebase not initialized");
    }

    const message = {
      notification: {
        title,
        body,
      },
      data: data || {},
      token: deviceToken,
    };

    const response = await admin.messaging().send(message as any);
    console.log("[Firebase] Message sent successfully:", response);
    return response;
  } catch (error) {
    console.error("[Firebase] Failed to send message:", error);
    throw error;
  }
}

/**
 * Send a notification to multiple devices
 */
export async function sendNotificationToMultipleDevices(
  deviceTokens: string[],
  title: string,
  body: string,
  data?: Record<string, string>
) {
  try {
    const app = initializeFirebase();
    if (!app) {
      throw new Error("Firebase not initialized");
    }

    const message = {
      notification: {
        title,
        body,
      },
      data: data || {},
    };

    const response = await (admin.messaging() as any).sendMulticast({
      ...message,
      tokens: deviceTokens,
    });

    console.log("[Firebase] Multicast message sent:", {
      successCount: response.successCount,
      failureCount: response.failureCount,
    });

    return response;
  } catch (error) {
    console.error("[Firebase] Failed to send multicast message:", error);
    throw error;
  }
}

/**
 * Send a notification to a topic
 */
export async function sendNotificationToTopic(
  topic: string,
  title: string,
  body: string,
  data?: Record<string, string>
) {
  try {
    const app = initializeFirebase();
    if (!app) {
      throw new Error("Firebase not initialized");
    }

    const message = {
      notification: {
        title,
        body,
      },
      data: data || {},
      topic,
    };

    const response = await admin.messaging().send(message as any);
    console.log("[Firebase] Topic message sent successfully:", response);
    return response;
  } catch (error) {
    console.error("[Firebase] Failed to send topic message:", error);
    throw error;
  }
}

/**
 * Subscribe a device to a topic
 */
export async function subscribeToTopic(deviceTokens: string[], topic: string) {
  try {
    const app = initializeFirebase();
    if (!app) {
      throw new Error("Firebase not initialized");
    }

    const response = await (admin.messaging() as any).subscribeToTopic(deviceTokens, topic);
    console.log("[Firebase] Subscribed to topic:", topic);
    return response;
  } catch (error) {
    console.error("[Firebase] Failed to subscribe to topic:", error);
    throw error;
  }
}

/**
 * Unsubscribe a device from a topic
 */
export async function unsubscribeFromTopic(deviceTokens: string[], topic: string) {
  try {
    const app = initializeFirebase();
    if (!app) {
      throw new Error("Firebase not initialized");
    }

    const response = await (admin.messaging() as any).unsubscribeFromTopic(deviceTokens, topic);
    console.log("[Firebase] Unsubscribed from topic:", topic);
    return response;
  } catch (error) {
    console.error("[Firebase] Failed to unsubscribe from topic:", error);
    throw error;
  }
}

export const firebase = {
  initializeFirebase,
  sendNotificationToDevice,
  sendNotificationToMultipleDevices,
  sendNotificationToTopic,
  subscribeToTopic,
  unsubscribeFromTopic,
};
