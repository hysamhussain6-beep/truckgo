import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, Text, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import api from '../config/api';
import { getSocket } from '../config/socket';
import { useAuth } from '../context/AuthContext';
import { Card, EmptyState, StatusBadge } from '../components/UI';
import { colors, radius, spacing } from '../theme';

const TABS = [
  ['available', 'Available'],
  ['mine', 'My jobs'],
  ['history', 'History'],
];

export default function DriverJobsScreen({ navigation }) {
  const { driverProfile, setDriverProfile, refreshMe } = useAuth();
  const [tab, setTab] = useState('available');
  const [available, setAvailable] = useState([]);
  const [mine, setMine] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const loadAvailable = useCallback(async () => {
    try {
      const res = await api.get('/drivers/jobs/available');
      setAvailable(res.data);
    } catch {
      setAvailable([]);
    }
  }, []);

  const loadMine = useCallback(async () => {
    const res = await api.get('/drivers/jobs/mine');
    setMine(res.data);
  }, []);

  useEffect(() => {
    refreshMe();
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (driverProfile?.status === 'approved') {
        Promise.all([loadAvailable(), loadMine()]).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    }, [driverProfile?.status, loadAvailable, loadMine])
  );

  useEffect(() => {
    if (driverProfile?.status !== 'approved') return;
    const socket = getSocket();
    function onNewJob(job) {
      setAvailable((prev) => [job, ...prev]);
    }
    function onJobTaken({ id }) {
      setAvailable((prev) => prev.filter((j) => j.id !== id));
    }
    socket?.on('new_job', onNewJob);
    socket?.on('job_taken', onJobTaken);
    return () => {
      socket?.off('new_job', onNewJob);
      socket?.off('job_taken', onJobTaken);
    };
  }, [driverProfile?.status]);

  async function toggleAvailable() {
    const res = await api.patch('/drivers/me', { available: !driverProfile.available });
    setDriverProfile(res.data.driverProfile);
  }

  async function accept(jobId) {
    setBusyId(jobId);
    try {
      await api.post(`/bookings/${jobId}/accept`);
      navigation.navigate('BookingDetail', { id: jobId });
      loadAvailable();
      loadMine();
    } catch (err) {
      Alert.alert('Could not accept job', err.response?.data?.error || 'It may have just been taken.');
      loadAvailable();
    } finally {
      setBusyId(null);
    }
  }

  async function onRefresh() {
    setRefreshing(true);
    await Promise.all([loadAvailable(), loadMine()]);
    setRefreshing(false);
  }

  if (!driverProfile) {
    return (
      <SafeAreaView style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.ink400 }}>Loading…</Text>
      </SafeAreaView>
    );
  }

  if (driverProfile.status === 'pending') {
    return (
      <SafeAreaView style={styles.centerScreen} edges={['top']}>
        <Text style={{ fontSize: 40 }}>⏳</Text>
        <Text style={styles.centerTitle}>Your profile is under review</Text>
        <Text style={styles.centerText}>
          Thanks for registering. Our team is verifying your truck details. You'll be able to accept jobs as soon as
          you're approved.
        </Text>
        <Text style={styles.centerMeta}>
          Truck: {driverProfile.truck_type} · Plate: {driverProfile.plate_number}
        </Text>
      </SafeAreaView>
    );
  }

  if (driverProfile.status === 'rejected') {
    return (
      <SafeAreaView style={styles.centerScreen} edges={['top']}>
        <Text style={{ fontSize: 40 }}>🚫</Text>
        <Text style={styles.centerTitle}>Registration not approved</Text>
        <Text style={styles.centerText}>Your truck registration wasn't approved. Contact support for details.</Text>
      </SafeAreaView>
    );
  }

  const active = mine.filter((j) => !['delivered', 'cancelled'].includes(j.status));
  const past = mine.filter((j) => ['delivered', 'cancelled'].includes(j.status));
  const list = tab === 'available' ? available : tab === 'mine' ? active : past;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Driver jobs</Text>
        <Pressable
          onPress={toggleAvailable}
          style={[styles.availPill, { backgroundColor: driverProfile.available ? colors.brandLight : colors.ink100 }]}
        >
          <Text style={{ fontWeight: '700', fontSize: 12, color: driverProfile.available ? colors.brandDark : colors.ink600 }}>
            {driverProfile.available ? '🟢 Available' : '⚪ Offline'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.tabs}>
        {TABS.map(([key, label]) => (
          <Pressable key={key} onPress={() => setTab(key)} style={styles.tabBtn}>
            <Text style={[styles.tabLabel, tab === key && styles.tabLabelActive]}>
              {label} ({key === 'available' ? available.length : key === 'mine' ? active.length : past.length})
            </Text>
            {tab === key && <View style={styles.tabUnderline} />}
          </Pressable>
        ))}
      </View>

      <FlatList
        data={list}
        keyExtractor={(j) => String(j.id)}
        contentContainerStyle={{ padding: spacing(5), gap: spacing(3) }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          !loading && (
            <EmptyState
              text={
                tab === 'available'
                  ? 'No open job requests right now. Check back soon.'
                  : tab === 'mine'
                  ? 'No active jobs. Accept one from the Available tab.'
                  : 'No completed jobs yet.'
              }
            />
          )
        }
        renderItem={({ item }) =>
          tab === 'available' ? (
            <Card>
              <Text style={styles.route} numberOfLines={2}>
                {item.pickup_address} → {item.dropoff_address}
              </Text>
              <Text style={styles.meta}>
                {item.distance_km} km · {item.truck_type} · Customer: {item.customer_name}
              </Text>
              {item.notes ? <Text style={styles.notes}>"{item.notes}"</Text> : null}
              <View style={styles.acceptRow}>
                <Text style={styles.price}>£{item.price.toFixed(2)}</Text>
                <Pressable
                  onPress={() => accept(item.id)}
                  disabled={busyId === item.id}
                  style={[styles.acceptBtn, busyId === item.id && { opacity: 0.6 }]}
                >
                  <Text style={styles.acceptBtnText}>{busyId === item.id ? 'Accepting…' : 'Accept'}</Text>
                </Pressable>
              </View>
            </Card>
          ) : (
            <Card onPress={() => navigation.navigate('BookingDetail', { id: item.id })}>
              <Text style={styles.route} numberOfLines={2}>
                {item.pickup_address} → {item.dropoff_address}
              </Text>
              <Text style={styles.meta}>
                {item.distance_km} km · £{item.price.toFixed(2)} · Customer: {item.customer_name}
              </Text>
              <StatusBadge status={item.status} style={{ marginTop: spacing(2) }} />
            </Card>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  centerScreen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing(8) },
  centerTitle: { fontSize: 18, fontWeight: '800', color: colors.ink900, marginTop: spacing(3), textAlign: 'center' },
  centerText: { color: colors.ink600, marginTop: spacing(2), textAlign: 'center', lineHeight: 20 },
  centerMeta: { color: colors.ink400, fontSize: 12, marginTop: spacing(4) },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing(5),
    paddingTop: spacing(3),
  },
  title: { fontSize: 22, fontWeight: '800', color: colors.ink900 },
  availPill: { paddingHorizontal: spacing(3), paddingVertical: spacing(2), borderRadius: radius.full },
  tabs: { flexDirection: 'row', paddingHorizontal: spacing(5), marginTop: spacing(4), borderBottomWidth: 1, borderBottomColor: colors.ink100 },
  tabBtn: { marginRight: spacing(5), paddingBottom: spacing(2.5) },
  tabLabel: { fontSize: 13, fontWeight: '600', color: colors.ink400 },
  tabLabelActive: { color: colors.brandDark },
  tabUnderline: { height: 2, backgroundColor: colors.brand, marginTop: spacing(2), borderRadius: 1 },
  route: { fontWeight: '700', color: colors.ink900, fontSize: 14 },
  meta: { color: colors.ink400, fontSize: 12, marginTop: spacing(1) },
  notes: { color: colors.ink600, fontSize: 12, marginTop: spacing(1), fontStyle: 'italic' },
  acceptRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing(3) },
  price: { fontWeight: '800', color: colors.brandDark, fontSize: 16 },
  acceptBtn: { backgroundColor: colors.brand, paddingHorizontal: spacing(4), paddingVertical: spacing(2.5), borderRadius: radius.full },
  acceptBtnText: { color: colors.white, fontWeight: '700', fontSize: 13 },
});
