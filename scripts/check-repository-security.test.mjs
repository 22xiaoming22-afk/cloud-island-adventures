import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import childProcess from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {blockedPathRule, inspectText, isEmptyEnvironmentTemplate, scanRepositorySecurity, MAX_GIT_FILE_BYTES} from './check-repository-security.mjs';

const script = fileURLToPath(new URL('./check-repository-security.mjs', import.meta.url));
const syntheticKey = () => 'sk-' + 'a'.repeat(32);
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ci-security-fixture-'));
  t.after(() => fs.rmSync(root, {recursive: true, force: true}));
  const git = (...args) => childProcess.execFileSync('git', ['--no-optional-locks', '-c', 'core.fsmonitor=false', ...args], {cwd: root, stdio: ['pipe', 'pipe', 'pipe']});
  git('init', '--quiet');
  const write = (file, content) => { const full = path.join(root, file); fs.mkdirSync(path.dirname(full), {recursive: true}); fs.writeFileSync(full, content); return full; };
  write('.gitignore', '.env*\n!.env.example\nnode_modules/\n.next/\ndocs/\nbackups/\ntranscripts/\nchild-data/\n');
  write('.env.example', 'OPENAI_API_KEY=\n');
  return {root, git, write};
}
const rules = report => report.findings.map(row => row.rule);

test('draft art and trial pages stay local even if forcibly added; finished art remains allowed',t=>{
 const f=fixture(t);
 f.write('artwork-staging/draft.webp','synthetic draft image');
 f.write('scripts/speaking-coins-preview.mjs','// synthetic local preview');
 f.git('add','-f','artwork-staging/draft.webp','scripts/speaking-coins-preview.mjs');
 assert.equal(rules(scanRepositorySecurity({root:f.root})).filter(rule=>rule==='LOCAL_REVIEW_FILE_NOT_FOR_RELEASE').length,2);
 assert.equal(blockedPathRule('public/assets/room/avatars/wooden-chop-front-v1.webp'),null);
 assert.equal(blockedPathRule('src/app/api/speaking-coins/route.ts'),null);
  assert.equal(blockedPathRule('art-direction/word-window-v1.md'),null,'keep already published release documentation intact');
});

test('runtime save helpers and authored/licensing manifests are not mistaken for child backups', () => {
  for (const file of [
    'src/modules/Save/SaveBackups.tsx', 'src/modules/Save/saveSafety.ts',
    'src/modules/Save/speakingHealth.ts', 'src/modules/Speaking/usageMeter.ts',
    'src/modules/Save/ledger.ts', 'public/assets/cultivation/speech-mini-v1/manifest.json',
    'src/modules/Cultivation/questionReview.generated.json', 'public/fonts/sources.json',
    'public/assets/room/cloudhaven-audio/audio-v2.sources.json',
    'public/assets/room/cloudhaven-audio/music/winter-wind.source.json',
    'LICENSE-RETENTION.md', 'README.md', '.github/workflows/check.yml',
  ]) assert.equal(blockedPathRule(file), null, file);
});

test('private data, reports, keys, ledgers, and nested environment examples are denied by names alone', () => {
  for (const file of [
    '.env', '.env.local', '.ENV.production', 'nested/.env.example', '.envrc',
    '.aws/credentials', '.ssh/id_ed25519', 'certs/server.pem', 'certs/private.key',
    'credentials.json', 'service-account-prod.json', 'client_secret_app.json',
    '.npmrc', '.config/gh/hosts.yml', 'docs/audio-review.json', 'keys.json', 'api-key.txt', 'prod-api-key.txt', 'local.env',
    'backups/slot-1.json', 'child-data/anything.json', 'transcripts/attempt.txt',
    'save-exports/slot-1.json', 'snapshot.json', 'cost-ledger.json', 'usage.json',
    'adventure-slot-1.json', 'cloudhaven-slot-2.json', 'my-room-slot-3.json', 'ledger/operations.json',
    'pokemon-adventure-save-v2-slot-1.json', 'world.backup', 'audio-source.zip',
    'node_modules/package/index.js', '.next/server/output.js',
  ]) assert.notEqual(blockedPathRule(file), null, file);
});

