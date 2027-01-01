<script setup lang="ts">
import OwnerDashboard from "./components/OwnerDashboard.vue";
import YiboIcon from "./components/YiboIcon.vue";
import { watch, computed, provide, nextTick, onMounted, onUnmounted, ref } from "vue";
import { api, ApiError, type Appointment, type Business, type Customer, type GoogleCalendarStatus, type Readiness } from "./services/api";
import { createAdminSession } from "./services/admin-session";
import { messages, type MessageKey } from "./i18n";
import AgentConfigurationPanel from "./components/AgentConfigurationPanel.vue";
import AgentVoiceLab from "./components/AgentVoiceLab.vue";
import AdminLogin from "./components/AdminLogin.vue";
import LocationSettings from "./components/LocationSettings.vue";
import AppointmentCalendar from "./components/AppointmentCalendar.vue";
import CalendarSettings from "./components/CalendarSettings.vue";
import CatalogSettings from "./components/CatalogSettings.vue";
import AvailabilitySearch from "./components/AvailabilitySearch.vue";
import OfficeWorkspace from "./components/OfficeWorkspace.vue";
import CustomerDirectory from "./components/CustomerDirectory.vue";
import AvailabilityBoard from "./components/AvailabilityBoard.vue";

import { createUnsavedChanges, unsavedChangesKey } from "./services/unsaved-changes";
const leaveGuard = createUnsavedChanges(message => window.confirm(message), message => window.alert(message));
provide(unsavedChangesKey, leaveGuard);

type Section = "office" | "overview" | "agent" | "customers" | "availability" | "team-availability" | "appointments" | "settings" | "catalog" | "calendars" | "advanced";
const section = ref<Section>("overview");
const adminSession = createAdminSession();
const auth = adminSession.state;
const readOnly = computed(() => auth.principal?.roles.includes("read_only") ?? false);
const previewVisible = ref(false);
async function showVoicePreview(): Promise<void> {
  previewVisible.value = true;
  await nextTick();
  document.getElementById("voice-lab-title")?.closest("section")?.scrollIntoView({ block: "start" });
}
const business = ref<Business>();
const apiOnline = ref(false);
const googleCalendar = ref<GoogleCalendarStatus>();
const readiness = ref<Readiness>();
const globalError = ref("");
const busy = ref(false);
const customer = ref<Customer>();
const pickingCustomer = ref(false);
watch(section, () => { pickingCustomer.value = false; });
async function togglePicker(open: boolean, selected?: Customer) {
  if (selected) customer.value = selected;
  pickingCustomer.value = open;
  await nextTick();
  if (open) window.scrollTo(0, 0);
  else document.querySelector(".availability-search .selection")?.scrollIntoView({ block: "center" });
}
const createdAppointment = ref<Appointment>();
const settingsLocationId = ref("");
leaveGuard.register({ dirty: () => false, busy: () => busy.value });

// The dashboard is intentionally English even if an older business profile has a Spanish locale.
const locale = computed(() => "en-US" as const);
const copy = computed(() => messages[locale.value]);
const groups: Array<{ id: Section; label: string; sections: Section[] }> = [
  { id: "overview", label: "Dashboard", sections: ["overview"] },
  { id: "office", label: "Calendar", sections: ["office", "appointments", "availability", "team-availability"] },
  { id: "agent", label: "AI Receptionist", sections: ["agent"] },
  { id: "settings", label: "Settings", sections: ["settings", "catalog", "calendars", "customers", "advanced"] },
];
const activeGroup = computed(() => groups.find(group => group.sections.includes(section.value))!);
const navItems = computed(() => groups.filter(group => group.sections.some(canAccessSection)));
const sectionLabels: Partial<Record<Section, string>> = {
  office: "Schedule", appointments: "Appointments", availability: "Book appointment", "team-availability": "Team availability",
  settings: "Business", catalog: "Services & team", calendars: "Google Calendar", customers: "Customers", advanced: "Advanced Settings",
};
const subnav = computed(() => activeGroup.value.sections.filter(candidate => candidate !== "advanced" && canAccessSection(candidate)));
function chooseGroup(id: Section) {
  const group = groups.find(group => group.id === id)!;
  const target = group.sections.find(canAccessSection);
  if (target) chooseSection(target);
}
const t = (key: MessageKey): string => copy.value[key];

onMounted(async () => {
  window.addEventListener("beforeunload", leaveGuard.beforeUnload);
  await adminSession.restore();
  if (auth.phase === "authenticated") await openWorkspace();
});

onUnmounted(() => { adminSession.dispose(); window.removeEventListener("beforeunload", leaveGuard.beforeUnload); });

let requestId = 0;
watch(() => auth.phase, phase => {
  if (phase === "authenticated") return;
  requestId++;
  section.value = "overview";
  business.value = customer.value = createdAppointment.value = readiness.value = googleCalendar.value = undefined;
  previewVisible.value = apiOnline.value = false;
  settingsLocationId.value = globalError.value = "";
}, { flush: "sync" });

