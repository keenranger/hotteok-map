export interface Shop {
  id: string;
  name: string;
  address: string;
  region: string;
  lat: number;
  lng: number;
  menu: string;
  sourceUrl: string;
  checkedAt: string;
  precision: "exact" | "approximate";
}

export interface Point {
  lat: number;
  lng: number;
}
export type ReportKind = "new" | "edit" | "closed";
export interface Report {
  kind: ReportKind;
  shopId?: string;
  name: string;
  address: string;
  menu: string;
  source: string;
  note: string;
  point?: Point;
}
export const REPOSITORY = "https://github.com/keenranger/hotteok-map";
export const REPORT_NAMES: Record<ReportKind, string> = { new: "새 가게", edit: "정보 수정", closed: "폐점 제보" };

export function safeHttpUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export function validateShops(data: unknown): Shop[] {
  if (!Array.isArray(data)) throw new Error("Shop data must be an array");
  const ids = new Set<string>();
  for (const row of data) {
    if (!row || typeof row !== "object") throw new Error("Invalid shop");
    for (const key of ["id", "name", "address", "region", "menu", "sourceUrl", "checkedAt"]) {
      if (typeof row[key] !== "string" || !row[key].trim()) throw new Error(`Missing shop field: ${key}`);
    }
    if (ids.has(row.id)) throw new Error(`Duplicate shop: ${row.id}`);
    ids.add(row.id);
    if (
      !Number.isFinite(row.lat) ||
      !Number.isFinite(row.lng) ||
      row.lat < 32 ||
      row.lat > 39.5 ||
      row.lng < 124 ||
      row.lng > 132
    )
      throw new Error(`Invalid coordinates: ${row.id}`);
    if (!["exact", "approximate"].includes(row.precision)) throw new Error(`Invalid precision: ${row.id}`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row.checkedAt) || !Number.isFinite(Date.parse(row.checkedAt)))
      throw new Error(`Invalid date: ${row.id}`);
    if (!safeHttpUrl(row.sourceUrl)) throw new Error(`Invalid source: ${row.id}`);
  }
  return data as Shop[];
}

const normalize = (value: string) => value.normalize("NFKC").toLocaleLowerCase("ko").replace(/\s+/g, "");
export function searchShops(shops: Shop[], query: string, region: string): Shop[] {
  const terms = query.trim().split(/\s+/).filter(Boolean).map(normalize);
  return shops.filter(
    (shop) =>
      (region === "전체" || shop.region === region) &&
      terms.every((term) => normalize(`${shop.name} ${shop.address} ${shop.region} ${shop.menu}`).includes(term)),
  );
}

export function distanceKm(a: Point, b: Point): number {
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function reportText(report: Report): string {
  return [
    `## ${REPORT_NAMES[report.kind]}`,
    report.shopId ? `기존 가게 ID: ${report.shopId}` : "",
    `가게 이름: ${report.name.trim()}`,
    `주소 / 찾아가는 설명: ${report.address.trim()}`,
    `메뉴: ${report.menu.trim() || "모름"}`,
    `출처 / 방문일: ${report.source.trim() || "미입력"}`,
    report.point
      ? `지도에서 직접 선택한 대략 위치: ${report.point.lat.toFixed(5)}, ${report.point.lng.toFixed(5)}`
      : "지도 위치: 선택하지 않음 (운영자 주소 확인 필요)",
    `\n추가 내용:\n${report.note.trim() || "없음"}`,
    "\n---\n공개 제보입니다. 운영자 검수 후 지도 데이터에 반영됩니다. 영업 여부와 위치는 확인이 필요합니다.",
  ]
    .filter(Boolean)
    .join("\n");
}
export function issueUrl(report: Report): string {
  const url = new URL(`${REPOSITORY}/issues/new`);
  url.searchParams.set("title", `[${REPORT_NAMES[report.kind]}] ${report.name.trim()}`);
  url.searchParams.set("body", reportText(report));
  return url.href;
}
export function directionsUrl(shop: Shop): string {
  if (shop.precision === "approximate") return `https://map.kakao.com/link/search/${encodeURIComponent(shop.address)}`;
  const url = new URL("https://map.kakao.com/link/to/");
  url.pathname += `${encodeURIComponent(shop.name)},${shop.lat},${shop.lng}`;
  return url.href;
}

export function issueHandoff(report: Report): { url: string; copyRequired: boolean } {
  const encoded = issueUrl(report);
  // Conservative app limit, not a claim about a provider's maximum URL length.
  const copyRequired = encoded.length > 7000;
  return { url: copyRequired ? `${REPOSITORY}/issues/new` : encoded, copyRequired };
}
