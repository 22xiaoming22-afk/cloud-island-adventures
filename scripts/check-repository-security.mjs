import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import childProcess from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {isLocalReviewOnly} from './local-review-only.mjs';

export const MAX_GIT_FILE_BYTES = 100 * 1024 * 1024;

const PRIVATE_DIRECTORIES = new Set([
  'docs', 'reports', 'backups', 'backup', 'save-exports', 'save_exports',
  'child-data', 'child_data', 'learner-data', 'user-data', 'local-data',
  'learning-history', 'transcripts', 'transcript', 'recordings', 'recording-work',
  'screenshots', 'ledger', 'ledgers', 'cost-ledger', 'cost-ledgers', 'usage-ledger', 'usage-ledgers',
]);
const CREDENTIAL_DIRECTORIES = new Set(['.aws', '.ssh', '.gnupg', '.direnv']);
const ARTIFACT_DIRECTORIES = new Set(['.git', 'node_modules', '.next']);
const DATA_EXTENSIONS = /\.(?:jsonl?|csv|tsv|txt|md|log|sqlite3?|db|zip|7z|tar|gz|tgz|xlsx?)$/i;
const TEXT_EXTENSIONS = new Set([
  '.ts', '.tsx', '.mts', '.js', '.jsx', '.mjs', '.cjs', '.sql', '.css', '.scss', '.html', '.htm',
  '.json', '.jsonc', '.md', '.mdx', '.txt', '.yaml', '.yml', '.toml', '.ini',
  '.cfg', '.conf', '.xml', '.svg', '.sh', '.zsh', '.bash', '.command', '.ps1',
  '.bat', '.cmd', '.properties', '.lock',
]);
const TEXT_FILENAMES = new Set([
  '.gitignore', '.gitattributes', '.editorconfig', '.gitmodules',
  'dockerfile', 'makefile', 'license', 'licence', 'copying', 'notice', 'credits',
]);

