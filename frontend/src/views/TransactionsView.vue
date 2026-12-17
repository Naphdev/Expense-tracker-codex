<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import { useI18n } from "vue-i18n";
import ListPager from "../components/ListPager.vue";
import PageHeader from "../components/PageHeader.vue";
import { usePageSize } from "../composables/useClientPage";
import { api } from "../lib/api";
import { paginate } from "../lib/paging";
import type { LocalTransaction } from "../lib/offlineDb";
import { formatDate, formatTHB } from "../lib/money";
import { useSyncStore } from "../stores/sync";
import { useAuthStore } from "../stores/auth";

const { t, locale } = useI18n();
const sync = useSyncStore();
const auth = useAuthStore();
const items = ref<LocalTransaction[]>([]);
const offlineItems = ref<LocalTransaction[]>([]);
const { pageSize } = usePageSize("rows");
const pages = ref(1);
const total = ref(0);
const rangeFrom = ref(0);
const rangeTo = ref(0);
const listAnchor = ref<HTMLElement | null>(null);
const expenseCats = [
  "food", "transportation", "shopping", "housing", "utilities",
  "entertainment", "healthcare", "education", "subscription", "other",
];
const sorts = ["date_desc", "date_asc", "amount_desc", "amount_asc"];
const types = ["", "income", "expense", "transfer"];

function filterKey() {
  return `tx-filters:${auth.user?.id ?? "local"}`;
}

function savedFilters() {
  const blank = { search: "", type: "", category: "", sort: "date_desc", startDate: "", endDate: "", page: 1 };
  try {
    const data = JSON.parse(sessionStorage.getItem(filterKey()) ?? "") as Record<string, unknown>;
    return {
      search: typeof data.search === "string" ? data.search : "",
      type: types.includes(String(data.type)) ? String(data.type) : "",
      category: expenseCats.includes(String(data.category)) ? String(data.category) : "",
      sort: sorts.includes(String(data.sort)) ? String(data.sort) : "date_desc",
      startDate: typeof data.startDate === "string" ? data.startDate : "",
      endDate: typeof data.endDate === "string" ? data.endDate : "",
      page: Number.isInteger(data.page) && Number(data.page) > 0 ? Number(data.page) : 1,
    };
  } catch {
    return blank;
  }
}

const saved = savedFilters();
const page = ref(saved.page);
const search = ref(saved.search);
const type = ref(saved.type);
const category = ref(saved.category);
const sort = ref(saved.sort);
const startDate = ref(saved.startDate);
const endDate = ref(saved.endDate);
const loading = ref(true);
const error = ref("");

function show(list: LocalTransaction[], pageInfo: { pages: number; total: number; from: number; to: number }) {
  items.value = list;
  pages.value = pageInfo.pages;
  total.value = pageInfo.total;
  rangeFrom.value = pageInfo.from;
  rangeTo.value = pageInfo.to;
}

let requestId = 0;

