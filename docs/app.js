// 국내외 축구 기사 한 화면 — 읽기 → 제외 → 중복 → 정렬·자르기 → 화면
// 규칙 원문: docs/data/RULES.md (화면과 검사가 이 파일 하나를 같이 쓴다)
(function (root) {
  const DATE = /^\d{4}-\d{2}-\d{2}$/;
  const LINK = /^https?:\/\/\S+$/;
  const KINDS = ["국내", "해외"];
  const LIMIT = 10;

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

  // RULES.md 2번 — 앞선 이유 하나만
  function reason(r) {
    if (!r.제목) return "제목 빈칸";
    if (!LINK.test(r.링크 || "")) return "링크 없음·형식 틀림";
    if (!KINDS.includes(r.구분)) return "구분 틀림";
    if (!DATE.test(r.날짜 || "")) return "날짜 형식 틀림";
    if (!r.언론사) return "언론사 빈칸";
    return "";
  }

  function process(rows) {
    const excluded = [], dup = [], ok = [];
    const seen = new Set();
    rows.forEach((r, i) => {
      const why = reason(r);
      if (why) { excluded.push({ ...r, 이유: why }); return; }
      if (seen.has(r.링크)) { dup.push({ ...r, 이유: "중복(같은 링크)" }); return; }
      seen.add(r.링크);
      ok.push({ ...r, 순번: i });
    });
    const groups = KINDS.map(k => {
      const all = ok.filter(r => r.구분 === k)
        .sort((a, b) => b.날짜.localeCompare(a.날짜) || a.순번 - b.순번);
      return { 구분: k, 기사: all.slice(0, LIMIT), 넘침: Math.max(0, all.length - LIMIT) };
    });
    return { 읽은: rows.length, groups, excluded, dup };
  }

  const api = { parseCSV, process, LIMIT };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Brief = api;
})(this);
