import { ScrollView, Text, View, Pressable, ActivityIndicator, TextInput } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { trpc } from "@/lib/trpc";
import { useRouter } from "expo-router";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";

export default function CheckoutScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "card" | "wallet">("cod");
  const [fullName, setFullName] = useState(user?.name || "");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");

  const { data: cartItems = [] } = trpc.cart.getItems.useQuery();
  const { data: userAddresses = [] } = trpc.addresses.list.useQuery();

  const createOrderMutation = trpc.orders.create.useMutation({
    onSuccess: (data) => {
      router.push({
        pathname: "/(tabs)/order/[id]",
        params: { id: data.toString() },
      } as any);
    },
  });

  const totalPrice = cartItems.reduce((sum, item) => {
    return sum + (parseFloat(item.productId.toString()) * item.quantity);
  }, 0);

  const handlePlaceOrder = async () => {
    if (!fullName || !phoneNumber || !address || !city) {
      alert("يرجى ملء جميع الحقول");
      return;
    }

    const orderNumber = `ORD-${Date.now()}`;
    const shippingAddress = JSON.stringify({
      fullName,
      phoneNumber,
      street: address,
      city,
    });

    createOrderMutation.mutate({
      orderNumber,
      totalAmount: totalPrice,
      discountAmount: 0,
      taxAmount: 0,
      shippingAddress,
      paymentMethod,
      items: JSON.stringify(cartItems),
    });
  };

  return (
    <ScreenContainer className="bg-background">
      <ScrollView className="flex-1">
        {/* Header */}
        <View className="p-4 border-b border-border">
          <Pressable onPress={() => router.back()}>
            <Text className="text-primary text-lg">← رجوع</Text>
          </Pressable>
          <Text className="text-2xl font-bold text-foreground mt-2">إتمام الشراء</Text>
        </View>

        <View className="p-4 gap-6">
          {/* Shipping Address */}
          <View className="gap-3">
            <Text className="text-lg font-semibold text-foreground">عنوان التسليم</Text>
            
            <View className="gap-2">
              <Text className="text-sm text-muted">الاسم الكامل</Text>
              <TextInput
                className="bg-surface rounded-lg px-4 py-3 text-foreground"
                placeholder="أدخل اسمك الكامل"
                placeholderTextColor="#687076"
                value={fullName}
                onChangeText={setFullName}
              />
            </View>

            <View className="gap-2">
              <Text className="text-sm text-muted">رقم الهاتف</Text>
              <TextInput
                className="bg-surface rounded-lg px-4 py-3 text-foreground"
                placeholder="أدخل رقم الهاتف"
                placeholderTextColor="#687076"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                keyboardType="phone-pad"
              />
            </View>

            <View className="gap-2">
              <Text className="text-sm text-muted">العنوان</Text>
              <TextInput
                className="bg-surface rounded-lg px-4 py-3 text-foreground"
                placeholder="أدخل العنوان"
                placeholderTextColor="#687076"
                value={address}
                onChangeText={setAddress}
              />
            </View>

            <View className="gap-2">
              <Text className="text-sm text-muted">المدينة</Text>
              <TextInput
                className="bg-surface rounded-lg px-4 py-3 text-foreground"
                placeholder="أدخل المدينة"
                placeholderTextColor="#687076"
                value={city}
                onChangeText={setCity}
              />
            </View>
          </View>

          {/* Payment Method */}
          <View className="gap-3 border-t border-border pt-4">
            <Text className="text-lg font-semibold text-foreground">طريقة الدفع</Text>
            
            {[
              { id: "cod", label: "الدفع عند الاستلام", icon: "💵" },
              { id: "card", label: "بطاقة بنكية", icon: "💳" },
              { id: "wallet", label: "محفظة إلكترونية", icon: "📱" },
            ].map((method) => (
              <Pressable
                key={method.id}
                className={`flex-row items-center gap-3 p-3 rounded-lg border ${
                  paymentMethod === method.id
                    ? "bg-primary border-primary"
                    : "bg-surface border-border"
                }`}
                onPress={() => setPaymentMethod(method.id as any)}
              >
                <View
                  className={`w-5 h-5 rounded-full border-2 items-center justify-center ${
                    paymentMethod === method.id
                      ? "border-background bg-background"
                      : "border-muted"
                  }`}
                >
                  {paymentMethod === method.id && (
                    <View className="w-2 h-2 bg-primary rounded-full" />
                  )}
                </View>
                <Text className="text-lg">{method.icon}</Text>
                <Text
                  className={`flex-1 font-semibold ${
                    paymentMethod === method.id
                      ? "text-background"
                      : "text-foreground"
                  }`}
                >
                  {method.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Order Summary */}
          <View className="gap-3 border-t border-border pt-4">
            <Text className="text-lg font-semibold text-foreground">ملخص الطلب</Text>
            
            <View className="flex-row justify-between">
              <Text className="text-muted">عدد المنتجات:</Text>
              <Text className="text-foreground font-semibold">{cartItems.length}</Text>
            </View>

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
        </View>
      </ScrollView>

      {/* Place Order Button */}
      <View className="p-4 border-t border-border">
        <Pressable
          className="bg-primary rounded-lg py-4 items-center"
          onPress={handlePlaceOrder}
          disabled={createOrderMutation.isPending}
        >
          <Text className="text-background font-bold text-lg">
            {createOrderMutation.isPending ? "جاري المعالجة..." : "تأكيد الطلب"}
          </Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}
