import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radius, spacing } from '../theme';

export function Screen({ children, style }) {
  return <View style={[styles.screen, style]}>{children}</View>;
}

export function Button({ title, onPress, disabled, loading, variant = 'primary', style }) {
  const variantStyle = VARIANTS[variant] || VARIANTS.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        variantStyle.container,
        (disabled || loading) && styles.buttonDisabled,
        pressed && !disabled && !loading && styles.buttonPressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variantStyle.text.color} />
      ) : (
        <Text style={[styles.buttonText, variantStyle.text]}>{title}</Text>
      )}
    </Pressable>
  );
}

const VARIANTS = {
  primary: { container: { backgroundColor: colors.brand }, text: { color: colors.white } },
  dark: { container: { backgroundColor: colors.ink900 }, text: { color: colors.white } },
  outline: {
    container: { backgroundColor: 'transparent', borderWidth: 1.5, borderColor: colors.ink200 },
    text: { color: colors.ink800 },
  },
  danger: {
    container: { backgroundColor: colors.dangerLight },
    text: { color: colors.danger },
  },
};

export function TextField({ label, style, containerStyle, ...props }) {
  return (
    <View style={[{ marginBottom: spacing(4) }, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.ink400}
        style={[styles.input, style]}
        autoCapitalize="none"
        {...props}
      />
    </View>
  );
}

export function Card({ children, style, onPress }) {
  const Comp = onPress ? Pressable : View;
  return (
    <Comp onPress={onPress} style={({ pressed }) => [styles.card, onPress && pressed && { opacity: 0.7 }, style]}>
      {children}
    </Comp>
  );
}

const STATUS_STYLES = {
  requested: { bg: colors.amberLight, fg: colors.amber, label: 'Finding a driver' },
  accepted: { bg: colors.skyLight, fg: colors.sky, label: 'Driver assigned' },
  en_route_pickup: { bg: colors.skyLight, fg: colors.sky, label: 'Driver en route to pickup' },
  picked_up: { bg: colors.violetLight, fg: colors.violet, label: 'Items picked up' },
  en_route_dropoff: { bg: colors.violetLight, fg: colors.violet, label: 'En route to drop-off' },
  delivered: { bg: colors.brandLight, fg: colors.brandDark, label: 'Delivered' },
  cancelled: { bg: colors.dangerLight, fg: colors.danger, label: 'Cancelled' },
};

export function StatusBadge({ status, style }) {
  const s = STATUS_STYLES[status] || { bg: colors.ink100, fg: colors.ink600, label: status };
  return (
    <View style={[styles.badge, { backgroundColor: s.bg }, style]}>
      <Text style={[styles.badgeText, { color: s.fg }]}>{s.label}</Text>
    </View>
  );
}

export const STATUS_LABELS = Object.fromEntries(Object.entries(STATUS_STYLES).map(([k, v]) => [k, v.label]));

export function ErrorText({ children }) {
  if (!children) return null;
  return <Text style={styles.error}>{children}</Text>;
}

export function EmptyState({ text }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  button: {
    paddingVertical: spacing(3.5),
    paddingHorizontal: spacing(5),
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: { opacity: 0.5 },
  buttonPressed: { opacity: 0.85 },
  buttonText: { fontSize: 15, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '600', color: colors.ink800, marginBottom: spacing(1.5) },
  input: {
    borderWidth: 1,
    borderColor: colors.ink200,
    borderRadius: radius.md,
    paddingHorizontal: spacing(3.5),
    paddingVertical: spacing(3),
    fontSize: 15,
    color: colors.ink900,
    backgroundColor: colors.white,
  },
  card: {
    borderWidth: 1,
    borderColor: colors.ink100,
    borderRadius: radius.lg,
    padding: spacing(4),
    backgroundColor: colors.white,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing(3),
    paddingVertical: spacing(1.5),
    borderRadius: radius.full,
  },
  badgeText: { fontSize: 12, fontWeight: '700' },
  error: { color: colors.danger, fontSize: 13, marginBottom: spacing(2) },
  empty: { padding: spacing(8), alignItems: 'center' },
  emptyText: { color: colors.ink400, fontSize: 14, textAlign: 'center' },
});
