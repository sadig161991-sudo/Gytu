import { ScrollView, Text, View, Pressable, ActivityIndicator, TextInput, FlatList } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { trpc } from "@/lib/trpc";
import { useRouter } from "expo-router";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";

export default function AdminProductsScreen() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: "",
    description: "",
    price: "",
    stock: "",
    category: "",
  });

  const { data: products = [], isLoading, refetch } = trpc.products.list.useQuery();

  const createProductMutation = trpc.products.create.useMutation({
    onSuccess: () => {
      setNewProduct({ name: "", description: "", price: "", stock: "", category: "" });
      setShowAddForm(false);
      refetch();
    },
  });

  const deleteProductMutation = trpc.admin.deleteProduct.useMutation({
    onSuccess: () => refetch(),
  });

  const handleAddProduct = () => {
    if (!newProduct.name || !newProduct.price || !newProduct.stock) {
      alert("يرجى ملء جميع الحقول المطلوبة");
      return;
    }

    createProductMutation.mutate({
      name: newProduct.name,
      description: newProduct.description,
      price: parseFloat(newProduct.price),
      stock: parseInt(newProduct.stock),
      category: newProduct.category || "عام",
    });
  };

  const filteredProducts = products.filter((p: any) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isAuthenticated) {
    return (
      <ScreenContainer className="bg-background items-center justify-center">
        <View className="gap-4 items-center">
          <Text className="text-2xl font-bold text-foreground">إدارة المنتجات</Text>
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
            <Text className="text-2xl font-bold text-foreground">إدارة المنتجات</Text>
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
            placeholder="ابحث عن منتج..."
            placeholderTextColor="#687076"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />

          {/* Add Product Form */}
          {showAddForm && (
            <View className="bg-surface rounded-lg p-4 gap-3 border border-border">
              <Text className="text-lg font-semibold text-foreground">إضافة منتج جديد</Text>

              <View className="gap-2">
                <Text className="text-sm text-muted">اسم المنتج *</Text>
                <TextInput
                  className="bg-background rounded-lg px-3 py-2 text-foreground"
                  placeholder="أدخل اسم المنتج"
                  placeholderTextColor="#687076"
                  value={newProduct.name}
                  onChangeText={(text) => setNewProduct({ ...newProduct, name: text })}
                />
              </View>

              <View className="gap-2">
                <Text className="text-sm text-muted">الوصف</Text>
                <TextInput
                  className="bg-background rounded-lg px-3 py-2 text-foreground"
                  placeholder="أدخل وصف المنتج"
                  placeholderTextColor="#687076"
                  value={newProduct.description}
                  onChangeText={(text) => setNewProduct({ ...newProduct, description: text })}
                  multiline
                />
              </View>

              <View className="flex-row gap-3">
                <View className="flex-1 gap-2">
                  <Text className="text-sm text-muted">السعر *</Text>
                  <TextInput
                    className="bg-background rounded-lg px-3 py-2 text-foreground"
                    placeholder="0.00"
                    placeholderTextColor="#687076"
                    value={newProduct.price}
                    onChangeText={(text) => setNewProduct({ ...newProduct, price: text })}
                    keyboardType="decimal-pad"
                  />
                </View>

                <View className="flex-1 gap-2">
                  <Text className="text-sm text-muted">المخزون *</Text>
                  <TextInput
                    className="bg-background rounded-lg px-3 py-2 text-foreground"
                    placeholder="0"
                    placeholderTextColor="#687076"
                    value={newProduct.stock}
                    onChangeText={(text) => setNewProduct({ ...newProduct, stock: text })}
                    keyboardType="number-pad"
                  />
                </View>
              </View>

              <View className="gap-2">
                <Text className="text-sm text-muted">الفئة</Text>
                <TextInput
                  className="bg-background rounded-lg px-3 py-2 text-foreground"
                  placeholder="أدخل الفئة"
                  placeholderTextColor="#687076"
                  value={newProduct.category}
                  onChangeText={(text) => setNewProduct({ ...newProduct, category: text })}
                />
              </View>

              <Pressable
                className="bg-primary rounded-lg py-3 items-center mt-2"
                onPress={handleAddProduct}
                disabled={createProductMutation.isPending}
              >
                <Text className="text-background font-semibold">
                  {createProductMutation.isPending ? "جاري الإضافة..." : "إضافة المنتج"}
                </Text>
              </Pressable>
            </View>
          )}

          {/* Products List */}
          {isLoading ? (
            <View className="items-center justify-center py-8">
              <ActivityIndicator size="large" color="#0a7ea4" />
            </View>
          ) : filteredProducts.length === 0 ? (
            <View className="items-center justify-center py-8">
              <Text className="text-muted">لا توجد منتجات</Text>
            </View>
          ) : (
            <View className="gap-3">
              {filteredProducts.map((product: any) => (
                <View key={product.id} className="bg-surface rounded-lg p-4 gap-2">
                  <View className="flex-row justify-between items-start">
                    <View className="flex-1 gap-1">
                      <Text className="text-foreground font-semibold">{product.name}</Text>
                      <Text className="text-xs text-muted">{product.category}</Text>
                    </View>
                    <View className="items-end gap-1">
                      <Text className="text-primary font-bold">{product.price} ر.س</Text>
                      <Text className="text-xs text-muted">المخزون: {product.stock}</Text>
                    </View>
                  </View>

                  {product.description && (
                    <Text className="text-sm text-muted line-clamp-2">{product.description}</Text>
                  )}

                  <View className="flex-row gap-2 mt-2">
                    <Pressable
                      className="flex-1 bg-primary rounded-lg py-2 items-center"
                      onPress={() => router.push({
                        pathname: "/admin/products/[id]",
                        params: { id: product.id.toString() },
                      } as any)}
                    >
                      <Text className="text-background text-sm font-semibold">تعديل</Text>
                    </Pressable>

                    <Pressable
                      className="flex-1 bg-error rounded-lg py-2 items-center"
                      onPress={() => {
                        if (confirm("هل تريد حذف هذا المنتج؟")) {
                          deleteProductMutation.mutate(product.id);
                        }
                      }}
                      disabled={deleteProductMutation.isPending}
                    >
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
