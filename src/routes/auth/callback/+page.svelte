<script lang="ts">
	import { resolve } from '$app/paths';
	import { auth } from '$lib/auth/store.svelte';
</script>

<!--
  This page exists primarily so that the SvelteKit prerenderer emits the
  /auth/callback HTML — it's the SPA target the deep-link handler navigates
  to in some edge cases (the actual code/state handling lives in
  $lib/auth/deeplink.ts and is wired up in the root +layout.svelte).
-->
<main class="grid h-screen place-items-center bg-slate-50 dark:bg-slate-950">
	<div class="text-center text-sm text-slate-500">
		{#if auth.status === 'error'}
			<p class="text-red-600">{auth.error}</p>
			<a href={resolve('/login')} class="mt-4 inline-block underline">Try again</a>
		{:else}
			Completing sign-in…
		{/if}
	</div>
</main>
