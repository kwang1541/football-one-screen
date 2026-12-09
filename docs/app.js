// 국내외 축구 기사 한 화면 — 읽기 → 제외 → 고른 구분만 → 최신순 → 화면
// 규칙 원문: docs/data/RULES.md (화면과 검사가 이 파일 하나를 같이 쓴다)
(function (root) {
  const DATE = /^\d{4}-\d{2}-\d{2}$/;
  const LINK = /^https?:\/\/\S+$/;
  const KINDS = ["국내", "해외"];

  // 따옴표 안 쉼표까지 처리하는 작은 CSV 읽기
  function parseCSV(text) {
    text = text.replace(/^﻿/, "");
    const rows = [];
    let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') q = false;
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += c;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    const head = (rows.shift() || []).map(h => h.trim());
    return rows
      .filter(r => r.some(v => v.trim() !== ""))
      .map((r, i) => {
        const o = { 줄: i + 2 };
        head.forEach((h, j) => { o[h] = (r[j] === undefined ? "" : r[j]).trim(); });
        return o;
      });
  }

  // RULES.md 2번 — 해당하는 이유를 모두 (요구 이슈 #19: 제목·날짜가 둘 다 비면 둘 다)
  function reasons(r) {
    const out = [];
    if (!r.제목) out.push("제목이 비어 있음");
    if (!r.날짜) out.push("날짜가 비어 있음");
    else if (!DATE.test(r.날짜)) out.push("날짜 형식이 틀림");
    if (!KINDS.includes(r.구분)) out.push("구분이 틀림");
    if (!LINK.test(r.링크 || "")) out.push("링크가 비었거나 틀림");
    return out;
  }

  // kind: "국내" 또는 "해외". 같은 제목·날짜 줄도 합치지 않는다(요구사항서 4절).
  function process(rows, kind) {
    const excluded = [], ok = [];
    rows.forEach((r, i) => {
      const why = reasons(r);
      if (why.length) excluded.push({ ...r, 이유: why });
      else ok.push({ ...r, 순번: i });
    });
    const shown = ok.filter(r => r.구분 === kind)
      .sort((a, b) => b.날짜.localeCompare(a.날짜) || a.순번 - b.순번);
    return { 읽은: rows.length, kind, shown, excluded };
  }

  const api = { parseCSV, process, KINDS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Brief = api;
})(this);
