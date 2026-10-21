# Implementation Plan: Amazon Athena Journey

## Problem Statement
Add a beginner learning journey — **Amazon Athena** — to the existing site at
`studytrails.com/aws-learn/`. Same shape as the AWS Config and Amazon S3 journeys:
SEO-friendly, documentation-backed static pages with accessible interactive visuals,
each page working on its own for readers arriving from search. Athena is the natural
analytics follow-on to the S3 journey — it queries data that already lives in S3 — so
this journey leans on, and cross-links to, the S3 journey.

## Scope note: this plan vs. the README
The **mechanics** of adding a journey (register the service in
`site/src/data/services.ts`, folder/file layout, frontmatter schema, accuracy rules,
the visual kit, `npm run verify`, commit and deploy) are already documented in
**`README.md` → "Adding a new service journey"** and are **not repeated here**. Follow
the README for all of that.

This plan only records the **Athena-specific decisions** the README can't make for you:
which steps exist, which official docs anchor each one, which facts shape the content,
and which visuals each step gets (reused vs. new). Read the README first, then use this
file as the content/design brief.

## Requirements
- URLs: `/aws-learn/` (hub) → `/aws-learn/athena/` (overview) →
  `/aws-learn/athena/<step>/`. Prev/next and saved progress come for free from the
  existing routing.
- Audience: beginners, no AWS account needed to follow along. Assumes only light SQL
  familiarity; the journey explains the Athena-specific ideas, not SQL itself.
- Accuracy: check every claim against official AWS sources only — the Amazon Athena
  User Guide (`docs.aws.amazon.com/athena/...`) and the Athena product/FAQ pages on
  `aws.amazon.com`. Each page lists its `sources` and a `lastVerified` date. The schema
  rejects non-AWS source URLs.
- Visuals: custom SVG in the site's existing color tokens, with text labels. No AWS
  icons. Every figure has a caption and a text description; controls are
  keyboard-operable; animations respect reduced-motion; state is shown as text, not
  color alone.
- Each page uses its own concrete example and stands alone for search arrivals.
- Reuse the existing stack, layouts and visual kit. Register `athena` in
  `site/src/data/services.ts` **after `s3`** (storage/analytics-adjacent, so the flat
  list tells a loose story). It must sit next to a real `journeys/athena/` folder.

### Deferred: hub sections
The hub (`site/src/pages/index.astro`) currently renders a single flat list of journey
cards from the flat `SERVICES` array. We are **not** introducing category sections
(Storage / Networking / Analytics / Governance) as part of this journey: one analytics
journey doesn't make a category, and sectioning touches `services.ts`, the hub
template, the content layer and the hardcoded tests — all orthogonal to the Athena
content. Revisit sectioning as its own dedicated change once there are ~3 analytics
journeys (e.g. Glue, Athena, Redshift, QuickSight), at which point the existing
Networking cluster (VPC, Transit Gateway, PrivateLink) also justifies a group. Likely
shape: add an optional `category` field to the `Service` interface and group by it in
the hub, preserving array order within each section.

## Background

### What already exists (reuse, don't rebuild)
- Routing, sidebar + scroll-spy, Pagefind search, progress (localStorage
  `st-aws:<service>`), breadcrumbs, prev/next, SEO head + JSON-LD, per-page share
  images, sitemap, 404, deploy pipeline — all service-agnostic. Adding `athena`
  content flows through them with no site-code changes beyond the registry entry and
  any **new** visual components.
- **Reusable visual kit** (injected into MDX without imports, see
  `site/src/components/kit/index.ts`): `Callout`, `KeyTerms`, `Figure`, `Tabs` /
  `TabPanel`, `Stepper`, `Diagram`, `ServiceNode`, `Arrow`, `StepLink`, `Term`. These
  carry straight over to Athena.
- **Cross-journey links:** `StepLink` takes a `service` prop as well as `step`, so the
  Athena pages can link into the S3 journey (e.g. S3 as the data store) and a closing
  "where to go next" section can point at future analytics journeys (Glue, Redshift,
  QuickSight) **once those exist** — do not add cross-links to journeys that aren't
  built yet, because the dist test "only links to files that exist" will fail.
- **Service-specific kit from Config/S3 that does NOT fit Athena**: `RuleSimulator`,
  `CompliancePill`, `ServiceSorter`, `StorageClassMatrix`, etc. Don't force these on
  Athena; build Athena-specific visuals (listed per step below), following the same
  accessibility pattern (pure logic unit-tested, keyboard support, aria-live caption,
  reduced-motion).

### Facts from the docs that shape the content
Verify each against the Athena User Guide at build time; this is the intended backbone,
not a substitute for fetching the pages.
- Athena is an **interactive query service**: you analyze data **directly in Amazon S3
  using standard SQL**. You point Athena at data in S3 and query it in place — there is
  **no loading or ETL into Athena first**.
