import { ScrollView, Text, View, Pressable, ActivityIndicator } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { trpc } from "@/lib/trpc";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";

export default function ProductDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const { isAuthenticated } = useAuth();
  const [quantity, setQuantity] = useState(1);

  const { data: product, isLoading } = trpc.products.getById.useQuery(
    parseInt(id as string),
    { enabled: !!id }
  );

  const { data: reviews = [] } = trpc.reviews.getProductReviews.useQuery(
    parseInt(id as string),
    { enabled: !!id }
  );

  const addToCartMutation = trpc.cart.addItem.useMutation({
    onSuccess: () => {
      router.push("/(tabs)/cart" as any);
    },
  });

  const addToFavoritesMutation = trpc.favorites.add.useMutation();

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      router.push("/oauth/login" as any);
      return;
    }
    addToCartMutation.mutate({
      productId: parseInt(id as string),
      quantity,
    });
  };

  const handleAddToFavorites = () => {
    if (!isAuthenticated) {
      router.push("/oauth/login" as any);
      return;
    }
    addToFavoritesMutation.mutate(parseInt(id as string));
  };

  if (isLoading) {
    return (
      <ScreenContainer className="bg-background items-center justify-center">
        <ActivityIndicator size="large" color="#0a7ea4" />
      </ScreenContainer>
    );
  }

  if (!product) {
    return (
      <ScreenContainer className="bg-background items-center justify-center">
        <Text className="text-muted text-lg">المنتج غير موجود</Text>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer className="bg-background">
      <ScrollView className="flex-1">
        {/* Header */}
        <View className="p-4 border-b border-border flex-row justify-between items-center">
          <Pressable onPress={() => router.back()}>
            <Text className="text-primary text-lg">← رجوع</Text>
          </Pressable>
          <Pressable onPress={handleAddToFavorites}>
            <Text className="text-2xl">❤️</Text>
          </Pressable>
        </View>

        {/* Product Image */}
        <View className="bg-border h-64 items-center justify-center">
          <Text className="text-8xl">📦</Text>
        </View>

        {/* Product Info */}
        <View className="p-4 gap-3">
          <View className="gap-1">
            <Text className="text-2xl font-bold text-foreground">{product.name}</Text>
            <Text className="text-sm text-muted">{product.category}</Text>
          </View>

          {/* Rating */}
          <View className="flex-row items-center gap-2">
            <Text className="text-lg">⭐ {product.rating}</Text>
            <Text className="text-sm text-muted">({product.reviewCount} تقييم)</Text>
          </View>

          {/* Price */}
          <View className="gap-1">
            <Text className="text-3xl font-bold text-primary">{product.price} ر.س</Text>
            {product.originalPrice && (
              <Text className="text-sm text-muted line-through">{product.originalPrice} ر.س</Text>
            )}
          </View>

          {/* Stock Status */}
          <View className="flex-row items-center gap-2">
            <Text className={product.stock > 0 ? "text-success" : "text-error"}>
              {product.stock > 0 ? "✓ متوفر" : "✗ غير متوفر"}
            </Text>
            <Text className="text-sm text-muted">({product.stock} قطعة)</Text>
          </View>

          {/* Description */}
          <View className="gap-2 border-t border-border pt-4">
            <Text className="text-foreground font-semibold">الوصف</Text>
            <Text className="text-muted leading-relaxed">{product.description}</Text>
          </View>

          {/* Reviews */}
          {reviews.length > 0 && (
            <View className="gap-2 border-t border-border pt-4">
              <Text className="text-foreground font-semibold">التقييمات</Text>
              {reviews.slice(0, 3).map((review) => (
                <View key={review.id} className="bg-surface rounded-lg p-3 gap-1">
                  <View className="flex-row justify-between">
                    <Text className="text-warning">⭐ {review.rating}</Text>
                    <Text className="text-xs text-muted">
                      {new Date(review.createdAt).toLocaleDateString("ar-SA")}
                    </Text>
                  </View>
                  {review.comment && (
                    <Text className="text-sm text-foreground">{review.comment}</Text>
                  )}
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Bottom Action Bar */}
      <View className="p-4 border-t border-border gap-3">
        {/* Quantity Selector */}
        <View className="flex-row items-center justify-between bg-surface rounded-lg p-3">
          <Text className="text-foreground font-semibold">الكمية:</Text>
          <View className="flex-row items-center gap-3">
            <Pressable
              className="bg-primary rounded-lg px-3 py-1"
              onPress={() => setQuantity(Math.max(1, quantity - 1))}
            >
              <Text className="text-background">−</Text>
            </Pressable>
            <Text className="text-foreground font-semibold w-8 text-center">{quantity}</Text>
            <Pressable
              className="bg-primary rounded-lg px-3 py-1"
              onPress={() => setQuantity(quantity + 1)}
            >
              <Text className="text-background">+</Text>
            </Pressable>
          </View>
        </View>

        {/* Add to Cart Button */}
        <Pressable
          className="bg-primary rounded-lg py-4 items-center"
          onPress={handleAddToCart}
          disabled={product.stock === 0 || addToCartMutation.isPending}
        >
          <Text className="text-background font-bold text-lg">
            {addToCartMutation.isPending ? "جاري الإضافة..." : "أضف إلى السلة"}
          </Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}
