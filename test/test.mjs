// ---------- حزمة اختبارات «راصد» ----------
import { analyze, segments, imlaFamilyOf, headline, WHY_TO_IMLA } from '../src/analyze.js';
import { check } from '../src/sahhih.js';

let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) pass++; else { fail++; console.error('✗', name); } };
const eq = (a, b, name) => ok(a === b, `${name} — متوقع «${b}» لكن وُجد «${a}»`);

// 1) تحليل عينة معلومة
const a1 = analyze('ذهبت الى مدرسه وقابلت مسئول المكتبه');
eq(a1.issueCount, 4, 'عدد الأخطاء في العينة (الى ومسئول أيضًا)');
eq(a1.byRule.length >= 1, true, 'تجميع موجود');
eq(a1.byRule.reduce((s, g) => s + g.count, 0), 4, 'مجموع التجميع = عدد الأخطاء');
eq(a1.clean, false, 'النص غير سليم');
ok(a1.words > 0, 'عدد الكلمات');
ok(a1.imlaTargets.length >= 1, 'هدف علاجي موجود');

// 2) نص سليم
const a2 = analyze('ذهبتُ إلى المدرسةِ وقرأتُ الدرسَ بتمعّنٍ.');
eq(a2.clean, true, 'نص سليم لا أخطاء فيه');
eq(a2.issueCount, 0, 'صفر أخطاء');

// 3) التقرير الحتمي: نفس النص يعطي نفس التحليل
const x = analyze('كتبت رساله الى صديقي عن مسئله الرياضيات');
const y = analyze('كتبت رساله الى صديقي عن مسئله الرياضيات');
eq(JSON.stringify(x), JSON.stringify(y), 'حتمية التحليل');

// 4) المقاطع تعيد بناء النص وتضع العلامات في مواضعها
{
  const a = analyze('هذه مدرسه جميله جدا');
  const segs = segments(a.text, a.issues);
  eq(segs.map((s) => s.text).join(''), a.text, 'المقاطع تعيد بناء النص');
  const errs = segs.filter((s) => s.kind === 'err');
  eq(errs.length, a.issueCount, 'عدد المقاطع الخاطئة = عدد الأخطاء');
  ok(errs.every((s) => s.issue && s.issue.suggestion), 'كل مقطع خاطئ له تصحيح');
  // لا تداخل: المواضع متصاعدة
  let at = 0, mono = true;
  for (const it of a.issues) { if (it.start < at) mono = false; at = it.end; }
  ok(mono, 'لا تداخل بين الأخطاء');
}

// 5) الربط بأسر إملاء
eq(imlaFamilyOf({ ruleId: 'wasl', why: 'w1' }), 'hamza-wasl', 'وصل ← همزة الوصل');
eq(imlaFamilyOf({ ruleId: 'hamza', why: 'h2', reason: 'الهمزة ساكنة وقبلها الضمة' }), 'hamza-mid', 'همزة متوسطة');
eq(imlaFamilyOf({ ruleId: 'hamza', why: null, reason: 'الهمزة متطرفة وقبلها حرف ساكن، فلا حركة قبلها تحملها، فتُكتب على السطر' }), 'hamza-end', 'همزة متطرفة بالسبب');
eq(imlaFamilyOf({ ruleId: 'verb' }), 'taa', 'تاء الفعل ← التاء');
eq(imlaFamilyOf({ ruleId: 'lex', why: 't1' }), 'taa', 'تاء مربوطة');
eq(imlaFamilyOf({ ruleId: 'lex', why: 'a3' }), 'alif-maqsura', 'ألف لينة');
eq(imlaFamilyOf({ ruleId: 'lex', why: 'w2' }), 'alif-fariqa', 'ألف فارقة');
eq(imlaFamilyOf({ ruleId: 'space', why: 's1' }), 'lam', 'الـ التعريف ← اللام');
eq(imlaFamilyOf({ ruleId: 'phrase' }), null, 'العبارات لا ورقة لها');
eq(imlaFamilyOf({ ruleId: 'punct' }), null, 'الترقيم لا ورقة له');

// 6) تغطية كل أكواد الأسباب المعلنة
eq(Object.keys(WHY_TO_IMLA).length, 16, 'عدد أكواد الربط');
for (const [why, fam] of Object.entries(WHY_TO_IMLA)) ok(typeof fam === 'string' && fam.length > 2, `ربط ${why}`);

// 7) الهدف العلاجي يعكس أكثر الأسر خطأ
{
  const a = analyze('مدرسه جميله كبيره صغيره حديقه');
  eq(a.imlaTargets[0].family, 'taa', 'أكثر الأسر: التاء');
  eq(a.imlaTargets[0].count, 5, 'خمس تاءات');
}

// 8) سطر الملخص
ok(headline(analyze('نص سليم تماما')).includes('أحسنت'), 'ملخص النص السليم');
ok(headline(analyze('مدرسه')).includes('1') || headline(analyze('مدرسه')).includes('خطأ'), 'ملخص النص الخاطئ');

// 9) كود why يصل من صحّح المضمّن
{
  const r = check('مدرسه');
  eq(r.issues[0].why, 't1', 'كود السبب يمر مع المسألة');
}

console.log(`نجح ${pass}، فشل ${fail}`);
process.exit(fail ? 1 : 0);
