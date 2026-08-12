import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../config/api';
import { getSocket } from '../config/socket';
import { useAuth } from '../context/AuthContext';
import { Button, Card, ErrorText, StatusBadge, STATUS_LABELS } from '../components/UI';
import LiveMapView from '../components/LiveMapView';
import ChatPanel from '../components/ChatPanel';
import { colors, radius, spacing } from '../theme';

const TIMELINE = ['requested', 'accepted', 'en_route_pickup', 'picked_up', 'en_route_dropoff', 'delivered'];

const NEXT_ACTION_LABEL = {
  accepted: 'Start driving to pickup',
  en_route_pickup: 'Mark items picked up',
  picked_up: 'Start driving to drop-off',
  en_route_dropoff: 'Mark delivered',
};

export default function BookingDetailScreen({ route }) {
  const { id } = route.params;
  const { user } = useAuth();
  const [booking, setBooking] = useState(null);
  const [driverPos, setDriverPos] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [rating, setRating] = useState(5);
  const [ratingSent, setRatingSent] = useState(false);

  const load = useCallback(async () => {
    const res = await api.get(`/bookings/${id}`);
    setBooking(res.data);
    if (res.data.driver_lat && res.data.driver_lng) {
      setDriverPos({ lat: res.data.driver_lat, lng: res.data.driver_lng });
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const socket = getSocket();
    socket?.emit('join_booking', id);

    function onUpdate(b) {
      if (String(b.id) === String(id)) setBooking(b);
    }
    function onLocation(loc) {
      if (String(loc.bookingId) === String(id)) setDriverPos({ lat: loc.lat, lng: loc.lng });
    }
    socket?.on('booking_update', onUpdate);
    socket?.on('driver_location', onLocation);
    return () => {
      socket?.off('booking_update', onUpdate);
      socket?.off('driver_location', onLocation);
    };
  }, [id]);

  async function advance() {
    setBusy(true);
    setError('');
    try {
      const res = await api.post(`/bookings/${id}/advance`);
      setBooking(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update status');
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    setBusy(true);
    setError('');
    try {
      const res = await api.post(`/bookings/${id}/cancel`);
      setBooking(res.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not cancel');
    } finally {
      setBusy(false);
    }
  }

  async function submitRating() {
    setBusy(true);
    try {
      await api.post(`/bookings/${id}/rate`, { rating });
      setRatingSent(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not submit rating');
    } finally {
      setBusy(false);
    }
  }

  if (!booking) {
    return (
      <SafeAreaView style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: colors.ink400 }}>Loading…</Text>
      </SafeAreaView>
    );
  }

  const isCustomer = user.role === 'customer' && booking.customer_id === user.id;
  const isDriver = user.role === 'driver' && booking.driver_id === user.id;
  const canCancel = isCustomer || isDriver;
  const finished = ['delivered', 'cancelled'].includes(booking.status);
  const currentStep = TIMELINE.indexOf(booking.status);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ padding: spacing(5) }}>
        <View style={styles.headerRow}>
          <Text style={styles.route}>
            {booking.pickup_address} → {booking.dropoff_address}
          </Text>
        </View>
        <StatusBadge status={booking.status} style={{ marginBottom: spacing(3) }} />

        {booking.status !== 'cancelled' && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing(4) }}>
            <View style={{ flexDirection: 'row', gap: spacing(1.5) }}>
              {TIMELINE.map((s, i) => (
                <View key={s} style={[styles.stepChip, i <= currentStep ? styles.stepChipDone : styles.stepChipTodo]}>
                  <Text style={[styles.stepChipText, i <= currentStep && { color: colors.white }]}>
                    {STATUS_LABELS[s]}
                  </Text>
                </View>
              ))}
            </View>
          </ScrollView>
        )}

        <LiveMapView
          pickup={{ lat: booking.pickup_lat, lng: booking.pickup_lng }}
          dropoff={{ lat: booking.dropoff_lat, lng: booking.dropoff_lng }}
          driverPos={driverPos}
        />

        <View style={styles.statsGrid}>
          <Stat label="Distance" value={`${booking.distance_km} km`} />
          <Stat label="Price" value={`£${booking.price.toFixed(2)}`} />
          <Stat label="Truck" value={booking.truck_type} />
          <Stat label="Requested" value={new Date(booking.created_at).toLocaleDateString()} />
        </View>

        {booking.notes ? (
          <Card style={{ marginTop: spacing(4) }}>
            <Text style={styles.notesLabel}>Notes</Text>
            <Text style={styles.notesText}>{booking.notes}</Text>
          </Card>
        ) : null}

        <View style={{ marginTop: spacing(4), gap: spacing(3) }}>
          <ContactCard title="Customer" name={booking.customer_name} phone={booking.customer_phone} />
          {booking.driver_name && (
            <ContactCard
              title="Driver"
              name={booking.driver_name}
              phone={booking.driver_phone}
              extra={`${booking.driver_plate || ''} ${booking.driver_rating ? `· ⭐ ${booking.driver_rating}` : ''}`}
            />
          )}
        </View>

        <ErrorText>{error}</ErrorText>

        <View style={{ marginTop: spacing(4), gap: spacing(3) }}>
          {isDriver && NEXT_ACTION_LABEL[booking.status] && (
            <Button title={NEXT_ACTION_LABEL[booking.status]} onPress={advance} loading={busy} />
          )}
          {canCancel && !finished && (
            <Button title="Cancel booking" variant="danger" onPress={cancel} loading={busy} />
          )}
        </View>

        {isCustomer && booking.status === 'delivered' && !ratingSent && (
          <Card style={{ marginTop: spacing(4) }}>
            <Text style={styles.notesLabel}>Rate your driver</Text>
            <View style={{ flexDirection: 'row', gap: spacing(1.5), marginVertical: spacing(3) }}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Pressable key={n} onPress={() => setRating(n)}>
                  <Text style={{ fontSize: 26 }}>{n <= rating ? '⭐' : '☆'}</Text>
                </Pressable>
              ))}
            </View>
            <Button title="Submit rating" variant="dark" onPress={submitRating} loading={busy} />
          </Card>
        )}
        {ratingSent && <Text style={styles.thanks}>Thanks for rating your driver! ⭐</Text>}

        <View style={{ marginTop: spacing(5) }}>
          <ChatPanel bookingId={Number(id)} disabled={!booking.driver_id || finished} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

