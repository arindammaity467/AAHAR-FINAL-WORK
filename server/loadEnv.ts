import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnvironment } from './env.ts';

const appDirectory = resolve(fileURLToPath(new URL('..', import.meta.url)));
loadEnvironment(appDirectory);
