import { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet, Pressable, Alert } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { API_URL } from '../constants/api';
import { getToken } from '../constants/session';
import { colors, spacing, radius } from '../constants/theme';

type Donation = { id: number; food_name: string; quantity: string; pickup_address: string };
type Spot = { id: number; latitude: number; longitude: number };

export default function Ngo() {
  const [items, setItems] = useState<Donation[]>([]);
  const [message, setMessage] = useState('Loading...');
  const [loading, setLoading] = useState(false);
  const [spot, setSpot] = useState<Spot | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/donations`, {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });
      const data = await res.json();
      if (!res.ok) return setMessage(String(data.detail));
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
      if (!res.ok) Alert.alert(String(data.detail));
      load();
    } catch {
      Alert.alert('Cannot reach server');
    }
  };

  const showMap = async (item: Donation) => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return Alert.alert('Location permission needed');
      const [place] = await Location.geocodeAsync(item.pickup_address);
      if (!place) return Alert.alert('Address not found');
      setSpot({ id: item.id, latitude: place.latitude, longitude: place.longitude });
    } catch {
      Alert.alert('Could not open map');
    }
  };

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={items}
      extraData={spot}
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
          {spot?.id === item.id && (
            <MapView style={styles.map} initialRegion={{ ...spot, latitudeDelta: 0.01, longitudeDelta: 0.01 }}>
              <Marker coordinate={spot} title={item.food_name} />
            </MapView>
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
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  card: { padding: spacing.md, gap: 4, borderRadius: radius.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.primaryLight },
  food: { fontSize: 18, fontWeight: '700', color: colors.primary },
  muted: { color: colors.muted },
  map: { height: 180, marginTop: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
});