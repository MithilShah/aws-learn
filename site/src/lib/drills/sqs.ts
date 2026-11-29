/**
 * Practice scenarios for the Amazon SQS journey. Original questions written
 * from the SQS Developer Guide (verified 2026-11-29): queue types, FIFO
 * exactly-once processing and deduplication, high throughput for FIFO, moving
 * from standard to FIFO, fair queues, and the message quotas.
 */
import type { Drill } from '../scenario-drill';

export const sqsStandardVsFifo: Drill = {
  id: 'sqs-standard-vs-fifo',
  questions: [
    {
      id: 'price-updates',
      prompt:
        'A retailer publishes about 2,000 price updates per second for 50,000 products in us-east-1. Updates to the same product must be applied in the order they were sent, and a producer that retries a send must not cause an update to be applied twice. Which design meets these requirements?',
      options: [
        {
          id: 'standard-sort',
          text: 'A standard queue, with consumers that sort each batch by timestamp before applying it.',
          explanation:
            'Standard queues give best-effort ordering and at-least-once delivery. Sorting one batch can\u2019t fix an update that arrives in a later batch, and it does nothing about duplicates.',
        },
        {
          id: 'fifo-per-product',
          text: 'A FIFO queue with high throughput enabled, MessageGroupId set to the product ID, and a deduplication ID on every update.',
          explanation:
            'Ordering is guaranteed within a message group, so one group per product keeps each product in order while 50,000 groups process in parallel. The deduplication ID stops retried sends within the 5-minute interval from adding duplicates, and high throughput mode covers 2,000 messages per second.',
        },
        {
          id: 'fifo-one-group',
          text: 'A FIFO queue with the same MessageGroupId on every message.',
          explanation:
            'One group orders every message behind every other one. While a message in a group is in flight, SQS holds back the later messages in that group, so consumers can\u2019t work in parallel and the queue can\u2019t keep up.',
        },
        {
          id: 'standard-group-id',
          text: 'A standard queue with MessageGroupId set to the product ID.',
          explanation:
            'On a standard queue, MessageGroupId turns on fair queues, which protect tenants from a noisy neighbor. It doesn\u2019t enforce any ordering and doesn\u2019t remove duplicates.',
        },
      ],
      answer: 'fifo-per-product',
    },
    {
      id: 'double-charge',
      prompt:
        'Order workers read from a standard queue. A few times a week a customer is charged twice for the same order. The team wants the smallest change that stops double charges. What should they do?',
      options: [
        {
          id: 'idempotent',
          text: 'Make the charge step idempotent: record each order ID it has charged and skip any order ID it has already seen.',
          explanation:
            'Standard queues deliver every message at least once and occasionally more than once. The docs tell you to design consumers to be idempotent, and this fixes the cause without changing the queue.',
        },
        {
          id: 'fifo-content',
          text: 'Move to a FIFO queue with content-based deduplication.',
          explanation:
            'FIFO stops the queue introducing duplicates and drops retried sends within the 5-minute deduplication interval. But it means creating a new queue and changing producers, and a message that isn\u2019t deleted before its visibility timeout expires is still received again. It\u2019s not the smallest change, and the consumer still needs to be safe on a repeat.',
        },
        {
          id: 'delay',
          text: 'Set a 15-minute delivery delay on the queue.',
          explanation: 'A delay only postpones the first delivery of each message. It has no effect on duplicate delivery.',
        },
        {
          id: 'retention',
          text: 'Reduce the message retention period to 60 seconds.',
          explanation:
            'Retention controls how long an undeleted message is kept. Shortening it risks losing orders during a backlog and doesn\u2019t prevent duplicates.',
        },
      ],
      answer: 'idempotent',
    },
    {
      id: 'convert',
      prompt:
        'A team wants its existing standard queue, orders, to guarantee ordering. Producers currently set DelaySeconds on individual messages. What must the team do?',
      options: [
        {
          id: 'attribute',
          text: 'Set the FifoQueue attribute on the existing queue to true.',
          explanation: 'A queue\u2019s type is fixed. The docs say you can\u2019t convert an existing standard queue into a FIFO queue.',
        },
        {
          id: 'new-queue',
          text: 'Create a new queue whose name ends in .fifo, move producers and consumers to it, and replace the per-message delays with a queue-level delay.',
          explanation:
            'You must create a new FIFO queue (or delete and recreate the old one), and its name must end in .fifo. FIFO queues support only a per-queue delay, so per-message DelaySeconds must move to the queue. Producers must also send a MessageGroupId with every message.',
        },
        {
          id: 'content-dedup',
          text: 'Turn on content-based deduplication for the existing queue.',
          explanation: 'Content-based deduplication is a FIFO queue setting. It doesn\u2019t exist on standard queues and doesn\u2019t add ordering.',
        },
        {
          id: 'single-consumer',
          text: 'Keep the standard queue and run a single consumer so messages are processed one at a time.',
          explanation:
            'One consumer still receives messages in best-effort order, and duplicates can still arrive. Ordering is a property of FIFO queues, not of how many consumers you run.',
        },
      ],
      answer: 'new-queue',
    },
    {
      id: 'fifo-rate',
      prompt:
        'A producer must send 2,500 ordered messages per second to a FIFO queue that does not use high throughput mode. Which approach can reach that rate?',
      options: [
        {
          id: 'single-sends',
          text: 'Call SendMessage once per message from several producer threads.',
          explanation:
            'Without high throughput mode, a FIFO queue supports 300 API calls per second per action. One message per call tops out at 300 messages per second.',
        },
        {
          id: 'batch',
          text: 'Use SendMessageBatch with 10 messages in each request.',
          explanation:
            'With batching, a FIFO queue in normal mode supports up to 3,000 messages per second per action: 300 calls per second, each carrying 10 messages. Enabling high throughput mode would raise the ceiling further.',
        },
        {
          id: 'long-poll',
          text: 'Enable long polling with a 20-second wait time.',
          explanation: 'Long polling is a receive-side setting. It reduces empty ReceiveMessage responses and has no effect on how fast you can send.',
        },
        {
          id: 'standard-quota',
          text: 'Request a quota increase for standard queues in the Region.',
          explanation: 'The queue is FIFO, so standard queue throughput doesn\u2019t apply, and standard queues are already nearly unlimited.',
        },
      ],
      answer: 'batch',
    },
  ],
};