const SECRET_RULES = [
  ['OPENAI_TOKEN', /\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{20,}\b/],
  ['ANTHROPIC_TOKEN', /\bsk-ant-[A-Za-z0-9_-]{20,}\b/],
  ['GITHUB_TOKEN', /\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/],
  ['AWS_ACCESS_ID', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
  ['PRIVATE_KEY_BLOCK', /-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/],
  ['GOOGLE_API_KEY', /\bAIza[A-Za-z0-9_-]{35}\b/],
  ['SLACK_TOKEN', /\bxox[baprs]-[A-Za-z0-9-]{15,}\b/],
  ['STRIPE_LIVE_SECRET', /\b(?:sk|rk)_live_[A-Za-z0-9]{16,}\b/],
  ['SUPABASE_SECRET', /\bsb_secret_[A-Za-z0-9_-]{20,}\b/],
  ['RESEND_SECRET', /\bre_[A-Za-z0-9]{20,}\b/],
  ['CREDENTIAL_URL', /(?:https?|postgres(?:ql)?):\/\/[^\s/:@"'<>]+:[^\s/@"'<>]{4,}@/],
  ['TOKEN_QUERY', /[?&](?:access_token|api_key|apikey|secret|token)=[^&\s"'<>]{12,}/i],
];

/** Names are checked before lstat, readFile, or index-blob reads. */
export function blockedPathRule(file) {
  if (typeof file !== 'string' || !file || path.posix.isAbsolute(file)
      || /^[A-Za-z]:[\\/]/.test(file) || /[\u0000-\u001f\u007f]/.test(file)) return 'UNSAFE_GIT_PATH';
  const parts = file.replaceAll('\\', '/').split('/');
  if (parts.some(part => !part || part === '.' || part === '..')) return 'UNSAFE_GIT_PATH';
  const lower = parts.map(part => part.toLowerCase()), base = lower.at(-1);
  if (lower.some(part => /^\.env(?:\.|$)/.test(part) || part === '.envrc')) {
    if (file !== '.env.example') return 'ENV_FILE_NOT_ALLOWED';
  }
  if (lower.some(part => CREDENTIAL_DIRECTORIES.has(part))
      || ['.npmrc', '.pypirc', '.netrc', '.git-credentials', '.secret', '.secrets', 'credentials.json', 'secrets.json', 'secrets.yml', 'secrets.yaml', 'id_rsa', 'id_dsa', 'id_ecdsa', 'id_ed25519'].includes(base)
      || /^(?:service-account.*|client_secret.*)\.json$/i.test(base)
      || /^(?:[a-z0-9_.-]+[-_.])?(?:api[-_]?keys?|access[-_]?tokens?|auth[-_]?tokens?|credentials?)(?:\.(?:json|txt|ya?ml|env))?$/i.test(base)
      || /^(?:keys?|tokens?|secrets?)(?:\.(?:json|txt|ya?ml|env))?$/i.test(base)
      || /(?:^|[._-])private[-_]?key(?:[._-]|$)/i.test(base)
      || /\.(?:env|pem|key|p12|pfx|keystore)$/i.test(base)
      || (lower.includes('.config') && lower.includes('gh') && base === 'hosts.yml')) return 'CREDENTIAL_FILE_NOT_ALLOWED';
  if (lower.some(part => PRIVATE_DIRECTORIES.has(part))) return 'PRIVATE_DATA_DIRECTORY';
  if (isLocalReviewOnly(file)) return 'LOCAL_REVIEW_FILE_NOT_FOR_RELEASE';
  if (/^(?:adventure-slot-|cloudhaven-slot-|my-room-slot-|pokemon-adventure-save-v|cloudhaven\.private-preview\.world\.v)/i.test(base)
      || /\.(?:backup(?:\.json)?|bak|orig|rej)$/i.test(base)
      || (DATA_EXTENSIONS.test(base) && /(?:^|[-_.])(?:save|snapshot|backup|transcript|utterance|ledger|usage|cost|learning-history|child-data)(?:[-_.]|$)/i.test(base))) return 'PRIVATE_RECORD_FILE_NOT_ALLOWED';
  // Never silently allow an ignored directory that someone force-added.
  if (lower.some(part => ARTIFACT_DIRECTORIES.has(part))) return 'GENERATED_OR_DEPENDENCY_ARTIFACT';
  if (/\.(?:zip|7z|rar|tar|gz|tgz|bz2|xz)$/i.test(base)) return 'OPAQUE_ARCHIVE_NOT_ALLOWED';
  if (/\.(?:sqlite3?|db|log|pid)(?:\..*)?$/i.test(base)) return 'LOCAL_DATA_FILE_NOT_ALLOWED';
  return null;
}

export function isEmptyEnvironmentTemplate(text) {
  return text.replace(/^\uFEFF/, '').split(/\r?\n/).every(line => {
    if (/^\s*(?:#.*)?$/.test(line)) return true;
    return /^\s*(?:export\s+)?[A-Za-z_][A-Za-z0-9_]*\s*=\s*(?:""|'')?\s*(?:#.*)?$/.test(line);
  });
}

function hasPrivateRecord(root) {
  const pending = [{value: root, parent: ''}];
  while (pending.length) {
    const {value, parent} = pending.pop();
    if (!value || typeof value !== 'object') continue;
    if (!Array.isArray(value)) {
      if (['local-adventure-slot', 'cloudhaven-private-preview', 'cloudhaven-room-link'].includes(value.format)) return true;
      if (['player', 'profile'].includes(parent) && typeof value.name === 'string' && ['boy', 'girl'].includes(value.gender)) return true;
      if (typeof value.at === 'string' && typeof value.text === 'string' && Array.isArray(value.words) && typeof value.correct === 'boolean') return true;
      for (const key of ['recentUtterances', 'spokenWordStats', 'knownWords']) {
        if (value[key] && typeof value[key] === 'object' && Object.keys(value[key]).length) return true;
      }
      for (const key of ['answersObserved', 'totalSpeakingSeconds', 'longestSpeakingSeconds']) {
        if (typeof value[key] === 'number' && value[key] > 0) return true;
      }
      for (const key of ['heardText', 'heard_text']) {
        if (typeof value[key] === 'string' && value[key].trim()) return true;
      }
    }
    for (const [key, row] of Object.entries(value)) pending.push({value: row, parent: key});
  }
  return false;
}

/** Return rules only, never matched content, values, line excerpts, or names. */
export function inspectText(file, text) {
  const rules = new Set();
  for (const [rule, pattern] of SECRET_RULES) if (pattern.test(text)) rules.add(rule);
  if (/(?:\/Users\/[^\s"'<>]+|\/home\/[^\s"'<>]+|\/private\/(?:tmp|var\/folders)(?:\/|\b)|(?:^|[^A-Za-z])\/tmp\/[^\s"'<>]+|[A-Za-z]:\\Users\\[^\s"'<>]+)/m.test(text)) rules.add('ABSOLUTE_LOCAL_PATH');
  if (text.includes('\u0000')) rules.add('BINARY_CONTENT_IN_TEXT_FILE');
  if (file === '.env.example' && !isEmptyEnvironmentTemplate(text)) rules.add('ENV_TEMPLATE_MUST_HAVE_EMPTY_VALUES');
  // Assignment whitespace stays on its own line; an empty credential must not
  // consume the next setting as its value in a multi-line empty env template.
  const assignments = text.matchAll(/^[ \t]*(?:export[ \t]+)?(?:OPENAI_API_KEY|ANTHROPIC_API_KEY|GITHUB_TOKEN|GH_TOKEN|AWS_SECRET_ACCESS_KEY|AWS_ACCESS_KEY_ID|STRIPE_SECRET_KEY|RESEND_API_KEY|SUPABASE_SECRET_KEY|SUPABASE_SERVICE_ROLE_KEY|PLAYER_LOGIN_DATABASE_URL)[ \t]*=[ \t]*([^\r\n]*)/gm);
  for (const match of assignments) {
    const value = match[1].replace(/\s+#.*$/, '').trim().replace(/^['"]|['"]$/g, '').trim();
    if (value && !/^(?:your[-_\w ]*|replace.*|example.*|changeme|<.*>|sk-\.{3})$/i.test(value)) rules.add('NONEMPTY_CREDENTIAL_ASSIGNMENT');
  }
  if (file.toLowerCase().endsWith('.json')) {
    try { if (hasPrivateRecord(JSON.parse(text))) rules.add('PRIVATE_RECORD_CONTENT'); } catch { /* Config syntax is checked by the ordinary build/type checks. */ }
  }
  return [...rules].sort().map(rule => ({file, rule}));
}

function textFile(file) {
  return file === '.env.example' || file.startsWith('.githooks/') || TEXT_EXTENSIONS.has(path.posix.extname(file).toLowerCase())
    || TEXT_FILENAMES.has(path.posix.basename(file).toLowerCase());
}

function git(root, args, input) {
  return childProcess.execFileSync('git', ['--no-optional-locks', '-c', 'core.fsmonitor=false', '-c', 'core.untrackedCache=false', ...args], {
    cwd: root, input, maxBuffer: 64 * 1024 * 1024,
    stdio: ['pipe', 'pipe', 'pipe'],
    env: {...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0'},
  });
}

function worktreeStat(root, file) {
  const parts = file.split('/'); let current = root;
  for (let index = 0; index < parts.length; index++) {
    current = path.join(current, parts[index]);
    let stat;
    try { stat = fs.lstatSync(current); } catch (error) {
      if (error?.code === 'ENOENT') return {missing: true};
      return {rule: 'FILE_METADATA_UNAVAILABLE'};
    }
    if (stat.isSymbolicLink()) return {rule: 'SYMLINK_NOT_ALLOWED'};
    if (index < parts.length - 1 && !stat.isDirectory()) return {rule: 'NONREGULAR_GIT_PATH'};
    if (index === parts.length - 1) return stat.isFile() ? {stat, absolute: current} : {rule: 'NONREGULAR_GIT_PATH'};
  }
  return {rule: 'UNSAFE_GIT_PATH'};
}

function blobId(buffer, objectId) {
  return crypto.createHash(objectId.length === 64 ? 'sha256' : 'sha1')
    .update(`blob ${buffer.length}\0`).update(buffer).digest('hex');
}

function readIndexBlobs(root, entries, addFinding, inspect) {
  if (!entries.length) return;
  const byId = new Map();
  for (const entry of entries) { const rows = byId.get(entry.oid) ?? []; rows.push(entry); byId.set(entry.oid, rows); }
  const ids = [...byId.keys()];
  let metadata;
  try { metadata = git(root, ['cat-file', '--batch-check=%(objectname) %(objecttype) %(objectsize)'], ids.join('\n') + '\n').toString('utf8').trimEnd().split('\n'); }
  catch { for (const entry of entries) addFinding(entry.file, 'INDEX_METADATA_UNAVAILABLE'); return; }
  const readable = [];
  for (let index = 0; index < ids.length; index++) {
    const parsed = metadata[index]?.match(/^([0-9a-f]+) (\S+) (\d+)$/);
    const rows = byId.get(ids[index]);
    if (!parsed || parsed[1] !== ids[index] || parsed[2] !== 'blob') { for (const row of rows) addFinding(row.file, 'INDEX_METADATA_INVALID'); continue; }
    if (Number(parsed[3]) >= MAX_GIT_FILE_BYTES) { for (const row of rows) addFinding(row.file, 'GIT_FILE_TOO_LARGE'); continue; }
    if (rows.some(row => row.readText)) readable.push(ids[index]);
  }
  if (!readable.length) return;
  let output;
  try { output = git(root, ['cat-file', '--batch'], readable.join('\n') + '\n'); }
  catch { for (const id of readable) for (const row of byId.get(id)) addFinding(row.file, 'INDEX_CONTENT_UNAVAILABLE'); return; }
  let offset = 0;
  for (const id of readable) {
    const end = output.indexOf(10, offset), header = end < 0 ? null : output.subarray(offset, end).toString('ascii').match(/^([0-9a-f]+) blob (\d+)$/);
    if (!header || header[1] !== id || end + 1 + Number(header[2]) >= output.length) {
      for (const remaining of readable.slice(readable.indexOf(id))) for (const row of byId.get(remaining)) addFinding(row.file, 'INDEX_CONTENT_INVALID');
      return;
    }
    const size = Number(header[2]), buffer = output.subarray(end + 1, end + 1 + size);
    if (output[end + 1 + size] !== 10) { for (const row of byId.get(id)) addFinding(row.file, 'INDEX_CONTENT_INVALID'); return; }
    for (const row of byId.get(id)) if (row.readText) inspect(row.file, buffer);
    offset = end + 1 + size + 1;
  }
}

/**
 * Offline preflight for the current working tree AND index, not a Git-history
 * or binary-forensics audit. It never fetches, commits, pushes, edits or prints
 * file contents. Obvious private names are rejected before content is read.
 */
export function scanRepositorySecurity({root} = {}) {
  const findings = [], found = new Set(); let filesExamined = 0, textSnapshotsExamined = 0;
  const addFinding = (file, rule) => { const key = `${file}\0${rule}`; if (!found.has(key)) { found.add(key); findings.push({file, rule}); } };
  const finish = () => ({ok: findings.length === 0, filesExamined, textSnapshotsExamined, findings: findings.sort((a, b) => a.file.localeCompare(b.file) || a.rule.localeCompare(b.rule))});
  if (typeof root !== 'string' || !root) { addFinding('.', 'EXPLICIT_REPOSITORY_ROOT_REQUIRED'); return finish(); }
  let absoluteRoot, files, index;
  try {
    absoluteRoot = fs.realpathSync(root);
    const top = fs.realpathSync(git(absoluteRoot, ['rev-parse', '--show-toplevel']).toString('utf8').trim());
    if (top !== absoluteRoot) { addFinding('.', 'ROOT_MUST_BE_REPOSITORY_TOPLEVEL'); return finish(); }
    files = [...new Set(git(absoluteRoot, ['ls-files', '--cached', '--others', '--exclude-standard', '-z']).toString('utf8').split('\0').filter(Boolean))].sort();
    index = new Map();
    for (const record of git(absoluteRoot, ['ls-files', '--stage', '-z']).toString('utf8').split('\0').filter(Boolean)) {
      const parsed = record.match(/^(\d+) ([0-9a-f]+) ([0-3])\t([\s\S]+)$/);
      if (!parsed) { addFinding('.', 'INDEX_ENUMERATION_INVALID'); continue; }
      const [, mode, oid, stage, file] = parsed;
      if (stage !== '0') { addFinding(file, 'UNMERGED_INDEX_ENTRY'); index.set(file, {mode, oid, unmerged: true}); }
      else index.set(file, {mode, oid});
    }
  } catch { addFinding('.', 'GIT_ENUMERATION_FAILED'); return finish(); }
  const pendingIndex = [];
  const inspect = (file, buffer) => { textSnapshotsExamined++; for (const finding of inspectText(file, buffer.toString('utf8'))) addFinding(finding.file, finding.rule); };
  for (const file of files) {
    filesExamined++;
    const pathRule = blockedPathRule(file);
    if (pathRule) { addFinding(file, pathRule); continue; }
    const indexed = index.get(file);
    if (indexed?.unmerged) continue;
    if (indexed?.mode === '120000') { addFinding(file, 'SYMLINK_NOT_ALLOWED'); continue; }
    if (indexed?.mode === '160000') { addFinding(file, 'SUBMODULE_NOT_ALLOWED'); continue; }
    const local = worktreeStat(absoluteRoot, file);
    if (local.rule) { addFinding(file, local.rule); continue; }
    if (local.missing && !indexed) { addFinding(file, 'UNTRACKED_FILE_DISAPPEARED'); continue; }
    if (local.stat?.size >= MAX_GIT_FILE_BYTES) { addFinding(file, 'GIT_FILE_TOO_LARGE'); continue; }
    if (!textFile(file)) { if (indexed) pendingIndex.push({file, oid: indexed.oid, readText: false}); continue; }
    let sameAsIndex = false;
    if (!local.missing) {
      try { const buffer = fs.readFileSync(local.absolute); inspect(file, buffer); sameAsIndex = !!indexed && blobId(buffer, indexed.oid) === indexed.oid; }
      catch { addFinding(file, 'TEXT_CONTENT_UNAVAILABLE'); }
    }
    if (indexed && !sameAsIndex) pendingIndex.push({file, oid: indexed.oid, readText: true});
  }
  readIndexBlobs(absoluteRoot, pendingIndex, addFinding, inspect);
  return finish();
}

function cliArguments(args) {
  if (args.length === 2 && args[0] === '--root' && args[1]) return args[1];
  if (args.length === 1 && args[0].startsWith('--root=') && args[0].length > 7) return args[0].slice(7);
  return null;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = cliArguments(process.argv.slice(2));
  const report = root ? scanRepositorySecurity({root}) : {ok: false, filesExamined: 0, textSnapshotsExamined: 0, findings: [{file: '.', rule: 'USAGE_REQUIRES_ROOT_ARGUMENT'}]};
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  process.exitCode = report.ok ? 0 : 1;
}
