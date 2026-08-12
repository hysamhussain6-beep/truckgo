import { useMemo, useRef, useState, useEffect } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';
import api from '../config/api';
import { TextField } from './UI';
import { pickerHtml } from './mapHtml';
import { colors, radius, spacing } from '../theme';

export default function LocationPickerField({ label, color = '#1fae57', value, onChange, center }) {
  const webRef = useRef(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const debounceRef = useRef(null);

  const html = useMemo(
    () =>
      pickerHtml({
        centerLat: center.lat,
        centerLng: center.lng,
        initialLat: value?.lat,
        initialLng: value?.lng,
        color,
      }),
    // Intentionally built once — later marker moves happen via injectJavaScript, not re-render.
    []
  );

  useEffect(() => {
    if (query.trim().length < 3) {
      setResults([]);
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await api.get('/geocode/search', { params: { q: query } });
        setResults(res.data);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 450);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  function pick(lat, lng, address) {
    const rounded = { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 };
    onChange({ ...rounded, address: address || `Pinned location (${lat.toFixed(4)}, ${lng.toFixed(4)})` });
    webRef.current?.injectJavaScript(`setMarker(${rounded.lat}, ${rounded.lng}, true); true;`);
    setResults([]);
    setQuery('');
  }

  function onWebMessage(event) {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'pick') {
        onChange({
          lat: Math.round(data.lat * 1e6) / 1e6,
          lng: Math.round(data.lng * 1e6) / 1e6,
          address: `Pinned location (${data.lat.toFixed(4)}, ${data.lng.toFixed(4)})`,
        });
      }
    } catch {}
  }

  async function useMyLocation() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return;
    const pos = await Location.getCurrentPositionAsync({});
    pick(pos.coords.latitude, pos.coords.longitude, 'My current location');
  }

  return (
    <View style={{ marginBottom: spacing(4) }}>
      <Text style={styles.label}>{label}</Text>
      <View style={{ zIndex: 20 }}>
        <TextField
          placeholder="Search an address, or drop a pin on the map below"
          value={query || value?.address || ''}
          onChangeText={setQuery}
          containerStyle={{ marginBottom: 0 }}
        />
        {searching && <ActivityIndicator style={styles.searchSpinner} size="small" />}
        {results.length > 0 && (
          <View style={styles.resultsBox}>
            <FlatList
              data={results}
              keyExtractor={(_, i) => String(i)}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <Pressable style={styles.resultRow} onPress={() => pick(item.lat, item.lng, item.display_name)}>
                  <Text numberOfLines={2} style={styles.resultText}>
                    {item.display_name}
                  </Text>
                </Pressable>
              )}
            />
          </View>
        )}
      </View>

      <View style={styles.mapBox}>
        <WebView
          ref={webRef}
          originWhitelist={['*']}
          source={{ html }}
          onMessage={onWebMessage}
          style={{ flex: 1 }}
        />
      </View>
      <View style={styles.mapFooter}>
        <Text style={styles.hint}>Tap the map to drop a pin.</Text>
        <Pressable onPress={useMyLocation}>
          <Text style={styles.useLocation}>Use my current location</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '600', color: colors.ink800, marginBottom: spacing(1.5) },
  searchSpinner: { position: 'absolute', right: spacing(3), top: spacing(3) },
  resultsBox: {
    position: 'absolute',
    top: 46,
    left: 0,
    right: 0,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.ink100,
    maxHeight: 180,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  resultRow: { paddingHorizontal: spacing(3), paddingVertical: spacing(2.5), borderBottomWidth: 1, borderBottomColor: colors.ink50 },
  resultText: { fontSize: 13, color: colors.ink800 },
  mapBox: { height: 200, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.ink100, marginTop: spacing(2) },
  mapFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing(1.5) },
  hint: { fontSize: 11, color: colors.ink400 },
  useLocation: { fontSize: 11, color: colors.brandDark, fontWeight: '700' },
});
