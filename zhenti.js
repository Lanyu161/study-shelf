// 六级阅读真题：选词填空 / 长篇匹配 / 仔细阅读（数据来自 cet6-all-in-one，MIT）
const LETTERS = "ABCDEFGHIJKLMNO".split("");
let PAPERS = [];
let WPAPERS = [];
let TRPAPERS = [];
let cur = 0;
let sec = "cloze";
let SAVED = {};
try { SAVED = JSON.parse(localStorage.getItem("xibao_zt_v1") || "{}") || {}; } catch (e) { SAVED = {}; }

// 错题本
const WKEY = "xibao_wrong_v1";
function loadWrong() { try { return JSON.parse(localStorage.getItem(WKEY) || "{}") || {}; } catch (e) { return {}; } }
function recWrong(id, s, num, your, correct) {
  const w = loadWrong();
  const k = id + "|" + s + "|" + num;
  if (your === correct) { delete w[k]; }
  else { w[k] = { id, sec: s, num: String(num), your: your || "", correct, t: Date.now() }; }
  localStorage.setItem(WKEY, JSON.stringify(w));
}

// 写作 / 翻译 草稿
const DRAFT_KEY = "xibao_zt_draft_v1";
let DRAFTS = {};
try { DRAFTS = JSON.parse(localStorage.getItem(DRAFT_KEY) || "{}") || {}; } catch (e) { DRAFTS = {}; }
function saveDraft(k, v) { DRAFTS[k] = v; localStorage.setItem(DRAFT_KEY, JSON.stringify(DRAFTS)); }

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
function save() { localStorage.setItem("xibao_zt_v1", JSON.stringify(SAVED)); }
function st() {
  const p = PAPERS[cur];
  if (!SAVED[p.id]) SAVED[p.id] = {};
  const s = SAVED[p.id];
  if (!s.cloze) s.cloze = {};
  if (!s.sectionB) s.sectionB = {};
  if (!s.reading) s.reading = {};
  return s;
}

const SECS = [["cloze", "选词填空"], ["sectionB", "长篇匹配"], ["reading", "仔细阅读"], ["writing", "写作"], ["translation", "翻译"]];

Promise.all([
  fetch("en6_reading.json").then((r) => r.json()),
  fetch("en6_writing.json").then((r) => r.json()),
  fetch("en6_translation.json").then((r) => r.json()),
]).then(([a, b, c]) => {
  PAPERS = a.papers;
  WPAPERS = b.papers;
  TRPAPERS = c.papers;
  const sel = $("paperSel");
  PAPERS.forEach((p, i) => {
    const o = document.createElement("option");
    o.value = i;
    o.textContent = `${p.year}年${p.period} ${p.set}`;
    sel.appendChild(o);
  });
  sel.onchange = () => { cur = Number(sel.value); renderChips(); render(); };
  renderChips();
  render();
});

function renderChips() {
  const box = $("secChips");
  box.innerHTML = "";
  SECS.forEach(([k, label]) => {
    const b = document.createElement("button");
    b.className = "chip" + (k === sec ? " on" : "");
    b.textContent = label;
    b.onclick = () => { sec = k; renderChips(); render(); };
    box.appendChild(b);
  });
}

function render() {
  const main = $("zt");
  main.innerHTML = "";
  if (!PAPERS.length) return;
  if (sec === "cloze") renderCloze(main);
  else if (sec === "sectionB") renderB(main);
  else if (sec === "reading") renderReading(main);
  else if (sec === "writing") renderWriting(main);
  else renderTranslation(main);
}

// ---------- 写作 ----------
function findWriting(p) {
  return WPAPERS.find((w) => w.year === p.year && w.period === p.period && w.set === p.set) || WPAPERS[cur];
}
function renderWriting(main) {
  const p = PAPERS[cur];
  const w = findWriting(p);
  if (!w) { main.innerHTML = "<p class='zt-meta'>没找到这套的写作题。</p>"; return; }

  const h = document.createElement("h2");
  h.className = "zt-title";
  h.textContent = `${w.year}年${w.period} ${w.set} · ${w.title}`;
  main.appendChild(h);

  const prompt = document.createElement("div");
  prompt.className = "zt-passage";
  prompt.textContent = w.prompt + (w.opening ? "\n\n开头句：" + w.opening : "");
  main.appendChild(prompt);

  const ta = document.createElement("textarea");
  ta.className = "zt-textarea";
  ta.rows = 8;
  ta.placeholder = "在这里写，自动存本机";
  ta.value = DRAFTS["w_" + w.id] || "";
  ta.oninput = () => saveDraft("w_" + w.id, ta.value);
  main.appendChild(ta);

  const btn = document.createElement("button");
  btn.className = "en-btn";
  btn.textContent = "看写作思路 / 高分句型";
  const tips = document.createElement("div");
  tips.className = "zt-passage";
  tips.hidden = true;
  tips.innerHTML = w.tips || "暂无思路";
  btn.onclick = () => { tips.hidden = !tips.hidden; btn.textContent = tips.hidden ? "看写作思路 / 高分句型" : "收起思路"; };
  main.appendChild(btn);
  main.appendChild(tips);
}

