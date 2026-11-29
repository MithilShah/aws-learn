// Components available in every journey MDX file without an import.
// Pages render content with <Content components={mdxComponents} />.
import Arrow from './Arrow.astro';
import BacklogCalculator from './BacklogCalculator.astro';
import Callout from './Callout.astro';
import Diagram from './Diagram.astro';
import Figure from './Figure.astro';
import KeyTerms from './KeyTerms.astro';
import ScenarioDrill from './ScenarioDrill.astro';
import ServiceNode from './ServiceNode.astro';
import StepLink from './StepLink.astro';
import Stepper from './Stepper.astro';
import TabPanel from './TabPanel.astro';
import Tabs from './Tabs.astro';
import Term from './Term.astro';
import VisibilityTimeline from './VisibilityTimeline.astro';

export const mdxComponents = {
  Arrow,
  BacklogCalculator,
  Callout,
  Diagram,
  Figure,
  KeyTerms,
  ScenarioDrill,
  ServiceNode,
  StepLink,
  Stepper,
  TabPanel,
  Tabs,
  Term,
  VisibilityTimeline,
};
