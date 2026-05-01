<script lang="ts">
	import { auth } from '$lib/auth/store.svelte';

	async function handleLogout() {
		await auth.logout();
	}
</script>

<main class="min-h-screen bg-slate-50 p-8 dark:bg-slate-950">
	<header class="mx-auto flex max-w-4xl items-start justify-between">
		<div>
			<h1 class="text-2xl font-semibold text-slate-900 dark:text-slate-100">Cortex Console</h1>
			{#if auth.claims}
				<p class="mt-1 text-sm text-slate-500">
					Signed in as <strong class="text-slate-700 dark:text-slate-300">
						{auth.claims.name ?? auth.claims.preferred_username ?? auth.claims.email}
					</strong>
					{#if auth.claims.tenant_slug}
						·
						<span
							class="rounded-md bg-slate-200 px-1.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
						>
							{auth.claims.tenant_slug}{auth.claims.tenant_tier
								? ` (${auth.claims.tenant_tier})`
								: ''}
						</span>
					{/if}
				</p>
			{/if}
		</div>
		<button
			type="button"
			onclick={handleLogout}
			class="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900"
		>
			Sign out
		</button>
	</header>

	<section
		class="mx-auto mt-12 max-w-4xl rounded-lg border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900"
	>
		<h2 class="text-lg font-semibold text-slate-900 dark:text-slate-100">Day 1 placeholder</h2>
		<p class="mt-2 text-sm text-slate-500">
			You're authenticated against Authentik. Day 2 wires up CCP runs / files / agents.
		</p>
		{#if auth.claims?.groups?.length}
			<p class="mt-3 text-xs text-slate-400">
				Groups: <code>{auth.claims.groups.join(', ')}</code>
			</p>
		{/if}
	</section>
</main>