async function load() {
  const current = ++requestId;
  if (!items.value.length) loading.value = true;
  error.value = "";
  try {
    if (auth.isOfflineSession) {
      if (!offlineItems.value.length) offlineItems.value = auth.offlineSnapshot?.transactions ?? [];
      let filtered = [...offlineItems.value];
      const query = search.value.trim().toLocaleLowerCase();
      if (query) filtered = filtered.filter((item) => `${item.title} ${item.description ?? ""} ${item.category}`.toLocaleLowerCase().includes(query));
      if (type.value) filtered = filtered.filter((item) => item.type === type.value);
      if (category.value) filtered = filtered.filter((item) => item.category === category.value);
      if (startDate.value) filtered = filtered.filter((item) => item.date >= startDate.value);
      if (endDate.value) filtered = filtered.filter((item) => item.date <= endDate.value);
      filtered.sort((a, b) => sort.value.startsWith("amount")
        ? (sort.value.endsWith("asc") ? 1 : -1) * (a.amount - b.amount)
        : (sort.value.endsWith("asc") ? 1 : -1) * a.date.localeCompare(b.date));
      const view = paginate(filtered, page.value, pageSize.value);
      if (current !== requestId) return;
      if (view.page !== page.value) {
        page.value = view.page;
        return;
      }
      show(view.items, view);
    } else if (sync.online) {
      const res = await api.get("/transactions", {
        params: {
          search: search.value || undefined,
          type: type.value || undefined,
          category: category.value || undefined,
          sort: sort.value,
          startDate: startDate.value || undefined,
          endDate: endDate.value || undefined,
          page: page.value,
          limit: pageSize.value,
        },
      });
      const data = res.data.data as { items: LocalTransaction[]; page: number; pages: number; total: number; limit: number };
      if (current !== requestId) return;
      if (data.pages > 0 && page.value > data.pages) {
        page.value = data.pages;
        return;
      }
      const size = data.limit || pageSize.value;
      const start = data.total === 0 ? 0 : (data.page - 1) * size;
      show(data.items, {
        pages: Math.max(data.pages, 1),
        total: data.total,
        from: data.total === 0 ? 0 : start + 1,
        to: Math.min(start + data.items.length, data.total),
      });
    } else {
      error.value = t("offline.unlockRequired");
    }
  } catch {
    error.value = auth.isOfflineSession ? t("common.error") : t("offline.unlockRequired");
  } finally {
    if (current === requestId) loading.value = false;
  }
}

function persistFilters() {
  sessionStorage.setItem(filterKey(), JSON.stringify({
    search: search.value,
    type: type.value,
    category: category.value,
    sort: sort.value,
    startDate: startDate.value,
    endDate: endDate.value,
    page: page.value,
  }));
}

function applyFilters() {
  if (page.value !== 1) page.value = 1;
  else void load();
}

function resetFilters() {
  search.value = "";
  type.value = "";
  category.value = "";
  sort.value = "date_desc";
  startDate.value = "";
  endDate.value = "";
  applyFilters();
}

async function goTo(next: number) {
  page.value = next;
  await nextTick();
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  listAnchor.value?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
}

