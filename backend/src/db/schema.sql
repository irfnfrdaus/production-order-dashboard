CREATE TABLE IF NOT EXISTS orders (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  product_name TEXT    NOT NULL CHECK (length(product_name) BETWEEN 1 AND 120),
  quantity     INTEGER NOT NULL CHECK (quantity > 0),
  status       TEXT    NOT NULL DEFAULT 'Pending'
                       CHECK (status IN ('Pending', 'In Progress', 'Completed')),
  due_date     TEXT    NOT NULL, -- calendar date, YYYY-MM-DD
  created_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- These match the list endpoint's two sort orders, so pages are read without sorting.
-- Unfiltered: active orders first, then completed ones, each by due date.
CREATE INDEX IF NOT EXISTS idx_orders_active_due_date
  ON orders ((status = 'Completed'), due_date, id);
-- Filtered by status:
CREATE INDEX IF NOT EXISTS idx_orders_status_due_date ON orders (status, due_date, id);
