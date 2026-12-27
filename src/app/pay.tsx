import { useState } from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator, Modal } from 'react-native';
import { WebView } from 'react-native-webview';
import { API_URL } from '../constants/api';
import { getToken } from '../constants/session';
import { colors, spacing, radius } from '../constants/theme';

const amounts = [20, 50, 100, 500];

const checkout = (order: { order_id: string; amount: number; key_id: string }) => {
  const options = {
    key: order.key_id, order_id: order.order_id, amount: order.amount, currency: 'INR',
    name: 'RePlate', description: 'Delivery support', theme: { color: '#2E7D32' },
    callback_url: `${API_URL}/payments/callback`, redirect: true,
  };
  return `<html><head><meta name="viewport" content="width=device-width, initial-scale=1"></head><body>
    <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
    <script>new Razorpay(${JSON.stringify(options)}).open();</script></body></html>`;
};

export default function Pay() {
  const [amount, setAmount] = useState(50);
  const [html, setHtml] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const pay = async () => {
    setBusy(true);
    setMessage('');
    try {
      const res = await fetch(`${API_URL}/payments/order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await getToken()}` },
        body: JSON.stringify({ amount }),
      });
      const data = await res.json();
      if (!res.ok) return setMessage(String(data.detail));
      setHtml(checkout(data));
    } catch {
      setMessage('Cannot reach server');
    } finally {
      setBusy(false);
    }
  };

  const finish = (text: string) => { setHtml(null); setMessage(text); };

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Delivery mein saath do 💚</Text>
      <Text style={styles.note}>Razorpay Test Mode: asli paise nahi katenge</Text>
      <View style={styles.row}>
        {amounts.map((a) => (
          <Pressable key={a} style={[styles.chip, a === amount && styles.active]} onPress={() => setAmount(a)}>
            <Text style={[styles.chipText, a === amount && styles.white]}>₹{a}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable style={styles.button} onPress={pay} disabled={busy}>
        {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.white}>Pay ₹{amount}</Text>}
      </Pressable>
      <Text style={styles.chipText}>{message}</Text>

      <Modal visible={html !== null} animationType="slide" onRequestClose={() => finish('Payment cancelled')}>
        <Text style={styles.close} onPress={() => finish('Payment cancelled')}>✕ Close</Text>
        {html && (
          <WebView
            source={{ html, baseUrl: 'https://api.razorpay.com' }}
            originWhitelist={['*']}
            mixedContentMode="always"
            onMessage={(e) => finish(e.nativeEvent.data === 'success' ? `✅ ₹${amount} payment successful (test)` : 'Payment failed')}
          />
        )}
      </Modal>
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
  close: { padding: spacing.md, paddingTop: 40, textAlign: 'right', color: colors.primary, fontWeight: '700' },
});