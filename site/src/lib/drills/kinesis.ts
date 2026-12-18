/**
 * Practice scenarios for the Amazon Kinesis journey. Original questions
 * written from the Kinesis Data Streams Developer Guide and API Reference,
 * the Amazon Data Firehose Developer Guide and the AWS Lambda Developer Guide
 * (verified 2026-12-17): partition keys and ordering, capacity modes and
 * resharding, consumers and enhanced fan-out, retries, duplicates and replay,
 * and Firehose and serverless data pipelines.
 */
import type { Drill } from '../scenario-drill';

export const kinesisPartitionKeys: Drill = {
  id: 'kinesis-partition-keys',
  questions: [
    {
      id: 'order-per-customer',
      prompt:
        'The store\u2019s recommendations service reads a Kinesis data stream of click events and must process each customer\u2019s events in the order they happened. The stream has 12 shards and receives 3,000 events per second. Which design gives that order?',
      options: [
        {
          id: 'random-key',
          text: 'Use a random UUID as the partition key, and have the consumer sort records by sequence number.',
          explanation:
            'Random keys scatter one customer\u2019s events across shards. Sequence numbers give a position within one shard, so they can\u2019t order records that sit in different shards.',
        },
        {
          id: 'customer-key',
          text: 'Use the customer ID as the partition key.',
          explanation:
            'Records with the same partition key always go to the same shard, and a shard is read in the order it was written. With many customers, the load still spreads across all 12 shards.',
        },
        {
          id: 'event-type-key',
          text: 'Use the event type (view, search, add to cart) as the partition key.',
          explanation:
            'This orders records per event type, not per customer, and three values can use at most three of the 12 shards, which then overload.',
        },
        {
          id: 'one-shard',
          text: 'Reduce the stream to one shard so that every record is in one sequence.',
          explanation:
            'One shard accepts 1,000 records or 1 MB per second. At 3,000 events per second, two thirds of the writes would be throttled. The requirement is order per customer, which doesn\u2019t need a global order.',
        },
      ],
      answer: 'customer-key',
    },
    {
      id: 'hot-tenant',
      prompt:
        'A provisioned stream with 10 shards uses the tenant ID as its partition key. One tenant sends 60% of the traffic, and its writes fail with ProvisionedThroughputExceededException while the stream as a whole uses 30% of its capacity. Records must stay in order per user within a tenant. What removes the throttling?',
      options: [
        {
          id: 'more-shards',
          text: 'Double the stream to 20 shards with UpdateShardCount.',
          explanation:
            'Every record with that tenant ID still hashes to one shard. A single partition key can never use more than one shard\u2019s 1 MB or 1,000 records per second, however many shards there are.',
        },
        {
          id: 'on-demand',
          text: 'Switch the stream to on-demand mode.',
          explanation:
            'On-demand mode splits shards evenly as traffic grows. It doesn\u2019t isolate one busy key, and a single key above a shard\u2019s limits is still throttled.',
        },
        {
          id: 'composite-key',
          text: 'Change the partition key to the tenant ID combined with the user ID.',
          explanation:
            'The key now has many values, so the large tenant\u2019s records spread across shards. Each user\u2019s records still share one key, which keeps the order the requirement asks for.',
        },
        {
          id: 'fan-out',
          text: 'Register the consumers for enhanced fan-out.',
          explanation:
            'Enhanced fan-out raises read throughput per consumer. The exception here is on writes to one shard.',
        },
      ],
      answer: 'composite-key',
    },
    {
      id: 'producer-order',
      prompt:
        'A gateway writes control commands for factory machines to a stream, with the machine ID as the partition key, and the consumer must apply each machine\u2019s commands exactly in the order the gateway sent them. The gateway sends batches with PutRecords. After periods of throttling, some commands arrive out of order. What is the cause, and the fix?',
      options: [
        {
          id: 'putrecord',
          text: 'PutRecords doesn\u2019t guarantee order within a request. Send each machine\u2019s commands one at a time with PutRecord, passing the previous sequence number in SequenceNumberForOrdering.',
          explanation:
            'In a PutRecords request, a throttled record doesn\u2019t stop the records after it, so its retry lands behind them. PutRecord with SequenceNumberForOrdering guarantees increasing sequence numbers for one client and one partition key.',
        },
        {
          id: 'merge-shards',
          text: 'The stream has several shards. Merge them into one.',
          explanation:
            'All commands for a machine already go to one shard, because they share a partition key. The disorder happens when the producer writes, not across shards.',
        },
        {
          id: 'fan-out',
          text: 'The consumer polls with GetRecords. Move it to enhanced fan-out.',
          explanation:
            'Both ways of reading return a shard\u2019s records in the order they were stored. The records were stored in the wrong order.',
        },
        {
          id: 'auto',
          text: 'Set the stream\u2019s record distribution strategy to AUTO.',
          explanation:
            'AUTO ignores the partition key and spreads records evenly across shards, which removes per-machine order altogether.',
        },
      ],
      answer: 'putrecord',
    },
  ],
};

