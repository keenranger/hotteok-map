import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./style.css";
import rawShops from "./data/shops.json";
import {
  directionsUrl,
  distanceKm,
  issueHandoff,
  REPORT_NAMES,
  reportText,
  REPOSITORY,
  searchShops,
  validateShops,
  type Point,
  type Report,
  type ReportKind,
  type Shop,
} from "./core";

const shops = validateShops(rawShops);
const logo = `${import.meta.env.BASE_URL}hotteok.svg`;
const icon = (name: "search" | "locate" | "plus" | "arrow" | "close" | "pin") => {
  const paths = {
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
    locate: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  };
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
};

const app = document.querySelector<HTMLDivElement>("#app")!;
app.innerHTML = `
  <header class="site-header">
    <a class="brand" href="./" aria-label="호떡지도 첫 화면"><img src="${logo}" width="47" height="47" alt=""/><span>호떡지도<small>오늘도 따끈한 발견</small></span></a>
    <div class="header-note">찬바람 불면, 호떡 앞으로.</div>
    <button class="primary report-trigger">${icon("plus")}<span>가게 제보하기</span></button>
  </header>
  <main class="explorer">
    <section class="map-area" aria-label="전국 호떡 가게 지도">
      <div id="map" role="region" aria-label="확대하거나 이동할 수 있는 지도"></div>
      <div class="map-heading"><span class="live-dot"></span>전국의 따끈한 호떡집</div>
      <div class="map-actions"><button id="all-country">전국 보기</button><button id="locate" aria-label="내 위치를 요청하고 가까운 순으로 보기">${icon("locate")}<span>내 주변</span></button></div>
      <div id="map-error" class="map-error" hidden role="status">지도 배경을 불러오지 못했어요. 가게 목록과 상세 정보는 계속 사용할 수 있어요.<button id="retry-map">지도 다시 시도</button></div>
      <div class="map-legend"><span class="tiny-pin"></span>호떡 가게 <span class="approx-key"></span>대략 위치 포함</div>
    </section>
    <aside class="sidebar" aria-label="가게 검색과 목록">
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="sidebar-intro"><p class="eyebrow">손끝에서 찾는 동네 간식</p><h1>호떡 먹으러<br/>어디로 갈까요?</h1><p>바삭한 한 입이 기다리는 곳을 찾아보세요.</p></div>
      <form class="search-form" role="search"><label class="search-field">${icon("search")}<input id="search" type="search" maxlength="100" placeholder="동네, 가게 이름, 메뉴 검색" aria-label="지역, 상호 또는 메뉴 검색" autocomplete="off"/></label></form>
      <div class="filter-row"><label class="region-label"><span class="sr-only">지역</span><select id="region"><option>전체</option></select></label><label class="bounds-filter"><input type="checkbox" id="in-bounds" checked/>지도 범위만</label><button id="reset" class="text-button">초기화</button></div>
      <div class="list-heading"><h2><span id="list-label">지금 지도에</span> <strong id="count">0</strong>곳</h2><span id="sort-label">가나다순</span></div>
      <p id="status" class="status" role="status" aria-live="polite"></p>
      <p id="results-status" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></p>
      <div id="shop-list" class="shop-list" tabindex="-1"></div>
      <footer class="sidebar-footer"><img src="${logo}" width="32" height="32" alt=""/><div><strong>나만 아는 호떡집이 있나요?</strong><button class="text-button report-trigger">지도에 따끈한 발견 더하기 ${icon("arrow")}</button></div></footer>
      <div class="fine-print">방문 전 영업 여부를 확인해 주세요.<br/>공개 자료와 이웃의 제보를 운영자가 확인해 반영합니다.<br/><a href="${REPOSITORY}" target="_blank" rel="noopener noreferrer">데이터 · 운영 안내</a><span aria-hidden="true"> / </span><a href="${REPOSITORY}/issues" target="_blank" rel="noopener noreferrer">제보 현황</a></div>
    </aside>
  </main>
  <dialog id="detail-dialog" class="detail-dialog" aria-labelledby="detail-title"><div class="dialog-top"><span class="eyebrow">오늘의 호떡 한 곳</span><button class="icon-button close-dialog" aria-label="상세 닫기">${icon("close")}</button></div><div id="detail-content"></div></dialog>
  <dialog id="report-dialog" class="report-dialog" aria-labelledby="report-title" aria-describedby="report-description"><div class="dialog-top"><span class="eyebrow">함께 채우는 호떡지도</span><button class="icon-button close-dialog" aria-label="제보 닫기">${icon("close")}</button></div>
    <h2 id="report-title">따끈한 소식을 알려주세요</h2><p id="report-description" class="dialog-description">GitHub에 공개되는 제보예요. 로그인 후 내용을 확인하고<br class="desktop-break"/> 마지막 제출 버튼을 직접 눌러야 접수돼요.</p>
    <form id="report-form">
      <label>제보 종류<select name="kind"><option value="new">새 가게</option><option value="edit">정보 수정</option><option value="closed">폐점 제보</option></select></label>
      <label>가게 이름 <span class="required">필수</span><input name="name" required maxlength="70" placeholder="예: 시장 입구 호떡집"/></label>
      <label>주소 또는 찾아가는 설명 <span class="required">필수</span><input name="address" required maxlength="160" placeholder="지역과 주소, 가까운 건물을 적어주세요"/></label>
      <details id="picker-details"><summary>지도에서 대략 위치 찍기 <span>선택</span></summary><p class="field-help">지도를 움직인 뒤 가게 자리를 눌러주세요. 키보드는 지도를 이동한 뒤 아래 버튼으로 선택할 수 있어요.</p><div id="picker-map" aria-label="제보할 위치 선택 지도"></div><button type="button" id="pick-center" class="secondary">지도 중심을 가게 위치로 선택</button><div class="point-row"><output id="picked-point">선택한 위치 없음</output><button type="button" id="clear-point" class="text-button">위치 지우기</button></div></details>
      <label>메뉴 <input name="menu" maxlength="100" placeholder="예: 씨앗호떡, 꿀호떡"/></label>
      <label>출처 또는 방문일<input name="source" maxlength="180" placeholder="직접 방문한 날짜나 공개 자료 링크"/></label>
      <label>전하고 싶은 내용<textarea name="note" rows="3" maxlength="500" placeholder="영업 시간, 위치 변경 등 확인할 내용을 알려주세요"></textarea></label>
      <div class="privacy-note">집 주소·전화번호 등 개인정보를 적지 마세요. 내 위치는 자동으로 첨부하지 않아요. 직접 선택한 지도 위치만 포함되며, 검수 후 반영돼요.</div>
      <button type="submit" class="primary full-width">제보 내용 미리보기 ${icon("arrow")}</button>
    </form>
    <section id="report-preview" hidden aria-label="GitHub 제보 미리보기"><h3>공개할 내용을 확인하세요</h3><textarea id="report-copy" rows="9" readonly aria-label="복사할 제보 내용"></textarea><p id="report-handoff-help" class="field-help"></p><a id="github-submit" class="primary full-width" target="_blank" rel="noopener noreferrer">GitHub에서 확인하고 제출</a><div class="preview-actions"><button type="button" id="copy-report" class="secondary">제보 내용 복사</button><button type="button" id="edit-report" class="text-button">내용 수정</button></div><p id="copy-status" role="status"></p></section>
  </dialog>`;

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const nationalBounds = L.latLngBounds([33, 124.7], [38.6, 131.9]);
const map = L.map("map", { zoomControl: false, minZoom: 5 }).fitBounds(nationalBounds);
L.control.zoom({ position: "topright", zoomInTitle: "지도 확대", zoomOutTitle: "지도 축소" }).addTo(map);
const tileOptions = {
  maxZoom: 19,
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
};
const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", tileOptions).addTo(map);
const mapError = $("#map-error");
let tileFailures = 0;
tiles.on("tileerror", () => {
  tileFailures++;
  if (tileFailures === 2) {
    mapError.hidden = false;
    inBounds.checked = false;
    renderList();
  }
});
$("#retry-map").onclick = () => {
  tileFailures = 0;
  mapError.hidden = true;
  tiles.redraw();
};
const markerLayer = L.layerGroup().addTo(map);
const search = $<HTMLInputElement>("#search");
const region = $<HTMLSelectElement>("#region");
const inBounds = $<HTMLInputElement>("#in-bounds");
const status = $("#status");
let location: Point | undefined;
let locationMarker: L.CircleMarker | undefined;
let selectedId = "";
let dialogOrigin: { shopId?: string; element: HTMLElement | null } | undefined;

