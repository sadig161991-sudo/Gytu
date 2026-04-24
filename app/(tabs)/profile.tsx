import { ScrollView, Text, View, Pressable, ActivityIndicator } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";
import { useRouter } from "expo-router";

export default function ProfileScreen() {
  const { user, isAuthenticated, logout, loading } = useAuth();
  const router = useRouter();

  const { data: orders = [] } = trpc.orders.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const { data: addresses = [] } = trpc.addresses.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  if (loading) {
    return (
      <ScreenContainer className="bg-background items-center justify-center">
        <ActivityIndicator size="large" color="#0a7ea4" />
      </ScreenContainer>
    );
  }

  if (!isAuthenticated) {
    return (
      <ScreenContainer className="bg-background items-center justify-center">
        <View className="gap-4 items-center">
          <Text className="text-2xl font-bold text-foreground">الملف الشخصي</Text>
          <Text className="text-muted text-center">يجب تسجيل الدخول لعرض ملفك الشخصي</Text>
          <Pressable
            className="bg-primary rounded-lg px-6 py-3"
            onPress={() => router.push("/oauth/login" as any)}
          >
            <Text className="text-background font-semibold">تسجيل الدخول</Text>
          </Pressable>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer className="bg-background">
      <ScrollView className="flex-1">
        {/* Header */}
        <View className="p-4 border-b border-border">
          <Text className="text-2xl font-bold text-foreground">الملف الشخصي</Text>
        </View>

        <View className="p-4 gap-6">
          {/* User Info */}
          <View className="bg-surface rounded-lg p-4 gap-3">
            <View className="w-16 h-16 rounded-full bg-primary items-center justify-center">
              <Text className="text-3xl">👤</Text>
            </View>
            <View className="gap-1">
              <Text className="text-xl font-bold text-foreground">{user?.name || "المستخدم"}</Text>
              <Text className="text-sm text-muted">{user?.email}</Text>
            </View>
          </View>

          {/* Quick Stats */}
          <View className="flex-row gap-3">
            <View className="flex-1 bg-surface rounded-lg p-4 items-center gap-2">
              <Text className="text-2xl">📦</Text>
              <Text className="text-2xl font-bold text-primary">{orders.length}</Text>
              <Text className="text-xs text-muted text-center">الطلبات</Text>
            </View>
            <View className="flex-1 bg-surface rounded-lg p-4 items-center gap-2">
              <Text className="text-2xl">📍</Text>
              <Text className="text-2xl font-bold text-primary">{addresses.length}</Text>
              <Text className="text-xs text-muted text-center">العناوين</Text>
            </View>
            <View className="flex-1 bg-surface rounded-lg p-4 items-center gap-2">
              <Text className="text-2xl">❤️</Text>
              <Text className="text-2xl font-bold text-primary">0</Text>
              <Text className="text-xs text-muted text-center">المفضلة</Text>
            </View>
          </View>

          {/* Menu Items */}
          <View className="gap-2 border-t border-border pt-4">
            <Pressable className="flex-row items-center justify-between p-3 bg-surface rounded-lg">
              <View className="flex-row items-center gap-3">
                <Text className="text-xl">📋</Text>
                <Text className="text-foreground font-semibold">طلباتي</Text>
              </View>
              <Text className="text-muted">→</Text>
            </Pressable>

            <Pressable className="flex-row items-center justify-between p-3 bg-surface rounded-lg">
              <View className="flex-row items-center gap-3">
                <Text className="text-xl">📍</Text>
                <Text className="text-foreground font-semibold">عناويني</Text>
              </View>
              <Text className="text-muted">→</Text>
            </Pressable>

            <Pressable className="flex-row items-center justify-between p-3 bg-surface rounded-lg">
              <View className="flex-row items-center gap-3">
                <Text className="text-xl">❤️</Text>
                <Text className="text-foreground font-semibold">المفضلة</Text>
              </View>
              <Text className="text-muted">→</Text>
            </Pressable>

            <Pressable className="flex-row items-center justify-between p-3 bg-surface rounded-lg">
              <View className="flex-row items-center gap-3">
                <Text className="text-xl">⚙️</Text>
                <Text className="text-foreground font-semibold">الإعدادات</Text>
              </View>
              <Text className="text-muted">→</Text>
            </Pressable>

            <Pressable className="flex-row items-center justify-between p-3 bg-surface rounded-lg">
              <View className="flex-row items-center gap-3">
                <Text className="text-xl">ℹ️</Text>
                <Text className="text-foreground font-semibold">حول التطبيق</Text>
              </View>
              <Text className="text-muted">→</Text>
            </Pressable>
          </View>

          {/* Recent Orders */}
          {orders.length > 0 && (
            <View className="gap-3 border-t border-border pt-4">
              <Text className="text-lg font-semibold text-foreground">آخر الطلبات</Text>
              {orders.slice(0, 3).map((order) => (
                <Pressable
                  key={order.id}
                  className="bg-surface rounded-lg p-3 flex-row justify-between items-center"
                  onPress={() => router.push({
                    pathname: "/(tabs)/order/[id]",
                    params: { id: order.id.toString() },
                  } as any)}
                >
                  <View className="gap-1">
                    <Text className="text-foreground font-semibold">{order.orderNumber}</Text>
                    <Text className="text-xs text-muted">
                      {new Date(order.createdAt).toLocaleDateString("ar-SA")}
                    </Text>
                  </View>
                  <View className="items-end gap-1">
                    <Text className="text-primary font-bold">{order.totalAmount} ر.س</Text>
                    <Text className="text-xs text-muted">
                      {order.status === "pending"
                        ? "قيد الانتظار"
                        : order.status === "confirmed"
                        ? "تم التأكيد"
                        : order.status === "shipped"
                        ? "تم الشحن"
                        : "تم التسليم"}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Logout Button */}
      <View className="p-4 border-t border-border">
        <Pressable
          className="bg-error rounded-lg py-3 items-center"
          onPress={() => {
            logout();
            router.push("/(tabs)" as any);
          }}
        >
          <Text className="text-background font-semibold">تسجيل الخروج</Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}
