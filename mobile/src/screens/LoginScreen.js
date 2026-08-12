import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../config/api';
import { useAuth } from '../context/AuthContext';
import { Button, ErrorText, TextField } from '../components/UI';
import { colors, spacing } from '../theme';

const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'chris@truckgo.demo', password: 'customer123' },
  { label: 'Driver (approved)', email: 'dave@truckgo.demo', password: 'driver123' },
  { label: 'Driver (pending)', email: 'sam@truckgo.demo', password: 'driver123' },
  { label: 'Admin', email: 'admin@truckgo.demo', password: 'admin123' },
];

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { loginWithToken } = useAuth();

  async function handleSubmit() {
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email: email.trim(), password });
      await loginWithToken(res.data.token, res.data.user, res.data.driverProfile);
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Check your server connection and credentials.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing(6) }} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Log in</Text>

          <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
          <TextField label="Password" value={password} onChangeText={setPassword} secureTextEntry />
          <ErrorText>{error}</ErrorText>
          <Button title="Log in" onPress={handleSubmit} loading={loading} />

          <View style={styles.linksRow}>
            <Text style={styles.mutedText}>No account? </Text>
            <Pressable onPress={() => navigation.navigate('SignupCustomer')}>
              <Text style={styles.link}>Sign up</Text>
            </Pressable>
            <Text style={styles.mutedText}> or </Text>
            <Pressable onPress={() => navigation.navigate('SignupDriver')}>
              <Text style={styles.link}>register your truck</Text>
            </Pressable>
          </View>

          {__DEV__ && (
            <View style={styles.demoBox}>
              <Text style={styles.demoTitle}>Demo accounts</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2) }}>
                {DEMO_ACCOUNTS.map((d) => (
                  <Pressable
                    key={d.email}
                    onPress={() => {
                      setEmail(d.email);
                      setPassword(d.password);
                    }}
                    style={styles.demoChip}
                  >
                    <Text style={styles.demoChipLabel}>{d.label}</Text>
                    <Text style={styles.demoChipEmail}>{d.email}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          <Pressable onPress={() => navigation.navigate('ServerSettings')} style={{ marginTop: spacing(6) }}>
            <Text style={[styles.link, { textAlign: 'center' }]}>Server settings</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '800', color: colors.ink900, marginBottom: spacing(6) },
  linksRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing(4) },
  mutedText: { color: colors.ink600 },
  link: { color: colors.brandDark, fontWeight: '700' },
  demoBox: { marginTop: spacing(8), padding: spacing(4), borderRadius: 16, borderWidth: 1, borderColor: colors.ink100, borderStyle: 'dashed' },
  demoTitle: { fontSize: 11, fontWeight: '700', color: colors.ink400, textTransform: 'uppercase', marginBottom: spacing(2) },
  demoChip: { backgroundColor: colors.ink50, borderRadius: 12, paddingVertical: spacing(2), paddingHorizontal: spacing(3), width: '47%' },
  demoChipLabel: { fontWeight: '700', fontSize: 12, color: colors.ink800 },
  demoChipEmail: { fontSize: 11, color: colors.ink400, marginTop: 2 },
});
