<script setup lang="ts">
import { computed } from "vue";
const props = defineProps<{ modelValue: string }>();
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();
const search = defineModel<string>('search', { default: '' });
const common = ['America/Denver', 'America/Chicago', 'America/New_York', 'America/Los_Angeles', 'America/Phoenix', 'UTC'];
const available = (Intl as typeof Intl & { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf?.('timeZone') ?? [];
const zones = computed(() => [...new Set([props.modelValue, ...common, ...available])].filter(Boolean));
function label(zone: string) {
  if (zone === 'America/Denver') return 'Mountain Time — El Paso (America/Denver)';
  if (zone === 'America/Chicago') return 'Central Time — Chicago (America/Chicago)';
  return zone.replaceAll('_', ' ');
}
const filtered = computed(() => zones.value.filter(zone => zone === props.modelValue || label(zone).toLowerCase().includes(search.value.toLowerCase())));
</script>
<template>
  <div class="timezone-picker">
    <label>Find your time zone<input v-model="search" type="search" placeholder="Search city or time zone" /></label>
    <label>Business time zone<select :value="modelValue" required @change="emit('update:modelValue', ($event.target as HTMLSelectElement).value)"><option v-for="zone in filtered" :key="zone" :value="zone">{{ label(zone) }}</option></select></label>
    <p class="help">Calls and bookings use this time zone. Daylight saving is automatic. Changing it does not move existing appointments.</p>
  </div>
</template>
