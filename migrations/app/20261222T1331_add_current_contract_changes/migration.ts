#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/4e548466ea177628ad161efef4a2cef0a85e22dd68ba136f0953be0330589155/contract';
import startContract from '../../snapshots/4e548466ea177628ad161efef4a2cef0a85e22dd68ba136f0953be0330589155/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/5b9085dc877ec7e30ab2cf959dac6cd63227cff9c5c100804686a4b7cf80a00a/contract';
import endContract from '../../snapshots/5b9085dc877ec7e30ab2cf959dac6cd63227cff9c5c100804686a4b7cf80a00a/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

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
          col('external_vehicle_id', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('updated_at', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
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
      this.createIndex({
        schema: 'public',
        table: 'device_vehicle_bindings',
        index: 'device_vehicle_bindings_device_id_idx_8f329912',
        columns: ['device_id'],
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
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