export const kinesisCapacity: Drill = {
  id: 'kinesis-capacity',
  questions: [
    {
      id: 'planned-spike',
      prompt:
        'The store\u2019s on-demand stream has peaked at 20 MB per second in the last 30 days. A flash sale next week is expected to bring 100 MB per second within its first minutes. The account uses On-demand Advantage. The team wants no throttling when the sale starts and doesn\u2019t want to manage shards. What should it do?',
      options: [
        {
          id: 'nothing',
          text: 'Nothing. On-demand streams scale automatically.',
          explanation:
            'An on-demand stream accommodates up to double its peak of the last 30 days, here 40 MB per second. Traffic that more than doubles within 15 minutes can be throttled while the stream scales.',
        },
        {
          id: 'provisioned',
          text: 'Switch the stream to provisioned mode with 100 shards for the sale.',
          explanation:
            'It could carry the load, but the team would be managing shards, which it wants to avoid. After the switch the stream keeps its current shards, and each UpdateShardCount call can only double them.',
        },
        {
          id: 'warm',
          text: 'Before the sale, set the stream\u2019s warm throughput to 100 MB per second.',
          explanation:
            'With On-demand Advantage, warm throughput makes write capacity available in advance at no extra cost, and Kinesis still manages the shards.',
        },
        {
          id: 'retention',
          text: 'Raise the retention period to 7 days so that throttled records are kept.',
          explanation:
            'Retention applies to records the stream has stored. A throttled write is rejected and never stored.',
        },
      ],
      answer: 'warm',
    },
    {
      id: 'shard-math',
      prompt:
        'A provisioned stream must take 4,000 records per second with an average size of 500 bytes. Two consumer applications poll it with GetRecords. What is the smallest number of shards that works?',
      options: [
        {
          id: 'one',
          text: '1 shard',
          explanation:
            'One shard accepts 1 MB or 1,000 records per second. This workload writes 2 MB and 4,000 records per second.',
        },
        {
          id: 'two',
          text: '2 shards',
          explanation:
            'This counts bytes only: 2 MB per second of writes, and 4 MB per second of reads for two polling consumers, both fit in 2 shards. But 2 shards accept only 2,000 records per second.',
        },
        {
          id: 'four',
          text: '4 shards',
          explanation:
            'The record count is the limit that binds: 4,000 records per second needs 4 shards at 1,000 each. The bytes fit with room to spare.',
        },
        {
          id: 'eight',
          text: '8 shards',
          explanation:
            'It works, but it is twice what the workload needs, and a provisioned stream is billed per shard.',
        },
      ],
      answer: 'four',
    },
    {
      id: 'resize-limits',
      prompt:
        'A provisioned stream has 4 shards. Forecasts say it needs 30 shards for an event tomorrow. An engineer plans to call UpdateShardCount once, with a target of 30, an hour before the event. What is wrong with the plan?',
      options: [
        {
          id: 'fine',
          text: 'Nothing. Any target within the account\u2019s shard quota is accepted.',
          explanation:
            'By default a call can\u2019t set a target above double the current shard count, so a jump from 4 to 30 is rejected.',
        },
        {
          id: 'doubling',
          text: 'One call can at most double the shard count, so the stream needs three calls (to 8, 16 and 30), each of which takes time. Start earlier.',
          explanation:
            'UpdateShardCount scales up to double or down to half per call, at most 10 times in a rolling 24 hours, and a change can take a few minutes to complete.',
        },
        {
          id: 'offline',
          text: 'The stream can\u2019t be read or written while it is updating, so the change needs a maintenance window.',
          explanation:
            'A stream stays readable and writable while its status is UPDATING.',
        },
        {
          id: 'max-shards',
          text: 'A provisioned stream can\u2019t have 30 shards. It must switch to on-demand mode.',
          explanation:
            'The default limit is 10,000 shards per stream, within the account\u2019s shard quota.',
        },
      ],
      answer: 'doubling',
    },
  ],
};

