<script setup lang="ts">
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { pageWindow } from "../lib/paging";

const props = defineProps<{
  page: number;
  pages: number;
  total: number;
  from: number;
  to: number;
}>();

const emit = defineEmits<{ "update:page": [page: number] }>();
const { t } = useI18n();

const compact = computed(() => pageWindow(props.page, props.pages, 5));
const wide = computed(() => pageWindow(props.page, props.pages, 7));

function go(next: number) {
  if (next < 1 || next > props.pages || next === props.page) return;
  emit("update:page", next);
}

function buttonClass(current: boolean) {
  return current
    ? "bg-primary text-on-primary"
    : "text-ink hover:bg-surface-2";
}
</script>

<template>
  <nav
    v-if="pages > 1"
    class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
    :aria-label="t('pager.label')"
  >
    <p class="text-sm tabular-nums text-muted" aria-live="polite">
      {{ t("pager.range", { from, to, total }) }}
    </p>
    <div class="flex items-center justify-between gap-1 sm:justify-end">
      <button
        type="button"
        class="grid h-11 w-11 place-items-center rounded-xl text-ink transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="page <= 1"
        :aria-label="t('pager.prev')"
        @click="go(page - 1)"
      >
        <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m15 18-6-6 6-6" />
        </svg>
      </button>

      <p class="min-w-20 text-center text-sm font-semibold tabular-nums text-ink sm:hidden">
        {{ t("pager.page", { page, pages }) }}
      </p>

      <div class="hidden items-center gap-1 sm:flex lg:hidden">
        <template v-for="(token, index) in compact" :key="`c-${token}-${index}`">
          <span v-if="token === 'gap'" class="px-1 text-muted" aria-hidden="true">…</span>
          <button
            v-else
            type="button"
            class="grid h-11 min-w-11 place-items-center rounded-xl px-2 text-sm font-semibold tabular-nums transition-colors"
            :class="buttonClass(token === page)"
            :aria-label="t('pager.goto', { page: token })"
            :aria-current="token === page ? 'page' : undefined"
            @click="go(token)"
          >
            {{ token }}
          </button>
        </template>
      </div>

      <div class="hidden items-center gap-1 lg:flex">
        <template v-for="(token, index) in wide" :key="`w-${token}-${index}`">
          <span v-if="token === 'gap'" class="px-1 text-muted" aria-hidden="true">…</span>
          <button
            v-else
            type="button"
            class="grid h-11 min-w-11 place-items-center rounded-xl px-2 text-sm font-semibold tabular-nums transition-colors"
            :class="buttonClass(token === page)"
            :aria-label="t('pager.goto', { page: token })"
            :aria-current="token === page ? 'page' : undefined"
            @click="go(token)"
          >
            {{ token }}
          </button>
        </template>
      </div>

      <button
        type="button"
        class="grid h-11 w-11 place-items-center rounded-xl text-ink transition-colors hover:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-40"
        :disabled="page >= pages"
        :aria-label="t('pager.next')"
        @click="go(page + 1)"
      >
        <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m9 18 6-6-6-6" />
        </svg>
      </button>
    </div>
  </nav>
</template>
