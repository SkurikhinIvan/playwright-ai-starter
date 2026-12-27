/**
 * Database checks: confirm that what the API or UI did is really stored.
 * They run only when a database is configured (DB_CLIENT and DB_* settings), so against the
 * public demo they are skipped with a clear note. They show how to write database checks.
 */
import { test, expect } from '@toolshop/fixtures';

test.describe('Customer data in the database @db', () => {
  test('a customer registered through the API is saved correctly @destructive', async ({ db, newCustomer }) => {
    const row = await db.queryOne<{ email: string; first_name: string; last_name: string; city: string }>(
      'SELECT email, first_name, last_name, city FROM users WHERE id = ?',
      [newCustomer.id],
    );

    expect(row, 'customer row should exist').toBeDefined();
    expect(row).toMatchObject({
      email: newCustomer.email,
      first_name: newCustomer.first_name,
      last_name: newCustomer.last_name,
      city: newCustomer.address.city,
    });
  });
});