test('only the root empty-value environment template is accepted', () => {
  for (const value of ['', '\n# Local values only\n', 'OPENAI_API_KEY=\n', 'OPENAI_API_KEY=""\r\n', "export OPENAI_API_KEY='' # set locally\n", 'OPENAI_API_KEY=\nSUPABASE_URL=\nSUPABASE_PUBLISHABLE_KEY=\nCLOUD_ISLAND_SITE_URL=\n']) {
    assert.equal(isEmptyEnvironmentTemplate(value), true);
    assert.deepEqual(inspectText('.env.example', value), []);
  }
  for (const value of ['OPENAI_API_KEY=placeholder\n', 'PORT=3000\n', 'not an assignment\n', 'OPENAI_API_KEY=' + syntheticKey() + '\n', 'SUPABASE_PUBLISHABLE_KEY=synthetic-nonempty\n']) {
    assert.equal(isEmptyEnvironmentTemplate(value), false);
    assert.ok(inspectText('.env.example', value).some(row => row.rule === 'ENV_TEMPLATE_MUST_HAVE_EMPTY_VALUES'));
  }
});

test('common synthetic credential patterns are detected without including values in findings', () => {
  const examples = [
    ['OPENAI_TOKEN', syntheticKey()],
    ['OPENAI_TOKEN', 'sk-proj-' + 'b'.repeat(32)],
    ['ANTHROPIC_TOKEN', 'sk-ant-' + 'c'.repeat(32)],
    ['GITHUB_TOKEN', 'ghp_' + 'd'.repeat(30)],
    ['GITHUB_TOKEN', 'github_pat_' + 'e'.repeat(30)],
    ['AWS_ACCESS_ID', 'AKIA' + 'F'.repeat(16)],
    ['PRIVATE_KEY_BLOCK', ['-----BEGIN ', 'PRIVATE KEY-----'].join('')],
    ['GOOGLE_API_KEY', 'AIza' + 'g'.repeat(35)],
    ['SLACK_TOKEN', 'xoxb-' + 'h'.repeat(20)],
    ['STRIPE_LIVE_SECRET', 'sk_live_' + 'i'.repeat(20)],
    ['CREDENTIAL_URL', ['https://', 'account', ':', 'synthetic-password', '@example.invalid/repo'].join('')],
    ['CREDENTIAL_URL', ['postgresql://', 'skysprig_login', ':', 'synthetic-password', '@db.example.invalid/postgres'].join('')],
    ['SUPABASE_SECRET', 'sb_' + 'secret_' + 'k'.repeat(30)],
    ['RESEND_SECRET', 're_' + 'm'.repeat(30)],
    ['TOKEN_QUERY', ['https://example.invalid/?', 'access_token=', 'j'.repeat(20)].join('')],
  ];
  for (const [expected, value] of examples) {
    const result = inspectText('src/example.ts', value);
    assert.ok(result.some(row => row.rule === expected), expected);
    assert.ok(!JSON.stringify(result).includes(value));
    for (const row of result) assert.deepEqual(Object.keys(row).sort(), ['file', 'rule']);
  }
});

test('credential assignment values stay on one line and nonempty credentials remain denied', () => {
  assert.deepEqual(inspectText('src/example.ts', 'OPENAI_API_KEY=\nUNRELATED_OPTION=synthetic-value\n'), []);
  for (const value of [
    'OPENAI_API_KEY=synthetic-nonempty\nSUPABASE_URL=\n',
    'OPENAI_API_KEY=\nGITHUB_TOKEN=synthetic-nonempty\n',
    '\texport OPENAI_API_KEY\t=\tsynthetic-nonempty\r\n',
    'PLAYER_LOGIN_DATABASE_URL=' + 'synthetic-nonempty\n',
    'RESEND_API_KEY=' + 'synthetic-nonempty\n',
  ]) assert.ok(inspectText('src/example.ts', value).some(row => row.rule === 'NONEMPTY_CREDENTIAL_ASSIGNMENT'));
});

