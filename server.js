<<<<<<< HEAD
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const root = __dirname;
const databasePath = path.resolve(process.env.ADMIN_DB_PATH || path.join(root, 'data', 'admin.sqlite'));
const host = process.env.HOST || '0.0.0.0';
const port = Number(process.env.PORT || 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
	throw new Error('PORT must be an integer between 1 and 65535.');
}
const sessionDurationMs = 8 * 60 * 60 * 1000;
const sessionCookie = 'rezume_admin_session';
const loginWindowMs = 15 * 60 * 1000;
const loginLimit = 5;
const maxRequestBytes = 16 * 1024;
const sessions = new Map();
const loginAttempts = new Map();

fs.mkdirSync(path.dirname(databasePath), { recursive: true });
const database = new DatabaseSync(databasePath);
database.exec(`
	CREATE TABLE IF NOT EXISTS admin_credentials (
		id INTEGER PRIMARY KEY CHECK (id = 1),
		salt BLOB NOT NULL,
		password_hash BLOB NOT NULL,
		created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
	)
`);

const credentialQuery = database.prepare(
	'SELECT salt, password_hash FROM admin_credentials WHERE id = 1'
);
const insertCredential = database.prepare(
	'INSERT INTO admin_credentials (id, salt, password_hash) VALUES (1, ?, ?)'
);

function getCredential() {
	return credentialQuery.get();
}

class HttpError extends Error {
	constructor(status, message) {
		super(message);
		this.status = status;
	}
}

function sendJson(response, status, result, headers) {
	response.writeHead(status, Object.assign({
		'Content-Type': 'application/json; charset=utf-8',
		'Cache-Control': 'no-store',
		'X-Content-Type-Options': 'nosniff'
	}, headers || {}));
	response.end(JSON.stringify(result));
}

async function readJson(request) {
	if (!request.headers['content-type'] || !request.headers['content-type'].includes('application/json')) {
		throw new HttpError(415, 'Send JSON with Content-Type application/json.');
	}
	let body = '';
	for await (const chunk of request) {
		body += chunk;
		if (Buffer.byteLength(body) > maxRequestBytes) {
			throw new HttpError(413, 'Request body is too large.');
		}
	}
	try {
		return JSON.parse(body);
	} catch {
		throw new HttpError(400, 'Invalid JSON request body.');
	}
}

function ensureSameOrigin(request) {
	const origin = request.headers.origin;
	if (!origin) return;
	try {
		const parsedOrigin = new URL(origin);
		if (parsedOrigin.host !== request.headers.host) {
			throw new HttpError(403, 'Cross-origin requests are not allowed.');
		}
	} catch (error) {
		if (error instanceof HttpError) throw error;
		throw new HttpError(403, 'Invalid request origin.');
	}
}

function derivePasswordHash(password, salt) {
	return crypto.scryptSync(password, salt, 64, {
		N: 32768,
		r: 8,
		p: 1,
		maxmem: 64 * 1024 * 1024
	});
}

function validatePassword(password) {
	if (typeof password !== 'string' || password.length < 12 || password.length > 1024) {
		throw new HttpError(400, 'Password must be between 12 and 1024 characters.');
	}
}

function parseCookies(header) {
	const cookies = {};
	(header || '').split(';').forEach((part) => {
		const separator = part.indexOf('=');
		if (separator < 0) return;
		cookies[part.slice(0, separator).trim()] = part.slice(separator + 1).trim();
	});
	return cookies;
}

