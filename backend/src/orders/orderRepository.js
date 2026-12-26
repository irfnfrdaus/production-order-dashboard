const toOrder = (row) =>
  row && {
    id: row.id,
    productName: row.product_name,
    quantity: row.quantity,
    status: row.status,
    dueDate: row.due_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };

/**
 * All order queries the API makes live here. The methods are async even though
 * node:sqlite is not, so a networked database such as PostgreSQL can
 * replace it without changing the service layer.
 */
export function createOrderRepository(db) {
  return {
    async list({ status, limit, offset }) {
      const where = status ? 'WHERE status = @status' : '';
      const filter = status ? { status } : {};
      // Without a filter, completed orders go last so they never bury active work.
      // Both orderings have a matching index in schema.sql.
      const orderBy = status ? 'due_date, id' : "(status = 'Completed'), due_date, id";
      const rows = db
        .prepare(`SELECT * FROM orders ${where} ORDER BY ${orderBy} LIMIT @limit OFFSET @offset`)
        .all({ ...filter, limit, offset });
      const { total } = db.prepare(`SELECT COUNT(*) AS total FROM orders ${where}`).get(filter);
      return { orders: rows.map(toOrder), total };
    },

    async countByStatus() {
      return db.prepare('SELECT status, COUNT(*) AS count FROM orders GROUP BY status').all();
    },

    /** Counts orders due before `date` that have one of the given statuses. */
    async countDueBefore(date, statuses) {
      const placeholders = statuses.map(() => '?').join(', ');
      return db
        .prepare(
          `SELECT COUNT(*) AS count FROM orders WHERE status IN (${placeholders}) AND due_date < ?`,
        )
        .get(...statuses, date).count;
    },

    async findById(id) {
      return toOrder(db.prepare('SELECT * FROM orders WHERE id = ?').get(id));
    },

    async create({ productName, quantity, dueDate }) {
      return toOrder(
        db
          .prepare(
            `INSERT INTO orders (product_name, quantity, due_date)
             VALUES (@productName, @quantity, @dueDate) RETURNING *`,
          )
          .get({ productName, quantity, dueDate }),
      );
    },

    /**
     * Changes the status only if it is still `from`. Returns undefined when
     * another request changed the order first.
     */
    async updateStatus(id, { from, to }) {
      return toOrder(
        db
          .prepare(
            `UPDATE orders
             SET status = @to, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
             WHERE id = @id AND status = @from RETURNING *`,
          )
          .get({ id, from, to }),
      );
    },
  };
}
