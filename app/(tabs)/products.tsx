import { ScrollView, Text, View, FlatList, Pressable, ActivityIndicator } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { trpc } from "@/lib/trpc";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useState } from "react";

export default function ProductsScreen() {
  const router = useRouter();
  const { category } = useLocalSearchParams();
  const [sortBy, setSortBy] = useState<"price" | "rating" | "newest">("newest");
  const [minPrice, setMinPrice] = useState<number | undefined>();
  const [maxPrice, setMaxPrice] = useState<number | undefined>();

  const { data: products = [], isLoading } = trpc.products.filter.useQuery({
    minPrice,
    maxPrice,
    category: category as string | undefined,
    sortBy,
  });

  const handleProductPress = (productId: number) => {
    router.push({
      pathname: "/(tabs)/product/[id]",
      params: { id: productId.toString() },
    } as any);
  };

  return (
    <ScreenContainer className="bg-background">
      <View className="flex-1">
        {/* Header */}
        <View className="p-4 border-b border-border">
          <Pressable onPress={() => router.back()}>
            <Text className="text-primary text-lg">← رجوع</Text>
          </Pressable>
          <Text className="text-2xl font-bold text-foreground mt-2">
            {category ? `${category}` : "جميع المنتجات"}
          </Text>
        </View>

        {/* Filter Bar */}
        <View className="p-4 border-b border-border gap-2">
          <View className="flex-row gap-2">
            {["newest", "price", "rating"].map((sort) => (
              <Pressable
                key={sort}
                className={`px-3 py-2 rounded-full ${
                  sortBy === sort ? "bg-primary" : "bg-surface"
                }`}
                onPress={() => setSortBy(sort as any)}
              >
                <Text
                  className={`text-sm ${
                    sortBy === sort ? "text-background font-semibold" : "text-foreground"
                  }`}
                >
                  {sort === "newest" ? "الأحدث" : sort === "price" ? "السعر" : "التقييم"}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Products List */}
        {isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#0a7ea4" />
          </View>
        ) : products.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            <Text className="text-muted text-lg">لا توجد منتجات</Text>
          </View>
        ) : (
          <FlatList
            data={products}
            keyExtractor={(item) => item.id.toString()}
            numColumns={2}
            columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }}
            contentContainerStyle={{ paddingVertical: 12, gap: 12 }}
            renderItem={({ item }) => (
              <Pressable
                className="flex-1 bg-surface rounded-lg overflow-hidden"
                onPress={() => handleProductPress(item.id)}
              >
                <View className="bg-border h-40 items-center justify-center">
                  <Text className="text-5xl">📦</Text>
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
                  <Pressable className="bg-primary rounded-lg py-2 items-center mt-2">
                    <Text className="text-background text-sm font-semibold">أضف للسلة</Text>
                  </Pressable>
                </View>
              </Pressable>
            )}
          />
        )}
      </View>
    </ScreenContainer>
  );
}
