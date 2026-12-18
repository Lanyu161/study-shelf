// 数分上册章节页：章 → 节 → 知识点 + 习题（看答案）
let CHAPTERS = [];
let cur = 0;
let q = "";

const $ = (id) => document.getElementById(id);
const ALIAS = { "拉格朗日": "Lagrange", "柯西": "Cauchy", "罗尔": "Rolle", "泰勒": "Taylor", "洛必达": "L'Hospital", "莱布尼茨": "Leibniz", "费马": "Fermat", "欧拉": "Euler", "麦克劳林": "Maclaurin", "佩亚诺": "Peano", "达布": "Darboux", "牛顿": "Newton", "魏尔斯特拉斯": "Weierstrass", "布尔查诺": "Bolzano" };
function hitAny(s, qq) {
  if (hit(s, qq)) return true;
  for (const k in ALIAS) { if (qq.includes(k) && hit(s, ALIAS[k])) return true; }
  return false;
}
const SUBJECT = window.SUBJECT || "数分";
const MW_KEY = "xibao_math_wrong_v1";
function loadMW() { try { return JSON.parse(localStorage.getItem(MW_KEY) || "{}") || {}; } catch (e) { return {}; } }
function saveMW(o) { localStorage.setItem(MW_KEY, JSON.stringify(o)); }

fetch((window.DATA_FILE || "chapters_data.json") + "?t=" + Date.now())
  .then((r) => r.json())
  .then((d) => {
    CHAPTERS = d.chapters;
    const uq = new URLSearchParams(location.search).get("q");
    if (uq) { q = uq; $("search").value = uq; }
    renderChips();
    render();
  });

function renderChips() {
  const box = $("chs");
  box.innerHTML = "";
  CHAPTERS.forEach((c, i) => {
    const b = document.createElement("button");
    b.className = "chip" + (i === cur ? " on" : "");
    b.textContent = c.title.split(" ")[0];
    b.onclick = () => {
      cur = i;
      renderChips();
      render();
    };
    box.appendChild(b);
  });
}

function hit(s, text) {
  if (!text.trim()) return true;
  return s.title.includes(text) || s.points.some((p) => p.includes(text)) ||
    (s.lecture || []).some((p) => p.includes(text)) ||
    s.exercises.some((e) => (e.q + e.a).includes(text));
}

