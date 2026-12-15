// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import shops from "../src/data/shops.json";

const mapBoundary = vi.hoisted(() => ({
  events: {} as Record<string, () => void>,
  contains: true,
}));

// Keep the real app DOM and event handlers; replace only the external map renderer.
vi.mock("leaflet", () => {
  const map = {
    fitBounds() {
      return this;
    },
    setView() {
      return this;
    },
    getBounds: () => ({ contains: () => mapBoundary.contains }),
    on: (name: string, handler: () => void) => {
      mapBoundary.events[name] = handler;
    },
  };
  const tiles = {
    addTo() {
      return this;
    },
    on() {
      return this;
    },
    redraw() {},
  };
  const layer = {
    addTo() {
      return this;
    },
    clearLayers() {
      document.querySelectorAll(".mock-marker").forEach((node) => node.remove());
    },
  };
  return {
    default: {
      map: () => map,
      latLngBounds: () => ({}),
      control: { zoom: () => ({ addTo() {} }) },
      tileLayer: () => tiles,
      layerGroup: () => layer,
      divIcon: () => ({}),
      circleMarker: () => ({
        addTo() {
          return this;
        },
        bindTooltip() {
          return this;
        },
        remove() {},
      }),
      marker: (_point: unknown, options: { title?: string }) => {
        const element = document.createElement("div");
        element.className = "mock-marker";
        element.tabIndex = 0;
        if (options.title) element.title = options.title;
        const events: Record<string, () => void> = {};
        return {
          on(name: string, handler: () => void) {
            events[name] = handler;
            return this;
          },
          addTo() {
            document.querySelector("#map")!.append(element);
            events.add?.();
            return this;
          },
          getElement: () => element,
        };
      },
    },
  };
});
const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const card = () => $<HTMLButtonElement>(`[data-shop-id="${shops[0].id}"]`);
async function closeLikeEscape(dialog: HTMLDialogElement) {
  // Native Escape's default action closes the dialog and emits close.
  dialog.dispatchEvent(new Event("cancel", { cancelable: true }));
  dialog.close();
  await Promise.resolve();
}

beforeEach(async () => {
  vi.resetModules();
  mapBoundary.events = {};
  mapBoundary.contains = true;
  document.body.innerHTML = '<div id="app"></div>';
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.open = true;
      this.querySelector<HTMLButtonElement>("button")?.focus();
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.open = false;
      queueMicrotask(() => this.dispatchEvent(new Event("close")));
    },
  });
  await import("../src/main");
});

describe("dialog and keyboard regressions", () => {
  it("names both native dialogs using their visible headings", async () => {
    card().click();
    const detail = $<HTMLDialogElement>("#detail-dialog");
    expect(document.getElementById(detail.getAttribute("aria-labelledby")!)?.textContent).toBe(shops[0].name);
    const report = $<HTMLDialogElement>("#report-dialog");
    expect(document.getElementById(report.getAttribute("aria-labelledby")!)?.textContent).toBe(
      "따끈한 소식을 알려주세요",
    );
    expect(document.getElementById(report.getAttribute("aria-describedby")!)?.textContent).toContain("공개되는 제보");
    await closeLikeEscape(detail);
  });
  it("restores the same shop after detail → edit → Escape even when the list was replaced", async () => {
    const original = card();
    original.focus();
    original.click();
    const edit = [...document.querySelectorAll<HTMLButtonElement>("#detail-dialog button")].find(
      (button) => button.textContent === "정보 수정",
    )!;
    edit.click();
    await Promise.resolve();
    const report = $<HTMLDialogElement>("#report-dialog");
    expect(report.open).toBe(true);
    expect(report.contains(document.activeElement)).toBe(true);
    mapBoundary.events.moveend();
    expect(card()).not.toBe(original);
    await closeLikeEscape(report);
    expect(document.activeElement).toBe(card());
    mapBoundary.events.moveend();
    expect(document.activeElement).toBe(card());
  });
  it.each(["Enter", " "])("activates a named map marker with %j", (key) => {
    const marker = $<HTMLDivElement>(`.mock-marker[title="${shops[0].name} (대략 위치)"]`);
    marker.focus();
    marker.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    expect($<HTMLDialogElement>("#detail-dialog").open).toBe(true);
    expect($("#detail-title").textContent).toBe(shops[0].name);
    expect(marker.getAttribute("aria-label")).toContain(shops[0].name);
  });
  it("uses address search rather than a coordinate destination for approximate locations", () => {
    card().click();
    const link = $<HTMLAnchorElement>("#detail-dialog .primary");
    expect(link.textContent).toBe("카카오맵에서 주소 검색");
    expect(decodeURIComponent(link.pathname)).toContain(shops[0].address);
    expect(link.pathname).not.toContain("/to/");
    expect($("#detail-content").textContent).toContain("OpenStreetMap contributors (ODbL)");
  });
  it("turns off map bounds for requested distance sorting and announces the result count", () => {
    mapBoundary.contains = false;
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: (success: PositionCallback) =>
          success({ coords: { latitude: 37.56, longitude: 126.97 } } as GeolocationPosition),
      },
    });
    $("#locate").click();
    expect($<HTMLInputElement>("#in-bounds").checked).toBe(false);
    expect(document.querySelectorAll(".shop-card")).toHaveLength(shops.length);
    expect($("#results-status").textContent).toContain(`${shops.length}곳`);
    expect($("#sort-label").textContent).toContain("가까운 순");
  });
  it("preserves long report content in the copy fallback and selects it if clipboard access fails", async () => {
    $(".report-trigger").click();
    const form = $<HTMLFormElement>("#report-form");
    for (const [name, count] of [
      ["name", 70],
      ["address", 160],
      ["menu", 100],
      ["source", 180],
      ["note", 500],
    ] as const) {
      (form.elements.namedItem(name) as HTMLInputElement).value = "가".repeat(count);
    }
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    expect($<HTMLAnchorElement>("#github-submit").href).toBe("https://github.com/keenranger/hotteok-map/issues/new");
    expect($("#report-handoff-help").textContent).toContain("복사가 필요");
    const preview = $<HTMLTextAreaElement>("#report-copy");
    expect(preview.value).toContain("가".repeat(500));
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("unavailable")) },
    });
    $("#copy-report").click();
    await Promise.resolve();
    expect(preview.selectionStart).toBe(0);
    expect(preview.selectionEnd).toBe(preview.value.length);
    expect($("#copy-status").textContent).toContain("직접 복사");
  });
});
