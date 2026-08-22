/* import { useEffect, useState } from 'react';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/src/hooks/useFrameworkReady';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { initDB } from '../src/database/db';
import { initialSync } from '@/src/services/boostrap/initialSync';



export default function RootLayout() {

  useFrameworkReady();

  const [dbReady, setDbReady] = useState(false);

  useEffect(() => {

    async function setupDatabase() {
      try {
        await initDB();
        console.log('✅ SQLite lista');
        await initialSync();
        setDbReady(true);
      } catch (err) {
        console.error('❌ Error SQLite', err);
      }
    }

    setupDatabase();

  }, []);

  if (!dbReady) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
} */

import { useEffect, useRef, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { bootstrapApp } from '@/src/services/bootstrap/bootstrapService';
import { useNetworkStatus } from '@/src/hooks/useNetworkStatus';
import { syncAllPending } from '@/src/services/sync/syncAllPending';
import { initializeMasterData } from '@/src/services/bootstrap/initializeMasterData';
import { db } from '@/src/database/db';
import { useDrizzleStudio } from 'expo-drizzle-studio-plugin';
import { requestNotificationPermissions } from '@/src/services/notifications/scheduledTransactionNotifications';
import { colors, spacing, typography } from '@/src/constants/theme';

function BootSplash() {
    return (
        <View style={splashStyles.root}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={splashStyles.text}>Preparando tus datos…</Text>
        </View>
    );
}

const splashStyles = StyleSheet.create({
    root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, gap: spacing.md },
    text: { ...typography.body, color: colors.textMuted },
});

function RootNavigator() {
  useDrizzleStudio(db);
  const { user, loading } = useAuth();

  useEffect(() => {
    if (loading) return;

    router.replace(user ? '/(tabs)' : '/(auth)/login');
  }, [user, loading]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="+not-found" />
    </Stack>
  );
}

function AppBootstrap() {
  const { session, loading } = useAuth();
  const { isInternetReachable } = useNetworkStatus();
  const [ready, setReady] = useState(false);
  const isSyncingRef = useRef(false);

  useEffect(() => {
    if (loading) return;

    const run = async () => {
      try {
        await bootstrapApp(session);

        // 👇 NUEVO
        await initializeMasterData();

        // No bloquea el arranque si el usuario no da permiso: las
        // notificaciones simplemente no se agendan (ver syncScheduledTransactionNotifications).
        requestNotificationPermissions();
      } catch (error) {
        console.error('Error bootstrap:', error);
      } finally {
        setReady(true);
      }
    };

    run();
  }, [loading, session]);

  useEffect(() => {
    if (!ready || !isInternetReachable || isSyncingRef.current) {
      return;
    }

    const synchronizePending = async () => {
      isSyncingRef.current = true;
      try {
        await syncAllPending();
      } catch (err) {
        console.warn(
          '⚠️ Error sincronizando pendientes al reconectar en AppBootstrap:',
          err
        );
      } finally {
        isSyncingRef.current = false;
      }
    };

    synchronizePending();
  }, [isInternetReachable, ready]);

  if (!ready) return <BootSplash />;

  return <RootNavigator />;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <AppBootstrap />
      </AuthProvider>
    </SafeAreaProvider>
  );
}