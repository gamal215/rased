// ---------- راصد: تحليل نص التلميذ ----------
import { check } from './sahhih.js';

// ربط أسباب صحّح بأسر تدريبات «إملاء» (للوارقة العلاجية)
export const WHY_TO_IMLA = {
  w1: 'hamza-wasl', h5: 'hamza-wasl',
  h1: 'hamza-mid', h2: 'hamza-mid', h3: 'hamza-mid',
  h4: 'hamza-end',
  t1: 'taa', t2: 'taa',
  a1: 'alif-maqsura', a2: 'alif-maqsura', a3: 'alif-maqsura',
  w2: 'alif-fariqa',
  s1: 'lam',
  d1: 'odd', m1: 'odd', g1: 'odd',
};

// أسر لا تقابلها ورقة إملاء (عبارات وفراغات وترقيم) تُعرض في التقرير فقط
const NO_SHEET = new Set(['phrase', 'space', 'punct']);

export function imlaFamilyOf(issue) {
  // كود السبب أولًا: s1 (الـ المنفصلة) تأتي بأسرة space لكن ورقتها «اللام»
  if (issue.why && WHY_TO_IMLA[issue.why]) return WHY_TO_IMLA[issue.why];
  if (NO_SHEET.has(issue.ruleId)) return null;
  if (issue.ruleId === 'verb') return 'taa';
  if (issue.ruleId === 'hamza') return issue.reason.includes('متطرفة') ? 'hamza-end' : 'hamza-mid';
  if (issue.ruleId === 'wasl') return 'hamza-wasl';
  return null;
}

export function analyze(text) {
  const res = check(text);
  const groups = new Map();
  const familyTally = new Map();
  for (const it of res.issues) {
    if (!groups.has(it.ruleId)) groups.set(it.ruleId, { ruleId: it.ruleId, name: it.rule, count: 0, items: [] });
    const g = groups.get(it.ruleId);
    g.count++;
    g.items.push({ original: it.original, suggestion: it.suggestion, reason: it.reason, start: it.start });
    const fam = imlaFamilyOf(it);
    if (fam) familyTally.set(fam, (familyTally.get(fam) || 0) + 1);
  }
  const byRule = [...groups.values()].sort((a, b) => b.count - a.count);
  const imlaTargets = [...familyTally.entries()].sort((a, b) => b[1] - a[1]).map(([fam, count]) => ({ family: fam, count }));
  const rate = res.words ? Math.round((res.issues.length / res.words) * 1000) / 10 : 0;
  return {
    text: res.text,
    words: res.words,
    issueCount: res.issues.length,
    clean: res.clean,
    issues: res.issues,
    byRule,
    imlaTargets,
    ratePer100: rate,
  };
}

// يقطّع النص إلى مقاطع سليمة وأخرى فيها خطأ، لعرضه مُعلَّمًا
export function segments(text, issues) {
  const out = [];
  let at = 0;
  const sorted = [...issues].sort((a, b) => a.start - b.start);
  for (const it of sorted) {
    if (it.start < at) continue; // متداخل مع سابقه (لا يحدث بعد تنقية صحّح)
    if (it.start > at) out.push({ kind: 'ok', text: text.slice(at, it.start) });
    out.push({ kind: 'err', text: text.slice(it.start, it.end), issue: it });
    at = it.end;
  }
  if (at < text.length) out.push({ kind: 'ok', text: text.slice(at) });
  return out;
}

// سطر ملخص للتقرير
export function headline(a) {
  if (a.clean) return 'لا أخطاء مضبوطة في النص (' + a.words + ' كلمة). أحسنت!';
  return `${a.issueCount} ${a.issueCount === 1 ? 'خطأ' : a.issueCount === 2 ? 'خطآن' : 'أخطاء'} في ${a.words} كلمة (${a.ratePer100} لكل ١٠٠ كلمة). أوثق الأسر: ${a.byRule.slice(0, 3).map((g) => g.name).join('، ')}.`;
}
