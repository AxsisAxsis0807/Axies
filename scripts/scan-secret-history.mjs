import { execFileSync } from 'node:child_process';

// Conservative local scan; never print matching bytes or secret values.
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const patterns = [
  ['private key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA |ENCRYPTED )?PRIVATE KEY-----/],
  ['GitHub credential', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{45,})\b/],
  ['AWS access key', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
  ['Stripe live secret', /\b(?:sk_live|rk_live)_[A-Za-z0-9]{20,}\b/],
  ['Slack token', /\bxox[baprs]-[A-Za-z0-9-]{20,}\b/],
  ['credential URL', /\bhttps?:\/\/[^/\s:@]+:[^/\s@]+@[^/\s]+/i],
];
const blobs = new Map();
for (const commit of git('rev-list', '--all').trim().split('\n').filter(Boolean)) {
  for (const entry of git('ls-tree', '-r', '-z', commit).split('\0').filter(Boolean)) {
    const match = /^([0-7]+) blob ([a-f0-9]+)\t([\s\S]+)$/.exec(entry);
    if (!match) continue;
    if (!blobs.has(match[2])) blobs.set(match[2], { commit, path: match[3] });
  }
}
let findings = 0;
let skipped = 0;
for (const [sha, location] of blobs) {
  const size = Number(git('cat-file', '-s', sha).trim());
  if (!Number.isFinite(size) || size > 8 * 1024 * 1024) {
    console.error('Unscanned large blob:', sha, JSON.stringify(location.path));
    skipped++;
    continue;
  }
  const bytes = execFileSync('git', ['cat-file', 'blob', sha], { maxBuffer: 9 * 1024 * 1024 });
  const content = bytes.toString('utf8');
  for (const [label, pattern] of patterns) {
    if (pattern.test(content)) {
      // Do not expose potentially sensitive paths or contents in the log.
      console.error('Possible credential:', label, 'blob', sha, 'commit', location.commit);
      findings++;
    }
  }
}
console.log(JSON.stringify({ uniqueBlobs: blobs.size, findings, skipped }));
if (findings || skipped) process.exitCode = 1;
