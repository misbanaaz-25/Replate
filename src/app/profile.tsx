import { useEffect, useState } from 'react';
import { View, Text, TextInput, ScrollView, Pressable, StyleSheet, Alert, ActivityIndicator, Modal } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { File } from 'expo-file-system';
import { router } from 'expo-router';
import { API_URL } from '../constants/api';
import { getToken, clearToken } from '../constants/session';
import { colors, spacing, radius } from '../constants/theme';

type Post = { id: number; image: string; caption: string };
type Data = { name: string; role: string; city: string | null; about: string; posts: Post[]; photo: string | null; accepted: number; donated: number; address: string };

const call = async (path: string, method = 'GET', body?: FormData | string) => {
  const headers: Record<string, string> = { Authorization: `Bearer ${await getToken()}` };
  if (typeof body === 'string') headers['Content-Type'] = 'application/json';
  const res = await fetch(`${API_URL}/profile${path}`, { method, headers, body });
  const data = await res.json();
  if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Check your details');
  return data;
};
const fail = (e: unknown) => Alert.alert((e as Error).message);

export default function Profile() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [about, setAbout] = useState('');
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState<Post | null>(null);

  const load = async () => {
    const next: Data = await call('');
    setData(next);
    return next;
  };

  useEffect(() => {
    load().catch((e) => setError((e as Error).message));
  }, []);

  const startEdit = () => {
    if (!data) return;
    setName(data.name);
    setCity(data.city ?? '');
    setAbout(data.about);
    setAddress(data.address);
    setEditing(true);
  };

  const saveProfile = async () => {
    try {
      await call('', 'PUT', JSON.stringify({ name, city, about, address }));
      await load();
      setEditing(false);
    } catch (e) {
      fail(e);
    }
  };

  const changePhoto = async () => {
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6 });
    if (picked.canceled) return;
    try {
      const form = new FormData();
      form.append('photo', new File(picked.assets[0].uri) as unknown as Blob);
      await call('/photo', 'POST', form);
      await load();
    } catch (e) {
      fail(e);
    }
  };

  const pickPhoto = async () => {
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6 });
    if (!picked.canceled) setDraft(picked.assets[0].uri);
  };

  const share = async () => {
    setBusy(true);
    try {
      const form = new FormData();
      form.append('photo', new File(draft) as unknown as Blob);
      form.append('caption', caption);
      await call('/posts', 'POST', form);
      setDraft('');
      setCaption('');
      await load();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const remove = (post: Post) =>
    Alert.alert('Delete this post?', '', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => call(`/posts/${post.id}`, 'DELETE').then(() => { setOpen(null); return load(); }).catch(fail) },
    ]);

  const logout = async () => {
    await clearToken();
    router.replace('/login');
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.bar}>
        <Text style={styles.action} onPress={() => router.back()}>← Back</Text>
        <Text style={styles.action} onPress={logout}>Logout</Text>
      </View>
      {!data && (error ? <Text style={styles.muted}>{error}</Text> : <ActivityIndicator color={colors.primary} />)}
      {data && (
        <>
          <View style={styles.header}>
            <Pressable style={styles.avatar} onPress={changePhoto}>
              {data.photo ? (
                <Image source={`${API_URL}${data.photo}`} style={styles.face} contentFit="cover" />
              ) : (
                <Text style={styles.letter}>{data.name.charAt(0).toUpperCase()}</Text>
              )}
            </Pressable>
            <View style={styles.stat}>
              <Text style={styles.count}>{data.posts.length}</Text>
              <Text style={styles.muted}>Posts</Text>
            </View>
            {data.role !== 'Volunteer' && (
              <View style={styles.stat}>
                <Text style={styles.count}>{data.role === 'NGO' ? data.accepted : data.donated}</Text>
                <Text style={styles.muted}>{data.role === 'NGO' ? 'Accepted' : 'Donated'}</Text>
              </View>
            )}
          </View>

          <View style={styles.block}>
            {editing ? (
              <>
                <Text style={styles.action} onPress={changePhoto}>📷 Change photo</Text>
                <TextInput style={styles.field} value={name} onChangeText={setName} maxLength={80} placeholder="Naam" placeholderTextColor={colors.muted} />
                <TextInput style={styles.field} value={city} onChangeText={setCity} maxLength={80} placeholder="City" placeholderTextColor={colors.muted} />
                <TextInput style={styles.field} value={address} onChangeText={setAddress} maxLength={255} placeholder="Address" placeholderTextColor={colors.muted} />
                <TextInput style={styles.input} value={about} onChangeText={setAbout} multiline maxLength={1000}
                  placeholder="About us" placeholderTextColor={colors.muted} />
              </>
            ) : (
              <>
                <Text style={styles.name}>{data.name}</Text>
                {!!data.city && <Text style={styles.muted}>{data.city}</Text>}
                {!!data.address && <Text style={styles.muted}>📍 {data.address}</Text>}
                {!!data.about && <Text style={styles.text}>{data.about}</Text>}
              </>
            )}
          </View>

          <View style={styles.buttons}>
            <Pressable style={styles.button} onPress={editing ? saveProfile : startEdit}>
              <Text style={styles.label}>{editing ? 'Save' : 'Edit profile'}</Text>
            </Pressable>
            <Pressable style={styles.button} onPress={pickPhoto}>
              <Text style={styles.label}>New post</Text>
            </Pressable>
          </View>

          <View style={styles.grid}>
            {data.posts.map((p) => (
              <Pressable key={p.id} style={styles.tile} onPress={() => setOpen(p)}>
                <Image source={`${API_URL}${p.image}`} style={styles.photo} contentFit="cover" />
              </Pressable>
            ))}
          </View>
          {data.posts.length === 0 && <Text style={styles.empty}>Abhi koi post nahi</Text>}
        </>
      )}

      <Modal visible={!!draft} animationType="slide" onRequestClose={() => setDraft('')}>
        <ScrollView style={styles.screen} contentContainerStyle={styles.sheet} keyboardShouldPersistTaps="handled">
          <Text style={styles.link} onPress={() => setDraft('')}>Cancel</Text>
          {!!draft && <Image source={draft} style={styles.large} />}
          <TextInput style={styles.input} value={caption} onChangeText={setCaption} maxLength={300} multiline
            placeholder="Caption likho" placeholderTextColor={colors.muted} />
          <Pressable style={styles.share} onPress={share} disabled={busy}>
            <Text style={styles.white}>{busy ? 'Sharing...' : 'Share'}</Text>
          </Pressable>
        </ScrollView>
      </Modal>

      <Modal visible={!!open} animationType="fade" onRequestClose={() => setOpen(null)}>
        <ScrollView style={styles.screen} contentContainerStyle={styles.sheet}>
          <Text style={styles.link} onPress={() => setOpen(null)}>Close</Text>
          {open && (
            <>
              <Image source={`${API_URL}${open.image}`} style={styles.large} />
              <Text style={styles.caption}>{open.caption}</Text>
              <Text style={styles.remove} onPress={() => remove(open)}>Delete post</Text>
            </>
          )}
        </ScrollView>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FFFFFF' },
  content: { paddingTop: 52, paddingBottom: 40, gap: spacing.md },
  bar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.md },
  action: { color: colors.text, fontSize: 15, fontWeight: '600' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, marginTop: spacing.sm },
  avatar: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryLight },
  letter: { fontSize: 34, fontWeight: '700', color: colors.primary },
  face: { width: 88, height: 88, borderRadius: 44 },
  field: { borderWidth: 1, borderColor: '#DDDDDD', borderRadius: 8, padding: 12, color: colors.text },
  stat: { flex: 1, alignItems: 'center' },
  count: { fontSize: 20, fontWeight: '700', color: colors.text },
  block: { paddingHorizontal: spacing.md, gap: 4 },
  name: { fontSize: 17, fontWeight: '700', color: colors.text },
  muted: { color: colors.muted },
  text: { color: colors.text, lineHeight: 20 },
  buttons: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.md },
  button: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 8, backgroundColor: '#EFEFEF' },
  label: { fontWeight: '600', color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1, borderColor: '#EFEFEF' },
  tile: { width: '33.333%', aspectRatio: 1, padding: 1 },
  photo: { flex: 1 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: spacing.lg },
  input: { borderWidth: 1, borderColor: '#DDDDDD', borderRadius: 8, padding: 12, color: colors.text, minHeight: 80, textAlignVertical: 'top' },
  link: { color: colors.primary, fontWeight: '800' },
  share: { alignItems: 'center', padding: 14, borderRadius: 8, backgroundColor: colors.primary },
  white: { color: '#FFFFFF', fontWeight: '800' },
  sheet: { padding: spacing.lg, paddingTop: 56, gap: spacing.md },
  large: { width: '100%', aspectRatio: 1, borderRadius: radius.md },
  caption: { fontSize: 16, color: colors.text },
  remove: { color: '#B3261E', fontWeight: '800' },
});