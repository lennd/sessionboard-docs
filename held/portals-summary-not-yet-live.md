# Portals summary — written, held until it ships

**Goes to:** a new page, `src/content/docs/portals/portals-summary.mdx`, linked
from `portals/portals-101.mdx` and from the FAQ "Track task completion"
(`faq/how-to-track-task-completion-in-the-event-portal.mdx`), next to the
table-column method it complements.

**Waiting on (SB-12085):** web-api lennd/sessionboard-web-api#6074 and web-ui-v2
lennd/sessionboard-web-ui-v2#2061 reaching production, **and** the page leaving
the super-user gate. Until both are true, no customer can open
**Portals > Summary**, so this stays here. Check with
`node scripts/release-status.mjs --dry-run`.

**Screenshots:** Northwind Health Summit 2027 only (STYLE.md, Screenshots item 0):
the summary at the top (four numbers and the three breakdowns) and the
outstanding list with the **Who** and **Assigned** filters open.

---

```mdx
---
title: "See what's outstanding across your portals"
sidebar:
  label: "Portals summary"
description: "One page with every task, form, file request, disclosure and contract people still owe: how many are overdue, which portal and task they belong to, who is behind, and how to remind them."
reviewed: "YYYY-MM-DD"
---

**Portals > Summary** shows everything people still owe you across every portal of the event, and lets you remind them from the same page.

## What it counts

| To-do | Counted for | Done when |
| --- | --- | --- |
| Tasks | The person, session or group it is assigned to | It is marked complete |
| Forms | The person, session or group | The form is submitted |
| File requests | The person, session or group | The file is approved. A file waiting for your review counts as done for them. |
| Disclosures | Each person whose portal requests a disclosure | The disclosure is approved or no longer needed |
| Contracts | The contact or group the contract is for | Everyone outside your team has signed. A contract waiting only for your countersignature counts as done for them. |

Each to-do is counted the way the person sees it in their portal:

- **Through the portal or directly.** An item that belongs to the person's portal shows as **Through the portal**. An item you assigned to them yourself shows as **Directly**, with the due date you gave them. When both apply, it is one to-do with your date.
- **The due date** is the later of the due date and any extended due date.
- **Session items** are counted once per session, not once per speaker, and list the people on the session who owe them.
- **Exhibitor and sponsor portals** count each group's to-dos under the group.
- People only count where their portal shows them tasks, so a speaker whose session is not accepted yet is not counted for a portal that waits for acceptance.

Contracts are not part of a portal: people sign them from the email they receive, so they show under **Assigned directly** with no due date.

## Read the numbers

- **Outstanding**: every to-do not done yet.
- **Overdue**: the ones past their due date, and how many people and groups are behind.
- **Due this week**: due in the next seven days.
- **Completion rate**: done out of everything assigned.

Below them, **By portal**, **By task** and **By person or group** rank where most is overdue. Click any number or row to open the list filtered to exactly those to-dos.

## Find and remind the people behind

1. In **Outstanding items**, search, or filter by **Status**, **Portal**, **Task**, **Type**, **Who** (people, sessions or groups) and **Assigned** (through the portal or directly).
2. Tick rows to act on some of them, or none to act on the whole list.
3. Choose what to do:
   - **Email or remind** opens an email to the people in the list. For a session, it goes to the people on the session who owe the item. Groups are left out, since a group has no inbox of its own.
   - **Open as report** builds a report of the same list.
   - **Export CSV** downloads it.
   - **Hand off to Coordinator** asks the Coordinator Agent to draft reminders for your review. Nothing is sent until you approve it.

On a very large event the list shows the most urgent to-dos first and says how many there are in all. The numbers at the top always count everything.
```
