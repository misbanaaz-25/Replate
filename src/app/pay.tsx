import { useState } from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator, TextInput } from 'react-native';
import { router } from 'expo-router';
import { API_URL } from '../constants/api';
import { getToken } from '../constants/session';
import { colors, spacing, radius } from '../constants/theme';

const amounts = [20, 50, 100, 500];
const methods = ['UPI', 'Card'] as const;
type Receipt = { id: number; amount: number; method: string };

export default function Pay() {
  const [amount, setAmount] = useState(50);
  const [method, setMethod] = useState<(typeof methods)[number]>('UPI');
  const [account, setAccount] = useState('');
  const [pin, setPin] = useState('');
  const [askPin, setAskPin] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  const next = () => {
    const ok = method === 'UPI' ? /^[\w.-]+@[a-z]+$/i.test(account) : /^\d{16}$/.test(account);
    if (!ok) return setError(method === 'UPI' ? 'Enter a UPI ID like demo@replate' : 'Enter any 16 digits');
    setError('');
    setPin('');
    setAskPin(true);
  };

  const pay = async () => {
    if (pin.length !== 4) return setError('Enter any 4 digits');
    setBusy(true);
    setError('');
    try {
      await new Promise((r) => setTimeout(r, 2000));
      const res = await fetch(`${API_URL}/payments/demo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await getToken()}` },
        body: JSON.stringify({ amount, method }),
      });
      const data = await res.json();
      if (!res.ok) return setError('Payment failed');
      setReceipt(data);
    } catch {
      setError('Cannot reach server');
    } finally {
      setBusy(false);
    }
  };

  if (busy) {
    return (
      <View style={[styles.screen, styles.center]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.title}>Processing ₹{amount}...</Text>
        <Text style={styles.muted}>Demo payment</Text>
      </View>
    );
  }

  if (receipt) {
    return (
      <View style={[styles.screen, styles.center]}>
        <Text style={styles.tick}>✅</Text>
        <Text style={styles.title}>₹{receipt.amount} mil gaye</Text>
        <Text style={styles.muted}>Receipt #{receipt.id} · {receipt.method} · Demo</Text>
        <Text style={styles.link} onPress={() => router.back()}>Home par wapas</Text>
      </View>
    );
  }

  if (askPin) {
    return (
      <View style={styles.screen}>
        <Text style={styles.title}>{method === 'UPI' ? 'Demo UPI PIN' : 'Demo OTP'}</Text>
        <Text style={styles.muted}>Type any 4 digits, never your real one</Text>
        <TextInput style={styles.input} value={pin} onChangeText={setPin} keyboardType="number-pad" maxLength={4} secureTextEntry autoFocus />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable style={styles.button} onPress={pay}>
          <Text style={styles.white}>Confirm ₹{amount}</Text>
        </Pressable>
        <Text style={styles.link} onPress={() => { setAskPin(false); setError(''); }}>Back</Text>
      </View>
    );
  }

  const chip = (key: string, label: string, active: boolean, onPress: () => void) => (
    <Pressable key={key} style={[styles.chip, active && styles.active]} onPress={onPress}>
      <Text style={[styles.link, active && styles.white]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Delivery mein saath do 💚</Text>
      <Text style={styles.muted}>Demo checkout: asli paise nahi katenge</Text>
      <View style={styles.row}>{amounts.map((a) => chip(String(a), `₹${a}`, a === amount, () => setAmount(a)))}</View>
      <View style={styles.row}>{methods.map((m) => chip(m, m, m === method, () => { setMethod(m); setAccount(''); setError(''); }))}</View>

      <View style={styles.card}>
        <Text style={styles.white}>{method === 'UPI' ? 'Demo UPI ID' : 'Demo Card'}</Text>
        <Text style={styles.number}>{account || (method === 'UPI' ? 'demo@replate' : '0000000000000000')}</Text>
        <Text style={styles.white}>RePlate Test</Text>
      </View>

      <TextInput
        style={styles.input}
        value={account}
        onChangeText={setAccount}
        placeholder={method === 'UPI' ? 'demo@replate' : '16 dummy digits'}
        keyboardType={method === 'UPI' ? 'email-address' : 'number-pad'}
        autoCapitalize="none"
        maxLength={method === 'UPI' ? 40 : 16}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable style={styles.button} onPress={next}>
        <Text style={styles.white}>Pay ₹{amount}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.md, backgroundColor: colors.background },
  center: { alignItems: 'center' },
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  muted: { color: colors.muted },
  tick: { fontSize: 72 },
  row: { flexDirection: 'row', gap: spacing.sm },
  chip: { flex: 1, alignItems: 'center', padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.primary },
  active: { backgroundColor: colors.primary },
  link: { color: colors.primary, fontWeight: '700' },
  white: { color: '#FFFFFF', fontWeight: '700' },
  card: { backgroundColor: '#1F4D2B', borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, elevation: 6 },
  number: { color: '#FFFFFF', fontSize: 22, letterSpacing: 2 },
  button: { height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
  input: { borderWidth: 1, borderColor: colors.primary, borderRadius: radius.md, padding: spacing.md, color: colors.text, backgroundColor: colors.card },
  error: { color: '#C62828' },
});