// 考研真题 · 在线卷：限时、填空自动判分、大题对照参考解答自评
(function () {
  var KEY = "xibao_kaoyan_v1";
  var PAPERS = [];
  var cur = 0;
  var DB = {};
  try { DB = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { DB = {}; }
  var $ = function (id) { return document.getElementById(id); };
  var FT = function (s) { return window.fmtText ? window.fmtText(s) : String(s == null ? "" : s); };

  function save() { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} }
  function st(pid) {
    if (!DB[pid]) DB[pid] = { startedAt: null, submitted: false, answers: {}, self: {} };
    if (!DB[pid].answers) DB[pid].answers = {};
    if (!DB[pid].self) DB[pid].self = {};
    return DB[pid];
  }
  function questions(p) {
    var arr = [];
    p.sections.forEach(function (s) { s.questions.forEach(function (q) { arr.push(q); }); });
    return arr;
  }
  function remaining(p, s) {
    return Math.max(0, Math.ceil((s.startedAt + p.minutes * 60000 - Date.now()) / 1000));
  }
  function mmss(sec) {
    var m = Math.floor(sec / 60), x = sec % 60;
    return (m < 10 ? "0" : "") + m + ":" + (x < 10 ? "0" : "") + x;
  }
  function normAns(s) {
    var sup = "⁰¹²³⁴⁵⁶⁷⁸⁹";
    return String(s || "").trim().toLowerCase()
      .replace(/\s+/g, "")
      .replace(/[，,。.；;、]/g, "")
      .replace(/[−–—－]/g, "-")
      .replace(/（/g, "(").replace(/）/g, ")")
      .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, function (c) { return String(sup.indexOf(c)); })
      .replace(/[×·]/g, "*");
  }
  function isRight(q, val) {
    var v = normAns(val);
    if (!v) return false;
    var acc = (q.accept || [q.answer]).map(normAns);
    return acc.indexOf(v) >= 0;
  }

  function renderBar() {
    var p = PAPERS[cur], s = st(p.id);
    var tb = $("timer");
    if (!s.startedAt) { tb.textContent = ""; return; }
    if (s.submitted) { tb.textContent = "已交卷"; tb.className = "ky-timer ok"; return; }
    var left = remaining(p, s);
    tb.textContent = "⏱ " + mmss(left);
    tb.className = "ky-timer" + (left < 600 ? " low" : "");
  }

  // ---- 错题进数学错题本（跟 chapters.js 共用 xibao_math_wrong_v1） ----
  var MW_KEY = "xibao_math_wrong_v1";
  function loadMW() { try { return JSON.parse(localStorage.getItem(MW_KEY) || "{}") || {}; } catch (e) { return {}; } }
  function saveMW(o) { try { localStorage.setItem(MW_KEY, JSON.stringify(o)); } catch (e) {} }
  function syncWrong(p, s) {
    var mw = loadMW();
    var gi = 0;
    p.sections.forEach(function (sec, si) {
      sec.questions.forEach(function (q) {
        var key = "考研|" + p.id + "|" + q.id;
        var bad = q.type === "fill" ? !isRight(q, s.answers[q.id]) : s.self[q.id] === false;
        if (bad) {
          mw[key] = {
            status: "bad", subject: "考研", cid: p.year, si: si, ei: gi,
            q: q.q, a: "参考答案：" + (q.answer || "") + "\n解析：" + q.sol,
            title: p.title, stitle: sec.title, paper: p.id, qid: q.id, score: q.score, t: Date.now()
          };
        } else if (mw[key] && mw[key].status === "bad") {
          mw[key] = Object.assign({}, mw[key], { status: "ok", t: Date.now() });
        }
        gi++;
      });
    });
    saveMW(mw);
  }

  function submit(p, s) {
    if (s.submitted) return;
    s.submitted = true;
    s.submittedAt = Date.now();
    s.timeUp = remaining(p, s) === 0;
    save();
    syncWrong(p, s);
    render();
  }

  function start(p, s) {
    if (s.startedAt) return;
    s.startedAt = Date.now();
    s.submitted = false;
    save();
    render();
  }

  function renderOverview(p, s) {
    var box = $("ky");
    var qs = questions(p);
    var h = document.createElement("div");
    h.className = "ky-intro";
    var started = s.startedAt && !s.submitted;
    h.innerHTML =
      '<h2>' + FT(p.title) + "</h2>" +
      '<p class="ky-sub">' + FT(p.subtitle) + "</p>" +
      '<p class="ky-meta">共 ' + qs.length + " 题 · 满分 " + p.total + " 分 · 限时 " + p.minutes + " 分钟</p>" +
      '<p class="ky-note">' + FT(p.note || "") + "</p>" +
      '<button class="ky-main-btn" id="kyStartBtn">' + (started ? "继续考试" : "开始考试") + "</button>";
    box.appendChild(h);
    $("kyStartBtn").onclick = function () { start(p, s); };
  }

  function renderExam(p, s) {
    var box = $("ky");
    var started = s.startedAt && !s.submitted;
    if (!started) return false;
    p.sections.forEach(function (sec) {
      var h = document.createElement("h3");
      h.className = "ky-sec-title";
      h.textContent = sec.title;
      box.appendChild(h);
      sec.questions.forEach(function (q) {
        var card = document.createElement("div");
        card.className = "ky-q";
        var head = document.createElement("div");
        head.className = "ky-qhead";
        head.innerHTML = '<span class="ky-qno">' + q.no + ".</span> " +
          '<span class="ky-score">' + q.score + " 分</span>";
        card.appendChild(head);
        var qt = document.createElement("p");
        qt.className = "ky-qtext";
        qt.innerHTML = FT(q.q);
        card.appendChild(qt);
        if (q.type === "fill") {
          var inp = document.createElement("input");
          inp.className = "ky-input";
          inp.type = "text";
          inp.placeholder = "填答案";
          inp.value = s.answers[q.id] || "";
          inp.autocomplete = "off";
          inp.oninput = function () { s.answers[q.id] = inp.value; save(); };
          card.appendChild(inp);
        } else {
          var ta = document.createElement("textarea");
          ta.className = "ky-area";
          ta.placeholder = "草稿 / 答题要点（可选，自己看）";
          ta.value = s.answers[q.id] || "";
          ta.oninput = function () { s.answers[q.id] = ta.value; save(); };
          card.appendChild(ta);
        }
        box.appendChild(card);
      });
    });
    var bar = document.createElement("div");
    bar.className = "ky-actions";
    bar.innerHTML = '<button class="ky-main-btn" id="kySubmitBtn">交卷</button>';
    box.appendChild(bar);
    $("kySubmitBtn").onclick = function () {
      if (confirm("确定交卷吗？交卷后不能再改答案。")) submit(p, s);
    };
    return true;
  }

  function scoreOf(p, s) {
    var auto = 0, autoFull = 0, self = 0, selfFull = 0, selfDone = 0, selfTotal = 0;
    questions(p).forEach(function (q) {
      if (q.type === "fill") {
        autoFull += q.score;
        if (isRight(q, s.answers[q.id])) auto += q.score;
      } else {
        selfFull += q.score;
        selfTotal++;
        if (s.self[q.id] === true) { self += q.score; selfDone++; }
        else if (s.self[q.id] === false) selfDone++;
      }
    });
    return { auto: auto, autoFull: autoFull, self: self, selfFull: selfFull, selfDone: selfDone, selfTotal: selfTotal };
  }

  function renderResult(p, s) {
    var box = $("ky");
    var sc = scoreOf(p, s);
    var head = document.createElement("div");
    head.className = "ky-result-head";
    head.innerHTML =
      "<h2>" + FT(p.title) + " · 成绩</h2>" +
      '<p class="ky-total">总分：<b>' + (sc.auto + sc.self) + "</b> / " + p.total + "</p>" +
      '<p class="ky-meta">填空自动判分：' + sc.auto + " / " + sc.autoFull +
      "　·　大题自评：" + sc.self + " / " + sc.selfFull + "（已评 " + sc.selfDone + " / " + sc.selfTotal + "）</p>" +
      (s.timeUp ? '<p class="ky-note">时间到，已自动交卷。</p>' : "");
    box.appendChild(head);

    p.sections.forEach(function (sec) {
      var h = document.createElement("h3");
      h.className = "ky-sec-title";
      h.textContent = sec.title;
      box.appendChild(h);
      sec.questions.forEach(function (q) {
        var card = document.createElement("div");
        card.className = "ky-q";
        var head2 = document.createElement("div");
        head2.className = "ky-qhead";
        head2.innerHTML = '<span class="ky-qno">' + q.no + ".</span> " +
          '<span class="ky-score">' + q.score + " 分</span>" +
          (q.type === "fill" ? (isRight(q, s.answers[q.id])
            ? ' <span class="ky-ok">✓ 答对</span>' : ' <span class="ky-bad">✗ 答错</span>')
            : (s.self[q.id] === true ? ' <span class="ky-ok">自评：对了</span>'
              : s.self[q.id] === false ? ' <span class="ky-bad">自评：没对</span>' : ' <span class="ky-ok">待自评</span>'));
        card.appendChild(head2);
        var qt = document.createElement("p");
        qt.className = "ky-qtext";
        qt.innerHTML = FT(q.q);
        card.appendChild(qt);

        if (q.type === "fill") {
          var your = document.createElement("p");
          your.className = "ky-your";
          your.innerHTML = "你的答案：" + (s.answers[q.id] ? FT(s.answers[q.id]) : "（空）");
          card.appendChild(your);
        }
        var ans = document.createElement("p");
        ans.className = "ky-ans";
        ans.innerHTML = "<b>参考答案：</b>" + FT(q.answer);
        card.appendChild(ans);

        var det = document.createElement("div");
        det.className = "ky-sol";
        det.innerHTML = "<b>解析：</b>" + FT(q.sol);
        card.appendChild(det);

        if (q.type !== "fill") {
          var self = document.createElement("div");
          self.className = "ky-self";
          var b1 = document.createElement("button");
          b1.className = "ky-self-btn" + (s.self[q.id] === true ? " on" : "");
          b1.textContent = "这一题我对了（+" + q.score + " 分）";
          b1.onclick = function () { s.self[q.id] = true; save(); syncWrong(p, s); render(); };
          var b2 = document.createElement("button");
          b2.className = "ky-self-btn" + (s.self[q.id] === false ? " on" : "");
          b2.textContent = "没做对（0 分）";
          b2.onclick = function () { s.self[q.id] = false; save(); syncWrong(p, s); render(); };
          self.appendChild(b1);
          self.appendChild(b2);
          card.appendChild(self);
        }
        box.appendChild(card);
      });
    });

    var act = document.createElement("div");
    act.className = "ky-actions";
    act.innerHTML = '<a class="ky-main-btn" href="mathwrong.html" style="text-decoration:none">去错题本</a> ' +
      '<button class="ky-main-btn" id="kyRetryBtn">再做一次</button>';
    box.appendChild(act);
    $("kyRetryBtn").onclick = function () {
      if (!confirm("清空这一套的作答，重新开始？")) return;
      DB[p.id] = { startedAt: null, submitted: false, answers: {}, self: {} };
      save(); render();
    };
  }

  function render() {
    var p = PAPERS[cur], s = st(p.id);
    var box = $("ky");
    box.innerHTML = "";
    if (!s.startedAt || s.submitted) {
      if (s.submitted) renderResult(p, s);
      else renderOverview(p, s);
    } else {
      renderExam(p, s);
    }
    renderBar();
  }

  fetch("kaoyan_data.json?t=" + Date.now())
    .then(function (r) { return r.json(); })
    .then(function (d) {
      PAPERS = d.papers || [];
      var sel = $("paperSel");
      PAPERS.forEach(function (p, i) {
        var o = document.createElement("option");
        o.value = i;
        o.textContent = p.title;
        sel.appendChild(o);
      });
      sel.onchange = function () { cur = Number(sel.value); render(); };
      render();
      setInterval(function () {
        var p = PAPERS[cur], s = st(p.id);
        if (!p || !s.startedAt || s.submitted) return;
        if (remaining(p, s) <= 0) { submit(p, s); return; }
        renderBar();
      }, 500);
    });
})();
