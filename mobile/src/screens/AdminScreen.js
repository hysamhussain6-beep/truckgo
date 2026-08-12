import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import api from '../config/api';
import { Card, EmptyState, StatusBadge } from '../components/UI';
import { colors, radius, spacing } from '../theme';

export default function AdminScreen({ navigation }) {
  const [stats, setStats] = useState(null);
  const [drivers, setDrivers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [tab, setTab] = useState('pending');
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const loadAll = useCallback(async () => {
    const [s, d, b] = await Promise.all([api.get('/admin/stats'), api.get('/admin/drivers'), api.get('/admin/bookings')]);
    setStats(s.data);
    setDrivers(d.data);
    setBookings(b.data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [loadAll])
  );

  async function decide(userId, decision) {
    setBusyId(userId);
    try {
      await api.post(`/admin/drivers/${userId}/${decision}`);
      await loadAll();
    } finally {
      setBusyId(null);
    }
  }

  async function onRefresh() {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  }

  const pending = drivers.filter((d) => d.status === 'pending');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }} edges={['top']}>
      <View style={{ paddingHorizontal: spacing(5), paddingTop: spacing(3) }}>
        <Text style={styles.title}>Admin</Text>
        {stats && (
          <View style={styles.statsRow}>
            <Stat label="Pending" value={stats.pendingDrivers} />
            <Stat label="Users" value={stats.users.reduce((s, u) => s + u.c, 0)} />
            <Stat label="Bookings" value={bookings.length} />
          </View>
        )}
      </View>

      <View style={styles.tabs}>
        {[
          ['pending', `Pending (${pending.length})`],
          ['drivers', `Drivers (${drivers.length})`],
          ['bookings', `Bookings (${bookings.length})`],
        ].map(([key, label]) => (
          <Pressable key={key} onPress={() => setTab(key)} style={styles.tabBtn}>
            <Text style={[styles.tabLabel, tab === key && styles.tabLabelActive]}>{label}</Text>
            {tab === key && <View style={styles.tabUnderline} />}
          </Pressable>
        ))}
      </View>

      {tab === 'pending' && (
        <FlatList
          data={pending}
          keyExtractor={(d) => String(d.user_id)}
          contentContainerStyle={{ padding: spacing(5), gap: spacing(3) }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={<EmptyState text="No drivers awaiting approval." />}
          renderItem={({ item }) => (
            <Card>
              <Text style={styles.route}>
                {item.name} <Text style={{ color: colors.ink400 }}>({item.email})</Text>
              </Text>
              <Text style={styles.meta}>
                {item.truck_type} · {item.truck_make} · Plate {item.plate_number} · {item.capacity_kg || '?'}kg
              </Text>
              <View style={{ flexDirection: 'row', gap: spacing(2), marginTop: spacing(3) }}>
                <Pressable
                  onPress={() => decide(item.user_id, 'approve')}
                  disabled={busyId === item.user_id}
                  style={styles.approveBtn}
                >
                  <Text style={styles.approveBtnText}>Approve</Text>
                </Pressable>
                <Pressable
                  onPress={() => decide(item.user_id, 'reject')}
                  disabled={busyId === item.user_id}
                  style={styles.rejectBtn}
                >
                  <Text style={styles.rejectBtnText}>Reject</Text>
                </Pressable>
              </View>
            </Card>
          )}
        />
      )}

      {tab === 'drivers' && (
        <FlatList
          data={drivers}
          keyExtractor={(d) => String(d.user_id)}
          contentContainerStyle={{ padding: spacing(5), gap: spacing(3) }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }) => (
            <Card>
              <Text style={styles.route}>{item.name}</Text>
              <Text style={styles.meta}>
                {item.truck_type} · Plate {item.plate_number} · {item.status}
              </Text>
            </Card>
          )}
        />
      )}

      {tab === 'bookings' && (
        <FlatList
          data={bookings}
          keyExtractor={(b) => String(b.id)}
          contentContainerStyle={{ padding: spacing(5), gap: spacing(3) }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          renderItem={({ item }) => (
            <Card onPress={() => navigation.navigate('BookingDetail', { id: item.id })}>
              <Text style={styles.route} numberOfLines={2}>
                {item.pickup_address} → {item.dropoff_address}
              </Text>
              <Text style={styles.meta}>
                {item.customer_name} → {item.driver_name || 'unassigned'} · £{item.price.toFixed(2)}
              </Text>
              <StatusBadge status={item.status} style={{ marginTop: spacing(2) }} />
            </Card>
          )}
        />
      )}
    </SafeAreaView>
  );
}

function Stat({ label, value }) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '800', color: colors.ink900 },
  statsRow: { flexDirection: 'row', gap: spacing(3), marginTop: spacing(3) },
  statBox: { flex: 1, borderWidth: 1, borderColor: colors.ink100, borderRadius: radius.md, padding: spacing(3) },
  statValue: { fontSize: 20, fontWeight: '800', color: colors.ink900 },
  statLabel: { fontSize: 10, color: colors.ink400, textTransform: 'uppercase', marginTop: 2 },
  tabs: { flexDirection: 'row', paddingHorizontal: spacing(5), marginTop: spacing(4), borderBottomWidth: 1, borderBottomColor: colors.ink100 },
  tabBtn: { marginRight: spacing(5), paddingBottom: spacing(2.5) },
  tabLabel: { fontSize: 13, fontWeight: '600', color: colors.ink400 },
  tabLabelActive: { color: colors.brandDark },
  tabUnderline: { height: 2, backgroundColor: colors.brand, marginTop: spacing(2), borderRadius: 1 },
  route: { fontWeight: '700', color: colors.ink900, fontSize: 14 },
  meta: { color: colors.ink400, fontSize: 12, marginTop: spacing(1) },
  approveBtn: { backgroundColor: colors.brand, paddingHorizontal: spacing(4), paddingVertical: spacing(2), borderRadius: radius.full },
  approveBtnText: { color: colors.white, fontWeight: '700', fontSize: 12 },
  rejectBtn: { borderWidth: 1, borderColor: colors.dangerLight, backgroundColor: colors.dangerLight, paddingHorizontal: spacing(4), paddingVertical: spacing(2), borderRadius: radius.full },
  rejectBtnText: { color: colors.danger, fontWeight: '700', fontSize: 12 },
});
