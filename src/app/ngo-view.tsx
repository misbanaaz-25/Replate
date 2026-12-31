import { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { API_URL } from '../constants/api';
import { getToken } from '../constants/session';
import { colors, spacing } from '../constants/theme';

type Ngo = {
  name: string; city: string | null; about: string; address: string; photo: string | null; accepted: number;
  posts: { id: number; image: string; caption: string }[];
};

export default function NgoView() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ngo, setNgo] = useState<Ngo | null>(null);
  const [message, setMessage] = useState('Loading...');

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_URL}/profile/ngos/${id}`, {
          headers: { Authorization: `Bearer ${await getToken()}` },
        });
        if (!res.ok) throw new Error();
        setNgo(await res.json());
        setMessage('');
      } catch {
        setMessage('Profile load nahi hui');
      }
    })();
  }, [id]);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.back} onPress={() => router.back()}>← Back</Text>
      {!!message && <Text style={styles.muted}>{message}</Text>}
      {ngo && (
        <>
          {!!ngo.photo && <Image source={`${API_URL}${ngo.photo}`} style={styles.face} contentFit="cover" />}
          <Text style={styles.name}>{ngo.name}</Text>
          {!!ngo.city && <Text style={styles.muted}>{ngo.city}</Text>}
          {!!ngo.address && <Text style={styles.muted}>📍 {ngo.address}</Text>}
          {!!ngo.about && <Text style={styles.text}>{ngo.about}</Text>}
          <Text style={styles.muted}>Accepted donations: {ngo.accepted}</Text>
          <Text style={styles.name} onPress={() => router.push({ pathname: '/chat', params: { id, name: ngo.name } })}>💬 Message</Text>
          {ngo.posts.map((p) => (
            <View key={p.id} style={styles.post}>
              <Image source={`${API_URL}${p.image}`} style={styles.photo} contentFit="cover" />
              {!!p.caption && <Text style={styles.text}>{p.caption}</Text>}
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { padding: spacing.md, paddingTop: 52, gap: spacing.md },
  back: { color: colors.text, fontSize: 15, fontWeight: '600' },
  face: { width: 88, height: 88, borderRadius: 44 },
  name: { fontSize: 20, fontWeight: '700', color: colors.text },
  muted: { color: colors.muted },
  text: { color: colors.text, lineHeight: 20 },
  post: { gap: 4 },
  photo: { width: '100%', aspectRatio: 1, borderRadius: 8 },
});