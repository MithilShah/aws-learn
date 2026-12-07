# Implementation Plan: Amazon SNS Journey

## Problem statement
Add an **Amazon SNS** journey to `studytrails.com/aws-sa-pro/`. It is #2 in
`docs/sap-c03-roadmap.md` and covers SAP-C03 skill 1.1.1 (event-driven messaging:
idempotency, ordering, delivery guarantees, with SNS named in the guide) and skill 5.3.4
(alerting). Mechanics of adding a journey are in `README.md`; this file records only
SNS-specific decisions. Depth and format follow `docs/aws-sqs-journey-plan.md`.

Running example: the same online store. An "order placed" event fans out to billing,
shipping and analytics, and an operations alarm pages the on-call.

## Facts that shape the content
Verified against the SNS Developer Guide and the AWS General Reference on 2026-12-07.

- **Message size:** default 256 KiB (262,144 bytes). Raise `MaximumMessageSize` up to 1 MiB.
  Above 256 KiB the topic allows only SQS, Lambda and Firehose subscriptions, max 100
  subscriptions. Beyond 1 MiB use the Extended Client Library (S3), up to 2 GB.
- **Limits:** standard topics 100,000 per account, FIFO topics 1,000. Subscriptions
  12,500,000 per topic (standard), 100 per FIFO topic. `PublishBatch` 10 entries.
  Filter policies 200 per topic, 10,000 per account. Email delivery 10 msg/s per
  subscription (hard).
- **Publish throughput per account (soft):** us-east-1 30,000 msg/s; us-west-2 and
  eu-west-1 9,000; a list of eight Regions 1,500 (standard) / 3,000 (FIFO); others 300 / 3,000.
- **FIFO topics:** deliver only to SQS queues (FIFO or standard). Customer-managed
  endpoints (HTTP/S, email, SMS, mobile push) error on subscribe. Lambda needs a queue in
  between. 300 msg/s per message group; per topic 3,000 msg/s or 20 MB/s when
  `FifoThroughputScope` is `Topic`. 5-minute deduplication; content-based dedup hashes the
  body only. A filter policy turns exactly-once into at-most-once. Archiving: 1 to 365 days,
  FIFO only. Group ID is passed to SQS FIFO queues, not to standard queues.
- **Filtering:** scope `MessageAttributes` (default) or `MessageBody`. Max 5 keys, 150
  value combinations, 256 KB policy. Case-sensitive. Changes take up to 15 minutes.
  Nested policies only with `MessageBody`. No filter policy means every message.
- **Retries:** AWS-managed endpoints (SQS, Lambda): 100,015 attempts over 23 days. Customer
  managed (SMTP, SMS, mobile push): 50 over 6 hours. Only HTTP/S allows a custom policy.
  Client-side errors aren't retried. HTTP/S retries 5xx and 429 only.
- **DLQ:** an SQS queue attached to the **subscription** by redrive policy, same account and
  Region, retention up to 14 days recommended. Alarm on `ApproximateNumberOfMessagesVisible`,
  not `NumberOfMessagesSent`. Encrypted DLQ needs a customer managed KMS key that allows SNS.
- **Security:** SSE with AWS KMS encrypts the body only, not metadata. Event sources such as
  CloudWatch, S3, and EventBridge need a customer managed key with their service principal.
  Interface VPC endpoint for publishing. Queue policy with `aws:SourceArn` for fan-out.

## Page plan

| Step | Slug | Visuals | Drill |
|---|---|---|---|
| Overview | `index.mdx` | none | none |
| 1 | `what-is-amazon-sns` | Inline diagram: publishers, topic, subscribers (A2A and A2P). Limits table | none |
| 2 | `fan-out-sns-to-sqs` | Inline Stepper: publish, copy per queue, one consumer offline. Queue policy, raw delivery | `sns-fanout` |
| 3 | `sns-message-filtering` | Inline Stepper: three subscriptions, one message. Constraints table | `sns-filtering` |
| 4 | `sns-fifo-topics` | Inline diagram: FIFO topic to FIFO and standard queues. Comparison table | `sns-fifo` |
| 5 | `sns-delivery-retries-and-dlq` | Inline Stepper: attempt, retry, DLQ, alarm. Retry-phase table | `sns-delivery` |
| 6 | `sns-design-patterns` | Comparison table SNS/SQS/EventBridge/Kinesis, security, alerting | `sns-design` |

No new kit components: every visual composes `Diagram`, `ServiceNode`, `Arrow` and `Stepper`.
Cross-link: SQS step 6's "Where to go next" links to the SNS journey.

## Tasks
1. Register `sns`, update dist tests (14 pages), scaffold. 2. Steps 1-3 with drills.
3. Steps 4-6 with drills. 4. Overview, SQS cross-link, roadmap status. 5. `npm run verify`.
Deploy only after the user confirms, with a dry run first.
