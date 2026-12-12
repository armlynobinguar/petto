import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const dir = join(process.cwd(), 'src/pages');
const pages = readdirSync(dir).filter((f) => /^[A-Z]\w+\.tsx$/.test(f));

describe('page titles', () => {
  it('finds the pages', () => {
    expect(pages.length).toBeGreaterThanOrEqual(9);
  });

  it.each(pages)('%s names its browser tab', (file) => {
    expect(readFileSync(join(dir, file), 'utf8')).toMatch(/usePageTitle\(/);
  });
});
