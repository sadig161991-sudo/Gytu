import { ScrollView, Text, View, TouchableOpacity, FlatList, Pressable, Image, ActivityIndicator } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { useAuth } from "@/hooks/use-auth";
import { trpc } from "@/lib/trpc";
import { useRouter } from "expo-router";
import { useState } from "react";
import { cn } from "@/lib/utils";

export default function HomeScreen() {
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch featured products
  const { data: featuredProducts = [], isLoading } = trpc.products.list.useQuery(
    { limit: 10, offset: 0 },
    { enabled: true }
  );

  const handleProductPress = (productId: number) => {
    router.push({
      pathname: "/(tabs)/product/[id]",
      params: { id: productId.toString() },
    } as any);
  };

  const handleSearch = () => {
    if (searchQuery.trim()) {
      router.push({
        pathname: "/(tabs)/search",
        params: { q: searchQuery },
      } as any);
    }
  };

  const handleLoginPress = () => {
    router.push("/oauth/login" as any);
  };

  return (
    <ScreenContainer className="bg-background">
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} className="flex-1">
        <View className="gap-4 p-4">
          {/* Header with greeting */}
          <View className="gap-2 mb-2">
            <Text className="text-3xl font-bold text-foreground">
              {isAuthenticated ? `مرحباً ${user?.name || "بك"}` : "مرحباً بك في ShopHub"}
            </Text>
            <Text className="text-sm text-muted">اكتشف أفضل المنتجات والعروض</Text>
          </View>

          {/* Search Bar */}
          <View className="flex-row gap-2 items-center">
            <Pressable
              className="flex-1 bg-surface rounded-full px-4 py-3 flex-row items-center gap-2"
              onPress={() => router.push("/(tabs)/search" as any)}
            >
              <Text className="text-muted">🔍</Text>
              <Text className="text-muted text-sm">ابحث عن منتجات...</Text>
            </Pressable>
            <Pressable
              className="bg-primary rounded-full p-3"
              onPress={() => router.push("/(tabs)/cart" as any)}
            >
              <Text className="text-lg">🛒</Text>
            </Pressable>
          </View>

          {/* Categories Section */}
          <View className="gap-2">
            <Text className="text-lg font-semibold text-foreground">الفئات</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="gap-2">
              {["الكل", "إلكترونيات", "ملابس", "كتب", "أثاث"].map((category) => (
                <Pressable
                  key={category}
                  className="bg-surface rounded-full px-4 py-2"
                  onPress={() => router.push({
                    pathname: "/(tabs)/products",
                    params: { category },
                  } as any)}
                >
                  <Text className="text-foreground text-sm">{category}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {/* Featured Products Section */}
          <View className="gap-2">
            <View className="flex-row justify-between items-center">
              <Text className="text-lg font-semibold text-foreground">المنتجات المميزة</Text>
              <Pressable onPress={() => router.push("/(tabs)/products" as any)}>
                <Text className="text-primary text-sm">عرض الكل →</Text>
              </Pressable>
            </View>

            {isLoading ? (
              <ActivityIndicator size="large" color="#0a7ea4" />
            ) : (
              <FlatList
                data={featuredProducts}
                keyExtractor={(item) => item.id.toString()}
                numColumns={2}
                scrollEnabled={false}
                columnWrapperStyle={{ gap: 12 }}
                renderItem={({ item }) => (
                  <Pressable
                    className="flex-1 bg-surface rounded-lg overflow-hidden"
                    onPress={() => handleProductPress(item.id)}
                  >
                    <View className="bg-border h-32 items-center justify-center">
                      <Text className="text-4xl">📦</Text>
                    </View>
                    <View className="p-3 gap-1">
                      <Text className="text-sm font-semibold text-foreground" numberOfLines={2}>
                        {item.name}
                      </Text>
                      <Text className="text-xs text-muted">{item.category}</Text>
                      <View className="flex-row justify-between items-center mt-2">
                        <Text className="text-primary font-bold">{item.price} ر.س</Text>
                        <Text className="text-xs text-warning">⭐ {item.rating}</Text>
                      </View>
                    </View>
                  </Pressable>
                )}
                contentContainerStyle={{ gap: 12 }}
              />
            )}
          </View>

          {/* Special Offers Banner */}
          <Pressable className="bg-primary rounded-lg p-4 gap-2">
            <Text className="text-background font-bold text-lg">عروض خاصة اليوم</Text>
            <Text className="text-background text-sm">احصل على خصم يصل إلى 50% على المنتجات المختارة</Text>
            <Text className="text-background text-xs mt-2">اضغط لعرض العروض →</Text>
          </Pressable>

          {/* Auth Section */}
          {!isAuthenticated && (
            <View className="bg-surface rounded-lg p-4 gap-3">
              <Text className="text-foreground font-semibold">سجل دخولك للاستمتاع بالمزايا</Text>
              <Pressable
                className="bg-primary rounded-lg py-3 items-center"
                onPress={handleLoginPress}
              >
                <Text className="text-background font-semibold">تسجيل الدخول</Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
