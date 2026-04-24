import { ScrollView, Text, View, Pressable, ActivityIndicator } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { trpc } from "@/lib/trpc";
import { useRouter } from "expo-router";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";

export default function AdminReportsScreen() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [selectedPeriod, setSelectedPeriod] = useState("month");

  const { data: stats, isLoading } = trpc.admin.getStats.useQuery();

  if (!isAuthenticated) {
    return (
      <ScreenContainer className="bg-background items-center justify-center">
        <View className="gap-4 items-center">
          <Text className="text-2xl font-bold text-foreground">التقارير</Text>
          <Text className="text-muted text-center">يجب تسجيل الدخول كمسؤول</Text>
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
          <Pressable onPress={() => router.back()}>
            <Text className="text-primary text-lg">← رجوع</Text>
          </Pressable>
          <Text className="text-2xl font-bold text-foreground mt-2">التقارير والإحصائيات</Text>
        </View>

        <View className="p-4 gap-6">
          {/* Period Filter */}
          <View className="gap-2">
            <Text className="text-sm text-muted">الفترة الزمنية:</Text>
            <View className="flex-row gap-2">
              {["week", "month", "year"].map((period) => (
                <Pressable
                  key={period}
                  className={`flex-1 py-2 rounded-lg ${
                    selectedPeriod === period ? "bg-primary" : "bg-surface"
                  }`}
                  onPress={() => setSelectedPeriod(period)}
                >
                  <Text
                    className={`text-center text-sm font-semibold ${
                      selectedPeriod === period ? "text-background" : "text-foreground"
                    }`}
                  >
                    {period === "week" ? "أسبوع" : period === "month" ? "شهر" : "سنة"}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Revenue Report */}
          <View className="bg-surface rounded-lg p-4 gap-3">
            <Text className="text-lg font-semibold text-foreground">الإيرادات</Text>
            <View className="gap-2">
              <View className="flex-row justify-between items-center">
                <Text className="text-muted">إجمالي الإيرادات</Text>
                <Text className="text-2xl font-bold text-primary">{stats?.totalRevenue || 0} ر.س</Text>
              </View>
              <View className="h-1 bg-border rounded-full overflow-hidden">
                <View className="h-full bg-primary" style={{ width: "75%" }} />
              </View>
              <Text className="text-xs text-muted">↑ 12% مقارنة بالفترة السابقة</Text>
            </View>
          </View>

          {/* Orders Report */}
          <View className="gap-3">
            <Text className="text-lg font-semibold text-foreground">الطلبات</Text>
            <View className="grid grid-cols-2 gap-3">
              <View className="bg-surface rounded-lg p-4 gap-2">
                <Text className="text-2xl">📋</Text>
                <Text className="text-2xl font-bold text-primary">{stats?.totalOrders || 0}</Text>
                <Text className="text-xs text-muted">إجمالي الطلبات</Text>
              </View>

              <View className="bg-surface rounded-lg p-4 gap-2">
                <Text className="text-2xl">⏳</Text>
                <Text className="text-2xl font-bold text-warning">{stats?.pendingOrders || 0}</Text>
                <Text className="text-xs text-muted">قيد الانتظار</Text>
              </View>

              <View className="bg-surface rounded-lg p-4 gap-2">
                <Text className="text-2xl">✓</Text>
                <Text className="text-2xl font-bold text-success">{stats?.completedOrders || 0}</Text>
                <Text className="text-xs text-muted">مكتملة</Text>
              </View>

              <View className="bg-surface rounded-lg p-4 gap-2">
                <Text className="text-2xl">📦</Text>
                <Text className="text-2xl font-bold text-primary">{stats?.totalProducts || 0}</Text>
                <Text className="text-xs text-muted">المنتجات</Text>
              </View>
            </View>
          </View>

          {/* Users Report */}
          <View className="bg-surface rounded-lg p-4 gap-3">
            <Text className="text-lg font-semibold text-foreground">المستخدمون</Text>
            <View className="gap-2">
              <View className="flex-row justify-between items-center">
                <Text className="text-muted">إجمالي المستخدمين</Text>
                <Text className="text-2xl font-bold text-primary">{stats?.totalUsers || 0}</Text>
              </View>
              <Text className="text-xs text-muted">↑ 8 مستخدمين جدد هذا الشهر</Text>
            </View>
          </View>

          {/* Performance Metrics */}
          <View className="bg-surface rounded-lg p-4 gap-3">
            <Text className="text-lg font-semibold text-foreground">مؤشرات الأداء</Text>
            <View className="gap-3">
              <View className="gap-1">
                <View className="flex-row justify-between items-center">
                  <Text className="text-sm text-muted">معدل التحويل</Text>
                  <Text className="text-sm font-semibold text-foreground">3.2%</Text>
                </View>
                <View className="h-1 bg-border rounded-full overflow-hidden">
                  <View className="h-full bg-primary" style={{ width: "32%" }} />
                </View>
              </View>

              <View className="gap-1">
                <View className="flex-row justify-between items-center">
                  <Text className="text-sm text-muted">متوسط قيمة الطلب</Text>
                  <Text className="text-sm font-semibold text-foreground">245 ر.س</Text>
                </View>
                <View className="h-1 bg-border rounded-full overflow-hidden">
                  <View className="h-full bg-success" style={{ width: "65%" }} />
                </View>
              </View>

              <View className="gap-1">
                <View className="flex-row justify-between items-center">
                  <Text className="text-sm text-muted">معدل الرضا</Text>
                  <Text className="text-sm font-semibold text-foreground">4.5/5</Text>
                </View>
                <View className="h-1 bg-border rounded-full overflow-hidden">
                  <View className="h-full bg-success" style={{ width: "90%" }} />
                </View>
              </View>
            </View>
          </View>

          {/* Export Options */}
          <View className="gap-2">
            <Text className="text-sm text-muted">تصدير التقارير:</Text>
            <View className="flex-row gap-2">
              <Pressable className="flex-1 bg-primary rounded-lg py-3 items-center">
                <Text className="text-background font-semibold">PDF</Text>
              </Pressable>
              <Pressable className="flex-1 bg-primary rounded-lg py-3 items-center">
                <Text className="text-background font-semibold">Excel</Text>
              </Pressable>
              <Pressable className="flex-1 bg-primary rounded-lg py-3 items-center">
                <Text className="text-background font-semibold">CSV</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
