<script lang="ts">
	import { auth } from '$lib/auth/store.svelte';

	async function handleLogin() {
		await auth.login();
	}
</script>

<main class="grid h-screen place-items-center bg-slate-50 dark:bg-slate-950">
	<div class="w-full max-w-sm space-y-6 p-8 text-center">
		<header class="space-y-2">
			<h1 class="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
				Cortex Console
			</h1>
			<p class="text-sm text-slate-500 dark:text-slate-400">
				Sign in with your YEAST Group account.
			</p>
		</header>

		<button
			type="button"
			onclick={handleLogin}
			disabled={auth.status === 'authenticating'}
			class="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800 focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
		>
			{auth.status === 'authenticating' ? 'Opening browser…' : 'Continue with Authentik'}
		</button>

		{#if auth.error}
			<p
				class="rounded-md bg-red-50 px-3 py-2 text-left text-xs text-red-700 dark:bg-red-950 dark:text-red-300"
			>
				{auth.error}
			</p>
		{/if}

		<p class="text-xs text-slate-400">
			Cortex Console talks to <code>auth.yeast-group.cz</code>. Access is restricted to
			<code>yeast-group</code> members.
		</p>
	</div>
</main>
