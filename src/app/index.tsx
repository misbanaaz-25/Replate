import { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { colors } from '../constants/theme';
import { getToken } from '../constants/session';

export default function Splash() {
   useEffect(() => {
     const timer = setTimeout(async () => {
       const token = await getToken().catch(() => null);
       router.replace(token ? '/home' : '/login');
     }, 2000);
     return () => clearTimeout(timer);
   }, []);

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>RePlate</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.primary },
  title: { fontSize: 44, fontWeight: '800', color: colors.card },
});