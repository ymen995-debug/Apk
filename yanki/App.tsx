import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { KeyboardAvoidingView } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useAssistant } from './src/hooks/useAssistant';
import { ChatScreen } from './src/screens/ChatScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { colors } from './src/theme';

export default function App() {
  const assistant = useAssistant();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const firstRun = assistant.ready && !assistant.data.settings.modelId;
  const [skipped, setSkipped] = useState(false);
  const showSettings = settingsOpen || (firstRun && !skipped);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          {showSettings ? (
            <SettingsScreen settings={assistant.data.settings} onChange={assistant.changeSettings}
              onClose={() => { setSettingsOpen(false); setSkipped(true); }} />
          ) : (
            <ChatScreen a={assistant} onSettings={() => setSettingsOpen(true)} />
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