function focusShop(shopId: string): boolean {
  const card = [...$("#shop-list").querySelectorAll<HTMLButtonElement>(".shop-card")].find(
    (button) => button.dataset.shopId === shopId,
  );
  card?.focus({ preventScroll: true });
  return Boolean(card);
}
function rememberDialogOrigin(shopId?: string) {
  dialogOrigin = { shopId, element: document.activeElement instanceof HTMLElement ? document.activeElement : null };
}

for (const name of [...new Set(shops.map((shop) => shop.region))].sort((a, b) => a.localeCompare(b, "ko")))
  region.add(new Option(name, name));
function pin(selected = false) {
  return L.divIcon({
    className: `shop-pin${selected ? " selected" : ""}`,
    html: `<span><img src="${logo}" alt=""/></span>`,
    iconSize: [42, 50],
    iconAnchor: [21, 49],
  });
}
function el<K extends keyof HTMLElementTagNameMap>(tag: K, text: string, className?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}
function filteredShops() {
  return searchShops(shops, search.value, region.value);
}
function renderMarkers() {
  markerLayer.clearLayers();
  for (const shop of filteredShops()) {
    const marker = L.marker([shop.lat, shop.lng], {
      icon: pin(shop.id === selectedId),
      title: `${shop.name}${shop.precision === "approximate" ? " (대략 위치)" : ""}`,
      alt: `${shop.name} 상세 보기`,
      keyboard: true,
      riseOnHover: true,
    });
    marker
      .on("click", () => showDetail(shop))
      .on("add", () => {
        const element = marker.getElement();
        if (!element) return;
        element.setAttribute("aria-label", `${shop.name} 상세 보기`);
        element.addEventListener("keydown", (event) => {
          if (event.isComposing || (event.key !== "Enter" && event.key !== " ")) return;
          event.preventDefault();
          event.stopPropagation();
          showDetail(shop);
        });
      })
      .addTo(markerLayer);
  }
}
function renderList() {
  const focusedShopId =
    document.activeElement instanceof HTMLElement ? document.activeElement.dataset.shopId : undefined;
  let visible = filteredShops().filter((shop) => !inBounds.checked || map.getBounds().contains([shop.lat, shop.lng]));
  visible = [...visible].sort((a, b) =>
    location ? distanceKm(location, a) - distanceKm(location, b) : a.name.localeCompare(b.name, "ko"),
  );
  $("#count").textContent = String(visible.length);
  $("#list-label").textContent = inBounds.checked ? "지금 지도에" : "찾은 호떡집";
  $("#sort-label").textContent = location ? "내 위치에서 가까운 순" : "가나다순";
  $("#results-status").textContent =
    `${visible.length}곳을 찾았어요. ${location ? "내 위치에서 가까운 순" : "가나다순"}으로 표시해요.`;
  const list = $("#shop-list");
  list.replaceChildren();
  if (!visible.length) {
    const empty = el("div", "", "empty-state");
    empty.append(el("img", ""));
    (empty.firstChild as HTMLImageElement).src = logo;
    (empty.firstChild as HTMLImageElement).alt = "";
    empty.append(
      el("h3", shops.length ? "아직 이곳에는 호떡집이 없어요" : "첫 호떡집을 기다리고 있어요"),
      el(
        "p",
        shops.length
          ? "지도를 움직이거나 검색 조건을 바꿔보세요. 아는 가게가 있다면 함께 나눠주세요."
          : "확인된 가게 자료를 준비하고 있어요. 나만 아는 가게를 먼저 알려주셔도 좋아요.",
      ),
    );
    const reset = el("button", "전국 가게 보기", "secondary");
    reset.onclick = resetSearch;
    const report = el("button", "첫 제보 남기기", "text-button");
    report.onclick = () => openReport();
    if (shops.length) empty.append(reset);
    empty.append(report);
    list.append(empty);
    return;
  }
  for (const shop of visible) {
    const button = el("button", "", `shop-card${shop.id === selectedId ? " selected" : ""}`);
    button.type = "button";
    button.dataset.shopId = shop.id;
    const thumb = el("span", "", "shop-thumb");
    const img = el("img", "");
    img.src = logo;
    img.alt = "";
    thumb.append(img);
    const text = el("span", "", "shop-card-text");
    const meta = el("span", shop.region, "shop-region");
    if (location) meta.append(el("span", ` ${distanceKm(location, shop).toFixed(1)}km`, "distance"));
    text.append(
      meta,
      el("strong", shop.name),
      el("span", shop.address, "shop-address"),
      el("span", shop.menu, "menu-tag"),
    );
    if (shop.precision === "approximate") text.append(el("span", "대략 위치", "precision"));
    const arrow = el("span", "›", "card-arrow");
    arrow.setAttribute("aria-hidden", "true");
    button.append(thumb, text, arrow);
    button.onclick = () => {
      map.setView([shop.lat, shop.lng], 15);
      showDetail(shop);
    };
    list.append(button);
  }
  if (focusedShopId) focusShop(focusedShopId);
}
function update() {
  renderMarkers();
  renderList();
}
function resetSearch() {
  search.value = "";
  region.value = "전체";
  map.fitBounds(nationalBounds);
  update();
}
search.addEventListener("input", (event) => {
  if (!(event as InputEvent).isComposing) updateSearch();
});
search.addEventListener("compositionend", updateSearch);
function updateSearch() {
  const result = filteredShops();
  if (result.length)
    map.fitBounds(L.latLngBounds(result.map((shop) => [shop.lat, shop.lng] as [number, number])), {
      maxZoom: 14,
      padding: [45, 45],
    });
  update();
}
$(".search-form").addEventListener("submit", (event) => event.preventDefault());
region.onchange = updateSearch;
inBounds.onchange = renderList;
$("#reset").onclick = resetSearch;
$("#all-country").onclick = () => map.fitBounds(nationalBounds);
map.on("moveend", renderList);
const locateButton = $<HTMLButtonElement>("#locate");
locateButton.onclick = () => {
  if (!navigator.geolocation) {
    status.textContent = "이 브라우저는 위치를 지원하지 않아요. 지역 이름으로 검색해 주세요.";
    return;
  }
  locateButton.disabled = true;
  status.textContent = "위치 확인 중이에요. 위치는 저장하거나 제보에 첨부하지 않아요.";
  navigator.geolocation.getCurrentPosition(
    (position) => {
      location = { lat: position.coords.latitude, lng: position.coords.longitude };
      inBounds.checked = false;
      locationMarker?.remove();
      locationMarker = L.circleMarker([location.lat, location.lng], {
        radius: 8,
        color: "#fff",
        weight: 3,
        fillColor: "#336dc0",
        fillOpacity: 1,
      })
        .addTo(map)
        .bindTooltip("내 위치");
      map.setView([location.lat, location.lng], 12);
      locateButton.disabled = false;
      status.textContent =
        "지도 범위와 관계없이 검색 조건에 맞는 가게를 거리순으로 표시해요. 위치는 이 화면에서만 사용해요.";
      renderList();
    },
    (error) => {
      locateButton.disabled = false;
      status.textContent =
        error.code === 1
          ? "위치 권한이 허용되지 않았어요. 동네 이름으로 찾아보세요."
          : "위치를 확인하지 못했어요. 동네 이름으로 찾아보세요.";
    },
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
  );
};

