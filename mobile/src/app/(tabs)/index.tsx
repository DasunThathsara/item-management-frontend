import { useState } from 'react';
import { router } from 'expo-router';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, ErrorNote, ui } from '../../components/ui';
import { useInventory } from '../../lib/inventory';
import { useSession } from '../../lib/session';
export default function Overview() {
  const { items, categories, loading, error, reload } = useInventory();
  const { user, signOut } = useSession();
  const [busy, setBusy] = useState(false), [logoutError, setLogoutError] = useState('');
  async function logout() { setBusy(true); try { await signOut(); } catch (e) { setLogoutError((e as Error).message); } finally { setBusy(false); } }
  return <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}><ScrollView contentContainerStyle={ui.content} refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void reload()} />}>
    <View><Text style={ui.eyebrow}>A LITTLE MORE ORGANIZED</Text><Text style={ui.title}>Your home at a glance</Text><Text style={[ui.subtitle, { marginTop: 8 }]}>A place for everything you keep.</Text></View><ErrorNote message={error || logoutError} />
    {[{ name: 'Different items', value: items.length, hint: 'Things you keep at home' }, { name: 'Total quantity', value: items.reduce((sum, item) => sum + item.quantity, 0), hint: 'All your items added together' }, { name: 'Categories', value: categories.length, hint: 'Organize your home your way' }].map(stat => <View key={stat.name} style={ui.card}><Text style={ui.label}>{stat.name}</Text><Text style={[ui.title, { color: '#326be8', fontSize: 37 }]}>{stat.value.toLocaleString()}</Text><Text style={ui.subtitle}>{stat.hint}</Text></View>)}
    <Button label="View your items" onPress={() => router.push('/(tabs)/items')} /><Button secondary label="Manage categories" onPress={() => router.push('/(tabs)/categories')} />
    <View style={ui.card}><Text style={ui.label}>Signed in as</Text><Text selectable style={ui.subtitle}>{user?.email}</Text><Button secondary busy={busy} label="Sign out" onPress={() => void logout()} /></View>
  </ScrollView></SafeAreaView>;
}
