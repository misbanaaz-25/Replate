import { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { clearToken, getRole } from '../constants/session';
import { colors, spacing, radius } from '../constants/theme';

const roles = ['Donor', 'NGO', 'Volunteer', 'Admin'];

export default function Home() {
  const [myRole, setMyRole] = useState<string | null>(null);
  useEffect(() => { getRole().then(setMyRole); }, []);

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Welcome</Text>
      {roles.filter((r) => r === myRole).map((role) => (
        <Pressable key={role} style={styles.card}
          onPress={() => { if (role === 'Donor') router.push('/donor'); if (role === 'NGO') router.push('/ngo'); }}>
          <Text style={styles.label}>{role}</Text>
        </Pressable>
      ))}
      <Text style={styles.logout} onPress={async () => { await clearToken(); router.replace('/login'); }}>
        Logout
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.md, backgroundColor: colors.background },
  title: { fontSize: 24, fontWeight: '700', color: colors.text },
  card: { padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.primaryLight },
  label: { fontSize: 18, fontWeight: '600', color: colors.primary },
  logout: { textAlign: 'center', color: colors.primary, fontWeight: '600' },
});