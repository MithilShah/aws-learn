# Journey Plan: Amazon VPC

Per-service design decisions for the Amazon VPC journey. The reusable mechanics for adding a
journey (registering the service, frontmatter schema, ordering rules, the `npm run verify` gate)
live in the repo `README.md` and are not repeated here. This file records only what is specific to
Amazon VPC: the steps, the visuals, the facts that shape the content, and the task breakdown.

## Audience and scope

Beginners who have heard that AWS resources "run in a VPC" but don't yet know what a VPC actually
is or what pieces it's made of. They may know roughly what an IP address and a subnet are. This is
the **foundational networking journey** for the site — the other network journeys (Transit Gateway,
PrivateLink) assume a VPC already exists, so this one builds that mental model from nothing: an
isolated virtual network, carved into subnets across Availability Zones, with route tables and
gateways deciding where traffic goes, and security groups and network ACLs deciding what's allowed.

Out of scope for now: IPv6/dual-stack addressing rules, IPAM, CIDR-block sizing math, DHCP option
sets, VPC endpoints (covered by the PrivateLink journey), Site-to-Site VPN / Direct Connect,
Traffic Mirroring, Flow Logs internals, Local/Wavelength/Outposts zones, and hands-on console or
CLI walkthroughs. Transit Gateway gets only a one-line pointer to its own journey.

## Sources

Every claim is checked against official AWS documentation only:

- What is Amazon VPC? — <https://docs.aws.amazon.com/vpc/latest/userguide/what-is-amazon-vpc.html>
- Subnets for your VPC — <https://docs.aws.amazon.com/vpc/latest/userguide/configure-subnets.html>
- Route tables for your VPC — <https://docs.aws.amazon.com/vpc/latest/userguide/VPC_Route_Tables.html>
- Connect to the internet using an internet gateway — <https://docs.aws.amazon.com/vpc/latest/userguide/VPC_Internet_Gateway.html>
- Control traffic to your AWS resources using security groups — <https://docs.aws.amazon.com/vpc/latest/userguide/security-groups.html>
- Control traffic to subnets using network ACLs — <https://docs.aws.amazon.com/vpc/latest/userguide/vpc-network-acls.html>
- What is VPC peering? — <https://docs.aws.amazon.com/vpc/latest/peering/what-is-vpc-peering.html>

`lastVerified` on every page is 2026-10-20.

## Facts from the docs that shape the content

- A **VPC** is a **logically isolated** virtual network dedicated to your AWS account, resembling a
  traditional on-premises network. Your account has a **default VPC in each Region**, and you can
  create more. **There's no charge for a VPC itself** — charges apply to components like NAT
  gateways. A VPC spans **all the Availability Zones in its Region**.
- A **subnet** is a **range of IP addresses in your VPC**, and each subnet must reside **entirely
  within a single Availability Zone** (it cannot span zones). Spreading resources across subnets in
  different AZs protects against a single-AZ failure. A subnet's **type is determined by its
  routing**: a **public subnet** has a direct route to an internet gateway; a **private subnet**
  does not and needs a NAT device to reach the internet; VPN-only and isolated subnets also exist.
- A **route table** is the "traffic controller": a set of **routes**, each a **destination**
  (CIDR block or prefix list) plus a **target** (internet gateway, NAT gateway, VPC peering
  connection, VPN connection, …). Traffic is routed by its destination IP. The **main route table**
  is created with the VPC; every subnet is associated with one route table (the main one by
  default), and you can create custom ones for granular control.
- An **internet gateway** is a horizontally scaled, redundant, highly available VPC component that
  allows communication between the VPC and the internet (IPv4 and IPv6). It **provides a target in
  route tables** for internet-bound traffic and performs **one-to-one NAT** for IPv4. A subnet is
  "public" precisely because its route table has a `0.0.0.0/0` route to the internet gateway;
  without that route it's private. Instances still need a public/Elastic IP to use the IGW.
- A private subnet reaches the internet outbound-only through a **NAT device** (e.g. a NAT gateway):
  instances can initiate outbound connections, but the internet cannot initiate connections back in.
