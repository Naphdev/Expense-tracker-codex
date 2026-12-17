export type ListKind = "rows" | "cards" | "grid" | "board" | "compact" | "table" | "widget";

export type PageToken = number | "gap";

/**
 * How many items belong on one page for this viewport.
 * Sized so a list fills the screen without becoming a long scroll,
 * and stays on a stable step when the window crosses a size band.
 */
export function pageSizeForViewport(width: number, height: number, kind: ListKind): number {
  const mobile = width < 640;
  const tablet = width < 1024;
  const short = height < 740;

  if (kind === "widget") return mobile || short ? 4 : 5;
  if (kind === "compact") {
    if (mobile) return short ? 5 : 6;
    if (tablet) return 8;
    return short ? 8 : 10;
  }
  if (kind === "table") {
    if (mobile) return short ? 4 : 5;
    if (tablet) return 8;
    return height >= 900 ? 10 : 8;
  }
  if (kind === "cards") {
    if (mobile) return short ? 3 : 4;
    if (tablet) return short ? 4 : 5;
    return height >= 1000 ? 6 : 5;
  }
  if (kind === "grid") {
    const columns = mobile ? 1 : 2;
    const rows = mobile ? (short ? 4 : 5) : tablet ? 3 : height >= 1000 ? 4 : 3;
    return columns * rows;
  }
  if (kind === "board") {
    if (mobile) return short ? 3 : 4;
    if (width < 1280) return 6;
    return height >= 1000 ? 9 : 6;
  }

  if (mobile) return short ? 5 : 6;
  if (tablet) return short ? 7 : 8;
  if (height >= 1080) return 12;
  if (height >= 900) return 10;
  return 8;
}

export function paginate<T>(items: readonly T[], page: number, pageSize: number) {
  const size = Math.max(1, Math.floor(pageSize));
  const total = items.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pages);
  const start = (current - 1) * size;
  return {
    items: items.slice(start, start + size),
    total,
    pages,
    page: current,
    from: total === 0 ? 0 : start + 1,
    to: Math.min(start + size, total),
  };
}

export function pageWindow(page: number, pages: number, maxNumbers = 5): PageToken[] {
  const count = Math.max(1, pages);
  const current = Math.min(Math.max(1, page), count);
  if (count <= maxNumbers) return Array.from({ length: count }, (_, index) => index + 1);

  const inner = Math.max(1, maxNumbers - 2);
  let start = Math.max(2, current - Math.floor((inner - 1) / 2));
  let end = Math.min(count - 1, start + inner - 1);
  start = Math.max(2, end - inner + 1);

  const tokens: PageToken[] = [1];
  if (start > 2) tokens.push("gap");
  for (let number = start; number <= end; number += 1) tokens.push(number);
  if (end < count - 1) tokens.push("gap");
  tokens.push(count);
  return tokens;
}
