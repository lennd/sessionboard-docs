# Product call features (Dec 11): written, held until the super-user gates lift

**Goes to:** the five articles in the patch below (apply it with `git apply`), plus the four
release entries at the bottom, added to the release-notes file for the day the gates lift.

**Waiting on:** these features are in production (web-api #6069, web-ui-v2 #2055 and #2060,
org-portal #414 and #415), but on main the admin surfaces are still super users only:

- SB-12082 pictures on posts: Create project picture panel (`isSuperUser`).
- SB-12061 quiz check-in: the "require attendance" switch in `SessionQuizPanel.tsx`.
- SB-12084 intake milestones: `canImportIntake = isSuperUser` in `MyTasksPage.tsx`.
- SB-12045 Voices from forms: `{isSuperUser && <VoicesFromForms/>}` on Marketing › Campaigns.

Lifting a gate is Josh's rollout call. When a gate lifts, move that feature's section and entry
back. The other features can stay here until their own gates lift.

## Article sections (patch against main as of December 11, 2026)

```diff
Fri Dec 11 12:55:06 2026 -0600 856a9da53c7 (HEAD -> docs/hold-gated-1211, origin/main, origin/HEAD, worktree-agent-a5057319c167cab0f) Help Center: post pictures, form recordings, quiz check-in, intake milestones (#411)  [Josh Parolin]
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
diff --git a/src/content/docs/concepts/custom-field-type-reference.mdx b/src/content/docs/concepts/custom-field-type-reference.mdx
index c33e769d4e2..5756e28a96c 100644
--- a/src/content/docs/concepts/custom-field-type-reference.mdx
+++ b/src/content/docs/concepts/custom-field-type-reference.mdx
@@ -79,6 +79,7 @@ Integrations that need an ISO country code, such as Visit, Cvent and Swapcard, n
 | --- | --- |
 | <FieldTypeIcon type="file" /> | An uploaded file (you can restrict file types and size) |
 | <FieldTypeIcon type="signature" /> | A typed signature, for agreements and consent |
+| Record a video or audio answer | A recording made on the form, or an uploaded file. Turn on **Record a video or audio answer** in the field settings. Answers play on the submission. |
 
 ## The Tree field: multi-level choices
 
diff --git a/src/content/docs/event-team/team-tasks.mdx b/src/content/docs/event-team/team-tasks.mdx
index ea6c7bf980a..841245becae 100644
--- a/src/content/docs/event-team/team-tasks.mdx
+++ b/src/content/docs/event-team/team-tasks.mdx
@@ -187,6 +187,16 @@ Your daily email starts with **Your tasks** when you have tasks overdue, due tod
 
 Once a week, on your first daily email of the week, milestone owners also get **Your milestones this week**: each milestone you own, its due date and event, and whether it's **On track**, **Needs attention**, **Past its date** or **All tasks done**.
 
+## Add milestones from intake forms
+
+Sponsors and exhibitors often answer date questions on your intake form, such as "When will your booth be ready?" You can turn those answers into milestones.
+
+1. Go to the **Sponsors** or **Exhibitors** intake form editor. Open a step that has date questions.
+2. In **Team tasks milestones**, turn on **Add to Team tasks as a milestone** for each date question you want.
+3. When a group answers, its answer becomes a milestone in the event's Team tasks. If the group changes its answer, the due date moves with it.
+
+For forms that already have answers, open **My tasks** and select **Import from intake forms**. Pick a date question, review the answers, and import them. An answer that is already a task is skipped.
+
 ## Bring in milestones from Knowledge
 
 Events planned before Team tasks may keep their milestones in the event's Knowledge, where Ask reads them. Open Ask's plan for the event: when Knowledge has milestones that aren't on the plan yet, it says how many, with a button such as **Bring in 6 milestones**. One click makes them milestone tasks, and **Undo** takes them out again. Bringing them in only adds what isn't there yet, and only event admins can do it. Once an event has milestone tasks, Ask reads the plan from them.
diff --git a/src/content/docs/marketing/create.mdx b/src/content/docs/marketing/create.mdx
index f3e3fdb0f24..b2b59ece6c8 100644
--- a/src/content/docs/marketing/create.mdx
+++ b/src/content/docs/marketing/create.mdx
@@ -97,6 +97,15 @@ A recap or blog written from a recording is only as useful as its quotes, and a
 If you change sources after drafting, Create tells you the draft is out of date. **Redraft** rebuilds it from the new sources, so export anything you want to keep first.
 </Tip>
 
+## Add pictures to a post
+
+A text post, such as a LinkedIn post, has a **Pictures** panel above the editor.
+
+1. Select **Upload a picture** and choose a file. Each picture can be up to 15 MB. A post can have up to 10 pictures.
+2. Or select **Use a picture from another post** and pick one you already used.
+3. Under each picture, fill in **Alt text**. Describe what the picture shows, so people who use screen readers know. A warning shows until you add it.
+4. To take a picture off the post, select its remove button.
+
 ## Templates
 
 Six starting points cover the usual jobs: recap your latest event, highlight reel, speaker spotlight, key takeaways carousel, thought-leadership brief, and post-event thank-you. Above them, **Suggested for you** offers starting points built from the recordings already in your media library — a clip, a post or a blog from a specific session.
diff --git a/src/content/docs/sessionboard-marketing/campaigns/collect-videos.mdx b/src/content/docs/sessionboard-marketing/campaigns/collect-videos.mdx
index 5e45bc94774..59022dae964 100644
--- a/src/content/docs/sessionboard-marketing/campaigns/collect-videos.mdx
+++ b/src/content/docs/sessionboard-marketing/campaigns/collect-videos.mdx
@@ -8,7 +8,7 @@ audience: ["organizer"]
 jtbd: "collect customer and speaker videos and use the best ones"
 ---
 
-import { Steps, Step } from '@compat';
+import { Steps, Step, Note } from '@compat';
 
 **Collect videos** asks people to answer a few short questions on video, in the browser or on a phone. You approve every video before it is used anywhere. It is a kind of campaign, and it appears once **Video testimonials** is in your Marketing; add it from [Add to Marketing](/sessionboard-marketing/add-to-marketing), free on every plan.
 
@@ -52,6 +52,22 @@ The quote and captions appear once the transcript is ready. A person who takes t
 
 Under **Reel**, choose how many of the best approved answers and the frame (**Vertical 9:16**, **Square 1:1**, **Wide 16:9** or **Portrait 4:5**), then select **Make a reel**. It is cut to each answer's best moment, with your brand, names and captions, and lands in **Content** for you to approve. You can also ask: "Make a reel from the best five videos".
 
+## Answers recorded on forms
+
+You can also ask for a recording on any form. In the form's field settings, turn on **Record a video or audio answer**, then set:
+
+- **What they record**: video or audio.
+- **Script or prompt** (optional): text shown beside the recorder.
+- **Longest recording (seconds)**: from 10 up to 300. Recording stops at this length.
+
+On the form, people record with their camera or microphone, or upload a file. If the browser blocks access, they are told to allow it or to upload a file instead.
+
+Each answer shows as a player on the submission. All of them are also listed on **Marketing → Campaigns**, under **Voices from forms**.
+
+<Note>
+A recording on a form is not marketing consent. These answers are for your team to review. Ask for consent before you use one anywhere public.
+</Note>
+
 ## See how it's going
 
 **Results** shows answers, completion, approved, plays and shares, question by question, and which channel answers came from: email, link, QR code or kiosk. A person's card in [People](/sessionboard-marketing/people) shows whether they were asked, opened it, sent a video, or took it back.
```

## Release entries

```json
[
  {
    "id": "create-post-pictures",
    "title": "Add pictures to a post in Create",
    "summary": "A text post in **Marketing → Create** now has a **Pictures** panel. Upload pictures (up to 10, 15 MB each), reuse one from another post, and add alt text to each.",
    "article": "/marketing/create#add-pictures-to-a-post",
    "kind": "new",
    "module": "Marketing",
    "features": [
      "marketing_create"
    ],
    "availability": "everyone",
    "enable": {
      "how": "default_on",
      "path": null
    },
    "where": {
      "scope": "event",
      "path": "Marketing → Create → a text post → Pictures"
    },
    "permissions": [],
    "audience": [
      "organizer"
    ],
    "use_case": "A marketer adds two event photos to a LinkedIn post and writes alt text so the post works for people who use screen readers.",
    "internal": {
      "cs_action": {
        "kind": "none",
        "note": null
      },
      "when_to_bring_up": "When a customer asks how to attach images to a LinkedIn post drafted in Create.",
      "who_should_get_it": "Marketing teams who draft social posts in Create.",
      "staff_path": "Marketing → Create → a text post → Pictures",
      "gotchas": null,
      "talk_track": null
    },
    "related": [],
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
  },
  {
    "id": "voices-record-on-forms",
    "title": "Ask for a video or audio answer on a form",
    "summary": "Turn on **Record a video or audio answer** for a form question. People record on the form or upload a file. Answers show as a player on the submission and on **Marketing → Campaigns** under **Voices from forms**. They are for your team's review, not consent to publish.",
    "article": "/sessionboard-marketing/campaigns/collect-videos#answers-recorded-on-forms",
    "kind": "new",
    "module": "Marketing",
    "features": [
      "marketing"
    ],
    "availability": "everyone",
    "enable": {
      "how": "default_on",
      "path": null
    },
    "where": {
      "scope": "event",
      "path": "Form field settings → Record a video or audio answer"
    },
    "permissions": [],
    "audience": [
      "organizer"
    ],
    "use_case": "An organizer adds one recorded question to a speaker form to hear each speaker's pitch in their own voice.",
    "internal": {
      "cs_action": {
        "kind": "none",
        "note": null
      },
      "when_to_bring_up": "When a customer wants spoken answers on a form instead of typed text.",
      "who_should_get_it": "Organizers who collect speaker or customer stories through forms.",
      "staff_path": "Form field settings → Record a video or audio answer",
      "gotchas": null,
      "talk_track": null
    },
    "related": [
      "/concepts/custom-field-type-reference"
    ],
    "product": "marketing",
    "shipped": {
      "prs": [
        "lennd/sessionboard-web-api#6069",
        "lennd/sessionboard-web-ui-v2#2055",
        "lennd/sessionboard-web-org-portal#414"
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
  },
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
  },
  {
    "id": "intake-form-milestones",
    "title": "Turn intake form dates into Team tasks milestones",
    "summary": "In a Sponsors or Exhibitors intake form, turn on **Add to Team tasks as a milestone** for a date question. Each group's answer becomes a milestone, and the due date moves when they change it. In **My tasks**, **Import from intake forms** brings in existing answers.",
    "article": "/event-team/team-tasks#add-milestones-from-intake-forms",
    "kind": "new",
    "module": "Event team",
    "features": [
      "sponsors"
    ],
    "availability": "everyone",
    "enable": {
      "how": "default_on",
      "path": null
    },
    "where": {
      "scope": "event",
      "path": "CRM → Sponsors (or Exhibitors) → Intake Form → Team tasks milestones"
    },
    "permissions": [],
    "audience": [
      "organizer"
    ],
    "use_case": "A sponsor manager sees every booth-ready date as a milestone and watches it move when a sponsor changes their answer.",
    "internal": {
      "cs_action": {
        "kind": "none",
        "note": null
      },
      "when_to_bring_up": "When a customer tracks sponsor or exhibitor deadlines in spreadsheets.",
      "who_should_get_it": "Teams that collect dates from sponsors and exhibitors.",
      "staff_path": "CRM → Sponsors (or Exhibitors) → Intake Form → Team tasks milestones",
      "gotchas": null,
      "talk_track": null
    },
    "related": [
      "/sponsors-exhibitors/sponsor-intake-form"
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
]```
