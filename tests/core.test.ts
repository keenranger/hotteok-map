import { describe, expect, it } from "vitest";
import {
  directionsUrl,
  distanceKm,
  issueUrl,
  issueHandoff,
  reportText,
  safeHttpUrl,
  searchShops,
  validateShops,
  type Report,
  type Shop,
} from "../src/core";
import production from "../src/data/shops.json";

// Synthetic fixtures are deliberately confined to tests.
const fixture: Shop[] = [
  {
    id: "synthetic-seoul",
    name: "테스트 씨앗호떡",
    address: "서울 테스트로 1",
    region: "서울",
    lat: 37.56,
    lng: 126.97,
    menu: "씨앗호떡 꿀호떡",
    sourceUrl: "https://example.com/seoul",
    checkedAt: "2026-12-15",
    precision: "approximate",
  },
  {
    id: "synthetic-busan",
    name: "합성 찹쌀집",
    address: "부산 테스트로 2",
    region: "부산",
    lat: 35.16,
    lng: 129.06,
    menu: "찹쌀호떡",
    sourceUrl: "https://example.com/busan",
    checkedAt: "2026-12-15",
    precision: "exact",
  },
];
const report: Report = {
  kind: "new",
  name: "호떡 & <가게> #1",
  address: "서울 테스트로 1",
  menu: "꿀/씨앗",
  source: "2026-12-15 방문",
  note: "한글? a=1&b=2\n다음 줄",
};

describe("search and map data", () => {
  it("matches region, address, name and menu with combined terms", () => {
    expect(searchShops(fixture, "서울 씨앗", "전체")).toEqual([fixture[0]]);
    expect(searchShops(fixture, "찹 쌀", "부산")).toEqual([fixture[1]]);
    expect(searchShops(fixture, "씨앗", "부산")).toEqual([]);
    expect(searchShops(fixture, "없는 가게", "전체")).toEqual([]);
    expect(searchShops(fixture, "  ", "전체")).toHaveLength(2);
  });
  it("validates published records and rejects unsafe links, duplicate IDs and invalid coordinates", () => {
    expect(validateShops(production)).toEqual(production);
    expect(validateShops(fixture)).toEqual(fixture);
    expect(() => validateShops([fixture[0], fixture[0]])).toThrow("Duplicate");
    expect(() => validateShops([{ ...fixture[0], lat: NaN }])).toThrow("coordinates");
    expect(() => validateShops([{ ...fixture[0], sourceUrl: "javascript:alert(1)" }])).toThrow("source");
    expect(() => validateShops([{ ...fixture[0], checkedAt: "yesterday" }])).toThrow("date");
  });
  it("computes distances for user-requested sorting", () => {
    expect(distanceKm(fixture[0], fixture[0])).toBe(0);
    expect(distanceKm(fixture[0], fixture[1])).toBeGreaterThan(320);
    expect(distanceKm(fixture[0], fixture[1])).toBeLessThan(330);
  });
});
describe("public issue handoff", () => {
  it("uses an explicit copy handoff for long content without truncating the report", () => {
    const longReport = {
      ...report,
      name: "가".repeat(70),
      address: "나".repeat(160),
      menu: "다".repeat(100),
      source: "라".repeat(180),
      note: "마".repeat(500),
    };
    expect(issueHandoff(report)).toEqual({ url: issueUrl(report), copyRequired: false });
    expect(issueHandoff(longReport)).toEqual({
      url: "https://github.com/keenranger/hotteok-map/issues/new",
      copyRequired: true,
    });
    expect(reportText(longReport)).toContain("마".repeat(500));
  });
  it("round trips Korean, special characters and line breaks without introducing query parameters", () => {
    const url = new URL(issueUrl(report));
    expect(url.origin).toBe("https://github.com");
    expect(url.pathname).toBe("/keenranger/hotteok-map/issues/new");
    expect([...url.searchParams.keys()]).toEqual(["title", "body"]);
    expect(url.searchParams.get("title")).toBe("[새 가게] 호떡 & <가게> #1");
    expect(url.searchParams.get("body")).toBe(reportText(report));
    expect(url.searchParams.get("body")).toContain("한글? a=1&b=2\n다음 줄");
  });
  it("includes only an explicitly chosen point and links edits to a stable shop ID", () => {
    expect(reportText(report)).not.toContain("37.");
    expect(
      reportText({ ...report, kind: "edit", shopId: "known-shop", point: { lat: 37.56651, lng: 126.97801 } }),
    ).toContain("기존 가게 ID: known-shop");
    expect(reportText({ ...report, point: { lat: 37.56651, lng: 126.97801 } })).toContain("37.56651, 126.97801");
    expect(new URL(issueUrl({ ...report, kind: "closed" })).searchParams.get("title")).toContain("[폐점 제보]");
  });
  it("keeps directions at the map provider and disallows active content sources", () => {
    expect(new URL(directionsUrl({ ...fixture[0], name: "호떡/집?#" })).hostname).toBe("map.kakao.com");
    expect(safeHttpUrl("data:text/html,test")).toBeUndefined();
    expect(safeHttpUrl("https://example.com")).toBe("https://example.com/");
    const approximate = new URL(directionsUrl(fixture[0]));
    expect(decodeURIComponent(approximate.pathname)).toBe(`/link/search/${fixture[0].address}`);
    expect(approximate.href).not.toContain(String(fixture[0].lat));
    expect(new URL(directionsUrl(fixture[1])).pathname).toContain("/link/to/");
  });
});
