import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

// when the site last changed: the date of the newest commit, read once per build. the build's own date
// when there is no git history to read (a tarball, a CI checkout without .git)
export const lastUpdated = (() => {
  try {
    return new Date(execSync('git log -1 --format=%cI', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim());
  } catch {
    return new Date();
  }
})();

// whether the CV is there to link to (seo.ts: author.cv). until public/cv.pdf exists, nothing offers it:
// not the hero, the footer, the palette, the terminal or the 404, so no link downloads a missing page
export const hasCv = existsSync(join(process.cwd(), 'public', 'cv.pdf'));
