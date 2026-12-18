#!/usr/bin/env python3
"""Writes src/content/docs/livestream/encoders/*.mdx from the data below.

Vendor facts were checked against each vendor's own documentation on
December 17, 2026 (sources listed per page). Where a vendor page does not
state something (RTMPS to a custom server, SRT field names), the page tells
the crew to test it on the test stream instead of claiming it.
Edit the data and re-run:  python3 scripts/illustrations/encoder_pages.py
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "src/content/docs/livestream/encoders"

RTMPS = "rtmps://a1b2c3d4e5f6.global-contribute.live-video.net:443/app/"
KEY = "sk_us-west-2_••••••••"
SRT_HOST = "a1b2c3d4e5f6.srt.live-video.net"
SRT_FULL = f"srt://{SRT_HOST}:9000?streamid={KEY}&passphrase=••••••••"

YES, TEST, NO = "Yes", "Test it on your test stream", "No"

PAGES = [
    # ---------------------------------------------------------------- software
    dict(slug="obs-studio", name="OBS Studio", kind="Software", order=1,
         intro="OBS Studio is free, runs on Windows, macOS and Linux, and can send either RTMPS or SRT.",
         rtmps=TEST, srt=YES, settings="Settings › Output (Advanced), Video and Audio", gate="None",
         rtmps_steps=[
             ("Open the stream settings", "Click **Settings**, then **Stream**."),
             ("Pick a custom service", "Set **Service** to **Custom...**."),
             ("Paste the address and key", "Paste the RTMPS address into **Server** and the stream key into **Stream Key**, then click **Apply**."),
         ],
         rtmps_fields=[("Service", "Custom..."), ("Server", f"`{RTMPS}`"), ("Stream Key", f"`{KEY}`")],
         srt_steps=[
             ("Pick a custom service", "In **Settings › Stream**, set **Service** to **Custom...**."),
             ("Paste one SRT address", "Paste the full SRT address, with the stream ID and passphrase in it, into **Server**. Leave **Stream Key** empty."),
         ],
         srt_fields=[("Service", "Custom..."), ("Server", f"`{SRT_FULL}`"), ("Stream Key", "leave empty")],
         settings_rows=[
             ("Settings › Output", "Set **Output Mode** to **Advanced**. On **Streaming**: **Rate Control** `CBR`, **Bitrate** `6000 Kbps`, **Keyframe Interval** `2 s`, **Profile** `high`."),
             ("Settings › Video", "**Output (Scaled) Resolution** `1920x1080`, **Common FPS Values** `30`."),
             ("Settings › Audio", "**Sample Rate** `48 kHz`, **Channels** `Stereo`. Set the audio bitrate to `160` on **Output › Audio**."),
         ],
         notes=["If OBS asks for a stream key with an SRT address, leave the field empty; the key is already in the address as the stream ID.",
                "Run **Tools › Auto-Configuration Wizard** only to check upload speed. Set the values above by hand afterward."],
         sources=[("OBS SRT streaming guide", "https://obsproject.com/kb/srt-protocol-streaming-guide")]),
    dict(slug="vmix", name="vMix", kind="Software", order=2,
         intro="vMix runs on Windows. It sends RTMP to a custom server from **Streaming Settings**, and SRT from its outputs.",
         rtmps=TEST, srt=YES, settings="Streaming Settings › Quality (cog icon)", gate="Check your vMix edition supports streaming and SRT",
         rtmps_steps=[
             ("Open streaming settings", "Click the cog icon next to the **Stream** button."),
             ("Choose a custom server", "Set **Destination** to **Custom RTMP Server**."),
             ("Paste the address and key", "Paste the RTMPS address into **URL** and the stream key into **Stream Key**."),
             ("Pick the encoder", "Set **Application** to **FFMPEG**; vMix sends AAC audio only with FFMPEG."),
         ],
         rtmps_fields=[("Destination", "Custom RTMP Server"), ("URL", f"`{RTMPS}`"), ("Stream Key", f"`{KEY}`"), ("Application", "FFMPEG")],
         srt_steps=[
             ("Open the SRT output", "Open **Settings › Outputs / NDI / SRT**, click the cog beside the output you will use, and turn on SRT."),
             ("Fill in the SRT fields", "Use caller mode, the SRT host and port `9000`, the stream key as the stream ID and the passphrase. Match the labels on your vMix version to the table below."),
         ],
         srt_fields=[("Type", "Caller"), ("Hostname", f"`{SRT_HOST}`"), ("Port", "`9000`"), ("Stream ID", f"`{KEY}`"), ("Passphrase", "the passphrase from Sessionboard")],
         settings_rows=[("Streaming Settings › Quality", "Click the cog beside **Quality** for a custom profile: `1920x1080`, `30` fps, `6000` kbps video, `160` kbps AAC audio, keyframe every `2` seconds.")],
         notes=["vMix's own pages describe the SRT output with partner guides; confirm the field names on your version before show day."],
         sources=[("vMix Streaming Settings", "https://www.vmix.com/help28/StreamingSettings.html")]),
    dict(slug="wirecast", name="Wirecast", kind="Software", order=3,
         intro="Telestream Wirecast sends to a custom RTMP server or over SRT from **Output Settings**.",
         rtmps=TEST, srt=YES, settings="The output's encoder preset", gate="Check your Wirecast edition and version",
         rtmps_steps=[
             ("Open output settings", "Choose **Output › Output Settings**."),
             ("Choose RTMP Server", "Set the destination to **RTMP Server**."),
             ("Paste the address and key", "Paste the RTMPS address into **Address** and the stream key into **Stream**. Keep `:443` in the address and leave off any trailing slash if Wirecast rejects it."),
         ],
         rtmps_fields=[("Destination", "RTMP Server"), ("Address", f"`{RTMPS}`"), ("Stream", f"`{KEY}`")],
         srt_steps=[
             ("Choose SRT", "In **Output › Output Settings**, choose **SRT: Secure Reliable Transport**."),
             ("Fill in address, port and passphrase", f"Enter `{SRT_HOST}`, port `9000` and the passphrase. If there is no separate stream ID field, add `?streamid=` and the stream key to the address."),
         ],
         srt_fields=[("Address", f"`{SRT_HOST}`"), ("Port", "`9000`"), ("Passphrase", "the passphrase from Sessionboard"), ("Stream ID", f"`{KEY}` (its own field, or `?streamid=` on the address)")],
         settings_rows=[("Output preset", "Presets are locked: choose an x264 or Apple H.264 preset, click **Save As**, then set `30` fps and `6000` kbps average bit rate with a `2` second keyframe interval and AAC audio.")],
         notes=["RTMPS support for a custom RTMP Server address depends on the Wirecast version. If the test stream fails over RTMPS, send over SRT."],
         sources=[("Wirecast SRT Support Guide (PDF)", "https://www.telestream.net/pdfs/technical/Wirecast-SRT-Support-Guide.pdf")]),
    dict(slug="streamyard", name="StreamYard", kind="Software", order=4,
         intro="StreamYard is a browser studio. It sends to a custom server as **Other platforms** on a paid plan.",
         rtmps=TEST, srt=NO, settings="Not adjustable: StreamYard encodes for you", gate="Paid StreamYard plan",
         rtmps_steps=[
             ("Add a destination", "Open **Destinations** and choose **Other platforms**."),
             ("Paste the address and key", "Paste the RTMPS address into **RTMP server URL** and the stream key into **Stream key**."),
         ],
         rtmps_fields=[("Destination", "Other platforms"), ("RTMP server URL", f"`{RTMPS}`"), ("Stream key", f"`{KEY}`")],
         settings_rows=[("Studio", "StreamYard chooses the bitrate and keyframe interval itself. Pick the highest resolution your plan allows.")],
         notes=["The **Other platforms** button is hidden on the free plan.", "Each one-off event needs its own destination."],
         sources=[("StreamYard: stream to other platforms", "https://support.streamyard.com/hc/articles/4410837893140")]),
    dict(slug="restream", name="Restream", kind="Software", order=5,
         intro="Restream adds Sessionboard as a **Custom RTMP** channel and accepts an RTMPS address there.",
         rtmps=YES, srt=NO, settings="Restream Studio and plan quality", gate="Paid Restream plan",
         rtmps_steps=[
             ("Add a channel", "Open **Channels**, click **Add New**, then **Custom RTMP**."),
             ("Paste the address and key", "Paste the RTMPS address into **RTMP URL** and the stream key into the stream key field, then click **Add Channel**."),
         ],
         rtmps_fields=[("Channel type", "Custom RTMP"), ("RTMP URL", f"`{RTMPS}`"), ("Stream key", f"`{KEY}`")],
         settings_rows=[("Plan and Studio", "Restream sets output quality by plan. When you feed Restream from your own encoder, use the settings card on that encoder.")],
         notes=["Restream adds a forwarding hop, so viewers see a few more seconds of delay than with a direct encoder.", "Restream chat and analytics do not cover custom channels; Sessionboard shows its own viewer numbers."],
         sources=[("Restream: Custom RTMP channel", "https://support.restream.io/articles/369436-custom-rtmp-channel")]),
    dict(slug="zoom", name="Zoom", kind="Software", order=6,
         intro="Zoom Meetings and Webinars send a meeting to a **custom live streaming service**. Your Zoom account admin turns this on first.",
         rtmps=TEST, srt=NO, settings="Resolution only (720p or 1080p)", gate="Paid Zoom plan; admin turns on custom live streaming; Zoom desktop app",
         rtmps_steps=[
             ("Configure it when you schedule", "In the Zoom web portal, open the meeting or webinar, go to the **Live Streaming** tab and click **Configure custom streaming**."),
             ("Paste the address and key", "Paste the RTMPS address into **Stream URL** and the stream key into **Stream Key**."),
             ("Add the watch page", "Zoom requires a public **Live streaming page URL**. Paste the Sessionboard channel or lesson page link."),
             ("Choose the resolution", "Set **Resolution** to **Full HD 1080P** if your plan offers it, then click **Save**."),
             ("Go live from the meeting", "In the meeting, click **More › Livestream › Live on Custom Live Streaming Service**."),
         ],
         rtmps_fields=[("Stream URL", f"`{RTMPS}`"), ("Stream Key", f"`{KEY}`"), ("Live streaming page URL", "the Sessionboard watch page"), ("Resolution", "Full HD 1080P")],
         settings_rows=[("Live Streaming tab", "Only **Resolution** is exposed. Zoom picks the bitrate and keyframe interval.")],
         notes=["If **Livestream** is missing in the meeting, the account admin has not allowed custom live streaming.", "Start the livestream a minute or two before the speaker begins, so the first words are on the recording."],
         sources=[("Zoom: live streaming meetings or webinars on a custom service", "https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0064210")]),
    dict(slug="microsoft-teams", name="Microsoft Teams", kind="Software", order=7,
         intro="Teams sends a meeting out with **RTMP-Out**: the organizer adds the **Custom Streaming** app during the meeting. (RTMP-In and Teams Encoder go the other way, into Teams, and are not used here.)",
         rtmps=TEST, srt=NO, settings="Not adjustable", gate="Teams admin turns on Live streaming in a meeting policy",
         rtmps_steps=[
             ("Ask the Teams admin first", "In the Teams admin center, **Meetings › Meeting policies › Audio & video › Live streaming** must be **On** for the organizer. It is off by default."),
             ("Add Custom Streaming", "During the meeting, the organizer opens **More › Apps** and adds **Custom Streaming**."),
             ("Paste the address and key", "Paste the RTMPS address and the stream key into the app's URL and key fields, then start streaming."),
         ],
         rtmps_fields=[("RTMP URL", f"`{RTMPS}`"), ("Stream key", f"`{KEY}`")],
         settings_rows=[("Teams", "Teams picks resolution, bitrate and keyframe interval.")],
         notes=["Teams does not save the URL and key: the organizer enters them in each meeting.", "Teams sends one RTMP stream at a time."],
         sources=[("Microsoft Learn: stream Teams meetings with RTMP", "https://learn.microsoft.com/en-us/microsoftteams/stream-teams-meetings")]),
    dict(slug="webex", name="Webex", kind="Software", order=8,
         intro="Webex Meetings and Webinars stream to **Other streaming services** once your Webex site admin turns live streaming on.",
         rtmps=TEST, srt=NO, settings="Resolution, set by the site admin", gate="Paid Webex plan; admin turns on live streaming",
         rtmps_steps=[
             ("Start live streaming", "In the meeting or webinar, click **More options › Start live streaming**."),
             ("Choose another service", "Choose **Other streaming services**."),
             ("Paste the address and key", "Paste the RTMPS address into the stream link field and the stream key into the stream key field, then start."),
         ],
         rtmps_fields=[("Service", "Other streaming services"), ("Stream link", f"`{RTMPS}`"), ("Stream key", f"`{KEY}`")],
         settings_rows=[("Site administration", "The site admin sets the stream resolution, up to 1080p. Bitrate and keyframe interval are not exposed.")],
         notes=["Whiteboards and shared video files are not sent in a Webex live stream; share slides from the screen instead.", "Webex streams to one destination per meeting."],
         sources=[("Webex: live stream meetings and webinars", "https://help.webex.com/en-us/article/a6cmw/Live-stream-meetings-and-webinars")]),
    dict(slug="vimeo-livestream-studio", name="Vimeo Livestream Studio", kind="Software", order=9,
         intro="Livestream Studio 6 streams to any RTMP or RTMPS address from its **Stream** tab.",
         rtmps=YES, srt=NO, settings="Streaming quality at the top of the Stream module", gate="None",
         rtmps_steps=[
             ("Open the Stream tab", "Open **Stream** and choose the **RTMP** protocol. Studio uses RTMP for RTMPS addresses too."),
             ("Split the fields", "Click **switch your view** to see **Stream URL** and **Stream Key** separately."),
             ("Paste the address and key", "Paste the RTMPS address, with `:443`, into **Stream URL** and the stream key into **Stream Key**."),
         ],
         rtmps_fields=[("Protocol", "RTMP"), ("Stream URL", f"`{RTMPS}`"), ("Stream Key", f"`{KEY}`")],
         settings_rows=[("Stream module", "Choose a 1080p30 streaming quality around 5–6 Mbps with a 2 second keyframe interval.")],
         notes=["In the single **URL** field, the address and key go together: the RTMPS address followed directly by the key.", "If Studio reports \"verify your RTMP URL\", check that `:443` is in the address."],
         sources=[("Vimeo: stream via RTMP/RTMPS from Livestream Studio", "https://help.vimeo.com/hc/en-us/articles/31111573224593-Stream-via-RTMP-RTMPS-Zixi-and-UDP-from-Livestream-Studio")]),
    dict(slug="propresenter", name="ProPresenter", kind="Software", order=10,
         intro="ProPresenter 7 streams its output from **Capture Settings** to one RTMP destination at a time.",
         rtmps=TEST, srt=NO, settings="Capture Settings › Custom Encoding", gate="None",
         rtmps_steps=[
             ("Open Capture Settings", "Choose **Screens › Capture Settings** (or click **Live**, then **Capture Settings**)."),
             ("Choose an RTMP destination", "Set **Destination** to an RTMP stream."),
             ("Paste the address and key", "Paste the RTMPS address into **Address** and the stream key into **Key**, then click **Start Capture**. Save it as a preset for next time."),
         ],
         rtmps_fields=[("Destination", "RTMP"), ("Address", f"`{RTMPS}`"), ("Key", f"`{KEY}`")],
         settings_rows=[("Custom Encoding", "**Resolution** `1920x1080`, **Frame Rate** `30`, **Video Bitrate** `6000` kbps, **Audio Bitrate** `160` kbps. Renewed Vision recommends a 2 second keyframe interval.")],
         notes=["ProPresenter is often the slide and lower-third machine feeding a switcher. If a switcher or encoder is downstream, configure that device instead."],
         sources=[("Renewed Vision: stream with ProPresenter", "https://support.renewedvision.com/hc/en-us/articles/360049229013")]),
    # ---------------------------------------------------------------- hardware
    dict(slug="blackmagic-atem-mini", name="Blackmagic ATEM Mini", kind="Hardware", order=11,
         intro="The ATEM Mini Pro, Pro ISO, Extreme and Extreme ISO stream over Ethernet. A custom server is added through Blackmagic's streaming XML file. The original ATEM Mini has no streaming output; send its USB or HDMI output to an encoder instead.",
         rtmps=TEST, srt=TEST, settings="The streaming XML profile", gate="Latest ATEM Switchers software",
         rtmps_steps=[
             ("Update the software", "Install the latest **ATEM Switchers** software and update the switcher with **ATEM Setup**."),
             ("Add Sessionboard as a platform", "Add a `<service>` for Sessionboard to `Streaming.xml` (back the file up first). Use `customizable-url=\"true\"` so the server address can be pasted in, and set a 1080p30 profile at 6 Mbps."),
             ("Pick it in ATEM Software Control", "Restart ATEM Software Control. In **Output › Live Stream**, choose the Sessionboard platform, paste the server address and key, and click **On Air**."),
         ],
         rtmps_fields=[("Platform", "Sessionboard (from your XML)"), ("Server", f"`{RTMPS}`"), ("Key", f"`{KEY}`")],
         srt_steps=[("Use an SRT server in the XML", f"Add a server with an `srt://{SRT_HOST}:9000` URL, and put the stream key and passphrase where your firmware's `<srt-extensions>` and the **Passphrase** field expect them.")],
         srt_fields=[("Server", f"`srt://{SRT_HOST}:9000`"), ("Stream ID", f"`{KEY}`"), ("Passphrase", "the passphrase from Sessionboard")],
         settings_rows=[("Streaming.xml profile", "In `<config resolution=\"1080p\" fps=\"30\" codec=\"H264\">`, set `<bitrate>6000000</bitrate>`. Audio is fixed at 128 kbps AAC.")],
         notes=["Blackmagic's documentation covers RTMP and SRT; test RTMPS and SRT on your firmware before show day.", "The stream follows the switcher's video standard. Set the switcher to 1080p30 (or 1080p29.97)."],
         sources=[("Blackmagic streaming XML file format (PDF)", "https://documents.blackmagicdesign.com/DeveloperManuals/StreamingXMLFileFormat.pdf")]),
    dict(slug="blackmagic-streaming-encoder", name="Blackmagic Web Presenter and Streaming Encoder", label="Blackmagic encoders", kind="Hardware", order=12,
         intro="Blackmagic Web Presenter, Streaming Encoder HD and 4K, and ATEM Streaming Bridge are set up from the **Blackmagic Streaming Setup** utility.",
         rtmps=TEST, srt=YES, settings="Quality presets, or a custom XML profile", gate="Latest Blackmagic Streaming software",
         rtmps_steps=[
             ("Open Streaming Setup", "Connect the unit over USB or Ethernet and open **Blackmagic Streaming Setup**."),
             ("Choose a custom server", "In the live stream settings, set **Platform** to the custom URL option (or a Sessionboard platform loaded from XML)."),
             ("Paste the address and key", "Paste the RTMPS address into **Server** and the stream key into **Key**, set **Quality**, and save."),
         ],
         rtmps_fields=[("Platform", "Custom URL"), ("Server", f"`{RTMPS}`"), ("Key", f"`{KEY}`"), ("Quality", "Streaming High (6–9 Mb/s)")],
         srt_steps=[("Use the SRT address", f"Set **Server** to `srt://{SRT_HOST}:9000`, put the stream key in **Key** and the passphrase in **Passphrase**.")],
         srt_fields=[("Server", f"`srt://{SRT_HOST}:9000`"), ("Key", f"`{KEY}`"), ("Passphrase", "the passphrase from Sessionboard")],
         settings_rows=[("Quality", "**Streaming High** sends 6–9 Mb/s at 1080p, inside the 8.5 Mbps limit at 30 fps. Audio is fixed at 128 kbps AAC.")],
         notes=["Streaming Encoder 4K can send H.265 to a custom URL; choose **H.264** for Sessionboard."],
         sources=[("Blackmagic Streaming Processors manual (PDF)", "https://documents.blackmagicdesign.com/UserManuals/BlackmagicStreamingManual.pdf")]),
    dict(slug="teradek", name="Teradek", kind="Hardware", order=13,
         intro="Teradek encoders (VidiU, Prism, Cube) take a custom destination in the device web interface, or in the VidiU app.",
         rtmps=TEST, srt=TEST, settings="The device web UI's encoder settings", gate="Current firmware",
         rtmps_steps=[
             ("Open the web interface", "Browse to the encoder's IP address and sign in. Change the default password if it was never changed."),
             ("Choose RTMP", "Open **Streaming** and choose **RTMP** (on some VidiU firmware this mode is called **Manual**)."),
             ("Paste the address and key", "Paste the RTMPS address into **Server URL** and the stream key into **Stream Key**. Turn on **Auto Reconnect**, then **Save as Preset**."),
         ],
         rtmps_fields=[("Mode", "RTMP"), ("Server URL", f"`{RTMPS}`"), ("Stream Key", f"`{KEY}`"), ("Auto Reconnect", "On"), ("Adaptive Bitrate", "Off")],
         srt_steps=[("Use SRT caller mode", "On models with SRT, choose SRT and fill in the fields below.")],
         srt_fields=[("Connection Type", "Caller"), ("Host", f"`{SRT_HOST}`"), ("Port", "`9000`"), ("Stream ID", f"`{KEY}`"), ("Encryption Passphrase", "the passphrase from Sessionboard")],
         settings_rows=[("Encoder settings", "H.264, `1920x1080`, `30` fps, `6` Mbps, keyframe every 2 seconds, AAC audio.")],
         notes=["Turn adaptive bitrate off on a wired venue line so the stream stays at a steady bitrate. Leave it on over cellular."],
         sources=[("Teradek streaming modes", "https://guide.teradek.com/a/1530205-streaming")]),
    dict(slug="epiphan-pearl", name="Epiphan Pearl", kind="Hardware", order=14,
         intro="Pearl-2, Pearl Mini and Pearl Nano send RTMPS or SRT from a channel's **Streaming** page in the Admin panel.",
         rtmps=YES, srt=YES, settings="Channel › Encoding", gate="None",
         rtmps_steps=[
             ("Open the channel", "Sign in to the Admin panel, open the channel under **Channels** and choose **Streaming**."),
             ("Add a stream", "Click **New stream** and choose **RTMP push**."),
             ("Paste the address and key", "Paste the RTMPS address into **URL** and the stream key into **Stream name**, click **Apply**, then **Start**."),
         ],
         rtmps_fields=[("Type", "RTMP push"), ("URL", f"`{RTMPS}`"), ("Stream name", f"`{KEY}`")],
         srt_steps=[("Add an SRT stream", "Click **New stream**, choose **SRT push**, set **Connection mode** to **Caller**, and fill in the fields below.")],
         srt_fields=[("Connection mode", "Caller"), ("URL", f"`srt://{SRT_HOST}:9000`"), ("Stream ID", f"`{KEY}`"), ("Encryption", "On, with the passphrase in **Passphrase**"), ("Latency", "`125` ms default; raise it on a weak line")],
         settings_rows=[("Channel › Encoding", "**Codec** H.264, **Video encoding profile** Main or High, **Frame size** `1920x1080`, **Bitrate** `6000` kbps, keyframe interval 2 s. Audio AAC at 48 kHz.")],
         notes=["Pearl checks the RTMPS server certificate. If a connection fails on certificates, update Pearl's firmware or its certificate store."],
         sources=[("Epiphan: stream to a CDN with RTMP", "https://epiphan.com/userguides/pearl-2/Content/stream/streamCDNTRMP.htm"),
                  ("Epiphan: SRT caller and listener", "https://epiphan.com/userguides/pearl-2/Content/stream/streamSRTsetupCallerListener.htm")]),
    dict(slug="liveu", name="LiveU", kind="Hardware", order=15,
         intro="LiveU units bond cellular and wired links to LiveU's cloud, which then sends the stream on to Sessionboard. You add Sessionboard as a destination in the LiveU portal, not on the unit.",
         rtmps=TEST, srt=YES, settings="LiveU portal and unit profile", gate="LiveU account; Solo firmware with SRT, or Solo PRO",
         rtmps_steps=[
             ("Add a destination", "In the LiveU Solo portal (or LiveU Central for LU300S and LU800), add a new destination of type RTMP."),
             ("Paste the address and key", "Paste the RTMPS address as the primary URL and the stream key as the stream name or key."),
         ],
         rtmps_fields=[("Destination", "RTMP (Generic)"), ("Primary URL", f"`{RTMPS}`"), ("Stream name / key", f"`{KEY}`")],
         srt_steps=[("Add an SRT destination", "On Solo and Solo PRO, choose the **SRT-OUT-Caller-Solo** destination type and fill in the fields below.")],
         srt_fields=[("Primary URL", f"`srt://{SRT_HOST}:9000`"), ("Stream ID", f"`{KEY}`"), ("Passphrase", "the passphrase from Sessionboard"), ("Latency", "`500` ms default"), ("Codec (Solo PRO)", "H.264")],
         settings_rows=[("LiveU", "LiveU adapts the bitrate to the bonded links; keep the profile at 1080p30 or 720p30.")],
         notes=["The LiveU cloud hop adds a little delay. That is expected and does not affect the recording.", "Destination steps in LiveU Central differ by unit; confirm them with your LiveU account manager."],
         sources=[("LiveU Solo: SRT output", "https://solohelp.liveu.tv/hc/en-us/articles/13933926074395")]),
    dict(slug="aja-helo", name="AJA HELO", kind="Hardware", order=16,
         intro="AJA HELO Plus sends RTMP or SRT from its web interface, with two independent streams.",
         rtmps=TEST, srt=YES, settings="Stream 1/2 Encode page", gate="Current firmware",
         rtmps_steps=[
             ("Open the stream output", "Browse to the HELO's IP address and open **Stream 1 Output** (or Stream 2)."),
             ("Choose RTMP", "Set **Stream Type** to **RTMP**."),
             ("Paste the address and key", "Paste the RTMPS address into **RTMP Server URL** and the stream key into **RTMP Stream Key/Name**."),
         ],
         rtmps_fields=[("Stream Type", "RTMP"), ("RTMP Server URL", f"`{RTMPS}`"), ("RTMP Stream Key/Name", f"`{KEY}`")],
         srt_steps=[("Choose SRT Caller", "Set **Stream Type** to **SRT Caller** and fill in the fields below.")],
         srt_fields=[("SRT Destination URL", f"`{SRT_HOST}:9000`"), ("Caller Stream ID", f"`{KEY}`"), ("Caller Security", "AES, matching Sessionboard's passphrase"), ("Caller Encryption Passphrase", "the passphrase from Sessionboard")],
         settings_rows=[("Stream Encode", "**Video Bit Rate** `6000` kbps; under **Show** advanced settings: **I-Frame [GOP] Every** `2` s, **B-Frames** `0`. **Audio Bit Rate** `160` kbps (AAC-LC, 48 kHz).")],
         notes=["Advanced encode settings stay hidden until you click **Show**.", "AJA lists RTMPS in the HELO Plus specifications; confirm on your test stream that the RTMPS address connects."],
         sources=[("AJA HELO Plus manual (PDF)", "https://www.aja.com/support/item-download/10154/AJA_HELO-Plus_Manual_v2.1r3.pdf")]),
]


def esc(s):
    return s.replace("{", "&#123;").replace("}", "&#125;")


def steps(rows):
    out = ["<Steps>"]
    for title, body in rows:
        out.append(f'  <Step title="{title}">\n    {body}\n  </Step>')
    out.append("</Steps>")
    return "\n".join(out)


def table(rows, head=("Field", "Value")):
    out = [f"| {head[0]} | {head[1]} |", "|---|---|"]
    out += [f"| {a} | {b} |" for a, b in rows]
    return "\n".join(out)


def page(p):
    label = p.get("label", p["name"])
    o = []
    o.append(f"""---
