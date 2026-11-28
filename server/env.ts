import { config as configureDotenv } from 'dotenv';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export type EnvironmentSource = 'app-root' | 'parent-folder' | 'none';

export function loadEnvironment(
  appDirectory: string,
  environment: NodeJS.ProcessEnv = process.env,
  log: (message: string) => void = console.info,
): EnvironmentSource {
  const candidates: Array<{ source: Exclude<EnvironmentSource, 'none'>; path: string }> = [
    { source: 'app-root', path: resolve(appDirectory, '.env') },
    { source: 'parent-folder', path: resolve(appDirectory, '..', '.env') },
  ];
  const candidate = candidates.find(({ path }) => existsSync(path));

  if (!candidate) {
    log('[Environment] No .env file found in the app root or parent folder.');
    return 'none';
  }

  const result = configureDotenv({
    path: candidate.path,
    processEnv: environment,
    quiet: true,
  });
  if (result.error) {
    throw result.error;
  }

  log(`[Environment] Loaded .env from ${candidate.source}.`);
  return candidate.source;
}

