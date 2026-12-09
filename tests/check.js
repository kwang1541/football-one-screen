// 검사표(tests/cases.md) 10줄을 화면과 같은 처리 코드(docs/app.js)로 돌린다.
// 하나라도 기대와 다르면 종료 코드 1 → Actions 에서 빨강, 배포 안 함.
// 사용: node tests/check.js [--json 결과파일]
const fs = require("fs");
const path = require("path");
const { parseCSV, process: run } = require("../docs/app.js");

const md = fs.readFileSync(path.join(__dirname, "cases.md"), "utf8");
const cases = md.split(/\r?\n/)
  .filter(l => /^\|\s*\d+\s*\|/.test(l))
  .map(l => {
    const [no, sample, kind, expect, why] = l.split("|").slice(1, 6).map(s => s.trim());
    return { no: +no, sample, kind, expect, why };
  });

function actual(c) {
  const rows = parseCSV(fs.readFileSync(path.join(__dirname, "samples", c.sample), "utf8"));
  const r = run(rows, c.kind);
  const m = c.expect.match(/^제외\(줄 (\d+)\):/);
  if (m) {
    const x = r.excluded.find(e => e.줄 === +m[1]);
    return `제외(줄 ${m[1]}): ` + (x ? x.이유.join(" + ") : "(빠지지 않음)");
  }
  if (c.expect.startsWith("제외:")) return "제외: " + r.excluded.map(e => e.이유.join(" + ")).join(" · ");
  if (!r.shown.length) return "해당 기사 없음";
  return "목록: " + r.shown.map(a => `${a.제목}(${a.날짜.slice(5)})`).join(" > ") + ` · ${r.excluded.length}줄 제외`;
}

const fails = [];
for (const c of cases) {
  const got = actual(c);
  if (got !== c.expect) fails.push({ ...c, got });
}
const pass = cases.length - fails.length;
console.log(`검사표 ${cases.length}줄 중 통과 ${pass}`);
for (const f of fails) console.log(`✗ ${f.no}번 줄 · 기대 ${f.expect} · 실제 ${f.got}`);

const i = process.argv.indexOf("--json");
if (i > 0) fs.writeFileSync(process.argv[i + 1], JSON.stringify({ 통과: pass, 전체: cases.length }));
if (cases.length !== 10) { console.log(`✗ 검사표는 10줄이어야 함 (지금 ${cases.length}줄)`); process.exit(1); }
process.exit(fails.length ? 1 : 0);
