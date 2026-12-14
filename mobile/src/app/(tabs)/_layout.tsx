import { Tabs } from 'expo-router';
import { Text } from 'react-native';
export default function TabLayout() {
  return <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: '#326be8', tabBarInactiveTintColor: '#8290a5', tabBarStyle: { paddingTop: 7 }, tabBarLabelStyle: { fontSize: 11, fontWeight: '600' } }}>
    <Tabs.Screen name="index" options={{ title: 'Overview', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 23 }}>⌂</Text> }} />
    <Tabs.Screen name="items" options={{ title: 'Items', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 23 }}>▦</Text> }} />
    <Tabs.Screen name="categories" options={{ title: 'Categories', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 23 }}>≡</Text> }} />
  </Tabs>;
}
