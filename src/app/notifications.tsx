import { useEffect, useState } from 'react';
import { Text, ScrollView, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { API_URL } from '../constants/api';
import { getToken } from '../constants/session';
import { colors, spacing } from '../constants/theme';

type Item = { id: number; text: string };

export default function Notifications() {
  const [items, setItems] = useState<Item[]>([]);
  const [message, setMessage] = useState('Loading...');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_URL}/donations/notifications`, {
          headers: { Authorization: `Bearer ${await getToken()}` },
        });
        if (!res.ok) throw new Error();
        const data: Item[] = await res.json();
        setItems(data);
        setMessage(data.length ? '' : 'Abhi koi notification nahi');
      } catch {
        setMessage('Notifications load nahi hue');
      }
    })();
  }, []);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.back} onPress={() => router.back()}>← Notifications</Text>
      {!!message && <Text style={styles.muted}>{message}</Text>}
      {items.map((n) => (
        <Text key={n.id} style={styles.card}>{n.text}</Text>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { padding: spacing.md, paddingTop: 52, gap: spacing.sm },
  back: { color: colors.text, fontSize: 17, fontWeight: '700' },
  muted: { color: colors.muted },
  card: { borderWidth: 1, borderColor: '#EFEFEF', borderRadius: 8, padding: 12, color: colors.text },
});