// Usage: pnpm new:post --title "My article" [--lang es|en|both] [--section blog|news] [--id my-article]
// Creates a draft in content/editorial. Defaults: Spanish, blog. The title is asked for when missing.
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';

import { createPost, type NewPost } from '../src/lib/editorial/scaffold.ts';

const root = path.join(import.meta.dirname, '../content/editorial');

async function ask(question: string): Promise<string> {
  if (!process.stdin.isTTY) throw new Error('Pass --title when not running in a terminal');
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
}

try {
  const { values } = parseArgs({
    options: {
      title: { type: 'string' },
      lang: { type: 'string' },
      section: { type: 'string' },
      id: { type: 'string' },
    },
  });
  const files = createPost(root, {
    title: values.title ?? (await ask('Title: ')),
    lang: values.lang as NewPost['lang'],
    section: values.section as NewPost['section'],
    id: values.id,
  });
  for (const file of files) console.log(`Created ${path.relative(process.cwd(), file)}`);
  console.log('Fill in the description, then write. Images go in content/editorial/assets/<id>/.');
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