async function loadWorkspace(): Promise<void> {
  const request = ++requestId;
  const admin = adminSession.can("tenant_admin");
  globalError.value = "";
  const [health, profile, calendar, status] = await Promise.allSettled([
    api.health(), api.business(), admin ? api.googleCalendarStatus() : undefined, admin ? api.readiness() : undefined,
  ]);
  if (request !== requestId || auth.phase !== "authenticated") return;
  apiOnline.value = health.status === "fulfilled" && health.value.status === "ok";
  if (profile.status === "fulfilled") business.value = profile.value;
  else globalError.value = "Business details could not be loaded. Please try again.";
  googleCalendar.value = calendar.status === "fulfilled" ? calendar.value : undefined;
  readiness.value = status.status === "fulfilled" ? status.value : undefined;
}

async function openWorkspace() {
  const url = new URL(window.location.href);
  const outcome = url.searchParams.get("calendar");
  const returned = outcome === "connected" || outcome === "failed";
  if (returned) {
    url.searchParams.delete("calendar");
    window.history.replaceState(window.history.state, "", url);
    if (adminSession.can("tenant_admin")) chooseSection("calendars");
  }
  await loadWorkspace();
  if (returned && section.value === "calendars" && (outcome === "failed" || !googleCalendar.value?.connected)) {
    globalError.value = "YIBO couldn’t verify the Google connection. Check the account and try again.";
  }
}

async function login(credentials: { email: string; password: string }): Promise<void> {
  if (await adminSession.login(credentials)) await openWorkspace();
}

async function logout(): Promise<void> {
  if (!leaveGuard.allowLeave()) return;
  await adminSession.logout();
}

function canAccessSection(candidate: Section): boolean {
  return !["agent", "settings", "catalog", "calendars", "advanced"].includes(candidate) || adminSession.can("tenant_admin");
}

function chooseSection(value: Section, locationId = ""): void {
  if (value === section.value || !canAccessSection(value) || !leaveGuard.allowLeave()) return;
  if (value === "settings") settingsLocationId.value = locationId;
  previewVisible.value = false;
  section.value = value;
  window.scrollTo(0, 0);
  globalError.value = "";
}

async function testReceptionist() {
  chooseSection("agent");
  if (section.value === "agent") await showVoicePreview();
}

async function connectGoogleCalendar(): Promise<void> {
  if (!leaveGuard.allowLeave()) return;
  let destination: string | undefined;
  await run(async () => { destination = (await api.googleCalendarConnect(window.location.origin)).url; });
  // Finish the request before beforeunload checks the busy/unsaved-change guard.
  if (destination) {
    try { window.location.assign(destination); } catch (error) { globalError.value = messageFor(error); }
  }
}

function selectDirectoryCustomer(value: Customer): void { customer.value = value; }
function availabilityBooked(value: Appointment): void { createdAppointment.value = value; section.value = "appointments"; }

async function businessStarted() {
  await nextTick();
  chooseSection("overview");
  await loadWorkspace();
}

async function locationSettingsSaved(): Promise<void> {
  await loadWorkspace();
}

async function run(action: () => Promise<void>): Promise<void> {
  busy.value = true;
  globalError.value = "";
  try { await action(); } catch (error) { globalError.value = messageFor(error); } finally { busy.value = false; }
}

function messageFor(error: unknown): string {
  if (error instanceof ApiError) return `${t("operationFailed")} (${error.code}).`;
  return t("apiConnectionFailed");
}

</script>

