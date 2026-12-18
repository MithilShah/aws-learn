/**
 * Registry of service journeys, in the order the hub lists them. Each id
 * must match a folder in <repo>/journeys/ that contains an index.mdx.
 * The build fails if a folder isn't registered here, or vice versa.
 */
export interface Service {
  /** URL segment and journeys/ folder name, e.g. 'config' -> /aws/config/. */
  id: string;
  /** Official service name, e.g. 'AWS Config'. */
  name: string;
  /** Hub grouping. The hub lists services under their category heading. */
  category: ServiceCategory;
}

/**
 * The sections the hub groups journeys under, in the order they appear on
 * the hub. Add a service to a category by setting its `category` below; add
 * a new section by extending this list (sections with no services are hidden).
 */
export const CATEGORIES = ['Storage', 'Analytics', 'Networking', 'Application Integration', 'Governance'] as const;

export type ServiceCategory = (typeof CATEGORIES)[number];

export const SERVICES: readonly Service[] = [
  { id: 'sqs', name: 'Amazon SQS', category: 'Application Integration' },
  { id: 'sns', name: 'Amazon SNS', category: 'Application Integration' },
  { id: 'eventbridge', name: 'Amazon EventBridge', category: 'Application Integration' },
  { id: 'kinesis', name: 'Amazon Kinesis', category: 'Analytics' },
];
