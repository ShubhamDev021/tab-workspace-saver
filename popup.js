const FREE_LIMIT = 3; // Built-in freemium cap you can later unlock with a license/payment

const tabCountEl = document.getElementById("tab-count");
const sessionCountTextEl = document.getElementById("session-count-text");
const miniProgressBarEl = document.getElementById("mini-progress-bar");
const workspaceNameInput = document.getElementById("workspace-name");
const closeAfterSaveCheckbox = document.getElementById("close-after-save");
const saveBtn = document.getElementById("save-btn");
const searchInput = document.getElementById("search-input");
const workspaceListEl = document.getElementById("workspace-list");
const upgradeBannerEl = document.getElementById("upgrade-banner");
const upgradeBtnEl = document.getElementById("upgrade-btn");
const toastEl = document.getElementById("toast");

let selectedColor = "#3b82f6";
let toastTimer = null;

document.addEventListener("DOMContentLoaded", () => {
  updateCurrentTabCount();
  renderWorkspaces();
  setupColorPicker();
});

function setupColorPicker() {
  const dots = document.querySelectorAll(".color-dot");
  dots.forEach((dot) => {
    dot.addEventListener("click", () => {
      dots.forEach((d) => d.classList.remove("active"));
      dot.classList.add("active");
      selectedColor = dot.dataset.color;
    });
  });
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove("hidden");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.add("hidden");
  }, 2000);
}

function getFallbackFavicon(url) {
  try {
    const hostname = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?domain=${hostname}&sz=32`;
  } catch {
    return "";
  }
}

async function updateCurrentTabCount() {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const validTabs = tabs.filter((t) => t.url && !t.url.startsWith("chrome://"));
  tabCountEl.textContent = `${validTabs.length} saveable tab${validTabs.length === 1 ? "" : "s"} in this window`;
}

searchInput.addEventListener("input", () => {
  renderWorkspaces(searchInput.value.trim().toLowerCase());
});

upgradeBtnEl.addEventListener("click", () => {
  showToast("Connect your payment link here!");
});

saveBtn.addEventListener("click", async () => {
  const { workspaces = [] } = await chrome.storage.local.get("workspaces");

  if (workspaces.length >= FREE_LIMIT) {
    showToast(`Free limit reached (${FREE_LIMIT}/${FREE_LIMIT})`);
    return;
  }

  const tabs = await chrome.tabs.query({ currentWindow: true });
  const validTabs = tabs.filter((t) => t.url && !t.url.startsWith("chrome://"));

  if (validTabs.length === 0) {
    showToast("No web tabs to save in this window.");
    return;
  }

  const defaultName = `Workspace ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  const name = workspaceNameInput.value.trim() || defaultName;

  const newWorkspace = {
    id: Date.now().toString(),
    name,
    color: selectedColor,
    createdAt: new Date().toLocaleDateString(),
    tabs: validTabs.map((t) => ({
      title: t.title || t.url,
      url: t.url,
      favIconUrl: t.favIconUrl || getFallbackFavicon(t.url)
    }))
  };

  workspaces.unshift(newWorkspace);
  await chrome.storage.local.set({ workspaces });

  workspaceNameInput.value = "";
  renderWorkspaces(searchInput.value.trim().toLowerCase());
  showToast(`Saved "${name}"`);

  if (closeAfterSaveCheckbox.checked) {
    await chrome.tabs.create({ active: true });
    const tabIdsToClose = validTabs.map((t) => t.id);
    await chrome.tabs.remove(tabIdsToClose);
    updateCurrentTabCount();
  }
});

