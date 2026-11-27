// Registers test-hooks.mjs for `node --test` runs (see test files).
import { register } from 'node:module';

register('./test-hooks.mjs', import.meta.url);
