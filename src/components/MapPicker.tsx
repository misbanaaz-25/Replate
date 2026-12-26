import { useState } from 'react';
import { View, Text } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { colors } from '../constants/theme';

export type Point = { latitude: number; longitude: number };

export default function MapPicker({ value, onChange }: { value: Point | null; onChange: (p: Point) => void }) {
  const [start] = useState(value ?? { latitude: 28.4744, longitude: 77.504 });

  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: colors.text, fontWeight: '700' }}>
        {value ? '📍 Location set (badalne ke liye map dabao)' : 'Map par apni location dabao'}
      </Text>
      <MapView
        style={{ height: 220 }}
        initialRegion={{ ...start, latitudeDelta: 0.05, longitudeDelta: 0.05 }}
        showsUserLocation
        onPress={(e) => onChange(e.nativeEvent.coordinate)}>
        {value && <Marker coordinate={value} />}
      </MapView>
    </View>
  );
}