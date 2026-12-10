import { DbClient, query } from '../db';

export async function logAudit(
  params: {
    userId?: string | null;
    action: string;
    entityType: string;
    entityId?: string | null;
    details?: Record<string, unknown>;
  },
  client?: DbClient
): Promise<void> {
  const executor = client ?? { query };
  await executor.query(
    `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details)
     VALUES ($1, $2, $3, $4, $5)`,
    [
      params.userId ?? null,
      params.action,
      params.entityType,
      params.entityId ?? null,
      params.details ? JSON.stringify(params.details) : null,
    ]
  );
}
