#!/usr/bin/env node
// Load test runner (task t6-unique-likes-follows, design "Approach" 3). Run it with `npm run test:load` from the repo root,
// with Node from .nvmrc (`nvm use`), k6, `docker compose up db redis -d` and the dataset syn-W2M-M in eval/data/.
//
// It runs two modes, the page cache on and then off. For each one:
//   1. syn-W2M-M is loaded again into the schema eval_loadtest, so both modes start from the same data;
//   2. Redis database 4 is emptied and the backend is started on them with .claude/hooks/run-safe.sh;
//   3. k6 runs scripts/load/mix.k6.js (50 virtual users);
//   4. the duplicate like and follow rows are counted with SQL, and the backend is stopped.
// Then runs.csv and environment.json are written. Exit code 1 when a request failed or a duplicate row is there.
//
// Options: --seconds <n>   seconds per mode (default 60, the load profile; less is only for trying the runner)
//          --name <name>   a run to keep (`before`, `after`): <name>-runs.csv and <name>-environment.json go to
//                          load-test/ of the task folder. Without it they are last-* in eval/results/load/ (git-ignored)
// It never imports app code, never reads .env, and never reuses a backend that already runs (its env is unknown).
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, arch, loadavg, release, totalmem, type as osType } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const RAW_DIR = join(ROOT, 'eval', 'results', 'load');
const TASK_DIR = join(ROOT, '.docs', 'works', '2026-12-31-t6-unique-likes-follows', 'load-test');
const RUN_SAFE = join(ROOT, '.claude', 'hooks', 'run-safe.sh');
const PAIRS = join(ROOT, '.docs', 'results', 'p6-parity', 'pairs.csv');

const DATASET = 'syn-W2M-M';
/** Only the load test writes to this schema and this Redis database: the dev data and the other tests keep theirs. */
const SCHEMA = 'eval_loadtest';
const REDIS_DB = 4;
const DATABASE_URL = `postgresql://breadit:breaditpassword@localhost:5433/breadit?schema=${SCHEMA}`;
const REDIS_URL = `redis://localhost:6378/${REDIS_DB}`;
const BASE_URL = 'http://127.0.0.1:4000';
/** High enough that the rate limit never answers 429. The login route keeps its own limit of 10 per minute. */
const THROTTLE_LIMIT = 1000000;
const ACCOUNTS = 10;
const KINDS = ['feed', 'like', 'follow'];
const MODES = [
  { cache: 'on', flags: [] },
  { cache: 'off', flags: ['--no-cache'] },
];
const RUNS_HEADER = ['cache', 'kind', 'requests', 'requests_per_s', 'failed', 'failed_status', 'median_ms', 'p95_ms', 'max_ms', 'extra_rows'];
const LOAD_PROFILE = {
  executor: 'constant-vus',
  vus: 50,
  accounts: `${ACCOUNTS} (the users of the first ${ACCOUNTS} pairs of .docs/results/p6-parity/pairs.csv), 5 virtual users on each`,
  mix: 'of 10 steps: 8 x GET /api/posts?algo=social&asOf=<as_of_unix of the pair> (page 1), 1 x like, 1 x follow',
  writes: 'each like and follow is sent twice at the same moment, on one post and one user per account',
  sleep: 'none',
  modes: 'page cache on, then page cache off; the data is loaded again before each',
  passRule: '0 failed requests and 0 duplicate like or follow rows. Latency is only reported',
};

function fail(message) {
  throw new Error(message);
}

function run(cmd, args, opts = {}) {
  return spawnSync(cmd, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, ...opts });
}

/** stdout of a command, trimmed. Stops with a message when the command fails and `required` is set. */
function out(cmd, args, what, required = true) {
  const r = run(cmd, args);
  if (r.error || r.status !== 0) {
    if (required) fail(`${what} failed: ${cmd} ${args.join(' ')}${r.error ? ` (${r.error.message})` : ''}\n${r.stderr ?? ''}`);
    return 'unknown';
  }
  return r.stdout.trim();
}

function containerName(service) {
  const names = out('docker', ['ps', '--format', '{{.Names}}'], 'docker ps').split('\n');
  const re = new RegExp(`(^|[-_])${service}([-_][0-9]+)?$`);
  const name = names.find((n) => re.test(n));
  if (!name) fail(`the ${service} container is not running. Start it: docker compose up db redis -d`);
  return name;
}