<template>
  <main v-if="auth.phase === 'loading'" class="auth-shell" aria-live="polite">
    <section class="auth-card auth-loading"><span class="brand-mark"><YiboIcon name="logo"/></span><h1>Opening your workspace…</h1></section>
  </main>
  <AdminLogin v-else-if="auth.phase === 'anonymous'" :busy="auth.busy" :error="auth.error" @submit="login" @retry-logout="logout" />
  <div v-else class="shell">
    <aside class="sidebar">
      <div class="brand"><span class="brand-mark"><YiboIcon name="logo"/></span><div><strong>YIBO</strong></div></div>
      <nav aria-label="Main navigation">
        <button v-for="item in navItems"
          :key="item.id" :class="{ active: activeGroup.id === item.id }" :aria-current="activeGroup.id === item.id ? 'page' : undefined" @click="chooseGroup(item.id)">
          <YiboIcon :name="item.id"/>{{ item.label }}
        </button>
      </nav>
      <div class="sidebar-account">
        <div><strong>{{ adminSession.can('tenant_admin') ? 'Business workspace' : 'Team workspace' }}</strong><small>{{ business?.name }}</small></div>
        <button type="button" :disabled="auth.busy" @click="logout"><YiboIcon name="exit"/> Sign out</button>
      </div>
      <div class="sidebar-status"><span :class="['status-dot', { online: apiOnline }]"></span>{{ apiOnline ? 'Workspace online' : 'Connection unavailable' }}</div>
    </aside>

    <main>
      <nav v-if="subnav.length > 1" class="workspace-tabs" :aria-label="`${activeGroup.label} sections`">
        <button v-for="candidate in subnav" :key="candidate" :class="{ active: section === candidate }" :aria-current="section === candidate ? 'page' : undefined" @click="chooseSection(candidate)">{{ sectionLabels[candidate] }}</button>
        <button v-if="activeGroup.id === 'settings' && adminSession.can('tenant_admin')" :class="{ active: section === 'advanced' }" @click="chooseSection('advanced')">Advanced Settings</button>
      </nav>
      <header v-if="['appointments', 'availability'].includes(section)"><div><p class="eyebrow">Your workspace</p><h1>{{ business?.name ?? 'Your business' }}</h1></div></header>
      <div v-if="section !== 'overview' && adminSession.can('tenant_admin') && !readiness?.ready && ['settings','catalog','agent','calendars'].includes(section)" class="setup-return">
        <button type="button" @click="chooseSection('overview')">← Back to setup checklist</button>
      </div>
      <p v-if="globalError" class="alert" role="alert">{{ globalError }} <button v-if="!business" @click="loadWorkspace">Retry</button></p>

      <section v-if="section === 'office'" class="view office-view"><OfficeWorkspace :read-only="readOnly" /></section>

      <template v-else-if="section === 'overview'">
        <OwnerDashboard v-if="business" :business="business" :admin="adminSession.can('tenant_admin')" :read-only="readOnly"
          :readiness="readiness" :calendar="googleCalendar" @go="chooseSection" @preview="testReceptionist" @refresh="loadWorkspace" />
        <p v-else-if="!globalError" role="status">Loading your dashboard…</p>
      </template>

      <section v-else-if="section === 'agent' || section === 'advanced'" class="view agent-view">
        <AgentVoiceLab v-if="previewVisible" :expected-tenant-id="auth.principal?.tenantId" />
          <article v-if="readiness && section === 'advanced'" class="home-calendar"><div><p class="eyebrow">Go-live readiness</p><h3>{{ readiness.ready ? 'Ready for pilot checks' : 'Setup required' }}</h3><p v-if="readiness.blockers.length">{{ readiness.blockers.join(' · ') }}</p><p v-else>Core providers and location relationships are configured.</p><ul><li v-for="item in readiness.locations" :key="item.id">{{ item.name }}: {{ item.ready ? 'Ready' : item.issues.join(', ') }}</li></ul></div><span :class="['pill', { success: readiness.ready }]">{{ readiness.ready ? 'Ready' : 'Needs setup' }}</span></article>
        <AgentConfigurationPanel :key="section" :advanced="section === 'advanced'" :locale="locale" @preview="showVoicePreview" />
      </section>

      <section v-else-if="section === 'customers'" class="view">
        <CustomerDirectory :read-only="readOnly" :timezone="business?.timezone" @selected="selectDirectoryCustomer" />
      </section>

      <section v-else-if="section === 'availability'" class="view">
        <template v-if="pickingCustomer">
          <button type="button" class="primary" @click="togglePicker(false)">Back to appointment</button>
          <CustomerDirectory picking :timezone="business?.timezone" @selected="togglePicker(false, $event)" />
        </template>
        <AvailabilitySearch v-show="!pickingCustomer" :customer="customer" :read-only="readOnly" :can-manage-settings="adminSession.can('tenant_admin')" @booked="availabilityBooked" @customer-needed="togglePicker(true)" @settings="locationId => chooseSection('settings', locationId)" />
      </section>

      <section v-else-if="section === 'team-availability'" class="view">
        <AvailabilityBoard :customer="customer" :read-only="readOnly" @booked="availabilityBooked" />
      </section>

      <section v-else-if="section === 'appointments'" class="view">
        <AppointmentCalendar :read-only="readOnly" :customer="customer" :initial-appointment="createdAppointment" @customer-selected="customer = $event" />
      </section>

      <section v-else-if="section === 'calendars'" class="view">
        <div class="owner-card connect-card">
          <h2>Google Calendar</h2>
          <p v-if="!googleCalendar">Connection status unavailable. <button @click="loadWorkspace">Retry</button></p>
          <p v-else-if="googleCalendar.connected">Google account connected. Choose where to save appointments below.</p>
          <p v-else-if="googleCalendar.configured">Sign in with the Google account that manages your appointment calendar.</p>
          <p v-else>Google connection is unavailable in this workspace. Ask your YIBO administrator to enable it.</p>
          <button v-if="googleCalendar?.configured" class="primary" :disabled="busy" @click="connectGoogleCalendar">{{ googleCalendar.connected ? 'Reconnect Google Calendar' : 'Connect Google Calendar' }}</button>
        </div>
        <CalendarSettings @saved="locationSettingsSaved" />
      </section>

      <section v-else-if="section === 'catalog'" class="view">
        <CatalogSettings @saved="locationSettingsSaved" />
      </section>

      <section v-else-if="section === 'settings'" class="view">
        <LocationSettings @started="businessStarted" :initial-location-id="settingsLocationId" @saved="locationSettingsSaved" />
      </section>
    </main>
  </div>
</template>
