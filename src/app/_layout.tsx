import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AudioProvider } from "../context/AudioContext";
import { ClerkProvider, ClerkLoaded, useAuth } from "@clerk/expo";
import * as SecureStore from "expo-secure-store";
import * as WebBrowser from "expo-web-browser";
import AuthScreen from "../components/AuthScreen";
import TrackPlayer from "react-native-track-player";

WebBrowser.maybeCompleteAuthSession();
TrackPlayer.registerPlaybackService(() => require("../../service"));

const CLERK_PUBLISHABLE_KEY = "pk_test_d2lzZS1hbGllbi05MC5jbGVyay5hY2NvdW50cy5kZXYk";

const tokenCache = {
  async getToken(key: string) {
    try {
      const item = await SecureStore.getItemAsync(key);
      return item;
    } catch (error) {
      return null;
    }
  },
  async saveToken(key: string, value: string) {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch (err) {}
  },
};

function RootLayoutNav() {
  const { isSignedIn } = useAuth();

  if (!isSignedIn) {
    return <AuthScreen />;
  }

  return (
    <AudioProvider>
      <StatusBar style="light" />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerTitle: "Jammify", headerLeft: () => <></>, headerShown: false }} />
        <Stack.Screen name="+not-found" options={{ headerShown: false }} />
      </Stack>
    </AudioProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} tokenCache={tokenCache}>
        <ClerkLoaded>
          <RootLayoutNav />
        </ClerkLoaded>
      </ClerkProvider>
    </SafeAreaProvider>
  );
}
