# Implementation Plan: Amazon SQS Journey

## Problem Statement
Add an **Amazon SQS** journey to `studytrails.com/aws-sa-pro/`. It's the first journey
picked by following the **SAP-C03 exam guide** (the AWS Certified Solutions Architect -
Professional exam in use from 2026-11-17). It covers Domain 1, Task 1.1, Skill 1.1.1:
"Design event-driven architectures that use appropriate messaging patterns such as
idempotency, ordering, and delivery guarantees (for example, by using Amazon
EventBridge, Amazon SQS FIFO queues and standard queues, Amazon SNS, Amazon Kinesis
with partition keys)."

Other guide skills it touches: 1.1.9 (auto scaling serverless and containerized
consumers), 1.1.13 (multi-tenant isolation, via fair queues) and 5.4 (retry patterns
with backoff, controlled remediation).

## Scope note: this plan vs. the README
The mechanics of adding a journey (registry, folder layout, frontmatter schema, accuracy
rules, the visual kit, `npm run verify`, commit and deploy) are in **`README.md` →
"Adding a new service journey"** and are not repeated here. This file records only the
SQS-specific decisions.

## Depth: a step up from the earlier journeys
The user asked for "a bit deeper" than the beginner journeys. Decisions:

- **Audience:** someone who knows basic AWS (accounts, Regions, IAM, Lambda, EC2) and is
  studying for SA Pro. Each page still stands alone for search arrivals: no assumed
  queueing background, and "what is a queue" is covered in a short opening section on
  step 1.
- **Exact numbers and trade-offs matter.** Quotas, defaults and limits are stated
  precisely, with the official source, because exam distractors hinge on them
  (visibility timeout vs function timeout, FIFO throughput, DLQ retention).
- **Every step ends with an "Exam angle" section.** It covers the design decision the
  exam tests on that topic and the usual wrong answer. It's rendered with a new
  `Callout type="exam"` (see components).
- **Practice scenarios.** Steps 2–6 each carry 2–3 SA Pro-style scenario questions in a
  new reusable `ScenarioDrill` component: four options, one correct, and an explanation
  for *every* option (why each distractor is wrong). These are original questions
  written from the docs, not copied from any exam or prep material.

## Requirements
- URLs: `/aws-sa-pro/sqs/` (overview) → `/aws-sa-pro/sqs/<step>/`. Register as
  `{ id: 'sqs', name: 'Amazon SQS', category: 'Application Integration' }`.
- **New hub category: `Application Integration`** (the AWS console's name for the group
  holding SQS, SNS, EventBridge, Step Functions). Append it to the `CATEGORIES` tuple
  in `site/src/data/services.ts`. EventBridge, SNS and Step Functions will join it later.
- Accuracy: official AWS sources only. The **Amazon SQS Developer Guide**
  (`docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/`), the **SQS API
  Reference**, the **Lambda Developer Guide** SQS pages, the **EC2 Auto Scaling User
  Guide** SQS scaling page, and the SQS FAQ/product pages on `aws.amazon.com`.
- Visuals: same rules as every journey (custom SVG in site tokens, text labels, no AWS
  icons, captions plus text descriptions, keyboard-operable, reduced-motion, state shown
  as text and not only as color).
- Running example across the journey: an **online store's order pipeline**. The web
  tier puts an order message on a queue, workers charge the card, reserve stock and
  send a confirmation. It naturally raises duplicates (double charge), ordering (order
  updates for one customer), retries and poison messages, and spiky load (a flash sale).

## Facts from the docs that shape the content
Verified against the docs on 2026-11-29. Re-verify at build time.

**Basics and quotas** (SQS message quotas page)
- Message size: 1 byte to **1 MiB** (1,048,576 bytes). Larger payloads use the **SQS
  Extended Client Library** (Java, Python), which stores the payload in S3 and sends a
  reference. Payloads up to 2 GB. Synchronous clients only. *The old 256 KiB limit is
  outdated. Don't repeat it.*
- Retention: default **4 days**, min **60 seconds**, max **14 days**.
- Delay (message timer and delay queue): **0 to 15 minutes**.
- Long polling wait time: max **20 seconds**.
- Batch: up to **10 messages** per batch request. Up to 10 message attributes.
- Backlog: unlimited messages per queue.
- Standard queues store copies across multiple AZs (queue types page).

**Standard vs FIFO** (queue types page, FIFO quotas page, exactly-once page)
- Standard: nearly unlimited throughput, **at-least-once** delivery (occasional
  duplicates, so consumers must be **idempotent**), **best-effort ordering**.
