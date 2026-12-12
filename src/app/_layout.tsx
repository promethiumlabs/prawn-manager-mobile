import React, { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import { StatusBar } from "expo-status-bar";
import { FarmProvider, useFarmContext } from "../context/FarmContext";

function RootNavigation() {
  const { farmer, ready } = useFarmContext();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (!farmer && !inAuthGroup) {
      // Redirect to login if unauthenticated
      router.replace("/(auth)/login");
    } else if (farmer && inAuthGroup) {
      // Redirect to home if already authenticated
      router.replace("/(tabs)");
    }
  }, [farmer, ready, segments, router]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <FarmProvider>
        <StatusBar style="dark" />
        <RootNavigation />
        <Toast />
      </FarmProvider>
    </SafeAreaProvider>
  );
}
