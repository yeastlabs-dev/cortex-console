// Deep-link callback wiring for `cortex-console://callback?code=...&state=...`.
//
// Two ingestion paths:
//   1. App launched cold by an OS-handled URL — getCurrent() returns the URL.
//   2. App already running — onOpenUrl() fires when the OS hands a fresh URL.
//
// Both paths route through handleCallbackUrl() so the auth store ends up in
// the same authenticated state regardless of how the user arrived.

import { getCurrent, onOpenUrl } from '@tauri-apps/plugin-deep-link';
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { auth } from './store.svelte';

let installed = false;

export async function installDeepLinkHandler(): Promise<void> {
	if (installed) return;
	installed = true;

	const cold = await getCurrent();
	if (cold && cold.length > 0) {
		await handleCallbackUrl(cold[0]);
	}

	await onOpenUrl(async (urls) => {
		for (const url of urls) {
			await handleCallbackUrl(url);
		}
	});
}

async function handleCallbackUrl(raw: string): Promise<void> {
	let url: URL;
	try {
		url = new URL(raw);
	} catch {
		return;
	}
	if (url.protocol !== 'cortex-console:') return;
	if (url.host !== 'callback' && url.pathname !== '//callback') return;

	const code = url.searchParams.get('code');
	const state = url.searchParams.get('state');
	const error = url.searchParams.get('error');
	if (error) {
		auth.status = 'error';
		auth.error =
			`Authentik error: ${error} ${url.searchParams.get('error_description') ?? ''}`.trim();
		await goto(resolve('/login'));
		return;
	}
	if (!code || !state) return;

	try {
		await auth.completeLogin(code, state);
		await goto(resolve('/'));
	} catch {
		// completeLogin already populated auth.error/status.
		await goto(resolve('/login'));
	}
}
