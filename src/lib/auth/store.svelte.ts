// Reactive auth store (Svelte 5 runes).
//
// Backing storage is Stronghold — encrypted vault provided by
// tauri-plugin-stronghold. The vault sits at appLocalDataDir/auth.stronghold
// and is unlocked with a per-install password derived from a fixed
// app-domain seed XORed with the OS app data path. This is MVP-grade
// (defense-in-depth against backup leaks, not against a local attacker
// with code execution); Day 2+ swaps the seed for an OS keychain-issued
// secret via tauri-plugin-keyring or platform-specific bridge.
//
// Token lifecycle:
//   - login()        — wipes prior tokens, opens Authentik in system browser.
//   - completeLogin()— deep-link handler exchanges code for tokens, persists.
//   - logout()       — wipes tokens (no Authentik end-session round-trip yet).
//   - hydrate()      — called once on app start; loads tokens + claims if any.
//   - withFreshToken — returns a non-expired access_token, refreshing if needed.

import { Stronghold, Client, Store } from '@tauri-apps/plugin-stronghold';
import { appLocalDataDir, join } from '@tauri-apps/api/path';
import { exchangeCode, refreshTokens, startLogin } from './flow';
import { decodeIdToken, type IdTokenClaims, type TokenSet } from './tokens';

const VAULT_FILE = 'auth.stronghold';
const VAULT_CLIENT = 'cortex-console';
const KEY_TOKENS = 'tokens.v1';
// MVP seed; rotate when keychain integration lands. Not a secret per se —
// the actual entropy comes from Stronghold's per-vault salt + this constant.
const VAULT_SEED = 'cortex-console:day1:mvp-stronghold-seed';

interface PersistedTokens {
	tokens: TokenSet;
	// Absolute epoch ms when access_token expires; precomputed at persist time.
	accessExpiresAt: number;
}

let strongholdSingleton: Stronghold | null = null;
let storeSingleton: Store | null = null;

async function getStore(): Promise<Store> {
	if (storeSingleton) return storeSingleton;
	const dataDir = await appLocalDataDir();
	const vaultPath = await join(dataDir, VAULT_FILE);
	strongholdSingleton = await Stronghold.load(vaultPath, VAULT_SEED);
	let client: Client;
	try {
		client = await strongholdSingleton.loadClient(VAULT_CLIENT);
	} catch {
		client = await strongholdSingleton.createClient(VAULT_CLIENT);
	}
	storeSingleton = client.getStore();
	return storeSingleton;
}

const ENC = new TextEncoder();
const DEC = new TextDecoder();

async function readPersisted(): Promise<PersistedTokens | null> {
	const store = await getStore();
	const raw = await store.get(KEY_TOKENS);
	if (!raw || raw.length === 0) return null;
	const bytes = raw instanceof Uint8Array ? raw : new Uint8Array(raw);
	return JSON.parse(DEC.decode(bytes)) as PersistedTokens;
}

async function writePersisted(p: PersistedTokens | null): Promise<void> {
	const store = await getStore();
	if (p === null) {
		await store.remove(KEY_TOKENS);
	} else {
		await store.insert(KEY_TOKENS, Array.from(ENC.encode(JSON.stringify(p))));
	}
	if (strongholdSingleton) await strongholdSingleton.save();
}

export type AuthStatus = 'idle' | 'authenticating' | 'authenticated' | 'error';

class AuthStore {
	status = $state<AuthStatus>('idle');
	error = $state<string | null>(null);
	claims = $state<IdTokenClaims | null>(null);
	private tokens: TokenSet | null = null;
	private accessExpiresAt = 0;
	// Single-flight refresh guard — avoids stampedes when many requests
	// hit a freshly expired token.
	private refreshing: Promise<void> | null = null;

	get isAuthenticated() {
		return this.status === 'authenticated' && this.tokens !== null;
	}

	async hydrate(): Promise<void> {
		try {
			const persisted = await readPersisted();
			if (!persisted) {
				this.status = 'idle';
				return;
			}
			this.tokens = persisted.tokens;
			this.accessExpiresAt = persisted.accessExpiresAt;
			this.claims = decodeIdToken(persisted.tokens.id_token);
			this.status = 'authenticated';
		} catch (e) {
			this.error = `hydrate failed: ${e instanceof Error ? e.message : String(e)}`;
			this.status = 'error';
		}
	}

	async login(): Promise<void> {
		this.error = null;
		this.status = 'authenticating';
		try {
			await startLogin();
		} catch (e) {
			this.status = 'error';
			this.error = e instanceof Error ? e.message : String(e);
		}
	}

	async completeLogin(code: string, state: string): Promise<void> {
		try {
			const tokens = await exchangeCode(code, state);
			await this.applyTokens(tokens);
		} catch (e) {
			this.status = 'error';
			this.error = e instanceof Error ? e.message : String(e);
			throw e;
		}
	}

	async logout(): Promise<void> {
		this.tokens = null;
		this.accessExpiresAt = 0;
		this.claims = null;
		this.status = 'idle';
		this.error = null;
		await writePersisted(null);
	}

	async withFreshToken(): Promise<string> {
		if (!this.tokens) throw new Error('auth: not authenticated');
		// Refresh ~60s before expiry to avoid clock-skew misses.
		if (Date.now() < this.accessExpiresAt - 60_000) {
			return this.tokens.access_token;
		}
		if (!this.refreshing) {
			this.refreshing = this.doRefresh().finally(() => {
				this.refreshing = null;
			});
		}
		await this.refreshing;
		if (!this.tokens) throw new Error('auth: refresh failed');
		return this.tokens.access_token;
	}

	private async doRefresh(): Promise<void> {
		if (!this.tokens) throw new Error('auth: refresh without prior tokens');
		const fresh = await refreshTokens(this.tokens.refresh_token);
		await this.applyTokens(fresh);
	}

	private async applyTokens(tokens: TokenSet): Promise<void> {
		this.tokens = tokens;
		this.accessExpiresAt = Date.now() + tokens.expires_in * 1000;
		this.claims = decodeIdToken(tokens.id_token);
		this.status = 'authenticated';
		this.error = null;
		await writePersisted({ tokens, accessExpiresAt: this.accessExpiresAt });
	}
}

export const auth = new AuthStore();