title: "Send a livestream from {p['name']}"
description: "Field-by-field settings to send {p['name']} to a Sessionboard livestream over {'RTMPS or SRT' if p.get('srt') in (YES, TEST) and p.get('srt_steps') else 'RTMPS'}."
sidebar:
  label: "{label}"
  order: {p['order']}
reviewed: "2026-12-17"
---

import {{ Note, Tip, Warning, Steps, Step }} from '@compat';

{p['intro']} Before you start, get the ingest address and stream key from the event team, as described in [How Livestream works, for your AV partner](/livestream/av-partner-guide).

| | {p['name']} |
|---|---|
| RTMPS (port 443) | {p['rtmps']} |
| SRT (port 9000) | {p['srt']} |
| Where to set quality | {p['settings']} |
| Plan or admin needed | {p['gate']} |

## Connect over RTMPS

{steps(p['rtmps_steps'])}

{table(p['rtmps_fields'])}
""")
    if p.get("srt_steps"):
        o.append(f"""## Connect over SRT

SRT holds up better on a busy venue network. Use caller mode; Sessionboard listens.

{steps(p['srt_steps'])}

{table(p['srt_fields'])}
""")
    o.append(f"""## Encoder settings

Use the [recommended settings](/livestream/av-partner-guide#recommended-encoder-settings) wherever {p['name']} lets you set them.

{table(p['settings_rows'], ('Where', 'What to set'))}

## Test before show day

Start the stream, then check the channel's health in Sessionboard: it should show the stream as received, at the resolution and bitrate you set, with a 2 second keyframe interval. Run the full [test-stream checklist](/livestream/av-partner-guide#test-stream-checklist).
""")
    if p["rtmps"] == TEST:
        o.append(f"""<Tip>
If {p['name']} will not connect to the `rtmps://` address, check that `:443` is in it, then try SRT{'' if p.get('srt_steps') else ' from another encoder'}. Sessionboard accepts encrypted ingest only (RTMPS or SRT), never plain `rtmp://`.
</Tip>
""")
    o.append("## Things to know\n\n" + "\n".join(f"- {n}" for n in p["notes"]) + "\n")
    o.append("Checked against the vendor's documentation, December 2026: " +
             "; ".join(f"[{a}]({b})" for a, b in p["sources"]) + ". Menu names can change between versions.\n")
    return "\n".join(o)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for p in PAGES:
        (OUT / f"{p['slug']}.mdx").write_text(page(p))
    print("wrote", len(PAGES), "pages")
