/* جدول المذاكرة: توزيع ذكي للدروس على الأيام حسب حجم كل درس ومستوى الطالب ومواعيد الاختبارات،
   + جدول اختبارات وزارة التربية الجاهز (يُضاف لجدول الاختبارات بضغطة).
   الجدول يُحفظ في ملف الطالب (p.studyPlan) ويُزامن مع أجهزة الأسرة. */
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

  /* ================= جدول وزارة التربية ================= */
  // نهاية الفترة الدراسية الأولى للعام 2026/2027 – المرحلة المتوسطة (الصفوف الموجودة في المنصة)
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
    p.exams = (p.exams || []).concat(add.map(([sid, date, time]) => ({ id: N().newId(), sid, date, time, note: 'حسب جدول وزارة التربية', by: 'moe', created: Date.now() })));
    return add.length;
  }
  // زر الإضافة داخل جدول الاختبارات
  function moeBox(p) {
    const miss = moeMissing(p); if (!miss.length) return '';
    return `<div class="sp-moe"><span aria-hidden="true">🏛️</span><div><b>جدول وزارة التربية متاح</b><small>${esc(MOE.title)} · ${esc(p.grade)} · ${num(miss.length)} ${miss.length <= 10 ? 'مواعيد' : 'موعداً'}</small></div>
      <button type="button" class="btn small" data-spmoe="${esc(p.id)}">أضف المواعيد</button></div>`;
  }
  function bindMoe(p, done) {
    document.querySelectorAll(`[data-spmoe="${p.id}"]`).forEach(b => b.onclick = () => {
      const n = addMoe(p); N().persist(); N().toast(`تمت إضافة ${num(n)} مواعيد من جدول الوزارة ✓`); done();
    });
  }

  /* ================= محرك التوزيع ================= */
  // تقدير الوقت: مذاكرة الدرس من الكتاب (~١٠ د) + دقيقة لكل سؤال، وأقل للدروس التي سبق حلها
  function lessonTasks(p, s, units) {
    const st = N().subjectStats(s, p.records), out = [];
    s.units.forEach(u => {
      if (units && !units.includes(u.id)) return;
      u.lessons.forEach(l => {
        const key = u.id + '/' + l.id, q = (l.questions || []).length, b = st.best[key];
        const name = l.name.includes(l.short) ? l.name : l.short + ': ' + l.name;
        if (b == null) out.push({ sid: s.id, key, k: 'learn', mins: clamp(10 + q, 15, 45), name });
        else if (b < 80) out.push({ sid: s.id, key, k: 'weak', mins: clamp(5 + q * 0.8, 10, 35), name, b });
        else out.push({ sid: s.id, key, k: 'review', mins: clamp(q * 0.4, 5, 12), name, b, opt: true });
      });
    });
    return out;
  }
  function finalTasks(p, s, units) {
    const out = [];
    s.units.forEach(u => { if ((!units || units.includes(u.id)) && u.lessons.length > 1) out.push({ sid: s.id, key: u.id + '/exam', k: 'unit', mins: 15, name: 'الاختبار الشامل: ' + u.name.split(':')[0] }); });
    const wrong = (p.wrong && p.wrong[s.id] || []).length;
    out.push({ sid: s.id, key: 'mistakes', k: 'mistakes', mins: clamp(5 + wrong * 0.5, 10, 25), name: 'مراجعة أخطاء المادة' });
    return out;
  }
  // cfg: { start, days, mins, maxSubs, off: [أيام الأسبوع], subs: { sid: [وحدات] | null }, useExams }
  function build(p, cfg) {
    const NQ = N();
    const dates = []; for (let i = 0; i < cfg.days; i++) { const d = addDays(cfg.start, i); if (!cfg.off.includes(dAt(d).getDay())) dates.push(d); }
    if (!dates.length) return { error: 'لا توجد أيام مذاكرة بعد استبعاد أيام الراحة.' };
    const exams = cfg.useExams ? (p.exams || []).filter(e => cfg.subs[e.sid] !== undefined && e.date > cfg.start) : [];
    const examOf = sid => exams.filter(e => e.sid === sid).sort((a, b) => a.date < b.date ? -1 : 1)[0];
    const days = dates.map(date => ({ date, exam: exams.filter(e => e.date === date).map(e => e.sid), items: [], used: 0 }));
    const S = Object.keys(cfg.subs).map(sid => {
      const s = NQ.subjectById(sid); if (!s) return null;
      const ex = examOf(sid);
      // آخر يوم مذاكرة للمادة: اليوم السابق لاختبارها (أو آخر أيام الجدول)
      let dl = days.length - 1;
      if (ex) { dl = -1; days.forEach((d, i) => { if (d.date < ex.date) dl = i; }); }
      const lessons = lessonTasks(p, s, cfg.subs[sid]), finals = finalTasks(p, s, cfg.subs[sid]);
      return { s, sid, ex, dl, q: ex ? lessons : lessons.concat(finals), finals: ex ? finals : [], left: [] };
    }).filter(Boolean);
    const need = S.reduce((a, x) => a + x.q.filter(t => !t.opt).reduce((b, t) => b + t.mins, 0) + x.finals.reduce((b, t) => b + t.mins, 0), 0);
    const remainMins = x => x.q.filter(t => !t.opt).reduce((a, t) => a + t.mins, 0);
    days.forEach((d, i) => {
      const cap = cfg.mins * (d.exam.length ? 0.6 : 1);
      // ١) مراجعة ختامية لكل مادة اختبارها غداً
      const subs = new Set();
      S.filter(x => x.ex && x.dl === i).forEach(x => { x.finals.forEach(t => { d.items.push(t); d.used += t.mins; }); x.finals = []; subs.add(x.sid); });
      // ٢) اختيار المواد الأكثر إلحاحاً (وقت متبقٍّ ÷ أيام متبقية حتى موعدها)
      const cand = S.filter(x => x.dl >= i && x.q.length && !subs.has(x.sid))
        .map(x => ({ x, u: remainMins(x) / (x.dl - i + 1) + (x.q.some(t => !t.opt) ? 1000 : 0) })).sort((a, b) => b.u - a.u)
        .slice(0, Math.max(0, cfg.maxSubs - subs.size)).map(c => c.x);
      // ٣) ملء اليوم بالتناوب بين المواد المختارة، الأساسي قبل الاختياري
      let progress = true;
      while (progress) {
        progress = false;
        for (const x of cand) {
          const idx = x.q.findIndex(t => !t.opt) >= 0 ? x.q.findIndex(t => !t.opt) : 0;
          const t = x.q[idx]; if (!t) continue;
          if (d.used + t.mins > cap + 5 && d.used > 0) continue;
          x.q.splice(idx, 1); d.items.push(t); d.used += t.mins; progress = true;
        }
      }
    });
    // ما لم يتسع (عدا المراجعات الاختيارية)
    const left = S.flatMap(x => x.q.filter(t => !t.opt).concat(x.finals));
    const plan = {
      id: NQ.newId(), t: Date.now(), created: Date.now(), cfg,
      days: days.map(d => ({ date: d.date, exam: d.exam, items: d.items.map(({ sid, key, k, mins, name, b }) => ({ sid, key, k, mins, name, b })) })),
      left: left.length, suggest: left.length ? Math.min(300, Math.ceil(need * 1.1 / days.length / 15) * 15) : null, leftNames: left.slice(0, 6).map(t => (NQ.subjectById(t.sid) || {}).name + ': ' + t.name)
    };
    return { plan };
  }

  /* ================= الحالة ================= */
  const active = p => p && p.studyPlan && !p.studyPlan.deleted && p.studyPlan.days ? p.studyPlan : null;
  const isDone = (p, pl, it) => p.records.some(r => r.date >= pl.created && r.subjectId === it.sid && r.key === it.key && (it.k === 'unit' || it.k === 'mistakes' || r.pct >= 50));
  function progress(p, pl) {
    const today = ymd(); let due = 0, done = 0, late = 0, all = 0;
    pl.days.forEach(d => d.items.forEach(it => { all++; const ok = isDone(p, pl, it); if (ok) done++; if (d.date <= today) { due++; if (!ok && d.date < today) late++; } }));
    return { due, done, late, all, end: pl.days.length ? pl.days[pl.days.length - 1].date : today };
  }
  const KIND = { learn: ['📖', 'مذاكرة الدرس من الكتاب ثم حل اختباره'], weak: ['🔁', 'مراجعة درس ضعيف وإعادة اختباره'], review: ['⚡', 'مراجعة سريعة لدرس متقن'], unit: ['🎓', 'اختبار شامل للوحدة'], mistakes: ['🧹', 'مراجعة الأخطاء'] };
  // عناصر اليوم لبطاقة «خطة اليوم» عند الطالب
  function todayItems(p) {
    const pl = active(p); if (!pl) return [];
    const d = pl.days.find(x => x.date === ymd()); if (!d) return [];
    return d.items.map(it => { const s = N().subjectById(it.sid); const ok = isDone(p, pl, it); return { ic: KIND[it.k][0], t: it.name, sub: `جدول المذاكرة · ${s ? s.name : ''} · ${minsTxt(it.mins)}`, done: ok, act: `data-ctask="${it.sid}|${esc(it.key)}"` }; });
  }

  /* ================= الواجهة ================= */
  const editing = new Set();
  function defaults(p) {
    const subs = N().SUBJECTS.filter(s => s.grade === p.grade);
    const up = (p.exams || []).filter(e => e.date > ymd() && subs.some(s => s.id === e.sid));
    const last = up.map(e => e.date).sort().pop();
    return { start: ymd(), days: last ? Math.max(3, Math.min(60, between(ymd(), last))) : 10, mins: 60, maxSubs: 2, off: [], subs: up.length ? up.map(e => e.sid) : subs.map(s => s.id), useExams: !!up.length, hasExams: !!up.length };
  }
  function formHtml(p, who) {
    const NQ = N(), subs = NQ.SUBJECTS.filter(s => s.grade === p.grade), pl = active(p), c = pl ? pl.cfg : null, df = defaults(p);
    const chosen = c ? Object.keys(c.subs) : df.subs, units = sid => c && c.subs[sid] ? c.subs[sid] : null;
    const opt = (v, cur, t) => `<option value="${v}" ${+cur === v ? 'selected' : ''}>${t}</option>`;
    return `<form class="px-form sp-form" id="sp-form">
      <fieldset class="wide sp-subs"><legend>المواد</legend>
        ${subs.map(s => `<div class="sp-sub"><label class="gm-check"><input type="checkbox" data-spsub="${s.id}" ${chosen.includes(s.id) ? 'checked' : ''}> ${s.icon} ${esc(s.name)}</label>
          <details><summary>الوحدات المقررة</summary>${s.units.map(u => `<label class="gm-check"><input type="checkbox" data-spunit="${s.id}" value="${u.id}" ${!units(s.id) || units(s.id).includes(u.id) ? 'checked' : ''}> ${esc(u.name)}</label>`).join('')}</details></div>`).join('')}
      </fieldset>
      <label><span>تاريخ البداية</span><input type="date" id="sp-start" value="${ymd()}" min="${ymd()}" required></label>
      <label><span>عدد الأيام</span><input type="number" id="sp-days" min="2" max="60" value="${c ? c.days : df.days}" required></label>
      <label><span>وقت المذاكرة اليومي</span><select id="sp-mins">${[...new Set([30, 45, 60, 90, 120, 150, 180, 240].concat(c ? [c.mins] : []))].sort((a, b) => a - b).map(m => opt(m, c ? c.mins : df.mins, minsTxt(m))).join('')}</select></label>
      <label><span>عدد المواد في اليوم</span><select id="sp-max">${[1, 2, 3, 4].map(m => opt(m, c ? c.maxSubs : df.maxSubs, m === 1 ? 'مادة واحدة' : m === 2 ? 'مادتان' : num(m) + ' مواد')).join('')}</select></label>
      <fieldset class="wide sp-off"><legend>أيام الراحة (بدون مذاكرة)</legend>${DOWS.map((d, i) => `<label class="gm-check"><input type="checkbox" data-spoff="${i}" ${(c ? c.off : df.off).includes(i) ? 'checked' : ''}> ${d}</label>`).join('')}</fieldset>
      ${df.hasExams ? `<label class="gm-check wide sp-useex"><input type="checkbox" id="sp-useex" ${!c || c.useExams ? 'checked' : ''}> رتّب الجدول حسب مواعيد الاختبارات: تنتهي كل مادة قبل اختبارها، واليوم السابق لكل اختبار لمراجعته فقط</label>` : `<p class="hint wide" style="margin:0">💡 أضف مواعيد الاختبارات في «جدول الاختبارات» ليُرتَّب الجدول حسبها تلقائياً.</p>`}
      <p class="err wide" id="sp-err" role="alert"></p>
      <div class="wide sp-acts"><button class="btn" type="submit">✨ وزّع الجدول</button>${pl ? '<button type="button" class="btn ghost" data-spcancel>إلغاء</button>' : ''}</div>
    </form>`;
  }
  function viewHtml(p, who, pl) {
    const NQ = N(), pr = progress(p, pl), today = ymd(), edit = canEdit(p, who), stu = who === 'student';
    const totalMins = pl.days.reduce((a, d) => a + d.items.reduce((b, it) => b + it.mins, 0), 0);
    const nItems = pl.days.reduce((a, d) => a + d.items.length, 0);
    const past = pl.days.filter(d => d.date < today && d.date !== today), now = pl.days.filter(d => d.date >= today);
    const dayHtml = d => {
      const isT = d.date === today, ex = d.exam.map(sid => NQ.subjectById(sid)).filter(Boolean);
      return `<div class="sp-day${isT ? ' today' : ''}${d.date < today ? ' past' : ''}">
        <div class="sp-dh"><b>${isT ? 'اليوم · ' : ''}${esc(fday(d.date))}</b><small>${d.items.length ? minsTxt(d.items.reduce((a, it) => a + it.mins, 0)) : ''}</small></div>
        ${ex.length ? `<div class="sp-ex">🎯 اختبار ${ex.map(s => esc(s.name)).join(' و')} صباح اليوم</div>` : ''}
        ${d.items.length ? `<ul class="sp-items">${d.items.map(it => {
          const s = NQ.subjectById(it.sid), ok = isDone(p, pl, it), [ic, lab] = KIND[it.k];
          return `<li class="${ok ? 'ok' : ''}"><span class="sp-ic" aria-hidden="true">${ok ? '✅' : ic}</span><div><b>${s ? s.icon + ' ' + esc(s.name) : ''} · ${esc(it.name)}</b><small>${lab}${it.b != null ? ` (أفضل درجة ${num(it.b)}٪)` : ''} · ${minsTxt(it.mins)}</small></div>
            ${stu && !ok && d.date <= today ? `<button type="button" class="btn small ghost" data-ctask="${it.sid}|${esc(it.key)}">${NQ.gw ? NQ.gw('ابدأ', 'ابدئي') : 'ابدأ'}</button>` : ok ? '<small class="sp-done">تم</small>' : ''}</li>`;
        }).join('')}</ul>` : `<p class="muted sp-rest">${ex.length ? 'يوم اختبار · راحة بعده' : 'يوم راحة'}</p>`}
      </div>`;
    };
    return `<div class="sp-sum">
        <div><b>${num(pl.days.length)}</b><small>يوم مذاكرة</small></div>
        <div><b>${num(nItems)}</b><small>مهمة</small></div>
        <div><b>${minsTxt(Math.round(totalMins / Math.max(1, pl.days.length)))}</b><small>متوسط اليوم</small></div>
        <div><b>${num(pr.done)} / ${num(pr.all)}</b><small>تم إنجازه</small></div>
      </div>
      <div class="db-bar"><i style="width:${Math.round(pr.done / Math.max(1, pr.all) * 100)}%;background:var(--ok)"></i></div>
      <p class="muted" style="margin:0">من ${esc(fshort(pl.days[0].date))} إلى ${esc(fshort(pr.end))}${pl.cfg.useExams ? ' · مرتّب حسب جدول الاختبارات' : ''}. تُعلَّم المهمة «تم» تلقائياً عند حل اختبارها على المنصة.</p>
      ${pr.late ? `<div class="sp-late">⏳ ${num(pr.late)} ${pr.late === 1 ? 'مهمة متأخرة' : pr.late <= 10 ? 'مهام متأخرة' : 'مهمة متأخرة'} من الأيام السابقة${edit ? '<button type="button" class="btn small" data-spredo>أعد توزيع ما تبقى</button>' : ''}</div>` : ''}
      ${pl.left ? `<div class="sp-warn">⚠️ الوقت لا يكفي لـ${num(pl.left)} ${pl.left <= 10 ? 'دروس' : 'درساً'} (منها: ${pl.leftNames.map(esc).join('، ')}). ${pl.suggest && pl.suggest > pl.cfg.mins ? `الوقت المطلوب لتغطية كل الدروس: <b>${minsTxt(pl.suggest)}</b> يومياً تقريباً، أو قلّل الوحدات المقررة.` : 'زِد عدد الأيام أو المواد في اليوم، أو قلّل الوحدات المقررة.'}${edit && pl.suggest && pl.suggest > pl.cfg.mins ? `<button type="button" class="btn small" data-spsug>أعد التوزيع: ${minsTxt(pl.suggest)} يومياً</button>` : ''}</div>` : ''}
      ${past.length ? `<details class="sp-past"><summary>الأيام السابقة (${num(past.length)})</summary>${past.map(dayHtml).join('')}</details>` : ''}
      <div class="sp-days">${now.map(dayHtml).join('')}</div>
      <div class="sp-acts"><button type="button" class="btn ghost small" data-spprint>🖨️ طباعة الجدول</button>${edit ? '<button type="button" class="btn ghost small" data-spedit>⚙️ تعديل الإعدادات وإعادة التوزيع</button><button type="button" class="linkish" data-spdel>حذف الجدول</button>' : ''}</div>`;
  }
  function planHtml(p, who) {
    const pl = active(p), edit = canEdit(p, who), fn = esc(String(p.name || '').split(' ')[0]);
    const sub = who === 'parent' ? `تتوزع الدروس على الأيام حسب حجم كل درس ومستوى ${fn} فيه ومواعيد الاختبارات، وتظهر مهام كل يوم في صفحة ${fn}`
      : 'دروسك موزعة على الأيام حسب حجم كل درس ومستواك فيه ومواعيد اختباراتك';
    return `<section class="card px-card sp-card" id="sp-card">
      <div class="xs-head"><div><h2>📆 جدول المذاكرة</h2><small class="muted">${sub}</small></div></div>
      ${pl && !editing.has(p.id) ? viewHtml(p, who, pl) : edit ? formHtml(p, who) : '<p class="empty">لم يُنشأ جدول مذاكرة بعد. يستطيع ولي أمرك إنشاءه من صفحته.</p>'}
    </section>`;
  }
  function readForm(p) {
    const q = s => document.querySelector(s), subs = {};
    document.querySelectorAll('[data-spsub]').forEach(b => {
      if (!b.checked) return; const sid = b.dataset.spsub;
      const us = [...document.querySelectorAll(`[data-spunit="${sid}"]`)], on = us.filter(x => x.checked).map(x => x.value);
      subs[sid] = on.length === us.length ? null : on;
    });
    return {
      start: q('#sp-start').value || ymd(), days: Math.max(2, Math.min(60, +q('#sp-days').value || 10)), mins: +q('#sp-mins').value || 60, maxSubs: +q('#sp-max').value || 2,
      off: [...document.querySelectorAll('[data-spoff]')].filter(x => x.checked).map(x => +x.dataset.spoff), subs, useExams: !!(q('#sp-useex') && q('#sp-useex').checked)
    };
  }
  function bindPlan(p, who, rerender) {
    const NQ = N(), card = document.getElementById('sp-card'); if (!card) return;
    bindMoe(p, rerender);
    const save = (plan, msg) => { plan.by = who; p.studyPlan = plan; NQ.persist(); editing.delete(p.id); NQ.toast(msg); rerender(); };
    const f = document.getElementById('sp-form');
    if (f) {
      f.onsubmit = e => {
        e.preventDefault(); const err = document.getElementById('sp-err'), cfg = readForm(p);
        if (!Object.keys(cfg.subs).length) { err.textContent = 'اختر مادة واحدة على الأقل.'; return; }
        if (Object.values(cfg.subs).some(u => u && !u.length)) { err.textContent = 'كل مادة مختارة تحتاج وحدة واحدة على الأقل.'; return; }
        if (cfg.off.length >= 7) { err.textContent = 'لا يمكن أن تكون كل الأيام راحة.'; return; }
        const r = build(p, cfg); if (r.error) { err.textContent = r.error; return; }
        save(r.plan, r.plan.left ? 'تم توزيع الجدول، وبعض الدروس لم تتسع ⚠️' : 'تم توزيع الجدول ✓');
      };
      // اختيار المادة يفعّل/يعطّل وحداتها
      const sync = () => document.querySelectorAll('[data-spsub]').forEach(b => document.querySelectorAll(`[data-spunit="${b.dataset.spsub}"]`).forEach(u => { u.disabled = !b.checked; }));
      document.querySelectorAll('[data-spsub]').forEach(b => b.onchange = sync); sync();
      const c = card.querySelector('[data-spcancel]'); if (c) c.onclick = () => { editing.delete(p.id); rerender(); };
    }
    const ed = card.querySelector('[data-spedit]'); if (ed) ed.onclick = () => { editing.add(p.id); rerender(); };
    const dl = card.querySelector('[data-spdel]'); if (dl) dl.onclick = async () => {
      if (!(await NQ.ask('حذف جدول المذاكرة؟ يمكنك إنشاء جدول جديد بعدها.', 'حذف', true))) return;
      p.studyPlan = { deleted: true, t: Date.now() }; NQ.persist(); rerender();
    };
    const sg = card.querySelector('[data-spsug]'); if (sg) sg.onclick = () => {
      const pl = active(p), r = build(p, Object.assign({}, pl.cfg, { mins: pl.suggest, start: pl.days[0].date < ymd() ? ymd() : pl.cfg.start, days: between(pl.days[0].date < ymd() ? ymd() : pl.cfg.start, progress(p, pl).end) + 1 }));
      if (r.error) { NQ.toast(r.error); return; } save(r.plan, r.plan.left ? 'تمت إعادة التوزيع ⚠️' : 'تمت إعادة التوزيع، وكل الدروس دخلت الجدول ✓');
    };
    const rd = card.querySelector('[data-spredo]'); if (rd) rd.onclick = () => {
      const pl = active(p), pr = progress(p, pl), days = between(ymd(), pr.end) + 1;
      if (days < 1) { NQ.toast('انتهت مدة الجدول، أنشئ جدولاً جديداً'); return; }
      const r = build(p, Object.assign({}, pl.cfg, { start: ymd(), days })); if (r.error) { NQ.toast(r.error); return; }
      save(r.plan, 'تمت إعادة توزيع ما تبقى على الأيام القادمة ✓');
    };
    const pt = card.querySelector('[data-spprint]'); if (pt) pt.onclick = () => printPlan(p);
    card.querySelectorAll('[data-ctask]').forEach(b => b.onclick = () => { const [sid, key] = b.dataset.ctask.split('|'); const s = NQ.subjectById(sid); if (s) NQ.openStart(s, key); });
  }
  function printPlan(p) {
    const NQ = N(), pl = active(p); if (!pl) return;
    const rows = pl.days.map(d => `<tr><td><b>${esc(fday(d.date))}</b>${d.exam.length ? `<br><small>🎯 اختبار ${d.exam.map(sid => esc((NQ.subjectById(sid) || {}).name)).join(' و')}</small>` : ''}</td>
      <td>${d.items.length ? d.items.map(it => `☐ ${esc((NQ.subjectById(it.sid) || {}).name)}: ${esc(it.name)} <small>(${KIND[it.k][1]} · ${minsTxt(it.mins)})</small>`).join('<br>') : '<small>راحة</small>'}</td></tr>`).join('');
    const w = window.open('', '_blank'); if (!w) { NQ.toast('اسمح بالنوافذ المنبثقة لطباعة الجدول'); return; }
    w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>جدول المذاكرة – ${esc(p.name)}</title>
      <style>body{font-family:Tahoma,Arial,sans-serif;margin:24px;color:#1c2430}h1{font-size:22px;margin:0 0 4px}p{margin:0 0 14px;color:#5f6b72}table{width:100%;border-collapse:collapse;font-size:13px}td{border:1px solid #cfd5cc;padding:8px;vertical-align:top}td:first-child{width:150px;background:#f3f4ef}small{color:#5f6b72}</style></head>
      <body><h1>📆 جدول المذاكرة – ${esc(p.name)}</h1><p>${esc(p.grade)} · من ${esc(fshort(pl.days[0].date))} إلى ${esc(fshort(pl.days[pl.days.length - 1].date))} · منصة قِمّة</p><table>${rows}</table></body></html>`);
    w.document.close(); setTimeout(() => w.print(), 300);
  }
  // صفحة الطالب #study
  function renderPage() {
    const NQ = N(), p = NQ.cur(); if (!p) return;
    NQ.app.innerHTML = `<header class="pg-head"><div><h1>جدول المذاكرة</h1><p class="sub">خطة يومية حتى موعد اختباراتك</p></div></header>${planHtml(p, 'student')}`;
    bindPlan(p, 'student', () => NQ.route());
  }
  // المزامنة: الأحدث يفوز
  function merge(t, src) { if (src.studyPlan && (!t.studyPlan || (src.studyPlan.t || 0) > (t.studyPlan.t || 0))) t.studyPlan = src.studyPlan; }

  window.NQStudy = { MOE, moeBox, moeMissing, addMoe, bindMoe, build, planHtml, bindPlan, renderPage, todayItems, active, merge };
})();
