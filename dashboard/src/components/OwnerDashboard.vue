<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { api, type Business, type GoogleCalendarStatus, type Readiness, type AppointmentCalendarEntry } from "../services/api";
import { calendarDay, calendarRange } from "../services/appointment-calendar";
import { ownerSteps } from "../services/owner-setup";
import YiboIcon from "./YiboIcon.vue";
import SkyArt from "./SkyArt.vue";

const props = defineProps<{ business: Business; calendar?: GoogleCalendarStatus; readiness?: Readiness; admin: boolean; readOnly: boolean }>();
const emit = defineEmits<{
  go: [section: "availability" | "office" | "agent" | "settings" | "catalog" | "calendars" | "advanced"];
  preview: []; refresh: [];
}>();
const steps = computed(() => ownerSteps(props.business, props.calendar, props.readiness));
const starting = computed(() => !props.business.openingHours.length && !props.business.employees.length);
const done = computed(() => steps.value.filter(step => step.done).length);
const today = ref(new Date());
const appointments = ref<AppointmentCalendarEntry[]>();
const calls = ref<{ createdAt: string; state: string }[]>();
const loading = ref(false);
const zone = computed(() => props.business.timezone);
function display(value: string | Date, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-US", { timeZone: zone.value, ...options }).format(new Date(value));
}
const time = (value: string) => display(value, { hour: "numeric", minute: "2-digit" });
const callStates: Record<string,string> = { COMPLETED: "Completed", FAILED: "Failed", TRANSFERRED: "Transferred", TRANSFERRING: "Transferring", RINGING: "Ringing", IN_CONVERSATION: "In progress", AI_CONNECTING: "Connecting", ANSWERED: "Answered" };
async function load(refresh = false) {
  if (loading.value) return;
  loading.value = true;
  today.value = new Date();
  if (refresh) emit("refresh");
  const schedule = async () => {
    const { locations } = await api.appointmentLocations();
    const location = locations.find(l => l.id === "default") ?? locations[0];
    if (!location || location.timezone !== zone.value) throw Error("Check location");
    const range = calendarRange(calendarDay(today.value, zone.value), "day", zone.value);
    const result = await api.appointmentCalendar(location.id, range);
    appointments.value = result.appointments.filter(a => a.status !== "CANCELLED")
      .sort((a,b) => Date.parse(a.startAt) - Date.parse(b.startAt));
  };
  await Promise.all([
    schedule().catch(() => { appointments.value = undefined; }),
    props.admin && api.recentCalls().then(data => { calls.value = data.calls; }).catch(() => { calls.value = undefined; }),
  ]);
  loading.value = false;
}
onMounted(() => load());
</script>

