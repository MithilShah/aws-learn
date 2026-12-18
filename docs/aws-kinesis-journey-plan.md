# Implementation Plan: Amazon Kinesis Data Streams and Data Firehose Journey

## Problem statement

Add an **Amazon Kinesis Data Streams and Data Firehose** journey (`kinesis`) to
`studytrails.com/aws-sa-pro/`. It is #4 in `docs/sap-c03-roadmap.md` and covers SAP-C03 skill 1.1.1
(event-driven messaging with idempotency, ordering and delivery guarantees, where the guide names
"Amazon Kinesis with partition keys") and skill 1.1.3 (serverless data processing and analysis
pipelines, where the guide names Kinesis Data Streams, AWS Glue, Amazon Athena and AWS Lambda). The
exam guide was rechecked on 2026-12-17 and both skills read as they did when the roadmap was
written. Mechanics of adding a journey are in `README.md`; this file records only Kinesis-specific
decisions. Depth and format follow the SQS, SNS and EventBridge plans.

Running example: the same online store. Its website and mobile app send **clickstream events**
(page views, searches, add to cart) to a stream named `clickstream`, about 2,000 events per second
of 1 KB each, five times that on sale days. The partition key is the customer ID. Three consumers
read it: a recommendations service that needs each customer's events in order, a Lambda function
behind a live dashboard, and the data lake, fed through Firehose and queried with Athena.

`kinesis` is a retired beginner-journey id. It is free to reuse with no redirect cleanup, because
the old `/aws-learn/` folder was deleted and `site/public/.htaccess` has no redirect rules.

## Decisions that shape the journey