onMounted(load);
watch([search, type, category, sort, startDate, endDate, page], persistFilters);
watch(page, () => void load());
watch(pageSize, () => {
  if (page.value !== 1) page.value = 1;
  else void load();
});
watch(() => auth.isOfflineSession, (isOffline) => {
  if (isOffline) offlineItems.value = auth.offlineSnapshot?.transactions ?? [];
  void load();
});
</script>
<template>
  <section class="space-y-6">
    <PageHeader
      eyebrow="Personal finance / Activity"
      :title="t('nav.transactions')"
      subtitle="Search and filter all of your money movements."
    >
      <template #actions>
        <RouterLink v-if="!auth.isOfflineSession" to="/transactions/import" class="btn-ghost min-h-11">{{ t("import.title") }}</RouterLink>
      </template>
    </PageHeader>

    <div class="card space-y-3 p-4 sm:p-5">
      <input
        v-model="search"
        class="field"
        :placeholder="t('tx.search')"
        :aria-label="t('tx.search')"
        @change="applyFilters"
      />
      <div class="grid gap-2 sm:grid-cols-2">
        <select v-model="type" class="field" :aria-label="t('tx.all') + ' ' + t('tx.income') + '/' + t('tx.expense')" @change="applyFilters">
          <option value="">
            {{ t("tx.all") }} · {{ t("tx.income") }}/{{ t("tx.expense") }}
          </option>
          <option value="income">{{ t("tx.income") }}</option>
          <option value="expense">{{ t("tx.expense") }}</option>
          <option value="transfer">{{ t("tx.transfer") }}</option>
        </select>
        <select v-model="sort" class="field" :aria-label="t('tx.sort')" @change="applyFilters">
          <option value="date_desc">{{ t("tx.newest") }}</option>
          <option value="date_asc">{{ t("tx.oldest") }}</option>
          <option value="amount_desc">{{ t("tx.amountHigh") }}</option>
          <option value="amount_asc">{{ t("tx.amountLow") }}</option>
        </select>
      </div>
      <div class="grid gap-2 sm:grid-cols-3">
        <select v-model="category" class="field" :aria-label="t('tx.category')" @change="applyFilters">
          <option value="">{{ t("tx.category") }}</option>
          <option v-for="cat in expenseCats" :key="cat" :value="cat">
            {{ t("cats." + cat) }}
          </option>
        </select>
        <input v-model="startDate" type="date" class="field" :aria-label="locale === 'th' ? 'วันที่เริ่มต้น' : 'Start date'" @change="applyFilters" />
        <input v-model="endDate" type="date" class="field" :aria-label="locale === 'th' ? 'วันที่สิ้นสุด' : 'End date'" @change="applyFilters" />
      </div>
      <div class="flex justify-end">
        <button type="button" class="btn-ghost min-h-11 w-full sm:w-auto" @click="resetFilters">{{ t("tx.reset") }}</button>
      </div>
    </div>

    <div v-if="loading" class="space-y-2">
      <div
        v-for="n in pageSize"
        :key="n"
        class="h-[68px] animate-pulse rounded-2xl bg-surface"
      />
    </div>

    <div v-else-if="error" class="card p-4 text-sm text-danger">
      {{ error }}
      <button class="font-semibold underline" @click="load">
        {{ t("common.retry") }}
      </button>
    </div>

    <div v-else-if="!items.length" class="card">
      <div class="empty">{{ t("tx.empty") }}</div>
    </div>

    <ul v-else ref="listAnchor" class="scroll-mt-24 space-y-2">
      <li v-for="item in items" :key="item.id">
        <component
          :is="auth.isOfflineSession ? 'article' : RouterLink"
          :to="auth.isOfflineSession ? undefined : `/transactions/${item.id}`"
          class="card flex items-center justify-between gap-3 px-5 py-4"
        >
          <div class="flex min-w-0 items-center gap-3">
            <div
              class="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
              :class="
                item.type === 'income'
                  ? 'bg-success-soft text-success'
                  : item.type === 'expense'
                    ? 'bg-danger-soft text-danger'
                    : 'bg-surface-2 text-muted'
              "
            >
              <svg
                viewBox="0 0 24 24"
                class="h-5 w-5"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path v-if="item.type === 'income'" d="M12 19V5m-7 7 7-7 7 7" />
                <path
                  v-else-if="item.type === 'expense'"
                  d="M12 5v14m7-7-7 7-7-7"
                />
                <path v-else d="M4 12h16m-4-4 4 4-4 4" />
              </svg>
            </div>
            <div class="min-w-0">
              <p
                class="flex items-center gap-2 truncate text-sm font-semibold text-ink"
              >
                {{ item.title }}
                <span
                  v-if="item.pending"
                  class="chip bg-warning-soft text-warning-dark"
                  >{{ t("common.pending") }}</span
                >
              </p>
              <p class="mt-0.5 truncate text-xs text-muted">
                {{ t("cats." + item.category) }} ·
                {{ formatDate(item.date, locale) }}
              </p>
            </div>
          </div>
          <p
            class="shrink-0 text-sm font-bold tabular-nums"
            :class="
              item.type === 'income'
                ? 'text-success'
                : item.type === 'expense'
                  ? 'text-danger'
                  : 'text-muted'
            "
          >
            {{
              item.type === "expense" ? "-" : item.type === "income" ? "+" : ""
            }}{{ formatTHB(item.amount, locale) }}
          </p>
        </component>
      </li>
    </ul>
    <ListPager
      v-if="!loading && !error"
      :page="page"
      :pages="pages"
      :total="total"
      :from="rangeFrom"
      :to="rangeTo"
      @update:page="goTo"
    />
  </section>
</template>
