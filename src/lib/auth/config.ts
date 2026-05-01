// Authentik OIDC client config — git-tracked, public values only.
//
// Per project policy: no .env files. The issuer URL and client_id of a
// public OIDC client (PKCE) are not secrets, they're identifiers — the
// security boundary is the code_verifier (per-flow, in memory) and the
// id_token signature (verified against issuer JWKS).
//
// Authentik provider is provisioned by:
//   cortex-infra/services/cortex-platform/authentik/apply-platform-apps.py
// (entry: slug=cortex-console, client_type=public, pkce_required=true,
// bound to yeast-group only)
export const AUTH_CONFIG = {
	issuer: 'https://auth.yeast-group.cz/application/o/cortex-console/',
	clientId: 'cortex-console',
	redirectUri: 'cortex-console://callback',
	scopes: ['openid', 'email', 'profile', 'cortex'] as const,
	// Authentik uses /application/o/<slug>/ as the OIDC issuer base; OIDC
	// discovery + endpoint paths sit underneath it.
	authorizeUrl: 'https://auth.yeast-group.cz/application/o/authorize/',
	tokenUrl: 'https://auth.yeast-group.cz/application/o/token/',
	userinfoUrl: 'https://auth.yeast-group.cz/application/o/userinfo/',
	endSessionUrl: 'https://auth.yeast-group.cz/application/o/cortex-console/end-session/',
	jwksUrl: 'https://auth.yeast-group.cz/application/o/cortex-console/jwks/'
} as const;

export type AuthConfig = typeof AUTH_CONFIG;
