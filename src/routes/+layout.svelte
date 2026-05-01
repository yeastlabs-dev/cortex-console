<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { auth } from '$lib/auth/store.svelte';
	import { installDeepLinkHandler } from '$lib/auth/deeplink';

	let { children } = $props();

	let bootstrapped = $state(false);

	onMount(async () => {
		await auth.hydrate();
		await installDeepLinkHandler();
		bootstrapped = true;

		// Route guard: anything outside /login + /auth/* needs an authenticated session.
		const path = page.url.pathname;
		const isPublic = path.startsWith('/login') || path.startsWith('/auth/');
		if (!isPublic && !auth.isAuthenticated) {
			await goto(resolve('/login'));
		}
	});

	$effect(() => {
		if (!bootstrapped) return;
		const path = page.url.pathname;
		const isPublic = path.startsWith('/login') || path.startsWith('/auth/');
		if (!isPublic && !auth.isAuthenticated) {
			goto(resolve('/login'));
		}
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Cortex Console</title>
</svelte:head>

{#if !bootstrapped}
	<div class="grid h-screen place-items-center text-sm text-slate-500">Loading…</div>
{:else}
	{@render children()}
{/if}