- **Security groups are stateful**: if inbound traffic is allowed to a resource, the responses are
  automatically allowed regardless of outbound rules. They attach to resources (e.g. ENIs / EC2
  instances) and have allow-only rules.
- **Network ACLs are stateless**: responses to allowed traffic are *not* automatically allowed — you
  must permit both directions. A NACL operates at the **subnet** level, is evaluated by **rule
  number** (lowest first, first match wins), and can **allow or deny**. Each subnet is associated
  with exactly one NACL (the default one if not set). Security groups usually suffice; NACLs are an
  optional extra layer.
- A **VPC peering connection** is a networking connection between **two VPCs** that routes traffic
  using **private IP addresses**, as if the instances were in the same network. It is **neither a
  gateway nor a VPN** and has **no single point of failure or bandwidth bottleneck**. It works
  across accounts and across Regions (inter-Region peering stays on the AWS backbone, off the public
  internet). Peering is **one-to-one and non-transitive** — to connect many VPCs through a hub, use
  a **transit gateway** (its own journey on this site).

## Page plan

| Step | Slug | Target search phrase | Visuals (all reusable kit) |
|---|---|---|---|
| Overview | `index` | Amazon VPC tutorial for beginners | — |
| 1 | `what-is-amazon-vpc` | What is Amazon VPC | Figure+Diagram: an isolated VPC box inside a Region, holding subnets and EC2 instances |
| 2 | `subnets-and-availability-zones` | Amazon VPC subnets and Availability Zones | Figure+Diagram: one VPC CIDR split into public/private subnets across two AZs; Callout on one-AZ-per-subnet |
| 3 | `route-tables-and-routing` | Amazon VPC route tables | Figure+Diagram: subnet → route table with local + 0.0.0.0/0 routes to targets; Tabs: main vs custom route table |
| 4 | `internet-and-nat-gateways` | Amazon VPC internet gateway vs NAT gateway | Figure+Diagram: public subnet via IGW (two-way) vs private subnet via NAT gateway (outbound only) |
| 5 | `security-groups-and-nacls` | Amazon VPC security groups vs network ACLs | Figure+Diagram: NACL at subnet edge + security group at the instance; Tabs/table: stateful vs stateless |
| 6 | `connecting-vpcs` | Amazon VPC peering vs transit gateway | Figure+Diagram: two peered VPCs vs many VPCs through a transit-gateway hub; comparison table; StepLink to the TGW journey |

## Key design decisions

- **No new components.** The journey is built entirely from the existing visual kit
  (`Diagram`, `ServiceNode`, `Arrow`, `Figure`, `Callout`, `KeyTerms`/`Term`, `Tabs`/`TabPanel`,
  `StepLink`). There is no interactive sorter or stepper here — every visual is a static diagram or
  a Tabs block, so the journey adds no `src/scripts`, `src/lib` or test files.
- **This is the foundation, so it leads with the "virtual data center" analogy.** Step 1 anchors
  the whole journey on the official framing — a VPC is your own logically isolated network in the
  AWS cloud — before any sub-component appears.
- **Routing is the spine.** The subnet type (public vs private), the role of gateways, and even
  peering are all framed as *routing decisions*, because the docs define a public subnet purely by
  whether its route table points at an internet gateway. Step 3 makes routing explicit so steps 4–6
  read as consequences.
- **Step 6 hands off to the Transit Gateway journey** rather than re-explaining it: peering is
  one-to-one and non-transitive, a transit gateway is the hub-and-spoke answer, and a `StepLink`
  sends the reader there.

## Tasks (each a reviewable local commit, Conventional Commits, never pushed)

1. Register `vpc` in `site/src/data/services.ts` (after `privatelink`).
2. Write `journeys/vpc/index.mdx` and the six step pages, each with frontmatter, a `## Key terms`
   section and at least one callout, checking every fact against the sources above.
3. Update `site/tests-dist/site.test.ts`: add the seven `vpc` paths to the built-page list and bump
   the Pagefind body count from 28 to 35 (five journeys × seven pages).
4. `cd site && npm run verify` and fix anything it flags.
5. Add this plan to `docs/`.

Suggested commit: `feat(vpc): add the Amazon VPC journey`.
