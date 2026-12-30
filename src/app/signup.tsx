import { useState } from 'react';
import { Text, TextInput, Pressable, View, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { colors, spacing, radius } from '../constants/theme';
import { API_URL } from '../constants/api';
import { saveToken, saveRole } from '../constants/session';

const roles = ['Donor', 'NGO', 'Volunteer'];

export default function Signup() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [role, setRole] = useState('Donor');
  const [error, setError] = useState('');

  const set = (key: keyof typeof form) => (value: string) => setForm({ ...form, [key]: value });

  const onSignup = async () => {
      if (!form.name.trim()) return setError('Enter your name');
      if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return setError('Enter a valid email');
      if (form.password.length < 6) return setError('Password must be at least 6 characters');
      setError('');
      try {
        const res = await fetch(`${API_URL}/auth/signup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...form, name: form.name.trim(), email: form.email.trim(), role }),
        });
        const data = await res.json();
        if (!res.ok) return setError(typeof data.detail === 'string' ? data.detail : 'Check your details');
        router.replace('/home');
        await saveToken(data.token);
        //await saveRole(data.role);
      } catch {
        setError('Cannot reach server');
      }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Create account</Text>
      <TextInput style={styles.input} placeholder="Name" placeholderTextColor={colors.muted} value={form.name} onChangeText={set('name')} />
      <TextInput style={styles.input} placeholder="Email" placeholderTextColor={colors.muted} value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" />
      <TextInput style={styles.input} placeholder="Password" placeholderTextColor={colors.muted} value={form.password} onChangeText={set('password')} secureTextEntry autoCapitalize="none" />

      <View style={styles.row}>
        {roles.map((r) => (
          <Pressable key={r} style={[styles.chip, role === r && styles.active]} onPress={() => setRole(r)}>
            <Text style={{ color: role === r ? '#FFFFFF' : colors.primary }}>{r}</Text>
          </Pressable>
        ))}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable style={[styles.button, styles.active]} onPress={onSignup}>
        <Text style={styles.buttonText}>Sign up</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.md },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  input: { height: 50, borderWidth: 1, borderColor: '#DDE5DA', borderRadius: radius.md, paddingHorizontal: spacing.md, backgroundColor: colors.card, color: colors.text },
  row: { flexDirection: 'row', gap: spacing.sm },
  chip: { flex: 1, alignItems: 'center', padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.primary },
  active: { backgroundColor: colors.primary },
  button: { height: 52, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  error: { color: '#C62828' },
});