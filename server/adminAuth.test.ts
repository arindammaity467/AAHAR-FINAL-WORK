import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createConfiguredDevelopmentAdmin,
  matchesConfiguredDevelopmentAdmin,
} from './adminAuth.ts';

test('configured local admin credentials work without changing production bootstrap', () => {
  const env = {
    NODE_ENV: 'development',
    ADMIN_EMAIL: ' Admin@Example.com ',
    ADMIN_PASSWORD: 'localpass1',
    ADMIN_NAME: 'Local Admin',
  };
  const admin = createConfiguredDevelopmentAdmin(env);

  assert.ok(admin);
  assert.equal(admin.email, 'admin@example.com');
  assert.equal(admin.name, 'Local Admin');
  assert.equal(
    matchesConfiguredDevelopmentAdmin(' ADMIN@example.com ', 'localpass1', admin),
    true,
  );
  assert.equal(
    matchesConfiguredDevelopmentAdmin('admin@example.com', 'wrong-password', admin),
    false,
  );
});

test('configured admin credentials are not used in production mode', () => {
  const admin = createConfiguredDevelopmentAdmin({
    NODE_ENV: 'production',
    ADMIN_EMAIL: 'admin@example.com',
    ADMIN_PASSWORD: 'production-password',
  });

  assert.equal(admin, null);
  assert.equal(
    matchesConfiguredDevelopmentAdmin(
      'admin@example.com',
      'production-password',
      admin,
    ),
    false,
  );
});

test('configured local admin requires both environment values', () => {
  assert.equal(
    createConfiguredDevelopmentAdmin({
      NODE_ENV: 'development',
      ADMIN_EMAIL: 'admin@example.com',
    }),
    null,
  );
  assert.equal(
    createConfiguredDevelopmentAdmin({
      NODE_ENV: 'development',
      ADMIN_PASSWORD: 'local-password',
    }),
    null,
  );
});
