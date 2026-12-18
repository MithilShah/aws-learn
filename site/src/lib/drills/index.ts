/**
 * Registry of <ScenarioDrill> question sets, looked up by id from MDX:
 *   <ScenarioDrill drill="kit-demo" />
 * Add a journey's drills in their own file (e.g. drills/sqs.ts) and list them
 * here. Every drill is validated by tests/scenario-drill.test.ts, and the
 * component refuses to build with an unknown id or an invalid drill.
 */
import type { Drill } from '../scenario-drill';
import {
  eventbridgeCrossAccount,
  eventbridgeDelivery,
  eventbridgeDesign,
  eventbridgeOrdering,
  eventbridgePatterns,
} from './eventbridge';
import {
  kinesisCapacity,
  kinesisConsumers,
  kinesisDelivery,
  kinesisPartitionKeys,
  kinesisPipelines,
} from './kinesis';
import { kitDemo } from './kit-demo';
import { snsDelivery, snsDesign, snsFanout, snsFifo, snsFiltering } from './sns';
import { sqsDeadLetter, sqsDesign, sqsScaling, sqsStandardVsFifo, sqsVisibility } from './sqs';

export const drills: readonly Drill[] = [kitDemo, sqsStandardVsFifo, sqsVisibility, sqsDeadLetter, sqsScaling, sqsDesign, snsFanout, snsFiltering, snsFifo, snsDelivery, snsDesign, eventbridgePatterns, eventbridgeDelivery, eventbridgeOrdering, eventbridgeCrossAccount, eventbridgeDesign, kinesisPartitionKeys, kinesisCapacity, kinesisConsumers, kinesisDelivery, kinesisPipelines];

export function getDrill(id: string): Drill | undefined {
  return drills.find((d) => d.id === id);
}
