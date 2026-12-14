# Implementation Plan: Amazon EventBridge Journey

## Problem statement
Add an **Amazon EventBridge** journey to `studytrails.com/aws-sa-pro/`. It is #3 in
`docs/sap-c03-roadmap.md` and covers SAP-C03 skill 1.1.1 (event-driven messaging, with
EventBridge named first in the guide's examples), skill 1.1.5 (cross-account and cross-Region
event routing with event buses and event forwarding) and skill 5.4.1 (health monitoring and
operational responses, with EventBridge named in the guide). Mechanics of adding a journey are in
`README.md`; this file records only EventBridge-specific decisions. Depth and format follow
`docs/aws-sqs-journey-plan.md` and `docs/aws-sns-journey-plan.md`.

Running example: the same online store. A platform team runs an `orders` bus that checkout
publishes to. Fulfillment, billing and analytics live in their own accounts, and an operations
account reacts to alarms and AWS Health events.

## The decision that shapes the journey: two bus products
The EventBridge User Guide now describes two event buses (read 2026-12-13):

- **Custom Event Bus - Classic** and the **default bus**: rules with up to five targets each, no
  retention (archives instead), no ordering, cross-account by bus resource policy and forwarding.
  AWS service events land on the default bus.
- **Custom Event Bus** (ARN `event-busv2`, CLI `aws eventsv2`): consumers create **subscribers**
  (one target each), the bus retains events 1 to 365 days, FIFO subscribers order within an event
  group, publish-time deduplication, sharing through AWS RAM. AWS says to start new applications
  here.

The journey teaches both, because the exam guide predates the new bus in most question banks and
AWS service events still route through Classic machinery (event sources create a managed rule on
the Classic bus). Each step states which bus a fact applies to. Step 1 has the comparison table.

## Facts that shape the content
Verified against the EventBridge User Guide, the EventBridge API Reference, the EventBridge
Scheduler User Guide, the AWS Health User Guide and the CloudWatch User Guide on 2026-12-13.

- **Classic quotas:** 100 buses per account (adjustable), 300 rules per bus (100 in af-south-1
  and eu-south-1), **5 targets per rule (hard)**, event pattern 2,048 characters, 30 wildcard rules
  per bus (hard). PutEvents TPS: us-east-1, us-west-2, eu-west-1 10,000; others down to 400.
  Invocations: 18,750 in those three Regions, 750 elsewhere minimum; throttled invocations are
  delayed, not dropped. Bus policy 10,240 characters.
- **Custom Event Bus quotas:** 5 buses per account (adjustable), 10,000 subscribers per bus,
  500,000 events/s per bus (hard), 1,500 per event group per second counting events plus KB (hard),
  retention 1 to 365 days (default 1), dedup window 300 s, 100 entries per publish request,
  1 MB per request, 3 filters (one per scope) in 4,096 bytes, 24 filter changes per rolling 24 h,
  5 subscribers replaying at once per bus.
- **Event size:** PutEvents total entry size under 1 MB (API Reference; raised from 256 KB).
- **Patterns:** keys AND, values OR, `$or` across fields (max 1,000 combinations). Operators:
  prefix, suffix, anything-but, equals-ignore-case, numeric, cidr, exists, wildcard. Wildcards
  only on Classic rules (not Pipes, not subscriber filters). A duplicated key keeps the last.
  Subscriber scopes: `DATA`, `METADATA` (exact only), `SYSTEM_METADATA`. Match `aws:Source` to
  prove an AWS origin; `source` in the data can be written by anyone.
- **Transformation:** Classic input transformer, up to 100 variables. Custom bus: `RAW`,
  `WITH_METADATA` or `JSONATA`.
- **Retries:** Classic target default **24 hours and 185 attempts**, exponential backoff with
  jitter. Subscriber default **300 seconds and 5 attempts** (max 86,400 s, 185). Classic sends
  permission, missing-resource and DNS errors straight to the DLQ without retrying. Classic DLQ:
  standard SQS only, same Region as the rule. Subscriber DLQ holds a record (not the event);
  redrive by a new subscriber with `POINT_IN_TIME` and a `SYSTEM_METADATA` filter on event IDs;
  FIFO subscriber should use a FIFO DLQ. Event source DLQ: standard queue only.
