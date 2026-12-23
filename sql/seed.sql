INSERT INTO customers (name, email) VALUES
  ('Asha Rao', 'asha@example.com'),
  ('Rohan Mehta', 'rohan@example.com'),
  ('Maya Singh', 'maya@example.com'),
  ('Vikram Shah', 'vikram@example.com'),
  ('Neha Patel', 'neha@example.com');

INSERT INTO products (sku, name, category, price_cents) VALUES
  ('COF-001', 'Arabica Coffee Beans', 'Grocery', 1299),
  ('FIL-001', 'Reusable Coffee Filter', 'Kitchen', 899),
  ('MUG-001', 'Ceramic Travel Mug', 'Kitchen', 1899),
  ('TEA-001', 'Masala Chai Blend', 'Grocery', 699),
  ('SCA-001', 'Digital Kitchen Scale', 'Kitchen', 2499),
  ('CHO-001', 'Dark Chocolate Bar', 'Grocery', 499);

INSERT INTO orders (customer_id, ordered_at) VALUES
  (1, '2026-01-05T10:00:00Z'), (1, '2026-02-10T10:00:00Z'),
  (2, '2026-01-08T10:00:00Z'), (2, '2026-02-12T10:00:00Z'),
  (3, '2026-01-11T10:00:00Z'), (3, '2026-02-15T10:00:00Z'),
  (4, '2026-01-14T10:00:00Z'), (5, '2026-02-18T10:00:00Z');

INSERT INTO order_items (order_id, product_id, quantity, unit_price_cents) VALUES
  (1, 1, 1, 1299), (1, 2, 1, 899), (1, 3, 1, 1899),
  (2, 1, 2, 1299), (2, 2, 1, 899), (2, 6, 2, 499),
  (3, 1, 1, 1299), (3, 2, 1, 899), (3, 3, 1, 1899),
  (4, 1, 1, 1299), (4, 4, 1, 699), (4, 6, 1, 499),
  (5, 4, 2, 699), (5, 6, 1, 499),
  (6, 1, 1, 1299), (6, 2, 1, 899), (6, 5, 1, 2499),
  (7, 1, 1, 1299), (7, 3, 1, 1899),
  (8, 1, 1, 1299), (8, 2, 1, 899), (8, 6, 1, 499);
