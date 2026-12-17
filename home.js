// 首页：期末倒计时 + 今日任务
(function () {
  const EXAMS = [
    { m: 1, d: 4, s: "16:30–18:30", name: "大学外语" },
    { m: 1, d: 7, s: "10:00–10:40", name: "近现代史" },
    { m: 1, d: 9, s: "08:00–10:00", name: "高等代数" },
    { m: 1, d: 11, s: "08:00–10:00", name: "解析几何" },
    { m: 1, d: 13, s: "14:00–16:00", name: "数学分析" },
  ];
  const SUBJ = [
    ["数分", "chapters_data.json", "chapters.html"],
    ["高代", "gaodai_data.json", "gaodai.html"],
    ["解几", "jiexi_data.json", "jiexi.html"],
    ["高数", "gaoshu_data.json", "gaoshu.html"],
  ];

  function todayStr() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }

  const box = document.getElementById("homeTop");
  if (!box) return;

  // ---- 倒计时 ----
  const now = new Date();
  const cd = document.createElement("div");
  cd.className = "cd-list";
  let first = true;
  EXAMS.forEach((e) => {
    const target = new Date(2027, e.m - 1, e.d, 0, 0, 0);
    const days = Math.ceil((target - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
    const it = document.createElement("div");
    it.className = "cd-item" + (days >= 0 && days <= 3 ? " soon" : "");
    it.innerHTML = `<span class="cd-name">${e.name}</span><span class="cd-date">1/${e.d} ${e.s}</span><span class="cd-days">${days > 0 ? "还有 <b>" + days + "</b> 天" : days === 0 ? "今天" : "已过"}</span>`;
    cd.appendChild(it);
  });
  const h1 = document.createElement("div");
  h1.className = "home-h";
  h1.textContent = "期末倒计时";
  box.appendChild(h1);
  box.appendChild(cd);

  // ---- 今日任务 ----
  const th = document.createElement("div");
  th.className = "home-h";
  th.textContent = "今日任务";
  box.appendChild(th);

  const taskBox = document.createElement("div");
  taskBox.className = "task-list";
  box.appendChild(taskBox);

  const KEY = "xibao_todo_" + todayStr();
  let done = {};
  try { done = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (err) { done = {}; }

  function addTask(id, text, href) {
    const row = document.createElement("label");
    row.className = "task-row" + (done[id] ? " done" : "");
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = !!done[id];
    cb.onchange = () => { done[id] = cb.checked; localStorage.setItem(KEY, JSON.stringify(done)); row.classList.toggle("done", cb.checked); };
    const sp = document.createElement("span");
    sp.textContent = text;
    row.appendChild(cb);
    row.appendChild(sp);
    if (href) {
      const a = document.createElement("a");
      a.href = href;
      a.textContent = "去";
      a.className = "task-go";
      row.appendChild(a);
    }
    taskBox.appendChild(row);
  }

  const day = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(2026, 0, 1)) / 86400000);

  Promise.all(SUBJ.map(([name, file]) => fetch(file).then((r) => r.json()).catch(() => null))).then((arr) => {
    arr.forEach((d, i) => {
      if (!d) return;
      const flat = [];
      d.chapters.forEach((c) => c.sections.forEach((s) => { if (s.points && s.points.length) flat.push(c.id + "|" + s.title); }));
      const pick = flat.length ? flat[day % flat.length] : null;
      if (!pick) return;
      const [cid, title] = pick.split("|");
      const [name, , href] = SUBJ[i];
      addTask("subj" + i, `${name}：第 ${cid} 章 ${title}`, href);
    });
    addTask("en", "英语：背 30 个新词（或把今天的复习做完）", "en.html");
    addTask("wrong", "错题本：把“不会”的题重做一遍", "mathwrong.html");
  }).catch(() => {
    addTask("fallback", "今天没拿到任务列表，去 数分 / 高代 页翻一翻吧", "chapters.html");
  });
})();
