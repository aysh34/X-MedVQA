# X-MedVQA | Backend development instructions

## 1. Project context and source of truth

**Project:** X-MedVQA: An Explainable Multimodal Retrieval-Augmented Framework for Medical Visual Question Answering.

**Authoritative specification:** `FYP_SRS_XMedVQA.pdf`, v1.0, submitted 26 October 2026. This supersedes the earlier proposal and earlier AI architecture discussions. Requirements below derive from this SRS; implementation recommendations derive from the team's backend planning discussions and are provisional unless explicitly approved.

X-MedVQA is an educational and research prototype that accepts a static medical image and an English question, generates an answer using a pretrained medical vision-language model (VLM) conditioned on retrieved medical evidence, and provides visual explanations and citations. It is not a clinical diagnosis or treatment system.

## 2. Current development situation

- This repository is shared by different developers. Restrict all filesystem access to the `web/` directory and its descendants; do not inspect, list, read, or modify anything in a parent directory of `web/`.
- Current focus: application backend development, not frontend or AI model implementation.
- A teammate independently develops the Python AI inference pipeline.
- An existing project repository is currently inaccessible. Develop in an independent private backend repository until access is restored.
- Do not assume existing code, branches, database schemas, credentials, or completed features. Inspect the actual working tree before making changes.
- Keep modules portable and commits small. Once access is restored, inspect the original architecture and integrate through a dedicated branch and pull request, using selective cherry-picking, module migration, or subtree import as appropriate. Do not overwrite or force-push the original repository.

## 3. Architecture and technology choices

```text
Next.js / React / Tailwind frontend
        | HTTPS / REST / JSON
Express.js / TypeScript application backend
        |-- Clerk authentication and RBAC
        |-- PostgreSQL / Drizzle ORM (identity and session metadata)
        |-- AI integration client
                 | HTTPS / REST / JSON
           Python inference service (FastAPI proposed)
                 |-- Pretrained medical VLM
                 |-- FAISS retrieval (top 3 passages)
                 |-- Grad-CAM / attention explanations
```

### SRS baseline

- Next.js, React, Tailwind CSS; Node.js/Express application middleware (Figure 7.1).
- Clerk Auth; PostgreSQL with Drizzle or Prisma.
- Python 3.10+, PyTorch 2.x, Hugging Face Transformers, FAISS, Grad-CAM; Google Colab NVIDIA T4 GPU (16 GB VRAM).
- REST, structured JSON, Base64 image transfer, HTTPS (SRS specifies TLS 1.3).
- SLAKE primary benchmark; VQA-RAD additional benchmark. Closed questions evaluated using accuracy; open questions using BLEU and ROUGE-L.

### Discussed backend recommendations

- Node.js LTS, Express 5, TypeScript, pnpm, tsx for development.
- Neon PostgreSQL and Drizzle ORM; Zod for runtime validation.
- Native Fetch or Axios for inference communication; choose one consistently.
- Helmet, CORS, rate limiting, Pino, Vitest, Supertest, OpenAPI, ESLint and Prettier.
- FastAPI for the partner's inference interface; ngrok only for temporary Colab development/demo connectivity. Colab is not permanent production hosting.
- Docker and GitHub Actions later. Do not introduce Redis, Socket.IO, Kafka, RabbitMQ, Kubernetes, GraphQL, additional databases or persistent image storage without a justified approved requirement.
- No Express generator required; establish a minimal custom TypeScript starter.

## 4. Scope and requirement priorities

| ID | Priority | Requirement / backend implication |
|---|---|---|
| FR-01 | Must | Clerk authentication and application RBAC: Student, Radiologist, Admin. Protect endpoints and provision user identity. |
| FR-02 | Must | Accept PNG/JPG static 2D X-ray, CT or MRI images up to 10 MB and non-empty English questions up to 200 words. Validate before inference. |
| FR-03 | Must | Retrieve top 3 clinical passages from local FAISS, with similarity scores and source tags. AI service owns retrieval; backend validates and forwards results. |
| FR-04 | Must | Return generated answers for closed and open questions using a single pretrained medical VLM and retrieved evidence. |
| FR-05 | Must | Return spatial Grad-CAM heatmap aligned with the original image; frontend handles opacity blending (0–100%). |
| FR-06 | Could | Preloaded SLAKE sample case library. Defer until core features work. |
| FR-07 | Should | Export current image, question, answer, heatmap and citations as PDF/PNG locally without persistent diagnostic storage. Export implementation ownership remains open. |
| FR-08 | Could | Authorized admin FAISS reload/re-index operation. Defer until core features work. |

