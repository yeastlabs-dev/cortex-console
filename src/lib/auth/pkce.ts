// PKCE (RFC 7636) helpers for the public OIDC client flow.
//
// code_verifier — high-entropy random string [43,128] chars from the
// unreserved URL set; we generate 64 bytes → base64url → ~86 chars.
// code_challenge — base64url(SHA256(code_verifier)).

const VERIFIER_BYTES = 64;

function base64UrlEncode(bytes: Uint8Array): string {
	let s = '';
	for (const b of bytes) s += String.fromCharCode(b);
	return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function generateCodeVerifier(): string {
	const bytes = new Uint8Array(VERIFIER_BYTES);
	crypto.getRandomValues(bytes);
	return base64UrlEncode(bytes);
}

export async function deriveCodeChallenge(verifier: string): Promise<string> {
	const data = new TextEncoder().encode(verifier);
	const hash = await crypto.subtle.digest('SHA-256', data);
	return base64UrlEncode(new Uint8Array(hash));
}

export function generateState(): string {
	const bytes = new Uint8Array(32);
	crypto.getRandomValues(bytes);
	return base64UrlEncode(bytes);
}
