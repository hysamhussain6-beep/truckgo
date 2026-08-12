import { Text, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useServerConfig } from '../context/ServerConfigContext';
import { Button, Card } from '../components/UI';
import { colors, spacing } from '../theme';

export default function ProfileScreen({ navigation }) {
  const { user, driverProfile, logout } = useAuth();
  const { serverUrl } = useServerConfig();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }} edges={['top']}>
      <View style={{ padding: spacing(5) }}>
        <Text style={styles.title}>Profile</Text>

        <Card style={{ marginTop: spacing(4) }}>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.meta}>{user.email}</Text>
          {user.phone ? <Text style={styles.meta}>{user.phone}</Text> : null}
          <Text style={[styles.meta, { textTransform: 'capitalize', marginTop: spacing(1) }]}>Role: {user.role}</Text>
        </Card>

        {driverProfile && (
          <Card style={{ marginTop: spacing(3) }}>
            <Text style={styles.sectionLabel}>Truck</Text>
            <Text style={styles.meta}>
              {driverProfile.truck_type} · {driverProfile.truck_make || 'n/a'}
            </Text>
            <Text style={styles.meta}>Plate {driverProfile.plate_number}</Text>
            <Text style={[styles.meta, { textTransform: 'capitalize' }]}>Status: {driverProfile.status}</Text>
            {driverProfile.rating_count > 0 && (
              <Text style={styles.meta}>
                ⭐ {driverProfile.rating_avg} ({driverProfile.rating_count} ratings)
              </Text>
            )}
          </Card>
        )}

        <Card style={{ marginTop: spacing(3) }}>
          <Text style={styles.sectionLabel}>Connected server</Text>
          <Text style={styles.meta}>{serverUrl || 'Not set'}</Text>
        </Card>

        <View style={{ marginTop: spacing(6), gap: spacing(3) }}>
          <Button title="Server settings" variant="outline" onPress={() => navigation.navigate('ServerSettings')} />
          <Button title="Log out" variant="danger" onPress={logout} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '800', color: colors.ink900 },
  name: { fontSize: 17, fontWeight: '700', color: colors.ink900 },
  meta: { color: colors.ink600, fontSize: 13, marginTop: 2 },
  sectionLabel: { fontSize: 10, color: colors.ink400, textTransform: 'uppercase', fontWeight: '700', marginBottom: spacing(1) },
});