AIML-04 additionally specifies a medium-priority faithfulness/trust indicator (High Support or Low Support Warning). Do not invent scores or imply clinical certainty. UC-02 specifies a warning when no highly similar evidence is found (example threshold below 0.50); confirm threshold with AI teammate.

Out of scope: multi-turn conversation history, voice input, video, 3D rendering, DICOM/PACS integration, enterprise RBAC, GraphRAG, live web crawling, multi-LLM orchestration, dual vision encoders, training a custom model from scratch, interactive bounding-box editing and real-time segmentation masking. Application-level RBAC remains mandatory.

## 5. Backend structure

Use a feature-based modular monolith with pragmatic controller/service/repository layering. This is the proposed project convention, not an Express-mandated structure. Create directories and files only when their functionality is implemented.

```text
x-medvqa-backend/
├── src/
│   ├── config/
│   │   └── env.ts                  # Validated environment configuration
│   ├── db/
│   │   ├── schema/
│   │   │   ├── users.schema.ts
│   │   │   ├── roles.schema.ts
│   │   │   ├── sessions.schema.ts
│   │   │   └── index.ts            # Schema exports
│   │   └── index.ts                # Drizzle database client
│   ├── modules/
│   │   ├── auth/                   # Identity provisioning
│   │   ├── users/                  # Profile and account operations
│   │   │   ├── users.routes.ts
│   │   │   ├── users.controller.ts
│   │   │   ├── users.service.ts
│   │   │   ├── users.repository.ts
│   │   │   └── users.validation.ts
│   │   ├── vqa/                    # Validation and inference orchestration
│   │   ├── sessions/               # Non-sensitive session metadata
│   │   ├── cases/                  # Optional benchmark library
│   │   └── admin/                  # Optional index management
│   ├── services/                   # Shared cross-feature application services
│   ├── integrations/
│   │   └── ai/
│   │       ├── ai.client.ts        # HTTP transport and timeout handling
│   │       ├── ai.validation.ts    # Runtime inference contract schemas
│   │       └── ai.errors.ts        # Upstream failure definitions
│   ├── middleware/                 # Shared HTTP middleware
│   │   ├── auth.middleware.ts
│   │   ├── rbac.middleware.ts
│   │   ├── validate.middleware.ts
│   │   └── error.middleware.ts
│   ├── routes/
│   │   └── index.ts                # Central router and API versioning
│   ├── errors/
│   │   └── app.error.ts            # Shared application error class
│   ├── constants/                  # Shared fixed values, when needed
│   ├── types/                      # Shared declarations, when needed
│   ├── utils/                      # Pure reusable helpers, when needed
│   ├── app.ts                      # Express app composition and export
│   └── server.ts                   # Startup and graceful shutdown
├── tests/
│   ├── unit/
│   ├── integration/
│   └── fixtures/                   # Synthetic test data and isolated mocks
├── drizzle/                        # Generated migrations and snapshots
├── docs/
│   └── openapi.yaml                # Agreed API contract
├── scripts/                        # Maintenance and seed scripts, if needed
├── .github/
│   └── workflows/                  # CI, later
├── .env.example
├── .gitignore
├── .dockerignore                   # When containerization is introduced
├── Dockerfile                      # Later deployment stage
├── drizzle.config.ts
├── eslint.config.js
├── tsconfig.json
├── vitest.config.ts
├── package.json
├── pnpm-lock.yaml
├── README.md
└── AGENTS.md
```

### Responsibilities and dependency boundaries

