// 数学错题本：读 xibao_math_wrong_v1，列出「不会」的题；支持「重做一遍」随机抽题
const MW_KEY = "xibao_math_wrong_v1";

function loadMW() { try { return JSON.parse(localStorage.getItem(MW_KEY) || "{}") || {}; } catch (e) { return {}; } }
function saveMW(o) { localStorage.setItem(MW_KEY, JSON.stringify(o)); }
function fmt(s) { return window.fmtText ? window.fmtText(s) : s; }

let REDO = null;   // 重做模式的题 key 数组（随机抽的 5 题）；null = 普通列表
let REDO_SHOWN = {}; // 重做模式里已「对答案」的题

function listBad() {
  const mw = loadMW();
  return Object.keys(mw).filter((k) => mw[k] && mw[k].status === "bad");
}

function render() {
  const box = document.getElementById("mw");
  box.innerHTML = "";
  const mw = loadMW();
  const keys = listBad();
  if (!keys.length) {
    box.innerHTML = "<p class='zt-meta'>错题本是空的。去做题吧——练题里点「不会」的题会自己进来。</p>";
    return;
  }
  const order = { "数分": 0, "高代": 1, "解几": 2, "高数": 3, "考研": 4 };
  keys.sort((a, b) => {
    const A = mw[a], B = mw[b];
    return (order[A.subject] || 9) - (order[B.subject] || 9) || (A.cid || 0) - (B.cid || 0) || (A.si || 0) - (B.si || 0) || (A.ei || 0) - (B.ei || 0);
  });

  const info = document.createElement("p");
  info.className = "zt-meta";
  info.textContent = "共 " + keys.length + " 道不会的题。点「看答案」看解析，弄懂后点「会了，移出」。";
  box.appendChild(info);

  const bar = document.createElement("div");
  bar.className = "mw-bar";
  if (REDO) {
    const bAll = document.createElement("button");
    bAll.className = "ex-btn";
    bAll.textContent = "退出重做 · 看全部错题";
    bAll.onclick = () => { REDO = null; REDO_SHOWN = {}; render(); };
    bar.appendChild(bAll);
    const note = document.createElement("span");
    note.className = "zt-meta";
    note.textContent = "重做模式：随机抽了 " + REDO.length + " 道。先在草稿里写，再点「对答案」。";
    bar.appendChild(note);
  } else {
    const bRedo = document.createElement("button");
    bRedo.className = "en-btn small";
    bRedo.textContent = "🔁 重做一遍（随机抽 5 题）";
    bRedo.onclick = () => {
      const sh = keys.slice().sort(() => Math.random() - 0.5).slice(0, 5);
      REDO = sh; REDO_SHOWN = {}; render();
    };
    bar.appendChild(bRedo);
  }
  box.appendChild(bar);

  const show = REDO ? REDO.filter((k) => mw[k] && mw[k].status === "bad") : keys;
  if (REDO && !show.length) {
    const p = document.createElement("p");
    p.className = "zt-meta";
    p.textContent = "抽到的题都已经被你移出错题本了，点上面按钮退出或再抽一轮。";
    box.appendChild(p);
    return;
  }

  show.forEach((k) => {
    const it = mw[k];
    const card = document.createElement("div");
    card.className = "zt-q wrong";
    const head = document.createElement("div");
    head.className = "zt-meta";
    head.textContent = `${it.subject} · ${it.title} · ${it.stitle} · 第 ${(it.ei || 0) + 1} 题`;
    card.appendChild(head);

    const q = document.createElement("p");
    q.className = "zt-qtext";
    q.innerHTML = fmt(it.q);
    card.appendChild(q);

    const moveOut = () => {
      const w = loadMW();
      w[k] = Object.assign({}, w[k], { status: "ok", t: Date.now() });
      saveMW(w);
      render();
    };

    if (REDO) {
      // ---- 重做模式：先写草稿，再对答案 ----
      const ta = document.createElement("textarea");
      ta.className = "ky-area mw-draft";
      ta.placeholder = "在草稿里写你的思路 / 最终答案（只存在本机草稿，不上传）";
      ta.value = it.redo || "";
      ta.oninput = () => { const w = loadMW(); if (w[k]) { w[k].redo = ta.value; saveMW(w); } };
      card.appendChild(ta);

      if (!REDO_SHOWN[k]) {
        const b = document.createElement("button");
        b.className = "ex-btn";
        b.textContent = "对答案";
        b.onclick = () => { REDO_SHOWN[k] = true; render(); };
        card.appendChild(b);
      } else {
        const ans = document.createElement("p");
        ans.className = "ex-a";
        ans.style.display = "block";
        ans.innerHTML = fmt(it.a);
        card.appendChild(ans);
        const row = document.createElement("div");
        row.className = "ex-mark";
        const bOk = document.createElement("button");
        bOk.className = "ex-btn ok";
        bOk.textContent = "✓ 会了，移出";
        bOk.onclick = moveOut;
        const bBad = document.createElement("button");
        bBad.className = "ex-btn bad chosen";
        bBad.textContent = "还不会";
        bBad.onclick = () => { render(); };
        row.appendChild(bOk); row.appendChild(bBad);
        card.appendChild(row);
      }
    } else {
      const det = document.createElement("details");
      const sm = document.createElement("summary");
      sm.textContent = "看答案";
      det.appendChild(sm);
      const ans = document.createElement("p");
      ans.className = "ex-a";
      ans.innerHTML = fmt(it.a);
      det.appendChild(ans);
      card.appendChild(det);

      const btn = document.createElement("button");
      btn.className = "ex-btn";
      btn.textContent = "会了，移出";
      btn.onclick = moveOut;
      card.appendChild(btn);
    }

    box.appendChild(card);
  });
}

render();
