import { useEffect, useState } from 'react';
import { View, Text, TextInput, ScrollView, Pressable, StyleSheet, Alert, KeyboardAvoidingView } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { API_URL } from '../constants/api';
import { getToken } from '../constants/session';
import { colors, spacing } from '../constants/theme';

type Item = { id: number; name?: string; last?: string; text?: string; mine?: boolean };

const call = async (path: string, text?: string) => {
  const res = await fetch(`${API_URL}/chat${path}`, {
    method: text ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${await getToken()}`, 'Content-Type': 'application/json' },
    body: text ? JSON.stringify({ text }) : undefined,
  });
  if (!res.ok) throw new Error();
  return res.json();
};

export default function Chat() {
  const { id, name } = useLocalSearchParams<{ id?: string; name?: string }>();
  const [items, setItems] = useState<Item[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const path = id ? `/${id}` : '';

  useEffect(() => {
    let active = true;
    const load = () =>
      call(path)
        .then((data) => { if (active) { setItems(data); setError(''); } })
        .catch(() => { if (active) setError('Messages load nahi hue'); });
    load();
    const timer = setInterval(load, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [path]);

  const send = async () => {
    const text = draft.trim();
    if (!text) return;
    try {
      await call(path, text);
      setDraft('');
      setItems(await call(path));
    } catch {
      Alert.alert('Message nahi gaya');
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding">
      <Text style={styles.back} onPress={() => router.back()}>← {name ?? 'Messages'}</Text>
      {!!error && <Text style={styles.muted}>{error}</Text>}
      <ScrollView style={styles.list} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {items.map((m) =>
          id ? (
            <Text key={m.id} style={[styles.bubble, m.mine && styles.mine]}>{m.text}</Text>
          ) : (
            <Pressable key={m.id} style={styles.card} onPress={() => router.push({ pathname: '/chat', params: { id: m.id, name: m.name } })}>
              <Text style={styles.name}>{m.name}</Text>
              <Text style={styles.muted} numberOfLines={1}>{m.last}</Text>
            </Pressable>
          ),
        )}
      </ScrollView>
      {!!id && (
        <View style={styles.bar}>
          <TextInput style={styles.input} value={draft} onChangeText={setDraft} maxLength={1000} placeholder="Message likho" placeholderTextColor={colors.muted} />
          <Text style={styles.send} onPress={send}>Send</Text>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF', padding: spacing.md, paddingTop: 52, gap: spacing.sm },
  back: { color: colors.text, fontSize: 17, fontWeight: '700' },
  list: { flex: 1 },
  content: { gap: spacing.sm },
  bubble: { alignSelf: 'flex-start', maxWidth: '80%', backgroundColor: '#EFEFEF', borderRadius: 12, padding: 10, color: colors.text },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.primaryLight },
  card: { borderWidth: 1, borderColor: '#EFEFEF', borderRadius: 8, padding: 12, gap: 4 },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  muted: { color: colors.muted },
  bar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  input: { flex: 1, borderWidth: 1, borderColor: '#DDDDDD', borderRadius: 8, padding: 12, color: colors.text },
  send: { color: colors.primary, fontWeight: '800', padding: 8 },
});