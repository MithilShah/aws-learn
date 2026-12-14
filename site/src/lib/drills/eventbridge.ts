/**
 * Practice scenarios for the Amazon EventBridge journey. Original questions
 * written from the EventBridge User Guide, the EventBridge API Reference, the
 * EventBridge Scheduler User Guide, the AWS Health User Guide and the
 * CloudWatch User Guide (verified 2026-12-13): event patterns, retries and
 * dead-letter queues, archive and replay, ordering and deduplication,
 * cross-account and cross-Region routing, and operational automation.
 */
import type { Drill } from '../scenario-drill';

export const eventbridgePatterns: Drill = {
  id: 'eventbridge-patterns',
  questions: [
    {
      id: 'content-routing',
      prompt:
        'Checkout publishes OrderPlaced events to a Classic custom bus. The fraud team wants only orders whose detail.total is over 1,000 and whose detail.country is not "US". Other teams want other subsets, and checkout must not change for each new consumer. What should the architect do?',
      options: [
        {
          id: 'per-type-bus',
          text: 'Create a separate bus for high-value international orders and have checkout publish those events to it.',
          explanation:
            'This puts routing logic in the producer, which must then change for every new subset a consumer wants.',
        },
        {
          id: 'consumer-filter',
          text: 'Send every event to the fraud team\u2019s Lambda function and discard the orders it doesn\u2019t need.',
          explanation:
            'It works, but the function is invoked and billed for every order. A pattern does this selection inside EventBridge.',
        },
        {
          id: 'pattern',
          text: 'Create a rule whose pattern uses numeric > 1000 on detail.total and anything-but "US" on detail.country.',
          explanation:
            'Patterns match the content of the event, including fields inside detail. Fields combine with AND, so the rule matches only orders that meet both conditions, and checkout doesn\u2019t change.',
        },
        {
          id: 'wildcard-account',
          text: 'Create a rule with "account": ["*"] and filter the country in the target.',
          explanation:
            'A * in the account field never matches, because * never appears in an event\u2019s account field. This rule would match nothing.',
        },
      ],
      answer: 'pattern',
    },
    {
      id: 'spoofed-source',
      prompt:
        'A Custom Event Bus is shared with several application accounts that publish to it. A subscriber in the security account must react only to genuine Amazon S3 Object Created events that arrive through an event source. Which filter proves that an event came from S3?',
      options: [
        {
          id: 'system-metadata',
          text: 'A SYSTEM_METADATA filter that matches aws:Source equal to "aws.s3".',
          explanation:
            'EventBridge writes aws:Source itself, and no publish call can set a value that begins with aws., so matching it by value proves the origin.',
        },
        {
          id: 'data-source',
          text: 'A DATA filter that matches source equal to "aws.s3".',
          explanation:
            'The source field in the event data is part of the payload, and any publisher can write "aws.s3" into its own payload.',
        },
        {
          id: 'metadata',
          text: 'A METADATA filter that matches a key named origin with the value s3.',
          explanation:
            'METADATA holds key-value pairs that publishers set with PutRawEvents. Any publisher could set the same pair.',
        },
        {
          id: 'wildcard',
          text: 'A DATA filter with a wildcard on resources matching "arn:aws:s3:::*".',
          explanation:
            'Subscriber filters reject wildcards. And a payload\u2019s resources field can be written by any publisher.',
        },
      ],
      answer: 'system-metadata',
    },
  ],
};

