import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// set up a throwaway database and stop server.mjs from listening on a port
// before the app is imported (imports are hoisted, so use dynamic import)
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'key-manager-test-'));
process.env.DB_PATH = path.join(tmpDir, 'test.db');
process.env.NODE_ENV = 'test';

const { default: app } = await import('../server.mjs');
const { default: db } = await import('../db.js');

const PASSWORD = 'correct horse battery';
const KEY_FORMAT = /^sk_[A-Za-z0-9_-]{43}$/; // "sk_" + 32 bytes in base64url

let server;
let base;

before(async () => {
    server = await new Promise((resolve) => {
        const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    base = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
    server.closeAllConnections();
    server.close();
    db.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
});

// ---------- helpers ----------

async function request(method, urlPath, { body, rawBody, cookie } = {}) {
    const headers = {};
    let payload;
    if (rawBody !== undefined) {
        headers['Content-Type'] = 'application/json';
        payload = rawBody;
    } else if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
        payload = JSON.stringify(body);
    }
    if (cookie) headers.Cookie = cookie;

    const res = await fetch(base + urlPath, { method, headers, body: payload });
    const text = await res.text();
    let json;
    try {
        json = JSON.parse(text);
    } catch {
        json = undefined;
    }
    const setCookie = res.headers.getSetCookie().find((c) => c.startsWith('sid='));
    return {
        status: res.status,
        text,
        json,
        cookie: setCookie ? setCookie.split(';')[0] : undefined,
    };
}

async function signupUser(label = 'user') {
    const email = `${label}-${crypto.randomUUID()}@example.com`;
    const res = await request('POST', '/api/signup', { body: { email, password: PASSWORD } });
    assert.equal(res.status, 201, res.text);
    return { id: res.json.id, email, cookie: res.cookie };
}

function createKey(cookie, name = 'test key') {
    return request('POST', '/api/createkey', { body: { name }, cookie });
}

function sha256(value) {
    return crypto.createHash('sha256').update(value).digest('hex');
}

function totalKeyRows() {
    return db.prepare('SELECT COUNT(*) AS n FROM api_keys').get().n;
}

function keyRowsForUser(userId) {
    return db.prepare('SELECT COUNT(*) AS n FROM api_keys WHERE user_id = ?').get(userId).n;
}

// ---------- signup / login (needed for the key tests to have sessions) ----------

describe('signup and login', () => {
    test('signup returns 201, the user, and a session cookie', async () => {
        const email = `New.User-${crypto.randomUUID()}@Example.com`;
        const res = await request('POST', '/api/signup', { body: { email, password: PASSWORD } });
        assert.equal(res.status, 201);
        assert.equal(res.json.email, email.trim().toLowerCase());
        assert.equal(typeof res.json.id, 'number');
        assert.ok(res.cookie?.startsWith('sid='), 'expected a session cookie');
    });

    test('signup rejects a duplicate email with 409', async () => {
        const user = await signupUser('dup');
        const res = await request('POST', '/api/signup', { body: { email: user.email.toUpperCase(), password: PASSWORD } });
        assert.equal(res.status, 409);
        assert.equal(res.json.error, 'that email is already registered');
    });

    test('signup rejects bad email, short password, and wrong types', async () => {
        const cases = [
            { email: 'not-an-email', password: PASSWORD },
            { email: 'a@b.com', password: 'short' },
            { email: 123, password: PASSWORD },
            { email: 'a@b.com', password: ['x'] },
            {},
        ];
        for (const body of cases) {
            const res = await request('POST', '/api/signup', { body });
            assert.equal(res.status, 400, JSON.stringify(body));
        }
    });

    test('login succeeds with the right password and fails with the wrong one', async () => {
        const user = await signupUser('login');

        const ok = await request('POST', '/api/login', { body: { email: user.email, password: PASSWORD } });
        assert.equal(ok.status, 200);
        assert.equal(ok.json.id, user.id);

        const wrong = await request('POST', '/api/login', { body: { email: user.email, password: 'wrong password!' } });
        assert.equal(wrong.status, 401);
        assert.equal(wrong.json.error, 'invalid email or password');
    });

    test('login for an unknown email gives the same error as a wrong password', async () => {
        const res = await request('POST', '/api/login', {
            body: { email: `nobody-${crypto.randomUUID()}@example.com`, password: PASSWORD },
        });
        assert.equal(res.status, 401);
        assert.equal(res.json.error, 'invalid email or password');
    });
});

// ---------- POST /api/createkey ----------

describe('POST /api/createkey: authentication', () => {
    test('rejects requests without a session and creates nothing', async () => {
        const before = totalKeyRows();
        const res = await request('POST', '/api/createkey', { body: { name: 'sneaky' } });
        assert.equal(res.status, 401);
        assert.equal(res.json.error, 'you are not logged in');
        assert.equal(totalKeyRows(), before);
    });

    test('rejects a session whose user was deleted, and clears the session', async () => {
        const user = await signupUser('ghost');
        db.prepare('DELETE FROM users WHERE id = ?').run(user.id);

        const res = await createKey(user.cookie);
        assert.equal(res.status, 401);
        assert.equal(res.json.error, 'you are not logged in');
    });
});

describe('POST /api/createkey: successful creation', () => {
    let user;
    before(async () => {
        user = await signupUser('creator');
    });

    test('returns 201 with id, name, key_prefix, created_at and the full key', async () => {
        const res = await createKey(user.cookie, 'Deploy bot');
        assert.equal(res.status, 201);
        assert.equal(typeof res.json.id, 'number');
        assert.equal(res.json.name, 'Deploy bot');
        assert.equal(typeof res.json.created_at, 'string');
        assert.match(res.json.key, KEY_FORMAT);
    });

    test('key_prefix is the first 11 characters of the key', async () => {
        const res = await createKey(user.cookie);
        assert.equal(res.json.key_prefix, res.json.key.slice(0, 11));
        assert.equal(res.json.key_prefix.length, 11);
    });

    test('the create response does not include the key hash', async () => {
        const res = await createKey(user.cookie);
        assert.equal('key_hash' in res.json, false);
        assert.equal(res.text.includes(sha256(res.json.key)), false);
    });

    test('trims surrounding whitespace from the name', async () => {
        const res = await createKey(user.cookie, '   padded name   ');
        assert.equal(res.status, 201);
        assert.equal(res.json.name, 'padded name');
    });

    test('accepts a name of exactly 100 characters', async () => {
        const name = 'a'.repeat(100);
        const res = await createKey(user.cookie, name);
        assert.equal(res.status, 201);
        assert.equal(res.json.name, name);
    });

    test('every created key is different', async () => {
        const keys = new Set();
        for (let i = 0; i < 5; i++) {
            const res = await createKey(user.cookie, `key ${i}`);
            keys.add(res.json.key);
        }
        assert.equal(keys.size, 5);
    });

    test('each create adds exactly one row for the user', async () => {
        const fresh = await signupUser('counter');
        assert.equal(keyRowsForUser(fresh.id), 0);
        await createKey(fresh.cookie);
        assert.equal(keyRowsForUser(fresh.id), 1);
        await createKey(fresh.cookie);
        assert.equal(keyRowsForUser(fresh.id), 2);
    });
});

describe('POST /api/createkey: validation', () => {
    let user;
    before(async () => {
        user = await signupUser('validator');
    });

    const invalidNames = [
        ['missing name', {}],
        ['null name', { name: null }],
        ['numeric name', { name: 123 }],
        ['array name', { name: ['a'] }],
        ['object name', { name: {} }],
        ['boolean name', { name: true }],
        ['empty name', { name: '' }],
        ['whitespace-only name', { name: '   ' }],
        ['101-character name', { name: 'a'.repeat(101) }],
    ];

    for (const [label, body] of invalidNames) {
        test(`rejects ${label} with 400 and creates no row`, async () => {
            const before = keyRowsForUser(user.id);
            const res = await request('POST', '/api/createkey', { body, cookie: user.cookie });
            assert.equal(res.status, 400);
            assert.equal(typeof res.json.error, 'string');
            assert.equal(res.json.key, undefined);
            assert.equal(keyRowsForUser(user.id), before);
        });
    }

    test('rejects a request with no body at all', async () => {
        const before = keyRowsForUser(user.id);
        const res = await request('POST', '/api/createkey', { cookie: user.cookie });
        assert.equal(res.status, 400);
        assert.equal(keyRowsForUser(user.id), before);
    });

    test('rejects an array body', async () => {
        const res = await request('POST', '/api/createkey', { body: ['name'], cookie: user.cookie });
        assert.equal(res.status, 400);
    });

    test('rejects malformed JSON', async () => {
        const before = keyRowsForUser(user.id);
        const res = await request('POST', '/api/createkey', { rawBody: '{"name":', cookie: user.cookie });
        assert.equal(res.status, 400);
        assert.equal(keyRowsForUser(user.id), before);
    });
});

// ---------- the key is only ever shown once ----------

describe('the full key is shown only once', () => {
    let user;
    before(async () => {
        user = await signupUser('showonce');
    });

    test('the full key is not stored anywhere in the database', async () => {
        const res = await createKey(user.cookie, 'stored check');
        const key = res.json.key;

        const rows = db.prepare('SELECT * FROM api_keys').all();
        const everything = JSON.stringify(rows);
        assert.equal(everything.includes(key), false, 'plaintext key found in the database');
        assert.equal(everything.includes(key.slice(3)), false, 'key body found in the database');
    });

    test('only the SHA-256 hash of the key is stored', async () => {
        const res = await createKey(user.cookie, 'hash check');
        const row = db.prepare('SELECT key_hash, key_prefix FROM api_keys WHERE id = ?').get(res.json.id);
        assert.equal(row.key_hash, sha256(res.json.key));
        assert.equal(row.key_hash.length, 64);
        assert.equal(row.key_prefix, res.json.key_prefix);
    });

    test('GET /api/getkeys never returns the full key or its hash', async () => {
        const res = await createKey(user.cookie, 'listed key');
        const list = await request('GET', '/api/getkeys', { cookie: user.cookie });
        assert.equal(list.status, 200);
        assert.equal(list.text.includes(res.json.key), false);
        assert.equal(list.text.includes(res.json.key.slice(3)), false);
        assert.equal(list.text.includes(sha256(res.json.key)), false);

        const listed = list.json.find((k) => k.id === res.json.id);
        assert.ok(listed, 'new key should appear in the list');
        assert.equal(listed.key, undefined);
        assert.equal(listed.key_hash, undefined);
        assert.equal(listed.key_prefix, res.json.key_prefix);
    });

    test('creating another key does not reveal earlier keys', async () => {
        const first = await createKey(user.cookie, 'first');
        await createKey(user.cookie, 'second');
        const list = await request('GET', '/api/getkeys', { cookie: user.cookie });
        assert.equal(list.text.includes(first.json.key), false);
    });
});

// ---------- GET /api/getkeys ----------

describe('GET /api/getkeys', () => {
    test('rejects requests without a session', async () => {
        const res = await request('GET', '/api/getkeys');
        assert.equal(res.status, 401);
        assert.equal(res.json.error, 'you are not logged in');
    });

    test('returns an empty array for a user with no keys', async () => {
        const user = await signupUser('nokeys');
        const res = await request('GET', '/api/getkeys', { cookie: user.cookie });
        assert.equal(res.status, 200);
        assert.deepEqual(res.json, []);
    });

    test('returns only the keys belonging to the logged-in user', async () => {
        const alice = await signupUser('alice');
        const bob = await signupUser('bob');
        const aliceKey = await createKey(alice.cookie, 'alice key');
        const bobKey = await createKey(bob.cookie, 'bob key');

        const aliceList = await request('GET', '/api/getkeys', { cookie: alice.cookie });
        const bobList = await request('GET', '/api/getkeys', { cookie: bob.cookie });

        assert.deepEqual(aliceList.json.map((k) => k.id), [aliceKey.json.id]);
        assert.deepEqual(bobList.json.map((k) => k.id), [bobKey.json.id]);
    });

    test('each item has only the public fields', async () => {
        const user = await signupUser('fields');
        await createKey(user.cookie, 'fields key');
        const res = await request('GET', '/api/getkeys', { cookie: user.cookie });
        assert.deepEqual(Object.keys(res.json[0]).sort(), ['created_at', 'id', 'key_prefix', 'name', 'revoked_at']);
    });

    test('lists newest first', async () => {
        const user = await signupUser('order');
        const a = await createKey(user.cookie, 'a');
        const b = await createKey(user.cookie, 'b');
        const res = await request('GET', '/api/getkeys', { cookie: user.cookie });
        assert.deepEqual(res.json.map((k) => k.id), [b.json.id, a.json.id]);
    });
});

// ---------- DELETE /api/keys/:id ----------

describe('DELETE /api/keys/:id', () => {
    test('rejects requests without a session', async () => {
        const res = await request('DELETE', '/api/keys/1');
        assert.equal(res.status, 401);
    });

    test('rejects ids that are not positive integers with 400', async () => {
        const user = await signupUser('badid');
        for (const id of ['abc', '0', '-1', '1.5']) {
            const res = await request('DELETE', `/api/keys/${id}`, { cookie: user.cookie });
            assert.equal(res.status, 400, `id ${id}`);
        }
    });

    test('returns 404 for a key that does not exist', async () => {
        const user = await signupUser('missing');
        const res = await request('DELETE', '/api/keys/999999', { cookie: user.cookie });
        assert.equal(res.status, 404);
        assert.equal(res.json.error, 'key not found');
    });

    test('deletes your own key: 204, gone from the list and the database', async () => {
        const user = await signupUser('deleter');
        const key = await createKey(user.cookie, 'to delete');

        const res = await request('DELETE', `/api/keys/${key.json.id}`, { cookie: user.cookie });
        assert.equal(res.status, 204);

        const list = await request('GET', '/api/getkeys', { cookie: user.cookie });
        assert.deepEqual(list.json, []);
        assert.equal(keyRowsForUser(user.id), 0);
    });

    test('deleting the same key twice returns 404 the second time', async () => {
        const user = await signupUser('twice');
        const key = await createKey(user.cookie);
        await request('DELETE', `/api/keys/${key.json.id}`, { cookie: user.cookie });
        const again = await request('DELETE', `/api/keys/${key.json.id}`, { cookie: user.cookie });
        assert.equal(again.status, 404);
    });

    test("cannot delete another user's key, and the key survives", async () => {
        const owner = await signupUser('owner');
        const intruder = await signupUser('intruder');
        const key = await createKey(owner.cookie, 'mine');

        const res = await request('DELETE', `/api/keys/${key.json.id}`, { cookie: intruder.cookie });
        assert.equal(res.status, 404);
        assert.equal(keyRowsForUser(owner.id), 1);
    });
});
