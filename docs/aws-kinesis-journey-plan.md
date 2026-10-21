# Implementation Plan: Amazon Kinesis Journey

## Problem Statement
Add a beginner learning journey — **Amazon Kinesis** — to the existing site at
`studytrails.com/aws-learn/`. Same shape as the AWS Config, Amazon S3 and Amazon
Athena journeys: SEO-friendly, documentation-backed static pages with accessible
interactive visuals, each page working on its own for readers arriving from search.

Kinesis is the **ingest / streaming front** of a data pipeline: it's how real-time
data gets *into* AWS before it lands in S3 and is later queried by Athena. So this
journey sits upstream of the S3 and Athena journeys and cross-links forward to them
(data streamed in → stored in S3 → queried by Athena).

## Scope note: this plan vs. the README
The **mechanics** of adding a journey (register the service in
`site/src/data/services.ts`, folder/file layout, frontmatter schema, accuracy rules,
the visual kit, `npm run verify`, commit and deploy) are documented in
**`README.md` → "Adding a new service journey"** and are **not repeated here**. Follow
the README for all of that. This file records only the **Kinesis-specific decisions**:
which steps exist, which official docs anchor each one, the facts that shape the
content, and the visuals per step.

## Naming: get this right, it's the common beginner confusion
The service family was restructured, and the docs now use these names (verified against
the AWS docs on the plan date — re-verify at build time):

- **Amazon Kinesis** — the umbrella / streaming-data *platform*, not a single service.
- **Amazon Kinesis Data Streams** — the core service: collect and process large streams
  of data records in real time. **This is the anchor of the journey.**
- **Amazon Data Firehose** — *formerly* "Kinesis Data Firehose"; now branded **without**
  the Kinesis name. A fully managed service that *delivers* streaming data to
  destinations (S3, Redshift, OpenSearch, Splunk, HTTP endpoints, etc.). Still part of
  the Kinesis streaming platform.
- **Amazon Kinesis Video Streams** — streaming *video* (out of scope beyond a mention).
- **Amazon Managed Service for Apache Flink** — *formerly* "Kinesis Data Analytics"
  (out of scope beyond a mention).

The journey teaches **Kinesis Data Streams** as the core and **Amazon Data Firehose** as
its managed-delivery sibling, and is explicit that Firehose dropped the "Kinesis" name —
because readers will find both names in the wild and get confused. Register the service
id as `kinesis` (folder `journeys/kinesis/`), name **"Amazon Kinesis"**.

## Requirements
- URLs: `/aws-learn/` (hub) → `/aws-learn/kinesis/` (overview) →
  `/aws-learn/kinesis/<step>/`. Prev/next and saved progress come free from routing.
- Audience: beginners, no AWS account needed. Assumes no streaming background; the
  journey explains "what streaming data even is" before anything else.
- Accuracy: check every claim against official AWS sources only — the **Kinesis Data
  Streams Developer Guide** (`docs.aws.amazon.com/streams/...`), the **Amazon Data
  Firehose Developer Guide** (`docs.aws.amazon.com/firehose/...`), and the Kinesis
  product pages on `aws.amazon.com`. Each page lists `sources` and `lastVerified`. The
  schema rejects non-AWS source URLs.
- Visuals: custom SVG in the site's color tokens, text labels, no AWS icons. Every
  figure has a caption and a text description; controls are keyboard-operable;
  animations respect reduced-motion; state is shown as text, not color alone.
- Each page uses its own concrete example (a clickstream / log-ingest scenario works
  well across the whole journey) and stands alone for search arrivals.
- Reuse the existing stack, layouts and visual kit. Register `kinesis` in
  `site/src/data/services.ts`.

