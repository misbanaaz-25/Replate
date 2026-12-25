import { useState } from 'react';
import { Text, TextInput, Pressable, ScrollView, StyleSheet } from 'react-native';
import { API_URL } from '../constants/api';
import { getToken } from '../constants/session';
import { colors, spacing, radius } from '../constants/theme';

const empty = { food_name: '', quantity: '', pickup_address: '' };
const fields = [
  ['food_name', 'Food name'],
  ['quantity', 'Quantity (e.g. 10 plates)'],
  ['pickup_address', 'Pickup address'],
] as const;

export default function Donor() {
  const [form, setForm] = useState(empty);
  const [message, setMessage] = useState('');

  const onDonate = async () => {
    if (Object.values(form).some((v) => !v.trim())) return setMessage('Fill all fields');
    try {
      const res = await fetch(`${API_URL}/donations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await getToken()}` },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) return setMessage(typeof data.detail === 'string' ? data.detail : 'Check your details');
      setForm(empty);
      setMessage('Donation added ✅');
    } catch {
      setMessage('Cannot reach server');
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Donate food</Text>
      {fields.map(([key, label]) => (
        <TextInput key={key} style={styles.input} placeholder={label} placeholderTextColor={colors.muted}
          value={form[key]} onChangeText={(v) => setForm({ ...form, [key]: v })} />
      ))}
      {message ? <Text style={styles.message}>{message}</Text> : null}
      <Pressable style={styles.button} onPress={onDonate}>
        <Text style={styles.buttonText}>Donate</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.md },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  input: { height: 50, borderWidth: 1, borderColor: '#DDE5DA', borderRadius: radius.md, paddingHorizontal: spacing.md, backgroundColor: colors.card, color: colors.text },
  message: { color: colors.primary },
  button: { height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});