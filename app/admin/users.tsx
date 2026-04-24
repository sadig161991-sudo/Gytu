import { ScrollView, Text, View, Pressable, ActivityIndicator, TextInput } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import { trpc } from "@/lib/trpc";
import { useRouter } from "expo-router";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";

export default function AdminUsersScreen() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: users = [], isLoading, refetch } = trpc.admin.getAllUsers.useQuery();

  const deleteUserMutation = trpc.admin.deleteUser.useMutation({
    onSuccess: () => refetch(),
  });

  const filteredUsers = users.filter((u: any) =>
    u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isAuthenticated) {
    return (
      <ScreenContainer className="bg-background items-center justify-center">
        <View className="gap-4 items-center">
          <Text className="text-2xl font-bold text-foreground">إدارة المستخدمين</Text>
          <Text className="text-muted text-center">يجب تسجيل الدخول كمسؤول</Text>
        </View>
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
          <Text className="text-2xl font-bold text-foreground mt-2">إدارة المستخدمين</Text>
          <Text className="text-sm text-muted mt-1">إجمالي: {users.length} مستخدم</Text>
        </View>

        <View className="p-4 gap-4">
          {/* Search */}
          <TextInput
            className="bg-surface rounded-lg px-4 py-3 text-foreground"
            placeholder="ابحث عن مستخدم..."
            placeholderTextColor="#687076"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />

          {/* Users List */}
          {isLoading ? (
            <View className="items-center justify-center py-8">
              <ActivityIndicator size="large" color="#0a7ea4" />
            </View>
          ) : filteredUsers.length === 0 ? (
            <View className="items-center justify-center py-8">
              <Text className="text-muted">لا توجد مستخدمين</Text>
            </View>
          ) : (
            <View className="gap-3">
              {filteredUsers.map((u: any) => (
                <View key={u.id} className="bg-surface rounded-lg p-4 gap-3">
                  <View className="flex-row justify-between items-start">
                    <View className="flex-1 gap-2">
                      <View className="flex-row items-center gap-2">
                        <View className="w-10 h-10 rounded-full bg-primary items-center justify-center">
                          <Text className="text-background font-bold">
                            {u.name?.[0]?.toUpperCase() || "U"}
                          </Text>
                        </View>
                        <View className="flex-1">
                          <Text className="text-foreground font-semibold">{u.name || "مستخدم"}</Text>
                          <Text className="text-xs text-muted">{u.email}</Text>
                        </View>
                      </View>
                    </View>
                  </View>

                  {/* User Info */}
                  <View className="bg-background rounded-lg p-2 gap-1">
                    <View className="flex-row justify-between">
                      <Text className="text-xs text-muted">الدور:</Text>
                      <Text className="text-xs text-foreground font-semibold">
                        {u.role === "admin" ? "مسؤول" : "مستخدم عادي"}
                      </Text>
                    </View>
                    <View className="flex-row justify-between">
                      <Text className="text-xs text-muted">آخر تسجيل دخول:</Text>
                      <Text className="text-xs text-foreground">
                        {u.lastSignedIn
                          ? new Date(u.lastSignedIn).toLocaleDateString("ar-SA")
                          : "لم يسجل دخول"}
                      </Text>
                    </View>
                    <View className="flex-row justify-between">
                      <Text className="text-xs text-muted">طريقة الدخول:</Text>
                      <Text className="text-xs text-foreground capitalize">{u.loginMethod}</Text>
                    </View>
                  </View>

                  {/* Actions */}
                  <View className="flex-row gap-2">
                    <Pressable
                      className="flex-1 bg-primary rounded-lg py-2 items-center"
                      onPress={() => router.push({
                        pathname: "/admin/users/[id]",
                        params: { id: u.id.toString() },
                      } as any)}
                    >
                      <Text className="text-background text-sm font-semibold">عرض</Text>
                    </Pressable>

                    {u.id !== user?.id && (
                      <Pressable
                        className="flex-1 bg-error rounded-lg py-2 items-center"
                        onPress={() => {
                          if (confirm("هل تريد حذف هذا المستخدم؟")) {
                            deleteUserMutation.mutate(u.id);
                          }
                        }}
                        disabled={deleteUserMutation.isPending}
                      >
                        <Text className="text-background text-sm font-semibold">حذف</Text>
                      </Pressable>
                    )}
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