async function renderWorkspaces(filterQuery = "") {
  const { workspaces = [] } = await chrome.storage.local.get("workspaces");

  const used = workspaces.length;
  sessionCountTextEl.textContent = `${used} / ${FREE_LIMIT} Free`;
  const pct = Math.min((used / FREE_LIMIT) * 100, 100);
  miniProgressBarEl.style.width = `${pct}%`;
  miniProgressBarEl.classList.toggle("full", used >= FREE_LIMIT);
  upgradeBannerEl.classList.toggle("hidden", used < FREE_LIMIT);

  const filtered = workspaces.filter((ws) => {
    if (!filterQuery) return true;
    const matchName = ws.name.toLowerCase().includes(filterQuery);
    const matchUrl = ws.tabs.some((t) => t.url.toLowerCase().includes(filterQuery) || t.title.toLowerCase().includes(filterQuery));
    return matchName || matchUrl;
  });

  workspaceListEl.innerHTML = "";

  if (filtered.length === 0) {
    const emptyMsg = workspaces.length === 0
      ? "No saved workspaces yet.<br>Name your current tabs and hit Save."
      : "No workspaces match your search.";
    workspaceListEl.innerHTML = `<div class="empty-state">${emptyMsg}</div>`;
    return;
  }

  filtered.forEach((ws) => {
    const card = document.createElement("div");
    card.className = "workspace-card";
    card.style.borderLeftColor = ws.color || "#3b82f6";

    const mainRow = document.createElement("div");
    mainRow.className = "workspace-main";

    const info = document.createElement("div");
    info.className = "workspace-info";
    info.title = "Click to expand saved tabs";

    const nameEl = document.createElement("div");
    nameEl.className = "workspace-name";
    nameEl.textContent = ws.name;

    const metaEl = document.createElement("div");
    metaEl.className = "workspace-meta";
    metaEl.textContent = `${ws.tabs.length} tab${ws.tabs.length === 1 ? "" : "s"} • ${ws.createdAt}`;

    const faviconRow = document.createElement("div");
    faviconRow.className = "favicon-row";
    const previewTabs = ws.tabs.slice(0, 6);
    previewTabs.forEach((t) => {
      const iconUrl = t.favIconUrl || getFallbackFavicon(t.url);
      if (iconUrl) {
        const img = document.createElement("img");
        img.className = "favicon-img";
        img.src = iconUrl;
        img.alt = "";
        img.onerror = () => { img.style.display = "none"; };
        faviconRow.appendChild(img);
      }
    });
    if (ws.tabs.length > 6) {
      const more = document.createElement("span");
      more.className = "favicon-more";
      more.textContent = `+${ws.tabs.length - 6}`;
      faviconRow.appendChild(more);
    }

    info.appendChild(nameEl);
    info.appendChild(metaEl);
    info.appendChild(faviconRow);

    const actions = document.createElement("div");
    actions.className = "workspace-actions";

    const openBtn = document.createElement("button");
    openBtn.className = "open-btn";
    openBtn.textContent = "Open";
    openBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      chrome.windows.create({ url: ws.tabs.map((t) => t.url) });
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "✕";
    deleteBtn.title = "Delete workspace";
    deleteBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      const updated = workspaces.filter((item) => item.id !== ws.id);
      await chrome.storage.local.set({ workspaces: updated });
      renderWorkspaces(searchInput.value.trim().toLowerCase());
      showToast("Workspace deleted");
    });

    actions.appendChild(openBtn);
    actions.appendChild(deleteBtn);

    mainRow.appendChild(info);
    mainRow.appendChild(actions);

    const drawer = document.createElement("div");
    drawer.className = "tabs-drawer";

    ws.tabs.forEach((tab, idx) => {
      const row = document.createElement("div");
      row.className = "tab-item";

      const img = document.createElement("img");
      img.className = "favicon-img";
      img.src = tab.favIconUrl || getFallbackFavicon(tab.url);
      img.alt = "";
      img.onerror = () => { img.style.display = "none"; };

      const titleSpan = document.createElement("span");
      titleSpan.className = "tab-item-title";
      titleSpan.textContent = tab.title || tab.url;
      titleSpan.title = tab.url;

      const rmBtn = document.createElement("button");
      rmBtn.className = "tab-remove-btn";
      rmBtn.textContent = "✕";
      rmBtn.title = "Remove this tab";
      rmBtn.addEventListener("click", async (e) => {
        e.stopPropagation();
        ws.tabs.splice(idx, 1);
        const updated = ws.tabs.length === 0
          ? workspaces.filter((item) => item.id !== ws.id)
          : workspaces;
        await chrome.storage.local.set({ workspaces: updated });
        renderWorkspaces(searchInput.value.trim().toLowerCase());
      });

      row.addEventListener("click", () => {
        chrome.tabs.create({ url: tab.url });
      });

      row.appendChild(img);
      row.appendChild(titleSpan);
      row.appendChild(rmBtn);
      drawer.appendChild(row);
    });

    info.addEventListener("click", () => {
      drawer.classList.toggle("open");
    });

    card.appendChild(mainRow);
    card.appendChild(drawer);
    workspaceListEl.appendChild(card);
  });
}
