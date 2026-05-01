// Authentik authorization-code flow with PKCE for a public client.
//
// Flow:
//   1. start()  — generate verifier+challenge+state, persist verifier+state in
//                 sessionStorage, build authorize URL, open it in the system
//                 browser via tauri-plugin-shell.
//   2. exchange() — invoked from the deep-link callback handler with the
//                 authorization code from `cortex-console://callback?code=...`.
//                 Verifies state, POSTs code+verifier to /token, returns tokens.
//   3. refresh() — exchanges refresh_token for a new TokenSet.

import { open as openExternal } from '@tauri-apps/plugin-shell';
import { AUTH_CONFIG } from './config';
import { deriveCodeChallenge, generateCodeVerifier, generateState } from './pkce';
import type { TokenSet } from './tokens';

const STORAGE_VERIFIER = 'cortex.auth.verifier';
const STORAGE_STATE = 'cortex.auth.state';

export async function startLogin(): Promise<void> {
	const verifier = generateCodeVerifier();
	const challenge = await deriveCodeChallenge(verifier);
	const state = generateState();

	sessionStorage.setItem(STORAGE_VERIFIER, verifier);
	sessionStorage.setItem(STORAGE_STATE, state);

	const params = new URLSearchParams({
		response_type: 'code',
		client_id: AUTH_CONFIG.clientId,
		redirect_uri: AUTH_CONFIG.redirectUri,
		scope: AUTH_CONFIG.scopes.join(' '),
		state,
		code_challenge: challenge,
		code_challenge_method: 'S256'
	});

	const url = `${AUTH_CONFIG.authorizeUrl}?${params.toString()}`;
	await openExternal(url);
}

export async function exchangeCode(code: string, returnedState: string): Promise<TokenSet> {
	const expectedState = sessionStorage.getItem(STORAGE_STATE);
	const verifier = sessionStorage.getItem(STORAGE_VERIFIER);
	if (!expectedState || expectedState !== returnedState) {
		throw new Error('auth: state mismatch — possible CSRF, aborting');
	}
	if (!verifier) {
		throw new Error('auth: missing code_verifier — was login started in this session?');
	}

	const body = new URLSearchParams({
		grant_type: 'authorization_code',
		code,
		redirect_uri: AUTH_CONFIG.redirectUri,
		client_id: AUTH_CONFIG.clientId,
		code_verifier: verifier
	});

	const res = await fetch(AUTH_CONFIG.tokenUrl, {
		method: 'POST',
		headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
		body
	});
	if (!res.ok) {
		const text = await res.text();
		throw new Error(`auth: token exchange failed (${res.status}): ${text}`);
	}

	sessionStorage.removeItem(STORAGE_VERIFIER);
	sessionStorage.removeItem(STORAGE_STATE);

	return (await res.json()) as TokenSet;
}

export async function refreshTokens(refreshToken: string): Promise<TokenSet> {
	const body = new URLSearchParams({
		grant_type: 'refresh_token',
		refresh_token: refreshToken,
		client_id: AUTH_CONFIG.clientId
	});

	const res = await fetch(AUTH_CONFIG.tokenUrl, {
		method: 'POST',
		headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
		body
	});
	if (!res.ok) {
		const text = await res.text();
		throw new Error(`auth: token refresh failed (${res.status}): ${text}`);
	}
	return (await res.json()) as TokenSet;
}
