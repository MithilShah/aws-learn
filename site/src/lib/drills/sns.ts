/**
 * Practice scenarios for the Amazon SNS journey. Original questions written
 * from the SNS Developer Guide and the AWS General Reference quotas page
 * (verified 2026-12-07): fan-out to SQS, filter policies, FIFO topics,
 * delivery retries and dead-letter queues, security and alerting.
 */
import type { Drill } from '../scenario-drill';

export const snsFanout: Drill = {
  id: 'sns-fanout',
  questions: [
    {
      id: 'three-systems',
      prompt:
        'When an order is placed, billing, shipping and analytics must each process every order. The analytics system is often offline for hours for maintenance, and no order may be lost. Checkout must not need to know which systems exist. Which design meets these requirements?',
      options: [
        {
          id: 'topic-queues',
          text: 'Publish each order to an SNS topic, and subscribe one SQS queue per system.',
          explanation:
            'Each queue gets its own copy of every order. The analytics queue holds its copy until the system is back, and checkout only knows the topic, so a fourth system is just another subscription.',
        },
        {
          id: 'one-queue',
          text: 'Send each order to one SQS queue that all three systems read from.',
          explanation:
            'A message in a queue is processed by one consumer and then deleted. Each order would reach only one of the three systems.',
        },
        {
          id: 'lambda-direct',
          text: 'Subscribe three Lambda functions directly to an SNS topic.',
          explanation:
            'Each function gets every order, but nothing buffers the analytics function while it is offline. SNS retries Lambda deliveries for a long time, but a queue gives the consumer control over when and how fast it reads, and a place to see the backlog.',
        },
        {
          id: 'checkout-calls',
          text: 'Have checkout call each system\u2019s API, retrying on failure.',
          explanation:
            'This couples checkout to every consumer. A slow or offline system holds up the request, and adding a system means changing checkout.',
        },
      ],
      answer: 'topic-queues',
    },
    {
      id: 'no-messages',
      prompt:
        'A team subscribes an SQS queue to an SNS topic and publishes test messages. The subscription is confirmed and shows as active, but the queue stays empty. Nothing has been changed on the queue. What is the most likely cause?',
      options: [
        {
          id: 'queue-policy',
          text: 'The queue\u2019s access policy doesn\u2019t allow sns.amazonaws.com to call sqs:SendMessage for the topic.',
          explanation:
            'Creating a subscription doesn\u2019t grant permission. SNS treats a delivery blocked by a policy as a client-side error and doesn\u2019t retry it, so the queue stays empty.',
        },
        {
          id: 'raw-delivery',
          text: 'Raw message delivery is turned off.',
          explanation:
            'Raw delivery only changes the format of the message in the queue, from the SNS JSON envelope to the original text. Messages still arrive with it off.',
        },
        {
          id: 'visibility',
          text: 'The queue\u2019s visibility timeout is too short.',
          explanation:
            'The visibility timeout affects when a received message can be received again. It has no bearing on whether SNS can put a message in the queue.',
        },
        {
          id: 'fifo-name',
          text: 'The queue name doesn\u2019t end in .fifo.',
          explanation:
            'Standard topics deliver to standard queues. The .fifo suffix applies only to FIFO queues and FIFO topics.',
        },
      ],
      answer: 'queue-policy',
    },
  ],
};

