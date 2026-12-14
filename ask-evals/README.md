# Ask evals

`questions.jsonl` is the test bank the daily Ask coverage job runs against Ask on a local stack. It never calls prod Ask.

One JSON object per line:

| Field | Meaning |
| --- | --- |
| `id` | `<feature_id>#<n>` |
| `question` | What a customer would type. Uses the Northwind Health Summit 2027 fixture, never a real customer. |
| `feature_id` | The feature in the job's Platform inventory (`screen:`, `setting:`, `flag:` …). |
| `must_mention` | UI labels or facts a correct answer includes. |
| `must_link` | The article a correct answer cites. `null` means no article teaches it yet; the question still runs, and Ask should say what it knows without inventing steps. |
| `added` | Date the question was added. |
| `source` | `inventory` (generated from the shipped feature list) or `customer` (a generic rewrite of a real question). |

The job grades each answer on whether it is correct, cites the right article, uses today's UI labels, says what to click, doesn't invent features, and declines gracefully when the product can't do something. It aims for at least three questions per feature.

Questions about self-serve workspaces (CRM Free, Marketing, Learning and Awards workspaces), super-user surfaces and unreleased features don't belong here.
