#!/usr/bin/env python3
"""AV partner guide illustrations (2027 style: abstract vector, page tokens).

Run:  python3 scripts/illustrations/av_partner.py
Writes SVGs into public/images/livestream/ and public/images/marketing/.

Grammar (memory feedback_illustration_style_2027): one idea per piece, ink
outlines, one accent-filled focal element, thin round strokes, dashed lines
for flow, tiny uppercase mono labels. Text colors meet WCAG 2.2 AA on white
(ink #111827, gray #4b5563, accent #1e62d8); meaningful strokes are ink or
#6b7280 (3:1+). Motion is CSS so prefers-reduced-motion can switch it off.
"""
from pathlib import Path
from html import escape

ROOT = Path(__file__).resolve().parents[2]
INK, ACCENT, SOFT, GRAY, LINE, FAINT, WHITE = (
    "#111827", "#1e62d8", "#e8f0ff", "#4b5563", "#6b7280", "#d1d5db", "#ffffff")
MONO = "'Geist Mono', ui-monospace, SFMono-Regular, Menlo, monospace"


def svg(w, h, title, desc, body):
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-labelledby="t d">
<title id="t">{escape(title)}</title>
<desc id="d">{escape(desc)}</desc>
<style>
  .lbl {{ font: 500 11px {MONO}; letter-spacing: .06em; text-transform: uppercase; fill: {GRAY}; }}
  .hd {{ font: 600 12px {MONO}; letter-spacing: .06em; text-transform: uppercase; fill: {INK}; }}
  .on {{ fill: {WHITE}; }}
  .acc {{ fill: {ACCENT}; }}
  .flow {{ stroke-dasharray: 3 5; animation: flow 1.6s linear infinite; }}
  @keyframes flow {{ to {{ stroke-dashoffset: -16; }} }}
  @media (prefers-reduced-motion: reduce) {{ .flow {{ animation: none; }} }}