export const snsFiltering: Drill = {
  id: 'sns-filtering',
  questions: [
    {
      id: 'subset-routing',
      prompt:
        'One SNS topic carries order events with a JSON body. The shipping queue should get only orders whose body has "category": "physical". Other queues need other subsets. The publishers are third-party and can\u2019t be changed to add message attributes. What should the architect do?',
      options: [
        {
          id: 'body-scope',
          text: 'Give each subscription a filter policy and set its FilterPolicyScope to MessageBody.',
          explanation:
            'MessageBody scope matches properties in the JSON payload, so publishers don\u2019t have to change. Each subscriber then receives only the messages that match its own policy.',
        },
        {
          id: 'attr-scope',
          text: 'Give each subscription a filter policy using the default scope.',
          explanation:
            'The default scope, MessageAttributes, compares the policy to message attributes. These publishers don\u2019t set attributes, so nothing would match and the subscribers would receive nothing.',
        },
        {
          id: 'topic-per-type',
          text: 'Create one topic per category and make the publishers choose.',
          explanation:
            'This puts routing logic in every publisher, which can\u2019t be changed here, and multiplies topics to manage.',
        },
        {
          id: 'consumer-filter',
          text: 'Let every queue receive everything, and have each consumer discard what it doesn\u2019t need.',
          explanation:
            'It works, but each consumer pays to receive and delete messages it doesn\u2019t want. Filter policies do this inside SNS at no consumer cost.',
        },
      ],
      answer: 'body-scope',
    },
    {
      id: 'silent-subscriber',
      prompt:
        'After a deployment, a subscriber that used to receive "Physical" orders gets nothing, although the topic is publishing normally and the subscription shows no delivery failures. The filter policy is {"category": ["physical"]} and publishers send "category": "Physical". What explains this?',
      options: [
        {
          id: 'case',
          text: 'String matching in filter policies is case-sensitive, so "Physical" doesn\u2019t match "physical".',
          explanation:
            'The message is filtered out, which isn\u2019t a delivery failure, so there is nothing to retry and nothing in a dead-letter queue. That\u2019s why the subscription looks healthy.',
        },
        {
          id: 'dlq-full',
          text: 'The subscription\u2019s dead-letter queue is full.',
          explanation:
            'A full DLQ would only matter after failed deliveries. Filtered-out messages aren\u2019t failures and never reach it.',
        },
        {
          id: 'retry-exhausted',
          text: 'SNS exhausted its delivery retries and disabled the subscription.',
          explanation:
            'Failed deliveries don\u2019t change a subscription\u2019s status, and filtered messages aren\u2019t delivery attempts at all.',
        },
        {
          id: 'combos',
          text: 'The policy exceeds the 150 value-combination limit.',
          explanation:
            'This policy has one key with one value, which is 1 combination. A policy over the limit is rejected when you save it, so it wouldn\u2019t be applied at all.',
        },
      ],
      answer: 'case',
    },
  ],
};

export const snsFifo: Drill = {
  id: 'sns-fifo',
  questions: [
    {
      id: 'price-fanout',
      prompt:
        'A price service publishes about 1,500 updates per second for 40,000 products. Wholesale and retail systems each need every update for a product in the order it was made, with no duplicates. A Lambda function processes each system\u2019s updates. Which design meets these requirements?',
      options: [
        {
          id: 'fifo-topic-queues',
          text: 'An SNS FIFO topic with the product ID as the message group ID, subscribed by two SQS FIFO queues, each the event source of a Lambda function.',
          explanation:
            'Ordering is kept per message group, 40,000 groups run in parallel, and each FIFO queue keeps the order and drops duplicates. A FIFO topic can\u2019t deliver straight to Lambda, so the queues sit between.',
        },
        {
          id: 'fifo-lambda',
          text: 'An SNS FIFO topic with two Lambda functions subscribed directly.',
          explanation:
            'FIFO topics deliver only to SQS queues. To reach Lambda, subscribe a queue and make it the function\u2019s event source.',
        },
        {
          id: 'standard-topic',
          text: 'A standard SNS topic with two SQS standard queues and consumers that sort by timestamp.',
          explanation:
            'Standard topics give best-effort ordering and at-least-once delivery. Sorting what a consumer has in hand can\u2019t fix an update that arrives later, and duplicates remain.',
        },
        {
          id: 'one-group',
          text: 'An SNS FIFO topic with one message group ID for every message.',
          explanation:
            'Each message group is limited to 300 messages per second and delivers strictly one message after another. One group for all updates would cap the topic far below 1,500 per second.',
        },
      ],
      answer: 'fifo-topic-queues',
    },
    {
      id: 'filter-guarantee',
      prompt:
        'A team uses an SNS FIFO topic with an SQS FIFO queue for each of two consumers. They add a filter policy to one subscription so it receives only wholesale updates. A reviewer says the delivery guarantee for that subscription has changed. Which statement is correct?',
      options: [
        {
          id: 'at-most-once',
          text: 'With a filter policy, delivery to that subscription is at-most-once, because messages can be filtered out.',
          explanation:
            'The exactly-once guarantee holds only when the subscription has no filter policy. With one, a message that doesn\u2019t match is not delivered, so the guarantee becomes at-most-once.',
        },
        {
          id: 'unchanged',
          text: 'Nothing changes. FIFO topics deliver exactly once whatever the filter policy.',
          explanation:
            'Filtering is one of the conditions for exactly-once delivery. A subscription with a filter policy is outside it.',
        },
        {
          id: 'now-at-least-once',
          text: 'Delivery becomes at-least-once, so duplicates are possible.',
          explanation:
            'Filtering doesn\u2019t add duplicates. Deduplication still applies. What changes is that a message can be filtered out.',
        },
        {
          id: 'not-allowed',
          text: 'FIFO topics don\u2019t support filter policies.',
          explanation:
            'FIFO topics support the same filtering as standard topics.',
        },
      ],
      answer: 'at-most-once',
    },
  ],
};