const detailDialog = $<HTMLDialogElement>("#detail-dialog");
function showDetail(shop: Shop) {
  rememberDialogOrigin(shop.id);
  selectedId = shop.id;
  renderMarkers();
  renderList();
  const content = $("#detail-content");
  content.replaceChildren();
  const visual = el("div", "", "detail-visual");
  const image = el("img", "");
  image.src = logo;
  image.alt = "";
  visual.append(image, el("span", shop.menu));
  const title = el("h2", shop.name);
  title.id = "detail-title";
  content.append(visual, el("span", shop.region, "shop-region"), title, el("p", shop.address, "detail-address"));
  const info = el("dl", "", "detail-info");
  for (const [label, value] of [
    ["메뉴", shop.menu],
    [
      "위치 안내",
      shop.precision === "approximate"
        ? "지도 핀은 주소 주변의 대략 위치예요. 가게 입구와 다를 수 있으니 아래에서 주소를 검색해 위치를 확인해 주세요."
        : "공개 자료의 가게 위치예요. 방문 전 주소를 확인해 주세요.",
    ],
    ["자료 확인일", shop.checkedAt],
  ])
    info.append(el("dt", label), el("dd", value));
  content.append(info);
  const source = el("a", "가게 정보 출처 확인");
  source.href = shop.sourceUrl;
  source.target = "_blank";
  source.rel = "noopener noreferrer";
  content.append(source);
  const coordinateCredit = el("p", "좌표 출처: ", "field-help");
  const osmSource = el("a", "© OpenStreetMap contributors (ODbL)");
  osmSource.href = `https://www.openstreetmap.org/?mlat=${shop.lat}&mlon=${shop.lng}#map=17/${shop.lat}/${shop.lng}`;
  osmSource.target = "_blank";
  osmSource.rel = "noopener noreferrer";
  coordinateCredit.append(osmSource);
  content.append(coordinateCredit);
  content.append(el("p", "영업 중임을 보장하지 않아요. 방문 전 영업 여부를 확인해 주세요.", "visit-note"));
  const directions = el(
    "a",
    shop.precision === "approximate" ? "카카오맵에서 주소 검색" : "카카오맵 길찾기",
    "primary full-width",
  );
  directions.href = directionsUrl(shop);
  directions.target = "_blank";
  directions.rel = "noopener noreferrer";
  content.append(directions);
  const actions = el("div", "", "detail-actions");
  for (const kind of ["edit", "closed"] as ReportKind[]) {
    const button = el("button", REPORT_NAMES[kind], "text-button");
    button.onclick = () => {
      detailDialog.close();
      openReport(shop, kind);
    };
    actions.append(button);
  }
  content.append(actions);
  if (!detailDialog.open) detailDialog.showModal();
}

