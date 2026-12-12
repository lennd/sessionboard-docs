# Quiz check-in (SB-12061): written, held until its super-user gate lifts

**Goes to:** the section in the patch below (apply it with `git apply`) and the release entry
at the bottom, added to the release-notes file for the day the gate lifts.

**Waiting on:** the feature is in production (web-api #6069, web-ui-v2 #2055), but the
"require attendance" switch in `src/features/Credits/components/SessionQuizPanel.tsx` is
still super users only. Lifting it is Josh's rollout call. The mobile app's check-in message
is lennd/sessionboard-mobile#188.

The other features held here on December 11 (SB-12082, SB-12084, SB-12045) went back
live when web-ui-v2 #2071 lifted their gates.

## Article section (patch against main as of December 11, 2026)

```diff
Fri Dec 11 12:55:06 2026 -0600 856a9da53c7 Help Center: post pictures, form recordings, quiz check-in, intake milestones (#411)  [Josh Parolin]
diff --git a/src/content/docs/attend/checkin-and-seats.mdx b/src/content/docs/attend/checkin-and-seats.mdx
index beebce2818a..c72b5eb2f9d 100644
--- a/src/content/docs/attend/checkin-and-seats.mdx
+++ b/src/content/docs/attend/checkin-and-seats.mdx
@@ -137,6 +137,12 @@ Click **Save**. The rules apply wherever the quiz is taken — in the app or in
 
 </Steps>
 
+### Require check-in before the quiz
+
+To keep a session's quiz to people who were in the room, open the session's profile and find the **Session quiz** panel. Turn on **Open the quiz only after the attendee checks in to the session**.
+
+With this on, an attendee must be checked in to the session, or marked as attended, before the quiz opens. Attendees who have not checked in cannot take it.
+
 ### How a pass unlocks the credit claim
 
 When a session's credit requires a passing quiz, the attendee's **Credits** tab in the app shows that session as **Quiz needed** with a **Take the quiz** button. They answer in the app — answers are kept on the phone until they submit, which needs a connection — and see their score straight away.
```

## Release entry

```json
[
  {
    "id": "learning-quiz-require-checkin",
    "title": "Open a session quiz only to people who checked in",
    "summary": "In a session's **Session quiz** panel, turn on **Open the quiz only after the attendee checks in to the session**. Attendees must be checked in or marked as attended to take the quiz.",
    "article": "/attend/checkin-and-seats#require-check-in-before-the-quiz",
    "kind": "improved",
    "module": "Learning",
    "features": [
      "lessons_credits"
    ],
    "availability": "everyone",
    "enable": {
      "how": "default_on",
      "path": null
    },
    "where": {
      "scope": "event",
      "path": "Session profile → Session quiz"
    },
    "permissions": [],
    "audience": [
      "organizer"
    ],
    "use_case": "A CE program makes sure only people who were in the room can take the quiz that unlocks credit.",
    "internal": {
      "cs_action": {
        "kind": "none",
        "note": null
      },
      "when_to_bring_up": "When a customer needs the credit quiz limited to people who attended in person.",
      "who_should_get_it": "Accredited meetings with in-room CE quizzes.",
      "staff_path": "Session profile → Session quiz",
      "gotchas": null,
      "talk_track": null
    },
    "related": [
      "/attend/checkin-and-seats"
    ],
    "product": "platform",
    "shipped": {
      "prs": [
        "lennd/sessionboard-web-api#6069",
        "lennd/sessionboard-web-ui-v2#2055"
      ],
      "docs_only": false,
      "pending": null,
      "live": null,
      "announced_at": null,
      "emailed_at": null
    },
    "ideas": [],
    "media": [],
    "gated": null,
    "platform": false
  }
]
```