test('local paths and renamed record payloads are blocked, not ordinary authored names', () => {
  const localPaths = [
    ['', 'Users', 'synthetic-user', 'project'].join('/'),
    ['', 'home', 'synthetic-user', 'project'].join('/'),
    ['', 'private', 'tmp', 'synthetic-project'].join('/'),
    ['C:', 'Users', 'Synthetic', 'project'].join('\\'),
  ];
  for (const value of localPaths) assert.ok(rules({findings: inspectText('public/meta.json', value)}).includes('ABSOLUTE_LOCAL_PATH'));
  for (const value of [
    {format: 'local-adventure-slot', slot: 1, save: {}},
    {player: {name: 'Synthetic fixture', gender: 'boy'}},
    {learner: {recentUtterances: [{at: 'synthetic', text: 'Synthetic utterance.', words: ['synthetic'], correct: true}]}},
    {learner: {answersObserved: 2}},
    {heard_text: 'Synthetic speech.'},
  ]) assert.ok(inspectText('public/renamed.json', JSON.stringify(value)).some(row => row.rule === 'PRIVATE_RECORD_CONTENT'));
  assert.deepEqual(inspectText('public/authored.json', JSON.stringify({name: 'Cloud Fox', prompt: 'Offer some water.', words: ['water'], modelAnswer: 'Have some water.'})), []);
  assert.deepEqual(inspectText('src/modules/Save/SaveBackups.tsx', "const source = {format: 'local-adventure-slot'};"), []);
});

test('deeply nested JSON cannot hide private record structure behind a recursion overflow', () => {
  const nested = '{"nested":'.repeat(8000) + JSON.stringify({heard_text: 'Synthetic speech.'}) + '}'.repeat(8000);
  assert.ok(inspectText('public/nested.json', nested).some(row => row.rule === 'PRIVATE_RECORD_CONTENT'));
});

test('the checker and synthetic tests contain no credential-shaped or absolute-path fixtures', () => {
  for (const filename of ['check-repository-security.mjs', 'check-repository-security.test.mjs']) {
    assert.deepEqual(inspectText('security/' + filename, fs.readFileSync(new URL(filename, import.meta.url), 'utf8')), []);
  }
});

test('a clean offline repository passes without altering files or index', t => {
  const f = fixture(t);
  f.write('src/modules/Save/SaveBackups.tsx', 'export const backupButton = true;\n');
  f.write('public/authored.json', JSON.stringify({name: 'Cloud Fox', prompt: 'Say hello.'}));
  f.write('public/art.png', Buffer.from([137, 80, 78, 71, 0, 0, 0]));
  f.git('add', '.');
  const before = f.git('status', '--porcelain=v1', '-z');
  const indexBefore = fs.readFileSync(path.join(f.root, '.git', 'index'));
  const result = scanRepositorySecurity({root: f.root});
  assert.equal(result.ok, true);
  assert.equal(result.filesExamined, 5);
  assert.ok(result.textSnapshotsExamined >= 4);
  assert.deepEqual(f.git('status', '--porcelain=v1', '-z'), before);
  assert.deepEqual(fs.readFileSync(path.join(f.root, '.git', 'index')), indexBefore);
});

test('unignored new files are scanned even before git add', t => {
  const f = fixture(t);
  f.write('src/new-file.ts', 'export const key = "' + syntheticKey() + '";');
  const report = scanRepositorySecurity({root: f.root});
  assert.equal(report.ok, false);
  assert.ok(report.findings.some(row => row.file === 'src/new-file.ts' && row.rule === 'OPENAI_TOKEN'));
});

