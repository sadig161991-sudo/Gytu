import { ScrollView, Text, View, Pressable, ActivityIndicator, FlatList } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { trpc } from "@/lib/trpc";
import { useRouter } from "expo-router";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";

export default function NotificationsScreen() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const { data: notifications = [], isLoading, refetch } = trpc.notifications.list.useQuery();
  const { data: unreadCount = 0 } = trpc.notifications.unreadCount.useQuery();
  const markAsReadMutation = trpc.notifications.markAsRead.useMutation({
    onSuccess: () => refetch(),
  });
  const markAllAsReadMutation = trpc.notifications.markAllAsRead.useMutation({
    onSuccess: () => refetch(),
  });
  const deleteNotificationMutation = trpc.notifications.delete.useMutation({
    onSuccess: () => refetch(),
  });

  if (!isAuthenticated) {
    return (
      <ScreenContainer className="bg-background items-center justify-center">
        <View className="gap-4 items-center">
          <Text className="text-2xl font-bold text-foreground">الإشعارات</Text>
          <Text className="text-muted text-center">يجب تسجيل الدخول لعرض الإشعارات</Text>
        </View>
      </ScreenContainer>
    );
  }

  const filteredNotifications = filter === "unread"
    ? notifications.filter((n: any) => !n.isRead)
    : notifications;

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "order":
        return "📦";
      case "promotion":
        return "🎉";
      case "payment":
        return "💳";
      case "delivery":
        return "🚚";
      default:
        return "📢";
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case "order":
        return "bg-blue-100";
      case "promotion":
        return "bg-yellow-100";
      case "payment":
        return "bg-green-100";
      case "delivery":
        return "bg-purple-100";
      default:
        return "bg-gray-100";
    }
  };

  return (
    <ScreenContainer className="bg-background">
      <ScrollView className="flex-1">
        {/* Header */}
        <View className="p-4 border-b border-border">
          <View className="flex-row justify-between items-center">
            <View className="gap-1">
              <Text className="text-2xl font-bold text-foreground">الإشعارات</Text>
              {unreadCount > 0 && (
                <Text className="text-sm text-primary">{unreadCount} إشعارات جديدة</Text>
              )}
            </View>
            {unreadCount > 0 && (
              <Pressable
                className="bg-primary rounded-lg px-3 py-2"
                onPress={() => markAllAsReadMutation.mutate()}
              >
                <Text className="text-background text-xs font-semibold">تحديد الكل</Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Filter Tabs */}
        <View className="flex-row gap-2 p-4 border-b border-border">
          {["all", "unread"].map((tab) => (
            <Pressable
              key={tab}
              className={`px-4 py-2 rounded-lg ${
                filter === tab ? "bg-primary" : "bg-surface"
              }`}
              onPress={() => setFilter(tab as any)}
            >
              <Text
                className={`text-sm font-semibold ${
                  filter === tab ? "text-background" : "text-foreground"
                }`}
              >
                {tab === "all" ? "الكل" : "غير مقروءة"}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Notifications List */}
        <View className="p-4 gap-3">
          {isLoading ? (
            <View className="items-center justify-center py-8">
              <ActivityIndicator size="large" color="#0a7ea4" />
            </View>
          ) : filteredNotifications.length === 0 ? (
            <View className="items-center justify-center py-12">
              <Text className="text-4xl mb-2">📭</Text>
              <Text className="text-muted text-center">
                {filter === "unread" ? "لا توجد إشعارات جديدة" : "لا توجد إشعارات"}
              </Text>
            </View>
          ) : (
            <View className="gap-3">
              {filteredNotifications.map((notification: any) => (
                <View
                  key={notification.id}
                  className={`rounded-lg p-4 gap-2 border ${
                    !notification.isRead
                      ? "bg-primary/10 border-primary"
                      : "bg-surface border-border"
                  }`}
                >
                  <View className="flex-row justify-between items-start gap-3">
                    <View className="flex-1 gap-2">
                      <View className="flex-row items-center gap-2">
                        <Text className="text-2xl">
                          {getNotificationIcon(notification.type)}
                        </Text>
                        <View className="flex-1">
                          <Text className="text-foreground font-semibold">
                            {notification.title}
                          </Text>
                          <Text className="text-xs text-muted">
                            {new Date(notification.createdAt).toLocaleDateString("ar-SA", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </Text>
                        </View>
                      </View>

                      <Text className="text-sm text-foreground leading-relaxed">
                        {notification.message}
                      </Text>
                    </View>

                    {!notification.isRead && (
                      <View className="w-3 h-3 rounded-full bg-primary" />
                    )}
                  </View>

                  {/* Actions */}
                  <View className="flex-row gap-2 mt-2">
                    {!notification.isRead && (
                      <Pressable
                        className="flex-1 bg-primary/20 rounded-lg py-2 items-center"
                        onPress={() => markAsReadMutation.mutate(notification.id)}
                      >
                        <Text className="text-primary text-xs font-semibold">تحديد كمقروء</Text>
                      </Pressable>
                    )}
                    <Pressable
                      className="flex-1 bg-error/20 rounded-lg py-2 items-center"
                      onPress={() => deleteNotificationMutation.mutate(notification.id)}
                    >
                      <Text className="text-error text-xs font-semibold">حذف</Text>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
