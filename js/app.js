'use strict';

(function () {
  const D = window.ShieldData;
  const KEY = 'shield-plus-mvp-v2';
  const screens = ['home', 'check', 'pay', 'panic', 'steps', 'crisis', 'lesson', 'family', 'more', 'plan', 'guide'];

  const app = document.getElementById('app');
  const nav = document.getElementById('nav');
  const live = document.getElementById('live');

  let state = defaultState();
  let typeToken = 0;
  let toastTimer = 0;
  let bound = false;

  function defaultState() {
    return {
      role: 'teen',
      screen: 'home',
      frozenTeen: false,
      frozenAdult: false,
      familyOn: true,
      adultCare: false,
      events: [],
      thread: [],
      typing: false,
      crisis: [],
      checks: {},
      lessonId: 'safe-account',
      lessonBack: 'home',
      branch: 'oncall',
      payStep: 1,
      settled: true,
      contextId: 'safe-account',
      freezeShared: false,
      freezeSharedAdult: false,
      armUnfreeze: false,
      onCall: true
    };
  }

  function load() {
    const fresh = defaultState();
    try {
      const raw = sessionStorage.getItem(KEY);
      if (!raw) return fresh;
      const parsed = JSON.parse(raw);
      Object.keys(fresh).forEach(function (key) {
        if (parsed[key] !== undefined) fresh[key] = parsed[key];
      });
    } catch (err) {
      return fresh;
    }
    fresh.typing = false;
    return fresh;
  }

  function save() {
    try {
      const copy = Object.assign({}, state, { typing: false });
      sessionStorage.setItem(KEY, JSON.stringify(copy));
    } catch (err) {
      /* private mode */
    }
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }

  function actor() {
    return state.role === 'adult' ? 'adult' : 'teen';
  }

  function isFrozen(role) {
    const who = role || state.role;
    if (who === 'parent' || who === 'teen') return !!state.frozenTeen;
    return !!state.frozenAdult;
  }

  function normalize() {
    if (state.role === 'parent') {
      if (['home', 'pay', 'panic', 'steps', 'crisis'].indexOf(state.screen) !== -1) state.screen = 'family';
    } else if (state.screen === 'guide') {
      state.screen = 'family';
    }
  }

  function go(screen) {
    state.screen = screen;
    normalize();
    const target = '#' + state.screen;
    if (location.hash !== target) history.pushState({ screen: state.screen }, '', target);
    render();
  }

  function toast(message) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  function announce(text) {
    if (live) live.textContent = text;
  }

  function addEvent(evt) {
    state.settled = false;
    state.events.unshift({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      ts: Date.now(),
      who: evt.who,
      level: evt.level,
      title: evt.title,
      detail: evt.detail,
      kind: evt.kind,
      ref: evt.ref
    });
    state.events = state.events.slice(0, 20);
  }

  function when(ts) {
    const date = new Date(ts);
    const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(date);
    const today = new Date().toDateString() === date.toDateString();
    if (today) return 'today, ' + time;
    return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(date) + ', ' + time;
  }

  function dial() {
    if (state.frozenTeen) return 'frozen';
    if (state.settled) return 'calm';
    const last = state.events.find(function (item) { return item.who === 'teen'; });
    if (!last) return 'calm';
    if (last.level === 'stop') return 'high';
    if (last.level === 'caution') return 'watch';
    return 'calm';
  }

  function resolve(msg) {
    if (msg.presetId) return D.byId(msg.presetId) || D.match(msg.query || '');
    return D.match(msg.query || '');
  }

  function refOf(item, query) {
    return item.id + '|' + D.fold(query || '');
  }

  function alreadySent(ref, who) {
    return state.events.some(function (item) { return item.ref === ref && item.who === who; });
  }

  function canNotify() {
    if (state.role === 'parent') return false;
    if (state.role === 'teen') return state.familyOn;
    return state.adultCare;
  }

  function ask(query, preset) {
    if (state.typing) return;
    const presetItem = preset ? D.byId(preset) : null;
    const text = String(query || (presetItem ? presetItem.sample : '')).trim();
    if (!text) {
      toast('Paste some text or pick an example');
      return;
    }
    state.thread.push({ role: 'user', text: text });
    state.typing = true;
    const token = ++typeToken;
    go('check');
    setTimeout(function () {
      if (token !== typeToken) return;
      state.typing = false;
      state.thread.push({ role: 'bot', presetId: preset || '', query: text });
      const item = preset ? D.byId(preset) : D.match(text);
      state.contextId = item.id;
      if (state.screen === 'check') render();
      else save();
      announce(item.title);
    }, 700);
  }

  function freezeNow() {
    if (state.role === 'parent') state.role = 'teen';
    if (state.role === 'adult') state.frozenAdult = true;
    else state.frozenTeen = true;
    state.armUnfreeze = false;
    try { if (navigator.vibrate) navigator.vibrate(40); } catch (err) { /* ignore */ }
    go('panic');
  }

  function unfreeze() {
    if (state.role === 'adult') state.frozenAdult = false;
    else state.frozenTeen = false;
    state.armUnfreeze = false;
    state.settled = true;
    toast('Freeze lifted');
    go('home');
  }

  function shareFreeze() {
    const who = actor();
    if (who === 'teen' && !state.familyOn) {
      toast('Family circuit is off');
      return;
    }
    if (who === 'adult' && !state.adultCare) {
      toast('Turn on protection for family first');
      return;
    }
    if (who === 'teen' && state.freezeShared) {
      toast('Mom was already told');
      return;
    }
    if (who === 'adult' && state.freezeSharedAdult) {
      toast('The signal is already saved');
      return;
    }
    if (who === 'teen') state.freezeShared = true;
    else state.freezeSharedAdult = true;
    addEvent({
      who: who,
      level: 'stop',
      title: who === 'adult' ? 'Gleb froze the card and reported the risk himself' : 'Card frozen. Masha reported the risk herself',
      detail: 'Balance, purchases, and chats stay hidden.',
      kind: 'freeze',
      ref: 'freeze-' + who
    });
    toast(who === 'adult' ? 'A signal for Gleb’s mom is saved under Family' : 'Mom got one line, with no purchases');
    render();
  }

  function notifyCheck(presetId, query) {
    const item = presetId ? (D.byId(presetId) || D.match(query)) : D.match(query);
    if (!item || item.level === 'ok') return;
    if (!canNotify()) {
      toast(state.role === 'adult' ? 'Family protection is a separate subscription' : 'Turn on the family circuit');
      return;
    }
    const who = actor();
    const ref = refOf(item, query);
    if (alreadySent(ref, who)) {
      toast('That signal was already sent');
      return;
    }
    addEvent({
      who: who,
      level: item.level === 'stop' ? 'stop' : 'caution',
      title: item.parentSignal,
      detail: 'The message text stays hidden.',
      kind: 'check',
      ref: ref
    });
    toast(who === 'adult' ? 'A signal for Gleb’s mom is saved under Family' : 'Mom only got the risk level');
    render();
  }

  function stopPayment() {
    state.payStep = 2;
    const who = actor();
    const allowed = who === 'adult' ? state.adultCare : state.familyOn;
    const ref = 'pay-' + who;
    if (allowed && !alreadySent(ref, who)) {
      addEvent({
        who: who,
        level: 'stop',
        title: 'A transfer was stopped during pressure',
        detail: 'The amount and the recipient stay hidden. The money did not leave.',
        kind: 'pay',
        ref: ref
      });
    }
    go('pay');
  }

  function openLesson(id) {
    state.lessonId = id || state.contextId || 'safe-account';
    if (state.screen !== 'lesson') state.lessonBack = state.screen;
    go('lesson');
  }

  function openCrisis() {
    if (!state.crisis.length) state.crisis.push({ role: 'bot', node: 'start' });
    go('crisis');
  }

  function crisisReply(label, dest, node, lesson) {
    state.crisis.push({ role: 'user', text: label });
    if (dest === 'home') {
      go(state.role === 'parent' ? 'family' : 'home');
      return;
    }
    if (dest === 'lesson') {
      openLesson(lesson || 'shame');
      return;
    }
    const next = node && D.crisis[node] ? node : 'start';
    state.crisis.push({ role: 'bot', node: next });
    go('crisis');
  }

  function resetDemo() {
    try { sessionStorage.removeItem(KEY); } catch (err) { /* ignore */ }
    state = defaultState();
    typeToken += 1;
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    render();
    toast('Demo reset');
  }

  function copyScript() {
    const text = D.parentScript;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast('Line copied');
      }).catch(function () {
        toast('Select the line and copy it');
      });
      return;
    }
    toast('Select the line and copy it');
  }

  function demoBar() {
    return '';
  }

  function paintAccount() {
    const slot = document.getElementById('account');
    if (!slot) return;
    const roles = [['teen', 'Masha, 16'], ['adult', 'Gleb, 22'], ['parent', 'Anna, mom']];
    slot.innerHTML = '<span class="who">Try as</span><label class="sr" for="role">Who is using the app</label><select id="role" data-act="role-select">' +
      roles.map(function (item) {
        return '<option value="' + item[0] + '"' + (state.role === item[0] ? ' selected' : '') + '>' + item[1] + '</option>';
      }).join('') +
      '</select>';
  }

  function svg(body) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
  }

  function cardBlock() {
    const person = D.people[state.role] || D.people.teen;
    const frozen = isFrozen();
    return '<section class="bankcard' + (frozen ? ' is-frozen' : '') + '">' +
      '<div class="bankcard-top"><span>' + esc(person.card) + '</span><span class="pan">' + (state.role === 'adult' ? '·· 9034' : '·· 4821') + '</span></div>' +
      '<div class="balance">' + esc(person.balance) + '</div>' +
      '<div class="bankcard-foot"><span>Shield+</span><span>' + (frozen ? 'Payments frozen' : 'Protection on') + '</span></div>' +
      '</section>';
  }

  function list(items) {
    return '<ul class="clean">' + items.map(function (item) { return '<li>' + esc(item) + '</li>'; }).join('') + '</ul>';
  }

  function viewHome() {
    const person = D.people[state.role];
    const frozen = isFrozen();
    const momTitle = state.role === 'adult' ? 'Warn mom, if you want' : 'See the screen mom gets';
    return '<section class="view home">' +
      '<p class="hello">' + (frozen ? 'The card is frozen' : 'Hi, ' + esc(person.name)) + '</p>' +
      '<p class="lead">Someone is rushing you on the phone. Pick what to do.</p>' +
      '<p class="balance-line">' + esc(person.card) + ' · ' + esc(person.balance) + (frozen ? ' · payments paused' : ' · payments open') + '</p>' +
      '<div class="paths-app">' +
        '<button type="button" class="path" data-act="open-pay"><span class="path-n">1</span><span><b>A caller wants 18,400 RUB sent to a “safe account”</b><small>Open the transfer. The money stays on the card.</small></span><span class="path-go">Open</span></button>' +
        '<button type="button" class="path" data-act="go" data-to="check"><span class="path-n">2</span><span><b>A message or a link looks wrong</b><small>Paste it, or tap an example. You get a plain answer.</small></span><span class="path-go">Check</span></button>' +
        '<button type="button" class="path" data-act="go" data-to="panic"><span class="path-n">3</span><span><b>' + (frozen ? 'The card is already frozen' : 'Freeze the card') + '</b><small>' + (frozen ? 'New payments are stopped. Open this when the call is over.' : 'New payments stop. Your money stays on the card.') + '</small></span><span class="path-go">' + (frozen ? 'See it' : 'Freeze') + '</span></button>' +
        '<button type="button" class="path" data-act="go" data-to="family"><span class="path-n">4</span><span><b>' + momTitle + '</b><small>' + (state.role === 'adult' ? 'Your check is free. Paying only sends a signal to mom.' : 'She sees the risk. Not purchases, not the text you paste.') + '</small></span><span class="path-go">Open</span></button>' +
      '</div></section>';
  }

  function shareBox(item, query) {
    if (item.level === 'ok' || state.role === 'parent') {
      return state.role === 'parent'
        ? '<div class="sharebox"><p>This check is for you. Nothing is sent to Masha. She has her own button and her own screen.</p></div>'
        : '';
    }
    const who = actor();
    const sent = alreadySent(refOf(item, query), who);
    if (state.role === 'teen' && !state.familyOn) {
      return '<div class="sharebox"><p>The family circuit is off. Mom will not hear about this check.</p>' +
        '<button type="button" class="btn small ghost" data-act="go" data-to="family">Choose what mom sees</button></div>';
    }
    if (state.role === 'adult' && !state.adultCare) {
      return '<div class="sharebox"><p>A signal to mom is part of family protection, ' + esc(D.price.care) + '. Your own check is already free.</p>' +
        '<button type="button" class="btn small ghost" data-act="go" data-to="plan">See the subscription</button></div>';
    }
    if (sent) {
      return '<div class="sharebox"><p>One line already went out: “' + esc(item.parentSignal) + '”. The message text was not attached.</p></div>';
    }
    const whoSees = state.role === 'adult' ? 'Gleb’s mom will see' : 'Mom will see';
    return '<div class="sharebox"><p>' + whoSees + ' only this: “' + esc(item.parentSignal) + '”. The text you pasted, the balance, and purchases do not go with it.</p>' +
      '<button type="button" class="btn small" data-act="notify" data-preset="' + esc(item.id && query ? '' : '') + '" data-query="' + esc(query) + '" data-preset-id="' + esc(item.presetUsed || '') + '">Send the signal</button></div>';
  }

  function verdictCard(msg) {
    const item = resolve(msg);
    const label = item.level === 'stop' ? 'Looks like fraud' : (item.level === 'caution' ? 'Better to stop' : 'No obvious scheme');
    const preset = msg.presetId || '';
    let actions = '';
    if (item.level !== 'ok' && !isFrozen()) {
      actions += '<button type="button" class="btn danger" data-act="freeze">Freeze the card</button>';
    }
    actions += '<button type="button" class="btn ghost" data-act="lesson" data-lesson="' + esc(item.lessonId || item.id) + '">30-second lesson</button>';
    if (item.id === 'safe-account') {
      actions += '<button type="button" class="btn ghost" data-act="open-pay">Show it on a transfer</button>';
    }
    if (item.level !== 'ok') {
      actions += '<button type="button" class="btn ghost" data-act="crisis">Hard to think — open chat</button>';
    }
    const note = item.note ? '<p class="note">Address: ' + esc(item.note) + '</p>' : '';
    const notify = '<div class="notify" data-query="' + esc(msg.query || '') + '" data-preset="' + esc(preset) + '"></div>';
    return '<article class="verdict ' + esc(item.level) + '">' +
      '<span class="badge">' + label + '</span>' +
      '<h2>' + esc(item.title) + '</h2>' +
      note +
      list(item.why) +
      '<p class="section-label">What to do</p>' +
      list(item.steps) +
      '<div class="stack">' + actions + '</div>' +
      shareBox(Object.assign({}, item, { presetUsed: preset }), msg.query || '') +
      notify +
      '</article>';
  }

  function viewCheck() {
    const ids = D.chipsFor[state.role] || D.chipsFor.teen;
    const chips = ids.map(function (id) {
      const item = D.byId(id);
      return '<button type="button" class="chip" data-act="ask" data-preset="' + item.id + '">' + esc(item.chip) + '</button>';
    }).join('');
    const shots = D.shotsFor.map(function (id) {
      const item = D.byId(id);
      if (!item || !item.shot) return '';
      return '<button type="button" class="shot" data-act="ask" data-preset="' + item.id + '">' +
        '<span class="shot-top">' + esc(item.shot.app) + ' · ' + esc(item.shot.from) + '</span>' +
        item.shot.lines.map(function (line) { return '<span class="shot-line">' + esc(line) + '</span>'; }).join('') +
        '<span class="shot-go">Check this screenshot</span></button>';
    }).join('');
    const samples = D.tryLines.map(function (line) {
      return '<button type="button" class="chip" data-act="ask" data-query="' + esc(line) + '">' + esc(line) + '</button>';
    }).join('');
    let thread = '';
    state.thread.forEach(function (msg) {
      if (msg.role === 'user') {
        thread += '<div class="bubble user">' + esc(msg.text) + '</div>';
      } else {
        thread += verdictCard(msg);
      }
    });
    if (state.typing) thread += '<div class="typing" aria-hidden="true"><i></i><i></i><i></i></div>';
    const empty = state.thread.length ? '' :
      '<div class="intro"><h1>Check a message</h1>' +
      '<p class="lead">Tap an example, or paste your own text in the box. Nothing is sent to the bank.</p></div>';
    const shotBlock = state.thread.length ? '' :
      '<p class="section-label">Screenshots</p><div class="shots">' + shots + '</div>';
    return demoBar() + '<section class="view check"><div class="check-body">' + empty +
      '<div class="thread">' + thread + '</div>' +
      shotBlock +
      '<p class="section-label">Examples</p><div class="chips">' + chips + '</div>' +
      '<details class="hints"><summary>What you can type in your own words</summary><div class="chips">' + samples + '</div></details>' +
      '</div>' +
      '<form class="composer" data-act="ask-form" autocomplete="off">' +
        '<label class="sr" for="q">Message text, link, or number</label>' +
        '<textarea id="q" rows="2" maxlength="600" placeholder="Paste a message, a link, or a number"' + (state.typing ? ' disabled' : '') + '></textarea>' +
        '<button class="send" type="submit" aria-label="Check"' + (state.typing ? ' disabled' : '') + '>→</button>' +
      '</form></section>';
  }

  function viewPay() {
    const person = D.people[state.role] || D.people.teen;
    const frozen = isFrozen();
    if (state.payStep === 2 || state.payStep === 3) {
      const who = actor();
      const shared = alreadySent('pay-' + who, who);
      let notice;
      if (state.role === 'adult' && !state.adultCare) {
        notice = 'Family protection is off: Gleb’s mom was not told. The transfer is still stopped.';
      } else if (state.role === 'teen' && !state.familyOn) {
        notice = 'The family circuit is off: mom was not told. The transfer is still stopped.';
      } else if (shared) {
        notice = 'Family got one line, with no amount and no recipient name.';
      } else {
        notice = 'No signal was sent to family.';
      }
      if (state.payStep === 3) {
        return demoBar() + '<section class="view"><button type="button" class="back" data-act="pay-reset">Back to the transfer</button>' +
          '<p class="kicker">If you insist</p><h1>In real life the money would already be gone</h1>' +
          '<p class="lead">This prototype does not send the transfer out. In a bank, confirming after a warning like this usually makes the money hard to get back.</p>' +
          '<div class="stack"><button type="button" class="btn danger" data-act="freeze">Freeze the card</button>' +
          '<button type="button" class="btn" data-act="pay-cancel">Do not send</button></div></section>';
      }
      return demoBar() + '<section class="view"><p class="kicker">Shield stopped the transfer</p><h1>Stop. This looks like a scam</h1>' +
        '<p class="lead">A “safe account” is a common phone scheme. The money is still on the card: ' + esc(person.balance) + '. ' +
        (state.onCall ? 'While the call is going, this is a bad moment to decide on a transfer.' : 'Even without a call, that payment purpose is already a reason to stop.') + '</p>' +
        '<div class="callout">' + esc(notice) + '</div>' +
        '<div class="stack"><button type="button" class="btn" data-act="pay-cancel">Do not send</button>' +
        '<button type="button" class="btn danger" data-act="freeze">Freeze the card</button>' +
        '<button type="button" class="btn ghost" data-act="pay-insist">I still want to send it</button></div></section>';
    }
    return demoBar() + '<section class="view"><button type="button" class="back" data-act="go" data-to="home">Home</button>' +
      '<p class="kicker">The caller wants this payment</p><h1>18,400 RUB</h1>' +
      '<p class="lead">They said it is a safe account. The bank does not ask you to move money to save it. Press the red button to see the warning. The money does not leave in this prototype.</p>' +
      '<div class="call-banner">Unknown number is calling.</div>' +
      '<dl class="pay">' +
        '<div><dt>From</dt><dd>' + esc(person.card) + ' · ' + esc(person.balance) + '</dd></div>' +
        '<div><dt>To</dt><dd>Ivan P. · fictional recipient</dd></div>' +
        '<div><dt>Purpose</dt><dd>Safe account</dd></div>' +
      '</dl>' +
      '<label class="switchline"><input type="checkbox" id="oncall" checked><span>I am talking to this person right now</span></label>' +
      (frozen
        ? '<p class="callout">The card is frozen, so the transfer button is closed.</p><button type="button" class="btn" data-act="go" data-to="panic">Go to the freeze</button>'
        : '<p class="fine-in">Stopping here can tell mom that there was a risk. She will not see the amount.</p><button type="button" class="btn danger block" data-act="pay-submit">Try to send</button>') +
      '</section>';
  }

  function viewPanic() {
    const frozen = isFrozen();
    const who = actor();
    const shared = who === 'adult' ? state.freezeSharedAdult : state.freezeShared;
    const allowShare = who === 'adult' ? state.adultCare : state.familyOn;
    let share = '';
    if (frozen && allowShare && !shared) {
      share = '<div class="sharebox"><p>' + (who === 'adult'
        ? 'You can warn Gleb’s mom with one line. She will not see your purchases.'
        : 'You can warn mom with one line: the card is frozen, there was a risk. She will not see purchases or chats. The card cannot be taken away because of this.') + '</p>' +
        '<button type="button" class="btn small" data-act="share-freeze">Tell her</button></div>';
    } else if (frozen && shared) {
      share = '<div class="sharebox"><p>The signal already went out. We do not send it again.</p></div>';
    } else if (frozen && !allowShare) {
      share = '<div class="sharebox"><p>' + (who === 'adult'
        ? 'Family protection is off, so mom will not get a signal.'
        : 'The family circuit is off, so mom will not get a signal.') + '</p></div>';
    }
    const choices = D.branches.map(function (branch) {
      return '<button type="button" class="choice" data-act="branch" data-branch="' + branch.id + '"><b>' + esc(branch.title) + '</b></button>';
    }).join('');
    let unfreeze = '';
    if (state.armUnfreeze) {
      unfreeze = '<div class="callout"><p>Lift the freeze only if the conversation is over and you did not read out a code.</p>' +
        '<div class="row2"><button type="button" class="btn danger" data-act="unfreeze">Lift it</button>' +
        '<button type="button" class="btn ghost" data-act="arm-off">Keep it</button></div></div>';
    }
    return demoBar() + '<section class="view"><button type="button" class="back" data-act="go" data-to="home">Home</button>' +
      '<div class="freeze-hero"><p class="kicker">Freeze</p><h1>' + (frozen ? 'Card frozen' : 'Freeze the card') + '</h1>' +
      '<p class="lead">' + (frozen
        ? 'New transfers and payments will not go through. The balance stays. This is a pause, not a punishment.'
        : 'The red button stops new payments immediately. Your money stays on the card. After that, pick what already happened.') + '</p></div>' +
      (frozen ? '' : '<button type="button" class="panic-cta" data-act="freeze">Freeze the card</button>') +
      share + unfreeze +
      '<h2>What already happened?</h2><p class="lead">Pick one. You get a short checklist, not a lecture.</p><div class="choices">' + choices + '</div>' +
      '<div class="stack"><button type="button" class="btn" data-act="crisis">Hard to think — open the chat</button>' +
      (frozen ? '<button type="button" class="btn ghost" data-act="arm-on">Lift the freeze</button>' : '') +
      '</div></section>';
  }

  function viewSteps() {
    const branch = D.branches.find(function (item) { return item.id === state.branch; }) || D.branches[0];
    const steps = branch.steps.map(function (step, index) {
      const key = branch.id + ':' + index;
      const on = !!state.checks[key];
      return '<label class="checkrow"><input type="checkbox" data-act="tick" data-key="' + key + '"' + (on ? ' checked' : '') + '><span>' + esc(step) + '</span></label>';
    }).join('');
    let done = 0;
    branch.steps.forEach(function (_, index) {
      if (state.checks[branch.id + ':' + index]) done += 1;
    });
    return demoBar() + '<section class="view"><button type="button" class="back" data-act="go" data-to="panic">Back to the button</button>' +
      '<p class="kicker">One step at a time</p><h1>' + esc(branch.title) + '</h1>' +
      '<p class="lead">Checking the boxes is optional. The list is there so you do not have to hold the plan in your head.</p>' +
      '<div class="tickhead"><span id="tickcount">' + done + ' of ' + branch.steps.length + '</span><div class="ticktrack"><i id="tickbar" style="width:' + (branch.steps.length ? (100 * done / branch.steps.length) : 0) + '%"></i></div></div>' +
      steps +
      '<div class="stack"><button type="button" class="btn" data-act="lesson" data-lesson="' + esc(branch.lesson) + '">30-second lesson</button>' +
      '<button type="button" class="btn ghost" data-act="crisis">Open the crisis chat</button>' +
      '<button type="button" class="btn ghost" data-act="settle">The danger has passed</button></div></section>';
  }

  function viewCrisis() {
    const blocks = state.crisis.map(function (msg, index) {
      if (msg.role === 'user') return '<div class="bubble user">' + esc(msg.text) + '</div>';
      const node = D.crisis[msg.node] || D.crisis.start;
      const last = index === state.crisis.length - 1;
      const replies = last ? node.replies.map(function (reply) {
        return '<button type="button" class="choice" data-act="crisis-go" data-label="' + esc(reply.label) + '" data-go="' + esc(reply.go) + '" data-node="' + esc(reply.node || '') + '" data-lesson="' + esc(reply.lesson || '') + '">' + esc(reply.label) + '</button>';
      }).join('') : '';
      return '<article class="verdict caution"><p>' + esc(node.text) + '</p>' + (replies ? '<div class="choices">' + replies + '</div>' : '') + '</article>';
    }).join('');
    return demoBar() + '<section class="view"><button type="button" class="back" data-act="go" data-to="panic">Back to the steps</button>' +
      '<p class="kicker">Crisis chat</p><h1>No lecture</h1>' +
      '<p class="lead">The replies are written in advance for common forks. This is not a live operator, and the text is not sent to the bank.</p>' +
      blocks +
      '<button type="button" class="btn ghost" data-act="crisis-reset">Start the conversation again</button></section>';
  }

  function viewLesson() {
    const lesson = D.lessonOf(state.lessonId);
    return demoBar() + '<section class="view"><button type="button" class="back" data-act="lesson-back">Back</button>' +
      '<p class="kicker">30 seconds, not a course</p><h1>' + esc(lesson.title) + '</h1>' +
      '<div class="timer" aria-hidden="true"><span></span></div>' +
      '<p class="lead">' + esc(lesson.lead) + '</p>' +
      list(lesson.points) +
      '<p class="fine-in">That is enough. People in the interviews would not have opened a separate lessons tab.</p>' +
      '<button type="button" class="btn" data-act="lesson-back">Got it</button></section>';
  }

  function meter(level) {
    const amount = { calm: 0.22, watch: 0.55, high: 0.78, frozen: 1 }[level] || 0.22;
    const c = 289;
    const dash = (amount * c).toFixed(1);
    return '<div class="meter ' + level + '"><svg viewBox="0 0 120 120" aria-hidden="true">' +
      '<circle cx="60" cy="60" r="46" class="track"></circle>' +
      '<circle cx="60" cy="60" r="46" class="value" stroke-dasharray="' + dash + ' ' + c + '"></circle>' +
      '</svg><div class="meter-label">' + esc(({ calm: 'calm', watch: 'unsure', high: 'risk', frozen: 'paused' })[level]) + '</div></div>';
  }

  function eventList(who, emptyExample) {
    const items = state.events.filter(function (item) { return item.who === who; });
    if (!items.length) {
      return '<article class="event example"><p class="when">example, not an event</p><h2>' + esc(emptyExample.title) + '</h2><p>' + esc(emptyExample.detail) + '</p></article>';
    }
    return items.map(function (item) {
      return '<article class="event"><p class="when">' + esc(when(item.ts)) + '</p><h2>' + esc(item.title) + '</h2><p>' + esc(item.detail) + '</p></article>';
    }).join('');
  }

  function viewParentDash() {
    const level = dial();
    const copy = {
      calm: ['Calm', 'There is no open signal. Masha’s purchases will not appear here. That is on purpose.'],
      watch: ['A doubt', 'Masha checked something suspicious. The text she pasted stays hidden.'],
      high: ['High risk', 'There was a dangerous situation. This prototype does not move money.'],
      frozen: ['Card frozen', 'Masha stopped payments. This is protection. There is no button here to take the card because of a signal.']
    }[level];
    const gate = state.familyOn ? '' : '<div class="callout">Masha turned new signals off. Older lines below stay if they were already there. Purchases stay hidden either way.</div>';
    return demoBar() + '<section class="view"><p class="kicker">You are Anna, Masha’s mom</p><h1>' + esc(copy[0]) + '</h1>' +
      '<p class="lead">' + esc(copy[1]) + '</p>' + meter(level) + gate +
      '<div class="hidden-box"><p class="section-label">Hidden on purpose</p><p>Balance, purchase feed, who Masha writes to, and the text of the check.</p></div>' +
      '<p class="section-label">Signals</p>' +
      eventList('teen', { title: 'A risky transfer was stopped', detail: 'The line will look like this if Masha stops a dangerous transfer. The amount and the shop will not be here.' }) +
      '<div class="stack"><button type="button" class="btn" data-act="go" data-to="guide">What to say to her</button>' +
      '<button type="button" class="btn ghost" data-act="go" data-to="check">Check your own message</button>' +
      '<button type="button" class="btn ghost" data-act="go" data-to="plan">Subscription ' + esc(D.price.family) + '</button></div></section>';
  }

  function viewGuide() {
    return demoBar() + '<section class="view"><button type="button" class="back" data-act="go" data-to="family">Back to the overview</button>' +
      '<p class="kicker">No interrogation</p><h1>What to say to Masha</h1>' +
      '<p class="lead">In the interviews, teenagers stayed quiet because they were afraid of losing the card. The line below does not do that.</p>' +
      '<blockquote class="scriptbox">' + esc(D.parentScript) + '</blockquote>' +
      '<button type="button" class="btn" data-act="copy">Copy the line</button></section>';
  }

  function viewTeenPrivacy() {
    return demoBar() + '<section class="view"><p class="kicker">Family circuit</p><h1>Mom sees the risk, not the purchases</h1>' +
      '<p class="lead">After 14, parents lose the transaction feed. Shield does not give that feed back.</p>' +
      '<div class="split"><div><h2>Visible</h2>' + list(['the risk level', 'that the card is frozen, if you chose to say so', 'that a transfer was stopped, without the amount']) + '</div>' +
      '<div><h2>Not visible</h2>' + list(['the balance', 'purchases and recipients', 'chats', 'the text you check']) + '</div></div>' +
      '<button type="button" class="btn' + (state.familyOn ? '' : ' ghost') + '" data-act="toggle-family">' +
        (state.familyOn ? 'Signals to mom are on' : 'Signals to mom are off') + '</button>' +
      '<p class="fine-in">The basic check and the red button work without this. The bank pays for them. The family circuit is ' + esc(D.price.family) + ', paid by a parent. This prototype does not charge anyone.</p>' +
      '<button type="button" class="btn ghost" data-act="go" data-to="plan">Who pays for what</button></section>';
  }

  function viewAdultCare() {
    const items = eventList('adult', {
      title: 'A call to mom asking for a code',
      detail: 'If family protection is on, a signal appears here without her purchases and without the text of the call.'
    });
    return demoBar() + '<section class="view"><p class="kicker">Family</p><h1>Free for you. Optional for mom.</h1>' +
      '<p class="lead">You do not pay for your own check and freeze. In the interviews people called that the bank’s job. They were willing to pay to cover a mom or a grandparent.</p>' +
      '<button type="button" class="btn' + (state.adultCare ? '' : ' ghost') + '" data-act="toggle-care">' +
        (state.adultCare ? 'Mom’s protection is on' : 'Turn on mom’s protection') + '</button>' +
      '<p class="fine-in">' + esc(D.price.care) + '. Payment does not go through in the prototype. Gleb’s mom does not see his purchases, and Gleb does not see hers.</p>' +
      '<p class="section-label">Signals mom would have seen</p>' + items +
      '</section>';
  }

  function viewFamily() {
    if (state.role === 'parent') return viewParentDash();
    if (state.role === 'adult') return viewAdultCare();
    return viewTeenPrivacy();
  }

  function viewPlan() {
    if (state.role === 'parent') {
      return demoBar() + '<section class="view"><button type="button" class="back" data-act="go" data-to="family">Back to the overview</button>' +
        '<p class="kicker">Shield+</p><h1>' + esc(D.price.family) + '</h1>' +
        '<p class="lead">Parents in the interviews called this a fair price for knowing the risk without becoming a warden.</p>' +
        '<h2>Included</h2>' + list(['a signal that the child had a risk', 'that the card was frozen, if the child chose to say so', 'a line for talking without a punishment']) +
        '<h2>Not included</h2>' + list(['the purchase feed', 'the child’s balance', 'chat texts', 'the right to close the card as a punishment']) +
        '<div class="callout">Nothing is charged here. The family circuit is already open.</div></section>';
    }
    if (state.role === 'adult') {
      return demoBar() + '<section class="view"><button type="button" class="back" data-act="go" data-to="family">Back to family</button>' +
        '<p class="kicker">Two layers</p><h1>0 RUB for yourself</h1>' +
        '<p class="lead">The message check and the red button come with the bank. Protecting older relatives is separate, ' + esc(D.price.care) + '.</p>' +
        '<button type="button" class="btn" data-act="toggle-care">' + (state.adultCare ? 'Turn mom’s protection off' : 'Turn mom’s protection on') + '</button></section>';
    }
    return demoBar() + '<section class="view"><button type="button" class="back" data-act="go" data-to="family">Back</button>' +
      '<p class="kicker">Money</p><h1>You are not charged for protection</h1>' +
      '<p class="lead">The bank pays for the basic layer: stopping a transfer is cheaper than sorting it out later. A parent can add the family circuit for ' + esc(D.price.family) + '.</p>' +
      '<button type="button" class="btn" data-act="open-parent">Open mom’s view</button></section>';
  }

  function viewMore() {
    return demoBar() + '<section class="view"><p class="kicker">Account</p><h1>Shield+</h1>' +
      '<p class="lead">A course prototype of in-bank protection for customers aged 14–25. This is not a bank and not a live anti-fraud system.</p>' +
      '<h2>What you can press</h2>' + list([
        'Check: paste text, a link, or pick a screenshot.',
        'Red button: the card freezes, then short steps and a chat.',
        'Mom’s screen: the risk is there, the purchases are not.'
      ]) +
      '<h2>Left out on purpose</h2>' + list([
        'Shield does not read chats in the background.',
        'The text of a check is not sent to a server.',
        'Answers are written in advance from interview schemes, not a live model.',
        'No money is transferred.'
      ]) +
      '<h2>Team</h2><p>Daria Mikhailova, Ekaterina Sviridenko, Sofya Minenko, Victoria Naryzhnaya, Ekaterina Prokofeva, Daria Shilova.</p>' +
      '<p class="fine-in">Product Management course. Early customers in the work are families with teenagers 14–17. Ages 18–25 come later and pay to cover relatives, not for basic protection.</p>' +
      '<button type="button" class="btn ghost" data-act="reset">Reset</button></section>';
  }

  function viewFor(screen) {
    if (screen === 'home') return viewHome();
    if (screen === 'check') return viewCheck();
    if (screen === 'pay') return viewPay();
    if (screen === 'panic') return viewPanic();
    if (screen === 'steps') return viewSteps();
    if (screen === 'crisis') return viewCrisis();
    if (screen === 'lesson') return viewLesson();
    if (screen === 'family') return viewFamily();
    if (screen === 'guide') return viewGuide();
    if (screen === 'plan') return viewPlan();
    if (screen === 'more') return viewMore();
    return viewHome();
  }

  function navItems() {
    if (state.role === 'parent') {
      return [
        ['family', 'Masha', 'home'],
        ['guide', 'What to say', 'chat'],
        ['plan', 'Price', 'card'],
        ['more', 'More', 'more']
      ];
    }
    return [
      ['home', 'Home', 'home'],
      ['check', 'Check', 'search'],
      ['panic', 'Freeze', 'stop'],
      ['family', state.role === 'adult' ? 'Family' : 'Mom', 'people'],
      ['more', 'More', 'more']
    ];
  }

  function icon(name) {
    if (name === 'home') return svg('<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z"/>');
    if (name === 'search') return svg('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-3.6-3.6"/>');
    if (name === 'people') return svg('<path d="M16 19.5v-.8a2.7 2.7 0 0 0-2.7-2.7H7.2A2.7 2.7 0 0 0 4.5 18.7v.8"/><circle cx="10.2" cy="8.2" r="2.6"/><path d="M19.5 19.5v-.7a2.6 2.6 0 0 0-2-2.5"/><path d="M15.2 5.7a2.6 2.6 0 0 1 0 5"/>');
    if (name === 'chat') return svg('<path d="M6 16.2 5 19.5l3.2-.9A7.5 7.5 0 1 0 6 16.2z"/>');
    if (name === 'card') return svg('<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="M3.5 10h17"/>');
    if (name === 'stop') return svg('<path d="M12 8v5"/><path d="M12 16.2h.01"/>');
    return svg('<circle cx="7" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="17" cy="12" r="1" fill="currentColor"/>');
  }

  function navOn(id) {
    if (id === 'panic') return ['panic', 'steps', 'crisis'].indexOf(state.screen) !== -1;
    if (id === 'family' && state.role === 'parent' && state.screen === 'family') return true;
    return state.screen === id;
  }

  function renderNav() {
    return navItems().map(function (item) {
      const id = item[0];
      const panic = id === 'panic';
      const on = navOn(id);
      const cls = (panic ? 'sos' : '') + (on ? ' on' : '') + (panic && isFrozen() ? ' frozen' : '');
      const act = 'go';
      return '<button type="button" class="' + cls + '" data-act="' + act + '" data-to="' + id + '" aria-current="' + (on ? 'page' : 'false') + '">' +
        icon(item[2]) + '<span>' + esc(item[1]) + '</span></button>';
    }).join('');
  }

  function paintStatus() {
    const dot = document.getElementById('status-dot');
    if (!dot) return;
    const frozen = state.role === 'adult' ? state.frozenAdult : state.frozenTeen;
    dot.className = frozen ? 'dot on' : 'dot';
    dot.title = frozen ? 'Card frozen' : 'Card is active';
  }

  function paintTicks() {
    if (state.screen !== 'steps') return;
    const branch = D.branches.find(function (item) { return item.id === state.branch; });
    if (!branch) return;
    let done = 0;
    branch.steps.forEach(function (_, index) {
      if (state.checks[branch.id + ':' + index]) done += 1;
    });
    const label = document.getElementById('tickcount');
    const bar = document.getElementById('tickbar');
    if (label) label.textContent = done + ' of ' + branch.steps.length;
    if (bar) bar.style.width = (branch.steps.length ? (100 * done / branch.steps.length) : 0) + '%';
  }

  function render() {
    if (state.screen === 'crisis' && !state.crisis.length) {
      state.crisis.push({ role: 'bot', node: 'start' });
    }
    save();
    const prev = render.prev || { screen: null, n: -1, typing: false };
    let screen = state.screen;
    if (state.role === 'parent' && ['home', 'pay', 'panic', 'steps', 'crisis'].indexOf(screen) !== -1) screen = 'family';
    app.innerHTML = viewFor(screen);
    nav.innerHTML = renderNav();
    nav.className = 'nav' + (state.role === 'parent' ? ' parent-nav' : '');
    paintAccount();
    const changed = prev.screen !== state.screen;
    const grew = state.thread.length !== prev.n || state.typing !== prev.typing;
    render.prev = { screen: state.screen, n: state.thread.length, typing: state.typing };
    if (state.screen === 'check' && (changed || grew)) {
      const nodes = app.querySelectorAll('.bubble, .verdict, .typing');
      const last = nodes[nodes.length - 1];
      if (last) {
        const overflow = last.getBoundingClientRect().bottom - (app.getBoundingClientRect().bottom - 12);
        if (overflow > 0) app.scrollTop += overflow;
      }
    } else if (changed) {
      app.scrollTop = 0;
    }
  }

  function onClick(event) {
    const el = event.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'go') go(el.dataset.to);
    else if (act === 'freeze') freezeNow();
    else if (act === 'open-pay') {
      if (state.role === 'parent') state.role = 'teen';
      state.payStep = 1;
      go('pay');
    } else if (act === 'open-check') {
      if (state.role === 'parent') state.role = 'teen';
      go('check');
    } else if (act === 'open-panic') freezeNow();
    else if (act === 'open-parent') {
      state.role = 'parent';
      go('family');
    } else if (act === 'ask') ask(el.dataset.query || '', el.dataset.preset || '');
    else if (act === 'lesson') openLesson(el.dataset.lesson);
    else if (act === 'lesson-back') go(state.lessonBack || 'home');
    else if (act === 'crisis') openCrisis();
    else if (act === 'crisis-reset') {
      state.crisis = [{ role: 'bot', node: 'start' }];
      go('crisis');
    } else if (act === 'crisis-go') crisisReply(el.dataset.label || '', el.dataset.go || '', el.dataset.node || '', el.dataset.lesson || '');
    else if (act === 'branch') {
      state.branch = el.dataset.branch || 'oncall';
      go('steps');
    } else if (act === 'notify') {
      const box = el.closest('.verdict');
      const holder = box ? box.querySelector('.notify') : null;
      notifyCheck(holder ? holder.getAttribute('data-preset') : '', holder ? holder.getAttribute('data-query') : '');
    } else if (act === 'share-freeze') shareFreeze();
    else if (act === 'arm-on') {
      state.armUnfreeze = true;
      render();
    } else if (act === 'arm-off') {
      state.armUnfreeze = false;
      render();
    } else if (act === 'unfreeze') unfreeze();
    else if (act === 'settle') {
      state.settled = true;
      render();
      toast('The risk level for mom was cleared');
    } else if (act === 'pay-submit') {
      if (isFrozen()) {
        toast('The card is frozen — the transfer will not go out');
        return;
      }
      const box = document.getElementById('oncall');
      state.onCall = !box || box.checked;
      stopPayment();
    } else if (act === 'pay-cancel') {
      state.payStep = 1;
      toast('The transfer did not go out');
      go('home');
    } else if (act === 'pay-insist') {
      state.payStep = 3;
      go('pay');
    } else if (act === 'pay-reset') {
      state.payStep = 1;
      go('pay');
    } else if (act === 'toggle-family') {
      state.familyOn = !state.familyOn;
      render();
      toast(state.familyOn ? 'Signals to mom are on' : 'New signals to mom are off');
    } else if (act === 'toggle-care') {
      state.adultCare = !state.adultCare;
      render();
      toast(state.adultCare ? 'Mom’s protection is on' : 'Mom’s protection is off');
    } else if (act === 'copy') copyScript();
    else if (act === 'reset') resetDemo();
  }

  function bind() {
    if (bound) return;
    bound = true;
    document.body.addEventListener('click', onClick);
    document.body.addEventListener('change', function (event) {
      const target = event.target;
      if (target.matches('[data-act="role-select"]')) {
        state.role = target.value;
        go(state.screen);
      } else if (target.matches('[data-act="tick"]')) {
        state.checks[target.dataset.key] = target.checked;
        save();
        paintTicks();
      }
    });
    document.body.addEventListener('submit', function (event) {
      const form = event.target.closest('[data-act="ask-form"]');
      if (!form) return;
      event.preventDefault();
      const field = form.querySelector('#q');
      ask(field ? field.value : '', '');
    });
    document.body.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' && !event.shiftKey && event.target.id === 'q') {
        event.preventDefault();
        ask(event.target.value, '');
      }
    });
    window.addEventListener('hashchange', function () {
      const hash = location.hash.replace('#', '');
      if (screens.indexOf(hash) === -1) return;
      state.screen = hash;
      normalize();
      render();
    });
  }

  function tick() {
    const clock = document.getElementById('clock');
    if (!clock) return;
    clock.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date());
  }

  function init() {
    if (!D || !app || !nav) {
      if (app) app.textContent = 'The prototype could not be opened.';
      return;
    }
    state = load();
    const params = new URLSearchParams(location.search);
    const asRole = params.get('as');
    if (asRole === 'teen' || asRole === 'adult' || asRole === 'parent') state.role = asRole;
    const hash = location.hash.replace('#', '');
    if (screens.indexOf(hash) !== -1) state.screen = hash;
    normalize();
    bind();
    tick();
    setInterval(tick, 30000);
    render();
    const demo = params.get('demo');
    if (demo && D.byId(demo)) ask('', demo);
  }

  init();
})();
