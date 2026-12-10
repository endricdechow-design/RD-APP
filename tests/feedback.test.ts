import { describe, expect, it, vi } from 'vitest';

import { eingabeGueltig, NTFY_SERVER, NTFY_THEMA, ntfyNachricht, sendeFeedback } from '../src/logic/feedback';

describe('Feedback per ntfy', () => {
  it('baut die Nachricht mit Art, Name und Kontext', () => {
    const n = ntfyNachricht({ art: 'fehler', text: '  Dosis bei Kindern prüfen  ', name: 'Lena', seite: '/medikament/amiodaron', plattform: 'web', version: '0.1.0' });
    expect(n.topic).toBe(NTFY_THEMA);
    expect(n.title).toBe('Nodexo – Fehler von Lena');
    expect(n.message).toBe('Dosis bei Kindern prüfen\n\n— Seite: /medikament/amiodaron · Gerät: web · Version: 0.1.0');
    expect(n.tags).toEqual(['bug']);
    expect(n.priority).toBe(4);
  });

  it('kommt ohne Namen und Kontext aus', () => {
    const n = ntfyNachricht({ art: 'idee', text: 'Dunkelmodus noch dunkler' });
    expect(n.title).toBe('Nodexo – Idee');
    expect(n.message).toBe('Dunkelmodus noch dunkler');
  });

  it('prüft die Länge', () => {
    expect(eingabeGueltig('  ')).toBe(false);
    expect(eingabeGueltig('ok!')).toBe(true);
    expect(eingabeGueltig('x'.repeat(2001))).toBe(false);
  });

  it('sendet JSON per POST an den ntfy-Server', async () => {
    const abruf = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    await sendeFeedback({ art: 'idee', text: 'Mehr Fallbeispiele' }, abruf as unknown as typeof fetch);
    expect(abruf).toHaveBeenCalledOnce();
    const [url, optionen] = abruf.mock.calls[0];
    expect(url).toBe(NTFY_SERVER);
    expect(optionen.method).toBe('POST');
    expect(JSON.parse(optionen.body).message).toBe('Mehr Fallbeispiele');
  });

  it('meldet Fehler verständlich', async () => {
    const abruf = vi.fn().mockResolvedValue({ ok: false, status: 429 });
    await expect(sendeFeedback({ art: 'idee', text: 'Hallo Welt' }, abruf as unknown as typeof fetch)).rejects.toThrow('Zu viele Nachrichten');
    await expect(sendeFeedback({ art: 'idee', text: '' }, abruf as unknown as typeof fetch)).rejects.toThrow('mindestens');
  });
});
