import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../config/api';
import { useAuth } from '../context/AuthContext';
import { Button, ErrorText, TextField } from '../components/UI';
import { colors, spacing } from '../theme';

export default function SignupCustomerScreen({ navigation }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { loginWithToken } = useAuth();

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit() {
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/register', form);
      await loginWithToken(res.data.token, res.data.user, null);
    } catch (err) {
      setError(err.response?.data?.error || 'Signup failed. Check your server connection.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing(6) }} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Create your account</Text>
          <Text style={styles.sub}>Book trucks and drivers to move your stuff.</Text>

          <TextField label="Full name" value={form.name} onChangeText={(v) => update('name', v)} />
          <TextField label="Email" value={form.email} onChangeText={(v) => update('email', v)} keyboardType="email-address" />
          <TextField label="Phone" value={form.phone} onChangeText={(v) => update('phone', v)} placeholder="+44 7700 900000" keyboardType="phone-pad" />
          <TextField label="Password" value={form.password} onChangeText={(v) => update('password', v)} secureTextEntry />

          <ErrorText>{error}</ErrorText>
          <Button title="Sign up" onPress={handleSubmit} loading={loading} />

          <View style={styles.linksRow}>
            <Text style={styles.mutedText}>Already have an account? </Text>
            <Pressable onPress={() => navigation.navigate('Login')}>
              <Text style={styles.link}>Log in</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '800', color: colors.ink900 },
  sub: { color: colors.ink600, marginTop: spacing(1), marginBottom: spacing(6) },
  linksRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing(4) },
  mutedText: { color: colors.ink600 },
  link: { color: colors.brandDark, fontWeight: '700' },
});
