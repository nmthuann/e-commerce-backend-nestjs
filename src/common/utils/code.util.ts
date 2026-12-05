import { EntityManager } from 'typeorm';

/**
 * Lấy trước id kế tiếp từ sequence của cột SERIAL để sinh mã chứng từ từ id
 * (vd PO000123) ngay trong câu INSERT — không trùng mã khi tạo đồng thời.
 */
export async function nextId(
  manager: EntityManager,
  table: string,
): Promise<number> {
  const [{ id }] = await manager.query(
    `SELECT nextval(pg_get_serial_sequence($1, 'id'))::int AS id`,
    [table],
  );
  return id;
}

export const formatCode = (prefix: string, id: number): string =>
  `${prefix}${String(id).padStart(6, '0')}`;
