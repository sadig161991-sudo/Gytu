import { ScrollView, Text, View, FlatList, Pressable, ActivityIndicator, TextInput } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { trpc } from "@/lib/trpc";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useState } from "react";

export default function SearchScreen() {
  const router = useRouter();
  const { q } = useLocalSearchParams();
  const [searchQuery, setSearchQuery] = useState(q as string || "");

  const { data: searchResults = [], isLoading } = trpc.products.search.useQuery(
    searchQuery,
    { enabled: searchQuery.length > 0 }
  );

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
        <View className="p-4 border-b border-border gap-3">
          <Pressable onPress={() => router.back()}>
            <Text className="text-primary text-lg">← رجوع</Text>
          </Pressable>
          <View className="flex-row gap-2 items-center bg-surface rounded-full px-4 py-2">
            <Text className="text-muted">🔍</Text>
            <TextInput
              className="flex-1 text-foreground"
              placeholder="ابحث عن منتجات..."
              placeholderTextColor="#687076"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </View>

        {/* Search Results */}
        {searchQuery.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            <Text className="text-muted text-lg">ابدأ بالبحث عن المنتجات</Text>
          </View>
        ) : isLoading ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#0a7ea4" />
          </View>
        ) : searchResults.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            <Text className="text-muted text-lg">لا توجد نتائج</Text>
          </View>
        ) : (
          <FlatList
            data={searchResults}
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
