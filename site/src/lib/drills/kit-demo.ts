/**
 * A small drill for the component gallery and the browser tests. It draws on
 * the AWS Config journey (rules detect but don't block changes; Config records
 * configuration, CloudTrail records API calls), so its answers are already
 * verified against the docs that journey cites.
 */
import type { Drill } from '../scenario-drill';

export const kitDemo: Drill = {
  id: 'kit-demo',
  questions: [
    {
      id: 'who-changed',
      prompt:
        'A security group was opened to the internet overnight. The team needs to know which IAM principal made the change. Where should they look first?',
      options: [
        {
          id: 'cloudtrail',
          text: 'AWS CloudTrail event history',
          explanation: 'CloudTrail records API calls, including who made them, so it answers "who made the change?"',
        },
        {
          id: 'config',
          text: 'The AWS Config configuration timeline',
          explanation:
            'Config shows what the security group looked like before and after, but CloudTrail is the record of who made the API call.',
        },
        {
          id: 'cloudwatch',
          text: 'Amazon CloudWatch metrics for the instance',
          explanation: 'Metrics measure performance. They carry no record of configuration changes or callers.',
        },
        {
          id: 'flow-logs',
          text: 'VPC Flow Logs',
          explanation: 'Flow logs record network traffic, not the API call that changed the security group.',
        },
      ],
      answer: 'cloudtrail',
    },
    {
      id: 'block-change',
      prompt:
        'A team wants an AWS Config rule to stop anyone creating an unencrypted EBS volume. Will a Config rule do that on its own?',
      options: [
        {
          id: 'yes',
          text: 'Yes. A rule rejects the API call when the resource is non-compliant.',
          explanation: 'Config rules evaluate resources after the change is recorded. They report non-compliance but don\u2019t block the call.',
        },
        {
          id: 'no',
          text: 'No. A rule flags the volume as non-compliant after it exists.',
          explanation: 'Right: Config rules detect problems, they don\u2019t prevent changes. Remediation can fix the resource afterwards.',
        },
      ],
      answer: 'no',
    },
  ],
};
