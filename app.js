(function () {
  'use strict';
  var U = window.CFG.url, K = window.CFG.key;
  var LS = 'lamma.v1';
  var SITE = 'https://el-harefa.vercel.app/';
  var VAPID = 'BMrNfh0XFCYrwkS77d3VMjGFVc1cAxo8QpS0FbfUbS4lmkQlGnGvgOngv7to_Q08OThwBOwcxRp9zFk0_rboHmE';
  var app = document.getElementById('app');
  var sheetWrap = document.getElementById('sheet');
  var sheetBody = document.getElementById('sheet-body');
  var toastEl = document.getElementById('toast');

  var S = {
    token: null, name: null, room: null, me: null, members: [], msgs: {}, lastId: 0,
    pollTimer: null, typingSent: 0, reply: null, adminPass: null, rec: null, chunks: [],
    recT0: 0, recTimer: null, fails: 0, msgsEl: null, typingEl: null, offlineEl: null
  };

  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function toast(m) { toastEl.textContent = m; toastEl.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(function () { toastEl.hidden = true; }, 2400); }
  function buzz() { try { navigator.vibrate && navigator.vibrate(10); } catch (e) {} }

  function rpc(fn, body) {
    return fetch(U + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { 'apikey': K, 'Authorization': 'Bearer ' + K, 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    }).then(function (r) {
      return r.text().then(function (t) {
        var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
        if (!r.ok) { throw new Error((j && (j.message || j.hint || j.error_description)) || ('خطأ ' + r.status)); }
        return j;
      });
    });
  }

  function save() { try { localStorage.setItem(LS, JSON.stringify({ token: S.token, name: S.name })); } catch (e) {} }
  function load() { try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { return null; } }
  function forget() { try { localStorage.removeItem(LS); } catch (e) {} }

  function fmtTime(iso) {
    try { return new Date(iso).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; }
  }
  function fmtDay(iso) {
    var d = new Date(iso), t = new Date(), y = new Date(Date.now() - 864e5);
    if (d.toDateString() === t.toDateString()) return 'النهاردة';
    if (d.toDateString() === y.toDateString()) return 'امبارح';
    try { return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' }); } catch (e) { return ''; }
  }
  function seenText(iso) {
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 90) return 'دلوقتي';
    if (s < 3600) return 'من ' + Math.round(s / 60) + ' دقيقة';
    return fmtTime(iso);
  }

  function closeSheet() { sheetWrap.hidden = true; clear(sheetBody); }
  sheetWrap.addEventListener('click', function (e) { if (e.target === sheetWrap) closeSheet(); });

  function sheetHead(t) { sheetBody.appendChild(el('div', 'head', t)); }
  function sheetRow(label, sub, fn, cls) {
    var b = el('button', 'row' + (cls ? ' ' + cls : ''));
    var g = el('div', 'grow');
    g.appendChild(el('div', null, label));
    if (sub) g.appendChild(el('small', null, sub));
    b.appendChild(g);
    b.addEventListener('click', fn);
    sheetBody.appendChild(b);
    return b;
  }
  function sheetInput(title, opts, cb) {
    clear(sheetBody);
    sheetHead(title);
    var body = el('div', 'body');
    var inp = el('input');
    inp.type = opts.password ? 'password' : 'text';
    inp.value = opts.value || '';
    inp.placeholder = opts.placeholder || '';
    inp.maxLength = opts.max || 120;
    inp.setAttribute('dir', 'auto');
    body.appendChild(inp);
    var err = el('div', 'err');
    body.appendChild(err);
    var ok = el('button', 'btn', opts.ok || 'تم');
    ok.style.marginTop = '14px';
    body.appendChild(ok);
    sheetBody.appendChild(body);
    sheetWrap.hidden = false;
    setTimeout(function () { inp.focus(); }, 60);
    function submit() {
      var v = inp.value.trim();
      if (opts.password && v.length < 4) { err.textContent = '٤ حروف على الأقل'; return; }
      if (!opts.password && !v) { err.textContent = 'اكتب حاجة'; return; }
      ok.disabled = true;
      Promise.resolve(cb(v)).then(function () { ok.disabled = false; }).catch(function (e) { ok.disabled = false; err.textContent = e.message || 'حصلت مشكلة'; });
    }
    ok.addEventListener('click', submit);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
  }

  function welcomeView() {
    clear(app);
    var w = el('div', 'welcome');
    var logo = el('div', 'logo');
    logo.style.background = 'none';
    logo.style.padding = '0';
    var lg = el('img');
    lg.src = 'icon-192.png';
    lg.alt = '';
    lg.style.width = '100%';
    lg.style.height = '100%';
    lg.style.borderRadius = '26px';
    logo.appendChild(lg);
w.appendChild(logo);
    w.appendChild(el('h1', null, 'الحريفة'));
    w.appendChild(el('p', null, 'جروب خاص ليك ولصحابك. لحد ٢٠ فرد، ومحدش يدخل غير بكود الجروب.'));
    var a = el('div', 'actions');
    var b1 = el('button', 'btn', 'اعمل جروب جديد');
    b1.addEventListener('click', function () { createView(); });
    var b2 = el('button', 'btn ghost', 'انضم لجروب بكود');
    b2.addEventListener('click', function () { joinView(''); });
    a.appendChild(b1); a.appendChild(b2);
    w.appendChild(a);
    var dl = el('a', 'foot', 'نزّل التطبيق على الموبايل');
    dl.href = 'get.html';
    dl.style.color = '#fff';
    dl.style.textDecoration = 'underline';
    dl.style.marginTop = '18px';
    dl.style.fontSize = '.85rem';
    w.appendChild(dl);
    w.appendChild(el('div', 'foot', 'الرسائل بتوصل لكل الأعضاء في ثانية. جروب واحد لكل واحد، وبيشتغل على الموبايل والكمبيوتر.'));
    app.appendChild(w);
  }

  function field(label, ph, val, max, pass) {
    var wrap = el('div', 'field');
    var l = el('label', null, label);
    var inp = el('input');
    inp.placeholder = ph || '';
    inp.value = val || '';
    if (max) inp.maxLength = max;
    if (pass) inp.type = 'password';
    inp.setAttribute('dir', 'auto');
    wrap.appendChild(l); wrap.appendChild(inp);
    return { wrap: wrap, input: inp };
  }

  function createView() {
    clear(app);
    var p = el('div', 'page');
    var bar = el('div', 'bar');
    var back = el('button', 'iconbtn', '←');
    back.addEventListener('click', welcomeView);
    bar.appendChild(back);
    bar.appendChild(el('h2', null, 'جروب جديد'));
    p.appendChild(bar);

    var f1 = field('اسم الجروب', 'مثلاً: جروب الشلة', '', 60);
    var f2 = field('اسمك', '', S.name || '', 30);
    var f3 = field('كلمة السر بتاعتك', 'الكلمة اللي هتحمي بيها الجروب', '', 60, true);
    var f4 = field('تأكيد كلمة السر', '', '', 60, true);
    p.appendChild(f1.wrap); p.appendChild(f2.wrap); p.appendChild(f3.wrap); p.appendChild(f4.wrap);
    p.appendChild(el('div', 'hint', 'كلمة السر دي ليك إنت بس: بيها تقفل الجروب وتشيل أي حد. متقولش لحد.'));
    var err = el('div', 'err');
    p.appendChild(err);
    var btn = el('button', 'btn', 'اعمل الجروب');
    btn.style.marginTop = '16px';
    p.appendChild(btn);
    app.appendChild(p);

    btn.addEventListener('click', function () {
      var g = f1.input.value.trim(), n = f2.input.value.trim(), p1 = f3.input.value, p2 = f4.input.value;
      err.textContent = '';
      if (!g) { err.textContent = 'اكتب اسم الجروب'; return; }
      if (!n) { err.textContent = 'اكتب اسمك'; return; }
      if (p1.length < 4) { err.textContent = 'كلمة السر لازم ٤ حروف على الأقل'; return; }
      if (p1 !== p2) { err.textContent = 'كلمة السر مش زي بعضها'; return; }
      btn.disabled = true; btn.textContent = 'بيتعمل…';
      rpc('lamma_create', { p_group: g, p_admin: n, p_pass: p1 }).then(function (d) {
        S.token = d.token; S.name = d.name; save();
        chatView(); startPolling();
        setTimeout(function () { inviteSheet(); }, 800);
      }).catch(function (e) {
        btn.disabled = false; btn.textContent = 'اعمل الجروب';
        err.textContent = e.message;
      });
    });
  }

  function joinView(code) {
    clear(app);
    var p = el('div', 'page');
    var bar = el('div', 'bar');
    var back = el('button', 'iconbtn', '←');
    back.addEventListener('click', welcomeView);
    bar.appendChild(back);
    bar.appendChild(el('h2', null, 'انضم لجروب'));
    p.appendChild(bar);

    var f1 = field('كود الجروب', '٦ حروف', (code || '').toUpperCase(), 6);
    f1.input.style.letterSpacing = '3px';
    f1.input.style.textAlign = 'center';
    f1.input.style.fontWeight = '700';
    var f2 = field('اسمك', '', S.name || '', 30);
    p.appendChild(f1.wrap); p.appendChild(f2.wrap);
    var prev = el('div', 'hint');
    p.appendChild(prev);
    var err = el('div', 'err');
    p.appendChild(err);
    var btn = el('button', 'btn', 'دخول');
    btn.style.marginTop = '16px';
    p.appendChild(btn);
    app.appendChild(p);

    f1.input.addEventListener('input', function () {
      var c = f1.input.value.replace(/[^0-9a-zA-Z]/g, '').toUpperCase();
      f1.input.value = c;
      if (c.length === 6) {
        rpc('lamma_preview', { p_code: c }).then(function (d) {
          if (!d) { prev.className = 'hint err'; prev.textContent = 'الكود ده مش موجود'; return; }
          prev.className = 'hint';
          prev.textContent = 'الجروب: ' + d.group + ' — ' + d.count + ' من ' + d.max + (d.locked ? ' (مقفول دلوقتي)' : '');
        }).catch(function () {});
      } else { prev.textContent = ''; }
    });

    function go() {
      var c = f1.input.value.trim().toUpperCase(), n = f2.input.value.trim();
      err.textContent = '';
      if (c.length < 4) { err.textContent = 'اكتب كود الجروب'; return; }
      if (!n) { err.textContent = 'اكتب اسمك'; return; }
      btn.disabled = true; btn.textContent = 'بيدخل…';
      rpc('lamma_join', { p_code: c, p_name: n }).then(function (d) {
        S.token = d.token; S.name = d.name; save();
        if (location.hash) history.replaceState(null, '', location.pathname);
        chatView(); startPolling();
      }).catch(function (e) {
        btn.disabled = false; btn.textContent = 'دخول';
        err.textContent = e.message;
      });
    }
    btn.addEventListener('click', go);
    f1.input.addEventListener('keydown', function (e) { if (e.key === 'Enter') f2.input.focus(); });
    f2.input.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    if (code) setTimeout(function () { f2.input.focus(); }, 120);
  }

  var input, sendBtn, micBtn, replyBar, typingLine;

  function chatView() {
    clear(app);
    var chat = el('div', 'chat');

    var top = el('div', 'top');
    var av = el('div', 'av', 'ح');
    var tt = el('div', 'tt');
    var h1 = el('h1', null, S.room ? S.room.group : '…');
    var sub = el('span', null, '');
    tt.appendChild(h1); tt.appendChild(sub);
    var menu = el('button', 'iconbtn', '⋮');
    menu.addEventListener('click', function (e) { e.stopPropagation(); mainMenu(); });
    top.appendChild(av); top.appendChild(tt); top.appendChild(menu);
    top.addEventListener('click', function (e) { if (e.target === menu || menu.contains(e.target)) return; membersSheet(); });

    S.offlineEl = el('div', 'offline', 'مفيش اتصال… بجرّب تاني');
    S.offlineEl.hidden = true;

    S.msgsEl = el('div', 'msgs');
    S.msgsEl.addEventListener('scroll', function () { S.atBottom = nearBottom(); });
    typingLine = el('div', 'typing');

    replyBar = el('div', 'replybar');
    replyBar.hidden = true;

    var comp = el('div', 'composer');
    var attach = el('button', 'cbtn'); attach.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="7" width="18" height="13" rx="3"/><circle cx="12" cy="13.5" r="3.6"/><path d="M8.5 7l1.4-2.5h4.2L15.5 7"/></svg>';
    input = el('textarea');
    input.placeholder = 'اكتب رسالة';
    input.rows = 1;
    input.maxLength = 4000;
    micBtn = el('button', 'cbtn'); micBtn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21"/></svg>';
    sendBtn = el('button', 'cbtn send'); sendBtn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M3.4 11.2 20 3.5c.7-.3 1.4.4 1.1 1.1l-7.7 16.6c-.3.7-1.4.6-1.6-.1l-1.6-6-6-1.6c-.8-.2-.8-1.3-.8-1.3z"/></svg>';
    sendBtn.hidden = true;
    comp.appendChild(attach); comp.appendChild(input); comp.appendChild(micBtn); comp.appendChild(sendBtn);

    chat.appendChild(top);
    chat.appendChild(S.offlineEl);
    chat.appendChild(S.msgsEl);
    chat.appendChild(typingLine);
    chat.appendChild(replyBar);
    chat.appendChild(comp);
    app.appendChild(chat);

    chat._sub = sub; chat._h1 = h1;
    S.chatNode = chat;

    input.addEventListener('input', function () {
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 120) + 'px';
      var has = input.value.trim().length > 0;
      sendBtn.hidden = !has; micBtn.hidden = has;
      if (has) sendTyping();
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendText(); }
    });
    sendBtn.addEventListener('click', sendText);
    micBtn.addEventListener('click', function () { toggleRec(); });
    attach.addEventListener('click', pickPhoto);

    S.msgs = {}; S.lastId = 0; S.lastDay = null;
    updateHeader();
    try { if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js'); } catch (e) {}
  }

  function nearBottom() {
    if (!S.msgsEl) return true;
    return S.msgsEl.scrollHeight - S.msgsEl.scrollTop - S.msgsEl.clientHeight < 140;
  }
  function toBottom() { if (S.msgsEl) S.msgsEl.scrollTop = S.msgsEl.scrollHeight; }

  function updateHeader() {
    if (!S.chatNode) return;
    if (S.room) S.chatNode._h1.textContent = S.room.group;
    var n = S.members.length;
    S.chatNode._sub.textContent = n + ' من ' + ((S.room && S.room.max) || 10) + ' أفراد' + (S.room && S.room.locked ? ' · مقفول' : '');
    var typing = S.members.filter(function (m) { return m.typing && S.me && m.id !== S.me.id; }).map(function (m) { return m.name; });
    if (typingLine) typingLine.textContent = typing.length ? (typing.join('، ') + (typing.length > 1 ? ' بيكتبوا…' : ' بيكتب…')) : '';
  }

  function fillBub(bub, m) {
    clear(bub);
    bub.className = 'bub' + (m.deleted ? ' gone' : '');
    if (m.deleted) { bub.appendChild(el('div', 'txt', 'الرسالة دي اتمسحت')); return; }
    if (m.reply_name || m.reply_body) {
      var rp = el('div', 'rp');
      rp.appendChild(el('b', null, m.reply_name || ''));
      rp.appendChild(el('span', null, m.reply_body || ''));
      bub.appendChild(rp);
    }
    if (m.kind === 'photo' && m.media) {
      var img = el('img', 'ph');
      img.src = U + '/storage/v1/object/public/lamma/' + m.media;
      img.loading = 'lazy';
      img.addEventListener('click', function () { photoSheet(img.src); });
      bub.appendChild(img);
    } else if (m.kind === 'voice' && m.media) {
      var au = el('audio');
      au.controls = true;
      au.preload = 'none';
      au.src = U + '/storage/v1/object/public/lamma/' + m.media;
      bub.appendChild(au);
    }
    if (m.body) bub.appendChild(el('div', 'txt', m.body));
    var meta = el('div', 'meta');
    meta.appendChild(el('span', null, fmtTime(m.created_at)));
    if (S.me && m.member_id === S.me.id) meta.appendChild(el('span', null, '✓'));
    bub.appendChild(meta);
  }

  function renderMsg(m) {
    var id = String(m.id);
    if (S.msgs[id]) return;
    var mine = S.me && m.member_id === S.me.id;
    var wrap = el('div', 'msg ' + (mine ? 'me' : 'them'));
    if (!mine) wrap.appendChild(el('div', 'who', m.name));
    var bub = el('div', 'bub');
    fillBub(bub, m);
    wrap.appendChild(bub);
    S.msgs[id] = { m: m, el: wrap, bub: bub };
    var stick = nearBottom() || mine;
    S.msgsEl.appendChild(wrap);
    if (stick) toBottom();
    longPress(wrap, function () { msgMenu(m); });
  }

  function addMsg(m) {
    if (!m || !m.id) return;
    if (Number(m.id) > S.lastId) S.lastId = Number(m.id);
    renderMsg(m);
  }

  function dayDivider(iso) {
    var label = fmtDay(iso);
    if (S.lastDay === label) return;
    S.lastDay = label;
    S.msgsEl.appendChild(el('div', 'day', label));
  }

  function longPress(node, fn) {
    var t = null;
    function start(e) {
      if (e.target.tagName === 'AUDIO' || e.target.tagName === 'IMG') return;
      clearTimeout(t);
      t = setTimeout(function () { buzz(); fn(); }, 480);
    }
    function stop() { clearTimeout(t); }
    node.addEventListener('touchstart', start, { passive: true });
    node.addEventListener('touchend', stop);
    node.addEventListener('touchmove', stop, { passive: true });
    node.addEventListener('mousedown', start);
    node.addEventListener('mouseup', stop);
    node.addEventListener('mouseleave', stop);
    node.addEventListener('contextmenu', function (e) { e.preventDefault(); fn(); });
  }

  function msgMenu(m) {
    clear(sheetBody);
    sheetHead(m.name + ' · ' + fmtTime(m.created_at));
    if (!m.deleted) {
      sheetRow('↩️ رد', null, function () { setReply(m); closeSheet(); });
      if (m.body) sheetRow('📋 انسخ', null, function () { copy(m.body); closeSheet(); });
      if ((S.me && m.member_id === S.me.id) || (S.me && S.me.is_admin)) {
        sheetRow('🗑️ امسح الرسالة', 'تتشال عند الكل', function () {
          closeSheet();
          rpc('lamma_del', { p_token: S.token, p_id: Number(m.id) }).catch(function (e) { toast(e.message); });
        }, 'danger');
      }
    }
    sheetWrap.hidden = false;
  }

  function photoSheet(src) {
    clear(sheetBody);
    var img = el('img');
    img.src = src;
    img.style.width = '100%';
    img.style.borderRadius = '14px';
    sheetBody.appendChild(img);
    sheetWrap.hidden = false;
  }

  function setReply(m) {
    S.reply = m;
    clear(replyBar);
    var b = el('div', 'grow');
    b.appendChild(el('b', null, m.name + ' '));
    b.appendChild(el('span', null, (m.body || (m.kind === 'photo' ? 'صورة' : 'رسالة صوتية')).slice(0, 80)));
    var x = el('button', 'x', '✕');
    x.addEventListener('click', function () { S.reply = null; replyBar.hidden = true; });
    replyBar.appendChild(b); replyBar.appendChild(x);
    replyBar.hidden = false;
    input.focus();
  }

  function sendTyping() {
    var now = Date.now();
    if (now - S.typingSent < 3000) return;
    S.typingSent = now;
    rpc('lamma_typing', { p_token: S.token }).catch(function () {});
  }

  function sendText() {
    var t = input.value.trim();
    if (!t) return;
    input.value = ''; input.style.height = 'auto';
    sendBtn.hidden = true; micBtn.hidden = false;
    var r = S.reply; S.reply = null; replyBar.hidden = true;
    post({ p_token: S.token, p_body: t, p_kind: 'text', p_media: null, p_reply_to: r ? Number(r.id) : null });
  }

  function post(args) {
    return rpc('lamma_send', args).then(function (m) { addMsg(m); notifyServer(m); }).catch(function (e) { toast(e.message); });
  }

  function pickPhoto() {
    var inp = el('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0];
      if (!f) return;
      toast('بيترفع…');
      shrink(f).then(function (blob) {
        return upload(blob, 'jpg').then(function (path) {
          var r = S.reply; S.reply = null; replyBar.hidden = true;
          return post({ p_token: S.token, p_body: '', p_kind: 'photo', p_media: path, p_reply_to: r ? Number(r.id) : null });
        });
      }).catch(function (e) { toast(e.message || 'الصورة مش راضية تترفع'); });
    });
    inp.click();
  }

  function shrink(file) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var max = 1280, w = img.width, h = img.height;
        if (w > h && w > max) { h = Math.round(h * max / w); w = max; }
        else if (h >= w && h > max) { w = Math.round(w * max / h); h = max; }
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        c.toBlob(function (b) { URL.revokeObjectURL(url); b ? res(b) : rej(new Error('الصورة مش راضية تتحول')); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('الصورة مش مفتوحة')); };
      img.src = url;
    });
  }

  function upload(blob, ext) {
    var path = (S.room ? S.room.id : 'x') + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
    return fetch(U + '/storage/v1/object/lamma/' + path, {
      method: 'POST',
      headers: { 'apikey': K, 'Authorization': 'Bearer ' + K, 'Content-Type': blob.type || 'application/octet-stream' },
      body: blob
    }).then(function (r) {
      if (!r.ok) return r.text().then(function () { throw new Error('الرفع فشل'); });
      return path;
    });
  }

  function toggleRec() {
    if (S.rec && S.rec.state === 'recording') { stopRec(); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) { toast('التسجيل مش مدعوم هنا'); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      var mime = window.MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : '';
      S.rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      S.chunks = [];
      S.rec.ondataavailable = function (e) { if (e.data && e.data.size) S.chunks.push(e.data); };
      S.rec.onstop = function () {
        stream.getTracks().forEach(function (t) { t.stop(); });
        clearInterval(S.recTimer);
        micBtn.classList.remove('rec');
        micBtn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5V21"/></svg>';
        var secs = (Date.now() - S.recT0) / 1000;
        if (secs < 1) { toast('التسجيل قصير'); return; }
        var blob = new Blob(S.chunks, { type: mime || 'audio/webm' });
        toast('بيترفع…');
        upload(blob, 'webm').then(function (path) {
          var r = S.reply; S.reply = null; replyBar.hidden = true;
          return post({ p_token: S.token, p_body: '', p_kind: 'voice', p_media: path, p_reply_to: r ? Number(r.id) : null });
        }).catch(function (e) { toast(e.message || 'الصوت مش راضي يترفع'); });
      };
      S.rec.start();
      S.recT0 = Date.now();
      micBtn.classList.add('rec');
      S.recTimer = setInterval(function () {
        micBtn.textContent = '⏹ ' + Math.round((Date.now() - S.recT0) / 1000);
      }, 300);
      buzz();
    }).catch(function () { toast('لازم تسمح بالميكروفون'); });
  }
  function stopRec() { if (S.rec && S.rec.state === 'recording') S.rec.stop(); }

  function startPolling() { stopPolling(); tick(); }
  function stopPolling() { clearTimeout(S.pollTimer); S.pollTimer = null; }

  function tick() {
    if (!S.token) return;
    rpc('lamma_poll', { p_token: S.token, p_since: S.lastId }).then(function (d) {
      S.fails = 0;
      if (S.offlineEl) S.offlineEl.hidden = true;
      apply(d);
      clearTimeout(S.pollTimer);
      S.pollTimer = setTimeout(tick, document.hidden ? 8000 : 2000);
    }).catch(function (e) {
      if (/انتهت/.test(e.message)) { kickOut(e.message); return; }
      S.fails++;
      if (S.fails >= 2 && S.offlineEl) S.offlineEl.hidden = false;
      clearTimeout(S.pollTimer);
      S.pollTimer = setTimeout(tick, 4000);
    });
  }

  function apply(d) {
    S.room = d.room; S.me = d.me;
    S.members = d.members || [];
    (d.messages || []).forEach(function (m) {
      if (!S.msgs[String(m.id)]) dayDivider(m.created_at);
      renderMsg(m);
      if (Number(m.id) > S.lastId) S.lastId = Number(m.id);
    });
    (d.deleted_ids || []).forEach(function (id) {
      var rec = S.msgs[String(id)];
      if (rec && !rec.m.deleted) {
        rec.m.deleted = true; rec.m.body = null; rec.m.media = null;
        fillBub(rec.bub, rec.m);
      }
    });
    updateHeader();
  }

  function kickOut(msg) {
    stopPolling();
    S.token = null; forget();
    welcomeView();
    toast(msg || 'الجلسة انتهت');
  }

  function mainMenu() {
    clear(sheetBody);
    sheetHead(S.room ? S.room.group : '');
    sheetRow('🔗 كود الدعوة', S.room ? S.room.code : '', function () { closeSheet(); inviteSheet(); });
    sheetRow('👥 الأعضاء', S.members.length + ' أفراد', function () { closeSheet(); membersSheet(); });
    sheetRow('🔔 الإشعارات', notifState(), function () { closeSheet(); notifSheet(); });
    if (S.me && S.me.is_admin) sheetRow('🔑 لوحة الأدمن', 'بكلمة السر بتاعتك', function () { closeSheet(); askAdmin(); });
    sheetRow('🚪 خروج من الجروب', null, function () { closeSheet(); leaveSheet(); }, 'danger');
    sheetWrap.hidden = false;
  }

  function inviteSheet() {
    clear(sheetBody);
    sheetHead('ابعت الكود لصحابك');
    var b = el('div', 'body');
    var code = S.room ? S.room.code : '';
    var big = el('div', null, code);
    big.style.cssText = 'font-size:2.1rem;font-weight:800;letter-spacing:6px;text-align:center;margin:6px 0 4px';
    b.appendChild(big);
    b.appendChild(el('div', 'hint', 'يدخلوا التطبيق ويضغطوا «انضم لجروب بكود» ويكتبوا الكود. لحد ٢٠ فرد، وإنت اللي بتحدد العدد.'));
    var copyBtn = el('button', 'btn', 'انسخ الكود');
    copyBtn.style.marginTop = '16px';
    copyBtn.addEventListener('click', function () { copy(code); });
    var linkBtn = el('button', 'btn ghost', 'انسخ اللينك + الكود');
    linkBtn.style.marginTop = '10px';
    linkBtn.addEventListener('click', function () { copy('انضم لجروبنا على الحريفة: ' + SITE + '#' + code); });
    b.appendChild(copyBtn); b.appendChild(linkBtn);
    sheetBody.appendChild(b);
    sheetWrap.hidden = false;
  }

  function membersSheet() {
    clear(sheetBody);
    sheetHead('الأعضاء (' + S.members.length + ')');
    S.members.forEach(function (m) {
      var mine = S.me && m.id === S.me.id;
      var sub = (m.typing ? 'بيكتب…' : 'آخر ظهور ' + seenText(m.last_seen)) + (m.is_owner ? ' · المالك' : (m.is_admin ? ' · أدمن' : ''));
      if (S.me && S.me.is_admin && !mine && !m.is_owner) {
        var row = sheetRow(m.name, sub, function () { memberActions(m); });
        row.appendChild(el('span', 'badge', m.is_admin ? 'أدمن' : 'شيل'));
      } else {
        sheetRow(m.name, sub, function () {});
      }
    });
    sheetWrap.hidden = false;
  }

  function memberActions(m) {
    clear(sheetBody);
    sheetHead(m.name);
    if (!(S.me && S.me.is_owner === false)) {
      sheetRow(m.is_admin ? '⬇️ شيل الأدمن' : '⬆️ خلي عضو أدمن', m.is_admin ? 'يرجع عضو عادي' : 'يقدر يشيل أعضاء ويغيّر اسم الجروب', function () {
        admin(m.is_admin ? 'demote' : 'promote', m.id).then(function () { closeSheet(); toast('تم'); }).catch(function (e) { toast(e.message); });
      });
    }
    sheetRow('🗑️ شيله من الجروب', null, function () { removeMember(m); }, 'danger');
    sheetWrap.hidden = false;
  }

  function removeMember(m) {
    clear(sheetBody);
    sheetHead('تشيل ' + m.name + '؟');
    var b = el('div', 'body');
    b.appendChild(el('div', 'hint', 'هيخرج من الجروب على طول، ومش هيعرف يرجع غير لو عنده الكود تاني.'));
    var y = el('button', 'btn', 'أيوه، شيله');
    y.style.marginTop = '16px';
    y.addEventListener('click', function () {
      y.disabled = true;
      admin('remove', m.id).then(function () { closeSheet(); toast('اتشال'); }).catch(function (e) { y.disabled = false; toast(e.message); });
    });
    b.appendChild(y);
    sheetBody.appendChild(b);
    sheetWrap.hidden = false;
  }

  function askAdmin(then) {
    if (S.me && S.me.is_owner === false) { if (then) then(); else adminPanel(); return; }
    if (S.adminPass) { if (then) then(); else adminPanel(); return; }
    sheetInput('كلمة السر بتاعتك', { password: true, placeholder: 'كلمة سر المالك', ok: 'دخول' }, function (v) {
      S.adminPass = v;
      closeSheet();
      if (then) then(); else adminPanel();
    });
  }

  function admin(action, target) {
    return rpc('lamma_admin', { p_token: S.token, p_pass: S.adminPass || '', p_action: action, p_target: target == null ? null : String(target) })
      .catch(function (e) {
        if (/كلمة السر/.test(e.message)) S.adminPass = null;
        throw e;
      });
  }

  function adminPanel() {
    var owner = !(S.me && S.me.is_owner === false);
    clear(sheetBody);
    sheetHead(owner ? 'لوحة الأدمن (المالك)' : 'لوحة الأدمن');
    if (owner) {
      sheetRow(S.room && S.room.locked ? '🔓 افتح الجروب' : '🔒 اقفل الجروب', S.room && S.room.locked ? 'محدش يقدر يدخل دلوقتي' : 'مفتوح لدخول لحد ١٠', function () {
        admin(S.room && S.room.locked ? 'unlock' : 'lock').then(function () { closeSheet(); toast('تم'); }).catch(function (e) { toast(e.message); });
      });
    }
    sheetRow('👥 الأعضاء والأدمنة', null, function () { membersSheet(); });
    if (owner) sheetRow('🔢 عدد الأفراد المسموح', S.room ? ('دلوقتي ' + S.room.max) : '', function () {
      sheetInput('أقصى عدد في الجروب', { value: S.room ? String(S.room.max) : '20', ok: 'حفظ', max: 3 }, function (v) {
        return admin('max', v.replace(/[^0-9]/g, '')).then(function (d) { closeSheet(); if (S.room) S.room.max = d.max; toast('بقى ' + d.max); });
      });
    });
    sheetRow('✏️ غيّر اسم الجروب', S.room ? S.room.group : '', function () {
      sheetInput('اسم الجروب الجديد', { value: S.room ? S.room.group : '', ok: 'حفظ' }, function (v) {
        return admin('rename', v).then(function () { closeSheet(); toast('اتغير'); });
      });
    });
    if (owner) sheetRow('🔑 غيّر كلمة السر', null, function () {
      sheetInput('كلمة السر الجديدة', { password: true, ok: 'حفظ' }, function (v) {
        return admin('chpass', v).then(function () { S.adminPass = v; closeSheet(); toast('اتغيرت'); });
      });
    });
    sheetRow('🔄 كود دعوة جديد', 'الكود القديم يبقى مش شغال', function () {
      admin('newcode').then(function (d) { closeSheet(); if (S.room) S.room.code = d.code; inviteSheet(); }).catch(function (e) { toast(e.message); });
    });
    if (owner) sheetRow('🧹 امسح كل الرسائل', 'مش هترجع تاني', function () {
      admin('clear').then(function () { closeSheet(); toast('اتمسحت'); }).catch(function (e) { toast(e.message); });
    }, 'danger');
    sheetWrap.hidden = false;
  }

  function leaveSheet() {
    clear(sheetBody);
    sheetHead('تخرج من الجروب؟');
    var b = el('div', 'body');
    b.appendChild(el('div', 'hint', 'هتخرج من الجروب على الجهاز ده. تقدر ترجع تاني لو معاك الكود.'));
    var y = el('button', 'btn', 'أيوه، اخرج');
    y.style.marginTop = '16px';
    y.addEventListener('click', function () {
      y.disabled = true;
      rpc('lamma_leave', { p_token: S.token }).catch(function () {}).then(function () {
        stopPolling(); S.token = null; forget(); closeSheet(); welcomeView();
      });
    });
    b.appendChild(y);
    sheetBody.appendChild(b);
    sheetWrap.hidden = false;
  }

  function copy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('اتنسخ'); }, function () { fallbackCopy(text); });
    } else fallbackCopy(text);
  }
  function fallbackCopy(text) {
    var ta = el('textarea');
    ta.value = text;
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('اتنسخ'); } catch (e) { toast('مش قادر ينسخ'); }
    document.body.removeChild(ta);
  }

  function b64ToU8(base64) {
    var pad = '='.repeat((4 - base64.length % 4) % 4);
    var b = atob((base64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    var arr = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) arr[i] = b.charCodeAt(i);
    return arr;
  }
  function pushSupported() {
    return ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
  }
  function isWebView() { return /; wv\)/.test(navigator.userAgent); }
  function notifState() {
    if (isWebView()) return 'مش شغالة جوه التطبيق — من كروم';
    if (!pushSupported()) return 'المتصفح مش بيدعمها';
    if (Notification.permission !== 'granted') return 'مقفولة';
    return navigator.serviceWorker && navigator.serviceWorker.controller ? 'مفعّلة' : 'هتفضل شغالة بعد إذنك';
  }
  function notifSheet() {
    clear(sheetBody);
    sheetHead('الإشعارات');
    var b = el('div', 'body');
    if (isWebView()) {
      b.appendChild(el('div', 'hint', 'الإشعارات مش بتشتغل جوه تطبيق الأندرويد. افتح نفس اللينك في كروم، واعمل «إضافة إلى الشاشة الرئيسية»، ووافق على الإشعارات — وهتوصلك الرسايل والتطبيق مقفول.'));
    } else if (!pushSupported()) {
      b.appendChild(el('div', 'hint', 'المتصفح ده مش بيدعم الإشعارات. جرّب كروم على الأندرويد.'));
    } else {
      var granted = Notification.permission === 'granted';
      b.appendChild(el('div', 'hint', granted ? 'الإشعارات مفعّلة على الجهاز ده.' : 'فعّل الإشعارات عشان تعرف بالرسايل الجديدة والتطبيق مقفول.'));
      var btn = el('button', 'btn', granted ? 'اقفل الإشعارات' : 'فعّل الإشعارات');
      btn.style.marginTop = '14px';
      btn.addEventListener('click', function () {
        btn.disabled = true;
        (granted ? disablePush() : enablePush()).then(function () { closeSheet(); }).catch(function (e) { btn.disabled = false; toast(e.message || 'حصلت مشكلة'); });
      });
      b.appendChild(btn);
    }
    sheetBody.appendChild(b);
    sheetWrap.hidden = false;
  }
  function enablePush() {
    if (!pushSupported()) return Promise.reject(new Error('الإشعارات مش مدعومة هنا'));
    return navigator.serviceWorker.register('sw.js').then(function () {
      return Notification.requestPermission();
    }).then(function (perm) {
      if (perm !== 'granted') throw new Error('لازم تسمح بالإشعارات');
      return navigator.serviceWorker.ready;
    }).then(function (reg) {
      return reg.pushManager.getSubscription().then(function (ex) {
        return ex || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(VAPID) });
      });
    }).then(function (sub) {
      var j = sub.toJSON();
      return rpc('lamma_sub', { p_token: S.token, p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
    }).then(function () { toast('الإشعارات اتفعّلت'); });
  }
  function disablePush() {
    return navigator.serviceWorker.ready.then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (sub) {
      if (!sub) return null;
      var ep = sub.endpoint;
      return rpc('lamma_unsub', { p_token: S.token, p_endpoint: ep }).catch(function () {}).then(function () { return sub.unsubscribe(); });
    }).then(function () { toast('الإشعارات اتقفلت'); });
  }
  function notifyServer(m) {
    if (!m || !m.id) return;
    try {
      fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: S.token, id: Number(m.id) }) }).catch(function () {});
    } catch (e) {}
  }

  document.addEventListener('visibilitychange', function () { if (!document.hidden && S.token) tick(); });

  function boot() {
    var s = load();
    if (s && s.token) {
      S.token = s.token; S.name = s.name;
      chatView();
      startPolling();
    } else if (location.hash && location.hash.length > 1) {
      joinView(location.hash.slice(1));
    } else {
      welcomeView();
    }
  }
  boot();
})();
