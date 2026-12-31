const params = new URLSearchParams(window.location.search);
const cafeSlug = (params.get("c") || "demo").toLowerCase().replace(/[^a-z0-9-]/g, "");

const elements = {
  logo: document.getElementById("cafe-logo"),
  logoFallback: document.getElementById("logo-fallback"),
  name: document.getElementById("cafe-name"),
  tagline: document.getElementById("cafe-tagline"),
  meta: document.getElementById("cafe-meta"),
  search: document.getElementById("search-input"),
  categoryBar: document.getElementById("category-bar"),
  container: document.getElementById("menu-container"),
  footer: document.getElementById("cafe-footer"),
};

let menuData = null;
let activeCategory = "ALL";

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getInitials(name = "M") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

function setupLogo(name, customLogoPath) {
  elements.logoFallback.textContent = getInitials(name);
  const src = customLogoPath || `./cafes/${cafeSlug}/logo.png`;

  elements.logo.onload = () => {
    elements.logo.classList.add("loaded");
    elements.logoFallback.style.display = "none";
  };

  elements.logo.onerror = () => {
    elements.logo.classList.remove("loaded");
    elements.logoFallback.style.display = "block";
  };

  elements.logo.src = src;
}

function renderMeta(data) {
  const pills = [];

  if (data.wifi) {
    pills.push(`<span class="meta-pill">Wi-Fi: <strong>${escapeHtml(data.wifi)}</strong></span>`);
  }
  if (data.hours) {
    pills.push(`<span class="meta-pill">${escapeHtml(data.hours)}</span>`);
  }
  if (data.instagram) {
    const handle = data.instagram.replace(/^@/, "");
    pills.push(
      `<a class="meta-pill" href="https://instagram.com/${encodeURIComponent(handle)}" target="_blank" rel="noopener">@${escapeHtml(handle)}</a>`
    );
  }
  if (data.phone) {
    pills.push(
      `<a class="meta-pill" href="tel:${encodeURIComponent(data.phone)}">${escapeHtml(data.phone)}</a>`
    );
  }

  elements.meta.innerHTML = pills.join("");
}

function renderCategories(categories, isRtl) {
  const allLabel = isRtl ? "✨ الكل" : "✨ All";
  const buttons = [
    `<button class="cat-btn ${activeCategory === "ALL" ? "active" : ""}" data-cat="ALL">${allLabel}</button>`,
    ...categories.map((cat, idx) => {
      const iconHtml = cat.icon ? `<span class="cat-emoji">${escapeHtml(cat.icon)}</span>` : "";
      return `<button class="cat-btn ${activeCategory === String(idx) ? "active" : ""}" data-cat="${idx}">${iconHtml}${escapeHtml(cat.title)}</button>`;
    }),
  ];

  elements.categoryBar.innerHTML = buttons.join("");

  elements.categoryBar.querySelectorAll(".cat-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.cat;
      elements.categoryBar.querySelectorAll(".cat-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderMenu();
    });
  });
}

function renderPrice(item, currency) {
  if (Array.isArray(item.sizes) && item.sizes.length > 0) {
    return `
      <div class="sizes-list">
        ${item.sizes
          .map(
            (s) => `
            <div class="size-row">
              <span class="size-label">${escapeHtml(s.label)}</span>
              <span class="size-price">${escapeHtml(s.price)}<span class="price-currency">${escapeHtml(currency)}</span></span>
            </div>`
          )
          .join("")}
      </div>`;
  }

  return `
    <div class="item-price">
      ${escapeHtml(item.price)}<span class="price-currency">${escapeHtml(currency)}</span>
    </div>`;
}

function renderMenu() {
  if (!menuData) return;

  const query = elements.search.value.trim().toLowerCase();
  const currency = menuData.currency || "EGP";
  const isRtl = menuData.dir === "rtl";

  const sectionsHtml = menuData.categories
    .map((cat, idx) => {
      if (activeCategory !== "ALL" && activeCategory !== String(idx)) {
        return "";
      }

      const filteredItems = cat.items.filter((item) => {
        if (!query) return true;
        const haystack = `${item.name || ""} ${item.desc || ""} ${cat.title || ""}`.toLowerCase();
        return haystack.includes(query);
      });

      if (filteredItems.length === 0) return "";

      const iconHtml = cat.icon ? `<span class="cat-emoji">${escapeHtml(cat.icon)}</span>` : "";

      const cardsHtml = filteredItems
        .map((item) => {
          const thumbHtml = item.image
            ? `<img class="item-thumb" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy" onerror="this.style.display='none'" />`
            : "";

          return `
          <article class="item-card">
            ${thumbHtml}
            <div class="item-info">
              <div class="item-title-row">
                <h3 class="item-name">${escapeHtml(item.name)}</h3>
                ${item.badge ? `<span class="item-badge">${escapeHtml(item.badge)}</span>` : ""}
              </div>
              ${item.desc ? `<p class="item-desc">${escapeHtml(item.desc)}</p>` : ""}
            </div>
            <div class="item-price-col">
              ${renderPrice(item, currency)}
            </div>
          </article>`;
        })
        .join("");

      return `
        <section class="menu-section">
          <div class="section-header">
            <h2 class="section-title">${iconHtml}${escapeHtml(cat.title)}</h2>
            <span class="section-count">${filteredItems.length}</span>
          </div>
          <div class="items-grid">${cardsHtml}</div>
        </section>`;
    })
    .filter(Boolean)
    .join("");

  elements.container.innerHTML =
    sectionsHtml ||
    `<div class="status-box">${isRtl ? "لا توجد نتائج مطابقة للبحث." : "No matching items found."}</div>`;
}

async function init() {
  try {
    const res = await fetch(`./cafes/${cafeSlug}/menu.json?v=${Date.now()}`);
    if (!res.ok) throw new Error("Menu not found");

    menuData = await res.json();

    const isRtl = menuData.dir === "rtl";
    document.documentElement.dir = isRtl ? "rtl" : "ltr";
    document.documentElement.lang = isRtl ? "ar" : "en";
    document.documentElement.setAttribute("data-theme", menuData.theme || "dark");

    if (menuData.accentColor) {
      document.documentElement.style.setProperty("--accent", menuData.accentColor);
    }

    document.title = `${menuData.name} — Menu`;
    elements.name.textContent = menuData.name;
    elements.tagline.textContent = menuData.tagline || "";
    elements.search.placeholder = isRtl ? "ابحث في المنيو..." : "Search menu...";

    setupLogo(menuData.name, menuData.logo);
    renderMeta(menuData);
    renderCategories(menuData.categories || [], isRtl);
    renderMenu();

    elements.footer.innerHTML = `
      ${menuData.footerNote ? `<p class="footer-note">${escapeHtml(menuData.footerNote)}</p>` : ""}
      <p>${escapeHtml(menuData.name)}</p>
    `;

    elements.search.addEventListener("input", renderMenu);
  } catch (err) {
    elements.name.textContent = "Menu Unavailable";
    elements.tagline.textContent = "";
    elements.container.innerHTML = `
      <div class="status-box">
        Couldn't load the menu for <strong>${escapeHtml(cafeSlug)}</strong>.<br />
        Please check the QR link or try again.
      </div>`;
  }
}

init();