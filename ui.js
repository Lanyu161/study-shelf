// 全站小设置：字号缩放、夜间模式（存在 localStorage）
(function () {
  const KEY = "xibao_ui_v1";
  let st = { zoom: 1, dark: false };
  try { st = Object.assign(st, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
  if (!st.zoom) st.zoom = 1;

  function apply() {
    document.documentElement.style.zoom = st.zoom;
    document.documentElement.classList.toggle("dark", !!st.dark);
  }
  function saveU() { localStorage.setItem(KEY, JSON.stringify(st)); }

  // 尽早应用，减少闪烁
  apply();

  document.addEventListener("DOMContentLoaded", () => {
    const top = document.querySelector(".top");
    if (!top) return;
    const bar = document.createElement("div");
    bar.className = "ui-bar";

    const bMinus = document.createElement("button");
    bMinus.textContent = "A−";
    bMinus.title = "字小一点";
    const bPlus = document.createElement("button");
    bPlus.textContent = "A+";
    bPlus.title = "字大一点";
    const bDark = document.createElement("button");
    bDark.textContent = st.dark ? "☀ 白天" : "☾ 夜间";
    bDark.title = "切换夜间模式";

    bMinus.onclick = () => { st.zoom = Math.max(0.8, Math.round((st.zoom - 0.1) * 100) / 100); saveU(); apply(); };
    bPlus.onclick = () => { st.zoom = Math.min(1.4, Math.round((st.zoom + 0.1) * 100) / 100); saveU(); apply(); };
    bDark.onclick = () => { st.dark = !st.dark; bDark.textContent = st.dark ? "☀ 白天" : "☾ 夜间"; saveU(); apply(); };

    bar.appendChild(bMinus);
    bar.appendChild(bPlus);
    bar.appendChild(bDark);
    top.insertBefore(bar, top.firstChild);
  });
})();
