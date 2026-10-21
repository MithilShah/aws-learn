/**
 * The services and workloads for the <AnalyticsSorter> on the comparison page.
 * Kept separate from the engine (analytics-sorter.ts) so the question set and
 * its correct answers can be unit-tested. Every answer follows the "When
 * should I use Athena?" guidance, which distinguishes Athena (ad-hoc SQL over
 * S3), Amazon Redshift (data warehouse) and Amazon EMR (custom big-data
 * frameworks such as Spark, Hadoop and Presto).
 */
import type { AnalyticsId, AnalyticsQuestion } from './analytics-sorter';

export const services: { id: AnalyticsId; name: string; kind: string }[] = [
  { id: 'athena', name: 'Amazon Athena', kind: 'Ad-hoc SQL over S3' },
  { id: 'redshift', name: 'Amazon Redshift', kind: 'Data warehouse' },
  { id: 'emr', name: 'Amazon EMR', kind: 'Big-data frameworks' },
];

export const questions: AnalyticsQuestion[] = [
  {
    id: 'adhoc-logs',
    prompt: 'Run a quick, one-off SQL query over web logs sitting in S3 to troubleshoot an issue.',
    answer: 'athena',
    because: 'Interactive, ad-hoc SQL over data in S3 with no infrastructure to manage is exactly what Athena is for.',
  },
  {
    id: 'bi-warehouse',
    prompt: 'Power a company BI dashboard with fast, repeated queries over structured data loaded into one place.',
    answer: 'redshift',
    because: 'A data warehouse that stores structured data for fast, repeated analytics is Amazon Redshift.',
  },
  {
    id: 'custom-spark',
    prompt: 'Run custom Apache Spark jobs for machine learning over very large datasets, with control over the cluster.',
    answer: 'emr',
    because: 'Custom code on big-data frameworks like Spark, with control over the cluster, is what Amazon EMR provides.',
  },
  {
    id: 'no-infra-sql',
    prompt: 'Let an analyst query a new dataset in S3 with SQL today, without setting up or managing any servers.',
    answer: 'athena',
    because: 'Athena needs no servers or clusters — define a table and query S3 right away.',
  },
  {
    id: 'hadoop-presto',
    prompt: 'Run a scale-out Hadoop and Presto pipeline with specific compute, memory and software configured.',
    answer: 'emr',
    because: 'Full control over cluster configuration for Hadoop, Spark or Presto is an Amazon EMR workload.',
  },
  {
    id: 'joins-reporting',
    prompt: 'Serve complex, frequently repeated reporting queries with consistent, low-latency performance.',
    answer: 'redshift',
    because: 'Consistent, high-performance repeated analytics over curated data is the data-warehouse job Amazon Redshift does.',
  },
];
