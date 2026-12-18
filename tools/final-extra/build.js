// يبني data/final-extra-<grade>.js من أجزاء fx/<grade>*.js
const fs = require('fs'), path = require('path');
const [, , grade, out, title] = process.argv;
const dir = __dirname;
const pre = grade.split('|'); const parts = fs.readdirSync(dir).filter(f => pre.some(p => f.startsWith(p)) && f.endsWith('.js')).sort();
const head = `/* ${title}
   أسئلة إضافية حتى يكفي بنك كل مادة لاختبار نهائي لا تتكرر أسئلته بين المحاولات.
   تُضاف إلى دروس موجودة؛ رقم كل سؤال ثابت (المادة.fx.الوحدةالدرس.الترتيب). ملف مُولَّد من tools/final-extra — عدّل الأجزاء هناك ثم أعد البناء بـ tools/final-extra/build.js. */
(function () {
  const { Q, M, C, T, F } = window.QB;
  const seq = {};
  const add = (sid, uid, lid, list) => {
    const s = (window.SUBJECTS || []).find(x => x.id === sid); if (!s) return;
    const u = s.units.find(x => x.id === uid); const l = u && u.lessons.find(x => x.id === lid); if (!l) return;
    const k = sid + '.fx.' + uid + lid;
    list.forEach(q => { seq[k] = (seq[k] || 0) + 1; const id = k + '.' + seq[k]; if (!l.questions.some(x => x.id === id)) l.questions.push(Object.assign({ id }, q)); });
  };
`;
const body = parts.map(f => fs.readFileSync(path.join(dir, f), 'utf8').replace(/\r\n/g, '\n').replace(/\s+$/, '')).join('\n\n');
fs.writeFileSync(out, head + '\n' + body + '\n})();\n', 'utf8');
console.log('built', out, 'from', parts.join(', '));
