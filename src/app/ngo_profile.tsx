import { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { API_URL } from '../constants/api';
import { getToken } from '../constants/session';
import { colors, spacing } from '../constants/theme';

type Data = {
  name: string; city: string | null; about: string; address: string; photo: string | null;
  accepted: number; posts: { id: number; image: string; caption: string }[];
};

export default function NgoProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [data, setData] = useState<Data | null>(null);
  const [message, setMessage] = useState('Loading...');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_URL}/profile/ngos/${id}`, {
          headers: { Authorization: `Bearer ${await getToken()}` },
        });
        if (!res.ok) throw new Error();
        setData(await res.json());
        setMessage('');
      } catch {
        setMessage('NGO load nahi hui');
      }
    })();
  }, [id]);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.link} onPress={() => router.back()}>← Back</Text>
      {!!message && <Text style={styles.muted}>{message}</Text>}
      {data && (
        <>
          <View style={styles.header}>
            <View style={styles.avatar}>
              {data.photo ? (
                <Image source={`${API_URL}${data.photo}`} style={styles.face} contentFit="cover" />
              ) : (
                <Text style={styles.letter}>{data.name.charAt(0).toUpperCase()}</Text>
              )}
            </View>
            <View style={styles.stat}><Text style={styles.name}>{data.posts.length}</Text><Text style={styles.muted}>Posts</Text></View>
            <View style={styles.stat}><Text style={styles.name}>{data.accepted}</Text><Text style={styles.muted}>Accepted</Text></View>
          </View>
          <View style={styles.block}>
            <Text style={styles.name}>{data.name}</Text>
            {!!data.city && <Text style={styles.muted}>{data.city}</Text>}
            {!!data.address && <Text style={styles.muted}>📍 {data.address}</Text>}
            {!!data.about && <Text style={styles.text}>{data.about}</Text>}
          </View>
          <View style={styles.grid}>
            {data.posts.map((p) => (
              <View key={p.id} style={styles.tile}>
                <Image source={`${API_URL}${p.image}`} style={styles.photo} contentFit="cover" />
              </View>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { paddingTop: 60, paddingBottom: 40, gap: spacing.md },
  link: { paddingHorizontal: spacing.md, color: colors.text, fontWeight: '600' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md },
  avatar: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryLight },
  face: { width: 88, height: 88, borderRadius: 44 },
  letter: { fontSize: 34, fontWeight: '700', color: colors.primary },
  stat: { flex: 1, alignItems: 'center' },
  block: { paddingHorizontal: spacing.md, gap: 4 },
  name: { fontSize: 18, fontWeight: '700', color: colors.text },
  muted: { color: colors.muted, paddingHorizontal: 0 },
  text: { color: colors.text, lineHeight: 20 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: { width: '33.333%', aspectRatio: 1, padding: 1 },
  photo: { flex: 1 },
});