/** What listens on port 4000, or '' when it is free. */
function listeners() {
  const r = run('lsof', ['-nP', '-iTCP:4000', '-sTCP:LISTEN']);
  return r.status === 0 ? r.stdout.trim() : '';
}

/** The same checks as scripts/e7/run-e7.mjs: Node, k6 and Docker before any work, and no backend that already runs. */
function checks() {
  const pinned = readFileSync(join(ROOT, '.nvmrc'), 'utf8').trim();
  if (process.version !== pinned) fail(`Node ${process.version} is not the version in .nvmrc (${pinned}). Run "nvm use" in the repo root first.`);
  if (run('k6', ['version']).status !== 0) fail('k6 is not installed or not on PATH (brew install k6)');
  if (run('docker', ['ps']).status !== 0) fail('Docker does not answer. Start Docker, then: docker compose up db redis -d');
  const db = containerName('db');
  const redis = containerName('redis');
  if (listeners() !== '') {
    fail(`port 4000 is in use. The load test starts its own backend and never reuses one. Stop it: bash .claude/hooks/run-safe.sh stop\n${listeners()}`);
  }
  const status = out('bash', [RUN_SAFE, 'status'], 'run-safe.sh status');
  if (!status.includes('not running')) fail(`a backend of run-safe.sh is running. Stop it: bash .claude/hooks/run-safe.sh stop\n${status}`);
  return { db, redis };
}

/** The env of the loader and the backend: the shell env without what could change the feed. */
function baseEnv() {
  const env = { ...process.env };
  for (const k of ['FEED_DEFAULT_ALGO', 'REDIS_HTTP_CACHE_ENABLED', 'NODE_ENV']) delete env[k];
  return env;
}

/** Set before the runner starts its backend. Only a backend the runner started is ever stopped by it. */
let backendStarted = false;

function stopBackend() {
  if (!backendStarted) return;
  backendStarted = false;
  const r = run('bash', [RUN_SAFE, 'stop']);
  console.log(r.stdout.trim());
  // The next mode needs the port, and the process takes a moment to leave.
  for (let i = 0; i < 50 && listeners() !== ''; i++) run('sleep', ['0.2']);
}

/** Runs one SQL text in the db container. Returns the rows as arrays of text fields. */
function psql(db, sql) {
  const r = run('docker', ['exec', db, 'psql', '-U', 'breadit', '-d', 'breadit', '-v', 'ON_ERROR_STOP=1', '-q', '-A', '-t', '-F', '\t', '-c', sql]);
  if (r.status !== 0) fail(`SQL failed: ${(r.stderr || r.stdout || '').trim()}`);
  const text = r.stdout.trimEnd();
  return text === '' ? [] : text.split('\n').map((line) => line.split('\t'));
}

function flushRedis(redis) {
  const r = run('docker', ['exec', redis, 'redis-cli', '-n', String(REDIS_DB), 'FLUSHDB']);
  if (r.status !== 0) fail(`FLUSHDB of Redis database ${REDIS_DB} failed: ${r.stderr}`);
}

/**
 * One post and one user for each account, in a fixed order, so every run writes to the same rows. The posts are the newest
 * ones that every account may see. The users are not accounts, because nobody can follow themselves.
 */
function targets(db) {
  const accounts = readFileSync(PAIRS, 'utf8').split('\n').slice(1, ACCOUNTS + 1).map((l) => `'u${l.split(',')[1].padStart(10, '0')}'`);
  const posts = psql(
    db,
    `select id from "${SCHEMA}"."Post" where "parentPostId" is null and "rePostId" is null and "communityId" is null and "deletedAt" is null order by "createdAt" desc, id desc limit ${ACCOUNTS}`,
  ).map((r) => Number(r[0]));
  const users = psql(db, `select id from "${SCHEMA}"."User" where id not in (${accounts.join(', ')}) order by id limit ${ACCOUNTS}`).map((r) => r[0]);
  if (posts.length !== ACCOUNTS || users.length !== ACCOUNTS) fail(`the data has ${posts.length} posts and ${users.length} users to write to, ${ACCOUNTS} of each are needed`);
  return { posts, users };
}

