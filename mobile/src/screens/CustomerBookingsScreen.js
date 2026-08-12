import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, Text, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import api from '../config/api';
import { Button, Card, EmptyState, StatusBadge } from '../components/UI';
import { colors, spacing } from '../theme';

export default function CustomerBookingsScreen({ navigation }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/bookings/mine');
      setBookings(res.data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Your moves</Text>
        <Button title="+ Book a move" onPress={() => navigation.navigate('NewBooking')} style={{ paddingVertical: spacing(2.5), paddingHorizontal: spacing(4) }} />
      </View>

      <FlatList
        data={bookings}
        keyExtractor={(b) => String(b.id)}
        contentContainerStyle={{ padding: spacing(5), paddingTop: spacing(2), gap: spacing(3) }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        ListEmptyComponent={
          !loading && (
            <EmptyState text="You haven't booked a move yet. Tap “Book a move” to get started." />
          )
        }
        renderItem={({ item }) => (
          <Card onPress={() => navigation.navigate('BookingDetail', { id: item.id })}>
            <Text style={styles.route} numberOfLines={2}>
              {item.pickup_address} → {item.dropoff_address}
            </Text>
            <Text style={styles.meta}>
              {item.distance_km} km · £{item.price.toFixed(2)} ·{' '}
              {item.driver_name ? `Driver: ${item.driver_name}` : 'No driver yet'}
            </Text>
            <StatusBadge status={item.status} style={{ marginTop: spacing(2) }} />
          </Card>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing(5),
    paddingTop: spacing(3),
    paddingBottom: spacing(2),
  },
  title: { fontSize: 22, fontWeight: '800', color: colors.ink900 },
  route: { fontWeight: '700', color: colors.ink900, fontSize: 15 },
  meta: { color: colors.ink400, fontSize: 12, marginTop: spacing(1) },
});
