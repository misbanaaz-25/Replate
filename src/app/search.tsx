import { useEffect, useState } from 'react';
import { Text, TextInput, ScrollView, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { API_URL } from '../constants/api';
import { getToken } from '../constants/session';
import { colors, spacing, radius } from '../constants/theme';

type Ngo = { id: number; name: string; city: string | null };

export default function Search() {
  const [q, setQ] = useState('');
  const [ngos, setNgos] = useState<Ngo[]>([]);
  const [message, setMessage] = useState('Loading...');

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`${API_URL}/profile/ngos?q=${encodeURIComponent(q)}`, {
          headers: { Authorization: `Bearer ${await getToken()}` },
        });
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!active) return;
        setNgos(data);
        setMessage(data.length ? '' : 'Koi NGO nahi mili');
      } catch {
        if (active) setMessage('Cannot reach server');
      }
    }, 400);
    return () => { active = false; clearTimeout(timer); };
  }, [q]);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.link} onPress={() => router.back()}>← Back</Text>
      <Text style={styles.title}>NGO dhoondho</Text>
      <TextInput style={styles.input} value={q} onChangeText={setQ} placeholder="NGO ka naam ya city" placeholderTextColor={colors.muted} />
      {!!message && <Text style={styles.muted}>{message}</Text>}
      {ngos.map((n) => (
        <Pressable key={n.id} style={styles.card} onPress={() => router.push({ pathname: '/ngo-profile', params: { id: n.id } })}>
          <Text style={styles.name}>{n.name}</Text>
          {!!n.city && <Text style={styles.muted}>{n.city}</Text>}
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingTop: 60, gap: spacing.md },
  link: { color: colors.primary, fontWeight: '700' },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  input: { height: 50, borderWidth: 1, borderColor: '#DDE5DA', borderRadius: radius.md, paddingHorizontal: spacing.md, backgroundColor: colors.card, color: colors.text },
  card: { padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.card },
  name: { fontSize: 17, fontWeight: '700', color: colors.text },
  muted: { color: colors.muted },
});