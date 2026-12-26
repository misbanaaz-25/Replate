import { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, Pressable, Alert } from 'react-native';
import { API_URL } from '../constants/api';
import { getToken } from '../constants/session';
import { colors, spacing, radius } from '../constants/theme';

type Donation = { id: number; food_name: string; quantity: string; pickup_address: string };

export default function Ngo() {
  const [items, setItems] = useState<Donation[]>([]);
  const [message, setMessage] = useState('Loading...');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/donations`, {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });
      const data = await res.json();
      if (!res.ok) return setMessage(data.detail);
      setItems(data);
      setMessage('No donations yet');
    } catch {
      setMessage('Cannot reach server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

    const accept = async (id: number) => {
      try {
        const res = await fetch(`${API_URL}/donations/${id}/accept`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${await getToken()}` },
        });
        const data = await res.json();
        if (!res.ok) Alert.alert(data.detail);
        load();
      } catch {
        Alert.alert('Cannot reach server');
      }
    };

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={items}
      keyExtractor={(item) => String(item.id)}
      refreshing={loading}
      onRefresh={load}
      ListHeaderComponent={<Text style={styles.title}>Available food</Text>}
      ListEmptyComponent={<Text style={styles.muted}>{message}</Text>}
      renderItem={({ item }) => (
        <View style={styles.card}>
          <Text style={styles.food}>{item.food_name}</Text>
          <Text style={styles.muted}>{item.quantity}</Text>
          <Text style={styles.muted}>{item.pickup_address}</Text>
          <Pressable onPress={() => accept(item.id)}>
          <Text style={styles.food}>Accept</Text>
          </Pressable>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingTop: 60, gap: spacing.md },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  card: { padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.primaryLight },
  food: { fontSize: 18, fontWeight: '700', color: colors.primary },
  muted: { color: colors.muted },
});