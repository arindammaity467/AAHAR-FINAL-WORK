import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { loadEnvironment } from './env.ts';

function createTemporaryDirectory(): string {
  return mkdtempSync(join(tmpdir(), 'tastybites-env-test-'));
}

test('loads app-root .env before the parent file and preserves existing environment values', () => {
  const parentDirectory = createTemporaryDirectory();
  const appDirectory = join(parentDirectory, 'app');
  mkdirSync(appDirectory);
  writeFileSync(join(appDirectory, '.env'), 'TEST_ENV_SOURCE=app-root\nTEST_SHELL_VALUE=file\n');
  writeFileSync(join(parentDirectory, '.env'), 'TEST_ENV_SOURCE=parent-folder\n');

  try {
    const environment: NodeJS.ProcessEnv = { TEST_SHELL_VALUE: 'shell' };
    const messages: string[] = [];

    assert.equal(loadEnvironment(appDirectory, environment, (message) => messages.push(message)), 'app-root');
    assert.equal(environment.TEST_ENV_SOURCE, 'app-root');
    assert.equal(environment.TEST_SHELL_VALUE, 'shell');
    assert.deepEqual(messages, ['[Environment] Loaded .env from app-root.']);
  } finally {
    rmSync(parentDirectory, { recursive: true, force: true });
  }
});

test('loads the parent .env when the app-root file is absent', () => {
  const parentDirectory = createTemporaryDirectory();
  const appDirectory = join(parentDirectory, 'app');
  mkdirSync(appDirectory);
  writeFileSync(join(parentDirectory, '.env'), 'TEST_ENV_SOURCE=parent-folder\n');

  try {
    const environment: NodeJS.ProcessEnv = {};
    const messages: string[] = [];

    assert.equal(loadEnvironment(appDirectory, environment, (message) => messages.push(message)), 'parent-folder');
    assert.equal(environment.TEST_ENV_SOURCE, 'parent-folder');
    assert.deepEqual(messages, ['[Environment] Loaded .env from parent-folder.']);
  } finally {
    rmSync(parentDirectory, { recursive: true, force: true });
  }
});

test('continues without a .env file and reports no file location', () => {
  const appDirectory = createTemporaryDirectory();

  try {
    const messages: string[] = [];

    assert.equal(loadEnvironment(appDirectory, {}, (message) => messages.push(message)), 'none');
    assert.deepEqual(messages, ['[Environment] No .env file found in the app root or parent folder.']);
  } finally {
    rmSync(appDirectory, { recursive: true, force: true });
  }
});