// ---------- 翻译 ----------
function renderTranslation(main) {
  const p = PAPERS[cur];
  const tr = TRPAPERS.find((x) => x.year === p.year && x.period === p.period && x.set === p.set) || TRPAPERS[cur];
  if (!tr) { main.innerHTML = "<p class='zt-meta'>没找到这套的翻译题。</p>"; return; }

  const h = document.createElement("h2");
  h.className = "zt-title";
  h.textContent = `${tr.year}年${tr.period} ${tr.set} · ${tr.title || "翻译"}`;
  main.appendChild(h);

  const orig = document.createElement("div");
  orig.className = "zt-passage";
  orig.textContent = tr.original;
  main.appendChild(orig);

  const ta = document.createElement("textarea");
  ta.className = "zt-textarea";
  ta.rows = 6;
  ta.placeholder = "先自己译，再对参考答案";
  ta.value = DRAFTS["t_" + (tr.id || cur)] || "";
  ta.oninput = () => saveDraft("t_" + (tr.id || cur), ta.value);
  main.appendChild(ta);

  const btn = document.createElement("button");
  btn.className = "en-btn primary";
  btn.textContent = "显示参考译文";
  const ref = document.createElement("div");
  ref.className = "zt-passage";
  ref.hidden = true;
  ref.textContent = tr.reference || "";
  btn.onclick = () => { ref.hidden = !ref.hidden; btn.textContent = ref.hidden ? "显示参考译文" : "收起参考译文"; };
  main.appendChild(btn);
  main.appendChild(ref);

  if (tr.keypoints) {
    const kp = document.createElement("div");
    kp.className = "zt-passage";
    kp.textContent = "要点：" + (typeof tr.keypoints === "string" ? tr.keypoints : JSON.stringify(tr.keypoints));
    main.appendChild(kp);
  }
}

// ---------- 选词填空 ----------
function renderCloze(main) {
  const p = PAPERS[cur], c = p.cloze, ans = p.answers.cloze, sv = st().cloze;
  const tip = document.createElement("p");
  tip.className = "zt-meta";
  tip.textContent = "从词库 A—O 中选词填入 26—35 空，每词只用一次。";
  main.appendChild(tip);

  const bank = document.createElement("div");
  bank.className = "zt-bank";
  c.wordbank.forEach((w) => {
    const sp = document.createElement("span");
    sp.className = "zt-word";
    sp.textContent = w;
    bank.appendChild(sp);
  });
  main.appendChild(bank);

  const ps = document.createElement("div");
  ps.className = "zt-passage";
  const re = /\b(2[6-9]|3[0-5])\b/g;
  let last = 0, m, html = "";
  while ((m = re.exec(c.passage))) {
    const after = c.passage[m.index + m[0].length];
    if (after === "%" || (after && /\d/.test(after))) continue;
    html += esc(c.passage.slice(last, m.index));
    const n = m[1];
    html += `<select class="zt-blank" data-n="${n}" aria-label="第${n}空"><option value="">${n}</option>` +
      LETTERS.map((L) => `<option value="${L}" ${sv[n] === L ? "selected" : ""}>${L}</option>`).join("") + "</select>";
    last = m.index + m[0].length;
  }
  html += esc(c.passage.slice(last));
  ps.innerHTML = html;
  ps.querySelectorAll("select.zt-blank").forEach((s) => {
    s.onchange = () => { sv[s.dataset.n] = s.value; save(); s.classList.remove("right", "wrong"); };
  });
  main.appendChild(ps);

  const bar = document.createElement("div");
  bar.className = "zt-bar";
  const btn = document.createElement("button");
  btn.className = "en-btn primary";
  btn.textContent = "检查答案";
  const reset = document.createElement("button");
  reset.className = "en-btn";
  reset.textContent = "清空重做";
  const score = document.createElement("span");
  score.className = "zt-score";
  bar.appendChild(btn); bar.appendChild(reset); bar.appendChild(score);
  main.appendChild(bar);

  btn.onclick = () => {
    let right = 0; const wrong = [];
    ps.querySelectorAll("select.zt-blank").forEach((s) => {
      const n = s.dataset.n;
      s.classList.remove("right", "wrong");
      recWrong(p.id, "cloze", n, s.value, ans[n]);
      if (s.value === ans[n]) { s.classList.add("right"); right++; }
      else { s.classList.add("wrong"); wrong.push(n + " 应选 " + ans[n]); }
    });
    score.textContent = `答对 ${right}/10` + (wrong.length ? "；" + wrong.join("，") : "，全对！");
  };
  reset.onclick = () => { st().cloze = {}; save(); render(); };
}

