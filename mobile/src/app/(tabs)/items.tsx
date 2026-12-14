import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, ErrorNote, Field, ui } from '../../components/ui';
import { useInventory, type Item } from '../../lib/inventory';
import { client } from '../../lib/session';

export default function Items() {
  const { items, categories, loading, error, reload } = useInventory();
  const [search, setSearch] = useState('');
  const params = useLocalSearchParams<{ category?: string }>();
  const filter = typeof params.category === 'string' ? params.category : '';
  const setFilter = (category: string) => router.setParams({ category });
  const [open, setOpen] = useState(false), [selected, setSelected] = useState<Item | null>(null);
  const [name, setName] = useState(''), [quantity, setQuantity] = useState('1'), [category, setCategory] = useState('');
  const [busy, setBusy] = useState(false), [formError, setFormError] = useState(''), [actionError, setActionError] = useState('');
  const effectiveFilter = categories.some(c => c.name === filter) ? filter : '';
  const visible = items.filter(i => i.name.toLowerCase().includes(search.toLowerCase()) && (!effectiveFilter || i.category === effectiveFilter));
  function edit(item: Item | null) { setSelected(item); setName(item?.name || ''); setQuantity(String(item?.quantity ?? 1)); setCategory(item?.category || categories[0]?.name || ''); setFormError(''); setOpen(true); }
  async function save() {
    if (!name.trim()) return setFormError('Enter an item name.');
    if (!/^\d+$/.test(quantity) || !Number.isSafeInteger(Number(quantity)) || Number(quantity) > 100000000) return setFormError('Enter a whole quantity from 0 to 100,000,000.');
    if (!category) return setFormError('Choose a category.');
    setBusy(true); setFormError('');
    try { await client.api(selected ? `/items/${selected._id}` : '/items', selected ? 'PUT' : 'POST', { name: name.trim(), quantity: Number(quantity), category }); setOpen(false); await reload(); }
    catch (e) { setFormError((e as Error).message); } finally { setBusy(false); }
  }
  function remove(item: Item) {
    Alert.alert('Delete item?', `Permanently delete ${item.name}?`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => {
      setBusy(true); setActionError('');
      void client.api(`/items/${item._id}`, 'DELETE').then(reload).catch(e => setActionError(e.message)).finally(() => setBusy(false));
    } }]);
  }
  return <SafeAreaView edges={['top', 'left', 'right']} style={ui.screen}><FlatList data={visible} keyExtractor={item => item._id} contentContainerStyle={ui.content} refreshing={loading} onRefresh={() => void reload()} keyboardShouldPersistTaps="handled"
    ListHeaderComponent={<View style={{ gap: 18 }}><View><Text style={ui.eyebrow}>YOUR HOUSEHOLD</Text><Text style={ui.title}>Your items</Text><Text style={ui.subtitle}>Just the item, quantity, and category.</Text></View><ErrorNote message={error || actionError} /><Button label="+ Add item" disabled={busy || loading} onPress={() => edit(null)} /><TextInput accessibilityLabel="Search items" style={ui.input} placeholder="Search items..." value={search} onChangeText={setSearch} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>{['', ...categories.map(c => c.name)].map(c => <Pressable accessibilityRole="button" accessibilityState={{ selected: effectiveFilter === c }} key={c} style={[ui.chip, effectiveFilter === c && ui.selectedChip]} onPress={() => setFilter(c)}><Text style={ui.label}>{c || 'All categories'}</Text></Pressable>)}</ScrollView>
    </View>}
    ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
    renderItem={({ item }) => <View style={ui.card}><View style={ui.spread}><View style={{ flex: 1 }}><Text style={[ui.label, { fontSize: 17 }]}>{item.name}</Text><Text style={[ui.subtitle, { marginTop: 5 }]}>{item.category}</Text></View><View style={{ alignItems: 'center' }}><Text style={[ui.title, { color: '#326be8' }]}>{item.quantity}</Text><Text style={[ui.subtitle, { fontSize: 11 }]}>quantity</Text></View></View><View style={ui.row}><Pressable disabled={busy} accessibilityRole="button" accessibilityLabel={`Edit ${item.name}`} style={ui.iconButton} onPress={() => edit(item)}><Text style={{ color: '#326be8', fontWeight: '600' }}>Edit</Text></Pressable><Pressable disabled={busy} accessibilityRole="button" accessibilityLabel={`Delete ${item.name}`} style={ui.iconButton} onPress={() => remove(item)}><Text style={{ color: '#b44c4c' }}>Delete</Text></Pressable></View></View>}
    ListEmptyComponent={<View style={ui.empty}><Text style={ui.label}>{loading ? 'Loading items...' : 'No items here yet'}</Text><Text style={[ui.subtitle, { textAlign: 'center' }]}>{items.length ? 'Try a different search or category.' : 'Add your first household item to get started.'}</Text></View>}
    ListFooterComponent={<Text style={[ui.subtitle, { paddingTop: 14 }]}>{visible.length} of {items.length} items</Text>} />
    <Modal visible={open} transparent animationType="slide" onRequestClose={() => { if (!busy) setOpen(false); }}><KeyboardAvoidingView style={ui.overlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}><SafeAreaView edges={['bottom']} style={ui.sheet}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 18 }}>
      <Text style={ui.title}>{selected ? 'Edit item' : 'Add item'}</Text><ErrorNote message={formError} />
      <Field label="Item name" value={name} onChangeText={setName} maxLength={120} editable={!busy} autoFocus />
      <Field label="Quantity" value={quantity} onChangeText={setQuantity} keyboardType="number-pad" maxLength={9} editable={!busy} />
      <Text style={ui.label}>Category</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{categories.map(c => <Pressable accessibilityRole="button" accessibilityState={{ selected: category === c.name }} disabled={busy} key={c._id} style={[ui.chip, category === c.name && ui.selectedChip]} onPress={() => setCategory(c.name)}><Text style={ui.label}>{c.name}</Text></Pressable>)}</View>
      {!categories.length && <><Text style={ui.subtitle}>Create a category before adding your first item.</Text><Button secondary label="Create a category" onPress={() => { setOpen(false); router.push('/(tabs)/categories'); }} /></>}
      <Button label="Save item" busy={busy} disabled={!categories.length} onPress={() => void save()} /><Button secondary label="Cancel" disabled={busy} onPress={() => setOpen(false)} />
    </ScrollView></SafeAreaView></KeyboardAvoidingView></Modal>
  </SafeAreaView>;
}
