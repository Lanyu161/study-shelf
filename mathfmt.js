// 把文本里像 a/b 的分数（不含空格）排成上下分数形式
(function () {
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  window.fmtText = function (s) {
    if (!s) return "";
    return esc(s).split(/(\s+)/).map(function (part) {
      if (!part || /\s/.test(part)) return part;
      var m = part.match(/^([^\s\/]+)\/([^\s\/]+)$/);
      if (m) {
        return '<span class="fr"><span class="fn">' + m[1] + '</span><span class="fd">' + m[2] + "</span></span>";
      }
      return part;
    }).join("");
  };
})();