// ---------- 长篇阅读匹配 ----------
function renderB(main) {
  const p = PAPERS[cur], b = p.sectionB, ans = p.answers.sectionB, sv = st().sectionB;
  const tip = document.createElement("p");
  tip.className = "zt-meta";
  tip.textContent = "读文章，为 36—45 每题选出对应的段落字母。";
  main.appendChild(tip);

  const art = document.createElement("div");
  art.className = "zt-passage";
  art.textContent = b.article;
  main.appendChild(art);

  const letters = [];
  const lines = b.article.split("\n");
  lines.forEach((ln) => { const m = ln.match(/^([A-Z])\.\s/); if (m) letters.push(m[1]); });
  const pool = letters.length ? letters : LETTERS.slice(0, 15);

  const list = document.createElement("div");
  b.statements.forEach((q) => {
    const box = document.createElement("div");
    box.className = "zt-q";
    box.dataset.num = q.num;
    const qp = document.createElement("p");
    qp.className = "zt-qtext";
    qp.textContent = q.num + ". " + q.statement;
    const sel = document.createElement("select");
    sel.className = "zt-blank";
    sel.innerHTML = `<option value="">选段落</option>` + pool.map((L) => `<option value="${L}" ${sv[q.num] === L ? "selected" : ""}>${L}</option>`).join("");
    sel.onchange = () => { sv[q.num] = sel.value; save(); box.classList.remove("right", "wrong"); };
    box.appendChild(qp); box.appendChild(sel);
    list.appendChild(box);
  });
  main.appendChild(list);

  const bar = document.createElement("div");
  bar.className = "zt-bar";
  const btn = document.createElement("button");
  btn.className = "en-btn primary";
  btn.textContent = "检查答案";
  const reset = document.createElement("button");
  reset.className = "en-btn";
  reset.textContent = "清空重做";
  const score = document.createElement("span");
  score.className = "zt-score";
  bar.appendChild(btn); bar.appendChild(reset); bar.appendChild(score);
  main.appendChild(bar);

  btn.onclick = () => {
    let right = 0; const wrong = [];
    list.querySelectorAll(".zt-q").forEach((box) => {
      const n = box.dataset.num;
      const v = sv[n];
      box.classList.remove("right", "wrong");
      recWrong(p.id, "sectionB", n, v, ans[n]);
      if (v === ans[n]) { box.classList.add("right"); right++; }
      else { box.classList.add("wrong"); wrong.push(n + " 应选 " + ans[n]); }
    });
    score.textContent = `答对 ${right}/10` + (wrong.length ? "；" + wrong.join("，") : "，全对！");
  };
  reset.onclick = () => { st().sectionB = {}; save(); render(); };
}

// ---------- 仔细阅读 ----------
function renderReading(main) {
  const p = PAPERS[cur], r = p.reading, ans = p.answers.reading, sv = st().reading;

  function addPassage(text) {
    const d = document.createElement("div");
    d.className = "zt-passage";
    d.textContent = text;
    main.appendChild(d);
  }
  function addQuestions(qs) {
    qs.forEach((q) => {
      const box = document.createElement("div");
      box.className = "zt-q";
      box.dataset.num = q.num;
      const qt = document.createElement("p");
      qt.className = "zt-qtext";
      qt.textContent = q.num + ". " + q.q;
      box.appendChild(qt);
      q.opts.forEach((opt) => {
        const L = opt.trim().charAt(0);
        const lb = document.createElement("label");
        lb.className = "zt-opt";
        const inp = document.createElement("input");
        inp.type = "radio";
        inp.name = "q" + q.num;
        inp.value = L;
        if (sv[q.num] === L) inp.checked = true;
        inp.onchange = () => { sv[q.num] = L; save(); box.classList.remove("right", "wrong"); };
        lb.appendChild(inp);
        lb.appendChild(document.createTextNode(" " + opt.trim()));
        box.appendChild(lb);
      });
      main.appendChild(box);
    });
  }

  const tip = document.createElement("p");
  tip.className = "zt-meta";
  tip.textContent = "两篇文章、10 道单选；选完点下面「检查答案」。";
  main.appendChild(tip);

  addPassage(r.p1);
  addQuestions(r.p1Questions);
  addPassage(r.p2);
  addQuestions(r.p2Questions);

  const bar = document.createElement("div");
  bar.className = "zt-bar";
  const btn = document.createElement("button");
  btn.className = "en-btn primary";
  btn.textContent = "检查答案";
  const reset = document.createElement("button");
  reset.className = "en-btn";
  reset.textContent = "清空重做";
  const score = document.createElement("span");
  score.className = "zt-score";
  bar.appendChild(btn); bar.appendChild(reset); bar.appendChild(score);
  main.appendChild(bar);

  btn.onclick = () => {
    let right = 0; const wrong = [];
    main.querySelectorAll(".zt-q").forEach((box) => {
      const n = box.dataset.num;
      box.classList.remove("right", "wrong");
      recWrong(p.id, "reading", n, sv[n], ans[n]);
      if (sv[n] === ans[n]) { box.classList.add("right"); right++; }
      else { box.classList.add("wrong"); wrong.push(n + " 应选 " + ans[n]); }
    });
    score.textContent = `答对 ${right}/10` + (wrong.length ? "；" + wrong.join("，") : "，全对！");
  };
  reset.onclick = () => { st().reading = {}; save(); render(); };
}
