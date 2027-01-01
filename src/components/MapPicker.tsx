import { useRef, useState } from 'react';
import { View, Text } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { colors } from '../constants/theme';

export type Point = { latitude: number; longitude: number };

export default function MapPicker({ value, onChange }: { value: Point | null; onChange: (p: Point) => void }) {
  const [start] = useState(value ?? { latitude: 28.4744, longitude: 77.504 });
  const map = useRef<MapView>(null);

  const goToMe = async () => {
    if (value) return;
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const { coords } = await Location.getCurrentPositionAsync({});
      map.current?.animateToRegion(
        { latitude: coords.latitude, longitude: coords.longitude, latitudeDelta: 0.008, longitudeDelta: 0.008 },
        800,
      );
    } catch {}
  };

  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: colors.text, fontWeight: '700' }}>
        {value ? '📍 Location set (badalne ke liye map dabao)' : 'Map par apni location dabao'}
      </Text>
      <MapView
        ref={map}
        style={{ height: 220 }}
        initialRegion={{ ...start, latitudeDelta: 0.05, longitudeDelta: 0.05 }}
        showsUserLocation
        onMapReady={goToMe}
        onPress={(e) => onChange(e.nativeEvent.coordinate)}>
        {value && <Marker coordinate={value} />}
      </MapView>
    </View>
  );
}