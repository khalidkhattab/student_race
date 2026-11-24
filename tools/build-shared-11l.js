/*
  ينسخ المواد المشتركة من الحادي عشر علمي إلى الحادي عشر أدبي (عربي، إنجليزي، إسلامية، قرآن).
  شغّله بعد أي تعديل على ملفات *-11s.js المشتركة:   node tools/build-shared-11l.js
*/
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', 'data');
const subjects = [['arabic', 'a'], ['english', 'e'], ['islamic', 'i'], ['quran', 'q']];

for (const [name, p] of subjects) {
  let src = fs.readFileSync(path.join(dir, name + '-11s.js'), 'utf8');
  const n = (re) => (src.match(re) || []).length;
  if (n(/grade: 'الصف الحادي عشر علمي'/g) !== 1) throw new Error(name + ': grade line not found once');
  if (n(new RegExp(`id: '${name}11s'`, 'g')) !== 1) throw new Error(name + ': id not found once');
  src = src
    .replace(/grade: 'الصف الحادي عشر علمي'/, "grade: 'الصف الحادي عشر أدبي'")
    .replace(`id: '${name}11s'`, `id: '${name}11l'`)
    .replace(new RegExp(`QB\\.L\\('${p}11su`, 'g'), `QB.L('${p}11lu`)
    .replace(/الصف الحادي عشر علمي/g, 'الصف الحادي عشر (علمي وأدبي)');
  src = `/* ملف مُولَّد تلقائياً من ${name}-11s.js بواسطة tools/build-shared-11l.js — لا تعدّله مباشرة. */\n` + src;
  fs.writeFileSync(path.join(dir, name + '-11l.js'), src);
  console.log('wrote', name + '-11l.js');
}
