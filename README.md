# AWS Solutions Architect Professional Certification Study Guide

A free study guide for the [AWS Certified Solutions Architect - Professional
(SAP-C03)](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03.html)
exam, published at **https://www.studytrails.com/aws-sa-pro/**. It's a set of
journeys, one per AWS service, built in the order of the exam guide. Every fact
is checked against official AWS documentation, and each page cites its sources.

The site is a static [Astro](https://astro.build) build served from a real
`/aws-sa-pro/` folder next to the WordPress site on Bluehost.

## Journeys

| Journey | Exam guide skills | Status |
|---|---|---|
| Amazon SQS (`sqs`) | 1.1.1 event-driven messaging; also 1.1.9, 1.1.13 | Live |
| Amazon SNS (`sns`) | 1.1.1 event-driven messaging; also 5.3.4 | Live |
| Amazon EventBridge (`eventbridge`) | 1.1.1 event-driven messaging, 1.1.5 cross-account and cross-Region routing; also 5.4.1 | Live |
| Amazon Kinesis Data Streams and Data Firehose (`kinesis`) | 1.1.1 event-driven messaging (partition keys), 1.1.3 serverless data pipelines | Live |

The full plan, 59 journeys in build order with every exam skill mapped to one,
is in [`docs/sap-c03-roadmap.md`](docs/sap-c03-roadmap.md). Next up are AWS
Lambda and Amazon DynamoDB.

The first-generation beginner journeys (Config, S3, Athena, Kinesis, Transit
Gateway, PrivateLink, VPC) were retired for the rebuild. Their old `/aws-learn/`
folder has been deleted from the server, and their content remains in git history
before commit `4dfa3e5`. Their ids are free to reuse.

## Layout

```
AWS_Services/
  deploy.sh                 # build, verify and rsync dist/ to Bluehost
  deploy.config.example     # copy to deploy.config (gitignored) and fill in
  docs/                     # one plan per journey (docs/aws-<id>-journey-plan.md)
  journeys/<service>/*.mdx  # the content you edit
  site/                     # the Astro project (don't edit dist/)
```

Journey content lives in `journeys/`, *outside* the Astro project, so writing a
page never means touching site code:

```
journeys/<service>/index.mdx      ->  /aws-sa-pro/<service>/           (overview)
journeys/<service>/<step>.mdx     ->  /aws-sa-pro/<service>/<step>/    (a step)
```

The site's name, short name, hub description and journey level are constants in
`site/src/data/site.ts`. The base path `/aws-sa-pro` is set once in
`site/astro.config.mjs`. Build every URL with the helpers in `site/src/lib/urls.ts`
and never hardcode it.

## Working on the site

All commands run from `site/`:

```bash
cd site
npm install        # one time (Node >= 22.12; mise provides a suitable version)
npm run dev        # local dev server
npm run build      # produce dist/ (also runs Pagefind indexing)
npm run verify     # the full gate: unit tests, type check, e2e, build, dist checks
```

Narrower checks: `npm test` (unit), `npm run check` (types), `npm run test:dist`
(SEO/structure over the built `dist/`), `npm run test:e2e` (Playwright + axe).

> **If every e2e test fails in a few milliseconds** with Chromium errors such as
> `GLIBCXX_3.4.29 not found`: the mise Node wrapper sets `LD_LIBRARY_PATH` to its
> own old `libstdc++`, and Chromium inherits it. Clear it inside Node:
>
> ```bash
> echo 'delete process.env.LD_LIBRARY_PATH;' > /tmp/strip-ld.cjs
> NODE_OPTIONS="--require /tmp/strip-ld.cjs" npm run verify
> ```

## How a journey is written

Each journey is an overview plus six steps, at SA Pro depth:

- **Exact numbers and trade-offs.** Quotas, defaults and limits are stated
  precisely, with their source, because exam options hinge on them. Where AWS
  pages disagree, the page says which one it follows and why.
- **An exam angle.** Each step ends with `<Callout type="exam">`: the design
  decision the exam tests on the topic, and the usual wrong answer.
- **Practice scenarios.** `<ScenarioDrill drill="…" />` shows original
  exam-style questions. Every option, right or wrong, has an explanation, and
  each question has exactly one defensible answer. Question sets live in
  `site/src/lib/drills/` and are registered in `site/src/lib/drills/index.ts`.
  The build and the unit tests reject malformed drills.
- **Standalone pages.** Each page works on its own for readers arriving from
  search, uses one running example, and has a **Key terms** section.

The plan for a journey (`docs/aws-<id>-journey-plan.md`) records only its design
decisions: the exam skills covered, the page list with target search phrases,
the visuals, the facts from the docs, and the task breakdown. The mechanics are
below. `docs/aws-sqs-journey-plan.md` is the model.

## Adding a new service journey

Say you're adding **Amazon SNS** (`sns`). The build cross-checks the service
registry against the `journeys/` folders, so these steps go together.

1. **Register the service.** Add an entry to `site/src/data/services.ts`, in the
   order the hub should list it. `category` is required and must be one of the
   `CATEGORIES` in the same file. Extend that list for a new hub section; empty
   sections are hidden.

   ```ts
   export const SERVICES: readonly Service[] = [
     { id: 'sqs', name: 'Amazon SQS', category: 'Application Integration' },
     { id: 'sns', name: 'Amazon SNS', category: 'Application Integration' },   // id = URL segment and folder name
   ];
   ```

   The build fails if a service here has no `journeys/<id>/` folder, or a folder
   exists with no entry here.

2. **Create the content folder** `journeys/sns/` with:
   - `index.mdx`: the overview (no `order`).
   - one `*.mdx` per step, each with an `order` of 1, 2, 3, … (no gaps or
     duplicates; `site/src/lib/journey.ts` enforces this).

3. **Write the frontmatter** on every page. Schema in
   `site/src/lib/schema.ts`:

   ```yaml
   ---
   title: "What Is Amazon SNS? Topics and Fan-Out Explained"  # page <h1> and <title>, <= 56 characters
   navTitle: "What is Amazon SNS?"                            # sidebar / breadcrumb label
   description: "…"                                           # <= 160 characters
   summary: "…"                                               # shown in step lists / hub
   order: 1                                                   # steps only; omit on index.mdx
   sources:                                                   # at least one; see below
     - title: "What is Amazon SNS?"
       url: https://docs.aws.amazon.com/sns/latest/dg/welcome.html
   lastVerified: 2026-12-01                                   # YYYY-MM-DD
   ---
   ```

   The title limit is 56 characters because the layout appends
   " · StudyTrails" and the build caps a page `<title>` at 70.

   **Accuracy rules:** check every claim against official AWS docs only.
   `sources` URLs must be `https` on `docs.aws.amazon.com` or `aws.amazon.com`;
   the schema rejects anything else. Set `lastVerified` to the date you checked.

4. **Write the body** in MDX, with no top-level `#` heading (the layout renders
   the title as the page's only h1). Kit components are injected automatically, so
   use them without importing: `Callout`, `KeyTerms`/`Term`, `Figure`, `Tabs`,
   `Stepper`, `Diagram`/`ServiceNode`/`Arrow`, `StepLink`, `ScenarioDrill`,
   `VisibilityTimeline` and `BacklogCalculator`. See `journeys/sqs/*.mdx` and
   the gallery at `site/src/kit/components.mdx`.
   - Compose static diagrams inline from `Diagram`, `ServiceNode`, `Arrow` and
     `Stepper`. Build a new component only for something interactive: pure
     logic in `src/lib/`, a script in `src/scripts/`, the `.astro` component
     with a no-JavaScript fallback, registration in `src/components/kit/index.ts`,
     a unit test, a gallery demo and e2e tests.
   - `StepLink service="…"` can link to another journey, but only to pages that
     exist. The build's link check fails otherwise.

5. **Update the hardcoded dist test.** `site/tests-dist/site.test.ts` lists
   every built page and counts the pages Pagefind indexes (journeys × 7). Add
   the new paths and raise the count (7 → 14 for the second journey).

6. **Build and verify:**

   ```bash
   cd site && npm run verify
   ```

   This catches ordering mistakes, long titles and descriptions, non-AWS source
   URLs, a duplicate h1, broken internal links, accessibility violations and
   more. It can't catch layout problems, so screenshot new visuals at desktop
   and phone widths, for example with a Playwright script against
   `npx astro preview`.

7. **Commit** locally with a Conventional Commit, e.g.
   `feat(sns): write steps 1-2`. Don't push or deploy until the content is
   reviewed.

## Deploying

See `deploy.sh` for usage. In short, from the repo root:

```bash
cp deploy.config.example deploy.config   # one time; fill in SSH + REMOTE_PATH
./deploy.sh --build                      # test + build + verify, no upload
./deploy.sh --dry-run                    # show what would upload or be deleted
./deploy.sh                              # test + build + verify + upload
```

Safety notes:

- `deploy.sh` runs the unit tests, the type check and the dist/SEO checks
  **before** any upload, and aborts on failure.
- rsync uses `--delete`, so `deploy.sh` **refuses to run unless `REMOTE_PATH`
  ends in `/aws-sa-pro`**. This stops it from ever mirroring over the WordPress
  site at `public_html/`.
- Every build changes file timestamps, so a dry run lists every file. Judge it
  by its `deleting` lines.
- Deploying touches the production site. Only run the live upload after the
  content is reviewed.

About the hosting:

- `site/public/.htaccess` serves the site's own 404 page, disables directory
  listings and sets cache headers. It also turns on `RewriteEngine` (with no
  rules) so WordPress's rewrite rules in `public_html/.htaccess` don't apply in
  this folder. Without that, WordPress answers every missing URL with its own
  404 page.
- The folder is `/aws-sa-pro` and not `/aws` because a WordPress post already
  redirects `/aws`.
- Cloudflare is in front of the site. A bare `curl` gets a 403 challenge, so
  smoke-test against the origin with
  `--resolve www.studytrails.com:443:<origin IP>`, a browser `User-Agent`, and
  `Accept` and `Accept-Language` headers. If the public URLs show stale pages
  after a deploy, purge the Cloudflare cache.

After the first deploy, submit `https://www.studytrails.com/aws-sa-pro/sitemap-index.xml`
in Google Search Console (`robots.txt` belongs to WordPress).
