const types = ["article", "site", "video", "paper"];
const form = document.getElementById("resourceForm");
const fields = document.getElementById("resourceFields");
const entriesEl = document.getElementById("resourceEntries");
const count = document.getElementById("resourceCount");
const status = document.getElementById("resourceStatus");

let config;
let dirty = false;
const escapeHtml = (value = "") => String(value)
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&#039;");

async function api(options) {
  const res = await fetch("/api/resources", options);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "request failed");
  return data;
}

function markDirty() {
  dirty = true;
  status.textContent = "unsaved changes";
}

function entryEditor(entry, index) {
  const last = config.entries.length - 1;
  return `
    <section class="section-editor" data-entry="${index}">
      <div class="section-tools">
        <span>${escapeHtml(entry.title || "new link")}</span>
        <span>
          <button class="linklike" type="button" data-action="up" ${index === 0 ? "disabled" : ""}>up</button>
          <button class="linklike" type="button" data-action="down" ${index === last ? "disabled" : ""}>down</button>
          <button class="linklike" type="button" data-action="remove">remove</button>
        </span>
      </div>
      <div class="form-row">
        <label>title<input data-key="title" value="${escapeHtml(entry.title)}" required /></label>
        <label>type<select data-key="type">
          ${types.map(type => `<option value="${type}" ${type === entry.type ? "selected" : ""}>${type}</option>`).join("")}
        </select></label>
      </div>
      <label>url<input type="url" data-key="url" value="${escapeHtml(entry.url)}" placeholder="https://..." required /></label>
      <div class="form-row">
        <label>author / creator (optional)<input data-key="author" value="${escapeHtml(entry.author)}" /></label>
        <label>tags, comma separated<input data-key="tags" value="${escapeHtml(entry.tags.join(", "))}" /></label>
      </div>
      <label>note (optional)<textarea data-key="description">${escapeHtml(entry.description)}</textarea></label>
    </section>
  `;
}

function renderEntries() {
  count.textContent = `(${config.entries.length})`;
  entriesEl.innerHTML = config.entries.map(entryEditor).join("") || '<p class="notice">No links yet. Add your first resource.</p>';
}

function showConfig(value) {
  config = value;
  form.elements.title.value = config.title;
  form.elements.description.value = config.description;
  renderEntries();
}

form.addEventListener("input", event => {
  const input = event.target;
  const section = input.closest("[data-entry]");
  if (section && input.dataset.key) {
    const entry = config.entries[Number(section.dataset.entry)];
    const key = input.dataset.key;
    entry[key] = key === "tags" ? input.value.split(",").map(tag => tag.trim()).filter(Boolean) : input.value;
    if (key === "title") section.querySelector(".section-tools > span").textContent = input.value || "new link";
  } else if (input.name === "title" || input.name === "description") {
    config[input.name] = input.value;
  } else {
    return;
  }
  markDirty();
});

document.getElementById("addResource").addEventListener("click", () => {
  config.entries.push({ title: "", url: "", type: "article", author: "", description: "", tags: [] });
  markDirty();
  renderEntries();
  entriesEl.lastElementChild.querySelector('[data-key="title"]').focus();
});

entriesEl.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button || button.disabled) return;
  const index = Number(button.closest("[data-entry]").dataset.entry);
  if (button.dataset.action === "remove") {
    if (!confirm(`Remove "${config.entries[index].title || "new link"}"?`)) return;
    config.entries.splice(index, 1);
  } else {
    const next = index + (button.dataset.action === "up" ? -1 : 1);
    if (next < 0 || next >= config.entries.length) return;
    [config.entries[index], config.entries[next]] = [config.entries[next], config.entries[index]];
  }
  markDirty();
  renderEntries();
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  fields.disabled = true;
  status.textContent = "saving...";
  try {
    const data = await api({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(config)
    });
    showConfig(data.resources);
    dirty = false;
    status.textContent = "saved content/resources.json + rebuilt public site";
  } catch (error) {
    status.textContent = error.message;
  } finally {
    fields.disabled = false;
  }
});

window.addEventListener("beforeunload", event => {
  if (!dirty) return;
  event.preventDefault();
  event.returnValue = "";
});

api().then(value => {
  showConfig(value);
  form.hidden = false;
  status.textContent = "";
}).catch(error => {
  status.textContent = error.message;
});
