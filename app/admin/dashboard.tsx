import { ScrollView, Text, View, Pressable, ActivityIndicator } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { trpc } from "@/lib/trpc";
import { useRouter } from "expo-router";
import { useAuth } from "@/hooks/use-auth";

export default function AdminDashboardScreen() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();

  // Fetch dashboard statistics
  const { data: stats, isLoading } = trpc.admin.getStats.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const { data: recentOrders = [] } = trpc.admin.getRecentOrders.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const { data: topProducts = [] } = trpc.admin.getTopProducts.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  if (!isAuthenticated) {
    return (
      <ScreenContainer className="bg-background items-center justify-center">
        <View className="gap-4 items-center">
          <Text className="text-2xl font-bold text-foreground">لوحة التحكم</Text>
          <Text className="text-muted text-center">يجب تسجيل الدخول كمسؤول</Text>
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

  if (isLoading) {
    return (
      <ScreenContainer className="bg-background items-center justify-center">
        <ActivityIndicator size="large" color="#0a7ea4" />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer className="bg-background">
      <ScrollView className="flex-1">
        {/* Header */}
        <View className="p-4 border-b border-border">
          <Text className="text-2xl font-bold text-foreground">لوحة التحكم</Text>
          <Text className="text-sm text-muted mt-1">مرحباً، {user?.name}</Text>
        </View>

        <View className="p-4 gap-6">
          {/* Quick Stats */}
          <View className="gap-3">
            <Text className="text-lg font-semibold text-foreground">الإحصائيات السريعة</Text>
            
            <View className="flex-row gap-3">
              <View className="flex-1 bg-surface rounded-lg p-4 gap-2">
                <Text className="text-2xl">📦</Text>
                <Text className="text-2xl font-bold text-primary">{stats?.totalProducts || 0}</Text>
                <Text className="text-xs text-muted">المنتجات</Text>
              </View>
              <View className="flex-1 bg-surface rounded-lg p-4 gap-2">
                <Text className="text-2xl">📋</Text>
                <Text className="text-2xl font-bold text-primary">{stats?.totalOrders || 0}</Text>
                <Text className="text-xs text-muted">الطلبات</Text>
              </View>
              <View className="flex-1 bg-surface rounded-lg p-4 gap-2">
                <Text className="text-2xl">👥</Text>
                <Text className="text-2xl font-bold text-primary">{stats?.totalUsers || 0}</Text>
                <Text className="text-xs text-muted">المستخدمون</Text>
              </View>
            </View>

            <View className="flex-row gap-3">
              <View className="flex-1 bg-surface rounded-lg p-4 gap-2">
                <Text className="text-2xl">💰</Text>
                <Text className="text-2xl font-bold text-primary">{stats?.totalRevenue || 0}</Text>
                <Text className="text-xs text-muted">الإيرادات</Text>
              </View>
              <View className="flex-1 bg-surface rounded-lg p-4 gap-2">
                <Text className="text-2xl">⏳</Text>
                <Text className="text-2xl font-bold text-warning">{stats?.pendingOrders || 0}</Text>
                <Text className="text-xs text-muted">قيد الانتظار</Text>
              </View>
              <View className="flex-1 bg-surface rounded-lg p-4 gap-2">
                <Text className="text-2xl">✓</Text>
                <Text className="text-2xl font-bold text-success">{stats?.completedOrders || 0}</Text>
                <Text className="text-xs text-muted">مكتملة</Text>
              </View>
            </View>
          </View>

          {/* Management Menu */}
          <View className="gap-3 border-t border-border pt-4">
            <Text className="text-lg font-semibold text-foreground">الإدارة</Text>
            
            <Pressable
              className="bg-surface rounded-lg p-4 flex-row justify-between items-center"
              onPress={() => router.push("/admin/products" as any)}
            >
              <View className="flex-row items-center gap-3">
                <Text className="text-2xl">📦</Text>
                <View className="gap-1">
                  <Text className="text-foreground font-semibold">إدارة المنتجات</Text>
                  <Text className="text-xs text-muted">إضافة وتعديل وحذف</Text>
                </View>
              </View>
              <Text className="text-muted">→</Text>
            </Pressable>

            <Pressable
              className="bg-surface rounded-lg p-4 flex-row justify-between items-center"
              onPress={() => router.push("/admin/orders" as any)}
            >
              <View className="flex-row items-center gap-3">
                <Text className="text-2xl">📋</Text>
                <View className="gap-1">
                  <Text className="text-foreground font-semibold">إدارة الطلبات</Text>
                  <Text className="text-xs text-muted">عرض وتحديث الحالة</Text>
                </View>
              </View>
              <Text className="text-muted">→</Text>
            </Pressable>

            <Pressable
              className="bg-surface rounded-lg p-4 flex-row justify-between items-center"
              onPress={() => router.push("/admin/users" as any)}
            >
              <View className="flex-row items-center gap-3">
                <Text className="text-2xl">👥</Text>
                <View className="gap-1">
                  <Text className="text-foreground font-semibold">إدارة المستخدمين</Text>
                  <Text className="text-xs text-muted">عرض ومراقبة</Text>
                </View>
              </View>
              <Text className="text-muted">→</Text>
            </Pressable>

            <Pressable
              className="bg-surface rounded-lg p-4 flex-row justify-between items-center"
              onPress={() => router.push("/admin/coupons" as any)}
            >
              <View className="flex-row items-center gap-3">
                <Text className="text-2xl">🎟️</Text>
                <View className="gap-1">
                  <Text className="text-foreground font-semibold">إدارة الكوبونات</Text>
                  <Text className="text-xs text-muted">العروض والخصومات</Text>
                </View>
              </View>
              <Text className="text-muted">→</Text>
            </Pressable>

            <Pressable
              className="bg-surface rounded-lg p-4 flex-row justify-between items-center"
              onPress={() => router.push("/admin/reports" as any)}
            >
              <View className="flex-row items-center gap-3">
                <Text className="text-2xl">📊</Text>
                <View className="gap-1">
                  <Text className="text-foreground font-semibold">التقارير</Text>
                  <Text className="text-xs text-muted">الإحصائيات والتحليلات</Text>
                </View>
              </View>
              <Text className="text-muted">→</Text>
            </Pressable>
          </View>

          {/* Recent Orders */}
          {recentOrders.length > 0 && (
            <View className="gap-3 border-t border-border pt-4">
              <Text className="text-lg font-semibold text-foreground">آخر الطلبات</Text>
              {recentOrders.slice(0, 3).map((order: any) => (
                <Pressable
                  key={order.id}
                  className="bg-surface rounded-lg p-3 flex-row justify-between items-center"
                  onPress={() => router.push({
                    pathname: "/admin/orders/[id]",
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
                    <Text className="text-xs text-muted">{order.status}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          )}

          {/* Top Products */}
          {topProducts.length > 0 && (
            <View className="gap-3 border-t border-border pt-4">
              <Text className="text-lg font-semibold text-foreground">أكثر المنتجات مبيعاً</Text>
              {topProducts.slice(0, 3).map((product: any) => (
                <View key={product.id} className="bg-surface rounded-lg p-3 flex-row justify-between items-center">
                  <View className="gap-1">
                    <Text className="text-foreground font-semibold">{product.name}</Text>
                    <Text className="text-xs text-muted">{product.sales} مبيعة</Text>
                  </View>
                  <Text className="text-primary font-bold">{product.price} ر.س</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