export const sqsVisibility: Drill = {
  id: 'sqs-visibility',
  questions: [
    {
      id: 'video-dupes',
      prompt:
        'Workers on EC2 transcode videos from a standard queue. Most jobs take 2 to 4 minutes, a few take up to 9. The queue uses the default visibility timeout, and the team sees many videos transcoded two or three times. What is the best fix?',
      options: [
        {
          id: 'timeout-heartbeat',
          text: 'Set the visibility timeout to cover a typical job, and have workers extend it with ChangeMessageVisibility while a long job is still running.',
          explanation:
            'The default timeout is 30 seconds, so every job outlives it and the message reappears for another worker. The docs recommend a timeout matched to normal processing time plus a heartbeat that extends it, so a crashed worker\u2019s message still comes back reasonably soon.',
        },
        {
          id: 'long-poll',
          text: 'Enable long polling with a 20-second wait time.',
          explanation: 'Long polling reduces empty and false empty responses. It doesn\u2019t change how long a received message stays hidden.',
        },
        {
          id: 'fifo',
          text: 'Move to a FIFO queue so each message is processed exactly once.',
          explanation:
            'A FIFO queue also makes a message visible again when its visibility timeout ends without a delete, so the duplicates would continue. The cause is the timeout, not the queue type.',
        },
        {
          id: 'twelve-hours',
          text: 'Set the visibility timeout to 12 hours so no job can ever overrun it.',
          explanation:
            'This stops the duplicates, but if a worker crashes, its message stays hidden for up to 12 hours before anyone retries it. The docs warn that a timeout set too high delays retries of failed work.',
        },
      ],
      answer: 'timeout-heartbeat',
    },
    {
      id: 'empty-receives',
      prompt:
        'A consumer fleet calls ReceiveMessage in a tight loop on a queue that is often empty. The SQS bill is dominated by requests that return no messages. Which change reduces cost the most?',
      options: [
        {
          id: 'batch-size',
          text: 'Keep WaitTimeSeconds at 0 and set MaxNumberOfMessages to 10.',
          explanation: 'Larger batches help when messages are waiting, but an empty queue still returns an immediate empty response to every short poll.',
        },
        {
          id: 'long-polling',
          text: 'Set the queue\u2019s ReceiveMessageWaitTimeSeconds to 20 seconds.',
          explanation:
            'This turns on long polling for every receive that doesn\u2019t set its own wait time. SQS waits up to 20 seconds for a message before responding, which cuts empty and false empty responses and their cost.',
        },
        {
          id: 'delay-queue',
          text: 'Configure the queue as a delay queue with a 15-minute delay.',
          explanation: 'A delay hides new messages from consumers. Consumers would keep polling, and messages would just arrive later.',
        },
        {
          id: 'visibility',
          text: 'Raise the visibility timeout to 5 minutes.',
          explanation: 'The visibility timeout applies only after a message is received. It has no effect on empty responses.',
        },
      ],
      answer: 'long-polling',
    },
    {
      id: 'reminder',
      prompt: 'A signup service must send a reminder message 2 hours after each user registers. Which approach does AWS recommend?',
      options: [
        {
          id: 'message-timer',
          text: 'Send each message with DelaySeconds set to 7,200.',
          explanation: 'Message timers and delay queues can postpone delivery by at most 15 minutes.',
        },
        {
          id: 'visibility-2h',
          text: 'Send immediately and have the consumer set the visibility timeout to 2 hours on first receive.',
          explanation:
            'This misuses the visibility timeout as a scheduler. The message counts as received, which raises its receive count, and if the consumer fails before changing the timeout the reminder goes out early.',
        },
        {
          id: 'scheduler',
          text: 'Use Amazon EventBridge Scheduler to schedule the reminder for 2 hours after signup.',
          explanation:
            'The SQS docs point to EventBridge Scheduler when you need to schedule delivery more than 15 minutes ahead. It schedules one-time or recurring actions without that limit.',
        },
        {
          id: 'retention',
          text: 'Set the queue\u2019s retention period to 2 hours so the message is delivered when it expires.',
          explanation: 'When retention ends, SQS deletes the message. It doesn\u2019t deliver it.',
        },
      ],
      answer: 'scheduler',
    },
    {
      id: 'twenty-hours',
      prompt:
        'Each message starts a data reconciliation that runs for up to 20 hours. Workers already extend the visibility timeout with a heartbeat. Some messages are still processed twice. What should the architect do?',
      options: [
        {
          id: 'bigger-heartbeat',
          text: 'Extend the timeout in larger increments so it reaches 20 hours.',
          explanation: 'The visibility timeout can\u2019t exceed 12 hours from the first receive, and extending it doesn\u2019t reset that limit.',
        },
        {
          id: 'step-functions',
          text: 'Break the job into smaller steps, for example with AWS Step Functions, so no single message is held for more than 12 hours.',
          explanation:
            'The docs recommend exactly this when processing needs more than the 12-hour limit: use Step Functions or split the task into smaller steps.',
        },
        {
          id: 'retention-14d',
          text: 'Raise the message retention period to 14 days.',
          explanation: 'Retention controls how long an undeleted message is kept. It doesn\u2019t extend how long a received message stays hidden.',
        },
        {
          id: 'fifo-20h',
          text: 'Move to a FIFO queue, whose visibility timeout can be set to 24 hours.',
          explanation: 'FIFO queues have the same 12-hour maximum visibility timeout.',
        },
      ],
      answer: 'step-functions',
    },
  ],
};