test('SQL migrations and MTS declarations are scanned for secrets and local paths before git add', t => {
  const f = fixture(t), key = syntheticKey();
  const localPath = ['', 'Users', 'synthetic-user', 'migration'].join('/');
  const examples = [
    ['supabase/migrations/synthetic_parent_access.sql', "select '" + key + "'; -- " + localPath],
    ['src/modules/ParentAccess/policy.d.mts', 'export declare const synthetic: "' + key + '"; // ' + localPath],
  ];
  for (const [file, content] of examples) f.write(file, content);
  const report = scanRepositorySecurity({root: f.root});
  assert.equal(report.ok, false);
  for (const [file] of examples) for (const rule of ['OPENAI_TOKEN', 'ABSOLUTE_LOCAL_PATH']) {
    assert.ok(report.findings.some(row => row.file === file && row.rule === rule), file + ': ' + rule);
  }
  assert.ok(!JSON.stringify(report).includes(key));
  assert.ok(!JSON.stringify(report).includes(localPath));
});

test('SQL and MTS index snapshots stay scanned after their working files are cleaned', t => {
  const f = fixture(t), key = syntheticKey();
  const localPath = ['', 'private', 'tmp', 'synthetic-schema'].join('/');
  const files = ['supabase/migrations/synthetic_parent_access.sql', 'src/modules/ParentAccess/policy.d.mts'];
  for (const file of files) {
    f.write(file, '-- ' + key + '\n-- ' + localPath + '\n');
    f.git('add', '--', file);
    f.write(file, file.endsWith('.sql') ? 'select 1;\n' : 'export declare const synthetic: boolean;\n');
  }
  const report = scanRepositorySecurity({root: f.root});
  assert.equal(report.ok, false);
  for (const file of files) for (const rule of ['OPENAI_TOKEN', 'ABSOLUTE_LOCAL_PATH']) {
    assert.ok(report.findings.some(row => row.file === file && row.rule === rule), file + ': ' + rule);
  }
  assert.ok(!JSON.stringify(report).includes(key));
  assert.ok(!JSON.stringify(report).includes(localPath));
});

test('ignored sensitive files are neither listed nor read unless force-added', t => {
  const f = fixture(t), secretFile = f.write('.env.local', syntheticKey());
  const childFile = f.write('child-data/slot-1.json', '{"syntheticPrivate":true}');
  const originalRead = fs.readFileSync; let privateReads = 0;
  fs.readFileSync = function (file, ...args) {
    if ([secretFile, childFile].includes(String(file))) { privateReads++; throw Error('Private content must not be read'); }
    return originalRead.call(this, file, ...args);
  };
  try { assert.equal(scanRepositorySecurity({root: f.root}).ok, true); }
  finally { fs.readFileSync = originalRead; }
  assert.equal(privateReads, 0);
});

test('force-added ignored secrets, docs and child records fail before content reads', t => {
  const f = fixture(t), privateFiles = [
    ['.env.local', syntheticKey()], ['docs/internal-ledger.json', '{"synthetic":true}'],
    ['backups/slot-1.json', '{"synthetic":true}'], ['transcripts/attempt.txt', 'Synthetic private words.'],
  ];
  for (const [file, value] of privateFiles) { f.write(file, value); f.git('add', '--force', '--', file); }
  const originalRead = fs.readFileSync; let privateReads = 0;
  fs.readFileSync = function (file, ...args) {
    if (privateFiles.some(([name]) => path.join(f.root, name) === String(file))) { privateReads++; throw Error('Private content must not be read'); }
    return originalRead.call(this, file, ...args);
  };
  let report;
  try { report = scanRepositorySecurity({root: f.root}); }
  finally { fs.readFileSync = originalRead; }
  assert.equal(privateReads, 0);
  assert.equal(report.ok, false);
  for (const [file] of privateFiles) assert.ok(report.findings.some(row => row.file === file));
  assert.ok(report.findings.every(row => !['OPENAI_TOKEN', 'TEXT_CONTENT_UNAVAILABLE'].includes(row.rule)));
});

