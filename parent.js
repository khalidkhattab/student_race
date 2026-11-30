/* إضافات ولي الأمر: الواجبات، مراجعة الأخطاء، التقرير الأسبوعي، المقارنة، تفاصيل الاختبارات،
   أوقات المذاكرة، رسالة التشجيع، ووضع الامتحانات. يُحمَّل بعد game.js وقبل app.js. */
(function () {
  const N = () => window.NQ, Gm = () => window.NQGame;
  const esc = s => N().esc(s == null ? '' : s);
  const num = n => Number(n || 0).toLocaleString('ar-EG');
  const DAY = 864e5;
  const pad = n => String(n).padStart(2, '0');
  const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dayStart = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
  const daysTo = s => Math.round((dayStart(s) - new Date().setHours(0, 0, 0, 0)) / DAY);
  const fdate = s => new Date(dayStart(s)).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
  const hourTxt = h => { h = ((h % 24) + 24) % 24; const t = h === 0 ? 12 : h > 12 ? h - 12 : h; return num(t) + (h < 12 ? ' ص' : ' م'); };
  const firstName = s => String(s || '').trim().split(/\s+/)[0] || '';
  const lvlColor = v => v == null ? 'var(--muted)' : N().gradeOf(v).c;
  const avgOf = rs => rs.length ? Math.round(rs.reduce((a, r) => a + r.pct, 0) / rs.length) : null;
  const subjName = r => { const s = N().subjectById(r.subjectId); return s ? s.name : r.kind === 'daily' ? 'تحدي اليوم' : r.kind === 'duel' ? 'تحدي صديق' : r.kind === 'quick' ? 'تدريب سريع' : '—'; };

  /* ================= 1) الواجبات ================= */
  function keyTitle(s, key) {
    if (key === 'mistakes') return 'مراجعة الأخطاء';
    const [u, l] = key.split('/'); const unit = s.units.find(x => x.id === u); if (!unit) return null;
    if (l === 'exam') return 'الاختبار الشامل – ' + unit.name.split(':')[0];
    const les = unit.lessons.find(x => x.id === l); return les ? les.short + ': ' + les.name : null;
  }
  function taskStatus(p, t) {
    if (t.doneAt) return { done: true, rec: null, late: false };
    const r = p.records.find(r => r.subjectId === t.sid && r.key === t.key && r.date >= t.created);
    if (r) return { done: true, rec: r, late: !!(t.due && r.date >= dayStart(t.due) + DAY) };
    return { done: false, late: !!(t.due && daysTo(t.due) < 0) };
  }
  function dueTxt(due) {
    if (!due) return 'بدون موعد';
    const d = daysTo(due);
    return d < 0 ? -d === 1 ? 'متأخر يوماً' : -d === 2 ? 'متأخر يومين' : `متأخر ${num(-d)} أيام` : d === 0 ? 'آخر موعد اليوم' : d === 1 ? 'آخر موعد غداً' : d === 2 ? 'آخر موعد بعد يومين' : `آخر موعد بعد ${num(d)} أيام`;
  }
  // الواجبات المتكررة: كل أسبوع في يوم محدد يُنشأ واجب جديد بمعرّف ثابت (حتى لا يتكرر عند المزامنة بين الأجهزة)
  const DOWS = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت']; // تُستخدم بعد «كل»
  const lastOcc = dow => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() - dow + 7) % 7)); return d; };
  function runRoutines(p) {
    let added = false;
    (p.routines || []).filter(r => !r.off).forEach(r => {
      const d = lastOcc(r.dow), id = r.id + '-' + ymd(d);
      if (d.getTime() < new Date(r.created).setHours(0, 0, 0, 0)) return;
      p.tasks = p.tasks || [];
      if (p.tasks.some(t => t.id === id) || !N().subjectById(r.sid)) return;
      p.tasks.push({ id, rid: r.id, sid: r.sid, key: r.key, title: r.title, due: ymd(d), created: d.getTime() });
      added = true;
    });
    if (added && p.tasks.length > 60) p.tasks = p.tasks.slice(-60);
    return added;
  }
  const openTasks = p => (p.tasks || []).map(t => ({ t, s: N().subjectById(t.sid), st: taskStatus(p, t) }))
    .filter(x => x.s && !x.st.done).sort((a, b) => (a.t.due || '9') < (b.t.due || '9') ? -1 : 1);

  /* ================= 6) أوقات المذاكرة ================= */
  function blocked(p) {
    const L = p && p.limits; if (!L) return null;
    const h = new Date().getHours();
    if (L.from != null && L.to != null && L.from !== L.to) {
      const inside = L.from < L.to ? (h >= L.from && h < L.to) : (h >= L.from || h < L.to);
      if (!inside) return `وقت المذاكرة المسموح من ${hourTxt(L.from)} إلى ${hourTxt(L.to)}`;
    }
    if (L.max) {
      const used = p.records.filter(r => ymd(new Date(r.date)) === ymd()).reduce((a, r) => a + (r.secs || 0), 0) / 60;
      if (used >= L.max) return `وصلت للحد اليومي للمذاكرة (${num(L.max)} دقيقة). ${gx(p, 'استرح وعُد', 'استريحي وعودي')} غداً 🌙`;
    }
    return null;
  }
  function timeOfDay(p, days = 30) {
    const from = Date.now() - days * DAY;
    const B = [{ t: 'الصباح', s: '5–12', n: 0 }, { t: 'الظهر', s: '12–4', n: 0 }, { t: 'المساء', s: '4–8', n: 0 }, { t: 'الليل', s: '8–5', n: 0 }];
    p.records.filter(r => r.date >= from).forEach(r => {
      const h = new Date(r.date).getHours();
      B[h >= 5 && h < 12 ? 0 : h >= 12 && h < 16 ? 1 : h >= 16 && h < 20 ? 2 : 3].n += r.total || 0;
    });
    return B;
  }

  /* ================= 8) وضع الامتحانات ================= */
  function examPlan(p, e) {
    const s = N().subjectById(e.sid); if (!s) return null;
    const st = N().subjectStats(s, p.records);
    const left = st.lessons.filter(x => st.best[x.key] == null || st.best[x.key] < 80);
    const d = daysTo(e.date);
    const per = Math.ceil(left.length / Math.max(1, d));
    return { s, left, d, today: left.slice(0, per), level: st.level };
  }
  /* العد التنازلي الحي للامتحانات */
  const examAt = e => { const [h, m] = String(e.time || '08:00').split(':').map(Number); return dayStart(e.date) + ((h || 0) * 60 + (m || 0)) * 60000; };
  const timeTxt = e => { const [h, m] = String(e.time || '08:00').split(':').map(Number); return num(h % 12 || 12) + ':' + num(m).padStart(2, '٠') + (h < 12 ? ' ص' : ' م'); };
  const examWhen = e => fdate(e.date) + ' · الساعة ' + timeTxt(e);
  function cdParts(at) {
    let s = Math.max(0, Math.floor((at - Date.now()) / 1000));
    const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60);
    return { d, h, m, s: s - m * 60, over: at <= Date.now(), near: at - Date.now() < 3 * DAY };
  }
  function cdInner(at) {
    const c = cdParts(at);
    if (c.over) return '<span class="px-cd-now">الامتحان الآن · بالتوفيق! 🍀</span>';
    const box = (v, l) => `<span><b>${num(v)}</b><small>${l}</small></span>`;
    return box(c.d, c.d <= 1 ? 'يوم' : c.d === 2 ? 'يومان' : c.d >= 3 && c.d <= 10 ? 'أيام' : 'يوماً') + box(c.h, 'ساعة') + box(c.m, 'دقيقة') + box(c.s, 'ثانية');
  }
  const cdHtml = at => { const c = cdParts(at); return `<div class="px-cd${c.near ? ' near' : ''}${c.over ? ' over' : ''}" data-cd="${at}" role="timer" aria-label="الوقت المتبقي على الامتحان">${cdInner(at)}</div>`; };
  let cdTimer = null;
  function startCd() {
    if (cdTimer) return;
    cdTimer = setInterval(() => {
      const els = document.querySelectorAll('[data-cd]');
      els.forEach(el => { const at = +el.dataset.cd, c = cdParts(at); el.innerHTML = cdInner(at); el.classList.toggle('near', c.near); el.classList.toggle('over', c.over); });
    }, 1000);
  }
  const upcoming = p => (p.exams || []).filter(e => daysTo(e.date) >= 0).sort((a, b) => a.date < b.date ? -1 : 1);

  /* ================= جدول الاختبارات (ولي الأمر يضيف، والطالب يستعرض أو يعدّل حسب الصلاحية) ================= */
  const examPerm = p => p.examPerm === 'edit' ? 'edit' : 'view';
  // الصياغة حسب «طالب/طالبة» (n: صياغة بديلة إذا لم يُحدَّد، والافتراضي المذكر)
  const gx = (p, m, f, n) => p && p.gender === 'f' ? f : p && p.gender === 'm' ? m : (n == null ? m : n);
  const inDays = d => d === 0 ? 'اليوم' : d === 1 ? 'غداً' : d === 2 ? 'بعد يومين' : d > 0 ? 'بعد ' + num(d) + (d <= 10 ? ' أيام' : ' يوماً') : d === -1 ? 'أمس' : 'منذ ' + num(-d) + (-d <= 10 ? ' أيام' : ' يوماً');
  function delExam(p, id) {
    p.exams = (p.exams || []).filter(x => x.id !== id);
    p.examsDel = [...new Set([...(p.examsDel || []), id])].slice(-150);
  }
  function scheduleHtml(p, who) {
    const NQ = N(), edit = who === 'parent' || examPerm(p) === 'edit', fn = esc(String(p.name || '').split(' ')[0]);
    const subs = NQ.SUBJECTS.filter(s => s.grade === p.grade);
    const all = (p.exams || []).slice().sort((a, b) => examAt(a) - examAt(b));
    const next = all.filter(e => daysTo(e.date) >= 0), past = all.filter(e => daysTo(e.date) < 0).reverse();
    const row = (e, old) => {
      const s = NQ.subjectById(e.sid), pl = old ? null : examPlan(p, e), d = daysTo(e.date);
      const n = pl ? pl.left.length : 0;
      const ready = pl ? (n ? num(n) + ' ' + (n === 1 ? 'درس يحتاج' : n <= 10 ? 'دروس تحتاج' : 'درساً يحتاج') + ' مراجعة' : 'كل الدروس متقنة ✓') : '';
      return `<tr class="${old ? 'old' : d <= 2 ? 'soon' : ''}">
        <td><b>${esc(fdate(e.date))}</b><small>${inDays(d)}</small></td>
        <td><span class="xs-sub">${s ? s.icon + ' ' + esc(s.name) : 'مادة'}</span>${s && window.NQStudy ? `<small class="xs-note">📚 ${esc(window.NQStudy.scopeSummary(s, Array.isArray(e.scope) && e.scope.length ? e.scope : null))}</small>` : ''}${e.note ? `<small class="xs-note">${esc(e.note)}</small>` : ''}${who === 'parent' && e.by === 'student' ? `<small class="xs-by">${gx(p, 'أضافه الطالب', 'أضافته الطالبة')}</small>` : ''}</td>
        <td>${timeTxt(e)}</td>
        <td class="xs-ready">${old ? '—' : `<small>${ready}</small>${pl && pl.level != null ? `<small class="muted">المستوى ${num(pl.level)}٪</small>` : ''}`}</td>
        ${edit ? `<td class="xs-acts">${!old && window.NQStudy ? `<button type="button" class="linkish" data-xsscope="${esc(e.id)}">📚 المقرر</button>` : ''}<button type="button" class="linkish" data-xsdel="${esc(e.id)}" aria-label="حذف اختبار ${s ? esc(s.name) : ''}">حذف</button></td>` : ''}</tr>`;
    };
    const head = `<thead><tr><th>الموعد</th><th>المادة</th><th>الساعة</th><th>الاستعداد</th>${edit ? '<th><span class="sr">حذف</span></th>' : ''}</tr></thead>`;
    const pv = examPerm(p);
    const perm = who === 'parent' ? `<div class="xs-perm"><span>صلاحية ${fn} على الجدول:</span>
      <div class="segs" role="group" aria-label="صلاحية ${gx(p, 'الطالب', 'الطالبة')}"><button type="button" class="seg${pv === 'view' ? ' on' : ''}" aria-pressed="${pv === 'view'}" data-xsperm="view">👁️ عرض فقط</button><button type="button" class="seg${pv === 'edit' ? ' on' : ''}" aria-pressed="${pv === 'edit'}" data-xsperm="edit">✏️ عرض وتعديل</button></div></div>` : '';
    const form = edit ? `<form class="px-form xs-form" id="xs-add">
        <label><span>المادة</span><select id="xs-s" required>${subs.map(s => `<option value="${s.id}">${s.icon} ${esc(s.name)}</option>`).join('')}</select></label>
        <label><span>تاريخ الاختبار</span><input type="date" id="xs-d" min="${ymd()}" required></label>
        <label><span>الساعة</span><input type="time" id="xs-t" value="08:00" required></label>
        ${window.NQStudy && subs[0] ? `<div class="wide xs-scope"><span class="xs-lbl">الدروس المقررة في الاختبار</span><small class="muted">اختيار الوحدة يختار كل دروسها، ويمكنك إلغاء أي درس غير مشمول</small><div id="xs-tree">${window.NQStudy.scopeTree(subs[0], null)}</div></div>` : ''}
        <label class="wide"><span>ملاحظة (اختياري)</span><input id="xs-n" maxlength="80" placeholder="مثال: الاختبار في قاعة ٣"></label>
        <button class="btn" type="submit">إضافة إلى الجدول</button></form>` : '';
    const sub = who === 'parent' ? `يظهر لـ${fn} في ${gx(p, 'صفحته', 'صفحتها')} مع عدّاد تنازلي وخطة مراجعة يومية للدروس التي لم ${gx(p, 'يتقنها', 'تتقنها')}`
      : edit ? 'يمكنك إضافة مواعيد اختباراتك وتعديلها' : 'يضيف ولي أمرك مواعيد اختباراتك هنا، وتظهر لك خطة مراجعة لكل اختبار';
    return `<section class="card px-card xs-card">
      <div class="xs-head"><div><h2>📅 جدول الاختبارات</h2><small class="muted">${sub}</small></div>
        ${who === 'student' ? `<span class="xs-badge">${edit ? '✏️ يمكنك التعديل' : '👁️ للعرض فقط'}</span>` : ''}</div>
      ${perm}
      ${next.length ? `<div class="xs-wrap"><table class="xs-table">${head}<tbody>${next.map(e => row(e, false)).join('')}</tbody></table></div>`
        : `<p class="empty">${edit ? 'لا توجد اختبارات قادمة. أضف أول موعد من النموذج بالأسفل.' : 'لا توجد اختبارات قادمة في الجدول.'}</p>`}
      ${past.length ? `<details class="xs-past"><summary>الاختبارات السابقة (${num(past.length)})</summary><div class="xs-wrap"><table class="xs-table">${head}<tbody>${past.map(e => row(e, true)).join('')}</tbody></table></div></details>` : ''}
      ${edit && window.NQStudy ? window.NQStudy.moeBox(p) : ''}
      ${form}
    </section>`;
  }
  function bindSchedule(p, who, rerender) {
    const NQ = N(), edit = who === 'parent' || examPerm(p) === 'edit';
    if (who === 'parent') document.querySelectorAll('[data-xsperm]').forEach(b => b.onclick = () => {
      p.examPerm = b.dataset.xsperm; p.examPermT = Date.now(); NQ.persist();
      NQ.toast(p.examPerm === 'edit' ? `أصبح بإمكان ${gx(p, 'الطالب', 'الطالبة')} تعديل الجدول ✓` : `${gx(p, 'الطالب يستعرض', 'الطالبة تستعرض')} الجدول فقط ✓`); rerender();
    });
    if (!edit) return;
    if (window.NQStudy) window.NQStudy.bindMoe(p, rerender);
    // شجرة المقرر تتبع المادة المختارة
    const sel = document.getElementById('xs-s'), tr = document.getElementById('xs-tree');
    if (sel && tr && window.NQStudy) { window.NQStudy.bindTree(tr); sel.onchange = () => { const s = NQ.subjectById(sel.value); if (s) { tr.innerHTML = window.NQStudy.scopeTree(s, null); window.NQStudy.bindTree(tr); } }; }
    document.querySelectorAll('[data-xsscope]').forEach(b => b.onclick = () => {
      const e = (p.exams || []).find(x => x.id === b.dataset.xsscope), s = e && NQ.subjectById(e.sid); if (!s) return;
      const ov = document.createElement('div'); ov.className = 'overlay';
      ov.innerHTML = `<div class="card xs-scope-dlg" role="dialog" aria-modal="true" aria-labelledby="xsd-t"><h2 id="xsd-t">📚 مقرر اختبار ${esc(s.name)}</h2>
        <p class="muted" style="margin:0">اختيار الوحدة يختار كل دروسها، ويمكنك إلغاء أي درس غير مشمول في الاختبار.</p>
        <div id="xsd-tree">${window.NQStudy.scopeTree(s, Array.isArray(e.scope) && e.scope.length ? e.scope : null)}</div>
        <p class="err" id="xsd-err" role="alert"></p>
        <div class="actions"><button type="button" class="btn ghost" data-x>إلغاء</button><button type="button" class="btn" data-ok>حفظ المقرر</button></div></div>`;
      document.body.appendChild(ov); const t2 = ov.querySelector('#xsd-tree'); window.NQStudy.bindTree(t2);
      const close = () => ov.remove(); ov.onclick = ev => { if (ev.target === ov) close(); }; ov.querySelector('[data-x]').onclick = close;
      ov.querySelector('[data-ok]').onclick = () => {
        const sc = window.NQStudy.readTree(t2); if (sc && !sc.length) { ov.querySelector('#xsd-err').textContent = 'اختر درساً واحداً على الأقل.'; return; }
        if (sc) e.scope = sc; else delete e.scope; e.t = Date.now(); NQ.persist(); close();
        NQ.toast('تم حفظ المقرر ✓ أعد توزيع جدول المذاكرة ليأخذ به'); rerender();
      };
    });
    const f = document.getElementById('xs-add');
    if (f) f.onsubmit = e => {
      e.preventDefault();
      const sid = document.getElementById('xs-s').value, d = document.getElementById('xs-d').value, tm = document.getElementById('xs-t').value || '08:00';
      const note = document.getElementById('xs-n').value.trim().slice(0, 80);
      const tr = document.getElementById('xs-tree'), scope = tr && window.NQStudy ? window.NQStudy.readTree(tr) : null;
      if (scope && !scope.length) { NQ.toast('اختر درساً واحداً على الأقل من المقرر'); return; }
      if (!sid || !d || daysTo(d) < 0) { NQ.toast('اختر تاريخاً من اليوم فصاعداً'); return; }
      if (examAt({ date: d, time: tm }) <= Date.now()) { NQ.toast('هذا الموعد مضى بالفعل'); return; }
      (p.exams || []).filter(x => x.sid === sid && x.date === d).forEach(x => delExam(p, x.id));
      const ex = { id: NQ.newId(), sid, date: d, time: tm, by: who, created: Date.now(), t: Date.now() }; if (note) ex.note = note; if (scope) ex.scope = scope;
      p.exams = (p.exams || []).concat(ex).filter(x => daysTo(x.date) > -60);
      NQ.persist(); NQ.toast('تمت إضافة الاختبار إلى الجدول ✓'); rerender();
    };
    document.querySelectorAll('[data-xsdel]').forEach(b => b.onclick = async () => {
      if (!(await NQ.ask('حذف هذا الاختبار من الجدول؟', 'حذف', true))) return;
      delExam(p, b.dataset.xsdel); NQ.persist(); rerender();
    });
  }
  // صفحة الطالب: #exams
  function renderSchedule() {
    const NQ = N(), p = NQ.cur(); if (!p) return;
    NQ.app.innerHTML = `<header class="pg-head"><div><h1>جدول الاختبارات</h1><p class="sub">مواعيد اختباراتك وخطة المراجعة لكل منها</p></div></header>${scheduleHtml(p, 'student')}`;
    bindSchedule(p, 'student', () => NQ.route());
  }


  /* ================= تنبيه قبل الاختبار بيوم (ويوم الاختبار نفسه) ================= */
  const eveExams = p => upcoming(p).filter(e => { const d = daysTo(e.date); return d === 1 || (d === 0 && examAt(e) > Date.now()); });
  const eveText = (p, e) => {
    const s = N().subjectById(e.sid), d = daysTo(e.date), pl = examPlan(p, e), n = pl ? pl.left.length : 0;
    const name = s ? s.name : 'المادة';
    return {
      d, s, pl,
      title: d === 1 ? `غداً اختبار ${name}` : `اليوم اختبار ${name}`,
      when: 'الساعة ' + timeTxt(e) + (e.note ? ' · ' + e.note : ''),
      tip: d === 1 ? (n ? `باقي ${num(n)} ${n === 1 ? 'درس يحتاج' : n <= 10 ? 'دروس تحتاج' : 'درساً يحتاج'} مراجعة، ${gx(p, 'راجعها اليوم ونم مبكراً', 'راجعيها اليوم ونامي مبكراً')} 💪` : 'راجعت كل الدروس 👏 مراجعة خفيفة اليوم ثم نوم مبكر')
        : `بالتوفيق! 🍀 ${gx(p, 'راجع', 'راجعي')} أخطاءك بسرعة قبل الاختبار`
    };
  };
  const notifOk = () => 'Notification' in window && window.isSecureContext;
  function eveHtml(p) {
    const list = eveExams(p); if (!list.length) return '';
    return list.map(e => {
      const x = eveText(p, e), first = x.pl && x.pl.left[0];
      return `<section class="xe-alert${x.d === 0 ? ' today' : ''}" role="alert">
        <span class="xe-ic" aria-hidden="true">${x.d === 1 ? '⏰' : '🍀'}</span>
        <div class="xe-body"><b>${esc(x.title)}</b><small>${esc(x.when)}</small><p>${x.tip}</p>
          <div class="xe-acts">${first ? `<button type="button" class="btn small" data-plan="${x.s.id}|${first.key}">${gx(p, 'ابدأ', 'ابدئي')} المراجعة ←</button>` : ''}<a class="btn ghost small" href="#exams">جدول الاختبارات</a>
          ${notifOk() && Notification.permission === 'default' ? '<button type="button" class="linkish" data-xenotif>🔔 نبّهني على هذا الجهاز</button>' : ''}</div></div></section>`;
    }).join('');
  }
  const seenKey = (p, e, d, k) => `nq_xe_${k}_${p.id}_${e.id}_${d}`;
  const lsHas = k => { try { return !!localStorage.getItem(k); } catch (x) { return false; } };
  const lsMark = k => { try { localStorage.setItem(k, '1'); } catch (x) { } };
  async function eveNotify(p) {
    if (!notifOk() || Notification.permission !== 'granted') return;
    for (const e of eveExams(p)) {
      const x = eveText(p, e), k = seenKey(p, e, x.d, 'n'); if (lsHas(k)) continue; lsMark(k);
      const opt = { body: x.when + '\n' + x.tip.replace(/<[^>]+>/g, ''), icon: 'icons/icon-192.png', badge: 'icons/favicon-32.png', tag: 'exam-' + e.id + '-' + x.d, lang: 'ar', dir: 'rtl' };
      try {
        const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
        if (reg) await reg.showNotification('قِمّة · ' + x.title, opt); else new Notification('قِمّة · ' + x.title, opt);
      } catch (err) { }
    }
  }
  function bindEve(p) {
    const NQ = N(), list = eveExams(p); if (!list.length) return;
    const b = document.querySelector('[data-xenotif]');
    if (b) b.onclick = async () => {
      let r = 'denied'; try { r = await Notification.requestPermission(); } catch (x) { }
      if (r === 'granted') { NQ.toast('تم تفعيل التنبيهات على هذا الجهاز ✓'); eveNotify(p); } else NQ.toast('لم يتم السماح بالتنبيهات');
      b.remove();
    };
    eveNotify(p);
    // نافذة تنبيه مرة واحدة لكل اختبار في اليوم السابق ويوم الاختبار
    const e = list.find(x => !lsHas(seenKey(p, x, daysTo(x.date), 'p'))); if (!e || document.querySelector('.overlay')) return;
    const x = eveText(p, e); lsMark(seenKey(p, e, x.d, 'p'));
    const ov = document.createElement('div'); ov.className = 'overlay';
    ov.innerHTML = `<div class="card xe-pop" role="alertdialog" aria-modal="true" aria-labelledby="xe-t"><span class="xe-big" aria-hidden="true">${x.d === 1 ? '⏰' : '🍀'}</span>
      <h2 id="xe-t">${esc(x.title)}</h2><p class="muted" style="margin:0">${esc(x.when)}</p><p style="margin:6px 0 0">${x.tip}</p>
      <div class="actions"><button type="button" class="btn" data-ok>حسناً</button></div></div>`;
    const close = () => ov.remove();
    ov.onclick = ev => { if (ev.target === ov) close(); };
    document.body.appendChild(ov); const ok = ov.querySelector('[data-ok]'); ok.onclick = close; ok.focus();
  }


  /* ----- تنبيه ولي الأمر قبل اختبارات أبنائه بيوم ويوم الاختبار ----- */
  function parentEveList(people) {
    return people.flatMap(p => eveExams(p).map(e => {
      const x = eveText(p, e), fn = String(p.name || '').split(' ')[0], n = x.pl ? x.pl.left.length : 0, name = x.s ? x.s.name : 'المادة';
      return Object.assign(x, {
        p, e, fn,
        ptitle: x.d === 1 ? `غداً اختبار ${name} لـ${fn}` : `اليوم اختبار ${name} لـ${fn}`,
        ptip: x.d === 1 ? (n ? `باقي ${num(n)} ${n === 1 ? 'درس يحتاج' : n <= 10 ? 'دروس تحتاج' : 'درساً يحتاج'} مراجعة. ${gx(p, `ذكّره بالمراجعة الليلة وشجّعه`, `ذكّرها بالمراجعة الليلة وشجّعها`, `ذكّر ${fn} بالمراجعة الليلة، وكلمة تشجيع تصنع فرقاً`)} 💪` : `كل الدروس متقنة 👏 تكفي مراجعة خفيفة الليلة ونوم مبكر`)
          : `${gx(p, 'ادعُ له', 'ادعُ لها', 'ادعُ لـ' + fn)} بالتوفيق 🍀 ورسالة تشجيع قصيرة تصنع فرقاً`
      });
    }));
  }
  function parentEveHtml(people) {
    const list = parentEveList(people); if (!list.length) return '';
    return list.map(x => `<section class="xe-alert${x.d === 0 ? ' today' : ''}" role="alert">
        <span class="xe-ic" aria-hidden="true">${x.d === 1 ? '⏰' : '🍀'}</span>
        <div class="xe-body"><b>${esc(x.ptitle)}</b><small>${esc(x.when)}</small><p>${x.ptip}</p>
          <div class="xe-acts"><button type="button" class="btn small" data-xeopen="${esc(x.p.id)}|exams">الاستعداد للاختبار</button><button type="button" class="btn ghost small" data-xeopen="${esc(x.p.id)}|cheer">💌 رسالة تشجيع</button>
          ${notifOk() && Notification.permission === 'default' ? '<button type="button" class="linkish" data-xepnotif>🔔 نبّهني على هذا الجهاز</button>' : ''}</div></div></section>`).join('');
  }
  async function parentEveNotify(people) {
    if (!notifOk() || Notification.permission !== 'granted') return;
    for (const x of parentEveList(people)) {
      const k = seenKey(x.p, x.e, x.d, 'pn'); if (lsHas(k)) continue; lsMark(k);
      const opt = { body: x.when + '\n' + x.ptip, icon: 'icons/icon-192.png', badge: 'icons/favicon-32.png', tag: 'pexam-' + x.e.id + '-' + x.d, lang: 'ar', dir: 'rtl' };
      try {
        const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
        if (reg) await reg.showNotification('قِمّة · ' + x.ptitle, opt); else new Notification('قِمّة · ' + x.ptitle, opt);
      } catch (err) { }
    }
  }
  function bindParentEve(people, openKid) {
    const NQ = N(), list = parentEveList(people); if (!list.length) return;
    document.querySelectorAll('[data-xeopen]').forEach(b => b.onclick = () => { const [id, tab] = b.dataset.xeopen.split('|'); openKid(id, tab); });
    const nb = document.querySelector('[data-xepnotif]');
    if (nb) nb.onclick = async () => {
      let r = 'denied'; try { r = await Notification.requestPermission(); } catch (x) { }
      if (r === 'granted') { NQ.toast('تم تفعيل التنبيهات على هذا الجهاز ✓'); parentEveNotify(people); } else NQ.toast('لم يتم السماح بالتنبيهات');
      document.querySelectorAll('[data-xepnotif]').forEach(x => x.remove());
    };
    parentEveNotify(people);
    // نافذة واحدة تجمع كل الاختبارات الجديدة (مرة لكل اختبار في اليوم السابق ويوم الاختبار)
    const fresh = list.filter(x => !lsHas(seenKey(x.p, x.e, x.d, 'pp'))); if (!fresh.length || document.querySelector('.overlay')) return;
    fresh.forEach(x => lsMark(seenKey(x.p, x.e, x.d, 'pp')));
    const ov = document.createElement('div'); ov.className = 'overlay';
    ov.innerHTML = `<div class="card xe-pop" role="alertdialog" aria-modal="true" aria-labelledby="xe-pt"><span class="xe-big" aria-hidden="true">${fresh.some(x => x.d === 1) ? '⏰' : '🍀'}</span>
      <h2 id="xe-pt">${fresh.length === 1 ? esc(fresh[0].ptitle) : 'اختبارات قريبة لأبنائك'}</h2>
      ${fresh.length === 1 ? `<p class="muted" style="margin:0">${esc(fresh[0].when)}</p><p style="margin:6px 0 0">${fresh[0].ptip}</p>`
        : `<ul class="xe-list">${fresh.map(x => `<li><b>${esc(x.ptitle)}</b><small>${esc(x.when)}</small></li>`).join('')}</ul>`}
      <div class="actions"><button type="button" class="btn ghost" data-ok>لاحقاً</button><button type="button" class="btn" data-go>${fresh.length === 1 ? 'الاستعداد للاختبار' : 'عرض التفاصيل'}</button></div></div>`;
    const close = () => ov.remove();
    ov.onclick = ev => { if (ev.target === ov) close(); };
    document.body.appendChild(ov);
    ov.querySelector('[data-ok]').onclick = close;
    const go = ov.querySelector('[data-go]'); go.focus();
    go.onclick = () => { close(); if (fresh.length === 1) openKid(fresh[0].p.id, 'exams'); else { const a = document.querySelector('.xe-alert'); if (a) a.scrollIntoView({ behavior: 'smooth', block: 'center' }); } };
  }

  /* ================= صفحة الطالب ================= */
  const REACTS = ['❤️', '👍', '😊', '🙏'];
  function homeHtml(p, part) {
    let h = '';
    if (part !== 'bottom') {
    if (runRoutines(p)) N().persist();
    if (p.msg && p.msg.text && !p.msg.seen) h += `<section class="px-msg" role="status"><span class="px-msg-ic" aria-hidden="true">💌</span>
      <div><small>رسالة من ولي أمرك</small><p>${esc(p.msg.text)}</p></div>
      <div class="px-react" role="group" aria-label="ردّ على الرسالة">${REACTS.map(e => `<button type="button" class="px-react-b" data-react="${e}" aria-label="ردّ بـ ${e}">${e}</button>`).join('')}</div></section>`;
    const b = blocked(p); if (b) h += `<div class="px-lock" role="note">⏰ ${esc(b)}</div>`;
    h += eveHtml(p);
    }
    if (part === 'top') return h;
    // واجبات ولي الأمر تظهر الآن داخل بطاقة «خطة اليوم» أعلى الصفحة
    const ex = upcoming(p).map(e => ({ e, pl: examPlan(p, e) })).filter(x => x.pl);
    if (ex.length) h += `<section class="card px-exams"><div class="pg-row"><h2>📅 امتحاناتي القادمة</h2><a class="linkish" href="#exams">الجدول كاملاً ←</a></div>${ex.map(({ e, pl }) => `<div class="px-exam col">
        <div class="px-exam-body"><b>${pl.s.icon} ${esc(pl.s.name)}</b>
          <small>${examWhen(e)} · ${pl.left.length ? `باقي ${num(pl.left.length)} ${pl.left.length === 1 ? 'درس يحتاج' : 'دروس تحتاج'} مراجعة` : 'راجعت كل الدروس 👏'}</small>
          ${cdHtml(examAt(e))}
          ${pl.today.length ? `<div class="px-plan"><small>خطة اليوم:</small>${pl.today.map(x => `<button type="button" class="chip-b" data-plan="${pl.s.id}|${x.key}">${esc(x.lesson.short)}: ${esc(x.lesson.name)}</button>`).join('')}</div>` : ''}
        </div></div>`).join('')}</section>`;
    return h;
  }
  function bindHome(p) {
    const NQ = N(), app = NQ.app;
    startCd();
    bindEve(p);
    app.querySelectorAll('[data-react]').forEach(b => b.onclick = () => { p.msg.seen = Date.now(); p.msg.re = b.dataset.react; NQ.persist(); NQ.toast('وصل ردّك لولي أمرك ' + b.dataset.react); NQ.route(); });
    app.querySelectorAll('[data-task]').forEach(b => b.onclick = () => {
      const t = (p.tasks || []).find(x => x.id === b.dataset.task); if (!t) return;
      const s = NQ.subjectById(t.sid); if (!s) return;
      if (t.key === 'mistakes' && !(p.wrong[s.id] || []).length) { t.doneAt = Date.now(); NQ.persist(); NQ.toast('لا توجد أخطاء متبقية، تم الواجب ✓'); NQ.route(); return; }
      NQ.openStart(s, t.key);
    });
    app.querySelectorAll('[data-plan]').forEach(b => b.onclick = () => { const [sid, key] = b.dataset.plan.split('|'); const s = NQ.subjectById(sid); if (s) NQ.openStart(s, key); });
  }

  /* ================= لوحة ولي الأمر: تنبيهات إضافية ================= */
  function alerts(p) {
    const out = [], fn = esc(firstName(p.name));
    (p.tasks || []).forEach(t => {
      const st = taskStatus(p, t);
      if (!st.done && st.late) out.push({ cls: 'bad', t: `${fn}: واجب متأخر`, s: `«${esc(t.title)}» · ${dueTxt(t.due)}`, pid: p.id });
      else if (st.done && st.rec && st.rec.date > Date.now() - 2 * DAY) out.push({ cls: 'ok', t: `${fn} ${gx(p, 'أنهى', 'أنهت')} واجباً`, s: `«${esc(t.title)}» · ${num(st.rec.pct)}٪`, pid: p.id });
    });
    upcoming(p).filter(e => daysTo(e.date) <= 3).forEach(e => { const s = N().subjectById(e.sid); if (s) out.push({ cls: 'mid', t: `${fn}: امتحان ${esc(s.name)} ${daysTo(e.date) === 0 ? 'اليوم' : `بعد ${num(daysTo(e.date))} ${daysTo(e.date) === 1 ? 'يوم' : 'أيام'}`}`, s: fdate(e.date), pid: p.id }); });
    return out;
  }

  /* ================= لوحة ولي الأمر: ما الجديد منذ آخر زيارة ================= */
  function sinceTxt(t) {
    const m = Math.round((Date.now() - t) / 60000);
    if (m < 60) return `منذ ${num(Math.max(1, m))} دقيقة`;
    const h = Math.round(m / 60); if (h < 24) return h === 1 ? 'منذ ساعة' : h === 2 ? 'منذ ساعتين' : `منذ ${num(h)} ساعات`;
    const d = Math.round(h / 24); return d === 1 ? 'منذ أمس' : d === 2 ? 'منذ يومين' : `منذ ${num(d)} أيام`;
  }
  function whatsNewHtml(people, since) {
    if (!since) return '';
    const G = Gm(), BL = G && G._badges ? G._badges() : [];
    const rows = people.map(p => {
      const bits = [], rs = p.records.filter(r => r.date > since);
      const n = rs.length;
      if (n) bits.push(`${gx(p, 'حلّ', 'حلّت')} ${n === 1 ? 'اختباراً واحداً' : n === 2 ? 'اختبارين' : num(n) + (n <= 10 ? ' اختبارات' : ' اختباراً')} بمتوسط ${num(avgOf(rs))}٪`);
      const done = (p.tasks || []).filter(t => { const st = taskStatus(p, t); return st.done && ((st.rec && st.rec.date > since) || (t.doneAt && t.doneAt > since)); });
      if (done.length) bits.push(done.length === 1 ? `${gx(p, 'أنهى', 'أنهت')} واجب «${esc(done[0].title)}»` : `${gx(p, 'أنهى', 'أنهت')} ${num(done.length)} واجبات`);
      if (p.msg && p.msg.seen > since) bits.push(`قرأ رسالتك ✓${p.msg.re ? ' وردّ ' + esc(p.msg.re) : ''}`);
      const nb = BL.filter(b => p.badges && p.badges[b.id] > since);
      if (nb.length) bits.push(`حصل على ${nb.length === 1 ? 'وسام' : num(nb.length) + ' أوسمة'} ${nb.map(b => b.icon).join('')}`);
      return bits.length ? `<li><button type="button" class="linkish" data-kid="${esc(p.id)}">${esc(firstName(p.name))}</button>: ${bits.join('، ')}</li>` : '';
    }).filter(Boolean);
    return `<section class="card px-new" aria-label="الجديد منذ آخر زيارة"><div class="pg-row"><h2>🆕 منذ زيارتك الأخيرة <small class="muted">${sinceTxt(since)}</small></h2><button type="button" class="px-icon-btn" id="px-new-x" aria-label="إخفاء">×</button></div>
      ${rows.length ? `<ul class="px-new-list">${rows.join('')}</ul>` : '<p class="muted" style="margin:0">لا جديد منذ زيارتك الأخيرة. ربما يحتاج أبناؤك تذكيراً لطيفاً 🙂</p>'}</section>`;
  }

  /* ================= لوحة ولي الأمر: خطوات البداية ================= */
  function guideSteps(people) {
    const par = N().store.parent || {};
    return [
      { id: 'kids', t: 'أضف أبناءك', s: 'كل طالب يسجّل من شاشة الدخول', ok: people.length > 0, go: '#login' },
      { id: 'goal', t: 'حدّد الهدف اليومي', s: 'عدد الأسئلة المطلوب كل يوم', ok: people.some(p => p.goal), kid: true },
      { id: 'exam', t: 'أضف موعد امتحان', s: 'يظهر للطالب عدّاد وخطة مراجعة', ok: people.some(p => (p.exams || []).length), kid: true },
      { id: 'fam', t: 'اربط أجهزة العائلة', s: 'لتتابع من جوالك ما يحله ابنك على جهازه', ok: !!par.famDone || !(window.NQFamily && window.NQFamily.enabled()), fam: true }
    ];
  }
  function guideHtml(people) {
    const par = N().store.parent || {};
    if (par.guideOff) return '';
    const S = guideSteps(people), n = S.filter(x => x.ok).length;
    if (n === S.length) return '';
    return `<section class="card px-guide" aria-label="خطوات البداية"><div class="pg-row"><h2>🚀 ابدأ في ٤ خطوات <small class="muted">${num(n)} من ${num(S.length)}</small></h2><button type="button" class="linkish" id="px-guide-x">إخفاء</button></div>
      <div class="db-bar"><i style="width:${Math.round(n / S.length * 100)}%;background:var(--ok)"></i></div>
      <ol class="px-guide-list">${S.map((x, i) => `<li class="${x.ok ? 'ok' : ''}"><span class="px-g-n" aria-hidden="true">${x.ok ? '✓' : num(i + 1)}</span><div><b>${x.t}</b><small>${x.s}</small></div>${x.ok ? '<span class="sr">تم</span>' : `<button type="button" class="btn ghost small" data-guide="${x.id}">ابدأ</button>`}</li>`).join('')}</ol></section>`;
  }
  function bindGuide(people, openKid, rerender) {
    const NQ = N(), app = NQ.app;
    const x = document.getElementById('px-guide-x');
    if (x) x.onclick = () => { NQ.store.parent.guideOff = Date.now(); NQ.persist(); rerender(); };
    app.querySelectorAll('[data-guide]').forEach(b => b.onclick = () => {
      const st = guideSteps(people).find(s => s.id === b.dataset.guide); if (!st) return;
      if (st.go) NQ.go(st.go);
      else if (st.fam) openLinkWindow();
      else if (people[0]) openKid(people[0].id, st.id === 'exam' ? 'exams' : 'cheer');
    });
  }

  /* ================= ورقة مراجعة الأخطاء للطباعة ================= */
  function mistakesSheet(p) {
    const NQ = N();
    const subs = NQ.SUBJECTS.filter(s => s.grade === p.grade).map(s => ({ s, ids: new Set(p.wrong[s.id] || []) })).filter(x => x.ids.size);
    if (!subs.length) { NQ.toast('لا توجد أخطاء محفوظة لـ ' + firstName(p.name) + ' 🎉'); return; }
    const print = x => {
      const pool = NQ.allQuestions(x.s).filter(q => x.ids.has(q.id)).slice(0, 30);
      if (!pool.length) { NQ.toast('لا توجد أسئلة متاحة لهذه المادة'); return; }
      NQ.printWorksheet(x.s, 'مراجعة الأخطاء', pool, p);
    };
    if (subs.length === 1) return print(subs[0]);
    const ov = document.createElement('div'); ov.className = 'overlay';
    ov.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-labelledby="pxms-t" style="max-width:420px"><h2 id="pxms-t">🖨️ ورقة مراجعة الأخطاء</h2>
      <p class="muted" style="margin:0 0 10px">اختر المادة. الورقة فيها الأسئلة التي أخطأ فيها ${esc(firstName(p.name))} مع نموذج الإجابات.</p>
      <div class="px-ms-list">${subs.map((x, i) => `<button type="button" class="px-choice" data-ms="${i}"><b>${x.s.icon} ${esc(x.s.name)}</b><small>${(n => `${num(n)} ${n > 2 && n < 11 ? 'أسئلة' : n > 10 ? 'سؤالاً' : 'سؤال'}`)(Math.min(30, x.ids.size))}</small></button>`).join('')}</div>
      <div class="actions"><button type="button" class="btn ghost" data-x>إلغاء</button></div></div>`;
    ov.onclick = e => { if (e.target === ov || e.target.closest('[data-x]')) ov.remove(); };
    ov.querySelectorAll('[data-ms]').forEach(b => b.onclick = () => { ov.remove(); print(subs[+b.dataset.ms]); });
    document.body.appendChild(ov); ov.querySelector('[data-ms]').focus();
  }

  /* ================= 4) المقارنة ================= */
  function compare(p, days) {
    const now = Date.now(), from = now - days * DAY, pf = from - days * DAY;
    const rows = N().SUBJECTS.filter(s => s.grade === p.grade).map(s => {
      const rs = p.records.filter(r => r.subjectId === s.id);
      const a = avgOf(rs.filter(r => r.date >= from)), b = avgOf(rs.filter(r => r.date >= pf && r.date < from));
      return { s, a, b, d: a != null && b != null ? a - b : null };
    }).filter(x => x.a != null || x.b != null);
    const weeks = Array.from({ length: 8 }, (_, i) => {
      const to = now - (7 - i) * 7 * DAY + 1, fr = to - 7 * DAY;
      const rs = p.records.filter(r => r.date >= fr && r.date < to);
      return { avg: avgOf(rs), n: rs.length, label: new Date(fr + DAY).toLocaleDateString('ar-EG', { day: 'numeric', month: 'numeric' }) };
    });
    return { rows, weeks };
  }
  const deltaTxt = d => d == null ? '<span class="pr-flat">—</span>' : d > 0 ? `<span class="pr-up">▲ ${num(d)}</span>` : d < 0 ? `<span class="pr-down">▼ ${num(-d)}</span>` : '<span class="pr-flat">=</span>';

  /* ================= 5) تفاصيل الاختبار ================= */
  let qIndex = null, qIndexN = 0;
  function qById(id) {
    if (!qIndex || qIndexN !== N().SUBJECTS.length) {
      qIndexN = N().SUBJECTS.length; qIndex = {}; N().SUBJECTS.forEach(s => N().allQuestions(s).forEach(q => { qIndex[q.id] = q; })); }
    return qIndex[id];
  }
  function showDetails(rec) {
    const NQ = N();
    const ov = document.createElement('div'); ov.className = 'overlay';
    const items = (rec.ans || []).map(([id, r, sc]) => ({ q: qById(id), r, sc })).filter(x => x.q);
    const right = items.filter(x => x.sc === 1).length;
    ov.innerHTML = `<div class="card px-det" role="dialog" aria-modal="true" aria-labelledby="pxdt">
      <div class="pg-row"><h2 id="pxdt">${esc(rec.title)}</h2><button type="button" class="btn ghost small" data-x>إغلاق</button></div>
      <p class="muted" style="margin:0 0 12px">${esc(subjName(rec))} · ${NQ.fmtDate(rec.date)} · ${rec.mode === 'exam' ? 'اختبار' : 'تدريب'} · ${num(rec.pct)}٪ · الوقت ${NQ.fmtTime(rec.secs || 0)}${items.length ? ` · صحيح ${num(right)} من ${num(items.length)}` : ''}</p>
      ${items.length ? `<ol class="px-qs">${items.map(x => `<li class="${x.sc === 1 ? 'ok' : x.sc > 0 ? 'part' : 'no'}">
          <p>${esc(x.q.q)}</p>${NQ.qImg ? NQ.qImg(x.q, true) : ''}
          <small><b>إجابة الطالب:</b> ${esc(NQ.respText(x.q, x.r))}</small>
          ${x.sc < 1 ? `<small><b>الصحيح:</b> ${esc(NQ.correctText(x.q))}</small>` : ''}
          ${x.sc < 1 && x.q.explain ? `<small>💡 ${esc(x.q.explain)}</small>` : ''}</li>`).join('')}</ol>`
        : '<p class="empty">تفاصيل الأسئلة متاحة للاختبارات التي حُلّت بعد تفعيل هذه الميزة فقط.</p>'}
    </div>`;
    ov.onclick = e => { if (e.target === ov || e.target.closest('[data-x]')) ov.remove(); };
    document.body.appendChild(ov);
    ov.querySelector('[data-x]').focus();
  }

  /* ================= لوحة ولي الأمر: أقسام تقرير الابن ================= */
  const HOURS = Array.from({ length: 24 }, (_, i) => i);
  // رموز تعبيرية يضيفها ولي الأمر لرسالته (مجموعات: تشجيع، محبة، احتفال، دراسة)
  const EMOJIS = [
    ['تشجيع', ['🌟', '⭐', '👏', '💪', '👍', '💯', '🔥', '✨']],
    ['محبة', ['❤️', '💚', '🤗', '😊', '😍', '🥰', '🙏', '😘']],
    ['احتفال', ['🎉', '🏆', '🥇', '🎁', '🎈', '🍦', '🍕', '⚽']],
    ['دراسة', ['📚', '✏️', '🧠', '⏰', '🎯', '🚀', '📖', '✅']]
  ];
  const MSGS_M = ['أحسنت! أنا فخور بك 🌟', 'استمر، أنت تتحسن كل يوم 💪', 'لا تستسلم، المحاولة القادمة أفضل ❤️', 'أنهِ واجبك اليوم وتنتظرك مفاجأة 🎁'];
  const MSGS_F = ['أحسنتِ! أنا فخور بكِ 🌟', 'استمري، أنتِ تتحسنين كل يوم 💪', 'لا تستسلمي، المحاولة القادمة أفضل ❤️', 'أنهي واجبكِ اليوم وتنتظركِ مفاجأة 🎁'];
  const msgsFor = p => p && p.gender === 'f' ? MSGS_F : MSGS_M;
  function kidHtml(p, period) {
    const NQ = N(), subs = NQ.SUBJECTS.filter(s => s.grade === p.grade);
    if (runRoutines(p)) NQ.persist();
    const tasks = (p.tasks || []).map(t => ({ t, s: NQ.subjectById(t.sid), st: taskStatus(p, t) })).filter(x => x.s).sort((a, b) => b.t.created - a.t.created);
    const cmp = compare(p, period);
    const maxW = 100;
    const tod = timeOfDay(p), todMax = Math.max(1, ...tod.map(b => b.n));
    const L = p.limits || {};
    const recent = p.records.slice().sort((a, b) => b.date - a.date).slice(0, 12);
    const exams = (p.exams || []).slice().sort((a, b) => a.date < b.date ? -1 : 1);
    const sOpts = subs.map(s => `<option value="${s.id}">${s.icon} ${esc(s.name)}</option>`).join('');
    // إخوة في نفس الصف يمكن إرسال الواجب نفسه لهم (المواد تختلف من صف لآخر)
    const sibs = Object.values(NQ.store.profiles).filter(q => q.id !== p.id && q.grade === p.grade);
    const routines = (p.routines || []).filter(r => !r.off);
    const parts = {};
    parts.tasks = `
        <div class="card px-card">
          <h2>📌 الواجبات</h2>
          <form class="px-form" id="px-tadd">
            <label><span>المادة</span><select id="px-ts">${sOpts}</select></label>
            <label class="wide"><span>الواجب</span><select id="px-tk"></select></label>
            <label><span>التكرار</span><select id="px-trep"><option value="">مرة واحدة</option>${DOWS.map((d, i) => `<option value="${i}">كل ${d}</option>`).join('')}</select></label>
            <label id="px-tdw"><span>آخر موعد</span><input type="date" id="px-td" min="${ymd()}" value="${ymd(new Date(Date.now() + 2 * DAY))}"></label>
            ${sibs.length ? `<fieldset class="wide px-sibs"><legend>أرسله أيضاً إلى</legend>${sibs.map(q => `<label class="gm-check"><input type="checkbox" data-sib="${esc(q.id)}"> ${esc(firstName(q.name))}</label>`).join('')}</fieldset>` : ''}
            <button class="btn" type="submit">إرسال الواجب</button>
          </form>
          ${routines.length ? `<div class="px-routines"><small class="muted">واجبات متكررة:</small>${routines.map(r => { const s = NQ.subjectById(r.sid); return `<span class="px-rt">🔁 ${esc(r.title)} · ${s ? esc(s.name) + ' · ' : ''}كل ${DOWS[r.dow]} <button type="button" class="linkish" data-rtoff="${esc(r.id)}">إيقاف</button></span>`; }).join('')}</div>` : ''}
          ${tasks.length ? `<ul class="pg-list px-tlist">${tasks.slice(0, 10).map(x => {
            const c = x.st.done ? (x.st.rec ? lvlColor(x.st.rec.pct) : 'var(--ok)') : x.st.late ? 'var(--bad)' : 'var(--accent)';
            return `<li><span class="dot" style="background:${c}"></span><div><b>${esc(x.t.title)}</b><small>${x.s.icon} ${esc(x.s.name)} · ${x.st.done ? (x.st.rec ? `تم ${x.st.late ? 'بعد الموعد' : 'في الموعد'} · ${NQ.fmtDate(x.st.rec.date).split('،')[0]}` : 'تم') : dueTxt(x.t.due)}</small></div>
              ${x.st.rec ? `<button type="button" class="pct linkish" style="color:${c}" data-rec="${x.st.rec.id}">${num(x.st.rec.pct)}٪</button>` : x.st.done ? '<span class="pct" style="color:var(--ok)">✓</span>' : `<button type="button" class="linkish" data-tdel="${esc(x.t.id)}">إلغاء</button>`}</li>`;
          }).join('')}</ul>` : '<p class="hint" style="margin:8px 0 0">لا توجد واجبات بعد. اختر درساً، أو «مراجعة الأخطاء» ' + gx(p, 'ليحل الطالب الأسئلة التي أخطأ', 'لتحل الطالبة الأسئلة التي أخطأت') + ' فيها من قبل.</p>'}
        </div>`;
    parts.compare = `
        <div class="card px-card">
          <div class="pg-row"><h2>📊 مقارنة بالفترة السابقة</h2><small class="muted">آخر ${num(period)} يوماً مقابل ${num(period)} قبلها</small></div>
          ${cmp.rows.length ? `<table class="px-table"><thead><tr><th>المادة</th><th>قبل</th><th>الآن</th><th>التغيّر</th></tr></thead><tbody>
            ${cmp.rows.map(x => `<tr><td>${x.s.icon} ${esc(x.s.name)}</td><td>${x.b == null ? '—' : num(x.b) + '٪'}</td><td style="color:${lvlColor(x.a)};font-weight:800">${x.a == null ? '—' : num(x.a) + '٪'}</td><td>${deltaTxt(x.d)}</td></tr>`).join('')}
          </tbody></table>` : '<p class="empty">لا توجد اختبارات كافية للمقارنة بعد.</p>'}
          <h3 class="px-h3">متوسط الدرجات أسبوعياً (آخر 8 أسابيع)</h3>
          <div class="pg-chart px-wk" role="img" aria-label="${cmp.weeks.map(w => w.label + ': ' + (w.avg == null ? 'لا اختبارات' : w.avg + '٪')).join('، ')}">
            ${cmp.weeks.map(w => `<div class="col"><small>${w.avg == null ? '' : num(w.avg)}</small><i style="height:${w.avg == null ? 2 : Math.max(4, Math.round(w.avg / maxW * 100))}%;background:${w.avg == null ? 'var(--track)' : lvlColor(w.avg)}"></i></div>`).join('')}
          </div>
          <div class="pg-chart-x">${cmp.weeks.map(w => `<small>${w.label}</small>`).join('')}</div>
        </div>`;
    parts.recent = `
      <section class="card px-card">
        <div class="pg-row"><h2>📝 آخر الاختبارات</h2><small class="muted">اضغط على أي اختبار لرؤية كل سؤال وإجابة الطالب</small></div>
        ${recent.length ? `<ul class="pg-list">${recent.map(r => `<li><span class="dot" style="background:${lvlColor(r.pct)}"></span>
          <div><b>${esc(r.title)}</b><small>${esc(subjName(r))} · ${r.mode === 'exam' ? 'اختبار' : 'تدريب'} · ${NQ.fmtDate(r.date)}</small></div>
          <span class="pct" style="color:${lvlColor(r.pct)}">${num(r.pct)}٪</span><button type="button" class="btn ghost small" data-rec="${r.id}">التفاصيل</button></li>`).join('')}</ul>` : `<p class="empty">${gx(p, 'لم يحل', 'لم تحل')} أي اختبار بعد.</p>`}
      </section>`;
    parts.time = `
        <div class="card px-card">
          <h2>⏰ وقت المذاكرة</h2>
          <small class="muted">متى ${gx(p, 'يذاكر', 'تذاكر')}؟ (عدد الأسئلة في آخر 30 يوماً)</small>
          <div class="px-tod">${tod.map(b => `<div><span>${b.t}<small>${b.s}</small></span><div class="db-bar"><i style="width:${Math.round(b.n / todMax * 100)}%;background:var(--brand)"></i></div><b>${num(b.n)}</b></div>`).join('')}</div>
          <form class="px-form" id="px-lim">
            <label><span>يُسمح من</span><select id="px-lf"><option value="">أي وقت</option>${HOURS.map(h => `<option value="${h}" ${L.from === h ? 'selected' : ''}>${hourTxt(h)}</option>`).join('')}</select></label>
            <label><span>إلى</span><select id="px-lt"><option value="">أي وقت</option>${HOURS.map(h => `<option value="${h}" ${L.to === h ? 'selected' : ''}>${hourTxt(h)}</option>`).join('')}</select></label>
            <label><span>حد أقصى يومياً</span><select id="px-lm">${[0, 30, 45, 60, 90, 120, 180].map(m => `<option value="${m}" ${(L.max || 0) === m ? 'selected' : ''}>${m ? num(m) + ' دقيقة' : 'بدون حد'}</option>`).join('')}</select></label>
            <button class="btn" type="submit">حفظ</button>
          </form>
          ${blocked(p) ? `<p class="px-lock sm">الآن: ${esc(blocked(p))}</p>` : ''}
        </div>`;
    parts.msg = `
        <div class="card px-card">
          <h2>💌 رسالة تشجيع</h2>
          <small class="muted">${gx(p, 'تظهر للطالب أول ما يفتح صفحته، ويستطيع', 'تظهر للطالبة أول ما تفتح صفحتها، وتستطيع')} الرد عليها بتفاعل</small>
          ${p.msg && p.msg.text ? `<div class="px-sent"><p>«${esc(p.msg.text)}»</p><small>${p.msg.seen ? `قرأها ✓ · ${NQ.fmtDate(p.msg.seen)}${p.msg.re ? ` · ردّ: <span class="px-re">${esc(p.msg.re)}</span>` : ''}` : `أُرسلت ${NQ.fmtDate(p.msg.t)} · لم تُقرأ بعد`}</small></div>` : ''}
          <div class="px-chips">${msgsFor(p).map((m, i) => `<button type="button" class="chip-b" data-msgq="${i}">${esc(m)}</button>`).join('')}</div>
          <form class="px-form" id="px-msg"><label class="wide"><span class="sr">نص الرسالة</span><textarea id="px-mt" maxlength="140" rows="2" placeholder="اكتب رسالة قصيرة…" required></textarea></label><button class="btn" type="submit">إرسال</button></form>
          <div class="px-emojis" role="group" aria-label="رموز تعبيرية للرسالة">${EMOJIS.map(([g, list]) => `<div class="px-emo-row"><small>${g}</small><div>${list.map(e => `<button type="button" class="px-emo" data-emo="${e}" aria-label="أضف ${e}">${e}</button>`).join('')}</div></div>`).join('')}</div>
        </div>`;
    parts.exams = scheduleHtml(p, 'parent');
    parts.examsOld = `
      <section class="card px-card">
        <h2>📅 مواعيد الامتحانات</h2>
        <small class="muted">يظهر للطالب عدّاد تنازلي وخطة مراجعة يومية للدروس التي لم يتقنها (أقل من 80٪)</small>
        ${exams.length ? `<div class="px-exams-p">${exams.map(e => { const pl = examPlan(p, e); if (!pl) return ''; const past = pl.d < 0; return `<div class="px-exam${past ? ' past' : ''}">
          <div class="px-exam-body"><b>${pl.s.icon} ${esc(pl.s.name)}</b><small>${examWhen(e)} · المستوى ${pl.level == null ? '—' : num(pl.level) + '٪'} · ${pl.left.length ? `${num(pl.left.length)} دروس تحتاج مراجعة` : 'كل الدروس متقنة'}</small>${past ? '<span class="px-cd-now">انتهى الامتحان ✓</span>' : cdHtml(examAt(e))}</div>
          <button type="button" class="linkish" data-edel="${esc(e.id)}">حذف</button></div>`; }).join('')}</div>` : ''}
        <form class="px-form" id="px-eadd">
          <label><span>المادة</span><select id="px-es">${sOpts}</select></label>
          <label><span>تاريخ الامتحان</span><input type="date" id="px-ed" min="${ymd()}" required></label>
          <label><span>الساعة</span><input type="time" id="px-et" value="08:00" required></label>
          <button class="btn" type="submit">إضافة امتحان</button>
        </form>
      </section>`;
    parts.badges = weekBadgesHtml(p);
    return parts;
  }
  // أوسمة آخر 7 أيام مع زر تهنئة جاهز
  function weekBadgesHtml(p) {
    const G = Gm(), list = G && G._badges ? G._badges(p) : [];
    const got = list.filter(b => p.badges && p.badges[b.id] > Date.now() - 7 * DAY).sort((a, b) => p.badges[b.id] - p.badges[a.id]);
    if (!got.length) return '';
    return `<section class="card px-card"><h2>🎖️ أوسمة هذا الأسبوع</h2><div class="px-badges">${got.map(b => `<div class="px-badge"><span aria-hidden="true">${b.icon}</span><div><b>${esc(b.name)}</b><small>${N().fmtDate(p.badges[b.id]).split('،')[0]}</small></div>
      <button type="button" class="btn ghost small" data-congrats="${esc(b.id)}">${gx(p, 'هنّئه', 'هنّئها')} 🎉</button></div>`).join('')}</div></section>`;
  }
  function bindKid(p, rerender) {
    const NQ = N(), app = NQ.app;
    startCd();
    const ts = document.getElementById('px-ts'), tk = document.getElementById('px-tk');
    const fillKeys = () => {
      const s = NQ.subjectById(ts.value); if (!s) { tk.innerHTML = ''; return; }
      const wn = (p.wrong[s.id] || []).length;
      tk.innerHTML = `<option value="mistakes" ${wn ? '' : 'disabled'}>↺ مراجعة الأخطاء (${num(wn)} سؤال)</option>` + s.units.map(u => `<optgroup label="${esc(u.name)}">${u.lessons.map(l => `<option value="${u.id}/${l.id}">${esc(l.short)}: ${esc(l.name)}</option>`).join('')}<option value="${u.id}/exam">★ الاختبار الشامل للوحدة</option></optgroup>`).join('');
      if (!wn) tk.selectedIndex = 1;
    };
    if (ts) { ts.onchange = fillKeys; fillKeys(); }
    const tf = document.getElementById('px-tadd');
    const rep = document.getElementById('px-trep'), dw = document.getElementById('px-tdw');
    if (rep) rep.onchange = () => { dw.hidden = rep.value !== ''; };
    if (tf) tf.onsubmit = e => {
      e.preventDefault(); const s = NQ.subjectById(ts.value), key = tk.value; if (!s || !key) return;
      const title = keyTitle(s, key); if (!title) return;
      const targets = [p, ...[...app.querySelectorAll('[data-sib]:checked')].map(c => NQ.store.profiles[c.dataset.sib]).filter(Boolean)];
      const dow = rep && rep.value !== '' ? +rep.value : null, due = document.getElementById('px-td').value || null;
      let sent = 0;
      targets.forEach(q => {
        if (dow != null) {
          q.routines = q.routines || [];
          if (q.routines.some(r => !r.off && r.sid === s.id && r.key === key && r.dow === dow)) return;
          q.routines.push({ id: NQ.newId(), sid: s.id, key, title, dow, created: Date.now() });
          runRoutines(q); sent++; return;
        }
        q.tasks = q.tasks || [];
        if (q.tasks.some(t => t.sid === s.id && t.key === key && !taskStatus(q, t).done)) return;
        q.tasks.push({ id: NQ.newId(), sid: s.id, key, title, due, created: Date.now() });
        if (q.tasks.length > 60) q.tasks = q.tasks.slice(-60);
        sent++;
      });
      if (!sent) { NQ.toast('هذا الواجب مُرسل بالفعل'); return; }
      NQ.persist(); NQ.toast(dow != null ? `تم ✓ سيصل الواجب كل ${DOWS[dow]}` : sent > 1 ? `تم إرسال الواجب إلى ${num(sent)} أبناء ✓` : 'تم إرسال الواجب ✓'); rerender();
    };
    app.querySelectorAll('[data-tdel]').forEach(b => b.onclick = () => { p.tasks = (p.tasks || []).filter(t => t.id !== b.dataset.tdel); NQ.persist(); rerender(); });
    // إيقاف الواجب المتكرر (يبقى محفوظاً بعلامة إيقاف حتى لا تعيده مزامنة جهاز آخر)
    app.querySelectorAll('[data-rtoff]').forEach(b => b.onclick = () => { const r = (p.routines || []).find(x => x.id === b.dataset.rtoff); if (r) { r.off = Date.now(); NQ.persist(); NQ.toast('تم إيقاف الواجب المتكرر'); rerender(); } });
    app.querySelectorAll('[data-congrats]').forEach(b => b.onclick = () => {
      const G = Gm(), bd = (G && G._badges ? G._badges(p) : []).find(x => x.id === b.dataset.congrats); if (!bd) return;
      p.msg = { text: `مبروك وسام «${bd.name}» ${bd.icon} أنا فخور ${gx(p, 'بك', 'بكِ')}! 🌟`.slice(0, 140), t: Date.now(), seen: null };
      NQ.persist(); NQ.toast('تم إرسال التهنئة ✓'); rerender();
    });
    app.querySelectorAll('[data-rec]').forEach(b => b.onclick = () => { const r = p.records.find(x => String(x.id) === b.dataset.rec); if (r) showDetails(r); });
    const lf = document.getElementById('px-lim');
    if (lf) lf.onsubmit = e => {
      e.preventDefault();
      const f = document.getElementById('px-lf').value, t = document.getElementById('px-lt').value, m = +document.getElementById('px-lm').value;
      if ((f === '') !== (t === '')) { NQ.toast('اختر بداية ونهاية الوقت، أو اترك الاثنين «أي وقت»'); return; }
      const lim = { from: f === '' ? null : +f, to: t === '' ? null : +t, max: m || 0 };
      p.limits = (lim.from == null && !lim.max) ? null : lim;
      NQ.persist(); NQ.toast('تم حفظ أوقات المذاكرة ✓'); rerender();
    };
    const mt = document.getElementById('px-mt');
    app.querySelectorAll('[data-msgq]').forEach(b => b.onclick = () => { mt.value = msgsFor(p)[+b.dataset.msgq]; mt.focus(); });
    // إدراج الرمز مكان المؤشر (مع احترام الحد الأقصى 140 حرفاً)
    app.querySelectorAll('[data-emo]').forEach(b => b.onclick = () => {
      const e = b.dataset.emo, s = mt.selectionStart ?? mt.value.length, en = mt.selectionEnd ?? s;
      const next = mt.value.slice(0, s) + e + mt.value.slice(en);
      if (next.length > 140) { NQ.toast('الرسالة وصلت للحد الأقصى (140 حرفاً)'); return; }
      mt.value = next; mt.focus(); const pos = s + e.length; mt.setSelectionRange(pos, pos);
    });
    const mf = document.getElementById('px-msg');
    if (mf) mf.onsubmit = e => { e.preventDefault(); const t = mt.value.trim().slice(0, 140); if (!t) return; p.msg = { text: t, t: Date.now(), seen: null }; NQ.persist(); NQ.toast('تم إرسال الرسالة ✓'); rerender(); };
    bindSchedule(p, 'parent', rerender);
    const ef = null;
    if (ef) ef.onsubmit = e => {
      e.preventDefault(); const sid = document.getElementById('px-es').value, d = document.getElementById('px-ed').value;
      if (!sid || !d || daysTo(d) < 0) { NQ.toast('اختر تاريخاً من اليوم فصاعداً'); return; }
      p.exams = (p.exams || []).filter(x => !(x.sid === sid && x.date === d));
      const tm = document.getElementById('px-et').value || '08:00';
      if (examAt({ date: d, time: tm }) <= Date.now()) { NQ.toast('هذا الموعد مضى بالفعل'); return; }
      p.exams.push({ id: NQ.newId(), sid, date: d, time: tm, created: Date.now() });
      p.exams = p.exams.filter(x => daysTo(x.date) > -30);
      NQ.persist(); NQ.toast('تمت إضافة الامتحان ✓'); rerender();
    };
    app.querySelectorAll('[data-px-report]').forEach(b => b.onclick = () => { api.view = 'report'; rerender(); window.scrollTo(0, 0); });
  }

  /* ================= 3) التقرير الأسبوعي ================= */
  const REPORT_CSS = `.rp{font-family:'Tajawal',system-ui,Tahoma,sans-serif;font-weight:500;color:#1c2430;background:#fff;max-width:820px;margin:0 auto;padding:28px;border-radius:16px;line-height:1.7}
.rp h1{margin:0;font-size:1.5rem;font-family:'Cairo',system-ui,sans-serif;font-weight:900}.rp h2{font-family:'Cairo',system-ui,sans-serif;font-weight:800;font-size:1.05rem;margin:22px 0 8px;padding-bottom:4px;border-bottom:2px solid #0f766e;color:#0f766e}
.rp .rp-sub{color:#5f6b72;margin:2px 0 0}.rp .rp-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:16px}
.rp .rp-kpis div{border:1px solid #e1e4dc;border-radius:12px;padding:10px;text-align:center}.rp .rp-kpis b{display:block;font-size:1.35rem}.rp .rp-kpis small{color:#5f6b72}
.rp table{width:100%;border-collapse:collapse;font-size:.92rem}.rp th,.rp td{text-align:right;padding:6px 8px;border-bottom:1px solid #e1e4dc}.rp th{background:#f3f4ef}
.rp .up{color:#15803d;font-weight:700}.rp .down{color:#b91c1c;font-weight:700}.rp .note{background:#fff3df;border-radius:10px;padding:10px 14px;margin-top:8px}
.rp .rp-days{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;text-align:center}.rp .rp-days div{border-radius:10px;padding:6px;background:#f3f4ef}.rp .rp-days .ok{background:#e6f5ea}
.rp .rp-foot{margin-top:24px;color:#5f6b72;font-size:.8rem;text-align:center}
@media (max-width:600px){.rp{padding:16px}.rp .rp-kpis{grid-template-columns:repeat(2,1fr)}}
@media print{.rp{padding:0;max-width:none}}`;
  function reportInner(p) {
    const NQ = N(), G = Gm(), now = Date.now(), from = now - 7 * DAY, pf = from - 7 * DAY;
    const rs = p.records.filter(r => r.date >= from), prev = p.records.filter(r => r.date >= pf && r.date < from);
    const a = avgOf(rs), b = avgOf(prev), mins = Math.round(rs.reduce((s, r) => s + (r.secs || 0), 0) / 60);
    const goal = G ? G._goalOf(p) : 20;
    const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { d, n: G ? G._answeredOn(p, ymd(d)) : 0 }; });
    const cmp = compare(p, 7).rows;
    const weak = NQ.SUBJECTS.filter(s => s.grade === p.grade).flatMap(s => NQ.subjectStats(s, p.records).weak).sort((x, y) => x.pct - y.pct).slice(0, 6);
    const tasks = (p.tasks || []).filter(t => t.created >= from || !taskStatus(p, t).done).map(t => ({ t, st: taskStatus(p, t), s: NQ.subjectById(t.sid) })).filter(x => x.s);
    const dt = d => d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
    const tips = [];
    if (a == null) tips.push(gx(p, 'لم يحل الطالب', 'لم تحل الطالبة') + ' أي اختبار هذا الأسبوع، يُنصح بتحديد وقت ثابت للمذاكرة يومياً.');
    else if (b != null && a < b - 4) tips.push(`انخفض المتوسط ${num(b - a)} درجات عن الأسبوع السابق.`);
    else if (b != null && a > b + 4) tips.push(`تحسّن المتوسط ${num(a - b)} درجات عن الأسبوع السابق 👏`);
    if (weak.length) tips.push(`يُنصح بمراجعة: ${weak.slice(0, 3).map(w => w.name).join('، ')}.`);
    const goalDays = days.filter(d => d.n >= goal).length;
    return `<div class="rp">
      <h1>التقرير الأسبوعي: ${esc(p.name)}</h1>
      <p class="rp-sub">${esc(p.grade)} · من ${dt(new Date(from))} إلى ${dt(new Date())}</p>
      <div class="rp-kpis">
        <div><b>${a == null ? '—' : num(a) + '٪'}</b><small>متوسط الدرجات${b != null ? ` (قبلها ${num(b)}٪)` : ''}</small></div>
        <div><b>${num(rs.length)}</b><small>اختبارات</small></div>
        <div><b>${num(rs.reduce((s, r) => s + (r.total || 0), 0))}</b><small>سؤالاً</small></div>
        <div><b>${num(mins)} د</b><small>وقت المذاكرة</small></div>
      </div>
      <h2>المذاكرة يومياً (الهدف ${num(goal)} سؤالاً · تحقق ${num(goalDays)} من ${num(7)} أيام)</h2>
      <div class="rp-days">${days.map(d => `<div class="${d.n >= goal ? 'ok' : ''}"><small>${d.d.toLocaleDateString('ar-EG', { weekday: 'short' })}</small><br><b>${num(d.n)}</b></div>`).join('')}</div>
      <h2>المستوى في المواد</h2>
      ${cmp.length ? `<table><thead><tr><th>المادة</th><th>الأسبوع السابق</th><th>هذا الأسبوع</th><th>التغيّر</th></tr></thead><tbody>${cmp.map(x => `<tr><td>${esc(x.s.name)}</td><td>${x.b == null ? '—' : num(x.b) + '٪'}</td><td><b>${x.a == null ? '—' : num(x.a) + '٪'}</b></td><td>${x.d == null ? '—' : x.d > 0 ? `<span class="up">▲ ${num(x.d)}</span>` : x.d < 0 ? `<span class="down">▼ ${num(-x.d)}</span>` : '='}</td></tr>`).join('')}</tbody></table>` : '<p>لا توجد اختبارات في آخر أسبوعين.</p>'}
      <h2>دروس تحتاج مراجعة</h2>
      ${weak.length ? `<table><thead><tr><th>الدرس</th><th>المادة</th><th>أفضل درجة</th></tr></thead><tbody>${weak.map(w => `<tr><td>${esc(w.name)}</td><td>${esc(w.s.name)}</td><td class="down">${num(w.pct)}٪</td></tr>`).join('')}</tbody></table>` : '<p>كل الدروس المحلولة درجتها 65٪ أو أكثر.</p>'}
      ${tasks.length ? `<h2>الواجبات</h2><table><thead><tr><th>الواجب</th><th>المادة</th><th>الحالة</th></tr></thead><tbody>${tasks.map(x => `<tr><td>${esc(x.t.title)}</td><td>${esc(x.s.name)}</td><td>${x.st.done ? (x.st.rec ? `<span class="up">تم · ${num(x.st.rec.pct)}٪</span>` : '<span class="up">تم</span>') : `<span class="${x.st.late ? 'down' : ''}">${dueTxt(x.t.due)}</span>`}</td></tr>`).join('')}</tbody></table>` : ''}
      ${tips.length ? `<div class="rp-notes" style="break-inside:avoid;page-break-inside:avoid"><h2>ملاحظات</h2>${tips.map(t => `<p class="note">${esc(t)}</p>`).join('')}</div>` : ''}
      <p class="rp-foot">قِمّة · ${dt(new Date())}</p>
    </div>`;
  }
  // مكتبة تحويل الصفحة إلى PDF (تُحمّل عند أول استخدام فقط)
  let pdfLib = null;
  const loadPdfLib = () => pdfLib || (pdfLib = new Promise((res, rej) => {
    if (window.html2pdf) return res();
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
    s.onload = () => window.html2pdf ? res() : rej(new Error('pdf'));
    s.onerror = () => { pdfLib = null; rej(new Error('pdf')); };
    document.head.appendChild(s);
  }));
  function renderReport(p, back) {
    const NQ = N(), app = NQ.app;
    app.innerHTML = `<section class="pr-page px-report">
      <div class="px-rbar no-print">
        <button type="button" class="btn ghost" id="px-back">→ رجوع للتقرير الكامل</button>
        <span style="flex:1"></span>
        <button type="button" class="btn ghost" id="px-print">🖨️ طباعة / PDF</button>
        <button type="button" class="btn ghost" id="px-share" hidden>📤 مشاركة</button>
        <button type="button" class="btn" id="px-dl">⬇ تنزيل PDF</button>
      </div>
      <p class="hint no-print" id="px-rhint" style="margin:0 0 12px">لإرساله للمدرس: نزّل التقرير كملف PDF ثم أرسله بالواتساب أو البريد.</p>
      <style>${REPORT_CSS}</style>${reportInner(p)}
    </section>`;
    const filename = 'تقرير-' + String(p.name).trim().replace(/\s+/g, '-') + '-' + ymd() + '.pdf';
    // مشاركة الملف مباشرة (واتساب وغيره) في المتصفحات التي تدعم مشاركة الملفات، ويُجهَّز الملف مسبقاً
    // لأن المتصفح يشترط أن تبدأ المشاركة مباشرة بعد الضغط
    const shareBtn = document.getElementById('px-share');
    let canShare = false;
    try { canShare = !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'a.pdf', { type: 'application/pdf' })] })); } catch (e) { }
    if (canShare) {
      shareBtn.hidden = false; document.getElementById('px-rhint').textContent = 'أرسله لوالد الطالب الآخر أو للمدرس بزر «مشاركة» (واتساب، بريد…)، أو نزّله كملف PDF.';
      let ready = null; const prep = () => ready || (ready = buildPdf(p, filename).catch(e => { ready = null; throw e; }));
      prep().catch(() => { });
      shareBtn.onclick = async () => {
        let blob = null;
        try { blob = await Promise.race([prep(), new Promise(r => setTimeout(() => r(null), 600))]); } catch (e) { NQ.toast('تعذّر تجهيز الملف للمشاركة'); return; }
        if (!blob) { shareBtn.textContent = '⏳ جارٍ التجهيز…'; prep().then(() => { shareBtn.textContent = '📤 مشاركة (جاهز)'; }).catch(() => { shareBtn.textContent = '📤 مشاركة'; }); return; }
        try { await navigator.share({ files: [new File([blob], filename, { type: 'application/pdf' })], title: 'التقرير الأسبوعي: ' + p.name }); }
        catch (e) { if (e && e.name !== 'AbortError') NQ.toast('تعذّرت المشاركة، نزّل الملف وأرسله'); }
        shareBtn.textContent = '📤 مشاركة';
      };
    }
    document.getElementById('px-back').onclick = () => { api.view = null; back(); window.scrollTo(0, 0); };
    document.getElementById('px-print').onclick = () => {
      document.body.classList.add('px-printing');
      try { window.print(); } catch (e) { NQ.toast('الطباعة غير متاحة هنا، نزّل التقرير واطبعه'); }
      setTimeout(() => document.body.classList.remove('px-printing'), 500);
    };
    // تنزيل التقرير كملف PDF (صفحات A4) يُرسم من التقرير الظاهر نفسه
    document.getElementById('px-dl').onclick = async () => {
      const btn = document.getElementById('px-dl'), label = btn.textContent;
      btn.disabled = true; btn.textContent = '⏳ جارٍ تجهيز PDF…';
      try {
        const blob = await buildPdf(p, filename);
        let dl = null;
        if (window.claude && typeof window.claude.use === 'function') { try { dl = await window.claude.use('downloads'); } catch (e) { } }
        if (dl) { try { await dl.save({ filename, data: blob }); NQ.toast('تم حفظ التقرير ✓'); } catch (e) { if (e && e.code !== 'declined') NQ.toast('تعذّر التنزيل هنا'); } return; }
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        NQ.toast('تم تنزيل التقرير PDF ✓');
      } catch (e) {
        NQ.toast('تعذّر تجهيز ملف PDF. استخدم «طباعة / PDF» واختر «حفظ كـ PDF».');
      } finally {
        btn.disabled = false; btn.textContent = label;
      }
    };
  }
  // يرسم التقرير كملف PDF (صفحات A4)
  async function buildPdf(p, filename) {
    await loadPdfLib();
    try { await document.fonts.ready; } catch (e) { }
    // نسخة بعرض صفحة A4 حتى يكون الشكل واحداً على الكمبيوتر والموبايل
    const box = document.createElement('div');
    box.setAttribute('aria-hidden', 'true');
    box.style.cssText = 'position:absolute;left:0;top:0;z-index:-1;width:760px;background:#fff;direction:rtl';
    box.innerHTML = `<style>${REPORT_CSS}.rp{max-width:none;border-radius:0;padding:8px 22px 8px 10px}</style>${reportInner(p)}`;
    document.body.appendChild(box);
    try {
      // الرسم عبر محرك المتصفح نفسه (foreignObject) يحافظ على تشكيل العربية والمسافات؛ وإن لم يدعمه المتصفح نرجع للرسم العادي
      const make = fo => window.html2pdf().set({
        margin: [10, 10, 12, 10], filename,
        image: { type: 'jpeg', quality: 0.95 },
        html2canvas: { scale: 2, backgroundColor: '#ffffff', useCORS: true, foreignObjectRendering: fo, scrollX: 0, scrollY: 0, x: 0, y: 0, windowWidth: 760 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['css', 'legacy'], avoid: ['tr', 'h2', '.rp-kpis', '.rp-days', '.rp-notes'] }
      }).from(box.querySelector('.rp')).outputPdf('blob');
      try { return await make(true); } catch (e) { return await make(false); }
    } finally { box.remove(); }
  }

  /* ================= حفظ تفاصيل الإجابات + الدمج ================= */
  const KEEP_DETAILS = 40;
  function trimDetails(p) {
    let n = 0;
    for (let i = p.records.length - 1; i >= 0; i--) { if (p.records[i].ans) { n++; if (n > KEEP_DETAILS) delete p.records[i].ans; } }
  }
  function merge(t, src) {
    ['msg', 'limits'].forEach(k => { if (t[k] == null && src[k] != null) t[k] = src[k]; });
    if (src.srs) { t.srs = t.srs || {}; Object.entries(src.srs).forEach(([id, e]) => { const m = t.srs[id]; if (!m || (e && e.d > m.d)) t.srs[id] = e; }); }
    if (t.msg && src.msg && src.msg.t === t.msg.t && src.msg.seen && !t.msg.seen) { t.msg.seen = src.msg.seen; if (src.msg.re) t.msg.re = src.msg.re; }
    if (t.msg && src.msg && src.msg.t > t.msg.t) t.msg = src.msg;
    if (src.gender && src.genderT && !(t.genderT >= src.genderT)) { t.gender = src.gender; t.genderT = src.genderT; }
    if (src.examPermT && !(t.examPermT >= src.examPermT)) { t.examPerm = src.examPerm; t.examPermT = src.examPermT; }
    if (window.NQStudy) window.NQStudy.merge(t, src);
    if (src.examsDel) t.examsDel = [...new Set([...(t.examsDel || []), ...src.examsDel])].slice(-150);
    ['tasks', 'exams', 'routines'].forEach(k => {
      if (!src[k]) return; const have = new Map((t[k] || []).map(x => [x.id, x]));
      src[k].forEach(x => { const m = have.get(x.id); if (!m) have.set(x.id, x); else if (k === 'exams' && (x.t || 0) > (m.t || 0)) have.set(x.id, x); else { if (x.doneAt && !m.doneAt) m.doneAt = x.doneAt; if (x.off && !m.off) m.off = x.off; } });
      t[k] = [...have.values()];
    });
    if (t.examsDel && t.exams) { const del = new Set(t.examsDel); t.exams = t.exams.filter(x => !del.has(x.id)); }
  }

  /* ================= ربط أجهزة الأسرة ================= */
  function familyHtml() {
    const F = window.NQFamily; if (!F || !F.enabled()) return '';
    const NQ = N(), st = F.status();
    const state = !NQ.synced ? '⏳ جارٍ الاتصال بحساب الأسرة…' : st.err ? '⚠️ تعذّر الحفظ الآن، سيُعاد المحاولة تلقائياً' : st.pending ? '⏳ جارٍ الحفظ…' : `☁️ كل البيانات محفوظة${st.lastSync ? ' · آخر مزامنة ' + new Date(st.lastSync).toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' }) : ''}`;
    return `<section class="card px-family-row">
      <div class="px-fam-info"><b>📱 أجهزة الأسرة</b><small>${state}</small></div>
      <div class="px-fam-acts">
        <button type="button" class="linkish" id="fam-other">عندي كود من جهاز آخر</button>
        <button type="button" class="btn" id="fam-open">+ ربط جهاز جديد</button>
      </div>
    </section>${acctHtml()}`;
  }
  // ربط الأسرة بحساب ولي الأمر (اختياري): استعادة على أي جهاز + إمكانية إلغاء الروابط القديمة
  function acctHtml() {
    const F = window.NQFamily, NQ = N();
    if (!NQ.acctOk || !NQ.acctOk()) return '';
    const a = F.account();
    if (a) return `<section class="card px-acct on">
      <div class="px-fam-info"><b>🔐 حساب الأسرة محفوظ في حسابك</b><small>مربوط بـ <bdi dir="ltr">${esc(a.e || a.n)}</bdi>. على أي جهاز جديد ادخل بنفس الحساب من «ربط هذا الجهاز بحساب الأسرة» لتعود كل البيانات.</small></div>
      <div class="px-fam-acts"><button type="button" class="linkish" id="acct-out">تسجيل الخروج</button><button type="button" class="btn ghost" id="acct-rotate">تغيير رابط الأسرة</button></div>
      <p class="err" id="acct-err" role="alert"></p></section>`;
    return `<section class="card px-acct">
      <div class="px-fam-info"><b>🔐 احمِ درجات أبنائك من الضياع</b><small>اربط حساب الأسرة بحسابك، فتستعيد كل البيانات على أي جهاز جديد بدون كود، وتستطيع إلغاء الروابط القديمة. لا يحتاج الطلاب أي حساب.</small></div>
      <div class="px-fam-acts sc-provs">${window.NQSchools.providerBtns('data-aprov', true)}</div>
      <p class="err" id="acct-err" role="alert"></p></section>`;
  }
  function bindAcct() {
    const F = window.NQFamily, NQ = N(), err = document.getElementById('acct-err');
    document.querySelectorAll('[data-aprov]').forEach(b => b.onclick = async () => {
      err.textContent = '⏳ جارٍ الربط…';
      const r = await NQ.acctSignIn(b.dataset.aprov);
      if (r === 'recovered' || r === 'linked') { NQ.toast(r === 'recovered' ? 'تمت استعادة حساب الأسرة المربوط بحسابك ✓' : 'تم ربط حساب الأسرة بحسابك ✓'); NQ.route(); return; }
      err.textContent = r;
    });
    const out = document.getElementById('acct-out');
    if (out) out.onclick = async () => {
      if (!(await NQ.ask('تسجيل الخروج من هذا الجهاز فقط. بيانات الأسرة تبقى كما هي، وتبقى مربوطة بحسابك لاستعادتها لاحقاً.', 'تسجيل الخروج'))) return;
      await F.signOut(); NQ.route();
    };
    const rot = document.getElementById('acct-rotate');
    if (rot) rot.onclick = async () => {
      if (!(await NQ.ask('سيتوقف كل رابط أو كود أسرة أُرسل من قبل، وتنفصل كل الأجهزة المربوطة عدا الأجهزة التي تدخل بحسابك. بعدها أرسل رابط الربط الجديد لأجهزة أبنائك. هل تريد المتابعة؟', 'تغيير الرابط', true))) return;
      err.textContent = '⏳ جارٍ تغيير الرابط…'; rot.disabled = true;
      try { await F.rotate(); NQ.persist(); NQ.toast('تم تغيير رابط الأسرة ✓ أرسل الرابط الجديد لأجهزة الأسرة'); NQ.route(); }
      catch (e) { rot.disabled = false; err.textContent = e && e.code === 'http_403' ? 'ليس لديك صلاحية على هذه الأسرة. سجّل الخروج ثم ادخل بالحساب المربوط بها.' : 'تعذّر تغيير الرابط. تأكد من الإنترنت وحاول مرة أخرى.'; }
    };
  }
  const ICO = {
    near: '<svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>',
    far: '<svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 005.66 0l3-3a4 4 0 00-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 00-5.66 0l-3 3a4 4 0 005.66 5.66l1-1"/></svg>',
    wa: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 01-13.5 7.8L3 21l1.2-4.5A9 9 0 1121 12z"/></svg>',
    share: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7"/><path d="M16 6l-4-4-4 4"/><path d="M12 2v13"/></svg>',
    copy: '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3"/></svg>'
  };
  const joinUrl = () => location.origin + location.pathname + '#join-' + window.NQFamily.code();
  let qrLib = null;
  const loadQr = () => qrLib || (qrLib = new Promise((res, rej) => {
    if (window.qrcode) return res();
    const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
    s.onload = res; s.onerror = () => { qrLib = null; rej(new Error('qr')); }; document.head.appendChild(s);
  }));
  const SHARE_TEXT = 'رابط ربط جهازك بحساب أسرتنا في منصة قِمّة (لا ترسله لأحد خارج الأسرة):';
  async function copyText(t, ok) { try { await navigator.clipboard.writeText(t); N().toast(ok); } catch (e) { N().toast(t); } }
  // نافذة «ربط جهاز جديد»: سؤال واحد ثم الطريقة المناسبة (على الموبايل تظهر من أسفل الشاشة)
  function openLinkWindow() {
    const F = window.NQFamily;
    document.querySelectorAll('.overlay.px-link').forEach(x => x.remove());
    const ov = document.createElement('div'); ov.className = 'overlay px-link';
    const close = () => { ov.remove(); document.removeEventListener('keydown', onKey); if (opener) opener.focus(); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    const opener = document.activeElement;
    const shell = (title, body, back) => `<div class="card px-sheet" role="dialog" aria-modal="true" aria-labelledby="pxl-t">
      <span class="px-grab" aria-hidden="true"></span>
      <div class="px-sheet-head">${back ? '<button type="button" class="px-icon-btn" data-back aria-label="رجوع">→</button>' : ''}<h2 id="pxl-t">${title}</h2><button type="button" class="px-icon-btn" data-x aria-label="إغلاق">×</button></div>
      ${body}
      <p class="hint px-sheet-note">🔒 الرابط والكود مفتاح بيانات الأسرة، أرسلهما لأفراد الأسرة فقط.</p></div>`;
    const bind = () => {
      ov.querySelector('[data-x]').onclick = close;
      const b = ov.querySelector('[data-back]'); if (b) b.onclick = () => step('choose');
      const f = ov.querySelector('button:not([data-x]):not([data-back])') || ov.querySelector('[data-x]'); if (f) f.focus();
    };
    function step(s) {
      if (s === 'choose') {
        ov.innerHTML = shell('أين الجهاز الآخر؟', `<div class="px-choose">
          <button type="button" class="px-choice on" data-go="near">${ICO.near}<b>بجانبي الآن</b><small>أعرض كود QR لتصويره بالكاميرا</small></button>
          <button type="button" class="px-choice" data-go="far">${ICO.far}<b>في مكان آخر</b><small>أرسل رابطاً بالواتساب أو أي تطبيق</small></button>
        </div>
        <details class="px-fam-manual"><summary>أو اكتب الكود يدوياً</summary>
          <p class="muted" style="margin:6px 0">في الجهاز الآخر اختر «عندي كود أسرة من جهاز آخر» واكتب:</p>
          <div class="px-fam-code"><b dir="ltr">${F.pretty(F.code())}</b><button type="button" class="btn ghost small" data-copycode>نسخ</button></div>
        </details>`);
        bind();
        ov.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { const par = N().store.parent; if (par && !par.famDone) { par.famDone = Date.now(); N().persist(); } step(b.dataset.go); });
        ov.querySelector('[data-copycode]').onclick = () => copyText(F.pretty(F.code()), 'تم نسخ الكود ✓');
      } else if (s === 'near') {
        ov.innerHTML = shell('صوّر هذا الكود', `<div class="px-qr-step"><div class="px-qr-img" id="pxl-qr"><p class="muted">⏳ جارٍ التجهيز…</p></div>
          <ol class="px-steps"><li>افتح الكاميرا في الجهاز الآخر.</li><li>وجّهها على الكود حتى يظهر رابط.</li><li>اضغط الرابط ثم «نعم، اربط الجهاز».</li></ol></div>`, true);
        bind();
        loadQr().then(() => {
          const q = window.qrcode(0, 'M'); q.addData(joinUrl()); q.make();
          const el = ov.querySelector('#pxl-qr'); if (!el) return;
          el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'كود QR لربط جهاز آخر بحساب الأسرة');
          el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
        }).catch(() => { const el = ov.querySelector('#pxl-qr'); if (el) el.innerHTML = '<p class="muted">تعذّر تجهيز الكود (يحتاج إنترنت). ارجع واختر «في مكان آخر».</p>'; });
      } else {
        const url = joinUrl();
        ov.innerHTML = shell('أرسل رابط الربط', `<div class="px-send">
          <a class="px-send-btn wa" href="https://wa.me/?text=${encodeURIComponent(SHARE_TEXT + '\n' + url)}" target="_blank" rel="noopener">${ICO.wa}<span><b>إرسال بالواتساب</b><small>لنفسك أو لأحد أفراد الأسرة</small></span></a>
          ${navigator.share ? `<button type="button" class="px-send-btn" data-share>${ICO.share}<span><b>مشاركة بتطبيق آخر</b><small>رسائل، بريد، تيليجرام…</small></span></button>` : ''}
          <button type="button" class="px-send-btn" data-copy>${ICO.copy}<span><b>نسخ الرابط</b><small>للصقه في أي مكان</small></span></button>
        </div><p class="muted" style="margin:0">افتح الرابط على الجهاز الآخر، ثم اضغط «نعم، اربط الجهاز».</p>`, true);
        bind();
        const sh = ov.querySelector('[data-share]');
        if (sh) sh.onclick = async () => { try { await navigator.share({ title: 'قِمّة', text: SHARE_TEXT, url }); } catch (e) { } };
        ov.querySelector('[data-copy]').onclick = () => copyText(url, 'تم نسخ رابط الربط ✓');
      }
    }
    ov.onclick = e => { if (e.target === ov) close(); };
    document.addEventListener('keydown', onKey);
    document.body.appendChild(ov);
    step('choose');
  }
  function bindFamily() {
    const F = window.NQFamily; if (!F || !F.enabled()) return;
    const op = document.getElementById('fam-open'); if (op) op.onclick = openLinkWindow;
    const ot = document.getElementById('fam-other'); if (ot) ot.onclick = () => N().familyJoinDialog();
    bindAcct();
  }

  const api = { view: null, showDetails, familyHtml, bindFamily, homeHtml, bindHome, blocked, alerts, kidHtml, bindKid, renderReport, trimDetails, merge, whatsNewHtml, guideHtml, bindGuide, mistakesSheet, openTasks, taskStatus, dueTxt, upcoming, examPlan, scheduleHtml, bindSchedule, renderSchedule, parentEveHtml, bindParentEve };
  window.NQP = api;
})();
