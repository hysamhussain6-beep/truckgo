import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Screen, TextField, Button, ErrorText } from '../components/UI';
import { useServerConfig } from '../context/ServerConfigContext';
import { useAuth } from '../context/AuthContext';
import { colors, spacing } from '../theme';

export default function ServerSettingsScreen({ navigation }) {
  const { serverUrl, updateServerUrl, testConnection } = useServerConfig();
  const { refreshMe } = useAuth();
  const [url, setUrl] = useState(serverUrl || '');
  const [status, setStatus] = useState(null); // {ok, error}
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleTest() {
    setTesting(true);
    setStatus(null);
    const result = await testConnection(url);
    setStatus(result);
    setTesting(false);
    return result.ok;
  }

  async function handleSave() {
    setSaving(true);
    const result = await handleTest();
    if (result) {
      await updateServerUrl(url);
      await refreshMe();
      if (navigation?.canGoBack()) navigation.goBack();
      else navigation?.replace?.('Welcome');
    }
    setSaving(false);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing(6) }}>
          <Screen style={{ backgroundColor: 'transparent' }}>
            <Text style={{ fontSize: 22, fontWeight: '800', color: colors.ink900, marginBottom: spacing(2) }}>
              Connect to your TruckGo server
            </Text>
            <Text style={{ color: colors.ink600, marginBottom: spacing(6), lineHeight: 20 }}>
              This app talks to the TruckGo backend over your network. Run the server (see the project README),
              then enter its address below — usually your computer's local IP address and port, e.g.{' '}
              <Text style={{ fontWeight: '700' }}>http://192.168.1.23:4000</Text>. Don't use "localhost" — on a
              phone that means the phone itself, not your computer.
            </Text>

            <TextField
              label="Server address"
              placeholder="http://192.168.1.23:4000"
              value={url}
              onChangeText={(t) => {
                setUrl(t);
                setStatus(null);
              }}
              keyboardType="url"
              autoCorrect={false}
            />

            {status && !status.ok && <ErrorText>{status.error}</ErrorText>}
            {status && status.ok && (
              <Text style={{ color: colors.brandDark, fontWeight: '600', marginBottom: spacing(3) }}>
                Connected successfully ✓
              </Text>
            )}

            <View style={{ flexDirection: 'row', gap: spacing(3), marginTop: spacing(2) }}>
              <Button title="Test connection" variant="outline" onPress={handleTest} loading={testing} style={{ flex: 1 }} />
              <Button title="Save & continue" onPress={handleSave} loading={saving} style={{ flex: 1 }} />
            </View>

            <View style={{ marginTop: spacing(8), padding: spacing(4), backgroundColor: colors.ink50, borderRadius: 16 }}>
              <Text style={{ fontWeight: '700', color: colors.ink800, marginBottom: spacing(1) }}>
                Finding your computer's IP address
              </Text>
              <Text style={{ color: colors.ink600, fontSize: 13, lineHeight: 19 }}>
                Mac: System Settings → Wi-Fi → Details{'\n'}
                Windows: Command Prompt → ipconfig → "IPv4 Address"{'\n'}
                Linux: Terminal → hostname -I{'\n\n'}
                Your phone and computer need to be on the same Wi‑Fi network. If that's not possible, deploy the
                backend somewhere public and use that URL instead.
              </Text>
            </View>
          </Screen>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
