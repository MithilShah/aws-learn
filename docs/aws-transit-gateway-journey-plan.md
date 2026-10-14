# Journey Plan: AWS Transit Gateway

Per-service design decisions for the Transit Gateway journey. The reusable mechanics for adding a
journey (registering the service, frontmatter schema, ordering rules, the `npm run verify` gate)
live in the repo `README.md` and are not repeated here. This file records only what is specific to
Transit Gateway: the steps, the visuals, the facts that shape the content, and the task breakdown.

## Audience and scope

Beginners who know roughly what a VPC is and have met VPC peering, and now need to understand what
a transit gateway is *for*. The journey leads with the problem (a mesh of peerings doesn't scale)
so the hub-and-spoke idea has something to stand against. Out of scope for now: Transit Gateway
Multicast, Cloud WAN, Network Manager, flow logs, detailed pricing numbers, and hands-on console
or CLI walkthroughs.

## Sources

Every claim is checked against official AWS documentation only:

- What is AWS Transit Gateway for Amazon VPC — <https://docs.aws.amazon.com/vpc/latest/tgw/what-is-transit-gateway.html>
- How AWS Transit Gateway works — <https://docs.aws.amazon.com/vpc/latest/tgw/how-transit-gateways-work.html>
- AWS Transit Gateway FAQs — <https://aws.amazon.com/transit-gateway/faqs/>

`lastVerified` on every page is 2026-10-14.

## Facts from the docs that shape the content

- A transit gateway is a **Regional virtual router** that forwards traffic at **layer 3** from the
  destination IP address. It scales elastically with traffic.
- Attachment types: **VPC**, **VPN** (Site-to-Site), **Direct Connect gateway**, **peering**
  (another transit gateway, including cross-Region), and **Connect** (SD-WAN / third-party
  appliances).
- A VPC attachment enables one or more **Availability Zones**, with **exactly one subnet per
  zone**; the transit gateway places a network interface in each. Resources reach the hub through
  the interface in their own zone. AWS recommends enabling multiple zones. **Appliance mode** pins
  a flow to one zone for stateful appliances.
- A transit gateway has a **default route table**. **Association** sets the single route table an
  attachment uses; a route table can have zero-to-many attachments. **Propagation** writes an
  attachment's routes into a route table. By default new attachments both associate with and
  propagate into the default route table.
- For a VPC attachment, the VPC CIDRs **propagate** into the TGW route table, but you must add a
  **static route in the VPC's own route table** to send traffic to the TGW. VPN/Direct Connect
  exchange routes over **BGP**.
- **Static routes beat propagated routes** for the same destination. **Blackhole routes** drop
  matching traffic.
- **Segmentation** is done with multiple route tables, not multiple transit gateways: give each
  environment a route table and control what propagates into it.
- **Peering** attachments do **not** propagate routes dynamically — you add a **static route**
  pointing at the peering attachment. Inter-Region traffic rides the AWS global infrastructure and
  is encrypted at the physical layer.
- **MTU**: 8500 bytes between VPC/Direct Connect/Connect/peering attachments; 1500 bytes over VPN.
- **Pricing shape**: hourly per attachment + data processed. (No dollar figures in the content.)
- **VPC peering is not transitive**; a transit gateway routes between all attachments. This is the
  decisive contrast in the final step.

## Page plan

| Step | Slug | Target search phrase | Visuals (all reusable kit) |
|---|---|---|---|
| Overview | `index` | AWS Transit Gateway tutorial for beginners | — |
| 1 | `what-is-transit-gateway` | What is AWS Transit Gateway | Figure+Diagram: mesh (6 peering links) vs hub-and-spoke (4 attachments) |
| 2 | `attachments` | Transit gateway attachments | Tabs: 5 attachment types; Figure+Diagram: VPC attachment with one subnet per AZ |
| 3 | `route-tables-and-routing` | Transit gateway route table | Figure+**Stepper**: 4-stage packet walkthrough VPC A → hub → route lookup → VPC B |
| 4 | `network-segmentation` | Transit gateway network segmentation | Figure+Diagram: prod/dev route tables both reaching a shared-services VPC |
| 5 | `peering-and-multi-region` | Transit gateway peering | Figure+Diagram: two Regional TGWs joined by a peering attachment |
| 6 | `transit-gateway-vs-vpc-peering` | Transit Gateway vs VPC peering | Figure+Diagram: non-transitive peering vs hub; comparison table; Tabs: when to use which |

## Key design decisions

- **No new components.** The journey is built entirely from the existing visual kit
  (`Diagram`, `ServiceNode`, `Arrow`, `Figure`, `Callout`, `KeyTerms`/`Term`, `Tabs`/`TabPanel`,
  `Stepper`, `StepLink`). The only interactive visual is the route-table **Stepper**, which has a
  full static fallback (all stages listed) with no JavaScript. This avoids adding `src/scripts`,
  `src/lib` and test files for a one-off.
- **The final comparison uses a table + Tabs, not a scored sorter.** A `ServiceSorter`-style
  exercise would require new `*-data.ts` / `*.ts` / test files. The "not transitive" idea is better
  carried by a single diagram contrasting the two shapes, so the step uses a Figure, a comparison
  table and a `when to use which` Tabs block instead.
- **Lead with the problem.** Step 1 opens on the peering mesh so hub-and-spoke has a foil, and the
  journey closes by returning to that same comparison in step 6 — bookending the narrative.
- **Association vs propagation is the spine.** Steps 3, 4 and 5 all lean on the same two rules
  (association = which table an attachment uses; propagation = whose routes a table learns), so
  segmentation and peering read as consequences rather than new material.

## Tasks (each a reviewable local commit, Conventional Commits, never pushed)

1. Register `transit-gateway` in `site/src/data/services.ts` (after `s3`).
2. Write `journeys/transit-gateway/index.mdx` and the six step pages, each with frontmatter, a
   `## Key terms` section and at least one callout, checking every fact against the sources above.
3. Update `site/tests-dist/site.test.ts`: add the seven `transit-gateway` paths to the built-page
   list and bump the Pagefind body count from 14 to 21 (three journeys × seven pages).
4. `cd site && npm run verify` and fix anything it flags.
5. Add this plan to `docs/`.

Suggested commit: `feat(transit-gateway): add the AWS Transit Gateway journey`.
