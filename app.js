// 学习架：搜索、分类、点开看大图
let DATA = { cards: [] };
let curCat = "全部";
let curQ = "";

const $ = (id) => document.getElementById(id);

function load() {
  fetch("data.json").then((r) => r.json()).then((d) => {
    DATA = d;
    renderChips();
    render();
  });
}

function cats() {
  const s = new Set(DATA.cards.map((c) => c.category));
  return ["全部", ...s];
}

function renderChips() {
  const box = $("chips");
  box.innerHTML = "";
  cats().forEach((c) => {
    const b = document.createElement("button");
    b.className = "chip" + (c === curCat ? " on" : "");
    b.textContent = c;
    b.onclick = () => {
      curCat = c;
      renderChips();
      render();
    };
    box.appendChild(b);
  });
}

function render() {
  const list = $("list");
  list.innerHTML = "";
  const q = curQ.trim().toLowerCase();
  const items = DATA.cards.filter((c) => {
    if (curCat !== "全部" && c.category !== curCat) return false;
    if (!q) return true;
    return (c.title + c.desc + c.category).toLowerCase().includes(q);
  });
  $("empty").hidden = items.length > 0;
  items.forEach((c) => {
    const el = document.createElement("div");
    el.className = "card";

    const img = document.createElement("img");
    img.className = "thumb";
    img.src = c.img;
    img.alt = c.title;
    img.loading = "lazy";

    const body = document.createElement("div");
    body.className = "body";
    const cat = document.createElement("div");
    cat.className = "cat";
    cat.textContent = c.category;
    const h = document.createElement("h3");
    h.textContent = c.title;
    body.appendChild(cat);
    body.appendChild(h);

    el.appendChild(img);
    el.appendChild(body);
    el.onclick = () => openModal(c);
    list.appendChild(el);
  });
}

function openModal(c) {
  $("big").src = c.img;
  $("big").alt = c.title;
  $("mtitle").textContent = c.title;
  $("mdesc").textContent = c.desc;

  const pts = $("mpoints");
  pts.innerHTML = "";
  if (c.points && c.points.length) {
    const h = document.createElement("h3");
    h.className = "sec";
    h.textContent = "知识点";
    pts.appendChild(h);
    const ul = document.createElement("ul");
    c.points.forEach((p) => {
      const li = document.createElement("li");
      li.textContent = p;
      ul.appendChild(li);
    });
    pts.appendChild(ul);
  }

  const ex = $("mex");
  ex.innerHTML = "";
  if (c.exercises && c.exercises.length) {
    const h = document.createElement("h3");
    h.className = "sec";
    h.textContent = "练习";
    ex.appendChild(h);
    c.exercises.forEach((e, i) => {
      const box = document.createElement("div");
      box.className = "ex-item";
      const q = document.createElement("p");
      q.className = "ex-q";
      q.textContent = (i + 1) + ". " + e.q;
      const btn = document.createElement("button");
      btn.className = "ex-btn";
      btn.textContent = "看答案";
      const a = document.createElement("p");
      a.className = "ex-a";
      a.textContent = e.a;
      a.hidden = true;
      btn.onclick = () => {
        a.hidden = !a.hidden;
        btn.textContent = a.hidden ? "看答案" : "收起";
      };
      box.appendChild(q);
      box.appendChild(btn);
      box.appendChild(a);
      ex.appendChild(box);
    });
  }

  $("modal").hidden = false;
  document.body.style.overflow = "hidden";
}

function closeModal() {
  $("modal").hidden = true;
  document.body.style.overflow = "";
}

$("search").addEventListener("input", (e) => {
  curQ = e.target.value;
  render();
});
$("close").onclick = closeModal;
$("modal").onclick = (e) => {
  if (e.target === $("modal")) closeModal();
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});

load();
