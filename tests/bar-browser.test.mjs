import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm, readFile, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { BROWSER } from '../mods/omarchy-bar/browser.js';

const execute = promisify(execFile);

// Runs the button with only these programs on the PATH, and returns the one it started.
async function press(programs) {
  const root = await mkdtemp(`${tmpdir()}/herdr-bar-browser-`);
  try {
    for (const name of ['sh', 'setsid']) {
      await symlink((await execute('sh', ['-c', `command -v ${name}`])).stdout.trim(), `${root}/${name}`);
    }
    for (const name of programs) {
      await writeFile(`${root}/${name}`, `#!/bin/sh\nprintf '%s\\n' "${name} $*" > ${root}/started\n`, { mode: 0o755 });
    }
    // Stands in for the login shell, whose profile would add the real programs to the PATH.
    await writeFile(`${root}/login`, '#!/bin/sh\n[ "$1" = -lc ] && exec sh -c "$2"\n', { mode: 0o755 });
    const [cmd, ...args] = BROWSER;
    await execute(`${root}/${cmd}`, args, { env: { HOME: root, SHELL: `${root}/login`, PATH: root } });
    let got = '';
    for (let i = 0; i < 50 && !got; i++) {
      got = await readFile(`${root}/started`, 'utf8').catch(() => '');
      if (!got) await new Promise((r) => setTimeout(r, 20));
    }
    return got.trim();
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

test('the bar Browser button opens terminal-browser in a Ghostty window', async () => {
  assert.equal(await press(['ghostty', 'terminal-browser', 'xdg-open']), 'ghostty -e terminal-browser https://duckduckgo.com');
});

test('the bar Browser button opens the default browser when Ghostty or terminal-browser is missing', async () => {
  assert.equal(await press(['xdg-open']), 'xdg-open https://duckduckgo.com');
  assert.equal(await press(['ghostty', 'xdg-open']), 'xdg-open https://duckduckgo.com');
  assert.equal(await press(['terminal-browser', 'xdg-open']), 'xdg-open https://duckduckgo.com');
});