function currentSession(request, response) {
	const token = parseCookies(request.headers.cookie)[sessionCookie];
	const session = token && sessions.get(token);
	if (!session || session.expiresAt <= Date.now()) {
		if (token) sessions.delete(token);
		response.setHeader('Set-Cookie', `${sessionCookie}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
		return null;
	}
	return { token, session };
}

function setSessionCookie(request, response, token) {
	const secure = request.socket.encrypted || process.env.NODE_ENV === 'production' ? '; Secure' : '';
	response.setHeader(
		'Set-Cookie',
		`${sessionCookie}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${sessionDurationMs / 1000}${secure}`
	);
}

function getAttemptState(address) {
	const now = Date.now();
	let state = loginAttempts.get(address);
	if (!state || now - state.startedAt >= loginWindowMs) {
		state = { count: 0, startedAt: now, blockedUntil: 0 };
		loginAttempts.set(address, state);
	}
	return state;
}

function recordFailedLogin(address) {
	const state = getAttemptState(address);
	state.count += 1;
	if (state.count >= loginLimit) state.blockedUntil = Date.now() + loginWindowMs;
	return state;
}

function staticPath(urlPath) {
	let decoded;
	try {
		decoded = decodeURIComponent(urlPath);
	} catch {
		throw new HttpError(400, 'Invalid URL path.');
	}
	const relativePath = decoded === '/' ? 'index.html' : decoded.replace(/^[/\\]+/, '');
	const resolved = path.resolve(root, relativePath);
	if (resolved !== root && !resolved.startsWith(root + path.sep)) {
		throw new HttpError(403, 'Access denied.');
	}
	const relative = path.relative(root, resolved);
	const publicCheckPath = relative.toLowerCase();
	if (publicCheckPath === 'server.js' || publicCheckPath === 'package.json' ||
		publicCheckPath.startsWith(`data${path.sep}`) ||
		publicCheckPath.startsWith(`node_modules${path.sep}`) ||
		publicCheckPath.startsWith(`.git${path.sep}`) ||
		publicCheckPath.startsWith(`.private${path.sep}`)) {
		throw new HttpError(404, 'Not found.');
	}
	return resolved;
}

const contentTypes = {
	'.css': 'text/css; charset=utf-8',
	'.eot': 'application/vnd.ms-fontobject',
	'.gif': 'image/gif',
	'.html': 'text/html; charset=utf-8',
	'.ico': 'image/x-icon',
	'.jpeg': 'image/jpeg',
	'.jpg': 'image/jpeg',
	'.js': 'text/javascript; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.map': 'application/json; charset=utf-8',
	'.png': 'image/png',
	'.svg': 'image/svg+xml',
	'.ttf': 'font/ttf',
	'.woff': 'font/woff',
	'.woff2': 'font/woff2'
};

async function serveStatic(request, response, urlPath) {
	if (request.method !== 'GET' && request.method !== 'HEAD') {
		throw new HttpError(405, 'Method not allowed.');
	}
	const filePath = staticPath(urlPath);
	let fileInfo;
	try {
		fileInfo = await fs.promises.stat(filePath);
	} catch {
		throw new HttpError(404, 'Not found.');
	}
	if (!fileInfo.isFile()) throw new HttpError(404, 'Not found.');
	response.writeHead(200, {
		'Content-Type': contentTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
		'Content-Length': fileInfo.size,
		'Cache-Control': ['.html', '.js', '.json'].includes(path.extname(filePath).toLowerCase())
			? 'no-store'
			: 'public, max-age=300',
		'X-Content-Type-Options': 'nosniff'
	});
	if (request.method === 'HEAD') {
		response.end();
		return;
	}
	fs.createReadStream(filePath).pipe(response);
}

async function handleApi(request, response, pathname) {
	if (pathname === '/api/auth/status' && request.method === 'GET') {
		sendJson(response, 200, { configured: Boolean(getCredential()) });
		return;
	}

	if (pathname === '/api/auth/setup' && request.method === 'POST') {
		ensureSameOrigin(request);
		const body = await readJson(request);
		validatePassword(body.password);
		if (getCredential()) throw new HttpError(409, 'An admin password has already been set.');
		const salt = crypto.randomBytes(16);
		const passwordHash = derivePasswordHash(body.password, salt);
		try {
			insertCredential.run(salt, passwordHash);
		} catch (error) {
			if (getCredential()) throw new HttpError(409, 'An admin password has already been set.');
			throw error;
		}
		sendJson(response, 201, { configured: true });
		return;
	}

	if (pathname === '/api/auth/login' && request.method === 'POST') {
		ensureSameOrigin(request);
		const address = request.socket.remoteAddress || 'unknown';
		const attempt = getAttemptState(address);
		if (attempt.blockedUntil > Date.now()) {
			const retryAfter = Math.ceil((attempt.blockedUntil - Date.now()) / 1000);
			sendJson(response, 429, { error: 'Too many attempts. Try again later.' }, { 'Retry-After': retryAfter });
			return;
		}
		const credential = getCredential();
		if (!credential) throw new HttpError(409, 'Set an admin password before signing in.');
		const body = await readJson(request);
		if (typeof body.password !== 'string' || body.password.length > 1024) {
			recordFailedLogin(address);
			throw new HttpError(401, 'Incorrect password.');
		}
		const candidate = derivePasswordHash(body.password, credential.salt);
		if (!crypto.timingSafeEqual(candidate, credential.password_hash)) {
			recordFailedLogin(address);
			throw new HttpError(401, 'Incorrect password.');
		}
		loginAttempts.delete(address);
		const token = crypto.randomBytes(32).toString('hex');
		sessions.set(token, { expiresAt: Date.now() + sessionDurationMs });
		setSessionCookie(request, response, token);
		sendJson(response, 200, { authenticated: true });
		return;
	}

	if (pathname === '/api/auth/session' && request.method === 'GET') {
		const session = currentSession(request, response);
		sendJson(response, 200, { authenticated: Boolean(session) });
		return;
	}

	if (pathname === '/api/auth/logout' && request.method === 'POST') {
		ensureSameOrigin(request);
		const current = currentSession(request, response);
		if (current) sessions.delete(current.token);
		response.setHeader('Set-Cookie', `${sessionCookie}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
		sendJson(response, 200, { authenticated: false });
		return;
	}

	throw new HttpError(404, 'Not found.');
}

const server = http.createServer(async (request, response) => {
	try {
		const url = new URL(request.url, `http://${request.headers.host || '127.0.0.1'}`);
		if (url.pathname === '/healthz' && request.method === 'GET') {
			sendJson(response, 200, { status: 'ok' });
			return;
		}
		if (url.pathname.startsWith('/api/')) {
			await handleApi(request, response, url.pathname);
			return;
		}
		await serveStatic(request, response, url.pathname);
	} catch (error) {
		const status = error instanceof HttpError ? error.status : 500;
		const message = error instanceof HttpError ? error.message : 'Internal server error.';
		if (status === 500) console.error('Request failed:', error);
		if (!response.headersSent) sendJson(response, status, { error: message }, error.retryAfter ? { 'Retry-After': error.retryAfter } : undefined);
		else response.destroy();
	}
});

server.listen(port, host, () => {
	console.log(`Portfolio site and admin API running at http://${host}:${port}`);
	console.log(`Admin credential database: ${databasePath}`);
});

function close() {
	server.close(() => {
		database.close();
		process.exit(0);
	});
}

process.on('SIGINT', close);
process.on('SIGTERM', close);
=======
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const root = __dirname;
const databasePath = path.resolve(process.env.ADMIN_DB_PATH || path.join(root, 'data', 'admin.sqlite'));
const host = process.env.HOST || '0.0.0.0';
const port = Number(process.env.PORT || 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
	throw new Error('PORT must be an integer between 1 and 65535.');
}
const sessionDurationMs = 8 * 60 * 60 * 1000;
const sessionCookie = 'rezume_admin_session';
const loginWindowMs = 15 * 60 * 1000;
const loginLimit = 5;
const maxRequestBytes = 16 * 1024;
const sessions = new Map();
const loginAttempts = new Map();

fs.mkdirSync(path.dirname(databasePath), { recursive: true });
const database = new DatabaseSync(databasePath);
database.exec(`
	CREATE TABLE IF NOT EXISTS admin_credentials (
		id INTEGER PRIMARY KEY CHECK (id = 1),
		salt BLOB NOT NULL,
		password_hash BLOB NOT NULL,
		created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
	)
`);

const credentialQuery = database.prepare(
	'SELECT salt, password_hash FROM admin_credentials WHERE id = 1'
);
const insertCredential = database.prepare(
	'INSERT INTO admin_credentials (id, salt, password_hash) VALUES (1, ?, ?)'
);

function getCredential() {
	return credentialQuery.get();
}

class HttpError extends Error {
	constructor(status, message) {
		super(message);
		this.status = status;
	}
}

function sendJson(response, status, result, headers) {
	response.writeHead(status, Object.assign({
		'Content-Type': 'application/json; charset=utf-8',
		'Cache-Control': 'no-store',
		'X-Content-Type-Options': 'nosniff'
	}, headers || {}));
	response.end(JSON.stringify(result));
}

async function readJson(request) {
	if (!request.headers['content-type'] || !request.headers['content-type'].includes('application/json')) {
		throw new HttpError(415, 'Send JSON with Content-Type application/json.');
	}
	let body = '';
	for await (const chunk of request) {
		body += chunk;
		if (Buffer.byteLength(body) > maxRequestBytes) {
			throw new HttpError(413, 'Request body is too large.');
		}
	}
	try {
		return JSON.parse(body);
	} catch {
		throw new HttpError(400, 'Invalid JSON request body.');
	}
}

function ensureSameOrigin(request) {
	const origin = request.headers.origin;
	if (!origin) return;
	try {
		const parsedOrigin = new URL(origin);
		if (parsedOrigin.host !== request.headers.host) {
			throw new HttpError(403, 'Cross-origin requests are not allowed.');
		}
	} catch (error) {
		if (error instanceof HttpError) throw error;
		throw new HttpError(403, 'Invalid request origin.');
	}
}

function derivePasswordHash(password, salt) {
	return crypto.scryptSync(password, salt, 64, {
		N: 32768,
		r: 8,
		p: 1,
		maxmem: 64 * 1024 * 1024
	});
}

function validatePassword(password) {
	if (typeof password !== 'string' || password.length < 12 || password.length > 1024) {
		throw new HttpError(400, 'Password must be between 12 and 1024 characters.');
	}
}

function parseCookies(header) {
	const cookies = {};
	(header || '').split(';').forEach((part) => {
		const separator = part.indexOf('=');
		if (separator < 0) return;
		cookies[part.slice(0, separator).trim()] = part.slice(separator + 1).trim();
	});
	return cookies;
}

function currentSession(request, response) {
	const token = parseCookies(request.headers.cookie)[sessionCookie];
	const session = token && sessions.get(token);
	if (!session || session.expiresAt <= Date.now()) {
		if (token) sessions.delete(token);
		response.setHeader('Set-Cookie', `${sessionCookie}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
		return null;
	}
	return { token, session };
}

function setSessionCookie(request, response, token) {
	const secure = request.socket.encrypted || process.env.NODE_ENV === 'production' ? '; Secure' : '';
	response.setHeader(
		'Set-Cookie',
		`${sessionCookie}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${sessionDurationMs / 1000}${secure}`
	);
}

function getAttemptState(address) {
	const now = Date.now();
	let state = loginAttempts.get(address);
	if (!state || now - state.startedAt >= loginWindowMs) {
		state = { count: 0, startedAt: now, blockedUntil: 0 };
		loginAttempts.set(address, state);
	}
	return state;
}

function recordFailedLogin(address) {
	const state = getAttemptState(address);
	state.count += 1;
	if (state.count >= loginLimit) state.blockedUntil = Date.now() + loginWindowMs;
	return state;
}

function staticPath(urlPath) {
	let decoded;
	try {
		decoded = decodeURIComponent(urlPath);
	} catch {
		throw new HttpError(400, 'Invalid URL path.');
	}
	const relativePath = decoded === '/' ? 'index.html' : decoded.replace(/^[/\\]+/, '');
	const resolved = path.resolve(root, relativePath);
	if (resolved !== root && !resolved.startsWith(root + path.sep)) {
		throw new HttpError(403, 'Access denied.');
	}
	const relative = path.relative(root, resolved);
	const publicCheckPath = relative.toLowerCase();
	if (publicCheckPath === 'server.js' || publicCheckPath === 'package.json' ||
		publicCheckPath.startsWith(`data${path.sep}`) ||
		publicCheckPath.startsWith(`node_modules${path.sep}`) ||
		publicCheckPath.startsWith(`.git${path.sep}`) ||
		publicCheckPath.startsWith(`.private${path.sep}`)) {
		throw new HttpError(404, 'Not found.');
	}
	return resolved;
}

const contentTypes = {
	'.css': 'text/css; charset=utf-8',
	'.eot': 'application/vnd.ms-fontobject',
	'.gif': 'image/gif',
	'.html': 'text/html; charset=utf-8',
	'.ico': 'image/x-icon',
	'.jpeg': 'image/jpeg',
	'.jpg': 'image/jpeg',
	'.js': 'text/javascript; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.map': 'application/json; charset=utf-8',
	'.png': 'image/png',
	'.svg': 'image/svg+xml',
	'.ttf': 'font/ttf',
	'.woff': 'font/woff',
	'.woff2': 'font/woff2'
};

async function serveStatic(request, response, urlPath) {
	if (request.method !== 'GET' && request.method !== 'HEAD') {
		throw new HttpError(405, 'Method not allowed.');
	}
	const filePath = staticPath(urlPath);
	let fileInfo;
	try {
		fileInfo = await fs.promises.stat(filePath);
	} catch {
		throw new HttpError(404, 'Not found.');
	}
	if (!fileInfo.isFile()) throw new HttpError(404, 'Not found.');
	response.writeHead(200, {
		'Content-Type': contentTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
		'Content-Length': fileInfo.size,
		'Cache-Control': ['.html', '.js', '.json'].includes(path.extname(filePath).toLowerCase())
			? 'no-store'
			: 'public, max-age=300',
		'X-Content-Type-Options': 'nosniff'
	});
	if (request.method === 'HEAD') {
		response.end();
		return;
	}
	fs.createReadStream(filePath).pipe(response);
}

async function handleApi(request, response, pathname) {
	if (pathname === '/api/auth/status' && request.method === 'GET') {
		sendJson(response, 200, { configured: Boolean(getCredential()) });
		return;
	}

	if (pathname === '/api/auth/setup' && request.method === 'POST') {
		ensureSameOrigin(request);
		const body = await readJson(request);
		validatePassword(body.password);
		if (getCredential()) throw new HttpError(409, 'An admin password has already been set.');
		const salt = crypto.randomBytes(16);
		const passwordHash = derivePasswordHash(body.password, salt);
		try {
			insertCredential.run(salt, passwordHash);
		} catch (error) {
			if (getCredential()) throw new HttpError(409, 'An admin password has already been set.');
			throw error;
		}
		sendJson(response, 201, { configured: true });
		return;
	}

	if (pathname === '/api/auth/login' && request.method === 'POST') {
		ensureSameOrigin(request);
		const address = request.socket.remoteAddress || 'unknown';
		const attempt = getAttemptState(address);
		if (attempt.blockedUntil > Date.now()) {
			const retryAfter = Math.ceil((attempt.blockedUntil - Date.now()) / 1000);
			sendJson(response, 429, { error: 'Too many attempts. Try again later.' }, { 'Retry-After': retryAfter });
			return;
		}
		const credential = getCredential();
		if (!credential) throw new HttpError(409, 'Set an admin password before signing in.');
		const body = await readJson(request);
		if (typeof body.password !== 'string' || body.password.length > 1024) {
			recordFailedLogin(address);
			throw new HttpError(401, 'Incorrect password.');
		}
		const candidate = derivePasswordHash(body.password, credential.salt);
		if (!crypto.timingSafeEqual(candidate, credential.password_hash)) {
			recordFailedLogin(address);
			throw new HttpError(401, 'Incorrect password.');
		}
		loginAttempts.delete(address);
		const token = crypto.randomBytes(32).toString('hex');
		sessions.set(token, { expiresAt: Date.now() + sessionDurationMs });
		setSessionCookie(request, response, token);
		sendJson(response, 200, { authenticated: true });
		return;
	}

	if (pathname === '/api/auth/session' && request.method === 'GET') {
		const session = currentSession(request, response);
		sendJson(response, 200, { authenticated: Boolean(session) });
		return;
	}

	if (pathname === '/api/auth/logout' && request.method === 'POST') {
		ensureSameOrigin(request);
		const current = currentSession(request, response);
		if (current) sessions.delete(current.token);
		response.setHeader('Set-Cookie', `${sessionCookie}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
		sendJson(response, 200, { authenticated: false });
		return;
	}

	throw new HttpError(404, 'Not found.');
}

const server = http.createServer(async (request, response) => {
	try {
		const url = new URL(request.url, `http://${request.headers.host || '127.0.0.1'}`);
		if (url.pathname === '/healthz' && request.method === 'GET') {
			sendJson(response, 200, { status: 'ok' });
			return;
		}
		if (url.pathname.startsWith('/api/')) {
			await handleApi(request, response, url.pathname);
			return;
		}
		await serveStatic(request, response, url.pathname);
	} catch (error) {
		const status = error instanceof HttpError ? error.status : 500;
		const message = error instanceof HttpError ? error.message : 'Internal server error.';
		if (status === 500) console.error('Request failed:', error);
		if (!response.headersSent) sendJson(response, status, { error: message }, error.retryAfter ? { 'Retry-After': error.retryAfter } : undefined);
		else response.destroy();
	}
});

server.listen(port, host, () => {
	console.log(`Portfolio site and admin API running at http://${host}:${port}`);
	console.log(`Admin credential database: ${databasePath}`);
});

function close() {
	server.close(() => {
		database.close();
		process.exit(0);
	});
}

process.on('SIGINT', close);
process.on('SIGTERM', close);
>>>>>>> 92e6a38 (Updated commit)
