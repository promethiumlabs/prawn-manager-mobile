import React from "react";
import { Redirect } from "expo-router";
import { useFarmContext } from "../context/FarmContext";

export default function Index() {
  const { farmer, ready } = useFarmContext();
  if (!ready) return null;
  return farmer ? <Redirect href="/(tabs)" /> : <Redirect href="/(auth)/login" />;
}
