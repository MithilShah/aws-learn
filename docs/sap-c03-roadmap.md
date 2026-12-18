# Roadmap: journeys to cover the SAP-C03 exam

This is the plan for the whole study guide. It lists every journey needed to
cover the [AWS Certified Solutions Architect - Professional (SAP-C03) exam
guide](https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03.html),
in the order they should be built, and maps every skill in the guide to the
journey that covers it.

Read on 2026-11-29. SAP-C03 is in use from 2026-11-17. AWS says the guide's
lists are non-exhaustive and subject to change, so recheck it before planning
each journey.

## How the list was built

- **One journey covers one service, or one topic that spans services.** Most
  journeys are a service (Amazon SNS) or a close family (Direct Connect and
  VPN). Skills that are really about a practice, such as disaster recovery,
  migration strategy or cost visibility, get a topic journey that uses several
  services.
- **Six steps each.** A skill can be covered by a step or a section of a step.
  Big services are split rather than squeezed (DynamoDB stays one journey, but
  relational and purpose-built databases are two).
- **Exam-guide order, with prerequisites first.** Journeys follow the domains
  and tasks in order. A journey moves earlier only when later ones depend on it.
  Lambda comes before Step Functions, and Cognito before multi-tenant design.
- **Every skill has a home.** The coverage tables below list each skill with
  its primary journey. Many skills also come up elsewhere; only the main home is
  listed.
- **Retired ids are free.** The beginner journeys' ids (config, s3, athena,
  kinesis, transit-gateway, privatelink, vpc) can be reused. Nothing from them
  carries over except what's in git history.

Weights from the guide: Domain 1 25%, Domain 2 25%, Domain 3 15%, Domain 4 15%,
Domain 5 20%.

## The journeys, in build order

Status: **Live**, **Planned** (a plan file exists in `docs/`), or blank (not
started). Categories are the hub sections in `site/src/data/services.ts`; new
ones get added as they're needed.

### Phase 1: Domain 1, Architecture Design and Implementation Built for the Cloud

| # | id | Journey | Hub category | Main skills | Status |
|---|---|---|---|---|---|
| 1 | `sqs` | Amazon SQS | Application Integration | 1.1.1, 1.1.9, 1.1.13 | Live |
| 2 | `sns` | Amazon SNS | Application Integration | 1.1.1, 5.3.4 | Live |
| 3 | `eventbridge` | Amazon EventBridge | Application Integration | 1.1.1, 1.1.5, 5.4.1 | Live |
| 4 | `kinesis` | Amazon Kinesis Data Streams and Data Firehose | Analytics | 1.1.1, 1.1.3 | Live |
| 5 | `lambda` | AWS Lambda | Compute | 1.1.3, 1.1.9, 3.1.2, 5.4.4 | |
| 6 | `dynamodb` | Amazon DynamoDB | Database | 1.1.2, 1.5.3, 1.5.4, 1.5.6, 3.2.3, 3.4.3 | |
| 7 | `elasticache` | Amazon ElastiCache and MemoryDB | Database | 1.1.2, 1.5.6 | |
| 8 | `s3` | Amazon S3 | Storage | 1.1.2, 1.5.5, 3.2.3, 3.4.1, 4.3.4 | |
| 9 | `glue-athena` | AWS Glue and Amazon Athena | Analytics | 1.1.3, 1.5.7 | |
| 10 | `step-functions` | AWS Step Functions | Application Integration | 1.1.4, 2.5.3, 3.1.2 | |
| 11 | `ecs` | Amazon ECS, Fargate and ECR | Containers | 1.1.6, 1.1.8, 1.1.9, 3.1.3, 5.2.2 | |
| 12 | `eks` | Amazon EKS | Containers | 1.1.6, 1.1.9, 2.1.2, 4.2.6, 5.3.2 | |
| 13 | `vpc-lattice` | Amazon VPC Lattice and ECS Service Connect | Networking | 1.1.7 | |
| 14 | `load-balancing` | Elastic Load Balancing | Networking | 1.1.10 | |
| 15 | `api-gateway` | Amazon API Gateway | Application Integration | 1.1.10, 1.1.12 | |
| 16 | `cloudfront` | Amazon CloudFront and edge compute | Networking | 1.1.11, 3.2.1 | |
| 17 | `bedrock` | Amazon Bedrock | AI and ML | 1.2.1, 1.2.4, 2.5.1, 3.1.4, 3.2.5, 5.2.4 | |
| 18 | `bedrock-agentcore` | AI agents with Amazon Bedrock AgentCore | AI and ML | 1.2.2, 2.5.2, 5.3.5 | |
| 19 | `sagemaker-inference` | Amazon SageMaker AI inference | AI and ML | 1.2.3, 3.1.4, 5.3.5 | |
| 20 | `direct-connect-vpn` | AWS Direct Connect and AWS VPN | Networking | 1.3.1 | |
| 21 | `transit-gateway` | AWS Transit Gateway and AWS Cloud WAN | Networking | 1.3.1, 1.4.1, 2.3.3, 3.2.4 | |
| 22 | `hybrid-dns` | Hybrid DNS with Route 53 Resolver | Networking | 1.3.4 | |
| 23 | `hybrid-data` | DataSync, Storage Gateway and Transfer Family | Migration and Transfer | 1.3.2, 4.1.3 | |
| 24 | `legacy-integration` | Amazon MQ and legacy integration | Application Integration | 1.3.3 | |
| 25 | `hybrid-compute` | Outposts, Local Zones, ECS and EKS Anywhere | Compute | 1.3.5 | |
| 26 | `vpc` | Amazon VPC design | Networking | 1.4.2, 1.4.4 | |
| 27 | `vpc-connectivity` | VPC peering, PrivateLink and VPC endpoints | Networking | 1.4.1, 2.1.4, 3.2.2, 3.2.4 | |
| 28 | `network-security` | Network security: Network Firewall, WAF, Shield and Gateway Load Balancer | Networking | 1.4.3 | |
| 29 | `global-traffic` | Route 53 routing, Global Accelerator and Application Recovery Controller | Networking | 1.4.5, 4.2.4 | |
| 30 | `rds-aurora` | Amazon RDS and Aurora | Database | 1.5.3, 1.5.4, 3.4.3, 4.1.4 | |
| 31 | `purpose-built-databases` | DocumentDB, Neptune, Keyspaces and Timestream | Database | 1.5.3 | |
| 32 | `block-file-storage` | Amazon EBS, EFS and FSx | Storage | 1.5.5, 3.4.1, 3.4.2 | |
| 33 | `data-lakes` | Data lakes: Lake Formation, Iceberg, Redshift Spectrum and Clean Rooms | Analytics | 1.5.1, 1.5.7 | |
| 34 | `analytics-pipelines` | Analytics pipelines: Redshift, EMR, MSK, AppFlow and OpenSearch | Analytics | 1.5.2 | |

