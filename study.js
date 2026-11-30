/* جداول المذاكرة:
   ١) «جدول المذاكرة»: يحدد ولي الأمر بدايته ونهايته (مثلاً حتى قبل الاختبارات بيومين)، ويمر على كل الدروس المقررة بالتناوب بين المواد.
   ٢) «جدول فترة الاختبارات»: يبدأ بعد الأول ويُبنى من جدول الاختبارات؛ الأيام قبل كل اختبار لمادته فقط، واليوم السابق له لاختباراتها الشاملة وأخطائها.
   الدروس المقررة تُحدَّد داخل كل اختبار (e.scope) ويستخدمها الجدولان.
   + جدول اختبارات وزارة التربية الجاهز. يُحفظ في ملف الطالب (p.studyPlan و p.examStudy) ويُزامن مع أجهزة الأسرة. */
(function () {
  const N = () => window.NQ;
  const esc = s => N().esc(s == null ? '' : s);
  const num = n => Number(n || 0).toLocaleString('ar-EG');
  const DAY = 864e5;
  const pad = n => String(n).padStart(2, '0');
  const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dAt = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = dAt(s); d.setDate(d.getDate() + n); return ymd(d); };
  const between = (a, b) => Math.round((dAt(b) - dAt(a)) / DAY);
  const fday = s => dAt(s).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
  const fshort = s => dAt(s).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' });
  const DOWS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, Math.round(x)));
  const minsTxt = m => m >= 60 ? (m % 60 ? `${num(Math.floor(m / 60))} س ${num(m % 60)} د` : m === 60 ? 'ساعة' : m === 120 ? 'ساعتان' : `${num(m / 60)} ساعات`) : `${num(m)} د`;
  const canEdit = (p, who) => who === 'parent' || p.examPerm === 'edit';
  const unitShort = u => String(u.name).split(':')[0].trim();
  const lessonName = l => l.name.includes(l.short) ? l.name : l.short + ': ' + l.name;

  /* ================= جدول وزارة التربية ================= */
  const MOE = {
    title: 'اختبارات نهاية الفترة الدراسية الأولى 2026/2027',
    grades: {
      'الصف السادس': [['math6', '2026-12-20', '08:00'], ['arabic6', '2026-12-21', '08:00'], ['science6', '2026-12-23', '08:00'], ['english6', '2026-12-24', '08:00'], ['social6', '2026-12-27', '08:00'], ['islamic6', '2026-12-28', '08:00']],
      'الصف الثامن': [['math8', '2026-12-20', '08:00'], ['social', '2026-12-21', '08:00'], ['science8', '2026-12-23', '08:00'], ['english8', '2026-12-24', '08:00'], ['islamic8', '2026-12-27', '08:00'], ['arabic8', '2026-12-28', '08:00']]
    }
  };
  const moeRows = p => (MOE.grades[p && p.grade] || []).filter(([sid, d]) => d >= ymd() && N().subjectById(sid));
  const moeMissing = p => moeRows(p).filter(([sid, d]) => !(p.exams || []).some(e => e.sid === sid && e.date === d));
  function addMoe(p) {
    const add = moeMissing(p);
    p.exams = (p.exams || []).concat(add.map(([sid, date, time]) => ({ id: N().newId(), sid, date, time, note: 'حسب جدول وزارة التربية', by: 'moe', created: Date.now(), t: Date.now() })));
    return add.length;
  }
  function moeBox(p) {
    const miss = moeMissing(p); if (!miss.length) return '';
    return `<div class="sp-moe"><span aria-hidden="true">🏛️</span><div><b>جدول وزارة التربية متاح</b><small>${esc(MOE.title)} · ${esc(p.grade)} · ${num(miss.length)} ${miss.length <= 10 ? 'مواعيد' : 'موعداً'}. بعد الإضافة حدّد الدروس المقررة لكل اختبار.</small></div>
      <button type="button" class="btn small" data-spmoe="${esc(p.id)}">أضف المواعيد</button></div>`;
  }
  function bindMoe(p, done) {
    document.querySelectorAll(`[data-spmoe="${p.id}"]`).forEach(b => b.onclick = () => {
      const n = addMoe(p); N().persist(); N().toast(`تمت إضافة ${num(n)} مواعيد من جدول الوزارة ✓`); done();
    });
  }

  /* ================= الدروس المقررة (داخل كل اختبار) ================= */
  const allKeys = s => s.units.flatMap(u => u.lessons.map(l => u.id + '/' + l.id));
  // أقرب اختبار قادم للمادة بعد تاريخ معيّن
  const examFor = (p, sid, from) => (p.exams || []).filter(e => e.sid === sid && e.date > (from || ymd())).sort((a, b) => a.date < b.date ? -1 : 1)[0] || null;
  const scopeOf = (p, sid, from) => { const e = examFor(p, sid, from); return e && Array.isArray(e.scope) && e.scope.length ? e.scope : null; };
  function scopeSummary(s, keys) {
    if (!keys) return 'كل الوحدات';
    const set = new Set(keys);
    const parts = s.units.map(u => { const n = u.lessons.filter(l => set.has(u.id + '/' + l.id)).length; return !n ? '' : n === u.lessons.length ? `${unitShort(u)} كاملة` : `${unitShort(u)} (${num(n)} من ${num(u.lessons.length)} ${u.lessons.length <= 10 ? 'دروس' : 'درساً'})`; }).filter(Boolean);
    return parts.join(' · ') || 'لم يُحدَّد';
  }
  // شجرة اختيار: الوحدة تختار كل دروسها، ويمكن إلغاء درس منها
  function scopeTree(s, keys) {
    const set = keys ? new Set(keys) : null;
    return `<div class="sc-tree">${s.units.map(u => {
      const ls = u.lessons.map(l => ({ k: u.id + '/' + l.id, l })), on = ls.filter(x => !set || set.has(x.k)).length;
      return `<div class="sc-unit"><label class="gm-check sc-uh"><input type="checkbox" data-tu="${u.id}" ${on === ls.length ? 'checked' : ''} ${on && on < ls.length ? 'data-ind="1"' : ''}> <b>${esc(u.name)}</b> <small class="muted" data-tn="${u.id}">${num(on)} من ${num(ls.length)}</small></label>
        <div class="sc-lessons">${ls.map(x => `<label class="gm-check"><input type="checkbox" data-tl="${u.id}" value="${esc(x.k)}" ${!set || set.has(x.k) ? 'checked' : ''}> ${esc(lessonName(x.l))}</label>`).join('')}</div></div>`;
    }).join('')}</div>`;
  }
  // نافذة تعديل مقرر اختبار (من جدول الاختبارات أو من صفحة جدول المذاكرة)
  function openScopeDialog(p, e, done) {
    const NQ = N(), s = e && NQ.subjectById(e.sid); if (!s) return;
    const ov = document.createElement('div'); ov.className = 'overlay';
    ov.innerHTML = `<div class="card xs-scope-dlg" role="dialog" aria-modal="true" aria-labelledby="xsd-t"><h2 id="xsd-t">📚 مقرر اختبار ${esc(s.name)}</h2>
      <p class="muted" style="margin:0">${esc(fday(e.date))}. ألغِ اختيار الدروس الخارجة عن الاختبار، أو وحدة كاملة.</p>
      <div class="sc-quick"><button type="button" class="linkish" data-all="1">اختيار الكل</button><button type="button" class="linkish" data-all="0">إلغاء الكل</button></div>
      <div id="xsd-tree">${scopeTree(s, Array.isArray(e.scope) && e.scope.length ? e.scope : null)}</div>
      <p class="err" id="xsd-err" role="alert"></p>
      <div class="actions"><button type="button" class="btn ghost" data-x>إلغاء</button><button type="button" class="btn" data-ok>حفظ المقرر</button></div></div>`;
    document.body.appendChild(ov); const t2 = ov.querySelector('#xsd-tree'); bindTree(t2);
    ov.querySelectorAll('[data-all]').forEach(b => b.onclick = () => { t2.querySelectorAll('[data-tl],[data-tu]').forEach(x => { x.checked = b.dataset.all === '1'; x.indeterminate = false; }); t2.querySelectorAll('[data-tu]').forEach(u => u.onchange()); });
    const close = () => ov.remove(); ov.onclick = ev => { if (ev.target === ov) close(); }; ov.querySelector('[data-x]').onclick = close;
    ov.querySelector('[data-ok]').onclick = () => {
      const sc = readTree(t2); if (sc && !sc.length) { ov.querySelector('#xsd-err').textContent = 'اختر درساً واحداً على الأقل.'; return; }
      if (sc) e.scope = sc; else delete e.scope; e.t = Date.now(); NQ.persist(); close();
      NQ.toast('تم حفظ المقرر ✓ أعد توزيع جدول المذاكرة ليأخذ به'); done();
    };
  }
  function bindTree(root) {
    const upd = uid => {
      const ls = [...root.querySelectorAll(`[data-tl="${uid}"]`)], on = ls.filter(x => x.checked).length, u = root.querySelector(`[data-tu="${uid}"]`);
      u.checked = on === ls.length; u.indeterminate = on > 0 && on < ls.length;
      const t = root.querySelector(`[data-tn="${uid}"]`); if (t) t.textContent = `${num(on)} من ${num(ls.length)}`;
    };
    root.querySelectorAll('[data-tu]').forEach(u => {
      if (u.dataset.ind) u.indeterminate = true;
      u.onclick = e => e.stopPropagation();
      u.onchange = () => { root.querySelectorAll(`[data-tl="${u.dataset.tu}"]`).forEach(x => { x.checked = u.checked; }); upd(u.dataset.tu); };
    });
    root.querySelectorAll('[data-tl]').forEach(x => x.onchange = () => upd(x.dataset.tl));
  }
  const readTree = root => { const all = [...root.querySelectorAll('[data-tl]')], on = all.filter(x => x.checked).map(x => x.value); return on.length === all.length ? null : on; };

  /* ================= محرك التوزيع ================= */
  // تقدير الوقت: مذاكرة الدرس من الكتاب (~١٠ د) + دقيقة لكل سؤال، وأقل للدروس التي سبق حلها
  function lessonTasks(p, s, scope, mode) {
    const st = N().subjectStats(s, p.records), set = scope ? new Set(scope) : null, out = [];
    s.units.forEach(u => u.lessons.forEach(l => {
      const key = u.id + '/' + l.id; if (set && !set.has(key)) return;
      const q = (l.questions || []).length, b = st.best[key], name = lessonName(l);
      if (mode === 'exam') {
        // فترة الاختبارات = مراجعة: كل الدروس اختيارية تملأ الوقت المتبقي بعد المراجعة الختامية، الأضعف أولاً
        if (b == null || b < 80) out.push({ sid: s.id, key, u: u.id, k: 'weak', mins: clamp(5 + q * 0.5, 8, 20), name, b, opt: true, rank: b == null ? -1 : b });
        else out.push({ sid: s.id, key, u: u.id, k: 'review', mins: clamp(q * 0.3, 4, 10), name, b, opt: true, rank: b });
        return;
      }
      if (b == null) out.push({ sid: s.id, key, u: u.id, k: 'learn', mins: clamp(10 + q, 10, 45), name });
      else if (b < 80) out.push({ sid: s.id, key, u: u.id, k: 'weak', mins: clamp(5 + q * 0.8, 10, 35), name, b });
      else out.push({ sid: s.id, key, u: u.id, k: 'review', mins: clamp(q * 0.4, 5, 12), name, b, opt: true });
    }));
    // ترتيب المنهج دائماً؛ في فترة الاختبارات: الدروس الضعيفة والجديدة بترتيبها، ثم المتقنة بترتيبها
    return mode === 'exam' ? out.filter(t => t.k === 'weak').concat(out.filter(t => t.k === 'review')) : out;
  }
  function finalTasks(p, s, scope) {
    const set = scope ? new Set(scope) : null, out = [];
    s.units.forEach(u => { if (u.lessons.length > 1 && (!set || u.lessons.some(l => set.has(u.id + '/' + l.id)))) out.push({ sid: s.id, key: u.id + '/exam', u: u.id, k: 'unit', mins: 15, name: 'الاختبار الشامل: ' + unitShort(u) }); });
    const wrong = (p.wrong && p.wrong[s.id] || []).length;
    out.push({ sid: s.id, key: 'mistakes', k: 'mistakes', mins: clamp(5 + wrong * 0.5, 10, 25), name: 'مراجعة أخطاء المادة' });
    return out;
  }
  /* mode 'general': cfg { start, end, mins, maxSubs, off, subs: [sid] }
     mode 'exam'   : cfg { start, end, mins, maxSubs, off } والمواد = كل مادة لها اختبار بعد البداية */
  function build(p, cfg, mode) {
    const NQ = N();
    const dates = []; for (let d = cfg.start; d <= cfg.end; d = addDays(d, 1)) if (!(cfg.off || []).includes(dAt(d).getDay())) dates.push(d);
    if (!dates.length) return { error: 'لا توجد أيام مذاكرة في هذه الفترة بعد استبعاد أيام الراحة.' };
    const days = dates.map(date => ({ date, exam: (p.exams || []).filter(e => e.date === date).map(e => e.sid), items: [], used: 0 }));
    const sids = mode === 'exam' ? [...new Set((p.exams || []).filter(e => e.date > cfg.start && e.date <= addDays(cfg.end, 1)).map(e => e.sid))] : cfg.subs;
    const scope = {};
    const S = sids.map(sid => {
      const s = NQ.subjectById(sid); if (!s) return null;
      const ex = examFor(p, sid, mode === 'exam' ? addDays(cfg.start, -1) : cfg.start), sc = scopeOf(p, sid, mode === 'exam' ? addDays(cfg.start, -1) : cfg.start);
      scope[sid] = sc;
      let dl = days.length - 1;
      // المادة لا تُوزَّع بعد اختبارها في الجدولين
      if (ex) { let k = -1; days.forEach((d, i) => { if (d.date < ex.date) k = i; }); dl = mode === 'exam' ? k : Math.min(dl, k); }
      const lessons = lessonTasks(p, s, sc, mode), finals = finalTasks(p, s, sc);
      const pinned = mode === 'exam' && ex;
      // في الجدول العام بدون اختبار للمادة: الاختبارات الشاملة في آخر دروسها
      return { s, sid, ex, dl, q: pinned ? lessons : mode === 'general' && !ex ? lessons.concat(finals) : lessons, finals: pinned ? finals : [], toExam: ex ? between(cfg.start, ex.date) : 999 };
    }).filter(Boolean).sort((a, b) => a.toExam - b.toExam);
    let fill = 1; // نسبة ما يُستخدم من وقت كل يوم (أقل من ١ إذا اتسع الوقت، فتتوزع الدروس على كل الأيام بالتساوي)
    if (mode === 'general') {
      // مراجعة مبكرة للمواد التي ليس لها في فترة الاختبارات إلا يوم واحد (اختبارها بعد اختبار آخر مباشرة)
      const exAfter = (p.exams || []).filter(e => e.date > cfg.end).sort((a, b) => a.date < b.date ? -1 : 1);
      S.forEach(x => {
        if (!x.ex || x.ex.date <= cfg.end) return;
        const i = exAfter.findIndex(e => e.id === x.ex.id), prev = i > 0 ? exAfter[i - 1].date : null;
        const room = prev ? between(prev, x.ex.date) : between(cfg.end, x.ex.date) - 1;
        if (room > 1) return;
        x.tight = true;
        x.q = x.q.concat(lessonTasks(p, x.s, scope[x.sid], 'exam').filter(t => t.k === 'weak' || t.k === 'review').map(t => Object.assign({}, t, { k: 'pre', opt: true })));
      });
      // المراجعات (للدروس المتقنة والمبكرة) تبقى في مكانها إذا اتسع الوقت، وتُحذف كلها إذا ضاق
      const capAll = days.reduce((a, d) => a + cfg.mins * (d.exam.length ? 0.6 : 1), 0), all = S.reduce((a, x) => a + x.q.reduce((b, t) => b + t.mins, 0), 0);
      const sum = f => S.reduce((a, x) => a + x.q.filter(f).reduce((b, t) => b + t.mins, 0), 0);
      if (all > capAll) {
        // أولاً تُحذف المراجعات السريعة للدروس المتقنة، ثم يُبقى من المراجعات المبكرة بقدر الوقت المتبقي (بنسبة متساوية لكل مادة)
        S.forEach(x => { x.q = x.q.filter(t => !(t.opt && t.k !== 'pre')); });
        const base = sum(t => t.k !== 'pre'), pre = sum(t => t.k === 'pre');
        const keep = pre ? Math.max(0, Math.min(1, (capAll * 0.92 - base) / pre)) : 0; // هامش أمان حتى لا تزاحم الدروس الأساسية
        S.forEach(x => { const pr = x.q.filter(t => t.k === 'pre'); x.q = x.q.filter(t => t.k !== 'pre').concat(pr.slice(0, Math.floor(pr.length * keep))); });
      }
      const all2 = sum(() => true);
      if (all2 < capAll) fill = Math.min(1, all2 * 1.03 / capAll);
    }
    const order = Object.fromEntries(S.map((x, i) => [x.sid, i]));
    const need = S.reduce((a, x) => a + x.q.filter(t => !t.opt).reduce((b, t) => b + t.mins, 0) + x.finals.reduce((b, t) => b + t.mins, 0), 0);
    // حصة عادلة: لكل مادة نصيب من الوقت بنسبة ما تحتاجه، مع وزن أكبر للأقرب اختباراً،
    // فإذا ضاق الوقت يتوزع النقص على كل المواد بدل أن تُظلم مادة صغيرة
    // وزن المادة = حجمها (الوقت الذي تحتاجه دروسها المقررة)
    S.forEach(x => { x.w = x.q.reduce((a, t) => a + t.mins, 0) + 1; x.got = 0; x.cur = 0; });
    let capCum = 0;
    days.forEach((d, i) => {
      const cap = cfg.mins * fill * (d.exam.length ? 0.6 : 1), subs = new Set();
      capCum += cap;
      // ١) المراجعة الختامية للمادة التي اختبارها غداً
      S.filter(x => x.finals.length && x.dl === i).forEach(x => { x.finals.forEach(t => { d.items.push(t); d.used += t.mins; }); x.finals = []; if (mode !== 'exam') subs.add(x.sid); });
      // ٢) اختيار المواد: فترة الاختبارات = الأقرب اختباراً أولاً، والعام = الأكثر دروساً متبقية (مع أولوية لقرب الاختبار)
      const pool = S.filter(x => x.dl >= i && x.q.length && !subs.has(x.sid));
      const cand = (mode === 'exam'
        ? pool.sort((a, b) => a.dl - b.dl)
        // دور مرجّح ثابت: المادة الأكبر تظهر في أيام أكثر (والتعادل بترتيب مواعيد الاختبارات)
        : (() => {
          const n = Math.max(0, (cfg.maxSubs || 2) - subs.size); if (!n || !pool.length) return [];
          pool.forEach(x => { x.cur += x.w; });
          const out = pool.slice().sort((a, b) => (b.cur - a.cur) || (order[a.sid] - order[b.sid])).slice(0, n);
          const Wp = pool.reduce((a, x) => a + x.w, 0); out.forEach(x => { x.cur -= Wp / out.length; });
          return out.sort((a, b) => order[a.sid] - order[b.sid]);
        })()
      ).slice(0, Math.max(0, (cfg.maxSubs || 2) - subs.size));
      // ٣) الملء: كل مادة بترتيب دروسها في المنهج
      const take = x => { const t = x.q.shift(); d.items.push(t); d.used += t.mins; x.got += t.mins; x.today = (x.today || 0) + t.mins; };
      const fits = t => d.used === 0 || d.used + t.mins <= cap + 5;
      if (mode !== 'exam' && cand.length) {
        // وقت اليوم يُقسم بين مواده بنسبة حجم كل مادة
        const free = Math.max(0, cap - d.used), Wc = cand.reduce((a, x) => a + x.w, 0);
        cand.forEach(x => { x.today = 0; const share = free * x.w / Wc; while (x.q[0] && (x.today === 0 || x.today + x.q[0].mins <= share + 5) && fits(x.q[0])) take(x); });
      }
      // ما تبقى من وقت اليوم (أو في فترة الاختبارات) يُملأ بالتناوب
      let moved = true;
      while (moved) {
        moved = false;
        for (const x of cand) { const t = x.q[0]; if (!t || (d.used > 0 && d.used + t.mins > cap + 5)) continue; take(x); moved = true; }
      }
      // داخل اليوم: المواد بترتيب مواعيد اختباراتها، ودروس كل مادة بترتيبها
      d.items = d.items.map((t, j) => ({ t, j })).sort((a, b) => (order[a.t.sid] - order[b.t.sid]) || (a.j - b.j)).map(o => o.t);
    });
    // تمريرة أخيرة: أي درس أساسي لم يُوزَّع يدخل أول يوم فيه متسع (بالوقت اليومي الكامل) بعد آخر يوم لمادته، فيبقى الترتيب
    if (mode === 'general') {
      const used = d => d.items.reduce((a, t) => a + t.mins, 0), capOf = d => cfg.mins * (d.exam.length ? 0.6 : 1);
      S.forEach(x => {
        x.q = x.q.filter(t => !t.opt);
        let from = 0; days.forEach((d, i) => { if (d.items.some(t => t.sid === x.sid)) from = i; });
        while (x.q.length) {
          const t = x.q[0], i = days.findIndex((d, j) => j >= from && j <= x.dl && used(d) + t.mins <= capOf(d) + 5);
          if (i < 0) break;
          const d = days[i]; x.q.shift(); d.items.push(t); from = i;
          d.items = d.items.map((t2, j) => ({ t2, j })).sort((a, b) => (order[a.t2.sid] - order[b.t2.sid]) || (a.j - b.j)).map(o => o.t2);
        }
      });
    }
    const left = S.flatMap(x => x.q.filter(t => !t.opt).concat(x.finals));
    return {
      plan: {
        id: NQ.newId(), t: Date.now(), created: Date.now(), mode, cfg, scope,
        days: days.map(d => ({ date: d.date, exam: d.exam, items: d.items.map(({ sid, key, u, k, mins, name, b }) => Object.assign({ sid, key, u, k, mins, name, b }, k === 'pre' ? { day: d.date } : {})) })),
        left: left.length, suggest: left.length ? Math.min(300, Math.ceil(need * 1.1 / days.length / 15) * 15) : null,
        leftNames: left.slice(0, 6).map(t => (NQ.subjectById(t.sid) || {}).name + ': ' + t.name)
      }
    };
  }

  /* ================= الحالة ================= */
  const live = pl => pl && !pl.deleted && pl.days && pl.days.length ? pl : null;
  const general = p => live(p && p.studyPlan);
  const examPlanOf = p => live(p && p.examStudy);
  const active = p => general(p) || examPlanOf(p);
  const planEnd = pl => pl.days[pl.days.length - 1].date;
  // المراجعة المبكرة لا تُحسب إلا بحل الدرس في يومها أو بعده (لا بحله الأول في نفس الجدول)
  const isDone = (p, pl, it) => { const from = it.k === 'pre' && it.day ? dAt(it.day).getTime() : pl.created; return p.records.some(r => r.date >= from && r.subjectId === it.sid && r.key === it.key && (it.k === 'unit' || it.k === 'mistakes' || r.pct >= 50)); };
  function progress(p, pl) {
    const today = ymd(); let done = 0, late = 0, all = 0;
    pl.days.forEach(d => d.items.forEach(it => { all++; const ok = isDone(p, pl, it); if (ok) done++; else if (d.date < today) late++; }));
    return { done, late, all, end: planEnd(pl) };
  }
  const KIND = { learn: ['📖', 'مذاكرة من الكتاب ثم حل الاختبار'], weak: ['🔁', 'درس ضعيف: مراجعة وإعادة الاختبار'], review: ['⚡', 'مراجعة سريعة'], pre: ['🔂', 'مراجعة مبكرة: ليس لاختبارها إلا يوم واحد في فترة الاختبارات'], unit: ['🎓', 'اختبار شامل للوحدة'], mistakes: ['🧹', 'مراجعة الأخطاء'] };
  // مهام اليوم لبطاقة «خطة اليوم» عند الطالب (من الجدولين)
  function todayItems(p) {
    const out = [];
    [general(p), examPlanOf(p)].filter(Boolean).forEach(pl => {
      const d = pl.days.find(x => x.date === ymd()); if (!d) return;
      d.items.forEach(it => { const s = N().subjectById(it.sid); out.push({ ic: KIND[it.k][0], t: it.name, sub: `${pl.mode === 'exam' ? 'جدول فترة الاختبارات' : 'جدول المذاكرة'} · ${s ? s.name : ''} · ${minsTxt(it.mins)}`, done: isDone(p, pl, it), act: `data-ctask="${it.sid}|${esc(it.key)}"` }); });
    });
    return out;
  }

  /* ================= العرض: اليوم مجمّع حسب المادة ثم الوحدة ================= */
  function dayGroups(p, pl, d, stu) {
    const NQ = N(), today = ymd(), canStart = stu && d.date <= today, order = [];
    const by = {}; d.items.forEach(it => { if (!by[it.sid]) { by[it.sid] = []; order.push(it.sid); } by[it.sid].push(it); });
    const btn = it => isDone(p, pl, it) ? '<span class="sp-tick" aria-label="تم">✅</span>' : canStart ? `<button type="button" class="sp-go" data-ctask="${it.sid}|${esc(it.key)}">${NQ.gw ? NQ.gw('ابدأ', 'ابدئي') : 'ابدأ'}</button>` : '';
    const lessonLine = it => `<li class="${isDone(p, pl, it) ? 'ok' : ''}"><span class="sp-k" title="${KIND[it.k][1]}" aria-hidden="true">${KIND[it.k][0]}</span><span class="sp-ln">${esc(it.name)}${it.b != null ? ` <small>(${num(it.b)}٪)</small>` : ''}</span><small class="sp-m">${minsTxt(it.mins)}</small>${btn(it)}</li>`;
    return order.map(sid => {
      const s = NQ.subjectById(sid); if (!s) return '';
      const its = by[sid], lessons = its.filter(it => it.k === 'learn' || it.k === 'weak' || it.k === 'review' || it.k === 'pre'), finals = its.filter(it => it.k === 'unit' || it.k === 'mistakes');
      const sc = pl.scope && pl.scope[sid] !== undefined ? pl.scope[sid] : null, set = sc ? new Set(sc) : null;
      const units = [...new Set(lessons.map(it => it.u || it.key.split('/')[0]))];
      const unitHtml = units.map(uid => {
        const u = s.units.find(x => x.id === uid); if (!u) return '';
        const mine = lessons.filter(it => (it.u || it.key.split('/')[0]) === uid), inScope = u.lessons.filter(l => !set || set.has(u.id + '/' + l.id)).length;
        const full = pl.scope && mine.length === inScope && inScope > 1, doneN = mine.filter(it => isDone(p, pl, it)).length;
        if (full) return `<details class="sp-u full"><summary><b>${esc(unitShort(u))} (${inScope === u.lessons.length ? 'كاملة' : 'كل المقرر منها'})</b> <small>${esc(String(u.name).split(':').slice(1).join(':').trim())} · ${num(mine.length)} ${mine.length <= 10 ? 'دروس' : 'درساً'} · ${doneN === mine.length ? '✅ تم' : num(doneN) + ' من ' + num(mine.length)}</small></summary><ul class="sp-ls">${mine.map(lessonLine).join('')}</ul></details>`;
        return `<div class="sp-u"><b>${esc(unitShort(u))}</b><ul class="sp-ls">${mine.map(lessonLine).join('')}</ul></div>`;
      }).join('');
      const fin = finals.length ? `<ul class="sp-ls sp-fin">${finals.map(lessonLine).join('')}</ul>` : '';
      return `<div class="sp-subj"><div class="sp-sh"><b>${s.icon} ${esc(s.name)}</b><small>${minsTxt(its.reduce((a, it) => a + it.mins, 0))}</small></div>${unitHtml}${fin}</div>`;
    }).join('');
  }
  function dayHtml(p, pl, d, stu) {
    const NQ = N(), today = ymd(), isT = d.date === today, ex = d.exam.map(sid => NQ.subjectById(sid)).filter(Boolean);
    return `<div class="sp-day${isT ? ' today' : ''}${d.date < today ? ' past' : ''}">
      <div class="sp-dh"><b>${isT ? 'اليوم · ' : ''}${esc(fday(d.date))}</b><small>${d.items.length ? minsTxt(d.items.reduce((a, it) => a + it.mins, 0)) : ''}</small></div>
      ${ex.length ? `<div class="sp-ex">🎯 اختبار ${ex.map(s => esc(s.name)).join(' و')} صباح اليوم</div>` : ''}
      ${d.items.length ? dayGroups(p, pl, d, stu) : `<p class="muted sp-rest">${ex.length ? 'يوم اختبار' : 'يوم راحة'}</p>`}
    </div>`;
  }
  function viewHtml(p, who, pl) {
    const pr = progress(p, pl), today = ymd(), edit = canEdit(p, who), stu = who === 'student';
    const totalMins = pl.days.reduce((a, d) => a + d.items.reduce((b, it) => b + it.mins, 0), 0);
    const past = pl.days.filter(d => d.date < today), now = pl.days.filter(d => d.date >= today);
    const tag = pl.mode === 'exam' ? 'x' : 'g';
    return `<div class="sp-sum">
        <div><b>${num(pl.days.length)}</b><small>يوم مذاكرة</small></div>
        <div><b>${num(pr.all)}</b><small>مهمة</small></div>
        <div><b>${minsTxt(Math.round(totalMins / Math.max(1, pl.days.length)))}</b><small>متوسط اليوم</small></div>
        <div><b>${num(pr.done)} / ${num(pr.all)}</b><small>تم إنجازه</small></div>
      </div>
      <div class="db-bar"><i style="width:${Math.round(pr.done / Math.max(1, pr.all) * 100)}%;background:var(--ok)"></i></div>
      <p class="muted" style="margin:0">من ${esc(fshort(pl.days[0].date))} إلى ${esc(fshort(pr.end))}. تُعلَّم المهمة ✅ تلقائياً عند حل اختبارها على المنصة. 📖 درس جديد · 🔁 درس ضعيف · ⚡ مراجعة سريعة · 🔂 مراجعة مبكرة · 🎓 اختبار شامل · 🧹 مراجعة الأخطاء</p>
      ${pl.mode === 'exam' && pl.created < dAt(pl.days[0].date).getTime() ? (today < pl.days[0].date
        ? `<p class="hint" style="margin:0">💡 هذا جدول مراجعة: المراجعة الختامية لكل مادة ثابتة، والوقت الباقي لدروسها الأضعف أولاً. عند بدايته (${esc(fshort(pl.days[0].date))}) ستظهر دعوة لتحديثه حسب آخر مستوى.</p>`
        : `<div class="sp-late">🔄 بدأت فترة الاختبارات: حدّث الجدول ليأخذ بآخر مستوى بعد «جدول المذاكرة»${edit ? `<button type="button" class="btn small" data-spredo="${tag}">حدّث الجدول</button>` : ''}</div>`) : ''}
      ${now.length && pr.late ? `<div class="sp-late">⏳ ${num(pr.late)} ${pr.late === 1 ? 'مهمة متأخرة' : pr.late <= 10 ? 'مهام متأخرة' : 'مهمة متأخرة'} من الأيام السابقة${edit ? `<button type="button" class="btn small" data-spredo="${tag}">أعد توزيع ما تبقى</button>` : ''}</div>` : ''}
      ${pl.left ? `<div class="sp-warn">⚠️ الوقت لا يكفي لـ${num(pl.left)} ${pl.left <= 10 ? 'دروس' : 'درساً'} (منها: ${pl.leftNames.map(esc).join('، ')}). ${pl.suggest && pl.suggest > pl.cfg.mins ? `الوقت المطلوب لتغطيتها: <b>${minsTxt(pl.suggest)}</b> يومياً تقريباً، أو قلّل الدروس المقررة.` : 'زِد الأيام أو المواد في اليوم، أو قلّل الدروس المقررة.'}${edit && pl.suggest && pl.suggest > pl.cfg.mins ? `<button type="button" class="btn small" data-spsug="${tag}">أعد التوزيع: ${minsTxt(pl.suggest)} يومياً</button>` : ''}</div>` : ''}
      ${past.length ? `<details class="sp-past"><summary>الأيام السابقة (${num(past.length)})</summary>${past.map(d => dayHtml(p, pl, d, stu)).join('')}</details>` : ''}
      <div class="sp-days">${now.map(d => dayHtml(p, pl, d, stu)).join('')}</div>
      <div class="sp-acts"><button type="button" class="btn ghost small" data-spprint="${tag}">🖨️ طباعة الجدول</button>${edit ? `<button type="button" class="btn ghost small" data-spedit="${tag}">⚙️ تعديل الإعدادات</button><button type="button" class="linkish" data-spdel="${tag}">حذف الجدول</button>` : ''}</div>`;
  }
  // ملخص المقرر أعلى الصفحة
  function scopeBox(p, who) {
    const NQ = N(), ex = (p.exams || []).filter(e => e.date > ymd()).sort((a, b) => a.date < b.date ? -1 : 1);
    const edit = canEdit(p, who);
    const seen = new Set(), rows = ex.filter(e => !seen.has(e.sid) && seen.add(e.sid)).map(e => { const s = NQ.subjectById(e.sid); return s ? `<li><b>${s.icon} ${esc(s.name)}</b> <small class="muted">${esc(fshort(e.date))}</small>${edit ? `<button type="button" class="linkish" data-spscope="${esc(e.id)}">✏️ تعديل المقرر</button>` : ''}<span>${esc(scopeSummary(s, Array.isArray(e.scope) && e.scope.length ? e.scope : null))}</span></li>` : ''; }).join('');
    if (!rows) return '';
    return `<details class="sp-scope" open><summary>📚 المقرر حسب جدول الاختبارات</summary><ul>${rows}</ul>
      <small class="muted">${edit ? 'اضغط «تعديل المقرر» لإلغاء الدروس الخارجة عن الاختبار، ثم أعد توزيع الجدول من «⚙️ تعديل الإعدادات».' : 'يحدد ولي أمرك الدروس المقررة لكل اختبار.'}</small></details>`;
  }
  const editing = new Set();
  const opt = (v, cur, t) => `<option value="${v}" ${+cur === v ? 'selected' : ''}>${t}</option>`;
  const minsSel = (id, cur) => `<select id="${id}">${[...new Set([30, 45, 60, 90, 120, 150, 180, 240].concat(cur ? [cur] : []))].sort((a, b) => a - b).map(m => opt(m, cur, minsTxt(m))).join('')}</select>`;
  const upExams = p => (p.exams || []).filter(e => e.date > ymd()).sort((a, b) => a.date < b.date ? -1 : 1);
  function generalForm(p) {
    const NQ = N(), subs = NQ.SUBJECTS.filter(s => s.grade === p.grade), pl = general(p), c = pl && pl.cfg && pl.cfg.end ? pl.cfg : null;
    const ex = upExams(p).filter(e => subs.some(s => s.id === e.sid)), first = ex[0], exSids = [...new Set(ex.map(e => e.sid))];
    const dEnd = first ? addDays(first.date, -3) : addDays(ymd(), 9);
    const chosen = c ? c.subs : exSids.length ? exSids : subs.map(s => s.id);
    return `<form class="px-form sp-form" id="sp-gform">
      <label><span>بداية الجدول</span><input type="date" id="sp-gs" value="${c && c.start >= ymd() ? c.start : ymd()}" min="${ymd()}" required></label>
      <label><span>نهاية الجدول</span><input type="date" id="sp-ge" value="${c ? c.end : dEnd >= ymd() ? dEnd : addDays(ymd(), 1)}" min="${ymd()}" required></label>
      ${first ? `<p class="hint wide" style="margin:0">💡 أول اختبار ${esc(fday(first.date))}. الافتراضي أن ينتهي هذا الجدول قبله بيومين، ثم يبدأ «جدول فترة الاختبارات».</p>` : ''}
      <label><span>وقت المذاكرة اليومي</span>${minsSel('sp-gm', c ? c.mins : 90)}</label>
      <label><span>عدد المواد في اليوم</span><select id="sp-gx">${[1, 2, 3, 4].map(m => opt(m, c ? c.maxSubs : 2, m === 1 ? 'مادة واحدة' : m === 2 ? 'مادتان' : num(m) + ' مواد')).join('')}</select></label>
      <fieldset class="wide sp-chk"><legend>المواد</legend>${subs.map(s => `<label class="gm-check"><input type="checkbox" data-gsub="${s.id}" ${chosen.includes(s.id) ? 'checked' : ''}> ${s.icon} ${esc(s.name)}</label>`).join('')}</fieldset>
      <fieldset class="wide sp-chk"><legend>أيام الراحة (بدون مذاكرة)</legend>${DOWS.map((d, i) => `<label class="gm-check"><input type="checkbox" data-goff="${i}" ${(c ? c.off : []).includes(i) ? 'checked' : ''}> ${d}</label>`).join('')}</fieldset>
      <p class="err wide" id="sp-gerr" role="alert"></p>
      <div class="wide sp-acts"><button class="btn" type="submit">✨ وزّع الجدول</button>${pl ? '<button type="button" class="btn ghost" data-spcancel="g">إلغاء</button>' : ''}</div>
    </form>`;
  }
  function examForm(p) {
    const ex = upExams(p); if (!ex.length) return '';
    const pl = examPlanOf(p), c = pl && pl.cfg, g = general(p);
    const dStart = g && planEnd(g) >= ymd() ? addDays(planEnd(g), 1) : ymd(), dEnd = addDays(ex[ex.length - 1].date, -1);
    return `<form class="px-form sp-form" id="sp-xform">
      <label><span>البداية</span><input type="date" id="sp-xs" value="${c && c.start >= ymd() ? c.start : dStart}" min="${ymd()}" required></label>
      <label><span>النهاية (قبل آخر اختبار)</span><input type="date" id="sp-xe" value="${c ? c.end : dEnd}" min="${ymd()}" required></label>
      <label><span>وقت المذاكرة اليومي</span>${minsSel('sp-xm', c ? c.mins : 120)}</label>
      <p class="hint wide" style="margin:0">الأيام قبل كل اختبار تكون لمادته فقط، واليوم السابق له لاختباراتها الشاملة ومراجعة أخطائها. يوم الاختبار نفسه أخف.</p>
      <p class="err wide" id="sp-xerr" role="alert"></p>
      <div class="wide sp-acts"><button class="btn" type="submit">✨ أنشئ جدول فترة الاختبارات</button>${pl ? '<button type="button" class="btn ghost" data-spcancel="x">إلغاء</button>' : ''}</div>
    </form>`;
  }
  const tabOf = {};
  function planHtml(p, who) {
    const g = general(p), x = examPlanOf(p), edit = canEdit(p, who), fn = esc(String(p.name || '').split(' ')[0]);
    const hasEx = upExams(p).length > 0;
    let tab = tabOf[p.id]; if (!tab) tab = x && !(g && planEnd(g) >= ymd()) ? 'x' : 'g'; tabOf[p.id] = tab;
    const sub = who === 'parent' ? `تتوزع الدروس المقررة على الأيام حسب حجم كل درس ومستوى ${fn} فيه، وتظهر مهام كل يوم في صفحة ${fn}` : 'دروسك المقررة موزعة على الأيام حسب حجم كل درس ومستواك فيه';
    const seg = (k, t, has) => `<button type="button" class="seg${tab === k ? ' on' : ''}" aria-pressed="${tab === k}" data-sptab="${k}">${t}${has ? ' ✓' : ''}</button>`;
    let body;
    if (tab === 'g') body = g && !editing.has(p.id + 'g') ? viewHtml(p, who, g) : edit ? generalForm(p) : '<p class="empty">لم يُنشأ جدول مذاكرة بعد. يستطيع ولي أمرك إنشاءه من صفحته.</p>';
    else body = !hasEx && !x ? `<p class="empty">${edit ? 'أضف مواعيد الاختبارات أولاً من «جدول الاختبارات»، ثم أنشئ جدول هذه الفترة.' : 'لا توجد اختبارات قادمة.'}</p>`
      : x && !editing.has(p.id + 'x') ? viewHtml(p, who, x) : edit ? examForm(p) : '<p class="empty">لم يُنشأ جدول فترة الاختبارات بعد.</p>';
    return `<section class="card px-card sp-card" id="sp-card">
      <div class="xs-head"><div><h2>📆 جدول المذاكرة</h2><small class="muted">${sub}</small></div></div>
      ${moeBoxIf(p, who)}
      ${scopeBox(p, who)}
      <div class="segs sp-tabs" role="group" aria-label="الجدول">${seg('g', '١. جدول المذاكرة', !!g)}${seg('x', '٢. جدول فترة الاختبارات', !!x)}</div>
      ${body}
    </section>`;
  }
  const moeBoxIf = (p, who) => canEdit(p, who) ? moeBox(p) : '';
  const readChecks = attr => [...document.querySelectorAll(`[${attr}]`)].filter(x => x.checked).map(x => x.getAttribute(attr));
  function bindPlan(p, who, rerender) {
    const NQ = N(), card = document.getElementById('sp-card'); if (!card) return;
    bindMoe(p, rerender);
    card.querySelectorAll('[data-sptab]').forEach(b => b.onclick = () => { tabOf[p.id] = b.dataset.sptab; rerender(); });
    card.querySelectorAll('[data-spscope]').forEach(b => b.onclick = () => openScopeDialog(p, (p.exams || []).find(e => e.id === b.dataset.spscope), rerender));
    const save = (field, plan, msg) => { plan.by = who; p[field] = plan; NQ.persist(); editing.delete(p.id + (field === 'examStudy' ? 'x' : 'g')); NQ.toast(msg); rerender(); };
    const msgOf = pl => pl.left ? 'تم توزيع الجدول، وبعض الدروس لم تتسع ⚠️' : 'تم توزيع الجدول ✓';
    const gf = document.getElementById('sp-gform');
    if (gf) gf.onsubmit = e => {
      e.preventDefault(); const err = document.getElementById('sp-gerr');
      const cfg = { start: document.getElementById('sp-gs').value, end: document.getElementById('sp-ge').value, mins: +document.getElementById('sp-gm').value, maxSubs: +document.getElementById('sp-gx').value, subs: readChecks('data-gsub'), off: readChecks('data-goff').map(Number) };
      if (!cfg.start || !cfg.end || cfg.end < cfg.start) { err.textContent = 'تاريخ النهاية يجب أن يكون بعد البداية.'; return; }
      if (!cfg.subs.length) { err.textContent = 'اختر مادة واحدة على الأقل.'; return; }
      const r = build(p, cfg, 'general'); if (r.error) { err.textContent = r.error; return; }
      save('studyPlan', r.plan, msgOf(r.plan));
    };
    const xf = document.getElementById('sp-xform');
    if (xf) xf.onsubmit = e => {
      e.preventDefault(); const err = document.getElementById('sp-xerr');
      const cfg = { start: document.getElementById('sp-xs').value, end: document.getElementById('sp-xe').value, mins: +document.getElementById('sp-xm').value, maxSubs: 1, off: [] };
      if (!cfg.start || !cfg.end || cfg.end < cfg.start) { err.textContent = 'تاريخ النهاية يجب أن يكون بعد البداية.'; return; }
      const r = build(p, cfg, 'exam'); if (r.error) { err.textContent = r.error; return; }
      save('examStudy', r.plan, msgOf(r.plan));
    };
    const fieldOf = tag => tag === 'x' ? 'examStudy' : 'studyPlan', planOf = tag => tag === 'x' ? examPlanOf(p) : general(p);
    card.querySelectorAll('[data-spcancel]').forEach(b => b.onclick = () => { editing.delete(p.id + b.dataset.spcancel); rerender(); });
    card.querySelectorAll('[data-spedit]').forEach(b => b.onclick = () => { editing.add(p.id + b.dataset.spedit); rerender(); });
    card.querySelectorAll('[data-spdel]').forEach(b => b.onclick = async () => {
      if (!(await NQ.ask('حذف هذا الجدول؟ يمكنك إنشاء جدول جديد بعدها.', 'حذف', true))) return;
      p[fieldOf(b.dataset.spdel)] = { deleted: true, t: Date.now() }; NQ.persist(); rerender();
    });
    const rebuild = (tag, over, msg) => {
      const pl = planOf(tag); if (!pl) return;
      const start = pl.days[0].date < ymd() ? ymd() : (pl.cfg.start || pl.days[0].date), end = pl.cfg.end || planEnd(pl);
      if (end < start) { NQ.toast('انتهت مدة الجدول، أنشئ جدولاً جديداً'); return; }
      const cfg = Object.assign({}, pl.cfg, { start, end }, over);
      if (!Array.isArray(cfg.subs) && pl.mode !== 'exam') cfg.subs = Object.keys(pl.cfg.subs || {});
      const r = build(p, cfg, pl.mode === 'exam' ? 'exam' : 'general'); if (r.error) { NQ.toast(r.error); return; }
      save(fieldOf(tag), r.plan, msg || msgOf(r.plan));
    };
    card.querySelectorAll('[data-spredo]').forEach(b => b.onclick = () => rebuild(b.dataset.spredo, {}, 'تمت إعادة توزيع ما تبقى على الأيام القادمة ✓'));
    card.querySelectorAll('[data-spsug]').forEach(b => b.onclick = () => { const pl = planOf(b.dataset.spsug); rebuild(b.dataset.spsug, { mins: pl.suggest }); });
    card.querySelectorAll('[data-spprint]').forEach(b => b.onclick = () => printPlan(p, planOf(b.dataset.spprint)));
    card.querySelectorAll('[data-ctask]').forEach(b => b.onclick = () => { const [sid, key] = b.dataset.ctask.split('|'); const s = NQ.subjectById(sid); if (s) NQ.openStart(s, key); });
  }
  function printPlan(p, pl) {
    const NQ = N(); if (!pl) return;
    const rows = pl.days.map(d => {
      const by = {}; d.items.forEach(it => (by[it.sid] = by[it.sid] || []).push(it));
      const cell = Object.entries(by).map(([sid, its]) => { const s = NQ.subjectById(sid) || {}; return `<b>${esc(s.name)}</b><br>${its.map(it => `☐ ${esc(it.name)} <small>(${minsTxt(it.mins)})</small>`).join('<br>')}`; }).join('<br>');
      return `<tr><td><b>${esc(fday(d.date))}</b>${d.exam.length ? `<br><small>🎯 اختبار ${d.exam.map(sid => esc((NQ.subjectById(sid) || {}).name)).join(' و')}</small>` : ''}</td><td>${cell || '<small>راحة</small>'}</td></tr>`;
    }).join('');
    const w = window.open('', '_blank'); if (!w) { NQ.toast('اسمح بالنوافذ المنبثقة لطباعة الجدول'); return; }
    w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${pl.mode === 'exam' ? 'جدول فترة الاختبارات' : 'جدول المذاكرة'} – ${esc(p.name)}</title>
      <style>body{font-family:Tahoma,Arial,sans-serif;margin:24px;color:#1c2430}h1{font-size:22px;margin:0 0 4px}p{margin:0 0 14px;color:#5f6b72}table{width:100%;border-collapse:collapse;font-size:13px}td{border:1px solid #cfd5cc;padding:8px;vertical-align:top;line-height:1.7}td:first-child{width:150px;background:#f3f4ef}small{color:#5f6b72}</style></head>
      <body><h1>📆 ${pl.mode === 'exam' ? 'جدول فترة الاختبارات' : 'جدول المذاكرة'} – ${esc(p.name)}</h1><p>${esc(p.grade)} · من ${esc(fshort(pl.days[0].date))} إلى ${esc(fshort(planEnd(pl)))} · منصة قِمّة</p><table>${rows}</table></body></html>`);
    w.document.close(); setTimeout(() => w.print(), 300);
  }
  function renderPage() {
    const NQ = N(), p = NQ.cur(); if (!p) return;
    NQ.app.innerHTML = `<header class="pg-head"><div><h1>جدول المذاكرة</h1><p class="sub">خطة يومية حتى نهاية اختباراتك</p></div></header>${planHtml(p, 'student')}`;
    bindPlan(p, 'student', () => NQ.route());
  }
  // المزامنة: الأحدث يفوز لكل جدول
  function merge(t, src) {
    ['studyPlan', 'examStudy'].forEach(k => { if (src[k] && (!t[k] || (src[k].t || 0) > (t[k].t || 0))) t[k] = src[k]; });
  }

  window.NQStudy = { MOE, moeBox, moeMissing, addMoe, bindMoe, build, planHtml, bindPlan, renderPage, todayItems, active, merge, scopeTree, bindTree, readTree, scopeSummary, openScopeDialog };
})();
