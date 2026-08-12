import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../config/api';
import { Button, ErrorText, TextField } from '../components/UI';
import LocationPickerField from '../components/LocationPickerField';
import { colors, radius, spacing } from '../theme';

const LONDON = { lat: 51.5074, lng: -0.1278 };

export default function NewBookingScreen({ navigation }) {
  const [truckTypes, setTruckTypes] = useState({});
  const [truckType, setTruckType] = useState('');
  const [pickup, setPickup] = useState(null);
  const [dropoff, setDropoff] = useState(null);
  const [notes, setNotes] = useState('');
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get('/drivers/truck-types').then((res) => {
      setTruckTypes(res.data);
      const first = Object.keys(res.data)[0];
      if (first) setTruckType(first);
    });
  }, []);

  useEffect(() => {
    if (pickup && dropoff && truckType) {
      api
        .get('/bookings/quote', {
          params: {
            truck_type: truckType,
            pickup_lat: pickup.lat,
            pickup_lng: pickup.lng,
            dropoff_lat: dropoff.lat,
            dropoff_lng: dropoff.lng,
          },
        })
        .then((res) => setQuote(res.data))
        .catch(() => setQuote(null));
    } else {
      setQuote(null);
    }
  }, [pickup, dropoff, truckType]);

  async function handleSubmit() {
    setError('');
    if (!pickup || !dropoff) {
      setError('Please set both a pickup and a drop-off location.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post('/bookings', {
        truck_type: truckType,
        pickup_address: pickup.address,
        pickup_lat: pickup.lat,
        pickup_lng: pickup.lng,
        dropoff_address: dropoff.address,
        dropoff_lat: dropoff.lat,
        dropoff_lng: dropoff.lng,
        notes,
      });
      navigation.replace('BookingDetail', { id: res.data.id });
    } catch (err) {
      setError(err.response?.data?.error || 'Could not create booking');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }} edges={['bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing(5) }} keyboardShouldPersistTaps="handled">
          <LocationPickerField label="Pickup location" color="#1fae57" value={pickup} onChange={setPickup} center={LONDON} />
          <LocationPickerField label="Drop-off location" color="#26282a" value={dropoff} onChange={setDropoff} center={LONDON} />

          <Text style={styles.label}>Truck size</Text>
          <View style={styles.truckGrid}>
            {Object.entries(truckTypes).map(([key, t]) => (
              <Pressable
                key={key}
                onPress={() => setTruckType(key)}
                style={[styles.truckCard, truckType === key && styles.truckCardActive]}
              >
                <Text style={styles.truckCardLabel}>{t.label}</Text>
                <Text style={styles.truckCardSub}>
                  Base £{t.base} + £{t.perKm}/km
                </Text>
              </Pressable>
            ))}
          </View>

          <TextField
            label="Notes for the driver (optional)"
            value={notes}
            onChangeText={setNotes}
            placeholder="e.g. 2 sofas, a fridge, and 10 boxes. Second floor, no lift."
            multiline
            numberOfLines={3}
            style={{ height: 80, textAlignVertical: 'top' }}
          />

          {quote && (
            <View style={styles.quoteBox}>
              <Text style={styles.quoteLabel}>Estimated price</Text>
              <Text style={styles.quotePrice}>£{quote.price.toFixed(2)}</Text>
              <Text style={styles.quoteDistance}>{quote.distance_km} km</Text>
            </View>
          )}

          <ErrorText>{error}</ErrorText>
          <Button
            title={submitting ? 'Requesting…' : 'Request this move'}
            onPress={handleSubmit}
            loading={submitting}
            disabled={!pickup || !dropoff}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', color: colors.ink800, marginBottom: spacing(2) },
  truckGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing(2.5), marginBottom: spacing(4) },
  truckCard: {
    width: '47.5%',
    borderWidth: 1.5,
    borderColor: colors.ink200,
    borderRadius: radius.md,
    padding: spacing(3),
  },
  truckCardActive: { borderColor: colors.brand, backgroundColor: colors.brandLight },
  truckCardLabel: { fontWeight: '700', fontSize: 13, color: colors.ink900 },
  truckCardSub: { fontSize: 11, color: colors.ink400, marginTop: 2 },
  quoteBox: { backgroundColor: colors.ink900, borderRadius: radius.lg, padding: spacing(4), marginBottom: spacing(4) },
  quoteLabel: { color: colors.ink200, fontSize: 11, textTransform: 'uppercase' },
  quotePrice: { color: colors.brand, fontSize: 28, fontWeight: '800', marginTop: 2 },
  quoteDistance: { color: colors.ink200, fontSize: 12 },
});