- **Archive/replay (Classic):** archive with pattern and retention (default indefinite), replay
  only to the source bus, wait 10 minutes before replaying, replays not in order (one-minute
  intervals), 10 concurrent replays, `replay-name` field marks replayed events.
- **Ordering and dedup (Custom bus):** FIFO subscriber orders within `EventGroupId`; a failed call
  holds up every group of that subscriber; Lambda needs `REQUEST_RESPONSE` for order. Dedup by
  `CONTENT_BASED` (Data plus Metadata) or `DeduplicationId`, 5 minutes, scoped to account and
  group. Suppressed duplicates return `DEDUPLICATED`. Gives exactly-once ingestion.
- **Delivery level:** AWS services send to EventBridge as best effort or durable (at least once).
  CloudWatch guarantees alarm state change events. AWS Health delivers at least once.
- **Cross-account (Classic):** receiver bus policy (account, org ID); sender rule targets the bus
  ARN; IAM role required for new cross-account bus targets since 2023-03-02; sender pays; events
  don't go on to a third account or a third bus (`THIRD_ACCOUNT_HOP_DETECTED`); add `account` to
  every rule when accepting from many accounts; `*` in `account` never matches.
- **Cross-Region:** Classic rule can target a Classic bus in another Region; it can't target a
  Custom Event Bus in another Region. A subscriber can target a bus in another Region, same account
  only. Subscriber targets must be in the subscriber's account; cross-account on the Custom bus is
  by RAM sharing (four managed permissions), same Region.
- **Global endpoints:** Route 53 health check, failover of **custom events only** to a secondary
  Region, same-named bus in both, RTO/RPO 360 s (max 420 s), replication recommended (needed for
  automatic recovery), reject `event-busv2` ARNs. No additional charge; replication billed.
- **Operations (5.4.1):** CloudWatch Alarm State Change events; AWS Health events per Region with
  backups to us-west-2 (us-east-1 for us-west-2), global events in us-east-1, organizational view
  to management or delegated admin, dedupe on `communicationId`. Service Quotas alarms. Classic
  targets include SSM Automation and Run Command; Custom bus uses universal targets.
- **Pipes:** one source (DynamoDB stream, Kinesis, MQ, MSK, SQS, Kafka) to one target, filter,
  enrichment (Lambda, Express Step Functions, API Gateway, API destination), order kept, 6 MB
  enrichment response, pay only for events that pass the filter.
- **Scheduler:** 10,000,000 schedules per Region, at-least-once, flexible time windows, retries
  0 to 185 / 60 to 86,400 s, standard SQS DLQ, time zones, 256 KB input.
- **API destinations:** 5-second timeout, retries 401, 407, 409, 429, 5xx; 300 invocations/s per
  destination (adjustable); connection credentials in Secrets Manager.

## Page plan

| Step | Slug | Visuals | Drill |
|---|---|---|---|
| Overview | `index.mdx` | none | none |
| 1 | `what-is-amazon-eventbridge` | Inline diagram: sources, bus, rules and subscribers, targets. Two-bus comparison table, limits | none |
| 2 | `eventbridge-event-patterns` | Inline Stepper: one event against three patterns. Operator table, scopes table | `eventbridge-patterns` |
| 3 | `eventbridge-retries-dlq-and-replay` | Inline Stepper: attempt, retries, DLQ, replay. Defaults table | `eventbridge-delivery` |
| 4 | `eventbridge-ordering-and-deduplication` | Inline diagram: event groups to a FIFO subscriber. Comparison table | `eventbridge-ordering` |
| 5 | `eventbridge-cross-account-and-cross-region` | Inline diagram: accounts and Regions. Classic vs Custom bus table, global endpoints | `eventbridge-cross-account` |
| 6 | `eventbridge-design-patterns` | Inline diagram: alarm or Health event to automated response. Bus vs Pipes vs Scheduler, service comparison | `eventbridge-design` |

No new kit components. Cross-links: SNS step 6 and SQS step 6 "Where to go next" link to the
EventBridge journey.

## Tasks
1. Register `eventbridge`, update dist tests (21 pages) and the e2e search regex, scaffold.
2. Steps 1-3 with drills. 3. Steps 4-6 with drills. 4. Overview, SQS and SNS cross-links, roadmap
and README status. 5. `npm run verify`. Deploy only after the user confirms, with a dry run first.
