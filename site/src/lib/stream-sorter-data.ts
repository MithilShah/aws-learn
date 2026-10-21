/**
 * The approaches and workloads for the <StreamSorter> on the comparison page.
 * Kept separate from the engine (stream-sorter.ts) so the question set and its
 * correct answers can be unit-tested. Answers follow the distinction the
 * Kinesis Data Streams and Amazon Data Firehose docs draw: Data Streams for
 * custom real-time consumers (with replay via retention), Data Firehose for
 * hands-off managed delivery to a destination, and a plain batch job when the
 * work doesn't need streaming at all.
 */
import type { StreamId, StreamQuestion } from './stream-sorter';

export const services: { id: StreamId; name: string; kind: string }[] = [
  { id: 'streams', name: 'Kinesis Data Streams', kind: 'Custom real-time consumers' },
  { id: 'firehose', name: 'Amazon Data Firehose', kind: 'Managed delivery to a destination' },
  { id: 'batch', name: 'A batch job', kind: 'No streaming needed' },
];

export const questions: StreamQuestion[] = [
  {
    id: 'custom-realtime',
    prompt: 'Build a custom real-time consumer that reacts to events within a second, with your own logic.',
    answer: 'streams',
    because: 'Writing your own low-latency consumer over a stream is exactly what Kinesis Data Streams is for.',
  },
  {
    id: 'load-to-s3',
    prompt: 'Just land streaming events in Amazon S3 continuously, without writing or running any consumer app.',
    answer: 'firehose',
    because: 'Hands-off, fully managed delivery of a stream into S3 is what Amazon Data Firehose does.',
  },
  {
    id: 'nightly-report',
    prompt: 'Process yesterday\u2019s log files once a night into a report; nothing needs to happen in real time.',
    answer: 'batch',
    because: 'Work that can wait and runs on a schedule is a batch job, not a streaming use case.',
  },
  {
    id: 'replay-consumers',
    prompt: 'Feed several independent consumers from one event stream and be able to replay recent records.',
    answer: 'streams',
    because: 'Multiple independent consumers plus replay within the retention window are Kinesis Data Streams features.',
  },
  {
    id: 'deliver-opensearch',
    prompt: 'Deliver streaming logs into OpenSearch (with optional S3 backup) with no code to maintain.',
    answer: 'firehose',
    because: 'Managed delivery to destinations like OpenSearch, with optional S3 backup, is an Amazon Data Firehose job.',
  },
  {
    id: 'monthly-aggregate',
    prompt: 'Compute a monthly total from data already sitting in storage, on a schedule.',
    answer: 'batch',
    because: 'A scheduled computation over data at rest is batch processing; there is no stream to consume.',
  },
];