### Deferred, now due: hub sections
With Kinesis, the site has **three** analytics journeys (Athena, Kinesis, and S3 is
storage-adjacent) and a **three-journey Networking cluster** (VPC, Transit Gateway,
PrivateLink). That's the threshold the Athena plan named for introducing **hub
sections**. Recommend doing the hub-sections change as its **own dedicated commit**
(not bundled into the Kinesis content): add an optional `category` to the `Service`
interface in `services.ts` and group by it in `site/src/pages/index.astro`, preserving
array order within each section. Suggested categories: Storage (S3), Networking (VPC,
Transit Gateway, PrivateLink), Analytics (Athena, Kinesis), Governance (Config). This
is optional and can trail the journey.

## Background

### What already exists (reuse, don't rebuild)
- Routing, sidebar + scroll-spy, Pagefind search, progress, breadcrumbs, prev/next, SEO
  head + JSON-LD, share images, sitemap, 404, deploy pipeline — all service-agnostic.
- **Reusable visual kit** (injected into MDX without imports; see
  `site/src/components/kit/index.ts`): `Callout`, `KeyTerms`, `Figure`, `Tabs`/`TabPanel`,
  `Stepper`, `Diagram`, `ServiceNode`, `Arrow`, `StepLink`, `Term`. These carry over.
- **Cross-journey links:** `StepLink` takes a `service` prop, so Kinesis pages can link
  forward to the S3 and Athena journeys (streamed data → S3 → Athena). Only link to
  journeys that exist — S3 and Athena do; Glue/Redshift/OpenSearch do **not** yet, so
  don't link them (the dist test "only links to files that exist" would fail).
- **Service-specific kit from other journeys that does NOT fit Kinesis**: `RuleSimulator`,
  `CompliancePill`, `ServiceSorter`, `StorageClassMatrix`, `ScanCostExplorer`,
  `AnalyticsSorter`, etc. Don't force these on Kinesis; build Kinesis-specific visuals
  (below), following the same accessibility pattern (pure logic unit-tested, keyboard
  support, aria-live caption, reduced-motion).

### Facts from the docs that shape the content
Verify each against the Developer Guides at build time.
- **Kinesis Data Streams** collects and processes **large streams of data records in
  real time**. Typical data: infrastructure/app logs, social media, market feeds, web
  **clickstream** data. Processing is low-latency ("real time").
- **Producers** put records into a stream; **consumers** (Kinesis Data Streams
  applications, e.g. on EC2 using the Kinesis Client Library, or an **Amazon Data
  Firehose** delivery) read and process records. **Multiple consumers can read the same
  stream concurrently and independently** (e.g. one aggregates to DynamoDB, another
  archives to S3).
- A **data stream is a set of shards**. Each **shard** holds a sequence of data records.
- A **data record** = a **sequence number** + a **partition key** + a **data blob** (an
  immutable byte sequence Kinesis does not inspect or change). A data blob can be up to
  **1 MB**.
- **Capacity modes:** **on-demand** (Kinesis manages shards automatically; pay for
  throughput used) vs **provisioned** (you set the shard count; pay per shard-hour).
- **Retention period:** records are retrievable for a window after they're added —
  **default 24 hours**, configurable up to **8760 hours (365 days)**; >24h costs extra.
- **Put-to-get delay** is typically **under 1 second** — a consumer can read a record
  almost immediately after it's put.
- **Amazon Data Firehose** (formerly Kinesis Data Firehose) is **fully managed** and
  **delivers** streaming data to destinations: **S3, Redshift, OpenSearch Service,
  Splunk, Apache Iceberg tables, and HTTP endpoints** (incl. partners like Datadog, New
  Relic). You **don't write apps or manage resources** — you configure producers to send
  to a **Firehose stream** and it delivers automatically. It can **transform** data
  before delivery and **buffers** by **size (MB)** or **interval (seconds)**.
- Firehose can **read from an existing Kinesis data stream** as its source, or take
  direct puts. For **Redshift**, Firehose stages to S3 then issues a **COPY**.