### Phase 2: Domain 2, Security, Compliance, and Governance

| # | id | Journey | Hub category | Main skills | Status |
|---|---|---|---|---|---|
| 35 | `iam` | IAM policies and cross-account access | Security | 2.1.3 | |
| 36 | `identity-federation` | IAM Identity Center and federation | Security | 2.1.1 | |
| 37 | `cognito` | Amazon Cognito and Verified Permissions | Security | 2.1.2 | |
| 38 | `multi-tenant` | Multi-tenant SaaS architectures | Architecture | 1.1.13 | |
| 39 | `data-perimeters` | Data perimeters, Access Analyzer, Verified Access and IAM Roles Anywhere | Security | 2.1.4, 2.1.5 | |
| 40 | `kms` | AWS KMS and CloudHSM | Security | 2.2.1, 2.2.3, 2.2.4 | |
| 41 | `certificates` | ACM, AWS Private CA and TLS | Security | 2.2.2 | |
| 42 | `organizations` | AWS Organizations, SCPs, RCPs and RAM | Governance | 2.3.3, 2.3.4, 3.3.3 | |
| 43 | `control-tower` | AWS Control Tower and landing zones | Governance | 2.3.1 | |
| 44 | `central-logging` | Centralized logging and audit: CloudTrail, Config and Security Lake | Governance | 2.3.2, 2.4.3, 5.3.3 | |
| 45 | `security-posture` | Threat detection and compliance monitoring: GuardDuty, Security Hub, Config rules, Inspector and Patch Manager | Security | 2.3.5, 2.3.6 | |
| 46 | `compliance` | Designing for compliance, sovereignty and data residency | Architecture | 2.4.1, 2.4.2, 2.4.4, 2.4.5, 2.4.6 | |

### Phase 3: Domain 3, Cost-Optimized Architecture Design

| # | id | Journey | Hub category | Main skills | Status |
|---|---|---|---|---|---|
| 47 | `compute-purchasing` | EC2 purchase options, Savings Plans and rightsizing | Cloud Financial Management | 3.1.1, 3.1.2, 3.1.3 | |
| 48 | `data-transfer-costs` | Data transfer and network costs | Cloud Financial Management | 3.2.2, 3.2.4 | |
| 49 | `cost-visibility` | Cost allocation, reporting, chargeback and alerts | Cloud Financial Management | 3.3.1, 3.3.2, 3.3.3, 3.3.4, 3.3.5 | |

