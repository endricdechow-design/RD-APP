// Dauerhaftes Feedback-Symbol unten links; öffnet ein kleines Formular, Versand per ntfy.
import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { usePathname } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { eingabeGueltig, FEEDBACK_ARTEN, sendeFeedback, TEXT_MAX, type FeedbackArt } from '../logic/feedback';
import { Chip, Knopf } from './bausteine';
import { abstand, radius, useFarben } from './theme';

type Status = 'bereit' | 'sendet' | 'gesendet' | 'fehler';

export function FeedbackKnopf() {
  const f = useFarben();
  const insets = useSafeAreaInsets();
  const pfad = usePathname();
  const [offen, setOffen] = useState(false);
  // Auf Tab-Seiten liegt die Tab-Leiste unten – dort etwas höher
  const tabSeite = ['/', '/lernen', '/praxis', '/mehr'].includes(pfad);

  return (
    <>
      <Pressable
        onPress={() => setOffen(true)}
        accessibilityRole="button"
        accessibilityLabel="Feedback senden"
        hitSlop={6}
        style={({ pressed }) => ({
          position: 'absolute',
          left: 12,
          bottom: insets.bottom + (tabSeite ? 80 : 16),
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: f.flaecheHoch,
          borderWidth: 1,
          borderColor: f.rand,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.7 : 1,
          shadowColor: '#000',
          shadowOpacity: 0.35,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 2 },
          zIndex: 5,
          elevation: 4,
        })}>
        <Ionicons name="chatbubble-ellipses" size={22} color={f.akzent} />
      </Pressable>
      {offen ? <FeedbackFormular seite={pfad} schliessen={() => setOffen(false)} /> : null}
    </>
  );
}

function FeedbackFormular({ seite, schliessen }: { seite: string; schliessen: () => void }) {
  const f = useFarben();
  const insets = useSafeAreaInsets();
  const [art, setArt] = useState<FeedbackArt>('idee');
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const [status, setStatus] = useState<Status>('bereit');
  const [meldung, setMeldung] = useState('');

  const senden = async () => {
    setStatus('sendet');
    try {
      await sendeFeedback({ art, text, name, seite, plattform: Platform.OS, version: Constants.expoConfig?.version });
      setStatus('gesendet');
    } catch (e) {
      setMeldung(e instanceof Error ? e.message : 'Senden fehlgeschlagen.');
      setStatus('fehler');
    }
  };

  const feld = { backgroundColor: f.flaecheHoch, borderColor: f.rand, borderWidth: 1, borderRadius: radius.m, color: f.text, fontSize: 16, padding: abstand.m } as const;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={schliessen}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: '#0008' }}>
        <View style={{ backgroundColor: f.flaeche, borderTopLeftRadius: radius.l, borderTopRightRadius: radius.l, maxHeight: '90%', paddingBottom: insets.bottom }}>
          <ScrollView contentContainerStyle={{ padding: abstand.l, gap: abstand.m }} keyboardShouldPersistTaps="handled">
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ color: f.text, fontSize: 21, fontWeight: '800', flex: 1 }}>Feedback</Text>
              <Pressable onPress={schliessen} accessibilityLabel="Schließen" hitSlop={10}>
                <Ionicons name="close" size={28} color={f.textLeise} />
              </Pressable>
            </View>

            {status === 'gesendet' ? (
              <>
                <View style={{ alignItems: 'center', gap: abstand.s, paddingVertical: abstand.l }}>
                  <Ionicons name="checkmark-circle" size={56} color={f.gruen} />
                  <Text style={{ color: f.text, fontSize: 18, fontWeight: '700' }}>Danke – ist angekommen!</Text>
                </View>
                <Knopf titel="Schließen" onPress={schliessen} />
              </>
            ) : (
              <>
                <Text style={{ color: f.textLeise, fontSize: 15 }}>Idee, Fehler oder Hinweis? Schreib einfach – es landet direkt beim Entwickler.</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: abstand.s }}>
                  {FEEDBACK_ARTEN.map((a) => (
                    <Chip key={a.id} titel={a.titel} aktiv={art === a.id} onPress={() => setArt(a.id)} />
                  ))}
                </View>
                <TextInput
                  value={text}
                  onChangeText={setText}
                  placeholder="Deine Nachricht …"
                  placeholderTextColor={f.textLeise}
                  multiline
                  maxLength={TEXT_MAX}
                  autoFocus
                  accessibilityLabel="Nachricht"
                  style={[feld, { minHeight: 130, textAlignVertical: 'top' }]}
                />
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Dein Name (optional)"
                  placeholderTextColor={f.textLeise}
                  maxLength={60}
                  accessibilityLabel="Name"
                  style={feld}
                />
                <Text style={{ color: f.textLeise, fontSize: 13 }}>
                  Mitgeschickt werden nur deine Nachricht, der Name (falls angegeben), die aktuelle Seite und die App-Version. Bitte keine Patientendaten.
                </Text>
                {status === 'fehler' ? <Text style={{ color: f.notfall, fontSize: 15 }}>{meldung}</Text> : null}
                <Knopf
                  titel={status === 'sendet' ? 'Wird gesendet …' : 'Senden'}
                  icon="send"
                  deaktiviert={!eingabeGueltig(text) || status === 'sendet'}
                  onPress={senden}
                />
              </>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