export const kinesisConsumers: Drill = {
  id: 'kinesis-consumers',
  questions: [
    {
      id: 'many-readers',
      prompt:
        'A stream with 20 shards receives 15 MB per second, spread evenly. Four applications poll it with GetRecords. Since the fourth was added, all four fall behind and ReadProvisionedThroughputExceeded is rising. Writes aren\u2019t throttled. Two more consuming applications are planned. Which change fits best?',
      options: [
        {
          id: 'retention',
          text: 'Raise the retention period to 7 days.',
          explanation:
            'That gives the consumers longer before data expires, but they need 3 MB per second from each shard and get 2 MB, so they never catch up.',
        },
        {
          id: 'fan-out',
          text: 'Register each application as an enhanced fan-out consumer.',
          explanation:
            'Each registered consumer gets its own 2 MB per second from every shard, so adding readers no longer slows the others. Six consumers is well within the limit of 20 per stream.',
        },
        {
          id: 'poll-faster',
          text: 'Have each application call GetRecords more often.',
          explanation:
            'All polling consumers share 5 GetRecords calls and 2 MB per second per shard. Calling more often produces more throttling, not more data.',
        },
        {
          id: 'double-shards',
          text: 'Double the stream to 40 shards.',
          explanation:
            'Halving each shard\u2019s write rate to 0.375 MB per second is enough for four polling consumers, but not for six, which need 2.25 MB per second per shard. It also pays for write capacity the producers don\u2019t use.',
        },
      ],
      answer: 'fan-out',
    },
    {
      id: 'independent-work',
      prompt:
        'An on-demand stream carries order events. A Kinesis Client Library application already reads it to keep running revenue totals. A new service must send one confirmation email per order. Each email is independent, a malformed order must not delay the others, and the team wants to add and remove workers freely. What should the architect add?',
      options: [
        {
          id: 'second-kcl',
          text: 'A second KCL application with more workers than the stream has shards.',
          explanation:
            'A shard is leased to one worker at a time, so workers beyond the shard count sit idle. A record that keeps failing also holds up the rest of its shard.',
        },
        {
          id: 'lambda-default',
          text: 'A Lambda function with an event source mapping on the stream, using default settings.',
          explanation:
            'By default Lambda retries a failed batch until its records expire, so one malformed order blocks every order behind it in that shard.',
        },
        {
          id: 'queue',
          text: 'A queue on the stream, with workers that receive records and acknowledge each one.',
          explanation:
            'A queue hands each record to one worker, redelivers it alone if it isn\u2019t acknowledged, and sets it aside as a dead-letter record after repeated failures. Workers hold no leases, so the fleet can grow and shrink freely, and the KCL application is unaffected.',
        },
        {
          id: 'auto',
          text: 'The AUTO record distribution strategy on the stream.',
          explanation:
            'AUTO changes how records are placed on shards and ignores partition keys, which would break the ordered revenue totals. Stream consumers would still be tied to shards.',
        },
      ],
      answer: 'queue',
    },
    {
      id: 'cross-account',
      prompt:
        'A stream in the store\u2019s account is encrypted with the AWS managed key for Kinesis. The analytics team wants a Lambda function in its own account to consume the stream directly. What does this need?',
      options: [
        {
          id: 'policy-only',
          text: 'A resource-based policy on the stream that allows the function\u2019s execution role. The AWS managed key works across accounts.',
          explanation:
            'The resource policy is needed, but a stream encrypted with the AWS managed key can\u2019t be shared this way. The other account\u2019s role would have no access to the key.',
        },
        {
          id: 'policy-and-cmk',
          text: 'A resource-based policy on the stream that allows the function\u2019s execution role, and a customer managed KMS key on the stream whose key policy allows that role.',
          explanation:
            'The resource policy grants the Kinesis actions across accounts, and a customer managed key can grant the other account\u2019s role permission to decrypt.',
        },
        {
          id: 'peering',
          text: 'VPC peering between the two accounts and an interface VPC endpoint for Kinesis.',
          explanation:
            'A network path doesn\u2019t grant permission. Access to the stream and its key is decided by policies.',
        },
        {
          id: 'firehose-copy',
          text: 'A Firehose stream that copies the records into a Kinesis data stream in the analytics account.',
          explanation:
            'A Kinesis data stream isn\u2019t a Firehose destination, and a copy would add delay and cost that direct access avoids.',
        },
      ],
      answer: 'policy-and-cmk',
    },
  ],
};

