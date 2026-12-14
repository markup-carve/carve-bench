// Checks out carve-js at the commit carve-main.json names, into .engines/carve-js-main at the repository root, and builds it.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const pin = JSON.parse(readFileSync('carve-main.json', 'utf8'));
const dir = '../../.engines/carve-js-main';
const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();

const fresh = !existsSync(`${dir}/.git`);
if (fresh) execFileSync('git', ['clone', '--quiet', '--no-checkout', pin.url, dir], { stdio: 'inherit' });
// A --no-checkout clone whose HEAD already is the pin still needs the checkout.
if (fresh || git('rev-parse', 'HEAD') !== pin.commit) {
    if (git('rev-parse', 'HEAD') !== pin.commit) git('fetch', '--quiet', 'origin', pin.ref);
    git('checkout', '--quiet', '--detach', pin.commit);
}
if (git('status', '--porcelain', '--untracked-files=no') !== '') throw new Error(`${dir} has local changes`);
// npm ci runs the package's prepare script, which builds dist/.
execFileSync('npm', ['ci', '--no-audit', '--no-fund', '--silent'], { cwd: dir, stdio: 'inherit' });
console.log(`carve-js ${git('rev-parse', 'HEAD')}`);
