import { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import MapPicker, { Point } from '../components/MapPicker';
import { API_URL } from '../constants/api';
import { getToken } from '../constants/session';

const green = '#1F6F50';
const empty = { food_name: '', quantity: '', pickup_address: '', city: '' };
const fields = [
  ['food_name', 'Food name', 'e.g. Dal chawal'],
  ['quantity', 'Quantity', 'e.g. 10 plates'],
  ['pickup_address', 'Pickup address', 'House no., street, area'],
  ['city', 'City', 'e.g. Greater Noida'],
] as const;
const days = ['Aaj', 'Kal', 'Parso'];

const dateAfter = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function Donor() {
  const [form, setForm] = useState(empty);
  const [day, setDay] = useState(0);
  const [diet, setDiet] = useState<'Veg' | 'Non-veg' | null>(null);
  const [point, setPoint] = useState<Point | null>(null);
  const [ngos, setNgos] = useState<{ id: number; name: string }[]>([]);
  const [ngoId, setNgoId] = useState<number | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => { Location.requestForegroundPermissionsAsync().catch(() => {}); }, []);

  useEffect(() => {
    setNgoId(null);
    setNgos([]);
    if (form.city.trim().length < 2) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`${API_URL}/donations/ngos?city=${encodeURIComponent(form.city.trim())}`, {
          headers: { Authorization: `Bearer ${await getToken()}` },
        });
        const data = await res.json();
        if (active && res.ok) setNgos(data);
      } catch {}
    }, 500);
    return () => { active = false; clearTimeout(timer); };
  }, [form.city]);

  const onDonate = async () => {
    if (Object.values(form).some((v) => !v.trim())) return setMessage('Fill all fields');
    if (!diet) return setMessage('Veg ya Non-veg chuno');
    if (!point) return setMessage('Map par pickup location dabao');
    try {
      const res = await fetch(`${API_URL}/donations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await getToken()}` },
        body: JSON.stringify({ ...form, ...point, diet, pickup_date: dateAfter(day), ngo_id: ngoId }),
      });
      const data = await res.json();
      if (!res.ok) return setMessage(typeof data.detail === 'string' ? data.detail : 'Check your details');
      setForm(empty);
      setDay(0);
      setDiet(null);
      setPoint(null);
      setMessage('Donation added ✅');
    } catch {
      setMessage('Cannot reach server');
    }
  };

  const chip = (key: string | number, label: string, active: boolean, onPress: () => void) => (
    <Pressable key={key} style={[styles.chip, active && styles.chipActive]} onPress={onPress}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.back} onPress={() => router.back()}>←</Text>
        <View>
          <Text style={styles.title}>Donate food</Text>
          <Text style={styles.subtitle}>Bacha hua khana kisi tak pahunchao</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.row}>
          <Pressable style={styles.link} onPress={() => router.push('/mine')}>
            <Text style={styles.linkText}>Meri donations</Text>
          </Pressable>
          <Pressable style={styles.link} onPress={() => router.push('/search')}>
            <Text style={styles.linkText}>NGO dhoondho</Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.heading}>Khane ki detail</Text>
          {fields.map(([key, label, hint]) => (
            <View key={key} style={styles.field}>
              <Text style={styles.label}>{label}</Text>
              <TextInput style={styles.input} placeholder={hint} placeholderTextColor="#9AA59E"
                value={form[key]} onChangeText={(v) => setForm((f) => ({ ...f, [key]: v }))} />
            </View>
          ))}
          <Text style={styles.label}>Khana kaisa hai?</Text>
          <View style={styles.row}>
            {chip('veg', '🟢 Veg', diet === 'Veg', () => setDiet('Veg'))}
            {chip('nonveg', '🔴 Non-veg', diet === 'Non-veg', () => setDiet('Non-veg'))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.heading}>Pickup</Text>
          <MapPicker value={point} onChange={setPoint} />
          <Text style={styles.label}>Kab?</Text>
          <View style={styles.row}>{days.map((d, i) => chip(d, d, day === i, () => setDay(i)))}</View>
        </View>

        <View style={styles.card}>
          <Text style={styles.heading}>Kisko dena hai?</Text>
          <View style={styles.row}>
            {chip('all', 'Sabke liye', ngoId === null, () => setNgoId(null))}
            {ngos.map((n) => chip(n.id, n.name, ngoId === n.id, () => setNgoId(n.id)))}
          </View>
        </View>

        {!!message && <Text style={styles.message}>{message}</Text>}
        <Pressable style={styles.button} onPress={onDonate}>
          <Text style={styles.buttonText}>Donate</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F6F8F5' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: green, paddingTop: 52, paddingBottom: 20, paddingHorizontal: 20 },
  back: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  title: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  subtitle: { color: '#DCEBE3', fontSize: 13 },
  content: { padding: 16, paddingBottom: 48, gap: 14 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, gap: 12, elevation: 1 },
  heading: { fontSize: 16, fontWeight: '800', color: '#24332B' },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600', color: '#66756C' },
  input: { height: 48, borderWidth: 1, borderColor: '#E0E7E2', borderRadius: 10, paddingHorizontal: 12, color: '#24332B' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  link: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 12, backgroundColor: '#E6ECE7' },
  linkText: { color: green, fontWeight: '700' },
  chip: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 24, borderWidth: 1, borderColor: '#CBD8D0' },
  chipActive: { backgroundColor: green, borderColor: green },
  chipText: { color: '#24332B', fontWeight: '600' },
  chipTextActive: { color: '#FFFFFF' },
  message: { textAlign: 'center', color: '#24332B', fontWeight: '700' },
  button: { height: 54, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: green },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
});