| Component | Responsibility |
|---|---|
| Routes | Register endpoints and compose endpoint-specific middleware. |
| Controllers | Translate HTTP requests into service calls and return HTTP responses. |
| Services | Implement business rules and coordinate repositories and integrations; remain independent of Express request/response objects. |
| Shared services (`src/services/`) | Reusable application workflows used by multiple features; keep feature-specific services inside their owning modules. Do not duplicate module services or external API clients here. |
| Repositories | Encapsulate database queries and persistence. |
| Validation | Define Zod schemas for runtime input validation; derive TypeScript types from schemas where practical. |
| Integrations | Encapsulate external service protocols, response validation and transport failures. |
| Middleware | Handle cross-cutting HTTP concerns such as authentication, authorization and error handling. |
| Database | Own connection configuration and relational schema definitions. |
| App / server | Separate application composition from process startup so tests can import the app without listening on a port. |

Typical dependency flow: router → middleware → controller → service → repository or AI client. Repositories depend on the database client. Keep feature-specific helpers, constants and types inside their owning feature; promote them to shared folders only when genuinely reused. Shared services may coordinate reusable cross-feature operations and should remain independent of Express request/response objects. Create them only when genuine reuse is needed. Avoid circular dependencies, direct database access in controllers, and HTTP transport logic in services. Not every feature requires every layer; for example, VQA does not need a repository merely to call the inference service.

Use kebab-case filenames with consistent responsibility suffixes (`users.service.ts`, `auth.middleware.ts`). Keep module-specific types in `<feature>.types.ts` only when schema inference is insufficient. The database schema names above are illustrative until the final data model is approved. Do not commit `.env`, build output (`dist/`), dependencies (`node_modules/`) or coverage output.

### Initial scaffold

Start with `src/config/env.ts`, `src/app.ts`, `src/server.ts`, `src/routes/index.ts`, `src/errors/app.error.ts`, `src/middleware/error.middleware.ts`, and a health endpoint integration test. Add database infrastructure and feature modules in the implementation order in section 9. Defer optional modules, deployment files and unused shared folders until needed.

## 6. Data model and privacy boundary

SRS section 5.3 proposes the following templates, not finalized migrations:

- User: UUID primary key, unique required email, nullable password_hash, role_id FK, created_at.
- Role: integer primary key, role_name (Student, Radiologist, Admin), permissions JSONB.
- QuerySession: UUID primary key, user_id FK, query_timestamp, has_exported_report boolean.

Discussed refinement: use a unique Clerk identity mapping (`clerk_user_id`) and omit local password hashes because Clerk owns credentials. Confirm final schema and role source of truth before migrations. Never accept a privileged role assignment from an untrusted client.

Persist only user identity, roles and basic session metadata. Do not persist uploaded scans, patient metadata, clinical prompts, generated answers, retrieved evidence or heatmaps. Keep diagnostic content in temporary memory; release references after request completion or failure. Do not include diagnostic payloads in logs, traces, caches or error messages. Public benchmark assets and offline evaluation results are distinct from user-submitted diagnostic content.

## 7. API and AI integration contract

SRS Figure 5.2 illustrates `POST /api/vqa/predict` with `user_id`, `image_data` (Base64 data URI), `question`, `enable_rag: true`, `top_k: 3`. The response illustrates `session_id`, `answer`, `faithfulness_score`, `faithfulness_status`, `retrieved_context` (passage_id, text, similarity_score), and `heatmap_matrix_url` (Base64 data URI).

The earlier backend discussion proposed versioned application endpoints (`/api/v1`) and a separate internal inference contract. These are not finalized SRS interfaces. Agree on the final field names, image encoding, source tags, score semantics, timeout, error schema and heatmap format with the AI teammate before integration. Keep a documented mapping if public and internal contracts differ.

Illustrative internal inference contract from discussion:

```json
{"request_id":"uuid","image_base64":"...","question":"..."}
```

```json
{"request_id":"uuid","answer":"...","evidence":[{"source":"...","text":"...","similarity_score":0.89}],"heatmap_base64":"...","inference_time_ms":12500}
```