function render() {
  const body = $("body");
  body.innerHTML = "";
    const q2 = q.trim();
  let list;
  if (q2) {
    list = [];
    CHAPTERS.forEach((cc, ci) => {
      cc.sections.forEach((ss) => { if (hitAny(ss, q2)) list.push({ c: cc, s: ss, ci: ci }); });
    });
    if (!list.length) { body.innerHTML = "<p class='tbd'>没找到，换个词试试。</p>"; return; }
  } else {
    const cc = CHAPTERS[cur];
    if (!cc) return;
    list = cc.sections.map((ss) => ({ c: cc, s: ss, ci: cur }));
  }

  let lastCh = -1;
  list.forEach((it) => {
    const c = it.c;
    const s = it.s;
    if (it.ci !== lastCh) {
      lastCh = it.ci;
      const h = document.createElement("h2");
      h.className = "ch-title";
      h.textContent = c.title;
      body.appendChild(h);
    }
    const det = document.createElement("details");
    det.className = "sec-box";
    if (q2) det.open = true;

    const sum = document.createElement("summary");
    sum.textContent = s.title + (s.points.length ? "（" + s.points.length + " 个知识点 · " + s.exercises.length + " 题）" : " · 待补");
    det.appendChild(sum);

    if (s.points.length) {
      const si = c.sections.indexOf(s);
      const mw = loadMW();
      let okN = 0, badN = 0;
      s.exercises.forEach((e, i) => {
        const m = mw[SUBJECT + "|" + c.id + "|" + si + "|" + i];
        if (m && m.status === "ok") okN++;
        else if (m && m.status === "bad") badN++;
      });
      const tot = s.exercises.length;
      if (tot) {
        const mk = document.createElement("div");
        mk.className = "sec-mastery";
        mk.innerHTML = "掌握 " + okN + "/" + tot + ' <div class="bar"><i style="width:' + Math.round(okN / tot * 100) + '%"></i></div>' + (badN ? ' <span class="bad-n">不会 ' + badN + "</span>" : "");
        det.appendChild(mk);
      }
    }

    if (!s.points.length) {
      const p = document.createElement("p");
      p.className = "tbd";
      p.textContent = "这一节的内容还没补上。";
      det.appendChild(p);
    } else {
      const ul = document.createElement("ul");
      ul.className = "pt-list";
      s.points.forEach((p) => {
        const li = document.createElement("li");
        li.innerHTML = fmtText(p).replace(/`([^`]+)`/g, "<code>$1</code>");
        ul.appendChild(li);
      });
      det.appendChild(ul);

      (s.code || []).forEach((cd) => {
        const wrap = document.createElement("div");
        wrap.className = "code-wrap";
        const pre = document.createElement("pre");
        pre.className = "code-block";
        pre.textContent = cd;
        const btn = document.createElement("button");
        btn.className = "code-copy";
        btn.textContent = "复制";
        btn.onclick = () => {
          const done = () => { btn.textContent = "已复制"; setTimeout(() => { btn.textContent = "复制"; }, 1200); };
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(cd).then(done, () => fallbackCopy(cd, done));
          } else { fallbackCopy(cd, done); }
        };
        wrap.appendChild(pre);
        wrap.appendChild(btn);
        det.appendChild(wrap);
      });
      if (s.lecture && s.lecture.length) {
        const lh = document.createElement("h4");
        lh.className = "sec lec-h";
        lh.textContent = "讲解";
        det.appendChild(lh);
        s.lecture.forEach((t) => {
          const p = document.createElement("p");
          p.className = "lec-p";
          p.innerHTML = fmtText(t);
          det.appendChild(p);
        });
      }

      if (s.proofs && s.proofs.length) {
        const ph = document.createElement("h4");
        ph.className = "sec lec-h";
        ph.textContent = "推导（课本）";
        det.appendChild(ph);
        s.proofs.forEach((pr) => {
          const d = document.createElement("div");
          d.className = "proof";
          const h = document.createElement("p");
          h.className = "proof-name";
          h.innerHTML = fmtText(pr.name);
          const b = document.createElement("p");
          b.className = "proof-body";
          b.innerHTML = fmtText(pr.text);
          d.appendChild(h); d.appendChild(b);
          det.appendChild(d);
        });
      }
      (s.tables || []).forEach((t) => {
        const th = document.createElement("h4");
        th.className = "sec lec-h";
        th.textContent = t.title;
        det.appendChild(th);
        const table = document.createElement("table");
        table.className = "fml-table";
        const trh = document.createElement("tr");
        t.head.forEach((h) => { const thc = document.createElement("th"); thc.innerHTML = fmtText(h); trh.appendChild(thc); });
        table.appendChild(trh);
        t.rows.forEach((row) => {
          const tr = document.createElement("tr");
          row.forEach((c) => { const td = document.createElement("td"); td.innerHTML = fmtText(c); tr.appendChild(td); });
          table.appendChild(tr);
        });
        det.appendChild(table);
        if (t.note) { const p = document.createElement("p"); p.className = "tbl-note"; p.textContent = t.note; det.appendChild(p); }
      });

      (s.figures || []).forEach((f) => {
        const fig = document.createElement("figure");
        fig.className = "fig";
        const im = document.createElement("img");
        im.src = f.src;
        im.alt = f.caption;
        im.loading = "lazy";
        const cap = document.createElement("figcaption");
        cap.textContent = f.caption;
        fig.appendChild(im);
        fig.appendChild(cap);
        det.appendChild(fig);
      });

      if (s.exercises.length) {
        const eh = document.createElement("h4");
        eh.className = "sec ex-h";
        eh.textContent = "练习";
        det.appendChild(eh);
        s.exercises.forEach((e, i) => {
          const box = document.createElement("div");
          box.className = "ex-item";
          const eq = document.createElement("p");
          eq.className = "ex-q";
          eq.innerHTML = fmtText((i + 1) + ". " + e.q);
          if (e.classic) {
            const ct = document.createElement("span");
            ct.className = "ex-lv classic";
            ct.textContent = "经典例题";
            eq.prepend(ct);
          }
          if (e.lv) {
            const tag = document.createElement("span");
            tag.className = "ex-lv";
            tag.textContent = e.lv;
            eq.prepend(tag);
          }
          const btn = document.createElement("button");
          btn.className = "ex-btn";
          btn.textContent = "看答案";
          const a = document.createElement("p");
          a.className = "ex-a";
          a.innerHTML = fmtText(e.a);
          a.hidden = true;
          btn.onclick = () => {
            a.hidden = !a.hidden;
            btn.textContent = a.hidden ? "看答案" : "收起";
          };
          box.appendChild(eq);
          box.appendChild(btn);
          box.appendChild(a);

          // 会了 / 不会 → 数学错题本
          const si = c.sections.indexOf(s);
          const mid = SUBJECT + "|" + c.id + "|" + si + "|" + i;
          const markRow = document.createElement("div");
          markRow.className = "ex-mark";
          const okB = document.createElement("button");
          okB.className = "ex-btn ok";
          okB.textContent = "会了";
          const badB = document.createElement("button");
          badB.className = "ex-btn bad";
          badB.textContent = "不会";
          const refresh = () => {
            const mw = loadMW();
            okB.classList.toggle("chosen", !!mw[mid] && mw[mid].status === "ok");
            badB.classList.toggle("chosen", !!mw[mid] && mw[mid].status === "bad");
          };
          okB.onclick = () => {
            const mw = loadMW();
            mw[mid] = Object.assign({}, mw[mid] || {}, { status: "ok", t: Date.now() });
            saveMW(mw); refresh();
          };
          badB.onclick = () => {
            const mw = loadMW();
            mw[mid] = { status: "bad", subject: SUBJECT, cid: c.id, si: si, ei: i, q: e.q, a: e.a, title: c.title, stitle: s.title, t: Date.now() };
            saveMW(mw); refresh();
          };
          refresh();
          markRow.appendChild(okB);
          markRow.appendChild(badB);
          box.appendChild(markRow);

          det.appendChild(box);
        });
      }
    }
    body.appendChild(det);
  });

  // 章末小结（只在单章浏览时显示，搜索时不显示）
  if (!q2) {
    const cc = CHAPTERS[cur];
    if (cc && cc.summary && (cc.summary.must || cc.summary.errors)) {
      const sd = document.createElement("div");
      sd.className = "ch-summary";
      let html = '<h3>本章小结</h3>';
      if (cc.summary.must && cc.summary.must.length) {
        html += '<h4>要背的定理 / 结论</h4><ul>' +
          cc.summary.must.map((x) => '<li>' + fmtText(x) + '</li>').join('') + '</ul>';
      }
      if (cc.summary.errors && cc.summary.errors.length) {
        html += '<h4>最容易错的点</h4><ul>' +
          cc.summary.errors.map((x) => '<li>' + fmtText(x) + '</li>').join('') + '</ul>';
      }
      sd.innerHTML = html;
      body.appendChild(sd);
    }
  }
}

$("search").addEventListener("input", (e) => {
  q = e.target.value;
  render();
});

function fallbackCopy(text, done) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand("copy"); done(); } catch (e) {}
  document.body.removeChild(ta);
}