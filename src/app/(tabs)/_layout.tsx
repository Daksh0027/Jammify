import { Tabs } from "expo-router";
import { View, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import MiniPlayer from "../../components/MiniPlayer";

export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.container}>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: "#1DB954",
          tabBarInactiveTintColor: "#fff",
          headerStyle: {
            backgroundColor: "#000000"
          },
          headerShadowVisible: true,
          headerTintColor: "#fff",
          tabBarStyle: {
            backgroundColor: "#000000",
            borderTopWidth: 0,
            height: 60 + insets.bottom,
            paddingBottom: insets.bottom > 0 ? insets.bottom : 8
          }
        }}
      >
        <Tabs.Screen
          name="home"
          options={{
            headerTitle: "Home",
            tabBarIcon: ({ focused, color }) => (
              <Ionicons name={focused ? "home-sharp" : "home-outline"} size={26} color={color} />
            )
          }}
        />
        <Tabs.Screen
          name="search"
          options={{
            headerTitle: "Search",
            tabBarIcon: ({ focused, color }) => (
              <Ionicons name={focused ? "search-sharp" : "search-outline"} size={26} color={color} />
            )
          }}
        />
        <Tabs.Screen
          name="library"
          options={{
            headerTitle: "Your Library",
            tabBarIcon: ({ focused, color }) => (
              <Ionicons name={focused ? "library-sharp" : "library-outline"} size={26} color={color} />
            )
          }}
        />
      </Tabs>
      <MiniPlayer />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000"
  }
});