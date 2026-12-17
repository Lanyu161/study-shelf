// 英语四六级词库：背新词 / 复习（1,2,4,7,15 天）/ 词表 / 进度存 localStorage
const KEY = "xibao_en_v1";
const INTERVALS = [1, 2, 4, 7, 15];

let WORDS = [];
const state = load();
function load() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { s = null; }
  if (!s) s = { known: {}, learning: {}, today: { date: "", newCount: 0 }, daily: 30, scope: "beyond" };
  if (!s.known) s.known = {};
  if (!s.learning) s.learning = {};
  if (!s.today) s.today = { date: "", newCount: 0 };
  if (!s.daily) s.daily = 30;
  if (!s.scope) s.scope = "beyond";
  if (!s.days) s.days = {};
  return s;
}

function fmtDate(d) {
  const p = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}

function streakDays() {
  let n = 0;
  const d = new Date();
  if (!state.days[fmtDate(d)]) d.setDate(d.getDate() - 1);
  while (state.days[fmtDate(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

function renderCal() {
  const box = $("cal");
  if (!box) return;
  box.innerHTML = "";
  const today = new Date();
  const start = new Date(today);
  start.setDate(today.getDate() - 83);
  const offset = (start.getDay() + 6) % 7; // 周一为一列的第一格
  start.setDate(start.getDate() - offset);
  for (let i = 0; ; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    if (d > today) break;
    const k = fmtDate(d);
    const c = d > today ? 0 : (state.days[k] || 0);
    const cell = document.createElement("i");
    cell.title = k + "：" + c + " 个";
    if (c > 0) cell.className = "l1";
    if (c >= 10) cell.className = "l2";
    if (c >= 30) cell.className = "l3";
    box.appendChild(cell);
  }
}

// 词库范围：beyond=四级核心（高中之外）、all=大纲全量、c6=六级
function scopeWords() {
  if (state.scope === "all") return WORDS;
  if (state.scope === "c6") return WORDS.filter((w) => w.c6);
  return WORDS.filter((w) => w.b);
}
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }

function todayStr() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}
function addDays(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  const p = (x) => String(x).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}
function ensureToday() {
  if (state.today.date !== todayStr()) state.today = { date: todayStr(), newCount: 0 };
}

const $ = (id) => document.getElementById(id);

// 朗读：先用有道词典的发音（英式 type=1 / 美式 type=2），失败再退回浏览器自带语音
let curAudio = null;
function speak(text, lang) {
  const type = lang === "en-GB" ? 1 : 2;
  const url = "https://dict.youdao.com/dictvoice?audio=" + encodeURIComponent(text) + "&type=" + type;
  try {
    if (curAudio) curAudio.pause();
    const a = new Audio(url);
    curAudio = a;
    const p = a.play();
    if (p && p.catch) p.catch(() => fallbackSpeak(text, lang));
  } catch (e) {
    fallbackSpeak(text, lang);
  }
}

function fallbackSpeak(text, lang) {
  if (!("speechSynthesis" in window)) { alert("发音加载失败，检查一下网络。"); return; }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  const voices = window.speechSynthesis.getVoices();
  const v = voices.find((x) => x.lang === lang) || voices.find((x) => x.lang.replace("_", "-").startsWith(lang));
  if (v) u.voice = v;
  u.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

function pronButtons(word, small) {
  const box = document.createElement("span");
  box.className = "pron-box";
  [["英式", "en-GB"], ["美式", "en-US"]].forEach(([label, lang]) => {
    const b = document.createElement("button");
    b.className = "en-pron" + (small ? " small" : "");
    b.textContent = (small ? "" : "🔊 ") + label;
    b.onclick = (e) => { e.stopPropagation(); speak(word, lang); };
    box.appendChild(b);
  });
  return box;
}

function dueCount() {
  const t = todayStr();
  return Object.values(state.learning).filter((v) => v.due <= t).length;
}

function renderStat() {
  ensureToday();
  const knownN = Object.keys(state.known).length;
  const learnN = Object.keys(state.learning).length;
  $("stat").innerHTML =
    `<span>词库 <b>${scopeWords().length}</b></span>` +
    `<span>已认识 <b>${knownN}</b></span>` +
    `<span>学习中 <b>${learnN}</b></span>` +
    `<span>今日新词 <b>${state.today.newCount}/${state.daily}</b></span>` +
    `<span>待复习 <b>${dueCount()}</b></span>` +
    `<span>连续 <b>${streakDays()}</b> 天</span>`;
  $("dailySel").value = String(state.daily);
  if ($("scopeSel")) $("scopeSel").value = state.scope;
  renderCal();
}

// ---------- 卡片 ----------
let session = null; // {mode:"new"|"rev", queue:[...], i:0}

function startNew() {
  ensureToday();
  const left = state.daily - state.today.newCount;
  if (left <= 0) { $("panel").innerHTML = `<p class="en-tip">今天的新词背完啦（${state.daily} 个）。去复习，或者明天再来。</p>`; return; }
  const queue = scopeWords().filter((w) => !state.known[w.w] && !state.learning[w.w]).slice(0, left);
  if (!queue.length) { $("panel").innerHTML = `<p class="en-tip">词库里的新词已经背完了。</p>`; return; }
  session = { mode: "new", queue, i: 0 };
  showCard();
}

function startReview() {
  ensureToday();
  const t = todayStr();
  const queue = WORDS.filter((w) => state.learning[w.w] && state.learning[w.w].due <= t);
  if (!queue.length) { $("panel").innerHTML = `<p class="en-tip">今天没有要复习的词。</p>`; return; }
  session = { mode: "rev", queue, i: 0 };
  showCard();
}

function showCard() {
  const item = session.queue[session.i];
  if (!item) return finishSession();
  const panel = $("panel");
  panel.innerHTML = "";
  const card = document.createElement("div");
  card.className = "wc";

  const word = document.createElement("div");
  word.className = "wc-word";
  word.textContent = item.w;
  const ph = document.createElement("div");
  ph.className = "wc-ph";
  ph.textContent = item.ph || "";
  card.appendChild(word);
  card.appendChild(ph);
  card.appendChild(pronButtons(item.w, false));

  const reveal = document.createElement("button");
  reveal.className = "en-btn primary";
  reveal.textContent = "看释义";

  const back = document.createElement("div");
  back.hidden = true;
  const cn = document.createElement("div");
  cn.className = "wc-cn";
  cn.textContent = item.cn;
  back.appendChild(cn);
  if (item.ex) {
    const ex = document.createElement("div");
    ex.className = "wc-ex";
    const e1 = document.createElement("p"); e1.className = "ex-en"; e1.textContent = item.ex;
    const e2 = document.createElement("p"); e2.className = "ex-cn"; e2.textContent = item.exT || "";
    ex.appendChild(e1); ex.appendChild(e2);
    back.appendChild(ex);
  }

  const btns = document.createElement("div");
  btns.className = "wc-btns";
  const bad = document.createElement("button");
  bad.className = "en-btn bad";
  bad.textContent = session.mode === "new" ? "不认识 · 加入学习" : "忘了 · 重来";
  const good = document.createElement("button");
  good.className = "en-btn good";
  good.textContent = session.mode === "new" ? "认识" : "记得";
  btns.appendChild(bad); btns.appendChild(good);
  back.appendChild(btns);
  card.appendChild(back);
  card.appendChild(reveal);

  reveal.onclick = () => { reveal.hidden = true; back.hidden = false; };
  bad.onclick = () => answer(false);
  good.onclick = () => answer(true);

  const prog = document.createElement("div");
  prog.className = "wc-prog";
  prog.textContent = `${session.mode === "new" ? "新词" : "复习"} ${session.i + 1}/${session.queue.length}`;
  panel.appendChild(prog);
  panel.appendChild(card);
}

function answer(ok) {
  const item = session.queue[session.i];
  if (session.mode === "new") {
    state.today.newCount += 1;
    if (ok) state.known[item.w] = true;
    else state.learning[item.w] = { stage: 0, due: addDays(1) };
  } else {
    const cur = state.learning[item.w] || { stage: 0, due: todayStr() };
    if (ok) {
      const st = cur.stage + 1;
      if (st >= INTERVALS.length) { delete state.learning[item.w]; state.known[item.w] = true; }
      else state.learning[item.w] = { stage: st, due: addDays(INTERVALS[st]) };
    } else {
      state.learning[item.w] = { stage: 0, due: addDays(1) };
    }
  }
  const td = todayStr();
  state.days[td] = (state.days[td] || 0) + 1;
  save();
  session.i += 1;
  renderStat();
  if (session.i >= session.queue.length) finishSession(); else showCard();
}

function finishSession() {
  const done = session.mode === "new" ? "今天这一组新词过完了" : "今天要复习的都过完了";
  session = null;
  $("panel").innerHTML = `<p class="en-tip">${done}。统计已更新。</p>`;
  renderStat();
}

// ---------- 词表 ----------
function showList() {
  session = null;
  const panel = $("panel");
  panel.innerHTML = "";
  const inp = document.createElement("input");
  inp.type = "search";
  inp.className = "en-search";
  inp.placeholder = "搜单词或释义，比如：achieve / 实现";
  const info = document.createElement("p");
  info.className = "en-tip";
  const list = document.createElement("div");
  list.className = "en-list";
  panel.appendChild(inp);
  panel.appendChild(info);
  panel.appendChild(list);

  const render = () => {
    const q = inp.value.trim().toLowerCase();
    const base = scopeWords();
    const items = q ? base.filter((w) => (w.w + " " + w.cn).toLowerCase().includes(q)) : base;
    info.textContent = `共 ${items.length} 个，显示前 120 个`;
    list.innerHTML = "";
    items.slice(0, 120).forEach((w) => {
      const row = document.createElement("div");
      row.className = "en-row";
      const head = document.createElement("div");
      const wd = document.createElement("b"); wd.textContent = w.w;
      const ph = document.createElement("span"); ph.className = "en-row-ph"; ph.textContent = " " + w.ph;
      head.appendChild(wd); head.appendChild(ph);
      head.appendChild(pronButtons(w.w, true));
      const cn = document.createElement("div"); cn.className = "en-row-cn"; cn.textContent = w.cn;
      row.appendChild(head); row.appendChild(cn);
      if (w.ex) {
        const ex = document.createElement("div"); ex.className = "en-row-ex"; ex.textContent = w.ex + " " + (w.exT || "");
        row.appendChild(ex);
      }
      const st = state.known[w.w] ? "已认识" : state.learning[w.w] ? "学习中" : "";
      if (st) { const tag = document.createElement("span"); tag.className = "en-tag"; tag.textContent = st; row.appendChild(tag); }
      list.appendChild(row);
    });
  };
  inp.addEventListener("input", render);
  render();
  inp.focus();
}

// ---------- 导出 / 导入 ----------
function exportState() {
  const blob = new Blob([JSON.stringify(state)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "xibao-en-progress-" + todayStr() + ".json";
  a.click();
  URL.revokeObjectURL(a.href);
}

function importState(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const s = JSON.parse(r.result);
      if (!s || typeof s !== "object") throw new Error("bad");
      state.known = s.known || {};
      state.learning = s.learning || {};
      state.today = s.today || { date: "", newCount: 0 };
      state.daily = s.daily || 30;
      save();
      renderStat();
      $("panel").innerHTML = `<p class="en-tip">导入成功。</p>`;
    } catch (e) {
      alert("这个文件不是有效的进度备份。");
    }
  };
  r.readAsText(file, "utf-8");
}

// ---------- 启动 ----------
$("btnNew").onclick = startNew;
$("btnRev").onclick = startReview;
$("btnList").onclick = showList;
$("btnExport").onclick = exportState;
$("fileImport").onchange = (e) => { if (e.target.files[0]) importState(e.target.files[0]); };
$("dailySel").onchange = (e) => { state.daily = Number(e.target.value); save(); renderStat(); };
$("scopeSel").onchange = (e) => { state.scope = e.target.value; save(); renderStat(); };

fetch("en/words.json")
  .then((r) => r.json())
  .then((d) => {
    WORDS = d.words;
    renderStat();
    $("panel").innerHTML = `<p class="en-tip">点「背新词」开始，或先「词表」逛逛。进度存在这台设备的浏览器里，换设备前记得先「导出」。</p>`;
    // 例句单独加载（文件大，不挡首屏）
    fetch("en/words_ex.json").then((r) => r.json()).then((ex) => {
      WORDS.forEach((w) => { const e = ex[w.w]; if (e) { w.ex = e[0]; w.exT = e[1]; } });
    }).catch(() => {});
  });