export const snsDelivery: Drill = {
  id: 'sns-delivery',
  questions: [
    {
      id: 'no-lost-messages',
      prompt:
        'An SNS topic delivers orders to an HTTPS endpoint that is sometimes down for maintenance. No order may be lost, and engineers must be told when delivery fails. Which combination meets these requirements?',
      options: [
        {
          id: 'dlq-alarm',
          text: 'Attach an SQS dead-letter queue to the subscription, and alarm on the DLQ\u2019s ApproximateNumberOfMessagesVisible.',
          explanation:
            'When the delivery policy is exhausted, or a client-side error occurs, SNS moves the message to the subscription\u2019s DLQ. The visible-message metric counts messages SNS moved there, so the alarm fires.',
        },
        {
          id: 'topic-dlq',
          text: 'Attach the dead-letter queue to the topic.',
          explanation:
            'A DLQ is attached to a subscription, not a topic, because delivery happens per subscription.',
        },
        {
          id: 'sent-alarm',
          text: 'Attach a DLQ to the subscription, and alarm on the DLQ\u2019s NumberOfMessagesSent.',
          explanation:
            'That metric doesn\u2019t count messages that SNS moves into the DLQ after failed deliveries, so the alarm would not fire.',
        },
        {
          id: 'other-region',
          text: 'Attach a DLQ in another Region for resilience.',
          explanation:
            'The subscription and its dead-letter queue must be in the same AWS account and Region.',
        },
      ],
      answer: 'dlq-alarm',
    },
    {
      id: 'retry-window',
      prompt:
        'A subscribed SQS queue is deleted by mistake and recreated a day later under the same name with a restrictive access policy. A reviewer asks how long SNS will keep retrying messages to this subscription. Which statement is most accurate?',
      options: [
        {
          id: 'client-error',
          text: 'SNS treats the policy-blocked delivery as a client-side error and doesn\u2019t retry it. Without a DLQ, the message is discarded.',
          explanation:
            'Client-side errors come from stale subscription metadata, such as a deleted endpoint or a changed policy. SNS doesn\u2019t retry them. A DLQ on the subscription is what keeps the messages.',
        },
        {
          id: 'twenty-three-days',
          text: 'SNS retries for up to 23 days, whatever the error.',
          explanation:
            '23 days is the schedule for server-side errors on SQS and Lambda endpoints. Client-side errors aren\u2019t retried.',
        },
        {
          id: 'six-hours',
          text: 'SNS retries 50 times over 6 hours.',
          explanation:
            'That schedule applies to customer managed endpoints such as email, SMS and mobile push. SQS is an AWS managed endpoint.',
        },
        {
          id: 'forever',
          text: 'SNS retries until the queue works again.',
          explanation:
            'Retries are bounded by the delivery policy, and some errors aren\u2019t retried at all.',
        },
      ],
      answer: 'client-error',
    },
  ],
};