function ContactCard({ title, name, phone, extra }) {
  return (
    <Card>
      <Text style={styles.notesLabel}>{title}</Text>
      <Text style={{ fontWeight: '700', color: colors.ink900, marginTop: 2 }}>{name}</Text>
      <Text style={{ color: colors.ink600, fontSize: 13 }}>{phone}</Text>
      {extra ? <Text style={{ color: colors.ink400, fontSize: 11 }}>{extra}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  headerRow: { marginBottom: spacing(2) },
  route: { fontSize: 17, fontWeight: '800', color: colors.ink900, lineHeight: 23 },
  stepChip: { paddingHorizontal: spacing(3), paddingVertical: spacing(1.5), borderRadius: radius.full },
  stepChipDone: { backgroundColor: colors.brand },
  stepChipTodo: { backgroundColor: colors.ink100 },
  stepChipText: { fontSize: 11, fontWeight: '700', color: colors.ink400 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2.5), marginTop: spacing(4) },
  stat: { width: '47.5%', borderWidth: 1, borderColor: colors.ink100, borderRadius: radius.md, padding: spacing(3) },
  statLabel: { fontSize: 10, color: colors.ink400, textTransform: 'uppercase' },
  statValue: { fontSize: 14, fontWeight: '700', color: colors.ink900, marginTop: 2, textTransform: 'capitalize' },
  notesLabel: { fontSize: 10, color: colors.ink400, textTransform: 'uppercase', fontWeight: '700' },
  notesText: { color: colors.ink600, fontSize: 13, marginTop: spacing(1) },
  thanks: { color: colors.brandDark, marginTop: spacing(3), fontWeight: '600' },
});
