import { useEffect, useState } from 'react';
import { View, Text, TextInput, FlatList, StyleSheet, Pressable, Alert } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';
import MapPicker, { Point } from '../components/MapPicker';
import { API_URL } from '../constants/api';
import { getToken } from '../constants/session';
import { colors, spacing, radius } from '../constants/theme';

type Donation = {
  id: number; food_name: string; quantity: string; pickup_address: string;
  diet: 'Veg' | 'Non-veg' | null; city: string | null; pickup_date: string | null; same_city: boolean;
  latitude: number | null; longitude: number | null; km?: number;
};
type Filter = 'Sab' | 'Mera sheher' | 'Sabse paas';
const filters: Filter[] = ['Sab', 'Mera sheher', 'Sabse paas'];

const distance = (a: Point, b: Point) => {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
const trip = (km: number) => `📏 ${km.toFixed(1)} km · ⏱️ lagbhag ${Math.max(1, Math.round((km / 25) * 60))} min`;

const locate = async (item: Donation): Promise<Point | undefined> => {
  if (item.latitude !== null && item.longitude !== null) return { latitude: item.latitude, longitude: item.longitude };
  const [place] = await Location.geocodeAsync([item.pickup_address, item.city].filter(Boolean).join(', '));
  return place;
};

export default function Ngo() {
  const [items, setItems] = useState<Donation[]>([]);
  const [message, setMessage] = useState('Loading...');
  const [loading, setLoading] = useState(false);
  const [city, setCity] = useState('');
  const [filter, setFilter] = useState<Filter>('Sab');
  const [drop, setDrop] = useState<Point | null>(null);
  const [picking, setPicking] = useState(false);
  const [spot, setSpot] = useState<{ id: number; pickup: Point } | null>(null);

  const call = async (path: string, method = 'GET', body?: object) => {
    const res = await fetch(`${API_URL}/donations${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await getToken()}` },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Check your details');
    return data;
  };
  const fail = (e: unknown) => Alert.alert((e as Error).message);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await call(''));
      setFilter('Sab');
      setMessage('No donations yet');
    } catch {
      setMessage('Cannot reach server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    Location.requestForegroundPermissionsAsync().catch(() => {});
    call('/location').then((p) => { if (p.latitude !== null) setDrop(p); }).catch(() => {});
  }, []);

  const saveDrop = async (p: Point) => {
    try {
      await call('/location', 'POST', p);
      setDrop(p);
      setFilter('Sab');
    } catch (e) {
      fail(e);
    }
  };

  const saveCity = async () => {
    if (city.trim().length < 2) return Alert.alert('Enter your city');
    try {
      const data = await call('/city', 'POST', { city });
      Alert.alert(`City saved: ${data.city}`);
      load();
    } catch (e) {
      fail(e);
    }
  };

  const pick = async (next: Filter) => {
    if (next !== 'Sabse paas') return setFilter(next);
    if (!drop) return Alert.alert('Pehle drop location set karo');
    setLoading(true);
    const withKm: Donation[] = [];
    for (const item of items) {
      const p = await locate(item).catch(() => undefined);
      withKm.push({ ...item, km: p ? distance(drop, p) : undefined });
    }
    setItems(withKm);
    setFilter(next);
    setLoading(false);
  };

  const accept = async (id: number) => {
    try {
      await call(`/${id}/accept`, 'POST');
    } catch (e) {
      fail(e);
    }
    load();
  };

  const showMap = async (item: Donation) => {
    try {
      const pickup = await locate(item);
      if (!pickup) return Alert.alert('Address not found');
      setSpot({ id: item.id, pickup });
    } catch {
      Alert.alert('Could not open map');
    }
  };

  const shown =
    filter === 'Mera sheher' ? items.filter((i) => i.same_city)
    : filter === 'Sabse paas' ? [...items].sort((a, b) => (a.km ?? 1e9) - (b.km ?? 1e9))
    : items;

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={shown}
      extraData={[spot, drop]}
      keyExtractor={(item) => String(item.id)}
      refreshing={loading}
      onRefresh={load}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>Available food</Text>
          <View style={styles.row}>
            <TextInput style={styles.input} placeholder="Aapki NGO ki city" placeholderTextColor={colors.muted}
              value={city} onChangeText={setCity} />
            <Pressable onPress={saveCity}><Text style={styles.food}>Save</Text></Pressable>
          </View>
          <Pressable onPress={() => setPicking(!picking)}>
            <Text style={styles.badge}>{picking ? '✅ Ho gaya' : drop ? '🏠 Drop location badlo' : '🏠 Drop location set karo'}</Text>
          </Pressable>
          {picking && <MapPicker value={drop} onChange={saveDrop} />}
          <View style={styles.row}>
            {filters.map((f) => (
              <Pressable key={f} style={[styles.chip, filter === f && styles.active]} onPress={() => pick(f)}>
                <Text style={[styles.badge, filter === f && styles.white]}>{f}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      }
      ListEmptyComponent={
        <Text style={styles.muted}>{filter === 'Mera sheher' ? 'Aapke sheher mein abhi koi donation nahi' : message}</Text>
      }
      renderItem={({ item }) => (
        <View style={[styles.card, item.same_city && styles.near]}>
          {item.same_city && <Text style={styles.badge}>📌 Aapke sheher mein</Text>}
          <Text style={styles.food}>{item.food_name}</Text>
          {item.diet && <Text style={styles.muted}>{item.diet === 'Veg' ? '🟢 Veg' : '🔴 Non-veg'}</Text>}
          <Text style={styles.muted}>{item.quantity} · {item.city ?? 'City not given'}</Text>
          <Text style={styles.muted}>{item.pickup_address}</Text>
          {item.pickup_date && <Text style={styles.muted}>Pickup: {item.pickup_date}</Text>}
          {filter === 'Sabse paas' && item.km !== undefined && <Text style={styles.badge}>{trip(item.km)}</Text>}
          {spot?.id === item.id && (
            <>
              <MapView style={styles.map}
                initialRegion={{ ...spot.pickup, latitudeDelta: 0.08, longitudeDelta: 0.08 }}>
                <Marker coordinate={spot.pickup} title="Pickup" />
                {drop && <Marker coordinate={drop} title="Drop" pinColor="green" />}
                {drop && <Polyline coordinates={[spot.pickup, drop]} strokeColor={colors.primary} strokeWidth={3} />}
              </MapView>
              <Text style={styles.badge}>{drop ? trip(distance(drop, spot.pickup)) : 'Distance ke liye drop location set karo'}</Text>
            </>
          )}
          <View style={styles.row}>
            <Pressable onPress={() => showMap(item)}><Text style={styles.food}>📍 Map</Text></Pressable>
            <Pressable onPress={() => accept(item.id)}><Text style={styles.food}>Accept</Text></Pressable>
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingTop: 60, gap: spacing.md },
  header: { gap: spacing.sm },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  input: { flex: 1, height: 46, borderWidth: 1, borderColor: '#DDE5DA', borderRadius: radius.md, paddingHorizontal: spacing.md, backgroundColor: colors.card, color: colors.text },
  card: { padding: spacing.md, gap: 4, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.primaryLight },
  near: { backgroundColor: '#DFF5E1', borderColor: colors.primary, borderWidth: 2 },
  badge: { color: colors.primary, fontWeight: '800' },
  food: { fontSize: 18, fontWeight: '700', color: colors.primary },
  muted: { color: colors.muted },
  map: { height: 200, marginTop: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  chip: { flex: 1, alignItems: 'center', padding: 10, borderRadius: 24, borderWidth: 1, borderColor: colors.primary },
  active: { backgroundColor: colors.primary },
  white: { color: '#FFFFFF' },
});