- Athena is **serverless**: no infrastructure to set up or manage, and you **pay only
  for the queries you run** (priced on data scanned). Athena **scales automatically**,
  running queries in parallel.
- Athena uses a **schema-on-read** model: creating a table just **describes the schema
  and the S3 `LOCATION`** of the data for read-time querying. **Athena does not modify
  your data in S3.** The schema is stored in the **AWS Glue Data Catalog**.
- Because the data isn't stored with the schema, an Athena "database" and "table" mean
  something different from a traditional relational database — they are metadata that
  points at files in S3.
- Tables are **EXTERNAL** (except Iceberg tables): dropping a table removes only the
  **metadata**; the **data stays in S3**.
- Athena queries data **in place** and supports unstructured, semi-structured and
  structured data — **CSV, JSON**, and columnar formats such as **Apache Parquet** and
  **Apache ORC**.
- **Performance/cost levers for beginners:** because you pay per data scanned,
  **partitioning** the data and using **columnar formats (Parquet/ORC)** reduce the
  bytes scanned, which makes queries faster and cheaper. Unpartitioned queries over
  buckets with many objects can hit S3 request-rate limits.
- Athena integrates with the **AWS Glue Data Catalog** (central, persistent metadata
  store, shared across the account and with Glue ETL) and with BI/visualization
  (Amazon QuickSight) and SQL clients via **JDBC/ODBC** drivers.
- Athena also offers **Apache Spark** (PySpark) via notebooks for non-SQL analytics —
  mention briefly as "beyond SQL," keep the journey focused on Athena SQL.
- The two canonical beginner "which do I use?" confusions:
  **Athena vs Redshift vs EMR** (query-in-place vs data warehouse vs managed big-data
  clusters), and the mental shift from a **traditional database (schema-on-write, data
  loaded in)** to **Athena (schema-on-read, data stays in S3)**.

### Page plan (examples per page, taken from the docs)

| Step | Target search phrase | Visuals | Example |
|---|---|---|---|
| Overview (`index.mdx`) | Amazon Athena tutorial for beginners | JourneyMap (reused) with progress ticks | — |
| what-is-amazon-athena | What is Amazon Athena | **QueryInPlaceDiagram** (S3 data ← Athena SQL, "nothing moves"), serverless/pay-per-query callout, use-case tabs | Running a quick SQL query over web-access logs sitting in S3 |
| how-athena-queries-s3 | How Athena queries data in S3 | **ScanFlow** (SQL → engine scans matching S3 objects → results), schema-on-read callout | A `SELECT ... WHERE status = 500` over log files, returning rows in seconds |
| tables-and-the-data-catalog | Athena tables and AWS Glue Data Catalog | **CatalogAnatomy** (database → table → columns + `LOCATION` pointing at an S3 prefix; "table = metadata, not data"), EXTERNAL-table callout (drop table keeps data) | `CREATE EXTERNAL TABLE logs (...) LOCATION 's3://.../logs/'` describing CSV files |
| partitioning-and-formats | Athena partitioning and columnar formats (Parquet) | **ScanCostExplorer** (interactive: toggle partitioning + CSV↔Parquet → see bytes scanned / relative cost drop), partition-prune animation | A year of logs: full scan vs `WHERE dt='2026-01-01'` on a partitioned Parquet table |
| query-results-and-cost | Athena pricing, data scanned and query results | **CostMeter** (pure "bytes scanned → relative cost" logic, unit-tested), results-location/workgroup callout | Why `SELECT *` costs more than selecting three columns on columnar data |
| athena-vs-redshift-vs-emr | Athena vs Redshift vs EMR difference | **AnalyticsSorter** (click-to-assign workloads to Athena / Redshift / EMR — adapt the `ServiceSorter` pattern, scoring unit-tested) + comparison table + "where to go next" | Ad-hoc log query (Athena) vs a BI warehouse (Redshift) vs custom Spark jobs (EMR) |

Step order (frontmatter `order`): 1 what-is-amazon-athena, 2 how-athena-queries-s3,
3 tables-and-the-data-catalog, 4 partitioning-and-formats, 5 query-results-and-cost,
6 athena-vs-redshift-vs-emr. (6 steps + overview, mirroring Config and S3.)

## New vs. reused components

