// 数学错题本：读 xibao_math_wrong_v1，列出「不会」的题
const MW_KEY = "xibao_math_wrong_v1";

function loadMW() { try { return JSON.parse(localStorage.getItem(MW_KEY) || "{}") || {}; } catch (e) { return {}; } }
function saveMW(o) { localStorage.setItem(MW_KEY, JSON.stringify(o)); }

function render() {
  const box = document.getElementById("mw");
  box.innerHTML = "";
  const mw = loadMW();
  const keys = Object.keys(mw).filter((k) => mw[k] && mw[k].status === "bad");
  if (!keys.length) {
    box.innerHTML = "<p class='zt-meta'>错题本是空的。去做题吧——练题里点「不会」的题会自己进来。</p>";
    return;
  }
  const order = { "数分": 0, "高代": 1, "解几": 2, "高数": 3 };
  keys.sort((a, b) => {
    const A = mw[a], B = mw[b];
    return (order[A.subject] || 9) - (order[B.subject] || 9) || A.cid - B.cid || A.si - B.si || A.ei - B.ei;
  });

  const info = document.createElement("p");
  info.className = "zt-meta";
  info.textContent = "共 " + keys.length + " 道不会的题。点「看答案」看解析，弄懂后点「会了，移出」。";
  box.appendChild(info);

  keys.forEach((k) => {
    const it = mw[k];
    const card = document.createElement("div");
    card.className = "zt-q wrong";
    const head = document.createElement("div");
    head.className = "zt-meta";
    head.textContent = `${it.subject} · ${it.title} · ${it.stitle} · 第 ${it.ei + 1} 题`;
    card.appendChild(head);

    const q = document.createElement("p");
    q.className = "zt-qtext";
    q.innerHTML = window.fmtText ? window.fmtText(it.q) : it.q;
    card.appendChild(q);

    const det = document.createElement("details");
    const sm = document.createElement("summary");
    sm.textContent = "看答案";
    det.appendChild(sm);
    const ans = document.createElement("p");
    ans.className = "ex-a";
    ans.innerHTML = window.fmtText ? window.fmtText(it.a) : it.a;
    det.appendChild(ans);
    card.appendChild(det);

    const btn = document.createElement("button");
    btn.className = "ex-btn";
    btn.textContent = "会了，移出";
    btn.onclick = () => {
      const w = loadMW();
      w[k] = Object.assign({}, w[k], { status: "ok", t: Date.now() });
      saveMW(w);
      render();
    };
    card.appendChild(btn);

    box.appendChild(card);
  });
}

render();