export const eventbridgeDelivery: Drill = {
  id: 'eventbridge-delivery',
  questions: [
    {
      id: 'outage-loss',
      prompt:
        'A team migrates its Classic rules to Custom Event Bus subscribers, copying each pattern and target and changing nothing else. During a 40-minute outage of an internal API, the subscriber that delivers to that API\u2019s API Gateway endpoint loses events, and its EventsDropped metric rises. The Classic rule it replaced kept every event through similar outages. What explains this, and what fixes it?',
      options: [
        {
          id: 'fifo-dlq',
          text: 'The subscriber needs a FIFO dead-letter queue. Attach one and the events will be retried.',
          explanation:
            'A dead-letter queue keeps a record of events after retries run out; it doesn\u2019t extend the retries. A FIFO queue is only needed for a FIFO subscriber.',
        },
        {
          id: 'retry-default',
          text: 'A subscriber retries for 300 seconds and 5 attempts by default, not 24 hours and 185 attempts. Set MaxEventAgeInSeconds to 86,400 and add a dead-letter queue.',
          explanation:
            'This is the default that changed. Events failing for more than 5 minutes ran out of retries and, with no dead-letter queue, were dropped. A day of retries plus a dead-letter queue restores the old behavior and keeps a record of anything that still fails.',
        },
        {
          id: 'archive',
          text: 'The bus needs an archive. Create one so failed events are kept.',
          explanation:
            'Archives belong to Classic buses. A Custom Event Bus already retains events, and retention doesn\u2019t change how long a subscriber retries.',
        },
        {
          id: 'throttle',
          text: 'The bus exceeded its PutEvents quota. Request a quota increase.',
          explanation:
            'Publishing succeeded; the losses were deliveries to one target. EventsDropped counts events that exhausted their retries with no dead-letter queue.',
        },
      ],
      answer: 'retry-default',
    },
    {
      id: 'reprocess-week',
      prompt:
        'A bug in billing\u2019s consumer mis-processed a week of OrderPlaced events. The events came through a rule on a Classic bus that has had an archive with no pattern since launch. The bug is now fixed. How should the team reprocess the week\u2019s events with the least effort?',
      options: [
        {
          id: 'new-rule',
          text: 'Create a new rule for billing; it will receive the past week\u2019s events.',
          explanation:
            'A Classic bus doesn\u2019t retain events. A new rule sees only events that arrive after it exists.',
        },
        {
          id: 'dlq',
          text: 'Read the events from the rule target\u2019s dead-letter queue.',
          explanation:
            'The deliveries succeeded; the consumer processed them wrongly. A dead-letter queue holds only events that EventBridge failed to deliver.',
        },
        {
          id: 'replay',
          text: 'Start a replay of the archive for that week, limited to billing\u2019s rule.',
          explanation:
            'A replay sends archived events from a time range back to the source bus, and can be limited to named rules, so only billing gets them again. Replayed events carry replay-name, so the consumer can tell them apart.',
        },
        {
          id: 'cross-region',
          text: 'Forward the archive to a bus in another Region and replay it there.',
          explanation:
            'Archived events can be replayed only to their source bus, and this adds work without any benefit.',
        },
      ],
      answer: 'replay',
    },
    {
      id: 'dlq-type',
      prompt:
        'An architect configures a dead-letter queue for a Classic rule target and chooses an existing SQS FIFO queue in another Region, to keep failed events in order. The configuration doesn\u2019t work. What two changes are needed?',
      options: [
        {
          id: 'same-region-standard',
          text: 'Use a standard queue, and put it in the same Region as the rule.',
          explanation:
            'Classic rule dead-letter queues must be standard queues, and they must be in the Region where the rule is. A queue in another account is allowed if its policy lets EventBridge send to it.',
        },
        {
          id: 'same-account',
          text: 'Put the queue in the same account, and turn on content-based deduplication.',
          explanation:
            'A queue in another account can work with the right queue policy, and deduplication doesn\u2019t make a FIFO queue acceptable as a Classic dead-letter queue.',
        },
        {
          id: 'kms',
          text: 'Encrypt the queue with a customer managed key, and give the rule a role.',
          explanation:
            'Neither addresses the problem: Classic dead-letter queues don\u2019t support FIFO queues, and the queue must be in the rule\u2019s Region.',
        },
        {
          id: 'subscriber',
          text: 'Nothing can fix it; Classic rules don\u2019t support dead-letter queues.',
          explanation:
            'Classic rule targets do support dead-letter queues. They must be standard queues in the rule\u2019s Region.',
        },
      ],
      answer: 'same-region-standard',
    },
  ],
};