| Component | Status | Notes |
|---|---|---|
| JourneyMap, Callout, KeyTerms, Figure, Tabs/TabPanel, Stepper, Diagram, ServiceNode, Arrow, StepLink, Term | **reuse** | no changes needed |
| QueryInPlaceDiagram | **new** | SVG: S3 data stays put, Athena reads it; static + optional labels |
| ScanFlow | **new** | Stepper- or Diagram-based "SQL → scan objects → results" walk-through |
| CatalogAnatomy | **new** | SVG: database → table → columns + `LOCATION`; "metadata, not data" |
| ScanCostExplorer | **new** | pure bytes-scanned logic (partition prune + columnar) unit-tested |
| CostMeter | **folded into ScanCostExplorer** | the cost logic lives in `lib/scan-cost.ts` (unit-tested) and ScanCostExplorer already demonstrates relative cost interactively; the results-and-cost page reuses that logic via a worked table rather than a second near-duplicate slider |
| AnalyticsSorter | **new, adapt** | fork the `ServiceSorter` pattern (don't modify the Config/S3 ones) with Athena/Redshift/EMR buckets; scoring unit-tested |

If any new component generalizes (e.g. CatalogAnatomy for future Glue/Redshift
journeys), promote it to `site/src/components/kit/index.ts`; otherwise keep it local to
the Athena pages.

## Task Breakdown
Commit locally after each task with Conventional Commits (`feat(athena): …`). Don't push
or deploy until the content is reviewed. Run `cd site && npm run verify` before every
commit — it catches ordering gaps, >160-char descriptions, non-AWS source URLs, missing
h1, broken links, etc. Note: adding a new service breaks the hardcoded service/registry
tests; update those alongside Task 1 (see the `journey-add-test-updates` note).

### Task 1: Register the journey and scaffold all pages
- Add `{ id: 'athena', name: 'Amazon Athena' }` to `SERVICES`.
- Update the hardcoded service-count / service-list tests that the new entry breaks so
  `npm run verify` can go green.
- Create `journeys/athena/` with `index.mdx` (overview, no `order`) and six stub step
  `.mdx` files with correct `order`, `navTitle`, placeholder `description`
  (<=160 chars), `summary`, one real `sources` entry each, and `lastVerified`.
- Each stub has a single `# h1` and a Key terms + one callout placeholder so the
  structure checks pass.
- Verify: `npm run verify` is green; `/aws-learn/athena/` and all six steps route and
  link in order via sidebar, breadcrumbs and prev/next.

### Task 2: what-is-amazon-athena + how-athena-queries-s3 (content + visuals)
- Cite the "What is Amazon Athena?", "When should I use Athena?" and querying pages.
  Nail the three headline ideas: query-in-place over S3, serverless + pay-per-query,
  schema-on-read.
- Build **QueryInPlaceDiagram** and **ScanFlow** (unit-test any step/scan logic).
- Cross-link to the S3 journey for where the data lives
  (`<StepLink service="s3" step="what-is-amazon-s3">`).
- Verify + Playwright/axe on both pages. With JS disabled, the core text must remain.

### Task 3: tables-and-the-data-catalog + partitioning-and-formats (content + visuals)
- Cite "Create tables in Athena" (EXTERNAL tables, schema-on-read, Glue Data Catalog,
  data stays in S3 on drop) and the partitioning / columnar-format guidance.
- Build **CatalogAnatomy** and **ScanCostExplorer** (pure partition-prune + columnar
  bytes-scanned logic, unit-tested).
- Verify + Playwright/axe. Demo: toggling partitioning/Parquet visibly drops bytes
  scanned.

### Task 4: query-results-and-cost (content + visuals)
- Cite Athena pricing/data-scanned guidance, query results location and workgroups.
  Keep cost framing relative (bytes scanned), not dollar figures (pricing changes).
- Build **CostMeter** (or fold into ScanCostExplorer). Show cost as text + bar, not
  color alone.
- Verify + Playwright/axe.

### Task 5: athena-vs-redshift-vs-emr + overview/hub copy (content + visuals)
- Cite the "When should I use Athena?" comparison (Athena vs Redshift vs EMR).
- Build **AnalyticsSorter** by adapting the `ServiceSorter` pattern into a new component
  (leave Config/S3 ones untouched); unit-test the scoring. Add the comparison table and
  a "where to go next" section — cross-link S3 now; add Glue/Redshift/QuickSight links
  only once those journeys exist.
- Fill in the real `index.mdx` overview copy (six-step summary, like S3's).
- Verify + full Playwright/axe. Demo: the whole Athena journey reads end to end and the
  hub lists it alongside the others.

### Task 6: Deploy
- No pipeline changes needed — `deploy.sh`, `.htaccess` and the `/aws-learn` guard
  already cover any new journey. Run `./deploy.sh --build`, then `--dry-run`, then the
  live deploy **only after the user confirms** (production).
- Nothing new for Search Console: the existing sitemap index picks up the new pages.
- Demo: the Amazon Athena journey is live at
  `https://www.studytrails.com/aws-learn/athena/`.