- The canonical beginner confusions:
  (1) **batch vs streaming** (process data after it's collected vs as it arrives), and
  (2) **Data Streams vs Data Firehose** (build your own real-time consumers with control
  and replay vs hands-off managed delivery to a destination).

### Page plan (examples per page, from the docs)

| Step | Target search phrase | Visuals | Example |
|---|---|---|---|
| Overview (`index.mdx`) | Amazon Kinesis tutorial for beginners | JourneyMap (reused) with progress ticks | — |
| what-is-amazon-kinesis | What is Amazon Kinesis | **StreamFlow** (producers → stream → consumers, data arriving continuously), batch-vs-streaming callout, use-case tabs | A website's clickstream flowing in continuously vs a nightly log dump |
| streams-shards-and-records | Kinesis shards and data records explained | **ShardDiagram** (a stream = a set of shards; a record = sequence number + partition key + data blob; partition key routes a record to a shard), 1 MB record / partition-key callout | A clickstream partitioned by `user_id` so one user's events land on one shard |
| producers-and-consumers | Kinesis producers and consumers | **FanOutDiagram** (one stream, multiple independent consumers — one aggregates to DynamoDB, one archives to S3), put-to-get < 1s callout | Two apps on one stream: a live dashboard and an S3 archiver, reading independently |
| capacity-and-retention | Kinesis on-demand vs provisioned, retention period | **CapacityPicker** (interactive: pick a workload shape → on-demand vs provisioned recommendation; axis = predictable vs spiky throughput) + **retention timeline** (Stepper) | A spiky launch-day stream (on-demand) vs a steady known-rate stream (provisioned); 24h vs 7-day retention for replay |
| data-firehose-delivery | Amazon Data Firehose vs Kinesis Data Firehose, deliver streaming data to S3 | **DeliveryDiagram** (producers → Firehose stream → buffer (size/interval) → S3/Redshift/OpenSearch), "Firehose dropped the Kinesis name" note, destinations Tabs | Buffering clickstream to S3 every 5 min or 5 MB, whichever first |
| streams-vs-firehose | Kinesis Data Streams vs Data Firehose difference / batch vs streaming | **StreamSorter** (click-to-assign scenarios to Data Streams / Data Firehose / "a batch job" — adapt the `ServiceSorter`/`AnalyticsSorter` pattern, scoring unit-tested) + comparison table + "where to go next" | Custom real-time consumers with replay (Data Streams) vs hands-off load to S3 (Firehose) vs a nightly batch (neither) |

Step order (`order`): 1 what-is-amazon-kinesis, 2 streams-shards-and-records,
3 producers-and-consumers, 4 capacity-and-retention, 5 data-firehose-delivery,
6 streams-vs-firehose. (6 steps + overview, matching the other journeys.)

## New vs. reused components

| Component | Status | Notes |
|---|---|---|
| JourneyMap, Callout, KeyTerms, Figure, Tabs/TabPanel, Stepper, Diagram, ServiceNode, Arrow, StepLink, Term | **reuse** | no changes needed |
| StreamFlow | **new** | SVG: producers → stream → consumers; static, optional staged reveal via Stepper |
| ShardDiagram | **new** | SVG: stream = set of shards; record = seq# + partition key + blob; partition-key routing |
| FanOutDiagram | **new** | SVG: one stream, multiple independent consumers |
| CapacityPicker | **new** | pure "workload shape → on-demand vs provisioned" logic, unit-tested (mirror StorageClassMatrix pattern) |
| DeliveryDiagram | **new** | SVG: producers → Firehose stream → buffer → destinations (reuse Tabs for destinations) |
| StreamSorter | **new, adapt** | fork the `AnalyticsSorter`/`ServiceSorter` pattern (leave existing sorters untouched) with Data Streams / Data Firehose / batch buckets; scoring unit-tested |

Static diagrams (StreamFlow, ShardDiagram, FanOutDiagram, DeliveryDiagram) should be
composed **inline in MDX** from the existing `Diagram`/`ServiceNode`/`Arrow`/`Stepper`
kit — the pattern the S3 and Athena pages already use — rather than new component files.
Only the genuinely interactive pieces (**CapacityPicker**, **StreamSorter**) get new
`lib` + `script` + `.astro` + registration + unit tests. If any generalizes, promote it
to `site/src/components/kit/index.ts`.

## Task Breakdown
Commit locally after each task with Conventional Commits (`feat(kinesis): …`). Don't
push or deploy until the content is reviewed. Run `cd site && npm run verify` before
every commit. Adding a new service breaks the hardcoded dist tests —
`site/tests-dist/site.test.ts` holds (1) the exact built-page list (add the 7 kinesis
paths) and (2) a Pagefind `withBody` count (bump from 42 to 49 = 7 journeys × 7). Update
both in Task 1. (The unit `journey.test.ts` uses its own fixture and is unaffected.)

### Task 1: Register the journey and scaffold all pages
- Add `{ id: 'kinesis', name: 'Amazon Kinesis' }` to `SERVICES`.
- Update the hardcoded dist tests (page list + `withBody` 42 → 49).
- Create `journeys/kinesis/` with `index.mdx` (overview, no `order`) and six stub step
  `.mdx` files: correct `order`, `navTitle`, placeholder `description` (≤160 chars),
  `summary`, one real `sources` entry each, `lastVerified`. No body `#` h1 (the layout
  renders the frontmatter title as the h1 — a body `#` makes a duplicate and the dist
  "exactly one h1" test fails). Each stub: a Key terms section + one callout.
- Verify `npm run verify` is green; the journey routes end-to-end with placeholders.

### Task 2: what-is-amazon-kinesis + streams-shards-and-records (content + visuals)
- Cite the Kinesis Data Streams "What is" + "Terminology and concepts" pages. Nail the
  streaming-vs-batch framing and the record = seq# + partition key + blob (≤1 MB) model.
- Build **StreamFlow** and **ShardDiagram** inline.
- Cross-link forward to S3 (`<StepLink service="s3" step="what-is-amazon-s3">`) as a
  common streaming destination. Verify + Playwright/axe.

### Task 3: producers-and-consumers + capacity-and-retention (content + visuals)
- Cite the architecture/terminology pages: producers, consumers, multiple concurrent
  consumers, capacity modes, retention period (24h default → up to 365 days), put-to-get
  < 1s.
- Build **FanOutDiagram** inline and **CapacityPicker** (pure logic + data + script +
  `.astro` + register + unit test). Verify + Playwright/axe.

### Task 4: data-firehose-delivery (content + visuals)
- Cite the Amazon Data Firehose "What is" page. Pin the current facts: fully managed
  delivery, the destination list, buffer size/interval, optional transform, can read
  from a Kinesis data stream, Redshift-via-S3-COPY. Be explicit that it was **renamed
  from Kinesis Data Firehose**.
- Build **DeliveryDiagram** inline with destination Tabs. Verify + Playwright/axe.

### Task 5: streams-vs-firehose + overview/hub copy (content + visuals)
- Cite both Developer Guides for the Data Streams vs Data Firehose distinction and the
  batch-vs-streaming framing.
- Build **StreamSorter** by adapting the `AnalyticsSorter` pattern into a new component
  (leave existing sorters untouched); unit-test scoring. Add the comparison table and a
  "where to go next" section cross-linking **only** existing journeys (S3, Athena).
- Fill in the real `index.mdx` overview copy. Verify + full Playwright/axe.

### Task 6: Deploy
- No pipeline changes needed — `deploy.sh`, `.htaccess` and the `/aws-learn` guard cover
  any new journey. Run `./deploy.sh --build`, then `--dry-run`, then the live deploy
  **only after the user confirms** (production). Smoke-test the live pages via the origin
  (`--resolve www.studytrails.com:443:<origin IP>` with full browser headers) since
  Cloudflare 403s a bare curl. The existing sitemap index picks up the new pages.
- Demo: the Amazon Kinesis journey is live at
  `https://www.studytrails.com/aws-learn/kinesis/`.
