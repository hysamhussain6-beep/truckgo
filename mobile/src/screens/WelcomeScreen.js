import { Image, ScrollView, Text, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/UI';
import { colors, spacing } from '../theme';

const TRUCKS = [
  { emoji: '🚐', name: 'Mini Truck', desc: 'Up to 500kg' },
  { emoji: '🛻', name: 'Pickup', desc: 'Up to 1,000kg' },
  { emoji: '🚚', name: 'Box Truck', desc: 'Up to 3,000kg' },
  { emoji: '🚛', name: 'Large Truck', desc: 'Up to 10,000kg' },
];

export default function WelcomeScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <View style={styles.top}>
          <View style={styles.brandRow}>
            <View style={styles.logo}>
              <Text style={{ fontSize: 20 }}>🚚</Text>
            </View>
            <Text style={styles.brandName}>TruckGo</Text>
          </View>

          <Text style={styles.h1}>Move anything.{'\n'}
            <Text style={{ color: colors.brand }}>Any truck, on demand.</Text>
          </Text>
          <Text style={styles.sub}>
            Book a verified truck driver in minutes, track your move live, and chat the whole way.
          </Text>

          <View style={styles.grid}>
            {TRUCKS.map((t) => (
              <View key={t.name} style={styles.truckCard}>
                <Text style={{ fontSize: 26 }}>{t.emoji}</Text>
                <Text style={styles.truckName}>{t.name}</Text>
                <Text style={styles.truckDesc}>{t.desc}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.actions}>
          <Button title="Book a move" onPress={() => navigation.navigate('SignupCustomer')} />
          <Button
            title="Drive & earn with your truck"
            variant="dark"
            onPress={() => navigation.navigate('SignupDriver')}
            style={{ marginTop: spacing(3) }}
          />
          <Button
            title="I already have an account"
            variant="outline"
            onPress={() => navigation.navigate('Login')}
            style={{ marginTop: spacing(3) }}
          />
          <Text onPress={() => navigation.navigate('ServerSettings')} style={styles.serverLink}>
            Server settings
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.ink900 },
  top: { padding: spacing(6), paddingTop: spacing(4) },
  brandRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing(8) },
  logo: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing(2),
  },
  brandName: { color: colors.white, fontSize: 20, fontWeight: '800' },
  h1: { color: colors.white, fontSize: 34, fontWeight: '800', lineHeight: 40 },
  sub: { color: colors.ink200, fontSize: 15, marginTop: spacing(4), lineHeight: 22 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(3), marginTop: spacing(8) },
  truckCard: {
    width: '47%',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 16,
    padding: spacing(4),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  truckName: { color: colors.white, fontWeight: '700', marginTop: spacing(2) },
  truckDesc: { color: colors.ink200, fontSize: 12, marginTop: spacing(0.5) },
  actions: { padding: spacing(6), paddingTop: 0 },
  serverLink: { color: colors.ink200, textAlign: 'center', marginTop: spacing(5), fontSize: 13, textDecorationLine: 'underline' },
});
