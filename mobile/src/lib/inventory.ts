import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { client } from './session';
export type Item = { _id: string; name: string; quantity: number; category: string };
export type Category = { _id: string; name: string };
export function useInventory() {
  const [items, setItems] = useState<Item[]>([]), [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false), [error, setError] = useState('');
  const sequence = useRef(0);
  const reload = useCallback(async () => {
    const id = ++sequence.current; setLoading(true);
    try {
      const [i, c] = await Promise.all([client.api<Item[]>('/items'), client.api<Category[]>('/categories')]);
      if (id === sequence.current) { setItems(i); setCategories(c); setError(''); }
    } catch (e) { if (id === sequence.current) setError((e as Error).message); }
    finally { if (id === sequence.current) setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { void reload(); return () => { sequence.current++; }; }, [reload]));
  return { items, categories, loading, error, reload };
}