export const eventbridgeOrdering: Drill = {
  id: 'eventbridge-ordering',
  questions: [
    {
      id: 'per-account-order',
      prompt:
        'A payments service publishes events for many customer accounts to a Custom Event Bus. The ledger must apply each customer account\u2019s events in the order they were published. Events for different customers can be processed in any order, and throughput must scale with the number of customers. What design meets this?',
      options: [
        {
          id: 'classic-fifo-queue',
          text: 'Use a Classic bus with a rule that targets an SQS FIFO queue with a fixed MessageGroupId.',
          explanation:
            'A Classic bus doesn\u2019t preserve publish order, and one fixed group would serialize every customer\u2019s events behind each other.',
        },
        {
          id: 'single-group',
          text: 'Publish every event with the same EventGroupId and use a FIFO subscriber.',
          explanation:
            'Order would hold, but everything would share one group\u2019s throughput limit of 1,500 per second, which can\u2019t be raised.',
        },
        {
          id: 'unordered',
          text: 'Use an UNORDERED subscriber and sort the events in the ledger by timestamp.',
          explanation:
            'Timestamps from distributed producers don\u2019t give a reliable order, and the ledger would have to buffer and re-sort.',
        },
        {
          id: 'group-per-account',
          text: 'Publish with the customer account number as the EventGroupId and use a FIFO subscriber with a synchronous target.',
          explanation:
            'A FIFO subscriber orders within each event group. One group per customer keeps each customer\u2019s events in order while different customers flow in parallel, and a synchronous target, such as Lambda with REQUEST_RESPONSE, keeps the order through processing.',
        },
      ],
      answer: 'group-per-account',
    },
    {
      id: 'dedup-nothing',
      prompt:
        'A producer publishes to a Custom Event Bus with PutRawEvents and DeduplicationType CONTENT_BASED. It retries timed-out requests within a few seconds, and duplicates still reach the subscribers. Each entry carries the same payload on a retry, plus a Metadata key with the time the entry was sent. What should the team change?',
      options: [
        {
          id: 'longer-window',
          text: 'Raise the deduplication window from 5 to 15 minutes.',
          explanation:
            'The 300-second window is fixed, and the retries already arrive within it. They aren\u2019t being recognized as duplicates.',
        },
        {
          id: 'dedup-id',
          text: 'Set SystemMetadata.DeduplicationId on each entry to the producer\u2019s idempotency key, or remove the timestamp from Metadata.',
          explanation:
            'Content-based deduplication compares the payload and the Metadata map. A per-send timestamp makes every entry unique. A stable deduplication ID, or stable metadata, lets EventBridge suppress the retry within 5 minutes.',
        },
        {
          id: 'fifo-subscriber',
          text: 'Change the subscribers to FIFO.',
          explanation:
            'FIFO subscribers order delivery; they don\u2019t remove duplicate events that were accepted onto the bus.',
        },
        {
          id: 'putevents',
          text: 'Switch the producer to PutEvents, which deduplicates automatically.',
          explanation:
            'PutEvents takes the same deduplication inputs as PutRawEvents, and neither deduplicates unless you set them. Switching APIs would also change the event shape every filter depends on.',
        },
      ],
      answer: 'dedup-id',
    },
  ],
};

