import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useTodoStore } from "./src/store/useTodoStore";
import { TodayScreen } from "./src/screens/TodayScreen";
import { CategoriesScreen } from "./src/screens/CategoriesScreen";
import { SettlementScreen } from "./src/screens/SettlementScreen";
import { DailySuggestionsScreen } from "./src/screens/DailySuggestionsScreen";
import { Feather } from "@expo/vector-icons";
import { colors } from "./src/theme";
import { isDesktop, SafeAreaWrapper } from "./src/utils/platform";

type RootTabs = {
  Today: undefined;
  Categories: undefined;
  Suggestions: undefined;
  Settlement: undefined;
};

const Tab = createBottomTabNavigator<RootTabs>();

export default function App() {
  const { initialize, loading } = useTodoStore();

  useEffect(() => {
    initialize().catch((err) => {
      console.error("Initialize failed", err);
    });
  }, [initialize]);

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator color={colors.primary} />
        <Text style={styles.loadingText}>Todoo 正在加载</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.subText,
          tabBarStyle: { backgroundColor: "#FFFFFF", borderTopColor: colors.border },
        }}
      >
        <Tab.Screen
          name="Today"
          component={TodayScreen}
          options={{
            title: "今日",
            tabBarIcon: ({ color, size }) => (
              <Feather name="calendar" size={size} color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="Categories"
          component={CategoriesScreen}
          options={{
            title: "分类",
            tabBarIcon: ({ color, size }) => (
              <Feather name="grid" size={size} color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="Suggestions"
          component={DailySuggestionsScreen}
          options={{
            title: "建议",
            tabBarIcon: ({ color, size }) => (
              <Feather name="zap" size={size} color={color} />
            ),
          }}
        />
        <Tab.Screen
          name="Settlement"
          component={SettlementScreen}
          options={{
            title: "结算",
            tabBarIcon: ({ color, size }) => (
              <Feather name="bar-chart-2" size={size} color={color} />
            ),
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    ...(isDesktop() && { maxWidth: 1200, marginHorizontal: 'auto' }),
  },
  loadingText: {
    marginTop: 8,
    color: colors.subText,
  },
});
