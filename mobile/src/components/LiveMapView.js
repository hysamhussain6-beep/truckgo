import { useEffect, useMemo, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import { liveMapHtml } from './mapHtml';
import { colors, radius } from '../theme';

export default function LiveMapView({ pickup, dropoff, driverPos, height = 220 }) {
  const webRef = useRef(null);

  const html = useMemo(
    () => liveMapHtml({ pickup, dropoff, driverPos }),
    // Built once with whatever driver position we had at mount; live updates go through injectJavaScript.
    [pickup?.lat, pickup?.lng, dropoff?.lat, dropoff?.lng]
  );

  useEffect(() => {
    if (driverPos) {
      webRef.current?.injectJavaScript(`updateDriver(${driverPos.lat}, ${driverPos.lng}); true;`);
    }
  }, [driverPos?.lat, driverPos?.lng]);

  return (
    <View style={[styles.box, { height }]}>
      <WebView ref={webRef} originWhitelist={['*']} source={{ html }} style={{ flex: 1 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.ink100, backgroundColor: colors.ink50 },
});