</style>
<rect x="0.75" y="0.75" width="{w-1.5}" height="{h-1.5}" rx="14" fill="{WHITE}" stroke="{FAINT}" stroke-width="1.5"/>
{body}
</svg>
"""


def t(x, y, s, cls="lbl", anchor="start"):
    return f'<text x="{x}" y="{y}" class="{cls}" text-anchor="{anchor}">{escape(s)}</text>'


def box(x, y, w, h, rx=10, fill="none", stroke=INK, sw=1.5, dash=None):
    d = f' stroke-dasharray="{dash}"' if dash else ""
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>'


def line(x1, y1, x2, y2, stroke=LINE, sw=1.5, cls="", dash=None, arrow=True):
    c = f' class="{cls}"' if cls else ""
    d = f' stroke-dasharray="{dash}"' if dash else ""
    m = ' marker-end="url(#arr)"' if arrow else ""
    return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{stroke}" stroke-width="{sw}" stroke-linecap="round"{d}{c}{m}/>'


def path(d, stroke=LINE, sw=1.5, cls="", dash=None, arrow=True):
    c = f' class="{cls}"' if cls else ""
    da = f' stroke-dasharray="{dash}"' if dash else ""
    m = ' marker-end="url(#arr)"' if arrow else ""
    return f'<path d="{d}" fill="none" stroke="{stroke}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"{da}{c}{m}/>'


DEFS = f"""<defs>
<marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
<path d="M1 1 L8 5 L1 9" fill="none" stroke="{LINE}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></marker>
</defs>"""


def camera(x, y):
    return (box(x, y, 34, 22, rx=5) +
            f'<path d="M{x+34} {y+7} L{x+46} {y+2} L{x+46} {y+20} L{x+34} {y+15}" fill="none" stroke="{INK}" stroke-width="1.5" stroke-linejoin="round"/>'
            f'<circle cx="{x+12}" cy="{y+11}" r="4" fill="none" stroke="{INK}" stroke-width="1.5"/>')


def mic(x, y):
    return (f'<rect x="{x}" y="{y}" width="12" height="20" rx="6" fill="none" stroke="{INK}" stroke-width="1.5"/>'
            f'<path d="M{x-5} {y+12} a11 11 0 0 0 22 0 M{x+6} {y+23} v6 M{x-1} {y+29} h14" fill="none" stroke="{INK}" stroke-width="1.5" stroke-linecap="round"/>')


def faders(x, y):
    out = box(x, y, 84, 58, rx=8)
    for i, k in enumerate([0.3, 0.6, 0.45, 0.75]):
        cx = x + 16 + i * 17
        out += f'<line x1="{cx}" y1="{y+12}" x2="{cx}" y2="{y+46}" stroke="{LINE}" stroke-width="1.5" stroke-linecap="round"/>'
        out += f'<rect x="{cx-5}" y="{y+12+34*k-3}" width="10" height="6" rx="2" fill="{WHITE}" stroke="{INK}" stroke-width="1.5"/>'
    return out


def pill(x, y, w, label, sub=None, filled=False):
    h = 40 if sub else 30
    out = box(x, y, w, h, rx=h / 2, fill=ACCENT if filled else WHITE, stroke=ACCENT if filled else INK)
    cls = "hd on" if filled else "hd"
    out += t(x + w / 2, y + (17 if sub else 19), label, cls, "middle")
    if sub:
        out += t(x + w / 2, y + 31, sub, "lbl on" if filled else "lbl", "middle")
    return out


# --- 1. Livestream end-to-end signal flow ----------------------------------
def livestream_flow():
    W, H = 880, 390
    b = DEFS
    b += t(32, 40, "The venue · your AV partner", "hd")
    b += t(560, 40, "Sessionboard", "hd")
    # sources
    b += camera(40, 84) + camera(40, 134) + mic(52, 186)
    b += t(40, 246, "Cameras · mics · slides", "lbl")
    for y in (95, 145, 200):
        b += line(98, y, 150, 150)
    # switcher
    b += box(152, 112, 92, 76)
    for i in range(2):
        for j in range(2):
            b += box(166 + i * 34, 124 + j * 28, 28, 22, rx=4, stroke=LINE)
    b += f'<rect x="166" y="124" width="28" height="22" rx="4" fill="{SOFT}" stroke="{ACCENT}" stroke-width="1.5"/>'
    b += t(198, 208, "Switcher", "lbl", "middle")
    b += line(246, 150, 290, 150)
    # encoder
    b += box(292, 120, 104, 60)
    b += f'<path d="M308 160 l12 -18 l12 10 l12 -14 l12 22 l12 -6" fill="none" stroke="{INK}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>'
    b += t(344, 200, "Encoder", "lbl", "middle")
    b += t(344, 214, "software or hardware", "lbl", "middle")
    # backup encoder
    b += box(292, 270, 104, 46, dash="3 5", stroke=LINE)
    b += t(344, 297, "Backup encoder", "lbl", "middle")
    b += path("M246 170 C 262 240, 270 292, 290 292", dash="3 5", arrow=True)
    # transport
    b += path("M398 140 C 450 140, 470 150, 520 160", stroke=ACCENT, sw=1.8, cls="flow")
    b += t(458, 126, "RTMPS :443", "lbl acc", "middle")
    b += path("M398 166 C 450 170, 470 172, 520 172", stroke=ACCENT, sw=1.8, cls="flow")
    b += t(458, 192, "or SRT :9000", "lbl acc", "middle")
    b += path("M398 293 C 470 293, 490 220, 520 192", dash="3 5")
    b += t(470, 326, "reconnect · same key", "lbl", "middle")
    # focal
    b += box(522, 128, 140, 86, rx=14, fill=ACCENT, stroke=ACCENT)
    b += t(592, 160, "Live ingest", "hd on", "middle")
    b += t(592, 178, "transcode", "lbl on", "middle")
    b += t(592, 192, "record · caption", "lbl on", "middle")
    # outcomes
    outs = [("Viewers", "player + captions"), ("Recording", "saved as it streams"),
            ("Transcript", "speakers named"), ("Clips & quotes", "to speaker pages"),
            ("Content graph", "topics · people")]
    for i, (a, s) in enumerate(outs):
        y = 60 + i * 66
        b += path(f"M664 171 C 684 171, 684 {y+20}, 704 {y+20}", dash="3 5")
        b += pill(706, y, 160, a, s, filled=False)
    return svg(W, H,
               "How a livestream reaches Sessionboard",
               "Cameras, microphones and slides feed the AV partner's switcher. The switcher feeds an encoder, "
               "which sends the program to Sessionboard over RTMPS on port 443 or SRT on port 9000. A backup encoder "
               "can reconnect with the same stream key. Sessionboard ingests, transcodes, records and captions the "
               "stream, then delivers it to viewers with captions, saves the recording, writes the transcript with "
               "speakers named, makes clips and quotes for speakers' share pages, and adds topics and people to the content graph.",
               b)


# --- 2. The AV handoff -------------------------------------------------------
def av_handoff():
    W, H = 880, 330
    b = DEFS
    b += box(32, 60, 220, 190, rx=14)
    b += t(142, 92, "Event team", "hd", "middle")
    b += t(142, 110, "in Sessionboard", "lbl", "middle")
    b += box(628, 60, 220, 190, rx=14)
    b += t(738, 92, "AV partner", "hd", "middle")
    b += t(738, 110, "at the encoder", "lbl", "middle")
    # little encoder glyph
    b += box(700, 140, 76, 44, rx=8)
    b += f'<path d="M712 172 l10 -14 l10 8 l10 -10 l10 16 l12 -4" fill="none" stroke="{INK}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>'
    # little channel glyph
    b += box(104, 140, 76, 44, rx=8, fill=SOFT, stroke=ACCENT)
    b += f'<circle cx="142" cy="162" r="10" fill="{ACCENT}"/><path d="M139 157 l7 5 l-7 5 z" fill="{WHITE}"/>'
    chips = [("Ingest URL", "rtmps://… or srt://…"), ("Stream key", "•••• •••• ••••"),
             ("Backup plan", "second encoder · same key"), ("Test slot", "day before · 30 min")]
    for i, (a, s) in enumerate(chips):
        y = 44 + i * 52
        b += path(f"M254 {155} C 290 155, 300 {y+20}, 330 {y+20}", dash="3 5", arrow=False)
        b += pill(332, y, 216, a, s, filled=(i == 1))
        b += line(550, y + 20, 624, 155 if i in (1, 2) else (130 if i == 0 else 190), arrow=True)
    b += path("M628 280 C 520 300, 360 300, 254 280", stroke=ACCENT, sw=1.6, cls="flow")
    b += t(440, 316, "Test stream back → health: good", "lbl acc", "middle")
    return svg(W, H,
               "What the event team hands the AV partner",
               "The event team, working in Sessionboard, gives the AV partner four things: the ingest URL "
               "(rtmps or srt), the stream key shown masked, the backup plan of a second encoder on the same key, "
               "and a test slot the day before. The AV partner sends a test stream back, and Sessionboard shows its health.",
               b)


# --- 3. Encoder settings card ------------------------------------------------
ENCODER_ROWS = [
    ("Video codec", "H.264 (AVC) · High profile"),
    ("Resolution", "1920×1080 · or 1280×720"),
    ("Frame rate", "30 fps (29.97) · constant"),
    ("Bitrate", "6 Mbps · max 8.5 · 720p: 3.5 Mbps"),
    ("Keyframe interval", "2 s (GOP 60 at 30 fps)"),
    ("Rate control", "CBR · progressive (not interlaced)"),
    ("Audio", "AAC-LC · 48 kHz · stereo · 160 kbps"),
    ("Protocol", "RTMPS :443 · or SRT :9000 caller"),
]


def encoder_card(rows=ENCODER_ROWS):
    W, H = 640, 120 + 40 * len(rows)
    b = box(24, 24, W - 48, 52, rx=12, fill=ACCENT, stroke=ACCENT)
    b += t(48, 56, "Encoder settings · Sessionboard Live", "hd on")
    b += t(W - 48, 56, "send this to your crew", "lbl on", "end")
    for i, (k, v) in enumerate(rows):
        y = 96 + i * 40
        if i % 2 == 0:
            b += f'<rect x="24" y="{y}" width="{W-48}" height="40" rx="6" fill="{SOFT}" opacity=".55"/>'
        b += t(48, y + 25, k, "lbl")
        b += t(250, y + 25, v, "hd")
    return svg(W, H, "Recommended encoder settings for Sessionboard Live",
               "Recommended settings: " + "; ".join(f"{k}: {v}" for k, v in rows) + ".", b)


# --- 4. Reconnect window -----------------------------------------------------
def reconnect():
    W, H = 880, 250
    b = DEFS
    y = 120
    b += line(40, y, 300, y, stroke=ACCENT, sw=3, arrow=False)
    b += t(170, y - 20, "Live", "hd", "middle")
    b += f'<path d="M296 {y-8} l16 16 M312 {y-8} l-16 16" stroke="{INK}" stroke-width="1.8" stroke-linecap="round"/>'
    b += t(304, y + 36, "Signal drops", "lbl", "middle")
    b += box(320, y - 26, 250, 52, rx=10, fill=SOFT, stroke=ACCENT, dash="3 5")
    b += t(445, y - 2, "Reconnect window · 60 s", "hd", "middle")
    b += t(445, y + 14, "keep the same URL and key", "lbl", "middle")
    b += line(570, y, 840, y, stroke=ACCENT, sw=3, arrow=False)
    b += t(705, y - 20, "Back live · same recording", "hd", "middle")
    b += path(f"M445 {y+28} C 445 200, 500 205, 552 205", dash="3 5")
    b += t(560, 209, "after 60 s: a new recording part", "lbl")
    b += t(40, 209, "Switch to the backup encoder fast.", "lbl")
    return svg(W, H, "What happens when the stream drops",
               "A live stream drops. For the next 60 seconds Sessionboard waits and the recording is "
               "held open. If the encoder reconnects with the same URL and key inside that window, the stream "
               "continues and the recording stays one file. After 60 seconds a reconnect starts a new recording part.",
               b)


# --- 5. Live Transcribe audio flow --------------------------------------------
def transcribe_flow():
    W, H = 880, 390
    b = DEFS
    b += t(32, 40, "The room · your AV partner", "hd")
    b += t(560, 40, "Sessionboard", "hd")
    b += mic(46, 90) + mic(46, 160)
    b += t(32, 222, "Lectern · lav · handheld", "lbl")
    b += line(70, 112, 108, 140) + line(70, 182, 108, 156)
    b += faders(110, 118)
    b += t(152, 196, "Mixer", "lbl", "middle")
    b += line(196, 147, 268, 147)
    b += t(232, 136, "Voice aux", "lbl", "middle")
    # interface
    b += box(270, 128, 64, 38, rx=6)
    b += f'<circle cx="288" cy="147" r="6" fill="none" stroke="{INK}" stroke-width="1.5"/><circle cx="314" cy="147" r="6" fill="none" stroke="{INK}" stroke-width="1.5"/>'
    b += t(302, 186, "USB audio", "lbl", "middle")
    b += line(336, 147, 364, 147)
    # laptop
    b += box(366, 118, 98, 60, rx=6)
    b += f'<path d="M354 186 h122" stroke="{INK}" stroke-width="1.5" stroke-linecap="round"/>'
    for i, hgt in enumerate([10, 22, 30, 18, 26, 12, 20]):
        b += f'<line x1="{384+i*10}" y1="{148-hgt/2}" x2="{384+i*10}" y2="{148+hgt/2}" stroke="{ACCENT}" stroke-width="2" stroke-linecap="round"/>'
    b += t(415, 206, "Console or Ready Room", "lbl", "middle")
    b += path("M466 148 C 494 148, 500 160, 520 160", stroke=ACCENT, sw=1.8, cls="flow")
    b += t(493, 134, "wired", "lbl acc", "middle")
    b += box(522, 118, 140, 86, rx=14, fill=ACCENT, stroke=ACCENT)
    b += t(592, 152, "Live Transcribe", "hd on", "middle")
    b += t(592, 170, "words in ~1 s", "lbl on", "middle")
    b += t(592, 184, "keyterms · medical", "lbl on", "middle")
    outs = [("Live captions", "QR · 30+ languages"), ("Session transcript", "searchable · .vtt"),
            ("Speakers", "tagged to people"), ("Recaps & clips", "drafts for approval"),
            ("Topics & quotes", "Discover · Quotes")]
    for i, (a, s) in enumerate(outs):
        y = 60 + i * 66
        b += path(f"M664 161 C 684 161, 684 {y+20}, 704 {y+20}", dash="3 5")
        b += pill(706, y, 160, a, s)
    b += t(32, 290, "Backup: a second input or Ready Room recording on disk;", "lbl")
    b += t(32, 306, "post-session recovery re-transcribes from the recording.", "lbl")
    return svg(W, H, "How Live Transcribe hears the room",
               "Lectern, lavalier and handheld microphones go into the AV partner's mixer. A voice-only aux or matrix "
               "output feeds a USB audio interface on the room laptop, which runs the Live Transcribe Console in Chrome "
               "or the Ready Room app on a wired connection. Sessionboard turns the audio into words in about a second, "
               "using keyterms and the medical model where chosen, and sends them to live captions attendees open by QR "
               "code in 30 or more languages, the session transcript, lines tagged to speakers, recap and clip drafts, "
               "and topics and quotes across the event. As a backup, Ready Room keeps a recording on disk and post-session recovery "
               "re-transcribes from the recording.",
               b)


# --- 6. Audio level target ----------------------------------------------------
def levels():
    W, H = 880, 210
    x0, x1, y = 60, 820, 90
    scale = lambda db: x0 + (x1 - x0) * (db + 60) / 60  # -60..0 dBFS
    b = box(x0, y, x1 - x0, 28, rx=6, stroke=LINE)
    b += f'<rect x="{scale(-20)}" y="{y}" width="{scale(-6)-scale(-20)}" height="28" fill="{ACCENT}"/>'
    b += f'<rect x="{scale(-3)}" y="{y}" width="{x1-scale(-3)}" height="28" rx="0" fill="none" stroke="{INK}" stroke-width="1.5" stroke-dasharray="3 3"/>'
    for db in (-60, -40, -30, -20, -12, -6, -3, 0):
        b += f'<line x1="{scale(db)}" y1="{y+32}" x2="{scale(db)}" y2="{y+40}" stroke="{LINE}" stroke-width="1.5"/>'
        b += t(scale(db), y + 56, f"{db}", "lbl", "middle")
    b += t(scale(-13), y - 14, "Speech peaks here", "hd acc", "middle")
    b += t(scale(-45), y - 14, "Too quiet: words drop", "lbl", "middle")
    b += t(scale(-1.5), y - 14, "Clipping", "lbl", "middle")
    b += t(x0, 180, "dBFS on your mixer output. Leave noise gates gentle; no music beds or walk-in stings.", "lbl")
    return svg(W, H, "Target audio level for Live Transcribe",
               "A level meter from minus 60 to 0 dBFS. Speech should peak between minus 20 and minus 6 dBFS. "
               "Below about minus 30 words drop out; above minus 3 the signal clips. Keep noise gates gentle and "
               "leave music beds and walk-in stings out of the feed.",
               b)


# --- 7. Printable one-page AV crew cheat sheet (US Letter) --------------------
def cheat_sheet():
    W, H = 816, 1056
    b = ""
    b += box(40, 40, W - 80, 70, rx=12, fill=ACCENT, stroke=ACCENT)
    b += t(64, 72, "Sessionboard Live · AV crew cheat sheet", "hd on")
    b += t(64, 94, "Keep at the encoder position", "lbl on")
    # write-in block
    y = 140
    b += t(40, y, "Show details", "hd")
    rows = [("Event / channel", ""), ("Stream URL", "rtmps://….global-contribute.live-video.net:443/app/"),
            ("SRT (optional)", "srt://….srt.live-video.net:9000"), ("Stream key", "from the AV lead · never print it"),
            ("Event lead on comms", ""), ("Test slot", "")]
    for i, (k, v) in enumerate(rows):
        yy = y + 30 + i * 30
        b += t(40, yy, k, "lbl")
        b += f'<line x1="200" y1="{yy+4}" x2="{W-40}" y2="{yy+4}" stroke="{FAINT}" stroke-width="1.2"/>'
        if v:
            b += t(206, yy - 2, v, "lbl")
    # settings
    y = 350
    b += t(40, y, "Encoder settings", "hd")
    for i, (k, v) in enumerate(ENCODER_ROWS):
        yy = y + 14 + i * 26
        if i % 2 == 0:
            b += f'<rect x="40" y="{yy}" width="{W-80}" height="26" rx="5" fill="{SOFT}" opacity=".55"/>'
        b += t(54, yy + 17, k, "lbl")
        b += t(240, yy + 17, v, "hd")
    # two columns
    y = 600
    b += t(40, y, "Test the day before", "hd")
    tests = ["Connect: health reaches Healthy", "Numbers match what you set", "Watch on a phone, on cellular",
             "Talk for a minute: captions follow", "Pull the cable 10 s: it reconnects", "Backup encoder, same key: picked up",
             "Stop. Don't rotate the key"]
    for i, s_ in enumerate(tests):
        yy = y + 26 + i * 26
        b += f'<rect x="40" y="{yy-12}" width="14" height="14" rx="3" fill="none" stroke="{INK}" stroke-width="1.4"/>'
        b += t(64, yy, s_, "lbl")
    x2 = 432
    b += t(x2, y, "If the stream drops", "hd")
    drops = ["1  Change nothing in Sessionboard", "2  Let the encoder auto-reconnect", "3  No signal after 30 s: start the backup",
             "4  Check: wired link, upload ≥ 2× bitrate,", "    443 (RTMPS) or 9000 (SRT) open outbound", "5  Tell the event lead",
             "Back within 60 s = one recording"]
    for i, s_ in enumerate(drops):
        b += t(x2, y + 26 + i * 26, s_, "lbl acc" if i == 6 else "lbl")
    # run of show
    y = 830
    b += t(40, y, "Run of show", "hd")
    ros = [("−60 min", "Encoder on, show settings, wired"), ("−30 min", "Stream the holding slate"),
           ("−5 min", "Mics live and muted"), ("Start", "Cut to program"),
           ("Breaks", "Keep streaming the slate"), ("End", "Closing slate 30 s, then stop")]
    for i, (k, v) in enumerate(ros):
        col, row = divmod(i, 3)
        xx, yy = 40 + col * 392, y + 26 + row * 26
        b += t(xx, yy, k, "hd acc")
        b += t(xx + 90, yy, v, "lbl")
    b += f'<line x1="40" y1="{H-70}" x2="{W-40}" y2="{H-70}" stroke="{FAINT}" stroke-width="1.2"/>'
    b += t(40, H - 46, "Health: Healthy · Unstable (bitrate or keyframes off) · No signal · No health data yet", "lbl")
    b += t(40, H - 26, "Help: support@sessionboard.com · event, encoder, time. Never send the key.", "lbl")
    return svg(W, H, "Sessionboard Live AV crew cheat sheet",
               "A one-page printable sheet for the encoder position: blanks for the event, stream URL, SRT address, "
               "event lead and test slot, with a reminder never to print the stream key; the recommended encoder "
               "settings; a seven-item test checklist; five steps for a dropped stream; the run of show; the health "
               "badge states; and how to reach support.", b)


OUT = {
    "public/images/livestream/av-signal-flow.svg": livestream_flow,
    "public/images/livestream/av-handoff.svg": av_handoff,
    "public/images/livestream/encoder-settings-card.svg": encoder_card,
    "public/images/livestream/reconnect-window.svg": reconnect,
    "public/images/livestream/av-crew-cheat-sheet.svg": cheat_sheet,
    "public/images/marketing/live-transcribe-av-flow.svg": transcribe_flow,
    "public/images/marketing/live-transcribe-levels.svg": levels,
}

if __name__ == "__main__":
    for rel, fn in OUT.items():
        p = ROOT / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(fn())
        print("wrote", rel)
