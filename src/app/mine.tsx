import { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { API_URL } from '../constants/api';
import { getToken } from '../constants/session';
import { colors, spacing, radius } from '../constants/theme';

type Donation = { id: number; food_name: string; quantity: string; pickup_date: string | null; status: string };

const steps = ['available', 'accepted', 'delivered'];
const labels = ['Intezaar mein', 'NGO ne le liya', 'Pahunch gaya'];

export default function Mine() {
  const [items, setItems] = useState<Donation[]>([]);
  const [message, setMessage] = useState('Loading...');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/donations/mine`, {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });
      const data = await res.json();
      if (!res.ok) return setMessage(String(data.detail));
      setItems(data);
      setMessage('Abhi koi donation nahi');
    } catch {
      setMessage('Cannot reach server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={items}
      keyExtractor={(item) => String(item.id)}
      refreshing={loading}
      onRefresh={load}
      ListHeaderComponent={<Text style={styles.title}>Meri donations</Text>}
      ListEmptyComponent={<Text style={styles.muted}>{message}</Text>}
      renderItem={({ item }) => {
        const current = steps.indexOf(item.status);
        return (
          <View style={styles.card}>
            <Text style={styles.food}>{item.food_name} · {item.quantity}</Text>
            {item.pickup_date && <Text style={styles.muted}>Pickup: {item.pickup_date}</Text>}
            <View style={styles.row}>
              {labels.map((label, i) => (
                <View key={label} style={styles.step}>
                  <View style={[styles.bar, i <= current && styles.done]} />
                  <Text style={i <= current ? styles.active : styles.muted}>{label}</Text>
                </View>
              ))}
            </View>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingTop: 60, gap: spacing.md },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  card: { padding: spacing.md, gap: spacing.sm, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.primaryLight },
  food: { fontSize: 18, fontWeight: '700', color: colors.primary },
  muted: { color: colors.muted, fontSize: 12 },
  active: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  row: { flexDirection: 'row', gap: spacing.sm },
  step: { flex: 1, gap: 4 },
  bar: { height: 6, borderRadius: 3, backgroundColor: '#DDE5DA' },
  done: { backgroundColor: colors.primary },
});