import { useCallback, useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Alert, ScrollView } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { API_URL } from '../constants/api';
import { getRole, getToken, saveRole, saveToken } from '../constants/session';

const info = {
  Donor: { icon: '🍛', title: 'Khana donate karo', line: 'Aaj kisi ki thali aap bharoge.', path: '/donor' },
  NGO: { icon: '🥘', title: 'Khana dekho', line: 'Khana tayyar hai, haath badhao.', path: '/ngo' },
  Volunteer: { icon: '🛵', title: 'Delivery karo', line: 'Raasta aapka, muskaan unki.', path: '/volunteer' },
} as const;

type Role = keyof typeof info;
const roles = Object.keys(info) as Role[];
const green = '#1F6F50';

export default function Home() {
  const [role, setRole] = useState<Role>('Donor');

  useEffect(() => {
    getRole().then((r) => { if (r && r in info) setRole(r as Role); });
  }, []);

  const [unread, setUnread] = useState({ messages: 0, alerts: 0 });

  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        try {
          const res = await fetch(`${API_URL}/chat/unread`, {
            headers: { Authorization: `Bearer ${await getToken()}` },
          });
          if (res.ok) setUnread(await res.json());
        } catch {}
      };
      load();
      const timer = setInterval(load, 15000);
      return () => clearInterval(timer);
    }, []),
  );

  const openAlerts = async () => {
    try {
      await fetch(`${API_URL}/chat/alerts-seen`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${await getToken()}` },
      });
    } catch {}
    router.push('/notifications');
  };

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
    } catch {
      Alert.alert('Cannot reach server');
    }
  };

  const current = info[role];

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.brand}>RePlate 🍃</Text>
        <Text style={styles.tagline}>{current.line}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.tabs}>
          {roles.map((r) => (
            <Pressable key={r} style={[styles.tab, r === role && styles.tabActive]} onPress={() => changeRole(r)}>
              <Text style={[styles.tabText, r === role && styles.tabTextActive]}>{r}</Text>
            </Pressable>
          ))}
        </View>

        <Pressable style={styles.hero} onPress={() => router.push(current.path)}>
          <Text style={styles.heroIcon}>{current.icon}</Text>
          <Text style={styles.heroTitle}>{current.title}</Text>
        </Pressable>

        <Pressable style={styles.card} onPress={() => router.push('/ngos')}>
          <Text style={styles.cardText}>🔍  NGO dhoondo</Text>
        </Pressable>
        <Pressable style={styles.card} onPress={() => router.push('/pay')}>
          <Text style={styles.cardText}>💚  Delivery mein saath do</Text>
        </Pressable>
      </ScrollView>

      <View style={styles.bar}>
        <View style={styles.item}>
          <Text style={styles.itemIcon}>🏠</Text>
          <Text style={[styles.itemText, { color: green }]}>Home</Text>
        </View>
        <Pressable style={styles.item} onPress={() => router.push('/chat')}>
          <Text style={styles.itemIcon}>💬</Text>
          <Text style={styles.itemText}>Messages</Text>
          {unread.messages > 0 && <Text style={styles.badge}>{unread.messages}</Text>}
        </Pressable>
        <Pressable style={styles.item} onPress={openAlerts}>
          <Text style={styles.itemIcon}>🔔</Text>
          <Text style={styles.itemText}>Alerts</Text>
          {unread.alerts > 0 && <Text style={styles.badge}>{unread.alerts}</Text>}
        </Pressable>
        <Pressable style={styles.item} onPress={() => router.push('/profile')}>
          <Text style={styles.itemIcon}>👤</Text>
          <Text style={styles.itemText}>Profile</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F6F8F5' },
  header: { backgroundColor: green, paddingTop: 56, paddingBottom: 28, paddingHorizontal: 24, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  brand: { fontSize: 32, fontWeight: '900', color: '#FFFFFF', letterSpacing: 1 },
  tagline: { marginTop: 6, fontSize: 15, color: '#DCEBE3' },
  content: { padding: 20, gap: 14 },
  tabs: { flexDirection: 'row', backgroundColor: '#E6ECE7', borderRadius: 14, padding: 4 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 11 },
  tabActive: { backgroundColor: '#FFFFFF' },
  tabText: { color: '#66756C', fontWeight: '600' },
  tabTextActive: { color: green, fontWeight: '800' },
  hero: { alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 20, paddingVertical: 32, gap: 12, elevation: 3 },
  heroIcon: { fontSize: 72 },
  heroTitle: { fontSize: 20, fontWeight: '800', color: green },
  card: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 18, elevation: 1 },
  cardText: { fontSize: 16, fontWeight: '600', color: '#24332B' },
  bar: { flexDirection: 'row', backgroundColor: '#FFFFFF', paddingTop: 10, paddingBottom: 24, borderTopWidth: 1, borderColor: '#E6ECE7' },
  item: { flex: 1, alignItems: 'center', gap: 2 },
  badge: { position: 'absolute', top: -6, right: 16, minWidth: 18, textAlign: 'center', paddingHorizontal: 4, borderRadius: 9, overflow: 'hidden', backgroundColor: '#D93025', color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  itemIcon: { fontSize: 22 },
  itemText: { fontSize: 12, fontWeight: '600', color: '#7A877F' },
});