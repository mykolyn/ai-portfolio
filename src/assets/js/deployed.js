// /deployed/ — the field notebook.
// Scroll drives the paper → blueprint → night → live colour shift and the
// "sketch tightens" interlude; the rest is five small self-contained demos.
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const body = document.body;

requestAnimationFrame(() => body.classList.add("is-loaded"));
// Once a line has drawn itself, drop the dash trick so long paths render to their very end.
document.addEventListener("animationend", (e) => { if (e.target.classList?.contains("draw")) e.target.classList.add("is-drawn"); });

/* ======================================================== tones + scroll */
const TONES = {
  paper:     { bg: [243, 238, 227], fg: [27, 26, 23],    accent: [228, 81, 31],  grid: 0.55 },
  blueprint: { bg: [230, 237, 243], fg: [18, 38, 63],    accent: [217, 72, 15],  grid: 0.8 },
  night:     { bg: [16, 26, 38],    fg: [230, 238, 246], accent: [255, 122, 77], grid: 0.3 },
  live:      { bg: [8, 8, 10],      fg: [242, 238, 231], accent: [255, 106, 61], grid: 0.06 },
};
const acts = $$("[data-act]");
const railLinks = $$("[data-rail] a");
const tighten = $("[data-tighten]");
const displace = $("#wobble feDisplacementMap");
const turbulence = $("#wobble feTurbulence");
const rgb = (c) => `rgb(${c.map(Math.round).join(" ")})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
let wobble = 5;

function update() {
  const vh = innerHeight;
  const centre = vh / 2;
  let i = acts.findIndex((a) => a.getBoundingClientRect().bottom > centre);
  if (i < 0) i = acts.length - 1;
  const cur = TONES[acts[i].dataset.tone];
  let bg = cur.bg, fg = cur.fg, accent = cur.accent, grid = cur.grid;

  // Blend towards a neighbour only in a narrow band around the boundary, so text
  // never sits on a half-blended background for long.
  const band = vh * 0.3;
  const rect = acts[i].getBoundingClientRect();
  const blend = (other, t) => {
    const o = TONES[other.dataset.tone];
    bg = mix(cur.bg, o.bg, t); accent = mix(cur.accent, o.accent, t); grid = cur.grid + (o.grid - cur.grid) * t;
    if (t > 0.5) fg = o.fg;
  };
  if (acts[i + 1] && rect.bottom - centre < band) blend(acts[i + 1], 0.5 * (1 - (rect.bottom - centre) / band));
  else if (acts[i - 1] && centre - rect.top < band) blend(acts[i - 1], 0.5 * (1 - (centre - rect.top) / band));

  const lum = (0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2]) / 255;
  const dark = lum < 0.45;
  body.style.setProperty("--bg", rgb(bg));
  body.style.setProperty("--fg", rgb(fg));
  body.style.setProperty("--accent", rgb(accent));
  body.style.setProperty("--accent-ink", dark ? "#120804" : "#fff");
  body.style.setProperty("--grid", grid.toFixed(3));
  body.classList.toggle("is-dark", dark);

  // The interlude: sketchy boxes straighten into a plan, and the line wobble dies away.
  const tr = tighten.getBoundingClientRect();
  const t = reduceMotion ? 1 : clamp(-tr.top / Math.max(1, tr.height - vh));
  tighten.style.setProperty("--t", (t * t * (3 - 2 * t)).toFixed(3));
  wobble = reduceMotion ? 0 : tr.top > 0 ? 5 : 5 * (1 - clamp(t * 1.25));
  displace.setAttribute("scale", wobble.toFixed(2));
  body.classList.toggle("no-wobble", wobble < 0.15);

  // Rail: highlight the chapter whose section holds the viewport centre.
  const id = acts[i].id || (acts[i] === tighten ? "discovery" : "");
  railLinks.forEach((a) => a.classList.toggle("is-active", a.hash === `#${id}`));
}
let ticking = false;
const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; update(); }); } };
addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", onScroll);
update();

// "Line boil": re-seed the wobble a few times a second so ink looks hand-drawn and alive.
if (!reduceMotion) {
  let seed = 3;
  setInterval(() => {
    if (document.hidden || wobble < 0.15) return;
    seed = (seed % 9) + 1;
    turbulence.setAttribute("seed", seed);
  }, 240);
}

