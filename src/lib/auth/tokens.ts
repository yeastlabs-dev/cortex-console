// Token DTOs from Authentik /token endpoint.

export interface TokenSet {
	access_token: string;
	id_token: string;
	refresh_token: string;
	token_type: 'Bearer';
	expires_in: number;
	scope?: string;
}

export interface IdTokenClaims {
	iss: string;
	sub: string;
	aud: string;
	exp: number;
	iat: number;
	email?: string;
	email_verified?: boolean;
	name?: string;
	preferred_username?: string;
	groups?: string[];
	// Cortex scope claims (apply-tenants.py-injected).
	tenant_slug?: string;
	tenant_tier?: string;
}

export function decodeIdToken(idToken: string): IdTokenClaims {
	const [, payloadB64] = idToken.split('.');
	if (!payloadB64) throw new Error('id_token: missing payload');
	// base64url → base64 → atob → JSON
	const padded = payloadB64.replace(/-/g, '+').replace(/_/g, '/');
	const padding = '='.repeat((4 - (padded.length % 4)) % 4);
	const json = atob(padded + padding);
	return JSON.parse(json) as IdTokenClaims;
}