export const snsDesign: Drill = {
  id: 'sns-design',
  questions: [
    {
      id: 'encrypted-alarm-topic',
      prompt:
        'A security rule requires all SNS topics to be encrypted with KMS. After encrypting the topic that CloudWatch alarms publish to with the AWS managed key alias/aws/sns, the alarms stop notifying anyone. What is the fix?',
      options: [
        {
          id: 'cmk',
          text: 'Switch the topic to a customer managed key and add a key policy statement that lets cloudwatch.amazonaws.com call kms:GenerateDataKey* and kms:Decrypt.',
          explanation:
            'AWS services that publish to an encrypted topic need a key policy that allows them. The AWS managed key\u2019s policy can\u2019t be edited, so a customer managed key is required.',
        },
        {
          id: 'turn-off',
          text: 'Turn encryption off for this topic.',
          explanation:
            'It would restore the alarms but break the stated security rule.',
        },
        {
          id: 'vpc-endpoint',
          text: 'Create an interface VPC endpoint for SNS.',
          explanation:
            'A VPC endpoint gives resources inside a VPC private access to publish. CloudWatch alarms don\u2019t publish from your VPC, and the failure is a key permission problem.',
        },
        {
          id: 'raw',
          text: 'Enable raw message delivery on the subscriptions.',
          explanation:
            'Raw delivery changes how messages are formatted for SQS, HTTP/S and Firehose subscribers. It has no effect on whether CloudWatch can publish.',
        },
      ],
      answer: 'cmk',
    },
    {
      id: 'right-service',
      prompt:
        'An application must send each new order to a billing worker fleet that processes at its own pace and may be unavailable for an hour, and also send an email to the on-call team when an order is over $50,000. Which design is the simplest that meets both needs?',
      options: [
        {
          id: 'topic-queue-email',
          text: 'Publish orders to an SNS topic. Subscribe an SQS queue for billing, and subscribe the on-call email address with a filter policy for large orders.',
          explanation:
            'The queue buffers orders for the billing fleet, and the filtered email subscription notifies people only about large orders. One publish serves both.',
        },
        {
          id: 'queue-only',
          text: 'Send orders to an SQS queue only, and have the billing workers send the emails.',
          explanation:
            'It works, but it puts notification logic in the workers, and SQS can\u2019t deliver email on its own.',
        },
        {
          id: 'https-direct',
          text: 'Subscribe the billing fleet\u2019s HTTPS endpoint and the email address to the topic, with no queue.',
          explanation:
            'An HTTP/S endpoint isn\u2019t a buffer. SNS retries only as far as the delivery policy allows, and the fleet can\u2019t choose when to read. A queue holds the orders until the fleet is back and reads at its own pace.',
        },
        {
          id: 'fifo-topic',
          text: 'Use an SNS FIFO topic and subscribe the email address.',
          explanation:
            'FIFO topics can\u2019t deliver to email, and ordering isn\u2019t a requirement here.',
        },
      ],
      answer: 'topic-queue-email',
    },
    {
      id: 'publish-limit',
      prompt:
        'A flash sale will publish 12,000 messages per second to standard SNS topics in us-west-2. The account\u2019s default publish quota there is 9,000 messages per second. Which approach handles the load?',
      options: [
        {
          id: 'batch-quota',
          text: 'Request a quota increase before the sale. Use PublishBatch to send up to 10 messages per request to reduce API calls.',
          explanation:
            'The publish limit is a soft limit counted in messages, so it must be raised for 12,000 per second. PublishBatch reduces the number of API calls but doesn\u2019t raise the message limit.',
        },
        {
          id: 'batch-only',
          text: 'Use PublishBatch alone. A batch counts as one message.',
          explanation:
            'The limit counts messages, not requests. A batch of 10 counts as 10 messages.',
        },
        {
          id: 'fifo-switch',
          text: 'Switch to FIFO topics, which have no account-level limit.',
          explanation:
            'FIFO topics have publish limits of their own, such as 300 messages per second per message group, and the quota page lists an account-level publish limit for them too. Switching type adds constraints without solving the quota.',
        },
        {
          id: 'larger-messages',
          text: 'Raise the topic\u2019s MaximumMessageSize to 1 MiB.',
          explanation:
            'Message size doesn\u2019t change the message rate limit.',
        },
      ],
      answer: 'batch-quota',
    },
  ],
};
