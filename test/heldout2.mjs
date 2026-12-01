// ---------- المحجوزة ٢: صيغ الخطأ بالتاء المربوطة ----------
// بعد أن أظهرت المحجوزة الأولى أن قاعدة «تاء الفعل» تستهدف صورة الخطأ المكتوبة
// بالتاء المربوطة (اجتمعة) لا بالهاء (اجتمعه)، زُرعت هنا الصورة التي تستهدفها
// القاعدة فعلًا. توقعات مكتوبة قبل التشغيل، وتُشغَّل مرة واحدة.

import { analyze } from '../src/analyze.js';

const TEXTS = [
  { id: 'U1', text: 'اجتمعة التلاميذ في الطابور الصباحي', expect: ['اجتمعة'] },
  { id: 'U2', text: 'اشتركة أخي في مسابقة القراءة', expect: ['اشتركة'] },
  { id: 'U3', text: 'انخفضة درجة الحرارة ليلا', expect: ['انخفضة'] },
  { id: 'U4', text: 'اعتادة التلميذ على النظام والترتيب', expect: ['اعتادة'] },
  { id: 'U5', text: 'اختارة المعلم قائدا للصف', expect: ['اختارة'] },
];

let expected = 0, caught = 0;
const extras = [];
for (const t of TEXTS) {
  const a = analyze(t.text);
  const flagged = a.issues.map((i) => i.original);
  for (const form of t.expect) {
    expected++;
    if (flagged.includes(form)) caught++;
    else console.error(`✗ لم يُمسك: ${t.id}: «${form}»`);
  }
  for (const f of flagged) if (!t.expect.includes(f)) extras.push(`${t.id}: «${f}»`);
}
console.log(`المحجوزة ٢: أمسك ${caught} من ${expected}`);
console.log(extras.length ? `علامات غير متوقعة: ${extras.join(' | ')}` : 'لا علامات غير متوقعة');
