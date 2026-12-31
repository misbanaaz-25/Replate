import { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Alert, Animated, Easing, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { API_URL } from '../constants/api';
import { clearToken, getRole, getToken, saveRole, saveToken } from '../constants/session';

const info = {
  Donor: { food: '🍛', color: '#E4572E', line: 'Aaj kisi ki thali\naap bharoge.', action: 'Tap the plate to donate', path: '/donor' },
  NGO: { food: '🥘', color: '#1F6F50', line: 'Khana tayyar hai,\nbas haath badhao.', action: 'Tap the plate to see food', path: '/ngo' },
  Volunteer: { food: '🛵', color: '#5B3A8E', line: 'Raasta aapka,\nmuskaan unki.', action: 'Tap the plate to deliver', path: '/volunteer' },
} as const;

type Role = keyof typeof info;
const roles = Object.keys(info) as Role[];

export default function Home() {
  const [role, setRole] = useState<Role>('Donor');
  const spin = useRef(new Animated.Value(0)).current;
  const float = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    getRole().then((r) => { if (r && r in info) setRole(r as Role); });
    const steam = Animated.loop(Animated.timing(float, { toValue: 1, duration: 2200, easing: Easing.out(Easing.quad), useNativeDriver: true }));
    steam.start();
    return () => steam.stop();
  }, []);

  const changeRole = async (next: Role) => {
    if (next === role) return;
    try {
      const res = await fetch(`${API_URL}/auth/role`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await getToken()}` },
        body: JSON.stringify({ role: next }),
      });
      const data = await res.json();
      if (!res.ok) return Alert.alert(String(data.detail));
      await saveToken(data.token);
      await saveRole(data.role);
      setRole(data.role);
      spin.setValue(0);
      Animated.spring(spin, { toValue: 1, friction: 6, useNativeDriver: true }).start();
    } catch {
      Alert.alert('Cannot reach server');
    }
  };

  const current = info[role];
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const rise = float.interpolate({ inputRange: [0, 1], outputRange: [10, -30] });
  const fade = float.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0.9, 0] });

  return (
    <ScrollView style={{ backgroundColor: current.color }} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.brand}>RePlate</Text>
      </View>
      <Text style={styles.line}>{current.line}</Text>

      <Animated.Text style={[styles.steam, { opacity: fade, transform: [{ translateY: rise }] }]}>♨️</Animated.Text>
      <Pressable onPress={() => current.path && router.push(current.path)}>
        <Animated.View style={[styles.plate, { transform: [{ rotate }] }]}>
          <View style={[styles.ring, { borderColor: current.color }]}>
            <Text style={styles.food}>{current.food}</Text>
          </View>
        </Animated.View>
      </Pressable>
      <Text style={styles.action}>{current.action}</Text>
      <Text style={[styles.action, { textDecorationLine: 'underline' }]} onPress={() => router.push('/pay')}>
       💚 Delivery mein saath do
       </Text>
       <Text style={styles.action} onPress={() => router.push('/ngos')}>🔍 Search NGO</Text>
       <Text style={styles.action} onPress={() => router.push('/chat')}>💬 Messages</Text>
       <Text style={styles.action} onPress={() => router.push('/notifications')}>🔔 Notifications</Text>

      <View style={styles.row}>
        {roles.map((r, i) => (
          <Pressable key={r} style={[styles.item, i === 1 && styles.lower]} onPress={() => changeRole(r)}>
            <View style={[styles.bowl, r === role && styles.bowlActive]}>
              <Text style={styles.bowlIcon}>{info[r].food}</Text>
            </View>
            <Text style={styles.name}>{r}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: 24, paddingTop: 60, alignItems: 'center' },
  header: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brand: { fontSize: 24, fontWeight: '900', color: '#FFF8E7', letterSpacing: 2 },
  line: { alignSelf: 'stretch', marginTop: 24, fontSize: 32, lineHeight: 40, fontWeight: '800', fontStyle: 'italic', color: '#FFF8E7' },
  steam: { fontSize: 34, marginTop: 30 },
  plate: { width: 250, height: 250, borderRadius: 125, backgroundColor: '#FFF8E7', alignItems: 'center', justifyContent: 'center', elevation: 16 },
  ring: { width: 190, height: 190, borderRadius: 95, borderWidth: 3, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  food: { fontSize: 96 },
  action: { marginTop: 18, color: '#FFF8E7', fontWeight: '700' },
  row: { flexDirection: 'row', alignSelf: 'stretch', justifyContent: 'space-between', marginTop: 30 },
  item: { alignItems: 'center', gap: 8, width: 90 },
  lower: { marginTop: 28 },
  bowl: { width: 70, height: 70, borderRadius: 35, borderWidth: 4, borderColor: '#D9A441', backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  bowlActive: { backgroundColor: '#FFF8E7', transform: [{ scale: 1.15 }] },
  bowlIcon: { fontSize: 30 },
  name: { color: '#FFF8E7', fontWeight: '700' },
});