/* ======================================================== cover: the thread */
// One continuous line: a tangle that unravels, calms into a wave, then runs straight.
const thread = $("[data-thread]");
if (thread) {
  let s = 11;
  const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  const pts = Array.from({ length: 34 }, () => [14 + rand() * 300, 12 + rand() * 176]);
  for (let x = 340; x <= 780; x += 20) {
    const u = (x - 340) / 440;
    pts.push([x, 100 + 62 * Math.pow(1 - u, 1.7) * Math.sin(u * 15 + 1.2)]);
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let k = 1; k < pts.length - 1; k++) {
    const mx = (pts[k][0] + pts[k + 1][0]) / 2, my = (pts[k][1] + pts[k + 1][1]) / 2;
    d += ` Q${pts[k][0].toFixed(1)} ${pts[k][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  thread.setAttribute("d", d + " L800 100 H1062");
}

/* ======================================================== 01 the desk */
const desk = $("[data-desk]");
if (desk) {
  const cover = $("[data-cover]", desk);
  const insight = $("[data-insight]", desk);
  const found = $("[data-found]");
  const hint = $("[data-desk-hint]", desk);
  let z = 10, isFound = false;
  cover.style.zIndex = 5;

  const check = (el) => {
    hint.classList.add("is-hidden");
    if (isFound || el !== cover) return;
    if (Math.hypot(el._dx || 0, el._dy || 0) > 80) {
      isFound = true;
      insight.classList.add("is-found");
      found.hidden = false;
    }
  };
  const move = (el, dx, dy) => {
    const max = desk.getBoundingClientRect();
    el._dx = clamp(dx, -max.width, max.width); el._dy = clamp(dy, -max.height, max.height);
    el.style.setProperty("--dx", `${el._dx}px`); el.style.setProperty("--dy", `${el._dy}px`);
  };

  $$("[data-drag]", desk).forEach((el) => {
    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", `${el.dataset.label || el.textContent.trim().replace(/\s+/g, " ").slice(0, 60)}. Draggable: use arrow keys to move.`);
    let sx = 0, sy = 0, ox = 0, oy = 0, active = false;
    el.addEventListener("pointerdown", (e) => {
      active = true; sx = e.clientX; sy = e.clientY; ox = el._dx || 0; oy = el._dy || 0;
      el.setPointerCapture(e.pointerId); el.classList.add("is-dragging"); el.style.zIndex = ++z;
    });
    el.addEventListener("pointermove", (e) => { if (active) move(el, ox + e.clientX - sx, oy + e.clientY - sy); });
    const end = () => { if (!active) return; active = false; el.classList.remove("is-dragging"); check(el); };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("keydown", (e) => {
      const step = { ArrowLeft: [-28, 0], ArrowRight: [28, 0], ArrowUp: [0, -28], ArrowDown: [0, 28] }[e.key];
      if (!step) return;
      e.preventDefault(); el.style.zIndex = ++z;
      move(el, (el._dx || 0) + step[0], (el._dy || 0) + step[1]); check(el);
    });
  });
}

/* ======================================================== 02 the sorter */
const sorter = $("[data-sorter]");
if (sorter) {
  const pile = $("[data-pile]", sorter);
  const trays = $$("[data-tray]", sorter);
  const result = $("[data-sort-result]", sorter);
  const original = pile.innerHTML;
  const NAMES = { real: "Real problem", later: "Later", noise: "Noise" };
  let picked = null, placed = [];

  const pick = (ask) => {
    if (picked) picked.classList.remove("is-picked");
    picked = picked === ask ? null : ask;
    if (picked) picked.classList.add("is-picked");
  };
  const place = (ask, tray) => {
    const li = document.createElement("li");
    li.textContent = ask.textContent;
    $("ul", tray).append(li);
    placed.push({ li, want: ask.dataset.ask, got: tray.dataset.tray, why: ask.dataset.why });
    ask.closest("li").remove();
    picked = null;
    if (!$(".ask", pile)) finish();
  };
  const finish = () => {
    let hits = 0;
    placed.forEach((p) => {
      const ok = p.want === p.got; if (ok) hits++;
      p.li.classList.add(ok ? "is-match" : "is-diff");
      const note = document.createElement("small");
      note.textContent = ok ? p.why : `I’d file this under “${NAMES[p.want]}”. ${p.why}`;
      p.li.append(note);
    });
    result.innerHTML = `<strong>${hits} of ${placed.length}</strong> the way I’d call it. ${hits >= 5 ? "You’d be good at this." : "Reasonable people disagree. That’s what the discovery week is for."} <button type="button" data-again>Sort again</button>`;
  };
  const reset = () => { pile.innerHTML = original; trays.forEach((t) => ($("ul", t).innerHTML = "")); result.textContent = ""; placed = []; picked = null; bind(); };

  function bind() {
    $$(".ask", pile).forEach((ask) => {
      let sx = 0, sy = 0, down = false, dragging = false, over = null;
      ask.addEventListener("pointerdown", (e) => {
        if (e.pointerType !== "mouse") return; // touch + pen: tap a card, then tap a tray
        down = true; dragging = false; sx = e.clientX; sy = e.clientY; ask.setPointerCapture(e.pointerId);
      });
      ask.addEventListener("pointermove", (e) => {
        if (!down) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (!dragging && Math.hypot(dx, dy) > 6) { dragging = true; ask.classList.add("is-dragging"); }
        if (!dragging) return;
        ask.style.translate = `${dx}px ${dy}px`;
        const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-tray]") || null;
        if (hit !== over) { over?.classList.remove("is-over"); hit?.classList.add("is-over"); over = hit; }
      });
      const up = () => {
        if (!down) return; down = false;
        if (!dragging) return;
        ask.classList.remove("is-dragging"); ask.style.translate = "";
        ask._justDragged = true; setTimeout(() => (ask._justDragged = false), 0);
        if (over) { over.classList.remove("is-over"); place(ask, over); over = null; }
      };
      ask.addEventListener("pointerup", up);
      ask.addEventListener("pointercancel", up);
      ask.addEventListener("click", () => { if (!ask._justDragged) pick(ask); });
    });
  }
  bind();
  trays.forEach((tray) => {
    const drop = () => { if (picked) place(picked, tray); };
    tray.addEventListener("click", drop);
    tray.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); drop(); } });
  });
  result.addEventListener("click", (e) => { if (e.target.closest("[data-again]")) reset(); });
}

/* ======================================================== 03A search (BM25) */
const STOP = new Set("a an the and or but of to in on for with is are was were be been it its this that these those as at by from i my me you your we our they them he she do does did how what when where why which who can could should would not no so if then than too very just about into over out up".split(" "));
const stem = (w) => w.replace(/(ing|ed|es|s)$/, (m) => (w.length - m.length >= 3 ? "" : m));
const tokens = (text) => (text.toLowerCase().match(/[a-z0-9]+/g) || []).filter((w) => !STOP.has(w)).map(stem);

const searchEl = $("[data-search]");
if (searchEl) {
  const input = $("[data-q]", searchEl);
  const out = $("[data-results]", searchEl);
  let docs = null, df = new Map(), avg = 1, loading = null;

  const load = () => loading || (loading = fetch(searchEl.dataset.index).then((r) => r.json()).then((pages) => {
    docs = pages.flatMap((pg) => pg.p.map((text) => {
      const tk = tokens(text), tf = new Map();
      tk.forEach((w) => tf.set(w, (tf.get(w) || 0) + 1));
      return { text, title: pg.t, kind: pg.k, url: pg.u, tf, len: tk.length };
    }));
    docs.forEach((d) => d.tf.forEach((_, w) => df.set(w, (df.get(w) || 0) + 1)));
    avg = docs.reduce((a, d) => a + d.len, 0) / docs.length;
  }));

  const run = async (q) => {
    await load();
    const terms = [...new Set(tokens(q))];
    if (!terms.length) { out.innerHTML = ""; return; }
    const k1 = 1.4, b = 0.75, N = docs.length;
    const ranked = docs.map((d) => {
      let score = 0;
      for (const t of terms) {
        const f = d.tf.get(t); if (!f) continue;
        const idf = Math.log(1 + (N - df.get(t) + 0.5) / (df.get(t) + 0.5));
        score += idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * d.len / avg));
      }
      return { d, score };
    }).filter((r) => r.score > 0).sort((a, b2) => b2.score - a.score);

    const seen = new Map(), top = [];
    for (const r of ranked) { // at most two passages per page, so results stay varied
      const n = seen.get(r.d.url) || 0;
      if (n >= 2) continue;
      seen.set(r.d.url, n + 1); top.push(r);
      if (top.length === 3) break;
    }
    if (!top.length) { out.innerHTML = `<li class="empty">Nothing in the notebook about that. (A good system says so instead of guessing.)</li>`; return; }
    const hit = new Set(terms);
    out.innerHTML = top.map((r, n) => {
      const text = esc(r.d.text).replace(/[A-Za-z0-9]+/g, (w) => (hit.has(stem(w.toLowerCase())) && !STOP.has(w.toLowerCase()) ? `<mark>${w}</mark>` : w));
      return `<li style="--n:${n}">${text}<a href="${r.d.url}"><span>${esc(r.d.kind)} · ${esc(r.d.title)}</span><span>score ${r.score.toFixed(2)} →</span></a></li>`;
    }).join("");
  };

  let timer;
  input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => run(input.value), 140); });
  $("[data-q-chips]", searchEl).addEventListener("click", (e) => {
    const chip = e.target.closest(".chip"); if (!chip) return;
    input.value = chip.textContent; run(input.value);
  });
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); if (!input.value) { input.value = "confidence scores"; run(input.value); } } }, { rootMargin: "200px" }).observe(searchEl);
}

/* ======================================================== 03B triage (rules) */
const triageEl = $("[data-triage]");
if (triageEl) {
  const RULES = [
    { level: 3, label: "red flag", re: /\b(chest (pain|tightness|pressure)|short(ness)? of breath|can'?t breathe|trouble breathing|faint(ed|ing)?|passed out|severe bleeding|coughing (up )?blood|slurred speech|numb(ness)? (in|on) (my|one|the)|suicid\w*|overdos\w*|allergic reaction|swelling of (my |the )?(face|throat|tongue))\b/gi },
    { level: 2, label: "symptom", re: /\b(fever( of \d{2,3}(\.\d)?)?|rash|vomit\w*|diarrh\w*|dizz\w*|migraine|infection|swollen|swelling|wheez\w*|pain(ful)?|bleeding|cough\w*|sore throat|ear ?ache|burning)\b/gi },
    { level: 1, label: "admin", re: /\b(refill|prescription|appointment|reschedul\w*|form|letter|referral|billing|insurance|results?)\b/gi },
  ];
  const DURATION = /\b(since (this morning|last night|yesterday|\w+day)|for (the (past|last) |about |over )?(\d+|a|two|three|four|five|six|several|a few) (hour|day|week|month)s?|\d+ (hour|day|week|month)s?)\b/gi;
  const MEDS = /\b(lisinopril|metformin|ibuprofen|insulin|warfarin|amoxicillin|albuterol|atorvastatin|aspirin|prednisone|levothyroxine)\b/gi;
  const OUTCOME = {
    3: ["high", "High", "Same-day nurse callback · flag the on-call clinician"],
    2: ["medium", "Medium", "Nurse review within 24 hours"],
    1: ["low", "Low", "Admin queue · no clinical review needed"],
    0: ["unsure", "Needs your eyes", "No clinical or admin signals found. Not guessing; routing to a person."],
  };
  const msg = $("[data-msg]", triageEl), note = $("[data-note]", triageEl);

  const draft = () => {
    const text = msg.value;
    const spans = [];
    let level = 0;
    for (const r of RULES) for (const m of text.matchAll(r.re)) { spans.push([m.index, m.index + m[0].length, r.level]); level = Math.max(level, r.level); }
    spans.sort((a, b) => a[0] - b[0] || b[2] - a[2]);
    let html = "", pos = 0;
    const evidence = [];
    for (const [s, e, lv] of spans) {
      if (s < pos) continue;
      html += esc(text.slice(pos, s)) + (lv === level ? `<mark>${esc(text.slice(s, e))}</mark>` : esc(text.slice(s, e)));
      if (lv === level) evidence.push(text.slice(s, e).toLowerCase());
      pos = e;
    }
    html += esc(text.slice(pos));
    const dur = [...text.matchAll(DURATION)].map((m) => m[0]);
    const meds = [...text.matchAll(MEDS)].map((m) => m[0].toLowerCase());
    const [cls, label, route] = OUTCOME[level];
    note.innerHTML = text.trim()
      ? `<div class="note__top"><span class="badge badge--${cls}">${label}</span><span class="note__route">${route}</span></div>
         <p class="note__quote">${html}</p>
         <dl><dt>Evidence</dt><dd>${evidence.length ? esc([...new Set(evidence)].join(", ")) : "none found"}</dd>
         <dt>Duration</dt><dd>${dur.length ? esc(dur.join(", ")) : "not stated"}</dd>
         <dt>Medications</dt><dd>${meds.length ? esc([...new Set(meds)].join(", ")) : "none mentioned"}</dd></dl>`
      : `<p class="dim">Type a message above.</p>`;
  };
  msg.addEventListener("input", draft);
  $("[data-msg-chips]", triageEl).addEventListener("click", (e) => {
    const chip = e.target.closest(".chip"); if (!chip) return;
    msg.value = chip.dataset.text; draft();
  });
  draft();
}

/* ======================================================== 03C reconciliation */
const reconEl = $("[data-recon]");
if (reconEl) {
  const INVOICES = [
    { id: "INV-1041", vendor: "Acme Supplies Ltd", amount: 1250.0 },
    { id: "INV-1042", vendor: "Borealis Freight", amount: 980.0 },
    { id: "INV-1043", vendor: "Cedar & Co Limited", amount: 2400.0 },
    { id: "INV-1044", vendor: "Delta Print Shop", amount: 310.5 },
    { id: "INV-1045", vendor: "Evergreen Catering", amount: 615.0 },
  ];
  const BANK = [
    { desc: "ACME SUPPLIES LIMITED", amount: 1250.0 },
    { desc: "BOREALIS FRT", amount: 960.4 },
    { desc: "CEDAR AND CO", amount: 1200.0 },
    { desc: "CEDAR AND CO", amount: 1200.0 },
    { desc: "DELTA PRNT SHP", amount: 310.5 },
    { desc: "EVRGRN HOLDINGS", amount: 651.0 },
  ];
  const money = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const SUFFIX = new Set(["ltd", "limited", "inc", "co", "and", "holdings", "llc", "corp"]);
  const words = (s) => (s.toLowerCase().match(/[a-z]+/g) || []);
  const core = (s) => words(s).filter((w) => !SUFFIX.has(w));
  const skeleton = (w) => w[0] + w.slice(1).replace(/[aeiou]/g, "");
  const isSubseq = (a, b) => { let i = 0; for (const ch of b) if (ch === a[i]) i++; return i === a.length; };
  const alike = (a, b) => { const x = skeleton(a), y = skeleton(b); return a === b || isSubseq(x, y) || isSubseq(y, x); };
  const nameScore = (bank, inv) => {
    const bt = core(bank), it = core(inv); if (!bt.length || !it.length) return 0;
    return bt.filter((w) => it.some((v) => alike(w, v))).length / bt.length;
  };
  const near = (a, b) => Math.abs(a - b) < 0.011;
  const digits = (n) => n.toFixed(2).replace(".", "").split("").sort().join("");

  const proposals = INVOICES.map((inv) => {
    const cands = BANK.filter((b) => nameScore(b.desc, inv.vendor) >= 0.5);
    const exact = cands.find((b) => near(b.amount, inv.amount));
    if (exact) {
      const same = core(exact.desc).join(" ") === core(inv.vendor).join(" ");
      return { inv, lines: [exact], conf: "high", why: same ? "Exact amount. Name differs only by a suffix (Ltd vs Limited)." : "Exact amount. Vendor name is abbreviated on the bank feed." };
    }
    const disc = cands.find((b) => near(b.amount, inv.amount * 0.98));
    if (disc) return { inv, lines: [disc], conf: "medium", why: `Amount matches after a 2% early-payment discount (${money(inv.amount)} → ${money(disc.amount)}).` };
    if (cands.length > 1 && near(cands.reduce((a, b) => a + b.amount, 0), inv.amount)) return { inv, lines: cands, conf: "high", why: `${cands.length} partial payments add up to the invoice total.` };
    const swap = cands.find((b) => digits(b.amount) === digits(inv.amount));
    if (swap) return { inv, lines: [swap], conf: "low", why: `Vendor matches but the amount doesn’t (${money(swap.amount)} vs ${money(inv.amount)}). Possibly transposed digits. Needs your eyes.` };
    return { inv, lines: [], conf: "low", why: "No plausible match found." };
  });

  const rows = $("[data-recon-rows]", reconEl), tally = $("[data-recon-tally]", reconEl);
  const LABEL = { high: "high confidence", medium: "medium", low: "low: check" };
  rows.innerHTML = proposals.map((p, i) => `
    <div class="rrow" data-row="${i}">
      <div><span class="mono">${p.inv.id}</span><b>${esc(p.inv.vendor)}</b>${money(p.inv.amount)}</div>
      <div>${p.lines.map((l) => `<span class="mono">BANK</span><b>${esc(l.desc)}</b>${money(l.amount)}`).join("<br>") || "<span class='dim'>no bank line</span>"}</div>
      <div class="rrow__why"><i class="conf--${p.conf}">${LABEL[p.conf]}</i>${esc(p.why)}</div>
      <div class="rrow__act"><button class="yes" data-do="approved">Approve</button><button data-do="rejected">Reject</button></div>
    </div>`).join("");
  const count = () => {
    const a = $$(".is-approved", rows).length, r = $$(".is-rejected", rows).length;
    tally.textContent = `${a} approved · ${r} rejected · ${proposals.length - a - r} waiting · 0 written without approval`;
  };
  rows.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-do]"); if (!btn) return;
    const row = btn.closest(".rrow"), state = btn.dataset.do;
    row.classList.add(`is-${state}`);
    btn.parentElement.outerHTML = `<div class="rrow__done ${state === "approved" ? "conf--high" : ""}">${state === "approved" ? "✓ written to ledger" : "✕ sent back to a human"}</div>`;
    count();
  });
  count();
}

/* ======================================================== 04 evals */
const suite = $("[data-suite]");
if (suite) {
  const FLAGS = [3, 12, 20];
  const VERSIONS = [
    { fails: [1, 5, 8, 10, 15, 18, 22], cls: "is-hold", head: "Hold", text: "Not good enough to put in front of a nurse yet. Keep iterating." },
    { fails: [5, 15, 22], cls: "is-ship", head: "Clear to pilot", text: "Three misses, none of them on a red-flag case. Safe to try with real users." },
    { fails: [12, 15], cls: "is-block", head: "Build blocked", text: "The score went up, but it under-triaged a red-flag case. The average improved while the thing that matters broke. This is why the gate exists." },
  ];
  const grid = $("[data-cases]", suite), score = $("[data-score]", suite), verdict = $("[data-verdict]", suite);
  grid.innerHTML = Array.from({ length: 24 }, (_, i) => `<i class="case${FLAGS.includes(i) ? " is-flag" : ""}" style="--n:${i}"></i>`).join("");
  const cases = $$(".case", grid);
  let shown = 0, raf;
  const show = (v) => {
    const ver = VERSIONS[v];
    cases.forEach((c, i) => { const fail = ver.fails.includes(i); c.classList.toggle("is-fail", fail); c.classList.toggle("is-pass", !fail); });
    $$(".vbtn", suite).forEach((b, i) => { b.classList.toggle("is-active", i === v); b.setAttribute("aria-pressed", i === v); });
    verdict.className = `suite__verdict ${ver.cls}`;
    verdict.innerHTML = `<b>${ver.head}</b>${ver.text}`;
    const target = 24 - ver.fails.length, from = shown, t0 = performance.now();
    cancelAnimationFrame(raf);
    const step = (now) => {
      const t = reduceMotion ? 1 : clamp((now - t0) / 700);
      shown = Math.round(from + (target - from) * (1 - Math.pow(1 - t, 3)));
      score.textContent = shown;
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  suite.addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b) show(Number(b.dataset.v)); });
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); show(0); } }, { threshold: 0.35 }).observe(suite);
}

/* ======================================================== 05 production */
const system = $("[data-system]");
if (system) {
  const svg = $("svg", system);
  if (reduceMotion) svg.pauseAnimations?.();
  const tick = $("[data-tick]");
  let n = Number(tick.dataset.tick), timer;
  new IntersectionObserver(([e]) => {
    clearInterval(timer);
    if (e.isIntersecting && !reduceMotion) timer = setInterval(() => { n += 1 + Math.floor(Math.random() * 3); tick.textContent = n.toLocaleString("en-US"); }, 1300);
  }).observe(system);
}
