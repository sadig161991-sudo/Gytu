import { ScrollView, Text, View, Pressable, Switch, ActivityIndicator } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { trpc } from "@/lib/trpc";
import { useRouter } from "expo-router";
import { useAuth } from "@/hooks/use-auth";
import { useState, useEffect } from "react";

export default function NotificationSettingsScreen() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [preferences, setPreferences] = useState({
    orderUpdates: true,
    promotions: true,
    newArrivals: true,
    paymentNotifications: true,
    deliveryUpdates: true,
    emailNotifications: true,
    pushNotifications: true,
  });

  const { data: currentPreferences, isLoading } = trpc.notifications.getPreferences.useQuery();
  const updatePreferencesMutation = trpc.notifications.updatePreferences.useMutation();

  useEffect(() => {
    if (currentPreferences) {
      setPreferences({
        orderUpdates: currentPreferences.orderUpdates ?? true,
        promotions: currentPreferences.promotions ?? true,
        newArrivals: currentPreferences.newArrivals ?? true,
        paymentNotifications: currentPreferences.paymentNotifications ?? true,
        deliveryUpdates: currentPreferences.deliveryUpdates ?? true,
        emailNotifications: currentPreferences.emailNotifications ?? true,
        pushNotifications: currentPreferences.pushNotifications ?? true,
      });
    }
  }, [currentPreferences]);

  const handleToggle = async (key: keyof typeof preferences) => {
    const newPreferences = {
      ...preferences,
      [key]: !preferences[key],
    };
    setPreferences(newPreferences);
    await updatePreferencesMutation.mutateAsync(newPreferences as any);
  };

  if (!isAuthenticated) {
    return (
      <ScreenContainer className="bg-background items-center justify-center">
        <View className="gap-4 items-center">
          <Text className="text-2xl font-bold text-foreground">إعدادات الإشعارات</Text>
          <Text className="text-muted text-center">يجب تسجيل الدخول</Text>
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
          <Text className="text-2xl font-bold text-foreground mt-2">إعدادات الإشعارات</Text>
          <Text className="text-sm text-muted mt-1">تحكم في الإشعارات التي تتلقاها</Text>
        </View>

        <View className="p-4 gap-6">
          {/* Notification Types */}
          <View className="gap-3">
            <Text className="text-lg font-semibold text-foreground">أنواع الإشعارات</Text>

            {/* Order Updates */}
            <View className="bg-surface rounded-lg p-4 flex-row justify-between items-center">
              <View className="gap-1 flex-1">
                <Text className="text-foreground font-semibold">تحديثات الطلبات</Text>
                <Text className="text-xs text-muted">إشعارات حول حالة طلباتك</Text>
              </View>
              <Switch
                value={preferences.orderUpdates}
                onValueChange={() => handleToggle("orderUpdates")}
                trackColor={{ false: "#ccc", true: "#0a7ea4" }}
              />
            </View>

            {/* Promotions */}
            <View className="bg-surface rounded-lg p-4 flex-row justify-between items-center">
              <View className="gap-1 flex-1">
                <Text className="text-foreground font-semibold">العروض والخصومات</Text>
                <Text className="text-xs text-muted">اطلع على أحدث العروض</Text>
              </View>
              <Switch
                value={preferences.promotions}
                onValueChange={() => handleToggle("promotions")}
                trackColor={{ false: "#ccc", true: "#0a7ea4" }}
              />
            </View>

            {/* New Arrivals */}
            <View className="bg-surface rounded-lg p-4 flex-row justify-between items-center">
              <View className="gap-1 flex-1">
                <Text className="text-foreground font-semibold">المنتجات الجديدة</Text>
                <Text className="text-xs text-muted">تنبيهات عن المنتجات الجديدة</Text>
              </View>
              <Switch
                value={preferences.newArrivals}
                onValueChange={() => handleToggle("newArrivals")}
                trackColor={{ false: "#ccc", true: "#0a7ea4" }}
              />
            </View>

            {/* Payment Notifications */}
            <View className="bg-surface rounded-lg p-4 flex-row justify-between items-center">
              <View className="gap-1 flex-1">
                <Text className="text-foreground font-semibold">إشعارات الدفع</Text>
                <Text className="text-xs text-muted">تأكيدات الدفع والفواتير</Text>
              </View>
              <Switch
                value={preferences.paymentNotifications}
                onValueChange={() => handleToggle("paymentNotifications")}
                trackColor={{ false: "#ccc", true: "#0a7ea4" }}
              />
            </View>

            {/* Delivery Updates */}
            <View className="bg-surface rounded-lg p-4 flex-row justify-between items-center">
              <View className="gap-1 flex-1">
                <Text className="text-foreground font-semibold">تحديثات التوصيل</Text>
                <Text className="text-xs text-muted">معلومات عن توصيل طلباتك</Text>
              </View>
              <Switch
                value={preferences.deliveryUpdates}
                onValueChange={() => handleToggle("deliveryUpdates")}
                trackColor={{ false: "#ccc", true: "#0a7ea4" }}
              />
            </View>
          </View>

          {/* Notification Channels */}
          <View className="gap-3">
            <Text className="text-lg font-semibold text-foreground">قنوات الإشعارات</Text>

            {/* Email Notifications */}
            <View className="bg-surface rounded-lg p-4 flex-row justify-between items-center">
              <View className="gap-1 flex-1">
                <Text className="text-foreground font-semibold">إشعارات البريد الإلكتروني</Text>
                <Text className="text-xs text-muted">استقبل الإشعارات عبر البريد</Text>
              </View>
              <Switch
                value={preferences.emailNotifications}
                onValueChange={() => handleToggle("emailNotifications")}
                trackColor={{ false: "#ccc", true: "#0a7ea4" }}
              />
            </View>

            {/* Push Notifications */}
            <View className="bg-surface rounded-lg p-4 flex-row justify-between items-center">
              <View className="gap-1 flex-1">
                <Text className="text-foreground font-semibold">إشعارات فورية</Text>
                <Text className="text-xs text-muted">استقبل إشعارات فورية على الجهاز</Text>
              </View>
              <Switch
                value={preferences.pushNotifications}
                onValueChange={() => handleToggle("pushNotifications")}
                trackColor={{ false: "#ccc", true: "#0a7ea4" }}
              />
            </View>
          </View>

          {/* Info Box */}
          <View className="bg-primary/10 rounded-lg p-4 gap-2 border border-primary">
            <Text className="text-sm text-foreground font-semibold">💡 نصيحة</Text>
            <Text className="text-xs text-foreground leading-relaxed">
              يمكنك تخصيص الإشعارات حسب احتياجاتك. سيتم حفظ تفضيلاتك تلقائياً.
            </Text>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
