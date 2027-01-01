import { useEffect, useState } from 'react';
import { View, Text, TextInput, FlatList, StyleSheet, Pressable, Alert } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import MapPicker, { Point } from '../components/MapPicker';
import { API_URL } from '../constants/api';
import { getToken } from '../constants/session';

type Donation = {
  id: number; food_name: string; quantity: string; pickup_address: string;
  diet: 'Veg' | 'Non-veg' | null; city: string | null; pickup_date: string | null; same_city: boolean;
  latitude: number | null; longitude: number | null; km?: number;
};
type Filter = 'Sab' | 'Mera sheher' | 'Sabse paas';
const filters: Filter[] = ['Sab', 'Mera sheher', 'Sabse paas'];
const green = '#1F6F50';

const distance = (a: Point, b: Point) => {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
const trip = (km: number) => `${km.toFixed(1)} km · lagbhag ${Math.max(1, Math.round((km / 25) * 60))} min`;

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
      setMessage('Abhi koi donation nahi');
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
    <View style={styles.screen}>
      <View style={styles.top}>
        <Text style={styles.back} onPress={() => router.back()}>←</Text>
        <View>
          <Text style={styles.title}>Available food</Text>
          <Text style={styles.subtitle}>Accept karo aur zarooratmand tak pahunchao</Text>
        </View>
      </View>

      <FlatList
        contentContainerStyle={styles.content}
        data={shown}
        extraData={[spot, drop]}
        keyExtractor={(item) => String(item.id)}
        refreshing={loading}
        onRefresh={load}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.card}>
              <View style={styles.row}>
                <TextInput style={styles.input} placeholder="Aapki NGO ki city" placeholderTextColor="#9AA59E"
                  value={city} onChangeText={setCity} />
                <Pressable style={styles.primary} onPress={saveCity}><Text style={styles.white}>Save</Text></Pressable>
              </View>
              <Pressable style={styles.soft} onPress={() => setPicking(!picking)}>
                <Text style={styles.link}>{picking ? 'Ho gaya' : drop ? 'Drop location badlo' : 'Drop location set karo'}</Text>
              </Pressable>
              {picking && <MapPicker value={drop} onChange={saveDrop} />}
            </View>
            <View style={styles.row}>
              {filters.map((f) => (
                <Pressable key={f} style={[styles.chip, filter === f && styles.active]} onPress={() => pick(f)}>
                  <Text style={[styles.chipText, filter === f && styles.white]}>{f}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        }
        ListEmptyComponent={
          <Text style={styles.empty}>{filter === 'Mera sheher' ? 'Aapke sheher mein abhi koi donation nahi' : message}</Text>
        }
        renderItem={({ item }) => (
          <View style={[styles.card, item.same_city && styles.near]}>
            {item.same_city && <Text style={styles.tag}>Aapke sheher mein</Text>}
            <Text style={styles.food}>{item.diet ? (item.diet === 'Veg' ? '🟢 ' : '🔴 ') : ''}{item.food_name}</Text>
            <Text style={styles.muted}>{item.quantity} · {item.city ?? 'City not given'}</Text>
            <Text style={styles.muted}>{item.pickup_address}</Text>
            {item.pickup_date && <Text style={styles.muted}>Pickup: {item.pickup_date}</Text>}
            {filter === 'Sabse paas' && item.km !== undefined && <Text style={styles.link}>{trip(item.km)}</Text>}
            {spot?.id === item.id && (
              <>
                <MapView style={styles.map}
                  initialRegion={{ ...spot.pickup, latitudeDelta: 0.08, longitudeDelta: 0.08 }}>
                  <Marker coordinate={spot.pickup} title="Pickup" />
                  {drop && <Marker coordinate={drop} title="Drop" pinColor="green" />}
                  {drop && <Polyline coordinates={[spot.pickup, drop]} strokeColor={green} strokeWidth={3} />}
                </MapView>
                <Text style={styles.link}>{drop ? trip(distance(drop, spot.pickup)) : 'Distance ke liye drop location set karo'}</Text>
              </>
            )}
            <View style={styles.row}>
              <Pressable style={styles.soft} onPress={() => showMap(item)}><Text style={styles.link}>Map</Text></Pressable>
              <Pressable style={[styles.primary, styles.grow]} onPress={() => accept(item.id)}><Text style={styles.white}>Accept</Text></Pressable>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F6F8F5' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: green, paddingTop: 52, paddingBottom: 20, paddingHorizontal: 20 },
  back: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  title: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  subtitle: { color: '#DCEBE3', fontSize: 13 },
  content: { padding: 16, paddingBottom: 48, gap: 14 },
  header: { gap: 14 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, gap: 8, elevation: 1 },
  near: { borderWidth: 1.5, borderColor: green },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { flex: 1, height: 46, borderWidth: 1, borderColor: '#E0E7E2', borderRadius: 10, paddingHorizontal: 12, color: '#24332B' },
  primary: { height: 46, paddingHorizontal: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: green },
  soft: { height: 46, paddingHorizontal: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: '#E6ECE7' },
  grow: { flex: 1 },
  chip: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 24, backgroundColor: '#E6ECE7' },
  active: { backgroundColor: green },
  chipText: { color: '#24332B', fontWeight: '600' },
  white: { color: '#FFFFFF', fontWeight: '800' },
  link: { color: green, fontWeight: '700' },
  tag: { alignSelf: 'flex-start', backgroundColor: '#E3F1E9', color: green, fontSize: 12, fontWeight: '700', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, overflow: 'hidden' },
  food: { fontSize: 18, fontWeight: '800', color: '#24332B' },
  muted: { color: '#66756C' },
  empty: { textAlign: 'center', color: '#66756C', marginTop: 24 },
  map: { height: 200, borderRadius: 10 },
});