export const eventbridgeCrossAccount: Drill = {
  id: 'eventbridge-cross-account',
  questions: [
    {
      id: 'central-ops',
      prompt:
        'An organization has 200 accounts in AWS Organizations, all using the Classic model. The operations team wants every CloudWatch alarm state change from every account delivered to one bus in its operations account, and new accounts should be covered without editing a policy each time. What should the architect configure?',
      options: [
        {
          id: 'org-policy',
          text: 'A resource policy on the operations bus that allows PutEvents from the organization ID, and in each account a rule on the default bus that forwards alarm events to it with an IAM role.',
          explanation:
            'Granting the organization covers new accounts automatically. Each account forwards with a rule, and new cross-account bus targets need a role, which also lets SCPs govern who can send.',
        },
        {
          id: 'chain',
          text: 'Forward from each account to a regional hub account, then forward from each hub to the operations account.',
          explanation:
            'Events forwarded from one account aren\u2019t delivered on to a third account. The second hop would drop them.',
        },
        {
          id: 'rules-in-ops',
          text: 'In the operations account, create rules on its own default bus that match alarm events from the other accounts.',
          explanation:
            'A bus receives only events sent to it. The other accounts\u2019 alarm events go to their own default buses unless something forwards them.',
        },
        {
          id: 'per-account-policy',
          text: 'A resource policy on the operations bus listing all 200 account IDs, and a forwarding rule without a role in each account.',
          explanation:
            'Listing accounts means editing the policy for every new account, and new cross-account bus targets need an IAM role.',
        },
      ],
      answer: 'org-policy',
    },
    {
      id: 'team-subscribers',
      prompt:
        'A platform team runs an orders Custom Event Bus in us-east-1. Fulfillment, billing and analytics, each in its own account in the same Region, want to choose their own events and targets without asking the platform team for changes. The platform team must be able to stop any consumer. What should it do?',
      options: [
        {
          id: 'subscriber-to-other-account',
          text: 'Create a subscriber for each team that targets a queue in that team\u2019s account.',
          explanation:
            'EventBridge rejects a subscriber whose target is in another account. And the platform team would still write every consumer\u2019s routing.',
        },
        {
          id: 'ram-subscribe',
          text: 'Share the bus with AWS RAM using AWSRAMEventBridgeEventBusV2SubscribeOnly. Each team creates its own subscribers, and the platform team revokes any with RevokeResource.',
          explanation:
            'The teams create and own their subscribers on the shared bus, so the platform team writes no routing for them, and it can withdraw any subscriber. Removing the share alone wouldn\u2019t stop subscribers that already exist.',
        },
        {
          id: 'global-endpoint',
          text: 'Create a global endpoint for the bus and give each team its ID.',
          explanation:
            'Global endpoints are for Regional failover of publishing, and they reject Custom Event Bus ARNs.',
        },
        {
          id: 'publish-only',
          text: 'Share the bus with AWS RAM using AWSRAMEventBridgeEventBusV2PublishOnly.',
          explanation:
            'PublishOnly lets the teams publish to the bus and describe it, not create subscribers.',
        },
      ],
      answer: 'ram-subscribe',
    },
    {
      id: 'regional-failover',
      prompt:
        'Producers publish custom events to a Classic bus in us-east-1. If EventBridge in that Region is impaired, publishing must move to us-west-2 automatically and come back when it recovers, losing no more than about 7 minutes of events. What should the architect use?',
      options: [
        {
          id: 'manual-switch',
          text: 'A second bus in us-west-2, with producers switching their endpoint when an alarm fires.',
          explanation:
            'Every producer needs failover logic, and nothing routes events back automatically. Global endpoints do this for you.',
        },
        {
          id: 'cross-region-rule',
          text: 'A rule on the us-east-1 bus that forwards every event to a bus in us-west-2.',
          explanation:
            'The rule runs in us-east-1, so it fails along with the Region it is meant to protect against.',
        },
        {
          id: 'global-endpoint-replication',
          text: 'A global endpoint with a Route 53 health check, a same-named bus in both Regions, and event replication turned on.',
          explanation:
            'A global endpoint fails custom events over to the secondary Region with an RTO and RPO of 360 seconds, at most 420. Replication is needed for automatic recovery back to the primary.',
        },
        {
          id: 'archive',
          text: 'An archive on the us-east-1 bus, replayed into us-west-2 during an outage.',
          explanation:
            'Archives replay only to their source bus, and the archive is in the impaired Region.',
        },
      ],
      answer: 'global-endpoint-replication',
    },
  ],
};

