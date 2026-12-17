import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { pageSizeForViewport, paginate, type ListKind } from "../lib/paging";

function readPageSize(kind: ListKind) {
  if (typeof window === "undefined") return pageSizeForViewport(1280, 800, kind);
  return pageSizeForViewport(window.innerWidth, window.innerHeight, kind);
}

export function usePageSize(kind: ListKind) {
  const pageSize = ref(readPageSize(kind));

  function update() {
    pageSize.value = readPageSize(kind);
  }

  onMounted(() => window.addEventListener("resize", update));
  onUnmounted(() => window.removeEventListener("resize", update));

  return { pageSize };
}

export function useClientPage<T>(source: () => readonly T[], kind: ListKind) {
  const page = ref(1);
  const { pageSize } = usePageSize(kind);
  const anchor = ref<HTMLElement | null>(null);

  watch(pageSize, (next, prev) => {
    if (!prev) return;
    const index = (page.value - 1) * prev;
    page.value = Math.floor(index / next) + 1;
  });

  const view = computed(() => paginate(source(), page.value, pageSize.value));

  watch(
    () => view.value.page,
    (current) => {
      if (page.value !== current) page.value = current;
    },
  );

  async function setPage(next: number) {
    page.value = next;
    await nextTick();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    anchor.value?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  function resetPage() {
    page.value = 1;
  }

  return { page, pageSize, view, anchor, setPage, resetPage };
}