export const sqsDeadLetter: Drill = {
  id: 'sqs-dead-letter',
  questions: [
    {
      id: 'retention-trap',
      prompt:
        'A standard source queue and its dead-letter queue both keep messages for 4 days. During an outage, failing messages wait 3 days in the source queue before they move to the DLQ. The team finds them gone from the DLQ about a day later. What should they change?',
      options: [
        {
          id: 'dlq-retention',
          text: 'Set the DLQ\u2019s retention period longer than the source queue\u2019s, for example 14 days.',
          explanation:
            'For standard queues, a message keeps its original enqueue timestamp when it moves to the DLQ, so the 3 days in the source count against the DLQ\u2019s 4 days. The docs recommend a DLQ retention period longer than the source queue\u2019s.',
        },
        {
          id: 'max-receive',
          text: 'Raise maxReceiveCount so messages stay in the source queue longer.',
          explanation: 'More time in the source queue uses up even more of the retention period before the message reaches the DLQ.',
        },
        {
          id: 'redrive-velocity',
          text: 'Redrive the DLQ with system-optimized velocity as soon as messages arrive.',
          explanation: 'Redriving before the bug is fixed just sends the messages back to fail again. It doesn\u2019t address the retention clock.',
        },
        {
          id: 'long-poll',
          text: 'Enable long polling on the DLQ.',
          explanation: 'Long polling changes how receives wait for messages, not how long messages are kept.',
        },
      ],
      answer: 'dlq-retention',
    },
    {
      id: 'central-dlq',
      prompt:
        'A company has order queues in 30 AWS accounts and wants every failed message to land in one dead-letter queue in a central operations account. What should the architect recommend?',
      options: [
        {
          id: 'redrive-allow',
          text: 'Create one DLQ in the operations account and list all 30 source queue ARNs in its redrive allow policy.',
          explanation:
            'A redrive allow policy can name up to 10 source queues, and in any case a DLQ must be in the same account and Region as its source queue.',
        },
        {
          id: 'per-account',
          text: 'Give each source queue a DLQ in the same account and Region, and alarm on each DLQ\u2019s ApproximateNumberOfMessagesVisible.',
          explanation:
            'A DLQ must be in the same AWS account and Region as its source queue. A CloudWatch alarm on each DLQ\u2019s ApproximateNumberOfMessagesVisible metric, as the docs recommend, gives the operations team the alerts.',
        },
        {
          id: 'queue-policy',
          text: 'Add a queue policy on the central DLQ that allows sqs:SendMessage from all 30 accounts.',
          explanation:
            'A queue policy lets other accounts send messages, but SQS still only moves failed messages to a DLQ in the source queue\u2019s own account and Region.',
        },
        {
          id: 'regional',
          text: 'Create one DLQ per Region in the operations account.',
          explanation: 'Same problem: the DLQ has to be in the source queue\u2019s account as well as its Region.',
        },
      ],
      answer: 'per-account',
    },
    {
      id: 'edit-list',
      prompt:
        'A FIFO queue carries a sequence of edits for each document, and every edit only makes sense after the previous one. Occasionally an edit fails because of a bug. Should the queue have a dead-letter queue?',
      options: [
        {
          id: 'dlq-max1',
          text: 'Yes, with maxReceiveCount set to 1, so failed edits are moved aside quickly.',
          explanation: 'Moving an edit aside lets the later edits in that document\u2019s group run without it, out of context.',
        },
        {
          id: 'no-dlq',
          text: 'No. Leave the DLQ off and handle the failure in the consumer, for example by alerting and pausing that document.',
          explanation:
            'The docs say not to use a dead-letter queue with a FIFO queue if you don\u2019t want to break the exact order of messages or operations, and give an edit list as the example.',
        },
        {
          id: 'standard-dlq',
          text: 'Yes, but make the DLQ a standard queue so failed edits can be redriven faster.',
          explanation: 'The type of the DLQ isn\u2019t the issue. Any DLQ removes the failed edit from the sequence and breaks the order.',
        },
        {
          id: 'redrive-custom',
          text: 'Yes, and redrive failed edits to a custom destination queue later.',
          explanation: 'Redriving later doesn\u2019t help: the later edits will already have been applied without the failed one.',
        },
      ],
      answer: 'no-dlq',
    },
    {
      id: 'redrive-rate',
      prompt:
        'After fixing a bug, a team needs to reprocess 2 million messages that piled up in a DLQ. The downstream database can absorb about 200 writes per second. What is the simplest safe approach?',
      options: [
        {
          id: 'system',
          text: 'Start a DLQ redrive to the source queue with system-optimized velocity.',
          explanation: 'System-optimized velocity moves messages at the maximum rate and could flood the consumers and the database behind them.',
        },
        {
          id: 'custom-velocity',
          text: 'Start a DLQ redrive to the source queue with a custom maximum velocity of 200 messages per second.',
          explanation:
            'Redrive supports a custom maximum velocity up to 500 messages per second, and the docs advise starting low and ramping up. At 200 per second, 2 million messages take under 3 hours, well inside the 36-hour limit for a redrive task.',
        },
        {
          id: 'filter',
          text: 'Start a redrive that filters out messages created before the fix.',
          explanation: 'SQS doesn\u2019t support filtering or modifying messages during a redrive.',
        },
        {
          id: 'script',
          text: 'Write a script that receives from the DLQ, sends each message to the source queue and deletes it.',
          explanation: 'This works, but it rebuilds what DLQ redrive already does, including rate control. It isn\u2019t the simplest approach.',
        },
      ],
      answer: 'custom-velocity',
    },
  ],
};

