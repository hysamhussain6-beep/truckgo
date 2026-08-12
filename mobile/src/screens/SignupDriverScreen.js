import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../config/api';
import { useAuth } from '../context/AuthContext';
import { Button, ErrorText, TextField } from '../components/UI';
import { colors, radius, spacing } from '../theme';

export default function SignupDriverScreen({ navigation }) {
  const [truckTypes, setTruckTypes] = useState({});
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    truck_type: '',
    truck_make: '',
    plate_number: '',
    capacity_kg: '',
    license_number: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { loginWithToken } = useAuth();

  useEffect(() => {
    api
      .get('/drivers/truck-types')
      .then((res) => {
        setTruckTypes(res.data);
        const first = Object.keys(res.data)[0];
        if (first) update('truck_type', first);
      })
      .catch(() => {});
  }, []);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit() {
    setError('');
    if (!form.truck_type || !form.plate_number || !form.name || !form.email || !form.password) {
      setError('Please fill in your name, email, password, truck type and plate number.');
      return;
    }
    setLoading(true);
    try {
      const payload = { ...form, capacity_kg: form.capacity_kg ? Number(form.capacity_kg) : undefined };
      const res = await api.post('/auth/register-driver', payload);
      await loginWithToken(res.data.token, res.data.user, res.data.driverProfile);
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
          <Text style={styles.title}>Register your truck</Text>
          <Text style={styles.sub}>
            Sign up yourself — no dispatcher needed. Your profile is reviewed and approved before you receive jobs.
          </Text>

          <TextField label="Full name" value={form.name} onChangeText={(v) => update('name', v)} />
          <TextField label="Email" value={form.email} onChangeText={(v) => update('email', v)} keyboardType="email-address" />
          <TextField label="Phone" value={form.phone} onChangeText={(v) => update('phone', v)} placeholder="+44 7700 900000" keyboardType="phone-pad" />
          <TextField label="Password" value={form.password} onChangeText={(v) => update('password', v)} secureTextEntry />

          <Text style={styles.sectionTitle}>Truck details</Text>

          <Text style={{ fontSize: 13, fontWeight: '600', color: colors.ink800, marginBottom: spacing(2) }}>
            Truck type
          </Text>
          <View style={styles.chipsWrap}>
            {Object.entries(truckTypes).map(([key, t]) => (
              <Pressable
                key={key}
                onPress={() => update('truck_type', key)}
                style={[styles.chip, form.truck_type === key && styles.chipActive]}
              >
                <Text style={[styles.chipLabel, form.truck_type === key && styles.chipLabelActive]}>{t.label}</Text>
              </Pressable>
            ))}
          </View>

          <TextField label="Truck make/model" value={form.truck_make} onChangeText={(v) => update('truck_make', v)} placeholder="Ford Transit" />
          <TextField label="Plate number" value={form.plate_number} onChangeText={(v) => update('plate_number', v)} autoCapitalize="characters" />
          <TextField label="Capacity (kg)" value={form.capacity_kg} onChangeText={(v) => update('capacity_kg', v)} keyboardType="number-pad" placeholder="1000" />
          <TextField label="License number" value={form.license_number} onChangeText={(v) => update('license_number', v)} />

          <ErrorText>{error}</ErrorText>
          <Button title="Register as a driver" variant="dark" onPress={handleSubmit} loading={loading} />

          <View style={styles.linksRow}>
            <Text style={styles.mutedText}>Already registered? </Text>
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
  sub: { color: colors.ink600, marginTop: spacing(1), marginBottom: spacing(5), lineHeight: 20 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.ink400,
    textTransform: 'uppercase',
    marginTop: spacing(2),
    marginBottom: spacing(4),
  },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2), marginBottom: spacing(4) },
  chip: {
    borderWidth: 1.5,
    borderColor: colors.ink200,
    borderRadius: radius.md,
    paddingVertical: spacing(2.5),
    paddingHorizontal: spacing(3.5),
  },
  chipActive: { borderColor: colors.brand, backgroundColor: colors.brandLight },
  chipLabel: { fontSize: 13, color: colors.ink800, fontWeight: '600' },
  chipLabelActive: { color: colors.brandDark },
  linksRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing(4) },
  mutedText: { color: colors.ink600 },
  link: { color: colors.brandDark, fontWeight: '700' },
});
