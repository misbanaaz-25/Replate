import { useEffect, useState } from 'react';
import { View, Text, TextInput, ScrollView, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { API_URL } from '../constants/api';
import { getToken } from '../constants/session';
import { colors, spacing } from '../constants/theme';

type Ngo = { id: number; name: string; city: string | null; address: string };

export default function Ngos() {
  const [q, setQ] = useState('');
  const [list, setList] = useState<Ngo[]>([]);
  const [message, setMessage] = useState('Loading...');

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`${API_URL}/profile/ngos?q=${encodeURIComponent(q)}`, {
          headers: { Authorization: `Bearer ${await getToken()}` },
        });
        if (!res.ok) throw new Error();
        const data: Ngo[] = await res.json();
        if (!active) return;
        setList(data);
        setMessage(data.length ? '' : 'Koi NGO nahi mila');
      } catch {
        if (!active) return;
        setList([]);
        setMessage('NGO load nahi hue');
      }
    }, 400);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [q]);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.back} onPress={() => router.back()}>← Back</Text>
      <TextInput style={styles.input} value={q} onChangeText={setQ} placeholder="NGO naam, city ya address" placeholderTextColor={colors.muted} />
      {!!message && <Text style={styles.muted}>{message}</Text>}
      {list.map((n) => (
        <Pressable key={n.id} style={styles.card} onPress={() => router.push({ pathname: '/ngo-view', params: { id: n.id } })}>
          <Text style={styles.name}>{n.name}</Text>
          {!!n.city && <Text style={styles.muted}>{n.city}</Text>}
          {!!n.address && <Text style={styles.muted}>📍 {n.address}</Text>}
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { padding: spacing.md, paddingTop: 52, gap: spacing.md },
  back: { color: colors.text, fontSize: 15, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#DDDDDD', borderRadius: 8, padding: 12, color: colors.text },
  card: { borderWidth: 1, borderColor: '#EFEFEF', borderRadius: 8, padding: 12, gap: 4 },
  name: { fontSize: 17, fontWeight: '700', color: colors.text },
  muted: { color: colors.muted },
});