import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, ErrorNote, Field, ui } from '../components/ui';
import { apiUrl, useSession } from '../lib/session';
export default function Login() {
  const { signIn, error: sessionError, restore } = useSession();
  const [register, setRegister] = useState(false), [email, setEmail] = useState(''), [password, setPassword] = useState(''), [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function submit() {
    setError('');
    if (!email.trim() || !password) return setError('Enter your email and password.');
    if (register && password.length < 12) return setError('Use a password of at least 12 characters.');
    if (register && password !== confirm) return setError('Passwords do not match.');
    setBusy(true);
    try { await signIn(email.trim(), password, register); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <SafeAreaView style={ui.screen}><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[ui.content, { flexGrow: 1, justifyContent: 'center' }]}>
    <View style={[ui.card, { padding: 26, gap: 23 }]}><View><Text style={ui.eyebrow}>HOME INVENTORY</Text><Text style={ui.title}>{register ? 'Make yourself at home.' : 'Welcome home.'}</Text><Text style={[ui.subtitle, { marginTop: 10 }]}>{register ? 'Create your own space for everything you keep.' : 'Your household, a little more organized.'}</Text></View>
      <ErrorNote message={error || sessionError} />
      <Field label="Email address" value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" editable={!busy} maxLength={254} />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete={register ? 'new-password' : 'current-password'} editable={!busy} maxLength={256} />
      {register && <><Text style={ui.subtitle}>Use at least 12 characters.</Text><Field label="Confirm password" value={confirm} onChangeText={setConfirm} secureTextEntry autoComplete="new-password" editable={!busy} maxLength={256} /></>}
      <Button label={register ? 'Create account' : 'Sign in'} busy={busy} onPress={() => void submit()} />
      <Button secondary disabled={busy} label={register ? 'Already registered? Sign in' : 'New here? Create an account'} onPress={() => { setRegister(!register); setError(''); setPassword(''); setConfirm(''); }} />
      {!!sessionError && <Button secondary label="Retry saved session" disabled={busy} onPress={() => void restore()} />}
    </View><Text selectable style={[ui.subtitle, { fontSize: 11, textAlign: 'center' }]}>Server: {apiUrl || 'Set EXPO_PUBLIC_API_URL in mobile/.env'}</Text>
  </ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