export const kinesisDelivery: Drill = {
  id: 'kinesis-delivery',
  questions: [
    {
      id: 'blocked-shard',
      prompt:
        'A Lambda function consumes a stream through an event source mapping with default settings. After a producer release, IteratorAge for one shard climbs steadily, and the logs show the same batch failing again and again on a malformed record. The other shards are healthy. The team wants processing to continue past bad records and wants the failed records available for analysis. Which change does that?',
      options: [
        {
          id: 'parallel',
          text: 'Raise ParallelizationFactor to 10.',
          explanation:
            'More concurrent batches per shard don\u2019t stop the retries. The malformed record is still retried until it expires, and nothing is captured for analysis.',
        },
        {
          id: 'retention',
          text: 'Raise the stream\u2019s retention period to 7 days.',
          explanation:
            'With default settings Lambda retries until the records expire, so a longer retention period blocks the shard for longer.',
        },
        {
          id: 'limits',
          text: 'Set MaximumRetryAttempts, turn on BisectBatchOnFunctionError, and add an S3 bucket as the on-failure destination.',
          explanation:
            'Bisecting isolates the malformed record so the good records in the batch succeed. The retry limit lets Lambda move past it, and an S3 on-failure destination receives the invocation record for analysis.',
        },
        {
          id: 'more-shards',
          text: 'Add shards to the stream.',
          explanation:
            'The malformed record stays in its shard, and the records behind it stay blocked.',
        },
      ],
      answer: 'limits',
    },
    {
      id: 'partial-failure',
      prompt:
        'A producer sends 500 records at a time with PutRecords and treats an HTTP 200 response as success. At peak, WriteProvisionedThroughputExceeded rises and downstream systems report missing events. What must the producer do?',
      options: [
        {
          id: 'resend-all',
          text: 'Send the whole request again whenever FailedRecordCount is greater than zero.',
          explanation:
            'No records are lost, but every record that was already stored is stored again, which creates duplicates in bulk.',
        },
        {
          id: 'resend-failed',
          text: 'Read FailedRecordCount and each record\u2019s result, and resend only the records that came back with an ErrorCode, with backoff.',
          explanation:
            'PutRecords can return HTTP 200 with some records rejected. Each result has either a sequence number or an error code, in the same order as the request, so the producer can resend exactly the rejected records.',
        },
        {
          id: 'retention',
          text: 'Raise the stream\u2019s retention period.',
          explanation:
            'The missing records were rejected by throttling and were never stored, so there is nothing to retain.',
        },
        {
          id: 'fan-out',
          text: 'Move the consumers to enhanced fan-out.',
          explanation:
            'Enhanced fan-out changes how consumers read. The records are being lost on the write path.',
        },
      ],
      answer: 'resend-failed',
    },
    {
      id: 'replay-window',
      prompt:
        'A consumer bug corrupted the aggregates it wrote during the last 48 hours. The stream uses the default retention period, and a Firehose stream also delivers every raw record to Amazon S3. The bug is fixed. How can the team rebuild the 48 hours, and what should it change?',
      options: [
        {
          id: 'raise-now',
          text: 'Raise the retention period to 72 hours now, and then replay the last 48 hours from the stream.',
          explanation:
            'A longer retention period keeps records from now on. Records older than 24 hours have already expired and don\u2019t come back.',
        },
        {
          id: 'stream-and-s3',
          text: 'Start the fixed consumer from TRIM_HORIZON to reprocess the 24 hours still in the stream, rebuild the earlier 24 hours from the raw records in S3, and raise the retention period.',
          explanation:
            'The default retention period is 24 hours, so the stream holds only half of the window. The raw copy in S3 covers the rest, and a longer retention period makes the next replay possible from the stream alone.',
        },
        {
          id: 'latest',
          text: 'Restart the consumer from the LATEST position.',
          explanation:
            'LATEST reads only records written from now on, so nothing is reprocessed.',
        },
        {
          id: 'archive',
          text: 'Run an EventBridge archive replay for the last 48 hours.',
          explanation:
            'Archives belong to EventBridge Classic event buses. Nothing archived this stream\u2019s records there.',
        },
      ],
      answer: 'stream-and-s3',
    },
  ],
};

