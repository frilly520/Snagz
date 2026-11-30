// Mock test for /api/subscribe (Mailchimp): 400 bad email, 503 no env,
// dummy env -> auth error (not success).
import subscribeHandler from '../server/api/subscribe';

function mockRes() {
  const chunks: string[] = [];
  const res: any = {
    headers: {} as Record<string, string>,
    statusCode: 200,
    setHeader(k: string, v: string) { this.headers[k] = v; },
    status(code: number) { this.statusCode = code; return this; },
    json(body: any) { chunks.push(JSON.stringify(body)); return this; },
    end(body?: string) { if (body) chunks.push(body); return this; },
    body() { return chunks.join(''); },
  };
  return res;
}

let pass = 0, fail = 0;
function check(name: string, cond: boolean, extra = '') {
  if (cond) { pass++; console.log(`PASS ${name}`); } else { fail++; console.log(`FAIL ${name} ${extra}`); }
}

delete process.env.MAILCHIMP_API_KEY;
delete process.env.MAILCHIMP_AUDIENCE_ID;

const r1 = mockRes();
await subscribeHandler({ method: 'POST', body: { email: 'not-an-email' } }, r1);
check('bad email -> 400', r1.statusCode === 400, `got ${r1.statusCode} ${r1.body()}`);

const r2 = mockRes();
await subscribeHandler({ method: 'POST', body: { email: 'test@example.com', zip: '50021' } }, r2);
check('valid email, no env -> 503', r2.statusCode === 503, `got ${r2.statusCode} ${r2.body()}`);
check('503 message', r2.body().includes('not set up yet'));

const r3 = mockRes();
await subscribeHandler({ method: 'POST', body: { email: 'test@example.com', zip: '123' } }, r3);
check('bad ZIP -> 400', r3.statusCode === 400, `got ${r3.statusCode}`);

// Dummy env vars: must fail auth, never succeed.
process.env.MAILCHIMP_API_KEY = 'dummykey-us21';
process.env.MAILCHIMP_AUDIENCE_ID = 'dummy123';
const r4 = mockRes();
await subscribeHandler({ method: 'POST', body: { email: 'test@example.com' } }, r4);
check('dummy env -> NOT 200', r4.statusCode !== 200, `got ${r4.statusCode} ${r4.body()}`);
check('dummy env -> no key leaked', !r4.body().includes('dummykey'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