These examples are placeholders, not real medical results. Include SRS faithfulness fields in the agreed contract if supported; never fabricate them. Derive user identity from verified authentication, not client-supplied `user_id`. Keep top_k fixed at 3 and retrieval enabled for the required workflow.

Proposed application routes (not finalized):

| Method | Path relative to /api/v1 | Purpose |
|---|---|---|
| GET | /health | Application health |
| GET | /users/me | Current profile |
| PATCH | /users/me | Profile update |
| POST | /vqa/predict | Authenticated inference |
| GET | /sessions | Own session metadata |
| GET | /cases | Optional sample cases |
| GET | /cases/:id | Optional sample details |
| GET | /admin/health | Admin inference status |
| POST | /admin/reindex | Optional authorized re-index |

Validate Base64 decoding, actual PNG/JPG format, decoded size and question length. Configure bounded JSON parsing to account for Base64 overhead. Keep the AI URL configurable. Handle invalid upstream responses, service unavailability and timeout consistently. Use a test-only mock implementing the agreed contract until the actual service is ready; never expose mock output as genuine inference.

## 8. Security, reliability and unresolved SRS issues

- Verify Clerk sessions server-side; protect endpoints and enforce role and resource ownership checks. Return 401 for unauthenticated access and 403 for forbidden access; invalid inputs return 400.
- SRS requires HttpOnly, SameSite=Strict cookies over HTTPS. Confirm actual Clerk integration supports the intended token handling; do not claim compliance without verification.
- NFR-01 requires end-to-end inference within 60 seconds on T4; section 6.3 specifies 10-second request timeout and 504 response. These conflict. Agree on a consistent timeout before finalizing deployment; keep timeout configurable meanwhile.
- SEC-02 acceptance criteria mention storing text queries, answers and citations in PostgreSQL, conflicting with NFR-07 and section 5.3 zero-persistence rules. Follow the discussed stricter metadata-only boundary provisionally and obtain clarification before any diagnostic persistence.
- Section 6.1 mentions live chat, but section 1.3 excludes multi-turn history. Implement single-turn VQA only.
- Specific pretrained model, final inference contract, final DB schema and deployment host are not selected. Do not invent decisions.
- NFR-03 targets 99% availability during demonstration/evaluation sessions, not a production SLA. NFR-04 requires WCAG 2.1 AA UI and adjustable heatmap opacity/colormap. NFR-07 requires a prominent educational-only disclaimer. Coordinate frontend responsibilities rather than implementing frontend now.

## 9. Implementation order

1. Inspect repository; initialize Express/TypeScript/pnpm foundation, environment validation, app/server separation, health route, centralized errors and basic tests.
2. Agree on API contract with AI teammate early; document in OpenAPI.
3. Configure PostgreSQL/Drizzle, schema constraints and migrations using isolated development credentials.
4. Implement Clerk authentication, user provisioning and RBAC; test protected routes.
5. Implement image/question validation and in-memory VQA request processing.
6. Implement AI client and test against an isolated mock; integrate real inference once available.
7. Implement session metadata and coordinate export; optional cases/admin only after mandatory features.
8. Test success/failure paths, access controls, privacy, timeouts and actual integration. Add deployment configuration and CI later.

## 10. Working instructions for Codex

- Before editing, inspect existing files, package scripts and conventions. Do not assume a blank repository or installed dependencies.
- Work incrementally on the requested module. Avoid unrelated refactors, unnecessary packages and premature abstractions.
- Use strict TypeScript, runtime validation and consistent error handling. Keep secrets in environment variables; commit `.env.example` with placeholders, never `.env`.
- Use functional implementations, not hardcoded demos. Test fixtures/mocks must remain clearly isolated from real inference.
- Add or update tests for changed behavior; run available type checks, lint and tests. Report commands run, failures and unverified behavior honestly.
- Maintain README, API contracts and migrations as applicable. Use small conventional commits if asked to commit; do not push or merge without authorization.
- If a requested change conflicts with the SRS or an unresolved decision above, identify the conflict and ask for clarification rather than silently expanding scope.
- Prioritize backend work; do not modify the AI model or frontend unless explicitly requested.