export const kinesisPipelines: Drill = {
  id: 'kinesis-pipelines',
  questions: [
    {
      id: 'land-in-s3',
      prompt:
        'The store wants its clickstream events, which are JSON, stored in Amazon S3 as Parquet under date-based prefixes and queryable with Athena within about 10 minutes. No other system reads the events. The team wants no servers and the least operational work. Which design fits?',
      options: [
        {
          id: 'kcl',
          text: 'A Kinesis data stream, and a KCL application on EC2 that batches records and writes Parquet files to S3.',
          explanation:
            'It works, but it means servers, a DynamoDB lease table and custom code for something a managed service does.',
        },
        {
          id: 'lambda-objects',
          text: 'A Kinesis data stream, and a Lambda function that writes each record to S3 as its own JSON object.',
          explanation:
            'This produces millions of small JSON objects with no Parquet conversion, which are slow and costly to query, and it is custom code to maintain.',
        },
        {
          id: 'firehose',
          text: 'Producers write to a Firehose stream that converts records to Parquet with a Glue Data Catalog schema, partitions them dynamically by date, and delivers to S3.',
          explanation:
            'Firehose buffers, converts JSON to Parquet and builds the S3 prefix from keys in the data, with no consumer to run. With nothing else reading the events, Direct PUT needs no data stream in front.',
        },
        {
          id: 'sqs-glue',
          text: 'An SQS queue, and an AWS Glue job that drains it every hour and writes Parquet to S3.',
          explanation:
            'An hourly job misses the 10-minute target, and it adds a queue and a job to operate where one Firehose stream would do.',
        },
      ],
      answer: 'firehose',
    },
    {
      id: 'add-a-stream',
      prompt:
        'Order events go from the checkout service straight to a Firehose stream that delivers to S3. A new fraud service must evaluate each order within one second, see each customer\u2019s orders in sequence, and reprocess the last three days whenever its model changes. What should change?',
      options: [
        {
          id: 'zero-buffer',
          text: 'Set the Firehose buffer interval to zero and add the fraud service as a second destination.',
          explanation:
            'A Firehose stream delivers to one destination. Firehose also offers no replay and no per-customer ordering for a consumer.',
        },
        {
          id: 's3-events',
          text: 'Have the fraud service react to S3 event notifications as Firehose writes each object.',
          explanation:
            'Objects arrive only after Firehose\u2019s buffer is delivered, which takes seconds to minutes, and each object holds many records.',
        },
        {
          id: 'sns',
          text: 'Publish orders to a standard SNS topic that fans out to Firehose and to the fraud service.',
          explanation:
            'A standard topic doesn\u2019t keep each customer\u2019s orders in sequence, and it can\u2019t replay three days of messages.',
        },
        {
          id: 'stream-in-front',
          text: 'Have checkout write to a Kinesis data stream with the customer ID as the partition key and at least 72 hours of retention. Firehose and the fraud service both read the stream.',
          explanation:
            'The stream gives the fraud service sub-second reads, order per customer and three days to replay, and Firehose keeps delivering to S3 as one more consumer of the same records.',
        },
      ],
      answer: 'stream-in-front',
    },
    {
      id: 'destination-outage',
      prompt:
        'A Firehose stream reads from a Kinesis data stream that has the default retention period and delivers to an S3 bucket. A bucket policy change blocks Firehose for 30 hours before anyone notices. What happens to the records?',
      options: [
        {
          id: 'all-delivered',
          text: 'Firehose buffers them for as long as the outage lasts and delivers all of them when access returns.',
          explanation:
            'Firehose has no buffer of its own that outlasts the source. With a data stream as the source, it can only retry while the stream still holds the records.',
        },
        {
          id: 'error-prefix',
          text: 'Firehose writes them to the error prefix of its backup bucket.',
          explanation:
            'Firehose sends records to an S3 error location when a transformation or a format conversion fails. A failed delivery to S3 itself is retried instead.',
        },
        {
          id: 'three-tries',
          text: 'Firehose drops each batch after three failed attempts.',
          explanation:
            'Three retries is the default for a failed transformation Lambda invocation. Delivery to S3 is retried for much longer.',
        },
        {
          id: 'until-retention',
          text: 'Firehose keeps retrying until the records expire from the data stream, so records older than 24 hours are lost and the rest are delivered when access returns.',
          explanation:
            'With a Kinesis data stream as the source, Firehose retries S3 delivery up to the stream\u2019s retention period. A longer retention period on the stream would have covered the whole outage.',
        },
      ],
      answer: 'until-retention',
    },
  ],
};