/** The rows beyond the first one of each pair. */
function extraRows(db) {
  const extra = (table, a, b) => `(select coalesce(sum(n - 1), 0) from (select count(*) as n from "${SCHEMA}"."${table}" group by "${a}", "${b}" having count(*) > 1) d)`;
  const [row] = psql(db, `select ${extra('Like', 'userId', 'postId')}, ${extra('Follow', 'followerId', 'followingId')}`);
  return { like: Number(row[0]), follow: Number(row[1]) };
}

/** One k6 run. Returns the numbers of each kind with the status codes of its failed requests. */
function k6Run(cache, seconds) {
  const summaryPath = join(RAW_DIR, 'k6', `cache-${cache}.json`);
  rmSync(summaryPath, { force: true });
  const env = { PAIRS, TARGETS: join(RAW_DIR, 'targets.json'), SECONDS: String(seconds), SUMMARY: summaryPath, BASE_URL };
  const r = run(
    'k6',
    ['run', '--quiet', '--no-usage-report', ...Object.entries(env).flatMap(([k, v]) => ['-e', `${k}=${v}`]), join(ROOT, 'scripts', 'load', 'mix.k6.js')],
    { env: { ...process.env, K6_NO_USAGE_REPORT: 'true' } },
  );
  if (r.status !== 0 || !existsSync(summaryPath)) {
    fail(`k6 failed with the cache ${cache} (exit ${r.status}). Last output:\n${`${r.stdout}\n${r.stderr}`.slice(-3000)}`);
  }
  const summary = JSON.parse(readFileSync(summaryPath, 'utf8'));
  for (const kind of KINDS) {
    if (summary[kind].requests === 0) fail(`no ${kind} request was sent with the cache ${cache}: the run is too short to prove anything`);
    summary[kind].codes = {};
  }
  for (const m of `${r.stdout}\n${r.stderr}`.matchAll(/LOAD_FAIL status=(\d+) kind=([a-z]+)/g)) {
    summary[m[2]].codes[m[1]] = (summary[m[2]].codes[m[1]] ?? 0) + 1;
  }
  return summary;
}

/** `{404: 2, 500: 1}` as `404:2 500:1`, with no comma, so it stays one CSV field. */
function codeText(codes) {
  return Object.entries(codes).map(([code, n]) => `${code}:${n}`).join(' ');
}

/** The rows of runs.csv for one mode: each kind, then `all` with the totals. */
function rowsOf(cache, seconds, summary, extra) {
  const all = { requests: 0, failed: 0, codes: {}, extra: 0 };
  const rows = KINDS.map((kind) => {
    const s = summary[kind];
    all.requests += s.requests;
    all.failed += s.failed;
    for (const [code, n] of Object.entries(s.codes)) all.codes[code] = (all.codes[code] ?? 0) + n;
    all.extra += extra[kind] ?? 0;
    return [cache, kind, s.requests, (s.requests / seconds).toFixed(1), s.failed, codeText(s.codes), s.median_ms.toFixed(2), s.p95_ms.toFixed(2), s.max_ms.toFixed(2), extra[kind] ?? ''];
  });
  rows.push([cache, 'all', all.requests, (all.requests / seconds).toFixed(1), all.failed, codeText(all.codes), '', '', '', all.extra]);
  return { rows, failed: all.failed, extra: all.extra };
}

function environment(containers, seconds, loadAtStart) {
  const imageOf = (name) => out('docker', ['inspect', '-f', '{{.Config.Image}} id {{.Image}}', name], `docker inspect ${name}`);
  const cpu = cpus();
  return {
    os: `${osType()} ${release()} ${arch()}`,
    cpuModel: cpu[0]?.model ?? 'unknown',
    cores: cpu.length,
    memoryBytes: totalmem(),
    loadAverageAtStart: loadAtStart.map((x) => Number(x.toFixed(2))),
    node: process.version,
    k6: out('k6', ['version'], 'k6 version').split('\n')[0],
    docker: out('docker', ['version', '--format', '{{.Server.Version}}'], 'docker version', false),
    postgres: out('docker', ['exec', containers.db, 'postgres', '--version'], 'postgres --version', false),
    postgresImage: imageOf(containers.db),
    redisImage: imageOf(containers.redis),
    backend: 'node dist/main.js, built and started by .claude/hooks/run-safe.sh on localhost',
    // Which code and which schema were measured: the last commit, and the last migration of the loaded data.
    commit: out('git', ['rev-parse', 'HEAD'], 'git rev-parse', false),
    lastMigration: psql(containers.db, `select max(migration_name) from "${SCHEMA}"."_prisma_migrations"`)[0][0],
    dataset: DATASET,
    schema: SCHEMA,
    redisDatabase: REDIS_DB,
    asOfEnabled: true,
    throttleLimit: THROTTLE_LIMIT,
    secondsPerMode: seconds,
    loadProfile: LOAD_PROFILE,
  };
}

