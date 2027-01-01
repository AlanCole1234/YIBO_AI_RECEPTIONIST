<script setup lang="ts">
import YiboIcon from "./YiboIcon.vue";
import SkyArt from "./SkyArt.vue";
import { ref } from "vue";

defineProps<{ busy: boolean; error: string }>();
const emit = defineEmits<{ retryLogout: []; submit: [credentials: { email: string; password: string }] }>();

const email = ref("");
const password = ref("");

function submit(): void {
  emit("submit", { email: email.value.trim(), password: password.value });
}
</script>

<template>
  <main class="auth-shell">
    <section class="auth-card login-panel" aria-labelledby="login-title">
      <div class="brand auth-brand"><span class="brand-mark"><YiboIcon name="logo"/></span><strong>YIBO</strong></div>

      <h1 id="login-title">Welcome back</h1>
      <p>Sign in to manage your appointments and receptionist.</p>
      <div v-if="error === 'LOGOUT_FAILED'" class="alert" role="alert">
        Sign-out could not be verified. Your session may still be active on this device.
        <button type="button" :disabled="busy" @click="emit('retryLogout')">Retry sign out</button>
      </div>
      <p v-else-if="error" class="alert" role="alert">
        {{ error === 'SESSION_EXPIRED' ? 'Your session expired. Sign in again.' : error === 'INVALID_CREDENTIALS' ? 'Email or password is incorrect.' : 'Authentication is unavailable right now.' }}
      </p>
      <form v-if="error !== 'LOGOUT_FAILED'" @submit.prevent="submit">
        <label>Email<input v-model="email" type="email" autocomplete="username" required /></label>
        <label>Password<input v-model="password" type="password" autocomplete="current-password" minlength="12" required /></label>
        <button class="primary" :disabled="busy">{{ busy ? 'Signing in…' : 'Sign in' }}</button>
      </form>
      <small class="auth-note">First time here? Use the account your YIBO administrator set up for your business.</small>
      <SkyArt/>
    </section>
  </main>
</template>
