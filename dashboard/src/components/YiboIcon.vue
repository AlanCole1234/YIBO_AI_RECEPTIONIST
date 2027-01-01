<script setup lang="ts">
defineProps<{ name: string }>();
const paths: Record<string,string> = {
  logo: "M3 10v4m4-8v12m5-16v20m5-16v12m4-8v4",
  overview: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  office: "M3 7q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2zM3 10h18M8 3v4m8-4v4M7 14h2m3 0h2m3 0h.2M7 17h2m3 0h2",
  agent: "M3 12v-1a9 9 0 0 1 18 0v5a5 5 0 0 1-5 5h-3M3 11h4v7H5q-2 0-2-2zm18 0h-4v7h3",
  settings: "M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0zm5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z",
  exit: "M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5",
  plus: "M12 5v14M5 12h14", next: "m9 6 6 6-6 6", check: "m5 12 4 4L19 6",
  time: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2",
  call: "M8 3H4q-1 0-1 2a17 17 0 0 0 16 16q2 0 2-1v-4l-5-2-2 2a16 16 0 0 1-6-6l2-2z",
  refresh: "M20 4v6h-6M4 20v-6h6M20 10a8 8 0 0 0-15-2M4 14a8 8 0 0 0 15 2",
};
</script>
<template>
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" :stroke-width="name === 'logo' ? 2.8 : 1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path :d="paths[name]" /></svg>
</template>
