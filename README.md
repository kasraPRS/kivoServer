# KivoServer

## Local development with PostgreSQL

Use an existing PostgreSQL database named `kivo-db` and set the connection string in `.env`.

```dotenv
DATABASE_URL=postgresql://USERNAME:PASSWORD@localhost:5432/kivo-db
APP_HOST=127.0.0.1
APP_PORT=3000
```

Use a PostgreSQL role that can apply migrations to the database. URL-encode reserved characters in the username or password. The server and Prisma CLI both load `DATABASE_URL` from `.env`.

From the project directory, with dependencies installed:

```sh
npm run db:migrate
npm run dev
```

Open [Swagger UI](http://127.0.0.1:3000/api-docs/) to browse and call the Device APIs. For a compiled run, use `npm run build` followed by `npm start`. The `PORT` environment variable takes precedence over `APP_PORT`.

## Phase One mission intake

The migration adds seven tables without changing device ownership. Provision the
real organization, tenant, and external system in Kivo's database. Create exactly
one legacy ingress mapping using the tenant and external system IDs selected for
this ICScore deployment. Keep it disabled during broker verification.

```sql
-- Supply ingress_queue, tenant_id, external_system_id with psql -v.
INSERT INTO tenant_integrations (id, tenant_id, external_system_id, ingress_key, enabled)
VALUES (gen_random_uuid(), :'tenant_id'::uuid, :'external_system_id'::uuid, :'ingress_queue', false);
```

The existing broker must have a dedicated durable ingress queue bound only to
`icscore.integration` with `icscore.operational-assignment.ready`, plus a durable
DLQ. Before enabling intake, verify from the Kivo deployment network that the
configured broker and vhost are reachable and these exact queues exist. Inspect
both queue bindings and publisher permissions, including default-exchange writes
that could target the ingress queue directly. Only the authenticated, dedicated
ICScore deployment should be able to publish into this binding. Verify that the
existing consumer credential can passively check the exchange and both queues,
consume the ingress, and publish to the DLQ through the default exchange.
Validate those permissions and routing with an authorized publisher and a
different principal in an isolated broker test environment. Keep the queue
disabled if isolation cannot be established under the existing broker policies.

After verification, configure `KIVO_MISSION_INGRESS_QUEUE` and
`KIVO_MISSION_DLQ`. Set `KIVO_VERIFIED_MISSION_INGRESS_QUEUE` to the exact reviewed
ingress queue and enable its database mapping. Supply the existing
`RABBITMQ_HOST`, `RABBITMQ_PORT`, `RABBITMQ_USERNAME`, `RABBITMQ_PASSWORD`, and
`RABBITMQ_VHOST` unchanged. The attestation is an operator assertion about that
deployment, so clear it if the connection, bindings, or permissions change.
Treat a provisioned ingress key as immutable and create a new mapping for any
replacement source or tenant.

Transient storage failures get up to three attempts per delivery, with short
delays. A connection loss can cause redelivery. A failed or unroutable DLQ
handoff leaves the original delivery unacknowledged. Restrict DLQ access and
retention because rejected payloads can contain driver details. The snapshot
projection stores the driver ID and omits the driver's name and license number.
A valid late revision remains available in history and leaves the latest
revision pointer unchanged.

The read routes are disabled in the default bootstrap. Supply an approved
`TenantAuthorization` implementation to `configureMissions` before exposing them.

Run unit checks with `node --import tsx --test tests/mission-ingress.test.ts`.
Set `KIVO_TEST_DATABASE_URL` to an isolated, migrated loopback database named
`kivo_phase_one_test` to include the PostgreSQL and HTTP checks.