### Phase 4: Domain 4, Resilience, Migration, and Business Continuity

| # | id | Journey | Hub category | Main skills | Status |
|---|---|---|---|---|---|
| 50 | `migration-strategy` | Migration strategy, discovery and rehosting with AWS Transform | Migration and Transfer | 4.1.1, 4.1.2, 4.1.6 | |
| 51 | `database-migration` | AWS DMS and AWS SCT | Migration and Transfer | 4.1.3 | |
| 52 | `modernization` | Replatforming and refactoring patterns | Architecture | 4.1.4, 4.1.5 | |
| 53 | `disaster-recovery` | Disaster recovery strategies and Elastic Disaster Recovery | Resilience | 4.2.1, 4.2.2, 4.2.3, 4.2.5, 4.2.6 | |
| 54 | `aws-backup` | AWS Backup, ransomware protection and retention | Resilience | 3.4.4, 4.3.1, 4.3.4 | |
| 55 | `resilience-engineering` | Resilient design and chaos engineering with Fault Injection Service | Resilience | 4.3.2, 4.3.3, 4.3.5, 5.4.2 | |

### Phase 5: Domain 5, Operational Excellence and Automation

| # | id | Journey | Hub category | Main skills | Status |
|---|---|---|---|---|---|
| 56 | `infrastructure-as-code` | CloudFormation, CDK, StackSets and policy as code | Operations | 5.1.1, 5.1.2, 5.1.3, 5.1.4 | |
| 57 | `ci-cd` | CI/CD and DevSecOps pipelines | Operations | 5.2.1, 5.2.2, 5.2.3, 5.2.5 | |
| 58 | `observability` | Observability with CloudWatch, X-Ray and OpenTelemetry | Operations | 3.4.5, 5.3.1, 5.3.2, 5.3.6, 5.3.7 | |
| 59 | `operations-automation` | Systems Manager, EC2 Auto Scaling and automated recovery | Operations | 5.4.1, 5.4.3, 5.4.4, 5.4.5 | |

59 journeys in total, covering all 115 skills in the guide. Some may merge or split once each one is planned in
detail. Record that here when it happens.

## Coverage by skill

Every skill in the guide, with the journey that covers it. ✓ marks skills
already covered by a live journey.

### Domain 1: Architecture Design and Implementation Built for the Cloud (25%)

| Skill | Topic (short) | Journey |
|---|---|---|
| 1.1.1 | Event-driven messaging: idempotency, ordering, delivery | `sqs` ✓ (queues), `sns` ✓, `eventbridge` ✓, `kinesis` ✓ |
| 1.1.2 | Stateless apps, externalized state | `dynamodb`, `elasticache`, `s3` |
| 1.1.3 | Serverless data pipelines | `kinesis` ✓ (streams, Firehose), `lambda`, `glue-athena` |
| 1.1.4 | Durable multi-step workflows | `step-functions`, `lambda` (durable functions) |
| 1.1.5 | Cross-account and cross-Region event routing | `eventbridge` ✓ |
| 1.1.6 | Container orchestration | `ecs`, `eks` |
| 1.1.7 | Service mesh and service networking | `vpc-lattice` |
| 1.1.8 | Container image scanning and lifecycle | `ecs` (ECR) |
| 1.1.9 | Auto scaling for serverless and containers | `sqs` ✓ (queue-driven), `lambda`, `ecs`, `eks` |
| 1.1.10 | Ingress patterns | `load-balancing`, `api-gateway` |
| 1.1.11 | Edge architectures for latency | `cloudfront` |
| 1.1.12 | WebSocket and pub/sub real time | `api-gateway` |
| 1.1.13 | Multi-tenant isolation | `multi-tenant`, `sqs` ✓ (fair queues) |
| 1.2.1 | Generative AI integration, multi-account | `bedrock` |
| 1.2.2 | AI agents with tools | `bedrock-agentcore` |
| 1.2.3 | ML inference | `sagemaker-inference` |
| 1.2.4 | RAG ingestion and retrieval | `bedrock` |
| 1.3.1 | Hybrid connectivity with redundancy | `direct-connect-vpn`, `transit-gateway` |
| 1.3.2 | Hybrid data synchronization | `hybrid-data` |
| 1.3.3 | Legacy integration with transformations | `legacy-integration`, `api-gateway` |
| 1.3.4 | Hybrid DNS | `hybrid-dns` |
| 1.3.5 | Hybrid compute | `hybrid-compute` |
| 1.4.1 | Multi-VPC and multi-account connectivity | `vpc-connectivity`, `transit-gateway` |
| 1.4.2 | Subnets, IPAM, segmentation | `vpc` |
| 1.4.3 | Network security and inspection | `network-security` |
| 1.4.4 | IPv6 and dual stack | `vpc` |
| 1.4.5 | Global traffic routing | `global-traffic` |
| 1.5.1 | Data lakes and lakehouses | `data-lakes` |
| 1.5.2 | Real-time and batch analytics | `analytics-pipelines` |
| 1.5.3 | Choosing a database | `rds-aurora`, `purpose-built-databases`, `dynamodb` |
| 1.5.4 | Database HA and scaling | `rds-aurora`, `dynamodb` |
| 1.5.5 | Storage by access pattern | `s3`, `block-file-storage` |
| 1.5.6 | Caching | `elasticache`, `dynamodb` (DAX) |
| 1.5.7 | Data cataloging and cross-account sharing | `glue-athena`, `data-lakes` |

