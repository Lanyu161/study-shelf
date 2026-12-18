// 把文本里的分数（a/b，也包括 "sin x / x" 这种带空格的）排成上下分数形式
(function () {
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  function fr(n, d) {
    return '<span class="fr"><span class="fn">' + n + '</span><span class="fd">' + d + "</span></span>";
  }
  window.fmtText = function (s) {
    if (!s) return "";
    var saved = [];
    // 带空格的分数，例如 sin x / x、tan 2x / (3x)、|…| / |…|
    var t = String(s).replace(/((?:[A-Za-z]+ )?[^\s]+) \/ ([^\s，。；、？！]+)/g, function (m, a, b) {
      if (/[A-Za-z0-9√|(]/.test(a) && /[A-Za-z0-9√|(]/.test(b) && b.indexOf("|") < 0) {
        saved.push(fr(esc(a), esc(b)));
        return "\u0001" + (saved.length - 1) + "\u0001";
      }
      return m;
    });
    var html = esc(t).split(/(\s+)/).map(function (part) {
      if (!part || /\s/.test(part)) return part;
      var m = part.match(/^([^\s\/]+)\/([^\s\/]+)$/);
      if (m) return fr(m[1], m[2]);
      return part;
    }).join("");
    html = html.replace(/\u0001(\d+)\u0001/g, function (_, i) { return saved[+i]; });
    return html;
  };
})();
