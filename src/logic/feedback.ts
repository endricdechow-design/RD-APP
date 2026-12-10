// Feedback aus der App per ntfy (https://ntfy.sh) direkt aufs Handy des Entwicklers.
// Empfangen: ntfy-App installieren und das Thema NTFY_THEMA abonnieren.
//
// Hinweis: Wer den Themennamen kennt, kann Nachrichten auf diesem Thema lesen und senden.
// Darum ist er zufällig gewählt. Für mehr Schutz: eigener ntfy-Server oder Thema mit Zugriffsschutz.

export const NTFY_SERVER = 'https://ntfy.sh';
export const NTFY_THEMA = 'nodexo-feedback-5415c137d7d8';

export type FeedbackArt = 'idee' | 'fehler' | 'inhalt' | 'sonstiges';

export const FEEDBACK_ARTEN: { id: FeedbackArt; titel: string; tag: string }[] = [
  { id: 'idee', titel: 'Idee', tag: 'bulb' },
  { id: 'fehler', titel: 'Fehler', tag: 'bug' },
  { id: 'inhalt', titel: 'Inhalt / Kompendium', tag: 'books' },
  { id: 'sonstiges', titel: 'Sonstiges', tag: 'speech_balloon' },
];

export const TEXT_MIN = 3;
export const TEXT_MAX = 2000;

export interface FeedbackEingabe {
  art: FeedbackArt;
  text: string;
  name?: string;
  /** Bildschirm, auf dem das Feedback geschrieben wurde */
  seite?: string;
  plattform?: string;
  version?: string;
}

/** Nachricht im JSON-Format von ntfy (UTF-8-sicher, Umlaute im Titel ohne Probleme) */
export function ntfyNachricht(e: FeedbackEingabe) {
  const art = FEEDBACK_ARTEN.find((a) => a.id === e.art) ?? FEEDBACK_ARTEN[3];
  const name = e.name?.trim();
  const kontext = [e.seite && `Seite: ${e.seite}`, e.plattform && `Gerät: ${e.plattform}`, e.version && `Version: ${e.version}`]
    .filter(Boolean)
    .join(' · ');
  return {
    topic: NTFY_THEMA,
    title: `Nodexo – ${art.titel}${name ? ` von ${name}` : ''}`,
    message: `${e.text.trim().slice(0, TEXT_MAX)}${kontext ? `\n\n— ${kontext}` : ''}`,
    tags: [art.tag],
    priority: e.art === 'fehler' ? 4 : 3,
  };
}

export function eingabeGueltig(text: string): boolean {
  const t = text.trim();
  return t.length >= TEXT_MIN && t.length <= TEXT_MAX;
}

export async function sendeFeedback(e: FeedbackEingabe, abruf: typeof fetch = fetch): Promise<void> {
  if (!eingabeGueltig(e.text)) throw new Error('Bitte mindestens ein paar Worte schreiben.');
  const antwort = await abruf(NTFY_SERVER, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(ntfyNachricht(e)),
  });
  if (!antwort.ok) {
    throw new Error(antwort.status === 429 ? 'Zu viele Nachrichten – bitte später erneut versuchen.' : `Senden fehlgeschlagen (${antwort.status}).`);
  }
}
