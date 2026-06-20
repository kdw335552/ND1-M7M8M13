// Shared helpers for the ND1 practical-guide site (M7 / M8 / M13)
// Pure functions + one DOM-wiring routine. Imported by each page's logic class.

const PREFIX = "nd1.progress.";
const TOGGLE_PREFIX = "nd1.toggle.";

export function copyToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text);
  }
  return new Promise((resolve, reject) => {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      resolve();
    } catch (e) {
      reject(e);
    }
  });
}

export function progressGet(moduleKey) {
  try {
    const raw = localStorage.getItem(PREFIX + moduleKey);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}
export function progressSet(moduleKey, obj) {
  try { localStorage.setItem(PREFIX + moduleKey, JSON.stringify(obj)); } catch (e) {}
}
export function progressCount(moduleKey) {
  const cur = progressGet(moduleKey);
  return Object.keys(cur).filter((k) => cur[k]).length;
}
export function progressReset(moduleKey) {
  try { localStorage.removeItem(PREFIX + moduleKey); } catch (e) {}
}

function toggleGet(group) {
  try { return localStorage.getItem(TOGGLE_PREFIX + group); } catch (e) { return null; }
}
function toggleSet(group, val) {
  try { localStorage.setItem(TOGGLE_PREFIX + group, val); } catch (e) {}
}

// ---------------------------------------------------------------------------
// wireGuidePage(root, moduleKey, accent)
//   Attaches all interactive behaviour to a guide page built from data-attrs:
//   • Toggles      : <button data-toggle="GROUP" data-value="V">  /  [data-when="GROUP=V"]
//   • Copy buttons : <button data-copy> inside a [data-codeblock] that contains a <pre>
//   • Checklist    : [data-check="ID"] with child [data-check-box] (and optional [data-check-mark])
//                    + readouts [data-progress-bar] [data-progress-count] [data-progress-pct]
//   • Troubleshoot : <input data-ts-input> filters [data-ts-row]; [data-ts-empty] shown when none
//   • Scroll-spy   : sections [data-section="ID"] highlight TOC links [data-spy="ID"]
// ---------------------------------------------------------------------------
export function wireGuidePage(root, moduleKey, accent) {
  if (!root) return;
  accent = accent || "#2563EB";

  /* ---------- Toggles (OS / track / venv ...) ---------- */
  const groups = {};
  root.querySelectorAll("[data-toggle]").forEach((btn) => {
    const g = btn.getAttribute("data-toggle");
    (groups[g] = groups[g] || []).push(btn);
  });
  Object.keys(groups).forEach((g) => {
    const btns = groups[g];
    const values = btns.map((b) => b.getAttribute("data-value"));
    const saved = toggleGet(g);
    let active = values.includes(saved) ? saved : values[0];

    const apply = (val) => {
      active = val;
      toggleSet(g, val);
      btns.forEach((b) => {
        const on = b.getAttribute("data-value") === val;
        b.setAttribute("aria-selected", on ? "true" : "false");
        b.style.background = on ? "#17181C" : "transparent";
        b.style.color = on ? "#FFFFFF" : "#5A5C66";
        b.style.boxShadow = on ? "0 1px 4px rgba(23,24,28,0.18)" : "none";
      });
      root.querySelectorAll('[data-when]').forEach((panel) => {
        const cond = panel.getAttribute("data-when");
        const m = cond.split("=");
        if (m[0] === g) {
          const allowed = m[1].split("|");
          panel.style.display = allowed.includes(val) ? "" : "none";
        }
      });
    };
    btns.forEach((b) =>
      b.addEventListener("click", () => apply(b.getAttribute("data-value")))
    );
    apply(active);
  });

  /* ---------- Copy buttons ---------- */
  root.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const block = btn.closest("[data-codeblock]") || btn.parentElement;
      const pre = block && block.querySelector("pre, code");
      if (!pre) return;
      copyToClipboard(pre.innerText);
      const label = btn.querySelector("[data-copy-label]") || btn;
      const prev = label.textContent;
      label.textContent = "복사됨";
      btn.style.color = accent;
      setTimeout(() => {
        label.textContent = prev;
        btn.style.color = "";
      }, 1400);
    });
  });

  /* ---------- Checklist + progress ---------- */
  const items = Array.from(root.querySelectorAll("[data-check]"));
  const total = items.length;
  const bar = root.querySelector("[data-progress-bar]");
  const countEl = root.querySelector("[data-progress-count]");
  const pctEl = root.querySelector("[data-progress-pct]");

  const paint = (el, on) => {
    const box = el.querySelector("[data-check-box]");
    const mark = el.querySelector("[data-check-mark]");
    if (box) {
      box.style.background = on ? accent : "transparent";
      box.style.borderColor = on ? accent : "#CBD0DA";
    }
    if (mark) mark.style.opacity = on ? "1" : "0";
    el.style.opacity = on ? "0.62" : "1";
  };
  const updateReadout = () => {
    const done = progressCount(moduleKey);
    const pct = total ? Math.round((done / total) * 100) : 0;
    if (bar) bar.style.width = pct + "%";
    if (countEl) countEl.textContent = done + " / " + total;
    if (pctEl) pctEl.textContent = pct + "%";
  };

  const saved = progressGet(moduleKey);
  items.forEach((el) => {
    const id = el.getAttribute("data-check");
    paint(el, !!saved[id]);
    el.style.cursor = "pointer";
    el.addEventListener("click", () => {
      const cur = progressGet(moduleKey);
      const next = !cur[id];
      if (next) cur[id] = true; else delete cur[id];
      progressSet(moduleKey, cur);
      paint(el, next);
      updateReadout();
    });
  });
  updateReadout();

  /* ---------- Troubleshooting filter ---------- */
  const input = root.querySelector("[data-ts-input]");
  if (input) {
    const rows = Array.from(root.querySelectorAll("[data-ts-row]"));
    const empty = root.querySelector("[data-ts-empty]");
    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      let shown = 0;
      rows.forEach((r) => {
        const hit = !q || r.innerText.toLowerCase().includes(q);
        r.style.display = hit ? "" : "none";
        if (hit) shown++;
      });
      if (empty) empty.style.display = shown ? "none" : "";
    });
  }

  /* ---------- Scroll-spy ---------- */
  const sections = Array.from(root.querySelectorAll("[data-section]"));
  const spies = Array.from(root.querySelectorAll("[data-spy]"));
  if (sections.length && spies.length) {
    const setActive = (id) => {
      spies.forEach((a) => {
        const on = a.getAttribute("data-spy") === id;
        a.style.color = on ? accent : "#8A8C96";
        a.style.fontWeight = on ? "600" : "500";
        a.style.borderLeftColor = on ? accent : "transparent";
      });
    };
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const y = window.scrollY + 120;
        let cur = sections[0];
        for (const s of sections) {
          if (s.offsetTop <= y) cur = s; else break;
        }
        if (cur) setActive(cur.getAttribute("data-section"));
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
}
