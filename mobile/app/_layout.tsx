import React, { useEffect } from 'react';
import { Slot, useRouter, useSegments } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from '../store/useAuthStore';
import { useOfflineStore } from '../store/useOfflineStore';
import { ActivityIndicator, View, StyleSheet } from 'react-native';

const queryClient = new QueryClient();

function RootLayoutBehavior() {
  const { user, isLoading, initialize } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  // Initialize auth session on cold-start
  useEffect(() => {
    initialize();
  }, []);

  // Monitor auth state and redirect appropriately
  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!user) {
      // If not logged in, redirect to login screen
      if (!inAuthGroup) {
        router.replace('/(auth)/login');
      }
    } else {
      // If logged in and on login/register screens, redirect to main tabs
      if (inAuthGroup || segments.length === 0) {
        router.replace('/(tabs)');
      }
    }
  }, [user, isLoading, segments]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#059669" />
      </View>
    );
  }

  return <Slot />;
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <RootLayoutBehavior />
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
});