### Domain 2: Security, Compliance, and Governance (25%)

| Skill | Topic (short) | Journey |
|---|---|---|
| 2.1.1 | Identity federation | `identity-federation` |
| 2.1.2 | App authentication and authorization | `cognito`, `eks` (Pod Identity) |
| 2.1.3 | Least privilege, cross-account, temporary credentials | `iam` |
| 2.1.4 | Data perimeters, external access validation | `data-perimeters`, `vpc-connectivity` |
| 2.1.5 | Hybrid and multi-cloud workload identity | `data-perimeters` (IAM Roles Anywhere) |
| 2.2.1 | Encryption at rest, key rotation | `kms` |
| 2.2.2 | Encryption in transit, certificates | `certificates` |
| 2.2.3 | Dedicated HSMs | `kms` (CloudHSM) |
| 2.2.4 | Post-quantum cryptography | `kms` |
| 2.3.1 | Organization structure, landing zones | `control-tower`, `organizations` |
| 2.3.2 | Centralized logging and configuration | `central-logging` |
| 2.3.3 | Cross-account resource sharing | `organizations` (RAM), `transit-gateway` |
| 2.3.4 | SCPs and RCPs | `organizations` |
| 2.3.5 | Automated compliance monitoring | `security-posture` |
| 2.3.6 | Vulnerability scanning and patching | `security-posture` |
| 2.4.1 | Data protection requirements | `compliance` |
| 2.4.2 | Regulatory and sovereignty requirements | `compliance` |
| 2.4.3 | Audit trails, including AI services | `central-logging` |
| 2.4.4 | Data residency | `compliance` |
| 2.4.5 | Compliance evidence (AWS Artifact) | `compliance` |
| 2.4.6 | Risk assessment and threat modeling | `compliance` |
| 2.5.1 | Generative AI content filtering | `bedrock` (Guardrails) |
| 2.5.2 | Access control for AI agents | `bedrock-agentcore` |
| 2.5.3 | Human approval for AI operations | `step-functions` |

### Domain 3: Cost-Optimized Architecture Design (15%)

| Skill | Topic (short) | Journey |
|---|---|---|
| 3.1.1 | Purchase options | `compute-purchasing` |
| 3.1.2 | Cost-optimized compute choices | `compute-purchasing`, `lambda`, `step-functions` |
| 3.1.3 | Rightsizing and scaling | `compute-purchasing`, `ecs` (Fargate Spot) |
| 3.1.4 | AI/ML cost optimization | `bedrock`, `sagemaker-inference` |
| 3.2.1 | Content delivery and caching | `cloudfront` |
| 3.2.2 | Data transfer strategies | `data-transfer-costs`, `vpc-connectivity` |
| 3.2.3 | Cost-aware multi-Region replication | `s3`, `dynamodb` |
| 3.2.4 | Network pricing (TGW, PrivateLink) | `data-transfer-costs`, `transit-gateway` |
| 3.2.5 | AI/ML data transfer (cross-Region inference) | `bedrock` |
| 3.3.1 | Tagging strategy | `cost-visibility` |
| 3.3.2 | Cost reporting (Cost Explorer, CUR) | `cost-visibility` |
| 3.3.3 | Tag enforcement | `cost-visibility`, `organizations` |
| 3.3.4 | Chargeback and showback | `cost-visibility` |
| 3.3.5 | Budgets and anomaly detection | `cost-visibility` |
| 3.4.1 | Storage tiering and lifecycle | `s3`, `block-file-storage` |
| 3.4.2 | Block storage cost | `block-file-storage` |
| 3.4.3 | Database capacity modes and reservations | `dynamodb`, `rds-aurora` |
| 3.4.4 | Backup retention cost | `aws-backup` |
| 3.4.5 | Cost-effective observability | `observability` |

