// 数学文本排版：把 a/b 这种分数排成上下形式（支持括号、空格、函数名和连写的多个分数）
(function () {
  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // 能组成「原子词」的字符：拉丁字母、数字、希腊字母、上下标、撇号、阶乘、根号
  var ATOM_RE = /[A-Za-z0-9_*′″!√∛∞\u00b2\u00b3\u00b9\u00bc\u00bd\u00be\u0370-\u03ff\u02b0-\u02ff\u1d00-\u1dbf\u2070-\u209f\u2c7c]/;
  // 这些词后面隔一个空格跟一个量，是整个分子：sin x、ln x、cos 2x ...
  var FUNCS = {sin: 1, cos: 1, tan: 1, cot: 1, sec: 1, csc: 1, arcsin: 1, arccos: 1, arctan: 1,
               sh: 1, ch: 1, th: 1, ln: 1, lg: 1, log: 1, exp: 1, max: 1, min: 1};

  function isAtom(ch) {
    return typeof ch === "string" && ch.length === 1 && ATOM_RE.test(ch);
  }
  function isPh(ch) {
    if (!ch) return false;
    var c = ch.charCodeAt(0);
    return c >= 0xE000 && c <= 0xF8FF;
  }
  function phIndex(ch) {
    return ch.charCodeAt(0) - 0xE000;
  }

  // 把成对的括号组换成占位符，括号里的内容递归排版
  function protect(s, groups) {
    var out = "";
    var i = 0;
    while (i < s.length) {
      var c = s[i];
      if (c === "(" || c === "[" || c === "{") {
        var close = c === "(" ? ")" : c === "[" ? "]" : "}";
        var depth = 0, j = i;
        for (; j < s.length; j++) {
          if (s[j] === c) depth++;
          else if (s[j] === close) {
            depth--;
            if (depth === 0) break;
          }
        }
        if (j < s.length) {
          var inner = fmtPlain(s.slice(i + 1, j));
          var idx = groups.length;
          if (idx > 0xF8FF - 0xE000) { out += c; i++; continue; }
          groups.push({inner: inner, full: c + inner + close});
          out += String.fromCharCode(0xE000 + idx);
          i = j + 1;
          continue;
        }
      }
      out += c;
      i++;
    }
    return out;
  }

  function readLeft(s, pos, groups) {
    var i = pos - 1;
    while (i >= 0 && /\s/.test(s[i])) i--;
    if (i < 0) return null;
    var ch = s[i], start, html;

    if (ch === "|") {
      var open = s.lastIndexOf("|", i - 1);
      if (open < 0) return null;
      start = open;
      html = emit(s.slice(open, i + 1), groups);
    } else if (isPh(ch)) {
      var gi = phIndex(ch);
      if (gi >= groups.length) return null;
      var g = groups[gi];
      start = i;
      html = g.inner; // 整个括号当分子时把外括号去掉
      // 紧贴在前的词：ln(...)、y′(...)、√(...)
      if (i - 1 >= 0 && isAtom(s[i - 1])) {
        var k = i - 1;
        while (k >= 0 && isAtom(s[k])) k--;
        start = k + 1;
        html = esc(s.slice(k + 1, i)) + g.full;
      }
    } else if (isAtom(ch)) {
      var k2 = i;
      while (k2 >= 0 && isAtom(s[k2])) k2--;
      start = k2 + 1;
      html = esc(s.slice(k2 + 1, i + 1));
      // 前面隔着空格有个函数名：sin x、ln x、cos 2x
      var j = k2;
      while (j >= 0 && /\s/.test(s[j])) j--;
      if (j >= 0 && j < k2) {
        var w = j;
        while (w >= 0 && isAtom(s[w])) w--;
        var prev = s.slice(w + 1, j + 1);
        if (FUNCS[prev]) {
          start = w + 1;
          html = esc(prev) + " " + html;
        }
      }
    } else {
      return null;
    }
    return {start: start, html: html};
  }

  function isSuper(ch) {
    return isAtom(ch) && !/[A-Za-z0-9]/.test(ch);
  }

  function readRight(s, pos, groups) {
    var i = pos + 1;
    while (i < s.length && /\s/.test(s[i])) i++;
    if (i >= s.length) return null;
    var ch = s[i], end, html;

    if (ch === "|") {
      var close = s.indexOf("|", i + 1);
      if (close < 0) return null;
      end = close + 1;
      html = emit(s.slice(i, end), groups);
    } else if (isPh(ch)) {
      var gi = phIndex(ch);
      if (gi >= groups.length) return null;
      end = i + 1;
      html = groups[gi].inner;
      // (x+1)² 的指数要留在分母里，这时括号也得留着
      var sup = "";
      while (end < s.length && isSuper(s[end])) {
        sup += esc(s[end]);
        end++;
      }
      if (sup) html = groups[gi].full + sup;
    } else if (isAtom(ch)) {
      var k = i;
      while (k < s.length && isAtom(s[k])) k++;
      var word = s.slice(i, k);
      html = esc(word);
      end = k;
      // 函数调用 / 带撇的变量 / 根号：Q(x)、g′(ξ)、√(n+1)、x′(t)
      if (k < s.length && isPh(s[k])) {
        var gj = phIndex(s[k]);
        if (gj < groups.length) {
          var g = groups[gj];
          var dOp = /^d[A-Za-zα-ωθφ]$/.test(word); // dx/dt 后面的括号不是函数调用
          var call = word.indexOf("′") >= 0 || word === "√" ||
            (word.length <= 4 && !dOp);
          if (call) {
            html += g.full;
            end = k + 1;
            while (end < s.length && isSuper(s[end])) {
              html += esc(s[end]);
              end++;
            }
          }
        }
      }
    } else {
      return null;
    }
    return {end: end, html: html};
  }

  function emit(piece, groups) {
    var out = "";
    for (var i = 0; i < piece.length; i++) {
      var ch = piece[i];
      if (isPh(ch)) {
        var gi = phIndex(ch);
        out += gi < groups.length ? groups[gi].full : esc(ch);
      } else {
        out += esc(ch);
      }
    }
    return out;
  }

  function fmtFlat(s, groups) {
    var out = "";
    var last = 0;
    var i = 0;
    while (true) {
      var slash = s.indexOf("/", i);
      if (slash < 0) break;
      var left = readLeft(s, slash, groups);
      var right = readRight(s, slash, groups);
      if (left && right && left.start >= last && right.end > slash) {
        out += emit(s.slice(last, left.start), groups);
        out += '<span class="fr"><span class="fn">' + left.html +
          '</span><span class="fd">' + right.html + "</span></span>";
        last = right.end;
        i = right.end;
        continue;
      }
      i = slash + 1;
    }
    out += emit(s.slice(last), groups);
    return out;
  }

  function fmtPlain(s) {
    if (!s) return "";
    var groups = [];
    var t = protect(String(s), groups);
    return fmtFlat(t, groups);
  }

  function renderMath(tex) {
    try {
      if (window.katex && window.katex.renderToString) {
        return window.katex.renderToString(tex, {throwOnError: false, strict: "ignore"});
      }
    } catch (e) {}
    return '<span class="math-fallback">' + esc(tex) + "</span>";
  }

  // 含 $...$ 的文本：数学段交给 KaTeX，其余仍走原来的 Unicode 分数排版
  window.fmtText = function (s) {
    if (!s) return "";
    s = String(s);
    if (s.indexOf("$") < 0) return fmtPlain(s);
    var out = "", i = 0;
    while (i < s.length) {
      var j = s.indexOf("$", i);
      if (j < 0) { out += fmtPlain(s.slice(i)); break; }
      var k = s.indexOf("$", j + 1);
      if (k < 0) { out += fmtPlain(s.slice(i)); break; }
      out += fmtPlain(s.slice(i, j));
      out += renderMath(s.slice(j + 1, k));
      i = k + 1;
    }
    return out;
  };
})();
