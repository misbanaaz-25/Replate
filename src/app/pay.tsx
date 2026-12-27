import { useState } from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { API_URL } from '../constants/api';
import { getToken } from '../constants/session';
import { colors, spacing, radius } from '../constants/theme';

const amounts = [20, 50, 100, 500];
const methods = ['UPI', 'Card', 'Wallet'];

export default function Pay() {
  const [amount, setAmount] = useState(50);
  const [method, setMethod] = useState('UPI');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const pay = async () => {
    setBusy(true);
    setMessage('');
    try {
      const res = await fetch(`${API_URL}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await getToken()}` },
        body: JSON.stringify({ amount, method }),
      });
      const data = await res.json();
      setMessage(res.ok ? `✅ ₹${data.amount} ka demo payment ho gaya (ID #${data.id})` : 'Payment failed');
    } catch {
      setMessage('Cannot reach server');
    } finally {
      setBusy(false);
    }
  };

  const chips = <T,>(list: T[], selected: T, select: (v: T) => void, prefix = '') => (
    <View style={styles.row}>
      {list.map((v) => (
        <Pressable key={String(v)} style={[styles.chip, v === selected && styles.active]} onPress={() => select(v)}>
          <Text style={[styles.chipText, v === selected && styles.white]}>{prefix}{String(v)}</Text>
        </Pressable>
      ))}
    </View>
  );

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Delivery mein saath do 💚</Text>
      <Text style={styles.note}>Demo payment: asli paise nahi katenge</Text>
      {chips(amounts, amount, setAmount, '₹')}
      {chips(methods, method, setMethod)}
      <Pressable style={styles.button} onPress={pay} disabled={busy}>
        {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.white}>Pay ₹{amount}</Text>}
      </Pressable>
      <Text style={styles.chipText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.md, backgroundColor: colors.background },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  note: { color: colors.muted },
  row: { flexDirection: 'row', gap: spacing.sm },
  chip: { flex: 1, alignItems: 'center', padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.primary },
  chipText: { color: colors.primary, fontWeight: '700' },
  active: { backgroundColor: colors.primary },
  white: { color: '#FFFFFF', fontWeight: '700' },
  button: { height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
});