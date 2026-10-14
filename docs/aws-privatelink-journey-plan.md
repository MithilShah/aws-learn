# Journey Plan: AWS PrivateLink

Per-service design decisions for the AWS PrivateLink journey. The reusable mechanics for adding a
journey (registering the service, frontmatter schema, ordering rules, the `npm run verify` gate)
live in the repo `README.md` and are not repeated here. This file records only what is specific to
PrivateLink: the steps, the visuals, the facts that shape the content, and the task breakdown.

## Audience and scope

Beginners who know roughly what a VPC, a subnet and a security group are, and who have probably
reached an AWS service (like S3 or an API) over its public endpoint. They now need to understand
what PrivateLink is *for*: keeping that traffic on the AWS network instead of the public internet.
The journey leads with the problem — reaching a service today means a path out to the public
internet (internet gateway / NAT) — so private connectivity has something to stand against.

Out of scope for now: Gateway Load Balancer deep dives, the newer resource / service-network /
tunnel endpoint types beyond a one-line mention, cross-Region access mechanics, IPv6/dualstack
rules, AWS RAM sharing details, detailed pricing numbers, and hands-on console or CLI walkthroughs.

## Sources

Every claim is checked against official AWS documentation only:

- What is AWS PrivateLink? — <https://docs.aws.amazon.com/vpc/latest/privatelink/what-is-privatelink.html>
- AWS PrivateLink concepts — <https://docs.aws.amazon.com/vpc/latest/privatelink/concepts.html>
- Share your services through AWS PrivateLink — <https://docs.aws.amazon.com/vpc/latest/privatelink/privatelink-share-your-services.html>
- Access an AWS service using an interface VPC endpoint — <https://docs.aws.amazon.com/vpc/latest/privatelink/create-interface-endpoint.html>
- Control access to VPC endpoints using endpoint policies — <https://docs.aws.amazon.com/vpc/latest/privatelink/vpc-endpoints-access.html>

`lastVerified` on every page is 2026-10-14.

## Facts from the docs that shape the content

- PrivateLink lets clients in a VPC connect to services and resources **as if they were in your
  VPC**, using **private IP addresses**, with **no internet gateway, NAT device, public IP,
  Direct Connect, or Site-to-Site VPN** needed. Traffic **stays within the AWS network** and does
  **not traverse the public internet**.
- Two roles: **providers** (service provider / resource provider) and **consumers**. A provider
  creates an **endpoint service** to make a service available in a Region; a consumer creates a
  **VPC endpoint** to connect to it.
- A service provider **must specify a load balancer** when creating an endpoint service; for a
  shared endpoint service the front end is a **Network Load Balancer**. By default an endpoint
  service is **not available** to consumers — the provider must **add permissions** for specific
  AWS principals, and then **accept or reject** each connection request.
- VPC endpoint types: **Interface** (TCP/UDP to an endpoint service, resolved by DNS),
  **GatewayLoadBalancer** (traffic to a fleet of appliances, routed via route tables),
  **Resource**, **Tunnel** (GENEVE), and **Service network**. A separate **Gateway** endpoint type
  reaches **Amazon S3 or DynamoDB** and **does not use PrivateLink** — the key contrast for step 6.
- For each subnet the consumer selects, AWS creates an **endpoint network interface** (a
  requester-managed ENI) with a **private IP from the subnet range**. You can view it but can't
  manage it. **One subnet per Availability Zone**; AWS recommends at least two AZs for the service.
- Interface endpoints **do not respond to ping** (no ICMP); use `nc`/`nmap` to test.
- **Private DNS**: a provider can associate a private DNS name so consumers keep using the
  service's existing DNS name. **Split-horizon DNS** (Route 53) lets the same hostname resolve to
  the **private IPs of the endpoint network interfaces inside the VPC**, while requests from
  outside continue to resolve to the public endpoint.
- **Endpoint policy**: an IAM **resource-based policy** attached to a VPC endpoint controlling
  which principals can use it. The **default endpoint policy allows full access** (`Principal *`,
  `Action *`, `Resource *`). It **does not override** identity-based or resource-based policies
  (e.g. S3 bucket policies still apply). Not all services support endpoint policies; max size
  20,480 characters. **Security groups** on the endpoint network interfaces control traffic from
  VPC resources (e.g. allow inbound HTTPS).
- **Pricing shape**: interface endpoints are billed **hourly per endpoint + per data processed**.
  (No dollar figures in the content.)

## Page plan

| Step | Slug | Target search phrase | Visuals (all reusable kit) |
|---|---|---|---|
| Overview | `index` | AWS PrivateLink tutorial for beginners | — |
| 1 | `what-is-privatelink` | What is AWS PrivateLink | Figure+Diagram: public-internet path (IGW/NAT) vs private path through a VPC endpoint |
| 2 | `providers-and-consumers` | AWS PrivateLink provider and consumer | Figure+Diagram: consumer VPC endpoint → provider NLB → service; Callout on connection acceptance |
| 3 | `vpc-endpoint-types` | AWS PrivateLink VPC endpoint types | Tabs: interface, Gateway Load Balancer, resource, service network; Callout contrasting gateway endpoints |
| 4 | `dns-and-connectivity` | AWS PrivateLink private DNS | Figure+**Stepper**: 4-stage request walkthrough DNS lookup → ENI private IP → NLB → service |
| 5 | `security-and-endpoint-policies` | AWS PrivateLink endpoint policy | Figure+Diagram: security group + endpoint policy as two gates on the ENI; Tabs on the layers |
| 6 | `privatelink-vs-gateway-endpoints` | PrivateLink interface endpoint vs gateway endpoint | Figure+Diagram: interface endpoint (ENI in subnet) vs gateway endpoint (route-table entry); comparison table; Tabs: when to use which |

## Key design decisions

- **No new components.** The journey is built entirely from the existing visual kit
  (`Diagram`, `ServiceNode`, `Arrow`, `Figure`, `Callout`, `KeyTerms`/`Term`, `Tabs`/`TabPanel`,
  `Stepper`, `StepLink`). The only interactive visual is the request-path **Stepper** in step 4,
  which has a full static fallback (all stages listed) with no JavaScript. This avoids adding
  `src/scripts`, `src/lib` and test files for a one-off.
- **The final comparison uses a table + Tabs, not a scored sorter.** The decisive idea — interface
  endpoints use PrivateLink and an ENI, gateway endpoints (S3/DynamoDB) do not — is best carried by
  a single contrast diagram plus a comparison table and a `when to use which` Tabs block.
- **Lead with the problem.** Step 1 opens on the public-internet path so private connectivity has a
  foil, and the journey closes in step 6 by distinguishing the two VPC-endpoint flavours.
- **Provider/consumer is the spine.** Steps 2–5 all lean on the same two roles (a provider exposes
  an endpoint service behind an NLB; a consumer reaches it through a VPC endpoint / ENI), so DNS,
  security and the endpoint-type taxonomy read as consequences rather than new material.

## Tasks (each a reviewable local commit, Conventional Commits, never pushed)

1. Register `privatelink` in `site/src/data/services.ts` (after `transit-gateway`).
2. Write `journeys/privatelink/index.mdx` and the six step pages, each with frontmatter, a
   `## Key terms` section and at least one callout, checking every fact against the sources above.
3. Update `site/tests-dist/site.test.ts`: add the seven `privatelink` paths to the built-page list
   and bump the Pagefind body count from 21 to 28 (four journeys × seven pages).
4. `cd site && npm run verify` and fix anything it flags.
5. Add this plan to `docs/`.

Suggested commit: `feat(privatelink): add the AWS PrivateLink journey`.
