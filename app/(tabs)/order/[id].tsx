import { ScrollView, Text, View, Pressable, ActivityIndicator } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { trpc } from "@/lib/trpc";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useState } from "react";

export default function OrderDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();

  const { data: order, isLoading } = trpc.orders.getById.useQuery(
    parseInt(id as string),
    { enabled: !!id }
  );

  const statusSteps = [
    { status: "pending", label: "قيد الانتظار", icon: "⏳" },
    { status: "confirmed", label: "تم التأكيد", icon: "✓" },
    { status: "shipped", label: "تم الشحن", icon: "📦" },
    { status: "delivered", label: "تم التسليم", icon: "✓✓" },
  ];

  const currentStepIndex = statusSteps.findIndex((s) => s.status === order?.status);

  if (isLoading) {
    return (
      <ScreenContainer className="bg-background items-center justify-center">
        <ActivityIndicator size="large" color="#0a7ea4" />
      </ScreenContainer>
    );
  }

  if (!order) {
    return (
      <ScreenContainer className="bg-background items-center justify-center">
        <Text className="text-muted text-lg">الطلب غير موجود</Text>
      </ScreenContainer>
    );
  }

  const shippingAddress = JSON.parse(order.shippingAddress || "{}");
  const items = JSON.parse(order.items || "[]");

  return (
    <ScreenContainer className="bg-background">
      <ScrollView className="flex-1">
        {/* Header */}
        <View className="p-4 border-b border-border">
          <Pressable onPress={() => router.back()}>
            <Text className="text-primary text-lg">← رجوع</Text>
          </Pressable>
          <Text className="text-2xl font-bold text-foreground mt-2">تفاصيل الطلب</Text>
          <Text className="text-sm text-muted mt-1">{order.orderNumber}</Text>
        </View>

        <View className="p-4 gap-6">
          {/* Order Status */}
          <View className="gap-4">
            <Text className="text-lg font-semibold text-foreground">حالة الطلب</Text>
            
            {/* Status Timeline */}
            <View className="gap-3">
              {statusSteps.map((step, index) => (
                <View key={step.status} className="flex-row items-center gap-3">
                  <View
                    className={`w-10 h-10 rounded-full items-center justify-center ${
                      index <= currentStepIndex
                        ? "bg-success"
                        : "bg-border"
                    }`}
                  >
                    <Text className="text-lg">{step.icon}</Text>
                  </View>
                  <View className="flex-1">
                    <Text
                      className={`font-semibold ${
                        index <= currentStepIndex
                          ? "text-foreground"
                          : "text-muted"
                      }`}
                    >
                      {step.label}
                    </Text>
                  </View>
                  {index <= currentStepIndex && (
                    <Text className="text-success text-sm">✓</Text>
                  )}
                </View>
              ))}
            </View>
          </View>

          {/* Shipping Address */}
          <View className="gap-3 border-t border-border pt-4">
            <Text className="text-lg font-semibold text-foreground">عنوان التسليم</Text>
            
            <View className="bg-surface rounded-lg p-3 gap-2">
              <Text className="text-foreground font-semibold">{shippingAddress.fullName}</Text>
              <Text className="text-sm text-muted">{shippingAddress.street}</Text>
              <Text className="text-sm text-muted">{shippingAddress.city}</Text>
              <Text className="text-sm text-muted">{shippingAddress.phoneNumber}</Text>
            </View>
          </View>

          {/* Payment Method */}
          <View className="gap-3 border-t border-border pt-4">
            <Text className="text-lg font-semibold text-foreground">طريقة الدفع</Text>
            
            <View className="bg-surface rounded-lg p-3">
              <Text className="text-foreground">
                {order.paymentMethod === "cod"
                  ? "الدفع عند الاستلام"
                  : order.paymentMethod === "card"
                  ? "بطاقة بنكية"
                  : "محفظة إلكترونية"}
              </Text>
              <Text className="text-sm text-muted mt-1">
                الحالة: {order.paymentStatus === "completed" ? "مكتملة" : "قيد الانتظار"}
              </Text>
            </View>
          </View>

          {/* Order Items */}
          <View className="gap-3 border-t border-border pt-4">
            <Text className="text-lg font-semibold text-foreground">المنتجات</Text>
            
            {items.map((item: any, index: number) => (
              <View key={index} className="bg-surface rounded-lg p-3 flex-row gap-3">
                <View className="bg-border w-16 h-16 rounded-lg items-center justify-center">
                  <Text className="text-2xl">📦</Text>
                </View>
                <View className="flex-1 gap-1">
                  <Text className="text-foreground font-semibold">منتج #{item.productId}</Text>
                  <Text className="text-sm text-muted">الكمية: {item.quantity}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* Order Summary */}
          <View className="gap-3 border-t border-border pt-4">
            <Text className="text-lg font-semibold text-foreground">ملخص الطلب</Text>
            
            <View className="bg-surface rounded-lg p-3 gap-2">
              <View className="flex-row justify-between">
                <Text className="text-muted">المجموع الفرعي:</Text>
                <Text className="text-foreground font-semibold">{order.totalAmount} ر.س</Text>
              </View>
              
              {order.discountAmount && parseFloat(order.discountAmount.toString()) > 0 && (
                <View className="flex-row justify-between">
                  <Text className="text-muted">الخصم:</Text>
                  <Text className="text-success font-semibold">-{order.discountAmount} ر.س</Text>
                </View>
              )}
              
              {order.taxAmount && parseFloat(order.taxAmount.toString()) > 0 && (
                <View className="flex-row justify-between">
                  <Text className="text-muted">الضرائب:</Text>
                  <Text className="text-foreground font-semibold">{order.taxAmount} ر.س</Text>
                </View>
              )}
              
              <View className="flex-row justify-between border-t border-border pt-2">
                <Text className="text-foreground font-bold">الإجمالي:</Text>
                <Text className="text-primary font-bold text-lg">{order.totalAmount} ر.س</Text>
              </View>
            </View>
          </View>

          {/* Order Date */}
          <View className="gap-3 border-t border-border pt-4">
            <Text className="text-sm text-muted">
              تاريخ الطلب: {new Date(order.createdAt).toLocaleDateString("ar-SA")}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Action Buttons */}
      <View className="p-4 border-t border-border gap-3">
        <Pressable
          className="bg-primary rounded-lg py-3 items-center"
          onPress={() => router.push("/(tabs)" as any)}
        >
          <Text className="text-background font-semibold">العودة للرئيسية</Text>
        </Pressable>
        
        <Pressable
          className="bg-surface rounded-lg py-3 items-center border border-border"
          onPress={() => router.push("/(tabs)/products" as any)}
        >
          <Text className="text-foreground font-semibold">متابعة التسوق</Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}
