import { ScrollView, Text, View, FlatList, Pressable, ActivityIndicator } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { trpc } from "@/lib/trpc";
import { useRouter } from "expo-router";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";

export default function CartScreen() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [couponCode, setCouponCode] = useState("");

  const { data: cartItems = [], isLoading, refetch } = trpc.cart.getItems.useQuery(
    undefined,
    { enabled: isAuthenticated }
  );

  const removeItemMutation = trpc.cart.removeItem.useMutation({
    onSuccess: () => refetch(),
  });

  const updateItemMutation = trpc.cart.updateItem.useMutation({
    onSuccess: () => refetch(),
  });

  if (!isAuthenticated) {
    return (
      <ScreenContainer className="bg-background items-center justify-center">
        <View className="gap-4 items-center">
          <Text className="text-2xl font-bold text-foreground">سلة التسوق</Text>
          <Text className="text-muted text-center">يجب تسجيل الدخول لعرض سلتك</Text>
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

  const totalPrice = cartItems.reduce((sum, item) => {
    return sum + (parseFloat(item.productId.toString()) * item.quantity);
  }, 0);

  return (
    <ScreenContainer className="bg-background">
      <View className="flex-1">
        {/* Header */}
        <View className="p-4 border-b border-border">
          <Text className="text-2xl font-bold text-foreground">سلة التسوق</Text>
          <Text className="text-sm text-muted mt-1">{cartItems.length} منتج</Text>
        </View>

        {/* Cart Items */}
        {isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#0a7ea4" />
          </View>
        ) : cartItems.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            <Text className="text-muted text-lg">السلة فارغة</Text>
            <Pressable
              className="bg-primary rounded-lg px-6 py-3 mt-4"
              onPress={() => router.push("/(tabs)/products" as any)}
            >
              <Text className="text-background font-semibold">متابعة التسوق</Text>
            </Pressable>
          </View>
        ) : (
          <ScrollView className="flex-1">
            <FlatList
              data={cartItems}
              keyExtractor={(item) => item.id.toString()}
              scrollEnabled={false}
              renderItem={({ item }) => (
                <View className="p-4 border-b border-border flex-row gap-3">
                  <View className="bg-border w-20 h-20 rounded-lg items-center justify-center">
                    <Text className="text-3xl">📦</Text>
                  </View>
                  <View className="flex-1 gap-2">
                    <Text className="text-foreground font-semibold">منتج #{item.productId}</Text>
                    <Text className="text-sm text-muted">الكمية: {item.quantity}</Text>
                    <View className="flex-row justify-between items-center mt-2">
                      <Text className="text-primary font-bold">السعر</Text>
                      <Pressable
                        className="bg-error px-3 py-1 rounded"
                        onPress={() => removeItemMutation.mutate(item.id)}
                      >
                        <Text className="text-background text-xs">حذف</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              )}
            />

            {/* Coupon Section */}
            <View className="p-4 gap-3 border-b border-border">
              <Text className="text-foreground font-semibold">كود الخصم</Text>
              <View className="flex-row gap-2">
                <View className="flex-1 bg-surface rounded-lg px-3 py-2 items-center justify-center">
                  <Text className="text-foreground">
                    {couponCode || "أدخل الكود"}
                  </Text>
                </View>
                <Pressable className="bg-primary rounded-lg px-4 py-2">
                  <Text className="text-background font-semibold">تطبيق</Text>
                </Pressable>
              </View>
            </View>

            {/* Summary */}
            <View className="p-4 gap-3">
              <View className="flex-row justify-between">
                <Text className="text-muted">المجموع الفرعي:</Text>
                <Text className="text-foreground font-semibold">{totalPrice} ر.س</Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-muted">الشحن:</Text>
                <Text className="text-foreground font-semibold">مجاني</Text>
              </View>
              <View className="flex-row justify-between border-t border-border pt-3">
                <Text className="text-foreground font-bold">الإجمالي:</Text>
                <Text className="text-primary font-bold text-lg">{totalPrice} ر.س</Text>
              </View>
            </View>
          </ScrollView>
        )}

        {/* Checkout Button */}
        {cartItems.length > 0 && (
          <View className="p-4 border-t border-border">
            <Pressable
              className="bg-primary rounded-lg py-4 items-center"
              onPress={() => router.push("/(tabs)/checkout" as any)}
            >
              <Text className="text-background font-bold text-lg">إتمام الشراء</Text>
            </Pressable>
          </View>
        )}
      </View>
    </ScreenContainer>
  );
}