- FIFO: **exactly-once processing**, strict order **within a message group**
  (`MessageGroupId` is required). Parallelism comes from using many groups. There's no
  quota on the number of groups. The name must end in `.fifo`.
- FIFO throughput without high-throughput mode: **300 API calls/s per action per
  partition**, or **3,000 messages/s** with batches of 10.
- FIFO high-throughput mode: **Region-dependent**. Up to 70,000 TPS non-batched in
  us-east-1/us-west-2/eu-west-1, down to 2,400 TPS by default elsewhere, and 10× that in
  messages/s with batching. ⚠️ **Doc inconsistency:** the queue-types page still says
  "up to 30,000 TPS". Use the quotas page figures, say they're Region-dependent, and
  don't present one global number.
- Deduplication: a **5-minute deduplication interval**. Either set
  `MessageDeduplicationId` or enable **content-based deduplication** (a SHA-256 of the
  body, *not* the attributes).
- In-flight cap: about **120,000** for standard (returns `OverLimit` on short poll, and
  just returns nothing on long poll). FIFO is 120,000, with no error returned.
- Standard queue `MessageGroupId` turns on **fair queues** (see below) and does **not**
  enforce ordering there.

**Message lifecycle and visibility timeout** (visibility timeout page)
- Receive → the message stays in the queue but is **invisible** → the consumer must
  **DeleteMessage** before the timeout expires, or it becomes visible again.
- Visibility timeout: default **30 s**, min 0, max **12 hours**. Set per queue or per
  received message. `ChangeMessageVisibility` extends it (the heartbeat pattern) or sets
  0 to release a message immediately.
- The 12-hour max counts **from the first receive**, and extending doesn't reset it. For
  longer work, the docs point to **Step Functions** or splitting the task.
- Even within the visibility timeout, standard queues don't guarantee no duplicate.
- FIFO: while a message in a group is in flight, later messages *in that group* are held
  back.

**Dead-letter queues** (DLQ page)
- A **redrive policy** on the source queue sets `maxReceiveCount`, the number of receives
  before a message moves to the DLQ.
- The DLQ must be in the **same account and Region** as the source.
- A **redrive allow policy** on the DLQ controls which sources may use it: allow all
  (default), `byQueue` (up to 10 source ARNs), or `denyAll`.
- **Retention trap.** For standard queues the original enqueue timestamp is kept, so set
  the DLQ retention *longer* than the source. For FIFO the timestamp resets on move.
- Standard queue with `maxReceiveCount` > 3: after 3+ receives without a delete, SQS
  moves the message to the back of the queue.
- A DLQ on FIFO breaks strict order. The docs say don't use one when exact order of
  operations matters.
- **DLQ redrive** moves messages back to the source (or another queue) once they're
  fixed. A CloudWatch alarm on DLQ depth is the recommended alert.

**Consumers and scaling** (Lambda SQS ESM page, EC2 Auto Scaling SQS page, fair queues)
- Lambda event source mapping (ESM): queue and function in the **same Region** (cross-
  account allowed). Set the **queue visibility timeout ≥ 6 × function timeout** (+ batch
  window). Lambda rejects the ESM if function timeout > visibility timeout.
- On error, the **whole batch** returns to the queue unless **partial batch responses**
  (`ReportBatchItemFailures`) are enabled. The recommended `maxReceiveCount` is **≥ 5**
  with Lambda.
- Batch size: standard up to 10,000, FIFO 10 (10,000 in provisioned mode). Batch > 10
  needs a batch window ≥ 1 s (0–300 s).
- Scaling: starts at 5 concurrent batches, adds up to **300 concurrent invokes/minute**,
  up to **1,250**. **Maximum concurrency** caps it per ESM. **Provisioned mode** (2–200
  min / 2–2,000 max pollers, about 1 MB/s each, +1,000 invokes/minute) can't be combined
  with maximum concurrency.
- EC2 Auto Scaling: target-track **backlog per instance** =
  `ApproximateNumberOfMessages` ÷ InService instances. The target = acceptable latency ÷
  average processing time. Worked example from the docs: 1,500 messages, 10 instances,
  0.1 s per message, 10 s acceptable latency → target 100, current 150 → scale out by 5.
  Use metric math rather than a custom metric. Scale-in protection keeps long jobs from
  being killed.