export const sqsScaling: Drill = {
  id: 'sqs-scaling',
  questions: [
    {
      id: 'lambda-timeout',
      prompt:
        'A Lambda function consumes an SQS standard queue through an event source mapping. The team raises the function timeout from 30 seconds to 5 minutes for a slower downstream API and now sees many messages processed twice. The queue still has a 30-second visibility timeout. What should they change?',
      options: [
        {
          id: 'six-times',
          text: 'Raise the queue\u2019s visibility timeout to at least 30 minutes, six times the function timeout.',
          explanation:
            'Lambda recommends a queue visibility timeout of at least six times the function timeout (plus any batch window), so a batch stays hidden while it runs and while Lambda retries after throttling. Lambda only checks the function timeout against the visibility timeout when the mapping is created or updated, not when the function timeout changes, so this mismatch slipped through.',
        },
        {
          id: 'reserved',
          text: 'Add reserved concurrency to the function.',
          explanation: 'Reserved concurrency sets aside capacity for the function. It doesn\u2019t stop a 30-second timeout from releasing messages during a 5-minute run.',
        },
        {
          id: 'partial',
          text: 'Enable partial batch responses.',
          explanation:
            'Partial batch responses stop successful messages in a failed batch from being retried. These messages aren\u2019t failing: they reappear because the timeout ends while the function is still working.',
        },
        {
          id: 'batch-one',
          text: 'Reduce the batch size to 1.',
          explanation: 'A single message still takes up to 5 minutes, so it would still reappear after 30 seconds.',
        },
      ],
      answer: 'six-times',
    },
    {
      id: 'poison-batch',
      prompt:
        'A Lambda consumer receives batches of 10 messages. When one message in a batch is malformed, the function throws, and all 10 messages come back. Valid messages are reprocessed repeatedly and some reach the dead-letter queue. What is the best fix?',
      options: [
        {
          id: 'report-failures',
          text: 'Enable ReportBatchItemFailures and have the function return the IDs of only the failed messages in batchItemFailures.',
          explanation:
            'By default an error makes the whole batch visible again. With partial batch responses, only the messages listed in batchItemFailures return, so the valid ones are deleted. The function must catch the error rather than throw, because a thrown exception still fails the whole batch.',
        },
        {
          id: 'batch-size-1',
          text: 'Set the batch size to 1.',
          explanation: 'This isolates the failure, but it multiplies the number of invocations and polls for every message. Partial batch responses fix the problem without giving up batching.',
        },
        {
          id: 'max-receive-high',
          text: 'Raise maxReceiveCount to 20.',
          explanation: 'Valid messages would be retried even more times alongside the bad one before anything is dead-lettered.',
        },
        {
          id: 'fifo',
          text: 'Switch to a FIFO queue.',
          explanation: 'Batches still fail as a whole by default on FIFO, and a failure also holds back later messages in the same group.',
        },
      ],
      answer: 'report-failures',
    },
    {
      id: 'max-concurrency',
      prompt:
        'During a backlog, the Lambda consumer of one SQS queue scales so far that other functions in the account are throttled. The team wants that queue to use at most 50 concurrent invocations. What should they configure?',
      options: [
        {
          id: 'max-concurrency',
          text: 'Set maximum concurrency to 50 on the queue\u2019s event source mapping, and keep the function\u2019s reserved concurrency (if any) at 50 or more.',
          explanation:
            'Maximum concurrency (2 to 1,000) limits how many concurrent invocations one SQS event source can drive, which is exactly what it\u2019s for. Lambda says not to set it higher than the function\u2019s reserved concurrency, or messages may be throttled.',
        },
        {
          id: 'provisioned-concurrency',
          text: 'Configure provisioned concurrency of 50 on the function.',
          explanation:
            'Provisioned concurrency keeps execution environments initialized to cut cold starts. It doesn\u2019t cap how far the event source mapping scales the function.',
        },
        {
          id: 'provisioned',
          text: 'Enable provisioned mode with a higher minimum number of event pollers.',
          explanation: 'Provisioned mode is for scaling faster and higher. A larger minimum adds capacity rather than limiting it.',
        },
        {
          id: 'batch-window',
          text: 'Set the batch window to 300 seconds.',
          explanation: 'A batch window only waits to gather larger batches. It delays processing without putting a ceiling on concurrency.',
        },
      ],
      answer: 'max-concurrency',
    },
    {
      id: 'backlog-metric',
      prompt:
        'An Auto Scaling group of EC2 workers drains an SQS queue. Each message takes about 2 seconds, and messages should wait no longer than 4 minutes. A target tracking policy on ApproximateNumberOfMessagesVisible keeps adding far more instances than needed while the queue drains. What should the architect change?',
      options: [
        {
          id: 'backlog-per-instance',
          text: 'Target-track backlog per instance (visible messages divided by InService instances, using metric math) with a target of 120.',
          explanation:
            'The target is acceptable latency \u00f7 processing time: 240 s \u00f7 2 s = 120 messages per instance. The EC2 Auto Scaling docs warn that a policy on queue length alone ignores how many instances are already running, so it can add more than needed while the queue drains. Metric math avoids publishing a custom metric.',
        },
        {
          id: 'cpu',
          text: 'Target-track average CPU utilization at 60%.',
          explanation: 'CPU doesn\u2019t say how much work is waiting. Workers blocked on I/O can sit at low CPU while the backlog grows.',
        },
        {
          id: 'queue-120',
          text: 'Keep ApproximateNumberOfMessagesVisible but set its target to 120.',
          explanation: 'It\u2019s still a queue-length metric, so it still doesn\u2019t account for the number of instances available.',
        },
        {
          id: 'scheduled',
          text: 'Replace target tracking with scheduled scaling at peak hours.',
          explanation: 'A schedule can\u2019t react to an unexpected backlog, such as a flash sale.',
        },
      ],
      answer: 'backlog-per-instance',
    },
    {
      id: 'noisy-tenant',
      prompt:
        'A SaaS platform puts jobs for thousands of tenants on one SQS standard queue. When one tenant starts a bulk import, every other tenant\u2019s jobs wait minutes. The team wants to protect the other tenants with the least operational effort. What should they do?',
      options: [
        {
          id: 'fair-queues',
          text: 'Set MessageGroupId to the tenant ID on every message sent to the existing standard queue.',
          explanation:
            'That turns on fair queues. SQS detects a tenant with a disproportionate share of in-flight messages or processing time and delivers the other tenants\u2019 messages first, with no consumer changes and no throughput limit. The noisy tenant\u2019s messages aren\u2019t dropped; they just wait longer.',
        },
        {
          id: 'queue-per-tenant',
          text: 'Create a separate queue and consumer fleet for each tenant.',
          explanation: 'Siloed queues isolate tenants, but managing thousands of queues and consumers is far more effort than setting one message attribute.',
        },
        {
          id: 'fifo-tenant',
          text: 'Move to a FIFO queue with MessageGroupId set to the tenant ID.',
          explanation: 'FIFO would add strict per-tenant ordering that the jobs don\u2019t need, along with FIFO throughput limits, and requires creating a new queue.',
        },
        {
          id: 'overscale',
          text: 'Scale the consumer fleet high enough to absorb any tenant\u2019s burst.',
          explanation: 'The SQS docs note that over-scaling consumers for every burst is impractical at high throughput, and new consumers take time to come online.',
        },
      ],
      answer: 'fair-queues',
    },
  ],
};

