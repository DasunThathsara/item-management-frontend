import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
export const colors = { bg: '#f5f7fc', ink: '#1b2c46', muted: '#7a879d', blue: '#326be8', line: '#e2e8f1', white: '#ffffff' };
export function Button({ label, onPress, busy = false, secondary = false, danger = false, disabled = false }: { label: string; onPress: () => void; busy?: boolean; secondary?: boolean; danger?: boolean; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={busy || disabled} onPress={onPress} style={({ pressed }) => [ui.button, secondary && ui.secondary, danger && { backgroundColor: '#c94343' }, (pressed || busy || disabled) && { opacity: .5 }]}>{busy ? <ActivityIndicator color={secondary ? colors.blue : 'white'} /> : <Text style={[ui.buttonText, secondary && { color: colors.blue }]}>{label}</Text>}</Pressable>;
}
export function Field({ label, ...props }: TextInputProps & { label: string }) { return <View style={ui.field}><Text style={ui.label}>{label}</Text><TextInput accessibilityLabel={label} placeholderTextColor="#9aa7ba" style={ui.input} {...props} /></View>; }
export function ErrorNote({ message }: { message: string }) { return message ? <Text accessibilityRole="alert" style={ui.error}>{message}</Text> : null; }
export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg }, content: { padding: 22, paddingBottom: 35, gap: 18 },
  title: { fontSize: 28, fontWeight: '800', letterSpacing: -.7, color: colors.ink }, subtitle: { color: colors.muted, fontSize: 14, lineHeight: 22 },
  eyebrow: { fontSize: 10, letterSpacing: 2, fontWeight: '700', color: colors.blue, marginBottom: 10 },
  card: { backgroundColor: 'white', borderWidth: 1, borderColor: colors.line, padding: 20, borderRadius: 16, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 }, spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  label: { color: colors.ink, fontSize: 13, fontWeight: '600' }, field: { gap: 9 },
  input: { backgroundColor: 'white', borderWidth: 1, borderColor: colors.line, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 13, fontSize: 15, color: colors.ink },
  button: { backgroundColor: colors.blue, padding: 14, borderRadius: 10, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  secondary: { backgroundColor: '#eaf0ff' }, buttonText: { color: 'white', fontWeight: '700', fontSize: 14 },
  error: { color: '#b03c3c', backgroundColor: '#ffeded', padding: 14, borderRadius: 9, lineHeight: 21 },
  chip: { paddingVertical: 10, paddingHorizontal: 15, backgroundColor: 'white', borderWidth: 1, borderColor: colors.line, borderRadius: 20 },
  selectedChip: { backgroundColor: '#e6eeff', borderColor: '#7299ed' }, empty: { alignItems: 'center', padding: 35, gap: 12 },
  iconButton: { padding: 12, backgroundColor: '#f1f5fc', borderRadius: 10 },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#0d1c4266' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '92%', padding: 24, gap: 18 },
});
