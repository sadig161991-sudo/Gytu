import { ScrollView, Text, View, Pressable, ActivityIndicator, TextInput } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { trpc } from "@/lib/trpc";
import { useRouter } from "expo-router";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";

export default function AdminOrdersScreen() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<string | null>(null);

  const { data: orders = [], isLoading, refetch } = trpc.orders.list.useQuery();

  const updateStatusMutation = trpc.admin.updateOrderStatus.useMutation({
    onSuccess: () => refetch(),
  });

  const statuses = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
  const statusLabels: Record<string, string> = {
    pending: "قيد الانتظار",
    confirmed: "تم التأكيد",
    shipped: "تم الشحن",
    delivered: "تم التسليم",
    cancelled: "ملغى",
  };

  const filteredOrders = orders.filter((order: any) => {
    const matchesSearch = order.orderNumber.includes(searchQuery);
    const matchesStatus = !filterStatus || order.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  if (!isAuthenticated) {
    return (
      <ScreenContainer className="bg-background items-center justify-center">
        <View className="gap-4 items-center">
          <Text className="text-2xl font-bold text-foreground">إدارة الطلبات</Text>
          <Text className="text-muted text-center">يجب تسجيل الدخول كمسؤول</Text>
        </View>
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
          <Text className="text-2xl font-bold text-foreground mt-2">إدارة الطلبات</Text>
        </View>

        <View className="p-4 gap-4">
          {/* Search */}
          <TextInput
            className="bg-surface rounded-lg px-4 py-3 text-foreground"
            placeholder="ابحث برقم الطلب..."
            placeholderTextColor="#687076"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />

          {/* Status Filter */}
          <View className="gap-2">
            <Text className="text-sm text-muted">تصفية حسب الحالة:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="gap-2">
              <Pressable
                className={`px-4 py-2 rounded-lg ${
                  filterStatus === null ? "bg-primary" : "bg-surface"
                }`}
                onPress={() => setFilterStatus(null)}
              >
                <Text
                  className={filterStatus === null ? "text-background font-semibold" : "text-foreground"}
                >
                  الكل
                </Text>
              </Pressable>

              {statuses.map((status) => (
                <Pressable
                  key={status}
                  className={`px-4 py-2 rounded-lg ${
                    filterStatus === status ? "bg-primary" : "bg-surface"
                  }`}
                  onPress={() => setFilterStatus(status)}
                >
                  <Text
                    className={
                      filterStatus === status ? "text-background font-semibold" : "text-foreground"
                    }
                  >
                    {statusLabels[status]}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {/* Orders List */}
          {isLoading ? (
            <View className="items-center justify-center py-8">
              <ActivityIndicator size="large" color="#0a7ea4" />
            </View>
          ) : filteredOrders.length === 0 ? (
            <View className="items-center justify-center py-8">
              <Text className="text-muted">لا توجد طلبات</Text>
            </View>
          ) : (
            <View className="gap-3">
              {filteredOrders.map((order: any) => (
                <View key={order.id} className="bg-surface rounded-lg p-4 gap-3">
                  <View className="flex-row justify-between items-start">
                    <View className="gap-1">
                      <Text className="text-foreground font-semibold">{order.orderNumber}</Text>
                      <Text className="text-xs text-muted">
                        {new Date(order.createdAt).toLocaleDateString("ar-SA")}
                      </Text>
                    </View>
                    <Text className="text-primary font-bold">{order.totalAmount} ر.س</Text>
                  </View>

                  {/* Current Status */}
                  <View className="bg-background rounded-lg p-2">
                    <Text className="text-xs text-muted">الحالة الحالية:</Text>
                    <Text className="text-foreground font-semibold">
                      {statusLabels[order.status] || order.status}
                    </Text>
                  </View>

                  {/* Status Update Buttons */}
                  <View className="gap-2">
                    <Text className="text-xs text-muted">تحديث الحالة:</Text>
                    <View className="flex-row flex-wrap gap-2">
                      {statuses.map((status) => (
                        <Pressable
                          key={status}
                          className={`flex-1 min-w-[45%] py-2 rounded-lg ${
                            order.status === status ? "bg-primary opacity-50" : "bg-primary"
                          }`}
                          onPress={() => {
                            if (order.status !== status) {
                              updateStatusMutation.mutate({
                                id: order.id,
                                status: status as any,
                              });
                            }
                          }}
                          disabled={order.status === status || updateStatusMutation.isPending}
                        >
                          <Text className="text-background text-xs font-semibold text-center">
                            {statusLabels[status]}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>

                  {/* View Details */}
                  <Pressable
                    className="bg-border rounded-lg py-2 items-center"
                    onPress={() => router.push({
                      pathname: "/admin/orders/[id]",
                      params: { id: order.id.toString() },
                    } as any)}
                  >
                    <Text className="text-foreground text-sm font-semibold">عرض التفاصيل</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
