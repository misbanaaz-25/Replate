import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors, spacing, radius } from '../constants/theme';

export default function Home() {
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>RePlate</Text>
      <Text style={styles.sub}>Save Food, Feed People</Text>
      <Pressable style={styles.button}>
        <Text style={styles.buttonText}>Get Started</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', padding: spacing.lg, backgroundColor: colors.background },
  title: { fontSize: 40, fontWeight: '800', color: colors.primary, textAlign: 'center' },
  sub: { fontSize: 16, color: colors.muted, textAlign: 'center', marginBottom: spacing.lg },
  button: { backgroundColor: colors.primary, padding: spacing.md, borderRadius: radius.md },
  buttonText: { color: colors.card, textAlign: 'center', fontWeight: '700' },
});