<template>
  <section class="owner-home">
    <div class="owner-head">
      <div><p>{{ business.name }}</p><h1>Dashboard</h1></div>
      <div class="owner-actions">
        <button class="ghost" aria-label="Refresh dashboard" title="Refresh dashboard" :disabled="loading" @click="load(true)"><YiboIcon name="refresh"/></button>
        <button v-if="!readOnly" class="primary" @click="emit('go','availability')"><YiboIcon name="plus"/>Book appointment</button>
      </div>
    </div>
    <div v-if="admin" class="welcome-strip">
      <SkyArt/>
      <div>
        <div class="owner-kicker"><YiboIcon name="logo"/> AI receptionist</div>
        <template v-if="starting">
          <h2>Welcome to YIBO</h2>
          <p>Tell us when you’re open and who takes appointments.</p>
          <button class="primary" @click="emit('go','settings')">Set up my business</button>
        </template>
        <template v-else>
        <h2>{{ readiness?.ready ? 'Ready for a test call' : 'Set up your receptionist' }}</h2>
        <p>{{ readiness?.ready ? 'Check your greeting and try an appointment request.' : 'Choose how YIBO welcomes callers and books appointments.' }}</p>
        <button class="primary" @click="emit('preview')"><YiboIcon name="agent"/>Test receptionist</button>
        <button class="text-action" @click="emit('go','agent')">Edit greeting <YiboIcon name="next"/></button>
        </template>
      </div>
    </div>
    <div class="owner-grid" :class="{staff:!admin}">
      <article class="owner-card schedule-card">
        <div class="card-title"><h2>Today’s schedule</h2><button @click="emit('go','office')">View calendar <YiboIcon name="next"/></button></div>
        <p>{{ display(today,{weekday:"long",month:"long",day:"numeric"}) }} · {{ zone.replaceAll('_',' ') }}</p>
        <p v-if="loading" role="status">Loading appointments…</p>
        <p v-else-if="!appointments" role="alert">Schedule unavailable. <button @click="load(true)">Try again</button></p>
        <div v-else-if="!appointments.length" class="blank-schedule">
          <YiboIcon name="office"/><strong>No appointments today</strong>
          <p>Your bookings for today will appear here.</p>
        </div>
        <div v-for="item in appointments?.slice(0,5)" v-else :key="item.id" class="owner-row">
          <b>{{ time(item.startAt) }}</b><div><strong>{{ item.serviceNameSnapshot }}</strong>
          <small>{{ item.professionalName }}{{ item.status !== 'CONFIRMED' ? ' · Needs review' : '' }}</small></div>
        </div>
        <button v-if="appointments && appointments.length > 5" @click="emit('go','office')">View all {{ appointments.length }} appointments</button>
      </article>
      <article v-if="admin" class="owner-card setup-card">
        <div class="card-title"><h2>Setup checklist</h2><span v-if="readiness">{{ done }} of {{ steps.length }}</span></div>
        <progress v-if="readiness" :value="done" :max="steps.length" aria-label="Setup progress"></progress>
        <p v-else>Setup status unavailable. <button @click="load(true)">Retry</button></p>
        <button v-for="step in steps" :key="step.target" class="owner-row setup-link" @click="emit('go',step.target)">
          <span class="step-circle" :class="{checked:step.done}" :aria-label="step.done?'Configured':'Review'"><YiboIcon v-if="step.done" name="check"/></span>
          <span><strong>{{ step.title }}</strong><small>{{ step.detail }}</small></span><YiboIcon name="next"/>
        </button>
        <button class="setup-status" @click="emit('go','advanced')">{{ readiness?.ready ? 'View system checks' : 'Review remaining setup' }} <YiboIcon name="next"/></button>
      </article>
      <article v-if="admin" class="owner-card call-card">
        <div class="card-title"><h2>Recent calls</h2><YiboIcon name="call"/></div>
        <p v-if="loading">Loading calls…</p>
        <p v-else-if="!calls">Call history unavailable. <button @click="load(true)">Try again</button></p>
        <p v-else-if="!calls.length">Calls will appear here when someone phones your business.</p>
        <div v-else v-for="(call,i) in calls" :key="i" class="owner-row"><span>{{ display(call.createdAt,{month:'short',day:'numeric'}) }} · {{ time(call.createdAt) }}</span><strong>{{ callStates[call.state] ?? 'Unknown' }}</strong></div>
      </article>
      <article class="owner-card">
        <div class="card-title"><h2>Services</h2><button v-if="admin" @click="emit('go','catalog')">Manage <YiboIcon name="next"/></button></div>
        <div v-for="service in business.services" :key="service.id" class="owner-row"><strong>{{ service.name }}</strong><span>{{ service.durationMinutes }} min</span></div>
      </article>
      <article class="owner-card">
        <div class="card-title"><h2>Business hours</h2><button v-if="admin" @click="emit('go','settings')">Edit <YiboIcon name="next"/></button></div>
        <div v-for="(hours,i) in business.openingHours" :key="i" class="owner-row"><strong>{{ ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][hours.dayOfWeek] }}</strong><span>{{ hours.startTime }} – {{ hours.endTime }}</span></div>
      </article>
    </div>
  </section>
</template>