- **Data Streams is the anchor, Firehose gets one step.** Skill 1.1.1 is about partition keys,
  ordering and delivery, which are stream topics. Skill 1.1.3 is about pipelines, where Firehose,
  Lambda, Glue and Athena join in. Steps 1 to 5 are Kinesis Data Streams. Step 6 is Firehose and
  the pipeline patterns. Glue and Athena get their own journey (#9), so step 6 only shows where
  they attach.
- **Teach the current service, and flag what older material says.** The Developer Guide (read
  2026-12-17) describes features that most practice questions predate: On-demand Advantage mode and
  warm throughput, records up to 10 MiB, queues on a stream, the `AUTO` record distribution
  strategy, and managed data delivery to streaming tables and S3. Each one is taught where it
  changes a design decision, with a note that older material assumes shards, the KCL and Firehose.
- **Names.** Amazon Data Firehose (not Kinesis Data Firehose) and Amazon Managed Service for Apache
  Flink (not Kinesis Data Analytics). Step 1 has the family table.
- **Where AWS pages disagree, follow the Developer Guide.** The quotas page's `PutRecord` row and
  the `PutRecord` API page say a shard takes 10 MiB per second. The terminology page, the
  large-records page and the `PutRecords` API page say 1 MB per second, and the large-records page
  says that limit is unchanged. The journey uses 1 MB per second. The CloudWatch page says
  retention is "configurable up to 7 days"; the retention page says 8,760 hours, which the journey
  uses.
- **No new kit component.** A shard calculator was considered for step 3. The formula has two terms
  and a worked example covers it, so the page uses a table. Diagrams are composed inline.

## Facts that shape the content

Verified against the Kinesis Data Streams Developer Guide and API Reference, the Amazon Data
Firehose Developer Guide, the AWS Lambda Developer Guide, the Managed Service for Apache Flink
Developer Guide and the Kinesis Data Streams FAQ on 2026-12-17.

- **Stream, shard, record:** a stream is a set of shards. A record is a sequence number, a
  partition key (Unicode, up to 256 characters) and a data blob. Default maximum record size 1 MiB;
  a stream can be raised to 10 MiB (`UpdateMaxRecordSize`) for intermittent large records, which
  should stay under 2% of traffic. A shard takes 1 MB/s or 1,000 records/s of writes, and gives
  2 MB/s of reads over at most 5 `GetRecords` calls per second (10 MB or 10,000 records per call).
  Put-to-get delay is typically under 1 second. Data is replicated synchronously across three
  Availability Zones.
- **Partition keys:** MD5 maps the key to a 128-bit integer; each shard owns a hash key range.
  Same key, same shard, so order holds per partition key. `ExplicitHashKey` overrides the hash.
  `PutRecords` (500 records, 10 MiB per request) can partly fail with HTTP 200 and doesn't guarantee
  order; `PutRecord` with `SequenceNumberForOrdering` does for one client and key. Record
  distribution strategy: `USER_PARTITION_KEY` (default) or `AUTO` (on-demand only, ignores the key,
  for stateless workloads).
- **Capacity modes:** On-demand Standard starts at 4 MB/s write and 8 MB/s read, handles up to
  double the peak of the last 30 days, throttles when traffic more than doubles within 15 minutes,
  splits a shard above 500 KB/s, and scales to 10 GB/s write in us-east-1, us-west-2 and eu-west-1
  (200 MB/s elsewhere). 50 on-demand streams per account by default. It doesn't isolate a hot key.
  On-demand Advantage is an account-level setting per Region: warm throughput, no per-stream charge,
  rates at least 60% lower, 50 registered consumers, a commitment of 25 MiB/s ingest and 25 MiB/s
  retrieval, 24 hours minimum. Provisioned: `ceiling(max(write_KiB/1024, read_KiB/2048))` shards;
  `UpdateShardCount` at most 10 times per 24 hours, up to double or down to half, 10,000 shards per
  stream; account shard quota 20,000 in the three large Regions and 1,000 or 6,000 elsewhere. Mode
  switches: twice per 24 hours per stream.
- **Resharding:** pairwise split or merge. A parent shard goes `OPEN`, `CLOSED`, `EXPIRED` and keeps
  its records until they expire. Read parents before children to keep order; the KCL does this.
- **Consumers:** shared throughput (2 MB/s per shard shared by all, about 200 ms with one consumer,
  about 1,000 ms with five, pull) or enhanced fan-out (2 MB/s per shard per consumer, about 70 ms,
  push over HTTP/2). 20 registered consumers per stream, 50 with On-demand Advantage. KCL: leases
  and checkpoints in DynamoDB (three tables in KCL 3.x), one worker per shard, at least once,
  10-second default failover time. Lambda: batch size 100 (max 10,000), batching window up to
  5 minutes, 6 MB payload, parallelization factor 1 to 10 keeping order per partition key, tumbling
  windows up to 900 seconds with 1 MB of state per shard.
- **Queues:** on-demand streams only. `ReceiveQueueRecords` and `AcknowledgeQueueRecords`, 10 per
  call. At least once, no ordering. Visibility timeout 0 to 43,200 s (default 30), `MaxReceiveCount`
  1 to 1,000 (default 6), then a dead-letter record on the same queue that can be restored. No
  retention of its own. Counts as a registered consumer. 120,000 records in flight. Starting
  position fixed at creation. Powered by Amazon SQS, per the FAQ.
- **Duplicates and failures:** producer retries and consumer restarts both cause duplicates, so
  consumers must be idempotent. Lambda retries a failed batch until the records expire by default
  (`MaximumRetryAttempts` and `MaximumRecordAgeInSeconds` are -1), which blocks the shard. Fixes:
  retry limits, `BisectBatchOnFunctionError`, `ReportBatchItemFailures`, and an on-failure
  destination (SQS and SNS get metadata only; S3 gets the invocation record).
- **Retention and replay:** 24 hours by default, up to 8,760 hours. A decrease makes older records
  inaccessible almost at once. Alarm on `GetRecords.IteratorAgeMilliseconds`; past 50% of retention
  there is a risk of loss. Starting positions `TRIM_HORIZON`, `LATEST`, `AT_TIMESTAMP`.
- **Cross-account and security:** resource-based policy on a stream or a registered consumer.
  Sharing an encrypted stream needs a customer managed key. Interface VPC endpoints; queue
  operations have their own endpoint service.
- **Firehose:** sources Direct PUT, Kinesis Data Streams, Amazon MSK. Destinations S3, Redshift
  (through S3 and `COPY`), OpenSearch Service and Serverless, Splunk, Apache Iceberg Tables, HTTP
  endpoints and partners; Snowflake closes to new customers on 2027-01-14. Record up to 1,000 KiB.
  S3 buffer 1 to 128 MB (default 5) and 0 to 900 s (default 300), whichever comes first. Lambda
  transformation: synchronous, 6 MB, 5 minutes, three retries, failures to `processing-failed`.
  Format conversion from JSON to Parquet or ORC with a Glue Data Catalog schema. Dynamic
  partitioning with jq 1.6 or Lambda, 500 active partitions. At least once; duplicates possible
  except for S3, Iceberg and Snowflake. S3 retries: 24 hours for Direct PUT, the stream's retention
  for a stream source. With a stream source, Firehose reads from `LATEST`, shares the shard's read
  throughput, and disables its own put operations.
- **Managed data delivery (Kinesis):** on-demand only. To streaming tables (Iceberg on S3 Tables)
  or a general purpose bucket. Freshness 300 to 900 s, exactly once per shard, no transformation,
  append only, no backfill, same Region, doesn't use read throughput or consumer registrations.
- **Managed Service for Apache Flink:** stateful stream processing in Java, Scala, Python or SQL
  with checkpoints and automatic scaling.

## Page plan

| Step | Slug | Target search phrase | Visuals | Drill |
|---|---|---|---|---|
| Overview | `index.mdx` | amazon kinesis tutorial | none | none |
| 1 | `what-is-amazon-kinesis-data-streams` | what is kinesis data streams | Inline diagram: producers, a stream of three shards, three consumers. Family table, limits table | none |
| 2 | `kinesis-partition-keys-and-ordering` | kinesis partition key ordering | Inline Stepper: one record from key to hash to shard to consumer. Key choice table | `kinesis-partition-keys` |
| 3 | `kinesis-on-demand-vs-provisioned` | kinesis on-demand vs provisioned | Inline diagram: splitting a hot shard. Mode comparison table, worked shard calculation | `kinesis-capacity` |
| 4 | `kinesis-consumers-and-enhanced-fan-out` | kinesis enhanced fan-out vs shared | Inline diagram: shared throughput and enhanced fan-out. Consumer comparison table | `kinesis-consumers` |
| 5 | `kinesis-retries-duplicates-and-replay` | kinesis lambda retries poison record | Inline Stepper: a bad record blocks a shard, bisect, on-failure destination. Settings table | `kinesis-delivery` |
| 6 | `amazon-data-firehose-and-data-pipelines` | amazon data firehose vs kinesis data streams | Inline diagram: stream to Lambda and to Firehose, S3, Athena. Firehose vs managed delivery, service comparison | `kinesis-pipelines` |

No new kit components. Cross-links: the SQS, SNS and EventBridge step 6 pages link to the Kinesis
journey, and Kinesis step 6 links back to all three.

## Tasks

1. Register `kinesis` under Analytics, update the dist tests (28 pages) and the e2e search regex.
2. Steps 1-3 with drills. 3. Steps 4-6 with drills. 4. Overview, cross-links from the three earlier
journeys, roadmap and README status. 5. `npm run verify`, and screenshots of the new diagrams at
1280 and 390 pixels wide. Deploy only after the user confirms, with a dry run first.