export const sqsDesign: Drill = {
  id: 'sqs-design',
  questions: [
    {
      id: 'fan-out',
      prompt:
        'When an order is placed, the billing, shipping and analytics systems each need the event. Each team runs its own consumers, which can be offline for hours during deployments, and shipping only cares about orders with physical items. The order service shouldn\u2019t change when a new consumer is added. What should the architect design?',
      options: [
        {
          id: 'sns-sqs',
          text: 'Publish to an Amazon SNS topic, subscribe one SQS queue per system, and give the shipping subscription a filter policy.',
          explanation:
            'This is the SNS-to-SQS fan-out pattern. Every subscribed queue gets its own copy, each queue holds messages while its consumers are offline, and a filter policy on the shipping subscription delivers only matching orders. New consumers just subscribe a new queue.',
        },
        {
          id: 'one-queue',
          text: 'Send every event to one SQS queue that all three systems poll.',
          explanation: 'Each message in a queue is processed by one consumer and then deleted, so each event would reach only one of the three systems.',
        },
        {
          id: 'three-sends',
          text: 'Have the order service send each event to three SQS queues itself.',
          explanation:
            'This delivers copies, but it couples the order service to every consumer: adding one means changing and redeploying the producer, which the requirement rules out.',
        },
        {
          id: 'fifo-groups',
          text: 'Use one FIFO queue with a message group ID for each consuming system.',
          explanation: 'Message groups order messages; they don\u2019t copy them. Each message is still received and deleted once.',
        },
      ],
      answer: 'sns-sqs',
    },
    {
      id: 'encrypted-fan-out',
      prompt:
        'An SNS topic is subscribed to an SQS queue that is encrypted with the AWS managed key alias/aws/sqs. The queue policy allows the topic to call sqs:SendMessage, but no messages arrive. Security requires KMS encryption with a key whose use the team controls. What should they do?',
      options: [
        {
          id: 'cmk',
          text: 'Encrypt the queue with a customer managed KMS key whose key policy allows sns.amazonaws.com to use kms:GenerateDataKey and kms:Decrypt.',
          explanation:
            'For AWS services that send to encrypted queues, the SQS docs say to create a customer managed key and grant the service kms:Decrypt and kms:GenerateDataKey in its key policy. The AWS managed key\u2019s policy can\u2019t be changed to allow that.',
        },
        {
          id: 'edit-managed',
          text: 'Add sns.amazonaws.com to the key policy of alias/aws/sqs.',
          explanation: 'You can\u2019t modify the key policy of the AWS managed KMS key for Amazon SQS.',
        },
        {
          id: 'raw',
          text: 'Turn on raw message delivery for the subscription.',
          explanation: 'Raw message delivery only strips the SNS JSON envelope. It has nothing to do with KMS permissions.',
        },
        {
          id: 'iam-role',
          text: 'Attach an IAM policy with kms:Decrypt to the IAM role of the queue\u2019s consumers.',
          explanation:
            'Consumers do need kms:Decrypt to read, but here the messages never arrive: it\u2019s SNS that can\u2019t encrypt them on send.',
        },
      ],
      answer: 'cmk',
    },
    {
      id: 'private-access',
      prompt:
        'EC2 instances in private subnets with no NAT gateway must send to an SQS queue, and the queue must reject requests that don\u2019t come through that VPC. What should the architect configure?',
      options: [
        {
          id: 'interface-endpoint',
          text: 'An interface VPC endpoint for SQS with private DNS, plus a queue policy that denies access unless the request comes through that endpoint.',
          explanation:
            'An interface endpoint (AWS PrivateLink) reaches SQS without an internet gateway, NAT or VPN. A deny statement in the queue policy for requests not from the endpoint, as in the SQS docs\u2019 example, enforces the "only from this VPC" rule.',
        },
        {
          id: 'endpoint-policy-only',
          text: 'An interface VPC endpoint for SQS with an endpoint policy that allows only this queue.',
          explanation:
            'The endpoint policy controls what can be done *through the endpoint*. The SQS docs note that principals can still call SQS from outside the VPC, so the queue needs its own deny.',
        },
        {
          id: 'gateway',
          text: 'A gateway VPC endpoint for SQS in the private subnets\u2019 route tables.',
          explanation: 'The SQS docs connect a VPC to SQS through an interface VPC endpoint. Gateway endpoints serve Amazon S3 and DynamoDB.',
        },
        {
          id: 'nat',
          text: 'A NAT gateway, with security groups limited to the SQS endpoint.',
          explanation: 'This sends traffic over the internet path and still lets callers outside the VPC reach the queue.',
        },
      ],
      answer: 'interface-endpoint',
    },
    {
      id: 'cross-account',
      prompt:
        'An application role in account A must send messages to a queue in account B. The queue uses SSE-SQS. What permissions are required?',
      options: [
        {
          id: 'both',
          text: 'A queue policy in account B that allows account A (or the role) sqs:SendMessage, and an IAM policy in account A that allows the role to send to the queue.',
          explanation:
            'Cross-account access to a queue needs both sides: the queue\u2019s resource policy must grant the other account, and that account must delegate the permission to its role with an identity policy.',
        },
        {
          id: 'iam-only',
          text: 'Only an IAM policy in account A that allows sqs:SendMessage on the queue\u2019s ARN.',
          explanation: 'Account A can\u2019t grant itself access to account B\u2019s queue. The queue\u2019s own policy has to allow it.',
        },
        {
          id: 'queue-only',
          text: 'Only a queue policy in account B that allows account A.',
          explanation:
            'Granting an account in a resource policy doesn\u2019t give every principal in it access. An administrator in account A still has to delegate the permission to the role.',
        },
        {
          id: 'kms',
          text: 'A KMS key policy that allows the role kms:GenerateDataKey.',
          explanation: 'SSE-SQS uses SQS-managed keys, so there\u2019s no KMS key policy involved. The question is about queue access.',
        },
      ],
      answer: 'both',
    },
    {
      id: 'sqs-or-kinesis',
      prompt:
        'A clickstream must feed three independent applications: a real-time dashboard, a fraud model and a loader for the data lake. Each must see every event for a user in order, and a new application should be able to read the last 7 days when it starts. Which service fits best?',
      options: [
        {
          id: 'kinesis',
          text: 'Amazon Kinesis Data Streams with the user ID as the partition key.',
          explanation:
            'AWS recommends Kinesis Data Streams when more than one application needs the same data, when data also goes to a data lake, or when records are processed in sequence within a partition key. Retention of up to 365 days lets a new consumer start later.',
        },
        {
          id: 'fifo',
          text: 'An SQS FIFO queue with the user ID as the message group ID.',
          explanation: 'Each message is processed by one consumer and deleted, so three applications can\u2019t all read every event, and nothing can be replayed afterwards.',
        },
        {
          id: 'sns-standard',
          text: 'An SNS topic fanning out to three SQS standard queues.',
          explanation: 'Each application would get a copy, but standard queues don\u2019t keep order, and a new application couldn\u2019t read events from before it subscribed.',
        },
        {
          id: 'retention',
          text: 'An SQS standard queue with 14-day retention.',
          explanation: 'Retention keeps undeleted messages; it doesn\u2019t let several applications read the same message or replay deleted ones.',
        },
      ],
      answer: 'kinesis',
    },
  ],
};