export const eventbridgeDesign: Drill = {
  id: 'eventbridge-design',
  questions: [
    {
      id: 'auto-remediate',
      prompt:
        'When the CloudWatch alarm orders-api-5xx goes into ALARM, the operations team wants a Systems Manager Automation runbook to restart the service and the on-call engineer to be paged, with no custom polling code. What is the simplest design?',
      options: [
        {
          id: 'poll',
          text: 'A Lambda function on a 1-minute schedule that calls DescribeAlarms and starts the runbook when the alarm is in ALARM.',
          explanation:
            'This is the polling code the team wants to avoid, and it can take up to a minute to react.',
        },
        {
          id: 'logs',
          text: 'A metric filter on CloudTrail logs that detects the alarm and starts the runbook.',
          explanation:
            'CloudTrail records API calls, not alarm evaluations, and a metric filter can\u2019t start a runbook.',
        },
        {
          id: 'pipe',
          text: 'An EventBridge pipe from the alarm to Systems Manager.',
          explanation:
            'Pipes take sources such as SQS queues and streams, not CloudWatch alarms. Alarm events arrive on the default bus.',
        },
        {
          id: 'rule',
          text: 'A rule on the default bus matching CloudWatch Alarm State Change for that alarm with state ALARM, with an SSM Automation target and an SNS topic target.',
          explanation:
            'CloudWatch sends alarm state change events to EventBridge and guarantees their delivery. One rule can have up to five targets, so it can start the runbook and notify the topic.',
        },
      ],
      answer: 'rule',
    },
    {
      id: 'health-org',
      prompt:
        'A company with 80 accounts in AWS Organizations wants one team to receive AWS Health events for scheduled maintenance in every account, and to open tickets from them automatically. What should the architect set up?',
      options: [
        {
          id: 'org-view',
          text: 'Turn on AWS Health organizational view, and in the delegated administrator account create EventBridge rules for the Health events that target the ticketing function.',
          explanation:
            'Organizational view gives the management or delegated administrator account one feed of Health events for every account in the organization, so the rules live in one place.',
        },
        {
          id: 'one-rule-each',
          text: 'In each account, create an EventBridge rule in us-east-1 only.',
          explanation:
            'Region-specific Health events arrive in their own Region and its backup Region, so a us-east-1 rule misses most of them. It also means 80 sets of rules to maintain.',
        },
        {
          id: 'scheduler',
          text: 'An EventBridge Scheduler schedule that calls the Health API in every account each hour.',
          explanation:
            'This polls instead of reacting, and needs cross-account roles in every account. Health already publishes events.',
        },
        {
          id: 'member-rules',
          text: 'Turn on organizational view, and create the Health rules in each of the 80 member accounts.',
          explanation:
            'Organizational view sends the combined feed to the management or delegated administrator account. Rules in member accounts still see only their own account\u2019s events, so the team would manage 80 sets of rules.',
        },
      ],
      answer: 'org-view',
    },
    {
      id: 'right-tool',
      prompt:
        'Orders arrive in an SQS queue. Each order must be enriched with the customer\u2019s address from an internal HTTPS API and then started as a Step Functions workflow. The team wants no custom code to poll the queue or call the API. Which option fits?',
      options: [
        {
          id: 'bus-rule',
          text: 'An event bus rule with the SQS queue as its source.',
          explanation:
            'Event buses receive events from AWS services, partners and PutEvents. They don\u2019t poll SQS queues.',
        },
        {
          id: 'scheduler',
          text: 'An EventBridge Scheduler schedule that reads the queue every minute.',
          explanation:
            'Scheduler invokes a target on a schedule. It doesn\u2019t consume a queue or enrich messages.',
        },
        {
          id: 'pipe',
          text: 'An EventBridge pipe with the queue as source, an API destination as enrichment, and the state machine as target.',
          explanation:
            'Pipes are built for this point-to-point case: one source, optional filtering, synchronous enrichment, and one target, with no integration code.',
        },
        {
          id: 'lambda',
          text: 'A Lambda function with the queue as an event source that calls the API and starts the workflow.',
          explanation:
            'It works, but it\u2019s the custom glue code the team wants to avoid.',
        },
      ],
      answer: 'pipe',
    },
  ],
};
