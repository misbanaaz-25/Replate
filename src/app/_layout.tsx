import { Stack, router, usePathname } from 'expo-router';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors } from '../constants/theme';

const hidden = ['/', '/login', '/signup', '/home', '/profile', '/chat', '/notifications', '/ngos', '/ngo-view'];

export default function RootLayout() {
  const path = usePathname();
  return (
    <View style={styles.root}>
      <Stack screenOptions={{ headerShown: false }} />
      {!hidden.includes(path) && (
        <Pressable style={styles.button} onPress={() => router.push('/profile')}>
          <Text style={styles.text}>👤 Profile</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  button: { position: 'absolute', top: 44, right: 16, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.primary },
  text: { color: colors.primary, fontWeight: '800' },
});