<script setup lang="ts">
import { ref, reactive, watch } from "vue";
import type { EditableBusinessConfiguration } from "../../../src/modules/business/index.js";
import { completeStarter, starterForm } from "../services/first-business";
import { useUnsavedChanges } from "../services/unsaved-changes";
import TimezoneSelect from "./TimezoneSelect.vue";

const props = defineProps<{ config: EditableBusinessConfiguration; busy: boolean; error: string; conflict: boolean }>();
const emit = defineEmits<{ save: [value: EditableBusinessConfiguration]; manual: []; reload: [] }>();
const form = reactive(starterForm(props.config)!);
const initial = JSON.stringify(form);
const problem = ref("");
watch(form, () => { problem.value = ""; });
const dirty = () => JSON.stringify(form) !== initial;
useUnsavedChanges(dirty, () => props.busy);
function leave(action: "manual" | "reload") {
  if (dirty() && !window.confirm("Discard your setup edits?")) return;
  if (action === "manual") emit("manual");
  else emit("reload");
}
function submit() {
  problem.value = "";
  try { emit("save", completeStarter(props.config, form, crypto.randomUUID())); }
  catch (error) { problem.value = error instanceof Error ? error.message : "Review the form and try again."; }
}
</script>

<template>
  <form class="first-business" @submit.prevent="submit">
    <h2>Set up your business</h2>
    <p>Start with one service and one team member. You can add more or change individual days later.</p>
    <fieldset :disabled="busy" class="owner-card">
      <legend>1 · Your business</legend>
      <label>Business name<input required v-model="form.name" maxlength="120" autocomplete="organization"></label>
      <div class="pair">
        <label>Street address<input required v-model="form.street" autocomplete="address-line1"></label>
        <label>City<input required v-model="form.city" autocomplete="address-level2"></label>
      </div>
      <TimezoneSelect v-model="form.timezone" />
    </fieldset>
    <fieldset :disabled="busy" class="owner-card">
      <legend>2 · Working hours</legend>
      <div class="days">
        <label v-for="(day, i) in ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']" :key="day">
          <input type="checkbox" v-model="form.days" :value="i">{{ day }}
        </label>
      </div>
      <div class="pair">
        <label>Opens<input type="time" v-model="form.start" required></label>
        <label>Closes<input type="time" v-model="form.end" required></label>
      </div>
    </fieldset>
    <fieldset :disabled="busy" class="owner-card">
      <legend>3 · First appointment type</legend>
      <label>Service name<input v-model="form.service" maxlength="120" required></label>
      <div class="pair">
        <label>Duration in minutes<input v-model.number="form.duration" type="number" min="1" required></label>
        <label>Price ({{ form.currency }})<input v-model="form.price" inputmode="decimal" required></label>
      </div>
      <label>Who provides this service?<input v-model="form.person" maxlength="120" required placeholder="Team member’s name"></label>
      <p>This person will offer the service during the hours above. No staff login will be created.</p>
    </fieldset>
    <p v-if="problem || error" class="alert" role="alert">{{ problem || error }}</p>
    <div class="setup-actions">
      <button v-if="conflict" type="button" @click="leave('reload')" :disabled="busy">Reload latest settings</button>
      <button v-else class="primary" :disabled="busy">{{ busy ? 'Saving…' : 'Save and return to dashboard' }}</button>
      <button type="button" class="text-action" :disabled="busy" @click="leave('manual')">Use full settings</button>
    </div>
  </form>
</template>

<style scoped>
.first-business{max-width:780px;margin:auto;padding-bottom:30px}
.first-business p{color:#456483;line-height:1.5;margin:8px 0}
.first-business fieldset{display:grid;gap:15px;margin:23px 0;padding-top:16px}
legend{color:#154e80;font-weight:650;padding:0 8px}
.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.days{display:flex;flex-wrap:wrap;gap:8px}
.first-business :deep(label){display:grid;gap:6px;min-width:0;font-size:14px;font-weight:600}
.first-business :deep(input:not([type=checkbox])),.first-business :deep(select){width:100%;min-width:0;padding:11px;border-radius:10px;border:1px solid #bdd7ed;background:white;color:#153654;font:inherit}
.first-business .days label{display:flex;align-items:center;padding:10px;background:#eef7ff;border-radius:10px;cursor:pointer}
.days input{accent-color:#146cba;margin:0;width:16px;height:16px}
.first-business :deep(.timezone-picker){display:grid;gap:10px;min-width:0}
.setup-actions{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin-top:18px}
.setup-actions button:not(.primary){background:white;color:#155f99;border:1px solid #c9e3f5;border-radius:12px;padding:12px 16px;font-weight:600}
.days input[type=checkbox]{min-height:0}
.first-business .alert{color:#913243}
@media(max-width:600px){.pair{grid-template-columns:1fr}.first-business fieldset{grid-template-columns:minmax(0,1fr)}}
</style>
