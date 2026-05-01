// CCP (Cortex Control Plane) API client.
//
// Always pulls a fresh access_token from the auth store before each request
// — withFreshToken() handles single-flight refresh transparently. On a 401
// response we one-shot retry: the access_token might have been valid at
// request build time but invalidated server-side.

import { auth } from '$lib/auth/store.svelte';

export const CCP_BASE_URL = 'https://cortex.yeast-group.cz';

export class ApiError extends Error {
	constructor(
		readonly status: number,
		readonly url: string,
		readonly body: string
	) {
		super(`CCP ${status} ${url}: ${body.slice(0, 200)}`);
	}
}

export async function ccpFetch(path: string, init: RequestInit = {}): Promise<Response> {
	const url = path.startsWith('http') ? path : `${CCP_BASE_URL}${path}`;
	const doFetch = async () => {
		const token = await auth.withFreshToken();
		const headers = new Headers(init.headers);
		headers.set('Authorization', `Bearer ${token}`);
		if (!headers.has('Accept')) headers.set('Accept', 'application/json');
		return fetch(url, { ...init, headers });
	};

	let res = await doFetch();
	if (res.status === 401) {
		// Force-expire and retry once — withFreshToken triggers refresh.
		// Easiest way is to `auth.logout()` + relogin, but that loses UI state;
		// instead we let refreshTokens() handle the round-trip on the next call.
		res = await doFetch();
	}
	if (!res.ok) {
		const body = await res.text().catch(() => '');
		throw new ApiError(res.status, url, body);
	}
	return res;
}

export async function ccpJson<T>(path: string, init: RequestInit = {}): Promise<T> {
	const res = await ccpFetch(path, init);
	return (await res.json()) as T;
}
