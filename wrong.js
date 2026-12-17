// 错题本：读 xibao_wrong_v1 + en6_reading.json，列出题目、你的答案、正确答案
const WKEY = "xibao_wrong_v1";
const $ = (id) => document.getElementById(id);

function loadWrong() { try { return JSON.parse(localStorage.getItem(WKEY) || "{}") || {}; } catch (e) { return {}; } }
function saveWrong(w) { localStorage.setItem(WKEY, JSON.stringify(w)); }

function snippet(passage, num) {
  const re = new RegExp("(^|[\\s(\\u2014-])" + num + "(?=[\\s.,;:?!)]|$)");
  const m = re.exec(passage);
  if (!m) return "第 " + num + " 空";
  const i = m.index + m[1].length;
  return "…" + passage.slice(Math.max(0, i - 70), i) + "【" + num + "】" + passage.slice(i + num.length, i + num.length + 70) + "…";
}

fetch("en6_reading.json")
  .then((r) => r.json())
  .then((d) => {
    const papers = d.papers;
    const byId = {};
    papers.forEach((p) => { byId[p.id] = p; });
    render(byId);
  });

function render(byId) {
  const box = $("wrongList");
  box.innerHTML = "";
  const wrong = loadWrong();
  const keys = Object.keys(wrong).sort((a, b) => (wrong[a].t || 0) - (wrong[b].t || 0));
  if (!keys.length) {
    box.innerHTML = "<p class='zt-meta'>错题本是空的。去做几套真题吧。</p><a href='zhenti.html'>← 去六级真题</a>";
    return;
  }
  const info = document.createElement("p");
  info.className = "zt-meta";
  info.textContent = `共 ${keys.length} 道错题`;
  box.appendChild(info);

  keys.forEach((k) => {
    const w = wrong[k];
    const p = byId[w.id];
    if (!p) return;
    const card = document.createElement("div");
    card.className = "zt-q wrong";

    const head = document.createElement("div");
    head.className = "zt-meta";
    head.textContent = `${p.year}年${p.period} ${p.set} · ${({ cloze: "选词填空", sectionB: "长篇匹配", reading: "仔细阅读" })[w.sec] || w.sec} · 第 ${w.num} 题`;
    card.appendChild(head);

    const q = document.createElement("p");
    q.className = "zt-qtext";
    if (w.sec === "cloze") {
      q.textContent = snippet(p.cloze.passage, w.num);
    } else if (w.sec === "sectionB") {
      const s = p.sectionB.statements.find((x) => String(x.num) === String(w.num));
      q.textContent = s ? s.statement : "(题面缺失)";
      const art = document.createElement("details");
      const sm = document.createElement("summary");
      sm.textContent = "看文章";
      art.appendChild(sm);
      const ar = document.createElement("div");
      ar.className = "zt-passage";
      ar.textContent = p.sectionB.article;
      art.appendChild(ar);
      card.appendChild(q);
      card.appendChild(art);
      const row = document.createElement("p");
      row.className = "zt-meta";
      row.textContent = `你的答案：${w.your || "（没选）"} · 正确答案：${w.correct}`;
      card.appendChild(row);
      const rm = document.createElement("button");
      rm.className = "en-btn small";
      rm.textContent = "移出错题本";
      rm.onclick = () => { const ww = loadWrong(); delete ww[k]; saveWrong(ww); render(byId); };
      card.appendChild(rm);
      box.appendChild(card);
      return;
    } else {
      const qs = [...p.reading.p1Questions, ...p.reading.p2Questions];
      const s = qs.find((x) => String(x.num) === String(w.num));
      q.textContent = s ? s.q : "(题面缺失)";
    }
    card.appendChild(q);

    const row = document.createElement("p");
    row.className = "zt-meta";
    row.textContent = `你的答案：${w.your || "（没选）"} · 正确答案：${w.correct}`;
    card.appendChild(row);

    const rm = document.createElement("button");
    rm.className = "en-btn small";
    rm.textContent = "移出错题本";
    rm.onclick = () => { const ww = loadWrong(); delete ww[k]; saveWrong(ww); render(byId); };
    card.appendChild(rm);

    box.appendChild(card);
  });
}