### Domain 4: Resilience, Migration, and Business Continuity (15%)

| Skill | Topic (short) | Journey |
|---|---|---|
| 4.1.1 | Discovery and portfolio assessment | `migration-strategy` |
| 4.1.2 | Rehosting (AWS Transform MGN) | `migration-strategy` |
| 4.1.3 | Database and data migration | `database-migration`, `hybrid-data` |
| 4.1.4 | Replatforming to managed services | `modernization`, `rds-aurora` |
| 4.1.5 | Refactoring (strangler fig) | `modernization` |
| 4.1.6 | Mainframe and legacy modernization | `migration-strategy` |
| 4.2.1 | DR to RTO, RPO and cost | `disaster-recovery` |
| 4.2.2 | Continuous replication (Elastic Disaster Recovery) | `disaster-recovery` |
| 4.2.3 | DR assessment and procedures | `disaster-recovery` |
| 4.2.4 | Multi-Region failover | `global-traffic` |
| 4.2.5 | DR testing | `disaster-recovery` |
| 4.2.6 | Multi-cluster containers for DR | `disaster-recovery`, `eks` |
| 4.3.1 | Centralized backup governance | `aws-backup` |
| 4.3.2 | Failover tests and recovery time | `resilience-engineering` |
| 4.3.3 | Redundancy, fault tolerance, self-healing | `resilience-engineering` |
| 4.3.4 | Ransomware and deletion protection | `aws-backup`, `s3` (Object Lock) |
| 4.3.5 | Chaos engineering | `resilience-engineering` |

### Domain 5: Operational Excellence and Automation (20%)

| Skill | Topic (short) | Journey |
|---|---|---|
| 5.1.1 | Declarative and imperative IaC | `infrastructure-as-code` |
| 5.1.2 | Policy as code | `infrastructure-as-code` |
| 5.1.3 | Secrets in IaC | `infrastructure-as-code` |
| 5.1.4 | Multi-account, multi-Region deployments | `infrastructure-as-code` |
| 5.2.1 | CI/CD pipelines | `ci-cd` |
| 5.2.2 | Pipeline security scanning and signing | `ci-cd`, `ecs` (ECR scanning) |
| 5.2.3 | Cross-account deployment pipelines | `ci-cd` |
| 5.2.4 | Evaluating AI/ML outputs | `bedrock` (Evaluations) |
| 5.2.5 | Deployment strategies with rollback | `ci-cd` |
| 5.3.1 | Metrics, logs, tracing | `observability` |
| 5.3.2 | Container monitoring | `observability`, `eks` |
| 5.3.3 | Multi-account log aggregation | `central-logging` |
| 5.3.4 | Alerting | `sns` ✓, `observability` |
| 5.3.5 | AI/ML and agent monitoring | `bedrock-agentcore`, `sagemaker-inference` |
| 5.3.6 | Synthetic and real-user monitoring | `observability` |
| 5.3.7 | SLOs | `observability` |
| 5.4.1 | Health monitoring and operational response | `operations-automation`, `eventbridge` ✓ |
| 5.4.2 | Controlled remediation (circuit breakers, backoff) | `resilience-engineering`, `sqs` ✓ (retries, DLQs) |
| 5.4.3 | Auto scaling policies | `operations-automation` |
| 5.4.4 | Automated failure recovery | `operations-automation`, `lambda` |
| 5.4.5 | Runbooks and incident response | `operations-automation` |

## In-scope services without a journey of their own

Every in-scope service in the guide appears in at least one journey above.
These appear only as a section or a mention, because the guide uses them as
supporting examples rather than main subjects: Amazon QuickSight
(`analytics-pipelines`), AWS Elastic Beanstalk (`modernization`), AWS Directory
Service (`identity-federation`), AWS Secrets Manager (`infrastructure-as-code`),
Service Quotas and AWS Compute Optimizer (`operations-automation`,
`compute-purchasing`), Amazon Data Lifecycle Manager (`aws-backup`), AWS Data
Transfer Terminal (`hybrid-data`), AWS Application Auto Scaling (`ecs`, `lambda`),
and AWS Resilience Hub (`disaster-recovery`).

## Keeping this file current

- When a journey's plan is written, set its status to **Planned**. When it's
  published, set it to **Live** and add ✓ to the skills it covers.
- Recheck the exam guide before planning each journey. AWS says its lists are
  subject to change.
- If a journey splits or merges, update both the build-order table and the
  coverage tables.
