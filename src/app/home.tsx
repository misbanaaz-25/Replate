import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors, spacing, radius } from '../constants/theme';
import { router } from 'expo-router';
import { clearToken } from '../constants/session';

const roles = ['Donor', 'NGO', 'Volunteer', 'Admin'];

export default function Home() {
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Choose your role</Text>
      {roles.map((role) => (
        <Pressable key={role} style={styles.card} onPress={() => { if (role === 'Donor') router.push('/donor'); if (role === 'NGO') router.push('/ngo'); }}>
          <Text style={styles.label}>{role}</Text>
        </Pressable>
      ))}
  <Text style={{ textAlign: 'center', color: colors.primary, fontWeight: '600' }}
          onPress={async () => { await clearToken(); router.replace('/login'); }}>>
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
});