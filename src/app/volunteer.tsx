import { useEffect, useState } from 'react';
import { View, Text, FlatList, Pressable, Alert, Linking, StyleSheet } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { API_URL } from '../constants/api';
import { getToken } from '../constants/session';
import { colors, spacing, radius } from '../constants/theme';

type Pickup = {
  id: number; food_name: string; quantity: string; pickup_address: string; ngo_name: string;
  latitude: number | null; longitude: number | null;
  drop_latitude: number | null; drop_longitude: number | null;
};

export default function Volunteer() {
  const [items, setItems] = useState<Pickup[]>([]);
  const [message, setMessage] = useState('Loading...');
  const [loading, setLoading] = useState(false);

  const call = async (path: string, method = 'GET') => {
    const res = await fetch(`${API_URL}/donations${path}`, {
      method, headers: { Authorization: `Bearer ${await getToken()}` },
    });
    const data = await res.json();
    if (!res.ok) throw new Error(String(data.detail));
    return data;
  };

  const load = async () => {
    setLoading(true);
    try {
      setItems(await call('/pickups'));
      setMessage('Abhi koi delivery nahi');
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const delivered = async (id: number) => {
    try {
      await call(`/${id}/delivered`, 'POST');
    } catch (e) {
      Alert.alert((e as Error).message);
    }
    load();
  };

  const navigate = (lat: number, lng: number) =>
    Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`);

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={items}
      keyExtractor={(item) => String(item.id)}
      refreshing={loading}
      onRefresh={load}
      ListHeaderComponent={<Text style={styles.title}>🛵 Deliveries</Text>}
      ListEmptyComponent={<Text style={styles.muted}>{message}</Text>}
      renderItem={({ item }) => {
        const pickup = item.latitude !== null && item.longitude !== null
          ? { latitude: item.latitude, longitude: item.longitude } : null;
        const drop = item.drop_latitude !== null && item.drop_longitude !== null
          ? { latitude: item.drop_latitude, longitude: item.drop_longitude } : null;
        return (
          <View style={styles.card}>
            <Text style={styles.food}>{item.food_name} · {item.quantity}</Text>
            <Text style={styles.muted}>Pickup: {item.pickup_address}</Text>
            <Text style={styles.muted}>Drop: {item.ngo_name}</Text>
            {pickup && (
              <MapView style={styles.map} initialRegion={{ ...pickup, latitudeDelta: 0.08, longitudeDelta: 0.08 }}>
                <Marker coordinate={pickup} title="Pickup" />
                {drop && <Marker coordinate={drop} title="Drop" pinColor="green" />}
                {drop && <Polyline coordinates={[pickup, drop]} strokeColor={colors.primary} strokeWidth={3} />}
              </MapView>
            )}
            <View style={styles.row}>
              {pickup && <Text style={styles.link} onPress={() => navigate(pickup.latitude, pickup.longitude)}>🧭 Pickup</Text>}
              {drop && <Text style={styles.link} onPress={() => navigate(drop.latitude, drop.longitude)}>🧭 Drop</Text>}
              <Pressable onPress={() => delivered(item.id)}><Text style={styles.link}>✅ Delivered</Text></Pressable>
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
  card: { padding: spacing.md, gap: 4, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.primaryLight },
  food: { fontSize: 18, fontWeight: '700', color: colors.primary },
  muted: { color: colors.muted },
  map: { height: 180, marginTop: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  link: { color: colors.primary, fontWeight: '700' },
});