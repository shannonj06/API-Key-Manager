import crypto from 'node:crypto';
import express from 'express';
import session from 'express-session';
import argon2 from 'argon2';
import db from "./db.js";

const isProd = process.env.NODE_ENV === 'production';

if (isProd && !process.env.SESSION_SECRET) {
    throw new Error('SESSION_SECRET must be set in production');
}

const app = express();
app.use(express.json());

if (isProd) {
    // needed so secure cookies work behind a reverse proxy
    app.set('trust proxy', 1);
}

app.use(session({
    name: 'sid',
    secret: process.env.SESSION_SECRET || 'dev-only-secret-change-me',
    resave: false,
    saveUninitialized: false, // don't create sessions for anonymous visitors
    cookie: {
        httpOnly: true,                 // JS can't read the cookie
        secure: isProd,                 // HTTPS only in production
        sameSite: 'lax',                // basic CSRF protection
        maxAge: 1000 * 60 * 60 * 24 * 7 // 7 days
    }
    // NOTE: default MemoryStore is for development only; use a real store in production
}));

const getUserById = db.prepare('SELECT id, email FROM users WHERE id = ?');

app.get('/api/me', requireAuth, (req, res) => {
    try {
        res.status(200).json(req.user);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'internal server error' });
    }
});

function requireAuth(req, res, next) {
    const userId = req.session?.userId;
    if (!userId) {
        return res.status(401).json({ error: 'you are not logged in' });
    }

    let user;
    try {
        user = getUserById.get(userId);
    } catch (err) {
        console.error(err);
        return res.status(500).json({ error: 'internal server error' });
    }

    if (!user) {
        // session points at a user that no longer exists
        return req.session.destroy(() => {
            res.clearCookie('sid');
            res.status(401).json({ error: 'you are not logged in' });
        });
    }

    req.user = user;
    next();
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL = 254;
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 128;

// verified against when the email doesn't exist, so response time doesn't reveal which emails are registered
const DUMMY_HASH = await argon2.hash('dummy-password-for-timing');

const insertUser = db.prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)');
const getUserByEmail = db.prepare('SELECT id, email, password_hash FROM users WHERE email = ?');

// returns { email, password } or null if the input is the wrong type / shape
function parseCredentials(body) {
    const { email, password } = body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') return null;

    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail.length > MAX_EMAIL || !EMAIL_RE.test(normalizedEmail)) return null;

    return { email: normalizedEmail, password };
}

// regenerate the session id on login/signup to prevent session fixation
function startSession(req, userId, cb) {
    req.session.regenerate((err) => {
        if (err) return cb(err);
        req.session.userId = userId;
        req.session.save(cb);
    });
}

app.post('/api/signup', async (req, res) => {
    const creds = parseCredentials(req.body);
    if (!creds) {
        return res.status(400).json({ error: 'a valid email and password are required' });
    }
    if (creds.password.length < MIN_PASSWORD || creds.password.length > MAX_PASSWORD) {
        return res.status(400).json({
            error: `password must be between ${MIN_PASSWORD} and ${MAX_PASSWORD} characters`
        });
    }

    try {
        const passwordHash = await argon2.hash(creds.password);
        const result = insertUser.run(creds.email, passwordHash);
        const userId = Number(result.lastInsertRowid);

        startSession(req, userId, (err) => {
            if (err) return res.status(500).json({ error: 'could not start session' });
            res.status(201).json({ id: userId, email: creds.email });
        });
    } catch (err) {
        // the UNIQUE constraint on users.email is the source of truth (safe against races)
        if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            return res.status(409).json({ error: 'that email is already registered' });
        }
        console.error(err);
        res.status(500).json({ error: 'internal server error' });
    }
});

app.post('/api/login', async (req, res) => {
    const creds = parseCredentials(req.body);
    if (!creds || creds.password.length > MAX_PASSWORD) {
        return res.status(400).json({ error: 'a valid email and password are required' });
    }

    try {
        const user = getUserByEmail.get(creds.email);
        const valid = await argon2.verify(user?.password_hash ?? DUMMY_HASH, creds.password);

        if (!user || !valid) {
            return res.status(401).json({ error: 'invalid email or password' });
        }

        startSession(req, user.id, (err) => {
            if (err) return res.status(500).json({ error: 'could not start session' });
            res.json({ id: user.id, email: user.email });
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'internal server error' });
    }
});

const insertKey = db.prepare(
    'INSERT INTO api_keys (user_id, name, key_hash, key_prefix) VALUES (?, ?, ?, ?) RETURNING id, name, key_prefix, created_at'
);
const MAX_KEY_NAME = 100;

app.post('/api/createkey', requireAuth, (req, res) => {
    const { name } = req.body ?? {};
    if (typeof name !== 'string') {
        return res.status(400).json({ error: 'name must be a string' });
    }
    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > MAX_KEY_NAME) {
        return res.status(400).json({ error: `name must be between 1 and ${MAX_KEY_NAME} characters` });
    }

    try {
        // 32 random bytes = 256 bits of entropy, so a fast SHA-256 hash is enough
        // (no need for argon2) and lets us look keys up by their hash
        const key = `sk_${crypto.randomBytes(32).toString('base64url')}`;
        const keyHash = crypto.createHash('sha256').update(key).digest('hex');
        const keyPrefix = key.slice(0, 11); // "sk_" + 8 chars, safe to display

        const row = insertKey.get(req.user.id, trimmed, keyHash, keyPrefix);

        // the full key is returned only here; only the hash is stored
        res.status(201).json({ ...row, key });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'internal server error' });
    }
});

const getKeysByUser = db.prepare(
    'SELECT id, name, key_prefix, created_at, revoked_at FROM api_keys WHERE user_id = ? ORDER BY created_at DESC, id DESC'
);

app.get('/api/getkeys', requireAuth, (req, res) => {
    try {
        // user_id comes from the session (set by requireAuth), never from the client
        const keys = getKeysByUser.all(req.user.id);
        res.status(200).json(keys);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'internal server error' });
    }
});

const deleteKeyForUser = db.prepare('DELETE FROM api_keys WHERE id = ? AND user_id = ?');

app.delete('/api/keys/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
        return res.status(400).json({ error: 'key id must be a positive integer' });
    }

    try {
        // scoped to the logged-in user, so you can't delete someone else's key
        const result = deleteKeyForUser.run(id, req.user.id);
        if (result.changes === 0) {
            // same response whether the key doesn't exist or belongs to someone else
            return res.status(404).json({ error: 'key not found' });
        }
        res.status(204).end();
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'internal server error' });
    }
});

// tests import the app and start their own listener, so don't bind a port here
if (process.env.NODE_ENV !== 'test') {
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
        console.log(`API listening on http://localhost:${PORT}`);
    });
}

export default app;