const reportDialog = $<HTMLDialogElement>("#report-dialog");
const form = $<HTMLFormElement>("#report-form");
const preview = $("#report-preview");
let reportShopId: string | undefined;
let pickedPoint: Point | undefined;
let picker: L.Map | undefined;
let pickedMarker: L.Marker | undefined;
const field = (name: string) =>
  form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
function openReport(shop?: Shop, kind: ReportKind = "new") {
  if (!shop) rememberDialogOrigin();
  form.reset();
  field("name").setCustomValidity("");
  field("address").setCustomValidity("");
  form.hidden = false;
  preview.hidden = true;
  reportShopId = shop?.id;
  field("kind").value = kind;
  field("name").value = shop?.name ?? "";
  field("address").value = shop?.address ?? "";
  field("menu").value = shop?.menu ?? "";
  clearPoint();
  $("#copy-status").textContent = "";
  $<HTMLDetailsElement>("#picker-details").open = false;
  reportDialog.showModal();
  if (picker) picker.setView(shop ? [shop.lat, shop.lng] : [36.1, 127.8], shop ? 15 : 7);
}
function clearPoint() {
  pickedPoint = undefined;
  pickedMarker?.remove();
  pickedMarker = undefined;
  $("#picked-point").textContent = "선택한 위치 없음";
}
function choosePoint(point: Point) {
  pickedPoint = point;
  pickedMarker?.remove();
  pickedMarker = L.marker([point.lat, point.lng], { icon: pin(), keyboard: false, interactive: false }).addTo(picker!);
  $("#picked-point").textContent = `직접 선택: ${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`;
}
$("#picker-details").addEventListener("toggle", () => {
  if (!$<HTMLDetailsElement>("#picker-details").open) return;
  if (!picker) {
    const existing = shops.find((shop) => shop.id === reportShopId);
    picker = L.map("picker-map").setView(existing ? [existing.lat, existing.lng] : [36.1, 127.8], existing ? 15 : 7);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", tileOptions).addTo(picker);
    picker.on("click", (event) => choosePoint(event.latlng));
  }
  requestAnimationFrame(() => picker!.invalidateSize());
});
$("#pick-center").onclick = () => choosePoint(picker!.getCenter());
$("#clear-point").onclick = clearPoint;
for (const button of document.querySelectorAll<HTMLElement>(".report-trigger")) button.onclick = () => openReport();
for (const dialog of document.querySelectorAll<HTMLDialogElement>("dialog")) {
  dialog.addEventListener("close", () => {
    if ([...document.querySelectorAll<HTMLDialogElement>("dialog")].some((item) => item.open)) return;
    if (dialogOrigin?.shopId && focusShop(dialogOrigin.shopId)) return;
    const origin = dialogOrigin?.element;
    if (origin?.isConnected && !origin.closest("dialog")) origin.focus({ preventScroll: true });
    else $("#shop-list").focus({ preventScroll: true });
  });
  dialog.querySelector<HTMLButtonElement>(".close-dialog")!.onclick = () => dialog.close();
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog && dialog !== reportDialog) {
      const rect = dialog.getBoundingClientRect();
      const mouse = event as MouseEvent;
      if (
        mouse.clientX < rect.left ||
        mouse.clientX > rect.right ||
        mouse.clientY < rect.top ||
        mouse.clientY > rect.bottom
      )
        dialog.close();
    }
  });
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.isComposing) event.preventDefault();
  });
}
form.onsubmit = (event) => {
  event.preventDefault();
  const report: Report = {
    kind: field("kind").value as ReportKind,
    shopId: field("kind").value === "new" ? undefined : reportShopId,
    name: field("name").value,
    address: field("address").value,
    menu: field("menu").value,
    source: field("source").value,
    note: field("note").value,
    point: pickedPoint,
  };
  field("name").setCustomValidity(report.name.trim() ? "" : "가게 이름을 입력해 주세요.");
  field("address").setCustomValidity(report.address.trim() ? "" : "주소 또는 찾아가는 설명을 입력해 주세요.");
  if (!report.name.trim() || !report.address.trim()) {
    form.reportValidity();
    return;
  }
  $<HTMLTextAreaElement>("#report-copy").value =
    `[${REPORT_NAMES[report.kind]}] ${report.name.trim()}\n\n${reportText(report)}`;
  const handoff = issueHandoff(report);
  $<HTMLAnchorElement>("#github-submit").href = handoff.url;
  $("#report-handoff-help").textContent = handoff.copyRequired
    ? "내용이 길어 자동 입력 대신 복사가 필요해요. 제보 내용을 복사한 다음 GitHub의 제목과 본문에 나눠 붙여넣고 제출해 주세요."
    : "GitHub 로그인 후에도 내용이 들어 있는지 확인해 주세요. 이동이 안 되거나 내용이 비었다면 복사해서 붙여넣을 수 있어요.";
  form.hidden = true;
  preview.hidden = false;
  $<HTMLAnchorElement>("#github-submit").focus();
};
form.addEventListener("input", (event) => {
  if (event.target instanceof HTMLInputElement) event.target.setCustomValidity("");
});
$("#edit-report").onclick = () => {
  preview.hidden = true;
  form.hidden = false;
  field("name").focus();
};
$("#copy-report").onclick = async () => {
  const area = $<HTMLTextAreaElement>("#report-copy");
  try {
    await navigator.clipboard.writeText(area.value);
    $("#copy-status").textContent = "복사했어요. GitHub 제보에 붙여넣어 주세요.";
  } catch {
    area.focus();
    area.select();
    $("#copy-status").textContent = "자동 복사가 지원되지 않아요. 선택된 내용을 직접 복사해 주세요.";
  }
};
update();
