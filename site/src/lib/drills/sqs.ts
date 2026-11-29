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