test('force-added dependency/build files are blocked without reading ignored trees', t => {
  const f = fixture(t), privateFiles = ['node_modules/example/config.js', '.next/server/config.js'];
  for (const file of privateFiles) { f.write(file, syntheticKey()); f.git('add', '--force', '--', file); }
  const originalRead = fs.readFileSync; let contentReads = 0;
  fs.readFileSync = function (file, ...args) {
    if (privateFiles.some(name => path.join(f.root, name) === String(file))) { contentReads++; throw Error('Excluded content must not be read'); }
    return originalRead.call(this, file, ...args);
  };
  let report;
  try { report = scanRepositorySecurity({root: f.root}); }
  finally { fs.readFileSync = originalRead; }
  assert.equal(contentReads, 0);
  for (const file of privateFiles) assert.ok(report.findings.some(row => row.file === file && row.rule === 'GENERATED_OR_DEPENDENCY_ARTIFACT'));
});

test('a secret staged before the working file was cleaned is still blocked', t => {
  const f = fixture(t), key = syntheticKey();
  f.write('src/settings.ts', 'export const token = "' + key + '";');
  f.git('add', '--', 'src/settings.ts');
  f.write('src/settings.ts', 'export const token = process.env.TEST_TOKEN;');
  const result = scanRepositorySecurity({root: f.root});
  assert.equal(result.ok, false);
  assert.ok(result.findings.some(row => row.file === 'src/settings.ts' && row.rule === 'OPENAI_TOKEN'));
  assert.ok(!JSON.stringify(result).includes(key));
});

test('deleting a working file does not hide a still-indexed secret', t => {
  const f = fixture(t);
  const file = f.write('src/deleted-config.ts', 'export const token = "' + syntheticKey() + '";');
  f.git('add', '--', 'src/deleted-config.ts');
  fs.unlinkSync(file);
  assert.ok(scanRepositorySecurity({root: f.root}).findings.some(row => row.file === 'src/deleted-config.ts' && row.rule === 'OPENAI_TOKEN'));
});

test('an indexed empty example cannot hide a nonempty working example, or vice versa', t => {
  const f = fixture(t);
  f.git('add', '--', '.env.example');
  f.write('.env.example', 'OPENAI_API_KEY=not-empty\n');
  assert.ok(rules(scanRepositorySecurity({root: f.root})).includes('ENV_TEMPLATE_MUST_HAVE_EMPTY_VALUES'));
  f.git('add', '--', '.env.example');
  f.write('.env.example', 'OPENAI_API_KEY=\n');
  assert.ok(rules(scanRepositorySecurity({root: f.root})).includes('ENV_TEMPLATE_MUST_HAVE_EMPTY_VALUES'));
});

test('symlinks and oversized files are denied without following or reading them', t => {
  const f = fixture(t), target = f.write('ignored-target.txt', 'Synthetic fixture.');
  fs.symlinkSync(target, path.join(f.root, 'link.txt'));
  const huge = f.write('public/huge.png', '');
  fs.truncateSync(huge, MAX_GIT_FILE_BYTES);
  const report = scanRepositorySecurity({root: f.root});
  assert.ok(report.findings.some(row => row.file === 'link.txt' && row.rule === 'SYMLINK_NOT_ALLOWED'));
  assert.ok(report.findings.some(row => row.file === 'public/huge.png' && row.rule === 'GIT_FILE_TOO_LARGE'));
});

test('the CLI is offline, fails closed, and never prints matched secrets or local paths', t => {
  const f = fixture(t), key = syntheticKey();
  f.write('src/config.ts', 'export const key = "' + key + '";');
  const result = childProcess.spawnSync(process.execPath, [script, '--root', f.root], {encoding: 'utf8'});
  assert.equal(result.status, 1);
  assert.equal(result.stderr, '');
  assert.ok(!result.stdout.includes(key));
  assert.ok(!result.stdout.includes(f.root));
  assert.deepEqual(JSON.parse(result.stdout).findings, [{file: 'src/config.ts', rule: 'OPENAI_TOKEN'}]);
  assert.equal(childProcess.spawnSync(process.execPath, [script], {encoding: 'utf8'}).status, 1);
  const child = path.join(f.root, 'nested'); fs.mkdirSync(child);
  assert.ok(rules(scanRepositorySecurity({root: child})).includes('ROOT_MUST_BE_REPOSITORY_TOPLEVEL'));
});
