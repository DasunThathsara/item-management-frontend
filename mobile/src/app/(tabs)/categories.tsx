import { useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Modal, Platform, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, ErrorNote, Field, ui } from '../../components/ui';
import { useInventory, type Category } from '../../lib/inventory';
import { client } from '../../lib/session';
export default function Categories() {
  const { items, categories, loading, error, reload } = useInventory();
  const [search, setSearch] = useState(''), [open, setOpen] = useState(false), [name, setName] = useState('');
  const [busy, setBusy] = useState(false), [formError, setFormError] = useState(''), [actionError, setActionError] = useState('');
  async function save() {
    if (!name.trim()) return setFormError('Enter a category name.');
    setBusy(true); setFormError('');
    try { await client.api('/categories', 'POST', { name: name.trim() }); setOpen(false); await reload(); }
    catch (e) { setFormError((e as Error).message); } finally { setBusy(false); }
  }
  function remove(category: Category) {
    Alert.alert('Delete category?', `Permanently delete ${category.name}?`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => {
      setBusy(true); setActionError('');
      void client.api(`/categories/${category._id}`, 'DELETE').then(reload).catch(e => setActionError(e.message)).finally(() => setBusy(false));
    } }]);
  }
  return <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}><FlatList data={categories.filter(c => c.name.toLowerCase().includes(search.toLowerCase()))} keyExtractor={c => c._id} contentContainerStyle={ui.content} refreshing={loading} onRefresh={() => void reload()} keyboardShouldPersistTaps="handled"
    ListHeaderComponent={<View style={{ gap: 18, paddingBottom: 10 }}><View><Text style={ui.eyebrow}>A PLACE FOR EVERYTHING</Text><Text style={ui.title}>Categories</Text><Text style={ui.subtitle}>Organize your home your way.</Text></View><ErrorNote message={error || actionError} /><Button label="+ Add category" disabled={busy || loading} onPress={() => { setName(''); setFormError(''); setOpen(true); }} /><TextInput accessibilityLabel="Search categories" style={ui.input} placeholder="Search categories..." value={search} onChangeText={setSearch} /></View>}
    ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
    renderItem={({ item }) => {
      const count = items.filter(i => i.category === item.name).length;
      return <View style={ui.card}><Text style={[ui.label, { fontSize: 18 }]}>{item.name}</Text><Text style={ui.subtitle}>{count} {count === 1 ? 'item' : 'items'}</Text>{count > 0 && <Text style={[ui.subtitle, { fontSize: 12 }]}>Move or remove its items before deleting this category.</Text>}<Button secondary label="View items" onPress={() => router.push({ pathname: '/(tabs)/items', params: { category: item.name } })} /><Button secondary label="Delete category" disabled={busy || count > 0} onPress={() => remove(item)} /></View>;
    }}
    ListEmptyComponent={<View style={ui.empty}><Text style={ui.label}>{loading ? 'Loading categories...' : 'No categories found'}</Text><Text style={[ui.subtitle, { textAlign: 'center' }]}>Try Kitchen, Bedroom, Tools, or anything that suits your home.</Text></View>} />
    <Modal visible={open} transparent animationType="slide" onRequestClose={() => { if (!busy) setOpen(false); }}><KeyboardAvoidingView style={ui.overlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}><SafeAreaView edges={['bottom']} style={ui.sheet}><Text style={ui.title}>Add category</Text><ErrorNote message={formError} /><Field label="Category name" value={name} onChangeText={setName} maxLength={60} autoFocus editable={!busy} /><Button label="Save category" busy={busy} onPress={() => void save()} /><Button secondary label="Cancel" disabled={busy} onPress={() => setOpen(false)} /></SafeAreaView></KeyboardAvoidingView></Modal>
  </SafeAreaView>;
}
