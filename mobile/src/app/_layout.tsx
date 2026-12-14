import { Stack } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SessionProvider, useSession } from '../lib/session';
function Routes() {
  const { user, loading } = useSession();
  if (loading) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f5f7fc' }}><ActivityIndicator size="large" color="#326be8" /></View>;
  return <Stack screenOptions={{ headerShown: false }}><Stack.Protected guard={!user}><Stack.Screen name="login" /></Stack.Protected><Stack.Protected guard={!!user}><Stack.Screen name="(tabs)" /></Stack.Protected></Stack>;
}
export default function RootLayout() { return <SafeAreaProvider><SessionProvider><StatusBar style="dark" /><Routes /></SessionProvider></SafeAreaProvider>; }
