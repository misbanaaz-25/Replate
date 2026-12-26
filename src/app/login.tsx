import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, KeyboardAvoidingView, ScrollView, Platform } from 'react-native';
import { router } from 'expo-router';
import { colors, spacing, radius } from '../constants/theme';
import { API_URL } from '../constants/api';
import { saveToken, saveRole } from '../constants/session';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');

    const onLogin = async () => {
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter a valid email');
      if (password.length < 6) return setError('Password must be at least 6 characters');
      setError('');
      try {
        const res = await fetch(`${API_URL}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password }),
        });
        const data = await res.json();
        if (!res.ok) return setError(typeof data.detail === 'string' ? data.detail : 'Check your details');
        await saveToken(data.token);
        await saveRole(data.role);
        router.replace('/home');
      } catch {
        setError('Cannot reach server');
      }
    };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <View style={styles.logo}><Text style={styles.logoText}>🍽️</Text></View>
          <Text style={styles.brand}>RePlate</Text>
          <Text style={styles.tagline}>Rescue food. Feed people.</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>Welcome back</Text>

          <Text style={styles.label}>Email</Text>
          <TextInput style={styles.input} value={email} onChangeText={setEmail}
            placeholder="you@example.com" placeholderTextColor={colors.muted}
            keyboardType="email-address" autoCapitalize="none" />

          <Text style={styles.label}>Password</Text>
          <View style={[styles.input, styles.row]}>
            <TextInput style={styles.password} value={password} onChangeText={setPassword}
              placeholder="Minimum 6 characters" placeholderTextColor={colors.muted}
              secureTextEntry={!show} autoCapitalize="none" />
            <Pressable onPress={() => setShow(!show)} hitSlop={10}>
              <Text style={styles.link}>{show ? 'Hide' : 'Show'}</Text>
            </Pressable>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable style={({ pressed }) => [styles.button, pressed && styles.pressed]} onPress={onLogin}>
            <Text style={styles.buttonText}>Log in</Text>
          </Pressable>
          <Text style={styles.link} onPress={() => router.push('/signup')}>New here? Sign up</Text>

        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.lg },
  header: { alignItems: 'center', gap: spacing.sm },
  logo: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  logoText: { fontSize: 36 },
  brand: { fontSize: 32, fontWeight: '800', color: colors.primary },
  tagline: { fontSize: 15, color: colors.muted },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, elevation: 3, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  title: { fontSize: 22, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  label: { fontSize: 13, fontWeight: '600', color: colors.text },
  input: { borderWidth: 1, borderColor: '#DDE5DA', borderRadius: radius.md, paddingHorizontal: spacing.md, height: 50, color: colors.text },
  row: { flexDirection: 'row', alignItems: 'center' },
  password: { flex: 1, color: colors.text },
  link: { color: colors.primary, fontWeight: '600' },
  error: { color: '#C62828', fontSize: 13 },
  button: { backgroundColor: colors.primary, borderRadius: radius.md, height: 52, alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm },
  pressed: { opacity: 0.85 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});