- **Fair queues** (standard queues): set `MessageGroupId` to a tenant ID, and SQS
  detects a noisy neighbor by in-flight share and prioritizes other tenants' messages to
  keep their **dwell time** low. No consumer change, no throughput limit.
  `...InQuietGroups` CloudWatch metrics. This maps to SAP-C03 skill 1.1.13 (multi-
  tenant).

**Security and access** (re-verify on the SQS security pages at build time)
- Encryption at rest: **SSE-SQS** (SQS-managed keys) or **SSE-KMS**. Consumers of a
  KMS-encrypted queue need `kms:Decrypt` (confirmed on the Lambda page).
- Access: IAM identity policies plus **queue (resource) policies**. Cross-account
  producers and consumers use queue policies, and SNS/S3/EventBridge delivering into
  SQS need one.
- Private access from a VPC via an **interface VPC endpoint** (AWS PrivateLink).

## Page plan

| Step | Target search phrase | Visuals | Example |
|---|---|---|---|
| Overview (`index.mdx`) | Amazon SQS tutorial / SQS for Solutions Architect Professional | JourneyMap (reused) | — |
| 1 `what-is-amazon-sqs` | What is Amazon SQS / SQS decoupling explained | **QueueFlow** (inline: producers → queue buffer → consumer fleet, consumers pull), Key terms, limits table (size, retention, delay, long poll), Extended Client → S3 callout | The checkout page returns instantly while workers process orders behind the queue |
| 2 `standard-vs-fifo-queues` | SQS standard vs FIFO / FIFO message group ID and deduplication | **OrderingDemo** (inline Stepper: the same 6 messages through standard (duplicate + reorder) vs FIFO (per-group order across 2 groups)), throughput table, dedup callout, Exam angle, **ScenarioDrill** | Order updates for one customer (`MessageGroupId = customerId`) vs a bulk thumbnail job |
| 3 `visibility-timeout-and-polling` | SQS visibility timeout explained / long polling vs short polling | **VisibilityTimeline** (interactive: set processing time and visibility timeout, step through receive → in flight → delete or reappear, and see duplicate work happen when processing > timeout), heartbeat callout, Exam angle, ScenarioDrill | A card-charge worker that takes 45 s on a queue with the default 30 s timeout |
| 4 `dead-letter-queues-and-retries` | SQS dead-letter queue / maxReceiveCount and redrive | **RedriveFlow** (inline: source → N receives → DLQ → alarm → fix → redrive), retention-trap callout (standard vs FIFO timestamp), FIFO-order caveat, Exam angle, ScenarioDrill | A malformed order (a poison message) that fails every time |
| 5 `scaling-sqs-consumers` | Scale Lambda with SQS / Auto Scaling backlog per instance | **BacklogCalculator** (interactive: messages, instances, seconds per message, acceptable latency → target, current backlog per instance, scale-out delta. It reproduces the docs' worked example by default), Lambda ESM settings table (6× rule, partial batch, max concurrency vs provisioned mode), fair queues section, Exam angle, ScenarioDrill | A flash sale: the backlog spikes and EC2 workers and a Lambda consumer both have to keep up. One big tenant floods a shared queue |
| 6 `sqs-design-patterns` | SQS vs SNS vs EventBridge vs Kinesis / SQS architecture patterns | Comparison table (SQS vs Kinesis Data Streams, with SNS and EventBridge named in text only), SNS→SQS fan-out diagram (inline), security section (SSE-SQS/SSE-KMS, queue policy for cross-account, interface endpoint), Exam angle, **ScenarioDrill** (a larger set, 4–5 questions across the whole journey), where to go next | Queue-based load leveling, fan-out of an "order placed" event to billing and shipping queues, a private VPC consumer |

Step order: 1 what-is-amazon-sqs, 2 standard-vs-fifo-queues, 3 visibility-timeout-and-
polling, 4 dead-letter-queues-and-retries, 5 scaling-sqs-consumers, 6 sqs-design-
patterns. (6 steps + overview, the same shape as the other journeys.)

**Cross-links:** none for now. The first-generation journeys (Kinesis, PrivateLink, S3
and others) were removed for the SA Pro rebuild after this plan was written, and SQS is
the only journey. Name related services in text but **don't link** them until their
rebuilt journeys exist, or the dist link test fails. When they're rebuilt, add the
links: Kinesis (step 6 comparison), PrivateLink (step 6 interface endpoint), S3 (step 1
Extended Client), SNS/EventBridge/Lambda/Step Functions.

## New vs. reused components

| Component | Status | Notes |
|---|---|---|
| JourneyMap, Callout, KeyTerms, Figure, Tabs/TabPanel, Stepper, Diagram, ServiceNode, Arrow, StepLink, Term | **reuse** | — |
| `Callout type="exam"` | **kit change** | Add `'exam'` to `CalloutType` with its own token triple (`--c-exam-fg/-bg/-border`, AA contrast). Default title "Exam angle". Reusable by every later SA Pro journey |
| ScenarioDrill | **new, reusable kit** | A generic multiple-choice scenario: prompt, 4 options, one correct, an explanation for each option. Data passed per page (a `drill` id pointing at `lib/drills/sqs-*.ts`) so later journeys reuse it. No-JS fallback = every question with the answer and all explanations. With JS = pick an option, reveal its explanation plus the right answer, keep a score in aria-live. Pure scoring lib unit-tested |
| VisibilityTimeline | **new** | Pure lib: given processing time, visibility timeout and heartbeat on/off, produce the event sequence (received, invisible until t, reappears, received by worker B, duplicate). Unit-tested. Static fallback = a table of two preset cases (timeout > processing, timeout < processing) |
| BacklogCalculator | **new** | Pure lib implementing the Auto Scaling backlog-per-instance math. Unit-test that the docs example (1500/10/0.1/10) → target 100, backlog 150, +5. Static fallback = the worked example |
| QueueFlow, OrderingDemo, RedriveFlow, fan-out diagram | **inline MDX** | Composed from Diagram/ServiceNode/Arrow/Stepper, as the earlier journeys do. No new files |

## Task Breakdown
Commit locally after each task (`feat(sqs): …`, kit changes as `feat(kit): …`). Run
`cd site && npm run verify` before every commit. Don't push or deploy until reviewed.

Hardcoded tests that break when the journey is added: `site/tests-dist/site.test.ts`
page list (add the 7 sqs paths) and the Pagefind `withBody` count (49 → 56 at the time;
it's **7** since the old journeys were removed). The
unit fixture `site/tests/journey.test.ts` builds its own `Service[]`, so it's only
affected if it asserts on `CATEGORIES`.

### Task 1: Register and scaffold
- Add `'Application Integration'` to `CATEGORIES`. Add the `sqs` entry to `SERVICES`
  after `kinesis`.
- Update the dist tests (page list, 49 → 56).
- Create `journeys/sqs/` with `index.mdx` and six stub steps: correct `order`,
  `navTitle`, a description ≤ 160 characters, `summary`, one real source each,
  `lastVerified`. **No body `#` h1.** Each stub has Key terms plus one callout.
- Verify green.

### Task 2: Kit additions (`feat(kit)`)
- `Callout type="exam"` with tokens, plus a gallery demo in `src/kit/components.mdx`.
- `ScenarioDrill` (the 5-file recipe: `.astro`, `scripts/scenario-drill.ts`,
  `lib/scenario-drill.ts`, a data type in `lib/drills/`, `tests/scenario-drill.test.ts`),
  registered in `kit/index.ts` (import **and** map entry) and demoed in the gallery.
  Add `export {}` if the script has no import.
- Verify green, plus axe on the gallery.

### Task 3: Steps 1–2 (what-is, standard vs FIFO)
- Content, QueueFlow and OrderingDemo inline, and the throughput table (Region-dependent
  high-throughput figures, see the doc-inconsistency note). Step 2 gets a ScenarioDrill.
- No cross-links yet (see Cross-links above).

### Task 4: Steps 3–4 (visibility timeout, DLQs)
- Build **VisibilityTimeline** (recipe + test). RedriveFlow inline. ScenarioDrills.

### Task 5: Step 5 (scaling consumers)
- Build **BacklogCalculator** (recipe + test pinned to the docs example). Lambda ESM
  table, fair queues section. ScenarioDrill.

### Task 6: Step 6 and overview
- Comparison table, fan-out diagram, security section (re-verify the SSE and queue
  policy facts first), and the larger cross-journey ScenarioDrill. Where to go next
  names the related services in text, unlinked. Real `index.mdx` copy that names the SAP-C03 skills it
  covers.
- Full verify plus Playwright/axe.

### Task 7: Deploy
- `./deploy.sh --build`, then `--dry-run`, then live **only after the user confirms**.
  Smoke-test via the origin with the `--resolve` + browser-headers trick (Cloudflare
  403s a bare curl).
