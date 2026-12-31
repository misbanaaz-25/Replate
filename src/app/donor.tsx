import { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import * as Location from 'expo-location';
import MapPicker, { Point } from '../components/MapPicker';
import { API_URL } from '../constants/api';
import { getToken } from '../constants/session';
import { colors, spacing, radius } from '../constants/theme';
import { router } from 'expo-router';

const empty = { food_name: '', quantity: '', pickup_address: '', city: '' };
const fields = [
  ['food_name', 'Food name'],
  ['quantity', 'Quantity (e.g. 10 plates)'],
  ['pickup_address', 'Pickup address'],
  ['city', 'City (e.g. Greater Noida)'],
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
    <Pressable key={key} style={[styles.chip, active && styles.active]} onPress={onPress}>
      <Text style={{ color: active ? '#FFFFFF' : colors.primary, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Donate food</Text>
      <Text style={{ color: colors.primary, fontWeight: '700' }} onPress={() => router.push('/mine')}>
       📋 Meri donations dekho →
      </Text>
      <Text style={{ color: colors.primary, fontWeight: '700' }} onPress={() => router.push('/search')}>
        🔍 NGO dhoondho →
      </Text>
      {fields.map(([key, label]) => (
        <TextInput key={key} style={styles.input} placeholder={label} placeholderTextColor={colors.muted}
          value={form[key]} onChangeText={(v) => setForm((f) => ({ ...f, [key]: v }))} />
      ))}

      <Text style={styles.label}>Khana kaisa hai?</Text>
      <View style={styles.row}>
        {chip('veg', '🟢 Veg', diet === 'Veg', () => setDiet('Veg'))}
        {chip('nonveg', '🔴 Non-veg', diet === 'Non-veg', () => setDiet('Non-veg'))}
      </View>

      <MapPicker value={point} onChange={setPoint} />

      <Text style={styles.label}>Pickup kab?</Text>
      <View style={styles.row}>{days.map((d, i) => chip(d, d, day === i, () => setDay(i)))}</View>

      <Text style={styles.label}>Kisko dena hai?</Text>
      <View style={styles.row}>
        {chip('all', 'Sabke liye', ngoId === null, () => setNgoId(null))}
        {ngos.map((n) => chip(n.id, n.name, ngoId === n.id, () => setNgoId(n.id)))}
      </View>

      {message ? <Text style={styles.label}>{message}</Text> : null}
      <Pressable style={styles.button} onPress={onDonate}>
        <Text style={styles.buttonText}>Donate</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingTop: 60, paddingBottom: 60, gap: spacing.md },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  label: { color: colors.text, fontWeight: '700' },
  input: { height: 50, borderWidth: 1, borderColor: '#DDE5DA', borderRadius: radius.md, paddingHorizontal: spacing.md, backgroundColor: colors.card, color: colors.text },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { paddingVertical: 10, paddingHorizontal: spacing.md, borderRadius: 24, borderWidth: 1, borderColor: colors.primary },
  active: { backgroundColor: colors.primary },
  button: { height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});