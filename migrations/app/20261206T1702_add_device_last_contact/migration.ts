#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/9b299fd21ad8e942bfc52a778a5d858cb76034c0de0da161fd6c35b0fca64f5d/contract';
import endContract from '../../snapshots/9b299fd21ad8e942bfc52a778a5d858cb76034c0de0da161fd6c35b0fca64f5d/contract.json' with { type: 'json' };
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

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'configuration_deployments',
        columns: [
          col('applied_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('attempt_count', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('configuration_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('failure_reason', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('published_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('received_at', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('PENDING'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updated_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'configuration_deployments_status_check_18185ffb',
            sql`"status" IN ('PENDING', 'PUBLISHED', 'RECEIVED', 'APPLIED', 'FAILED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'configuration_secrets',
        columns: [
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('encrypted_value', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('key_version', 'character varying(50)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 50 } },
          }),
          col('purpose', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'configuration_secrets_purpose_check_c893805b',
            sql`"purpose" IN ('WIFI_PASSWORD')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'device_configurations',
        columns: [
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('device_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('version', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'devices',
        columns: [
          col('created_at', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('device_id', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('name', 'character varying(150)', {
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 150 } },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('REGISTERED'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updated_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'devices_status_check_146b900d',
            sql`"status" IN ('REGISTERED', 'ACTIVE', 'INACTIVE', 'DISABLED')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'mqtt_configurations',
        columns: [
          col('configuration_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('host', 'character varying(255)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 255 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('port', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('use_tls', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'wifi_configurations',
        columns: [
          col('configuration_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('password_secret_id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('ssid', 'character varying(100)', {
            notNull: true,
            codecRef: { codecId: 'sql/varchar@1', typeParams: { length: 100 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'device_configurations',
        constraint: 'device_configurations_device_id_version_key',
        columns: ['device_id', 'version'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'devices',
        constraint: 'devices_device_id_key',
        columns: ['device_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'mqtt_configurations',
        constraint: 'mqtt_configurations_configuration_id_key',
        columns: ['configuration_id'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'wifi_configurations',
        constraint: 'wifi_configurations_configuration_id_key',
        columns: ['configuration_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'configuration_deployments',
        index: 'configuration_deployments_configuration_id_idx_d78def57',
        columns: ['configuration_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'configuration_deployments',
        index: 'configuration_deployments_configuration_id_status_idx_c683e8bf',
        columns: ['configuration_id', 'status'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'device_configurations',
        index: 'device_configurations_device_id_created_at_idx_722ed4f4',
        columns: ['device_id', 'created_at'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'device_configurations',
        index: 'device_configurations_device_id_idx_8f329912',
        columns: ['device_id'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'wifi_configurations',
        index: 'wifi_configurations_password_secret_id_idx_5b06308c',
        columns: ['password_secret_id'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'configuration_deployments',
        foreignKey: {
          name: 'configuration_deployments_configuration_id_fkey',
          columns: ['configuration_id'],
          references: { schema: 'public', table: 'device_configurations', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'device_configurations',
        foreignKey: {
          name: 'device_configurations_device_id_fkey',
          columns: ['device_id'],
          references: { schema: 'public', table: 'devices', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'mqtt_configurations',
        foreignKey: {
          name: 'mqtt_configurations_configuration_id_fkey',
          columns: ['configuration_id'],
          references: { schema: 'public', table: 'device_configurations', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'wifi_configurations',
        foreignKey: {
          name: 'wifi_configurations_configuration_id_fkey',
          columns: ['configuration_id'],
          references: { schema: 'public', table: 'device_configurations', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'wifi_configurations',
        foreignKey: {
          name: 'wifi_configurations_password_secret_id_fkey',
          columns: ['password_secret_id'],
          references: { schema: 'public', table: 'configuration_secrets', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