function main() {
  const { values } = parseArgs({ options: { seconds: { type: 'string', default: '60' }, name: { type: 'string' } }, strict: true });
  if (!/^[1-9][0-9]*$/.test(values.seconds)) fail(`--seconds needs a positive whole number, got "${values.seconds}"`);
  if (values.name !== undefined && !/^[a-z0-9-]+$/.test(values.name)) fail(`--name takes small letters, digits and "-", got "${values.name}"`);
  const seconds = Number(values.seconds);
  const outDir = values.name === undefined ? RAW_DIR : TASK_DIR;
  const name = values.name ?? 'last';

  const containers = checks();
  const loadAtStart = loadavg();
  mkdirSync(join(RAW_DIR, 'k6'), { recursive: true });

  // The packages the backend imports must be built (CLAUDE.md "Overview").
  for (const w of ['@breadit/shared', '@breadit/ranking']) {
    if (run('npm', ['run', 'build', '-w', w], { stdio: 'inherit' }).status !== 0) fail(`build of ${w} failed`);
  }

  const rows = [];
  let failed = 0;
  let extra = 0;
  for (const [i, mode] of MODES.entries()) {
    console.log(`== cache ${mode.cache}: load ${DATASET} into ${SCHEMA} ==`);
    const load = run('npm', ['run', 'load', '-w', '@breadit/eval', '--', DATASET, '--schema', SCHEMA], { stdio: 'inherit', env: { ...baseEnv(), DATABASE_URL } });
    if (load.status !== 0) fail('the load failed (see the output above)');
    const before = extraRows(containers.db);
    if (before.like + before.follow !== 0) fail(`the loaded data has duplicate rows already (likes ${before.like}, follows ${before.follow})`);
    writeFileSync(join(RAW_DIR, 'targets.json'), `${JSON.stringify(targets(containers.db))}\n`, 'utf8');
    flushRedis(containers.redis);

    console.log(`== cache ${mode.cache}: start the backend, then k6 for ${seconds} s ==`);
    backendStarted = true;
    // The second mode starts the build of the first one.
    const started = run('bash', [RUN_SAFE, 'start', ...mode.flags, ...(i > 0 ? ['--no-build'] : [])], {
      stdio: 'inherit',
      env: { ...baseEnv(), DATABASE_URL, REDIS_URL, FEED_ASOF_ENABLED: 'true', THROTTLE_LIMIT: String(THROTTLE_LIMIT) },
    });
    if (started.status !== 0) fail('the backend did not start (see the output above)');
    const summary = k6Run(mode.cache, seconds);
    const result = rowsOf(mode.cache, seconds, summary, extraRows(containers.db));
    stopBackend();
    rows.push(...result.rows);
    failed += result.failed;
    extra += result.extra;
    for (const r of result.rows) console.log(RUNS_HEADER.map((h, j) => `${h}=${r[j]}`).join('  '));
  }

  mkdirSync(outDir, { recursive: true });
  const runsPath = join(outDir, `${name}-runs.csv`);
  writeFileSync(runsPath, `${[RUNS_HEADER, ...rows].map((r) => r.join(',')).join('\n')}\n`, 'utf8');
  writeFileSync(join(outDir, `${name}-environment.json`), `${JSON.stringify(environment(containers, seconds, loadAtStart), null, 2)}\n`, 'utf8');
  console.log(`written: ${relative(ROOT, runsPath)} and ${name}-environment.json next to it`);

  if (failed > 0 || extra > 0) fail(`FAIL: ${failed} failed requests and ${extra} duplicate rows (the pass rule is 0 and 0)`);
  console.log('PASS: 0 failed requests and 0 duplicate rows');
}

// The backend is stopped whatever happens: an error, Ctrl-C or a kill.
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    stopBackend();
    process.exit(130);
  });
}
try {
  main();
} catch (e) {
  console.error(`\ntest:load: ${e.message}`);
  process.exitCode = 1;
} finally {
  stopBackend();
}
