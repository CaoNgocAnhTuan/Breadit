/**
 * Load test (task t6-unique-likes-follows): many requests at the same time on the feed, the like and the follow.
 *
 * Do not call it by hand: `npm run test:load` (scripts/load/run-load.mjs) loads the data, starts the backend and sets the env below.
 *   PAIRS     path of .docs/results/p6-parity/pairs.csv: the users of its first 10 pairs are the accounts
 *   TARGETS   path of the JSON file with one post id and one user id for each account
 *   SECONDS   how long the run lasts
 *   SUMMARY   path of the JSON file this run writes
 *   BASE_URL  default http://127.0.0.1:4000
 *
 * Load profile (super-plan section 7): 50 virtual users on 10 accounts, 5 on each, like one person with several tabs. Each
 * one repeats 10 steps: 8 x page 1 of `algo=social` at the `asOf` of the pair, 1 x like, 1 x follow. A like and a follow are
 * sent twice at the same moment, on one post and one user per account. There is no sleep and no random part.
 */
import http from 'k6/http';
import { check } from 'k6';
import exec from 'k6/execution';

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:4000';
if (!__ENV.PAIRS || !__ENV.TARGETS || !__ENV.SECONDS || !__ENV.SUMMARY) throw new Error('PAIRS, TARGETS, SECONDS and SUMMARY must be set (use npm run test:load)');

const VUS = 50;
const ACCOUNTS = 10;
const KINDS = ['feed', 'like', 'follow'];

// pairs.csv: pair,user_id,as_of,as_of_unix,bucket,n_history,n_followees,n_communities,pool_size
const accounts = open(__ENV.PAIRS)
  .split('\n')
  .slice(1)
  .filter((l) => l !== '')
  .slice(0, ACCOUNTS)
  .map((l) => {
    const c = l.split(',');
    return { userId: 'u' + c[1].padStart(10, '0'), asOfUnix: c[3] };
  });
const targets = JSON.parse(open(__ENV.TARGETS));

export const options = {
  scenarios: { mix: { executor: 'constant-vus', vus: VUS, duration: __ENV.SECONDS + 's' } },
  discardResponseBodies: true,
  summaryTrendStats: ['med', 'p(95)', 'max'],
  // No limit on anything: a threshold is what makes k6 keep the numbers of each kind apart.
  thresholds: Object.fromEntries(KINDS.flatMap((k) => [[`http_req_duration{kind:${k}}`, []], [`http_req_failed{kind:${k}}`, []]])),
};

/** One session per account. 10 logins are exactly the login limit of one minute, so the runner empties Redis before each run. */
export function setup() {
  return accounts.map((a) => {
    const res = http.post(BASE_URL + '/api/auth/login', JSON.stringify({ email: a.userId + '@example.com', password: 'password' }), {
      headers: { 'content-type': 'application/json' },
      tags: { name: 'login', kind: 'login' },
    });
    if (res.status !== 200) throw new Error('login of ' + a.userId + ' failed with status ' + res.status);
    return 'breadit_session=' + res.cookies.breadit_session[0].value;
  });
}

export default function (cookies) {
  const n = (exec.vu.idInTest - 1) % ACCOUNTS;
  const step = exec.vu.iterationInScenario % 10;
  const headers = { Cookie: cookies[n] };
  let kind;
  let responses;
  if (step < 8) {
    kind = 'feed';
    responses = [http.get(`${BASE_URL}/api/posts?algo=social&asOf=${accounts[n].asOfUnix}`, { headers, tags: { name: kind, kind } })];
  } else {
    kind = step === 8 ? 'like' : 'follow';
    const url = kind === 'like' ? `${BASE_URL}/api/posts/${targets.posts[n]}/like` : `${BASE_URL}/api/users/${targets.users[n]}/follow`;
    const post = ['POST', url, null, { headers, tags: { name: kind, kind } }];
    responses = http.batch([post, post]); // at the same moment
  }
  for (const res of responses) {
    // The runner reads these lines to name the status codes of the failed requests.
    if (!check(res, { 'status is 200': (r) => r.status === 200 })) console.error(`LOAD_FAIL status=${res.status} kind=${kind}`);
  }
}

export function handleSummary(data) {
  const out = {};
  for (const kind of KINDS) {
    const d = data.metrics[`http_req_duration{kind:${kind}}`].values;
    const f = data.metrics[`http_req_failed{kind:${kind}}`].values;
    // A rate metric counts the `true` values as passes: here those are the failed requests.
    out[kind] = { requests: f.passes + f.fails, failed: f.passes, median_ms: d.med, p95_ms: d['p(95)'], max_ms: d.max };
  }
  return { [__ENV.SUMMARY]: JSON.stringify(out, null, 2) + '\n' };
}
