import { ScrollView, Text, View, Pressable, ActivityIndicator, TextInput } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { trpc } from "@/lib/trpc";
import { useRouter } from "expo-router";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";

export default function AdminCouponsScreen() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCoupon, setNewCoupon] = useState({
    code: "",
    discountType: "percentage",
    discountValue: "",
    minOrderAmount: "",
    maxUsage: "",
    expiryDate: "",
  });

  const { data: coupons = [], isLoading, refetch } = trpc.coupons.getAllCoupons.useQuery();

  const createCouponMutation = trpc.coupons.create.useMutation({
    onSuccess: () => {
      setNewCoupon({
        code: "",
        discountType: "percentage",
        discountValue: "",
        minOrderAmount: "",
        maxUsage: "",
        expiryDate: "",
      });
      setShowAddForm(false);
      refetch();
    },
  } as any);

  const handleAddCoupon = () => {
    if (!newCoupon.code || !newCoupon.discountValue) {
      alert("يرجى ملء جميع الحقول المطلوبة");
      return;
    }

    createCouponMutation.mutate({
      code: newCoupon.code.toUpperCase(),
      discountType: newCoupon.discountType as any,
      discountValue: parseFloat(newCoupon.discountValue),
      minOrderAmount: newCoupon.minOrderAmount ? parseFloat(newCoupon.minOrderAmount) : 0,
      maxUsage: newCoupon.maxUsage ? parseInt(newCoupon.maxUsage) : undefined,
      expiryDate: newCoupon.expiryDate || undefined,
      isActive: true,
    } as any);
  };

  const filteredCoupons = coupons.filter((c: any) =>
    c.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isAuthenticated) {
    return (
      <ScreenContainer className="bg-background items-center justify-center">
        <View className="gap-4 items-center">
          <Text className="text-2xl font-bold text-foreground">إدارة الكوبونات</Text>
          <Text className="text-muted text-center">يجب تسجيل الدخول كمسؤول</Text>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer className="bg-background">
      <ScrollView className="flex-1">
        {/* Header */}
        <View className="p-4 border-b border-border flex-row justify-between items-center">
          <View className="gap-1">
            <Pressable onPress={() => router.back()}>
              <Text className="text-primary text-lg">← رجوع</Text>
            </Pressable>
            <Text className="text-2xl font-bold text-foreground">إدارة الكوبونات</Text>
          </View>
          <Pressable
            className="bg-primary rounded-lg px-4 py-2"
            onPress={() => setShowAddForm(!showAddForm)}
          >
            <Text className="text-background font-semibold">{showAddForm ? "إلغاء" : "إضافة"}</Text>
          </Pressable>
        </View>

        <View className="p-4 gap-4">
          {/* Search */}
          <TextInput
            className="bg-surface rounded-lg px-4 py-3 text-foreground"
            placeholder="ابحث عن كوبون..."
            placeholderTextColor="#687076"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />

          {/* Add Coupon Form */}
          {showAddForm && (
            <View className="bg-surface rounded-lg p-4 gap-3 border border-border">
              <Text className="text-lg font-semibold text-foreground">إضافة كوبون جديد</Text>

              <View className="gap-2">
                <Text className="text-sm text-muted">الكود *</Text>
                <TextInput
                  className="bg-background rounded-lg px-3 py-2 text-foreground"
                  placeholder="مثال: SUMMER20"
                  placeholderTextColor="#687076"
                  value={newCoupon.code}
                  onChangeText={(text) => setNewCoupon({ ...newCoupon, code: text })}
                />
              </View>

              <View className="flex-row gap-3">
                <View className="flex-1 gap-2">
                  <Text className="text-sm text-muted">نوع الخصم</Text>
                  <View className="flex-row gap-2">
                    {["percentage", "fixed"].map((type) => (
                      <Pressable
                        key={type}
                        className={`flex-1 py-2 rounded-lg ${
                          newCoupon.discountType === type ? "bg-primary" : "bg-background"
                        }`}
                        onPress={() => setNewCoupon({ ...newCoupon, discountType: type })}
                      >
                        <Text
                          className={`text-center text-sm font-semibold ${
                            newCoupon.discountType === type
                              ? "text-background"
                              : "text-foreground"
                          }`}
                        >
                          {type === "percentage" ? "نسبة %" : "مبلغ ثابت"}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                <View className="flex-1 gap-2">
                  <Text className="text-sm text-muted">قيمة الخصم *</Text>
                  <TextInput
                    className="bg-background rounded-lg px-3 py-2 text-foreground"
                    placeholder="0"
                    placeholderTextColor="#687076"
                    value={newCoupon.discountValue}
                    onChangeText={(text) => setNewCoupon({ ...newCoupon, discountValue: text })}
                    keyboardType="decimal-pad"
                  />
                </View>
              </View>

              <View className="gap-2">
                <Text className="text-sm text-muted">الحد الأدنى للطلب</Text>
                <TextInput
                  className="bg-background rounded-lg px-3 py-2 text-foreground"
                  placeholder="0"
                  placeholderTextColor="#687076"
                  value={newCoupon.minOrderAmount}
                  onChangeText={(text) => setNewCoupon({ ...newCoupon, minOrderAmount: text })}
                  keyboardType="decimal-pad"
                />
              </View>

              <View className="flex-row gap-3">
                <View className="flex-1 gap-2">
                  <Text className="text-sm text-muted">الحد الأقصى للاستخدام</Text>
                  <TextInput
                    className="bg-background rounded-lg px-3 py-2 text-foreground"
                    placeholder="بدون حد"
                    placeholderTextColor="#687076"
                    value={newCoupon.maxUsage}
                    onChangeText={(text) => setNewCoupon({ ...newCoupon, maxUsage: text })}
                    keyboardType="number-pad"
                  />
                </View>

                <View className="flex-1 gap-2">
                  <Text className="text-sm text-muted">تاريخ الانتهاء</Text>
                  <TextInput
                    className="bg-background rounded-lg px-3 py-2 text-foreground"
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor="#687076"
                    value={newCoupon.expiryDate}
                    onChangeText={(text) => setNewCoupon({ ...newCoupon, expiryDate: text })}
                  />
                </View>
              </View>

              <Pressable
                className="bg-primary rounded-lg py-3 items-center mt-2"
                onPress={handleAddCoupon}
                disabled={createCouponMutation.isPending}
              >
                <Text className="text-background font-semibold">
                  {createCouponMutation.isPending ? "جاري الإضافة..." : "إضافة الكوبون"}
                </Text>
              </Pressable>
            </View>
          )}

          {/* Coupons List */}
          {isLoading ? (
            <View className="items-center justify-center py-8">
              <ActivityIndicator size="large" color="#0a7ea4" />
            </View>
          ) : filteredCoupons.length === 0 ? (
            <View className="items-center justify-center py-8">
              <Text className="text-muted">لا توجد كوبونات</Text>
            </View>
          ) : (
            <View className="gap-3">
              {filteredCoupons.map((coupon: any) => (
                <View key={coupon.id} className="bg-surface rounded-lg p-4 gap-2">
                  <View className="flex-row justify-between items-start">
                    <View className="gap-1">
                      <Text className="text-foreground font-bold text-lg">{coupon.code}</Text>
                  <Text className="text-xs text-muted">
                    {coupon.discountType === "percentage"
                      ? `خصم ${coupon.discountValue}%`
                      : `خصم ${coupon.discountValue} ر.س`}
                  </Text>
                  <Text className="text-xs text-muted">
                    الاستخدام: {coupon.usageCount || 0} مرة
                  </Text>
                    </View>
                    <View
                      className={`px-3 py-1 rounded-lg ${
                        coupon.isActive ? "bg-success" : "bg-error"
                      }`}
                    >
                      <Text className="text-background text-xs font-semibold">
                        {coupon.isActive ? "نشط" : "معطل"}
                      </Text>
                    </View>
                  </View>

                  <View className="bg-background rounded-lg p-2 gap-1">
                    {coupon.minOrderAmount > 0 && (
                      <Text className="text-xs text-muted">
                        الحد الأدنى: {coupon.minOrderAmount} ر.س
                      </Text>
                    )}
                    {coupon.maxUsage && (
                      <Text className="text-xs text-muted">
                        الحد الأقصى: {coupon.maxUsage} مرات
                      </Text>
                    )}
                    {coupon.expiryDate && (
                      <Text className="text-xs text-muted">
                        ينتهي في: {new Date(coupon.expiryDate).toLocaleDateString("ar-SA")}
                      </Text>
                    )}
                    <Text className="text-xs text-muted">
                      الاستخدام: {coupon.usageCount || 0} مرة
                    </Text>
                  </View>

                  <View className="flex-row gap-2">
                    <Pressable className="flex-1 bg-primary rounded-lg py-2 items-center">
                      <Text className="text-background text-sm font-semibold">تعديل</Text>
                    </Pressable>
                    <Pressable className="flex-1 bg-error rounded-lg py-2 items-center" onPress={() => {
                      if (confirm("هل تريد حذف هذا الكوبون؟")) {
                        // Delete coupon
                      }
                    }}>
                      <Text className="text-background text-sm font-semibold">حذف</Text>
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
