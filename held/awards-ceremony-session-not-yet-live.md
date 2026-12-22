# Held: Awards Ceremony session (SB-11196)

Goes into `src/content/docs/awards/managing-submissions-reviewers-rounds.mdx` as a new section after "Managing individual submissions", once the Ceremony session card leaves the super-user gate (`CeremonySessionCard` in `sessionboard-web-ui-v2` `src/features/Awards/Program/components/Dashboard.tsx`, behind `isSuperUser`).

---

## Put winners on the event's Ceremony session

If your awards are presented at an event, Sessionboard can add each winner to the ceremony session in that event as an **Honoree**. The winner's award and citation appear with them on the session.

1. Open the program and stay on the **Dashboard** tab.
2. In **Ceremony session**, choose the **Event**, then the **Session**. Only top-level sessions in events on Sessions 2.0 can be chosen.
3. Select **Save**. Every current winner is added, and the line under the buttons shows how many winners are on the session.

From then on, picking a winner adds them to the session within a minute, and removing a winner takes them off.

Good to know:

- **Nothing changes until you choose a session.** The setting is off for every program.
- **People are matched by the nominee's email.** If that person is already a contact, for example a speaker at the event, Sessionboard uses that contact rather than creating a new one.
- **Finalists are not added,** and neither are winners whose nomination has no nominee email. Saving tells you how many were skipped.
- **Your own edits are kept.** People you add to the session yourself are never changed or removed. If you move an Honoree to another role, or edit their Citation on the session, Awards leaves it alone from then on.
- **One person, several awards:** they appear once on the session and stay until their last award is removed.
- **Turn off** removes the Honorees this setting added. Choosing a different session moves them there.
- The **Award** and **Citation** fields show on the session when the event has role attributes turned on.
- To change the session, you need to be able to edit sessions in that event.

Honorees are participants in the **Honoree** role, which counts as a speaker role. Apps that read your event's speakers, such as integrations and embeds, will see Honorees as speakers.
