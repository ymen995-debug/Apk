import { Pressable, StyleSheet, Text } from 'react-native';
import { colors } from '../theme';

export function Button({ label, onPress, active, disabled }: { label: string; onPress: () => void; active?: boolean; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label}
      accessibilityState={{ selected: !!active, disabled: !!disabled }}
      style={[styles.button, active && styles.active, disabled && styles.off]}>
      <Text style={[styles.text, active && styles.activeText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 48, paddingHorizontal: 16, borderRadius: 24, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel, alignItems: 'center', justifyContent: 'center' },
  active: { backgroundColor: colors.accent, borderColor: colors.accent },
  off: { opacity: 0.4 },
  text: { color: colors.text, fontSize: 15, fontWeight: '600' },
  activeText: { color: colors.bg }
});
