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
