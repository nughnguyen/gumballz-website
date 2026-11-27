// Resolve hook for the node:test runs only (NOT used by Next.js).
// Node's ESM loader does not resolve extensionless relative imports such
// as `from './parse'` inside process.ts; this hook maps them to the .ts
// file so `node --test` can import the real route modules directly.
// Loaded via register-hooks.mjs (see the header of the *.test.mjs files).
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context);
  } catch (error) {
    if (typeof specifier === 'string' && specifier.startsWith('.') && !/\.[a-z0-9]+$/i.test(specifier)) {
      const parentPath = fileURLToPath(context.parentURL);
      const candidate = path.resolve(path.dirname(parentPath), `${specifier}.ts`);
      if (existsSync(candidate)) {
        return { url: pathToFileURL(candidate).href, shortCircuit: true };
      }
    }
    throw error;
  }
}
