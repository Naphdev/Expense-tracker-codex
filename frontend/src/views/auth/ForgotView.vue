<script setup lang="ts">
import { ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import AuthLayout from "../../components/AuthLayout.vue";

const { t } = useI18n();
const router = useRouter();
const email = ref("");
function continueToReset() {
  if (!email.value.trim()) return;
  void router.push({ path: "/reset", query: { email: email.value.trim() } });
}
</script>

<template>
  <AuthLayout>
    <section class="mx-auto w-full max-w-md space-y-5">
      <div>
        <p class="text-xs font-bold uppercase tracking-[0.18em] text-primary">Account recovery</p>
        <h1 class="mt-2 text-3xl font-bold text-ink">{{ t("auth.forgot") }}</h1>
        <p class="mt-3 text-sm leading-6 text-muted">{{ t("auth.recoveryHelp") }}</p>
      </div>
      <form class="space-y-4" @submit.prevent="continueToReset">
        <label class="grid gap-2">
          <span class="label">{{ t("auth.email") }}</span>
          <input v-model="email" class="field" type="email" autocomplete="email" required :placeholder="t('auth.email')" />
        </label>
        <button class="btn-primary min-h-12 w-full" type="submit">{{ t("auth.continueRecovery") }}</button>
      </form>
      <RouterLink to="/login" class="block text-center text-sm font-semibold text-primary">{{ t("auth.backToLogin") }}</RouterLink>
    </section>
  </AuthLayout>
</template>
