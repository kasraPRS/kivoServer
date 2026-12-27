#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/63d39bedb0d5c73f109de28d88c0529498ad47e6ca3963967d0ba7c9975ea9d6/contract';
import endContract from '../../snapshots/63d39bedb0d5c73f109de28d88c0529498ad47e6ca3963967d0ba7c9975ea9d6/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/9b299fd21ad8e942bfc52a778a5d858cb76034c0de0da161fd6c35b0fca64f5d/contract';
import startContract from '../../snapshots/9b299fd21ad8e942bfc52a778a5d858cb76034c0de0da161fd6c35b0fca64f5d/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'device_vehicle_bindings',
        columns: [
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('device_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('external_vehicle_id', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('updated_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'external_systems',
        columns: [
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('key', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('name', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'imported_missions',
        columns: [
          col('external_mission_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('integration_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('latest_revision', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('tenant_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('updated_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('imported_mission_positive_revision_d32cbaa3', sql`latest_revision > 0`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'integration_inbox',
        columns: [
          col('event_hash', 'character varying(64)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 64 } },
          }),
          col('event_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('integration_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('outcome', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('processed_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('tenant_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['tenant_id', 'integration_id', 'event_id']),
          checkExpression(
            'integration_inbox_outcome_check_7d0ba3e2',
            sql`"outcome" IN ('APPLIED', 'STALE', 'DUPLICATE_REVISION', 'REVISION_CONFLICT')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'mission_snapshots',
        columns: [
          col('mission_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('occurred_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('route_plan_revision', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('shift_end', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('shift_start', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('snapshot', 'jsonb', { notNull: true, codecRef: { codecId: 'pg/jsonb@1' } }),
          col('snapshot_hash', 'character varying(64)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 64 } },
          }),
          col('source_revision', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('tenant_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['tenant_id', 'mission_id', 'source_revision']),
          checkExpression(
            'mission_snapshot_valid_revision_and_shift_74058b94',
            sql`source_revision > 0 AND route_plan_revision >= 0 AND shift_end > shift_start`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'organizations',
        columns: [
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('key', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('name', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'tenant_integrations',
        columns: [
          col('enabled', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('external_system_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('ingress_key', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('tenant_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'tenants',
        columns: [
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('key', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('name', 'character varying(150)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('organization_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'device_vehicle_bindings',
        constraint: 'device_vehicle_bindings_device_id_external_vehicle_id_key',
        columns: ['device_id', 'external_vehicle_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'device_vehicle_bindings',
        constraint: 'device_vehicle_bindings_external_vehicle_id_key',
        columns: ['external_vehicle_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'external_systems',
        constraint: 'external_systems_key_key',
        columns: ['key'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'imported_missions',
        constraint: 'imported_missions_tenant_id_id_key',
        columns: ['tenant_id', 'id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'imported_missions',
        constraint: 'imported_missions_tenant_id_integration_id_external_mission_id_',
        columns: ['tenant_id', 'integration_id', 'external_mission_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'organizations',
        constraint: 'organizations_key_key',
        columns: ['key'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'tenant_integrations',
        constraint: 'tenant_integrations_ingress_key_key',
        columns: ['ingress_key'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'tenant_integrations',
        constraint: 'tenant_integrations_tenant_id_id_key',
        columns: ['tenant_id', 'id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'tenants',
        constraint: 'tenants_organization_id_key_key',
        columns: ['organization_id', 'key'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'device_vehicle_bindings',
        index: 'device_vehicle_bindings_device_id_idx_8f329912',
        columns: ['device_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'imported_missions',
        index: 'imported_missions_tenant_id_integration_id_idx_3a915ba6',
        columns: ['tenant_id', 'integration_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'integration_inbox',
        index: 'integration_inbox_processed_at_idx_34cde4f8',
        columns: ['processed_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'integration_inbox',
        index: 'integration_inbox_tenant_id_integration_id_idx_3a915ba6',
        columns: ['tenant_id', 'integration_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'mission_snapshots',
        index: 'mission_snapshots_tenant_id_mission_id_idx_79cdedcb',
        columns: ['tenant_id', 'mission_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tenant_integrations',
        index: 'tenant_integrations_external_system_id_idx_92345d81',
        columns: ['external_system_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tenant_integrations',
        index: 'tenant_integrations_tenant_id_idx_41c0d441',
        columns: ['tenant_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'tenants',
        index: 'tenants_organization_id_idx_1a5cd3f5',
        columns: ['organization_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'device_vehicle_bindings',
        foreignKey: {
          name: 'device_vehicle_bindings_device_id_fkey',
          columns: ['device_id'],
          references: { schema: 'public', table: 'devices', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'imported_missions',
        foreignKey: {
          name: 'imported_missions_tenant_id_integration_id_fkey',
          columns: ['tenant_id', 'integration_id'],
          references: {
            schema: 'public',
            table: 'tenant_integrations',
            columns: ['tenant_id', 'id'],
          },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'integration_inbox',
        foreignKey: {
          name: 'integration_inbox_tenant_id_integration_id_fkey',
          columns: ['tenant_id', 'integration_id'],
          references: {
            schema: 'public',
            table: 'tenant_integrations',
            columns: ['tenant_id', 'id'],
          },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'mission_snapshots',
        foreignKey: {
          name: 'mission_snapshots_tenant_id_mission_id_fkey',
          columns: ['tenant_id', 'mission_id'],
          references: {
            schema: 'public',
            table: 'imported_missions',
            columns: ['tenant_id', 'id'],
          },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'tenant_integrations',
        foreignKey: {
          name: 'tenant_integrations_tenant_id_fkey',
          columns: ['tenant_id'],
          references: { schema: 'public', table: 'tenants', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'tenant_integrations',
        foreignKey: {
          name: 'tenant_integrations_external_system_id_fkey',
          columns: ['external_system_id'],
          references: { schema: 'public', table: 'external_systems', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'tenants',
        foreignKey: {
          name: 'tenants_organization_id_fkey',
          columns: ['organization_id'],
          references: { schema: 'public', table: 'organizations', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
