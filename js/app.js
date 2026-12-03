'use strict';

(function () {
  const D = window.ShieldData;
  const KEY = 'shield-plus-mvp-v1';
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
    const time = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(date);
    const today = new Date().toDateString() === date.toDateString();
    if (today) return 'сегодня, ' + time;
    return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(date) + ', ' + time;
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
      toast('Вставь текст или выбери пример');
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
    toast('Заморозка снята');
    go('home');
  }

  function shareFreeze() {
    const who = actor();
    if (who === 'teen' && !state.familyOn) {
      toast('Семейный контур выключен');
      return;
    }
    if (who === 'adult' && !state.adultCare) {
      toast('Сначала включи защиту близких');
      return;
    }
    if (who === 'teen' && state.freezeShared) {
      toast('Маме уже отправлено');
      return;
    }
    if (who === 'adult' && state.freezeSharedAdult) {
      toast('Сигнал уже сохранён');
      return;
    }
    if (who === 'teen') state.freezeShared = true;
    else state.freezeSharedAdult = true;
    addEvent({
      who: who,
      level: 'stop',
      title: who === 'adult' ? 'Глеб заморозил карту и сам сообщил о риске' : 'Карта заморожена. Маша сама сообщила о риске',
      detail: 'Баланс, покупки и переписка скрыты.',
      kind: 'freeze',
      ref: 'freeze-' + who
    });
    toast(who === 'adult' ? 'Сигнал для мамы Глеба сохранён в «Близких»' : 'Маме ушла одна строка, без покупок');
    render();
  }

  function notifyCheck(presetId, query) {
    const item = presetId ? (D.byId(presetId) || D.match(query)) : D.match(query);
    if (!item || item.level === 'ok') return;
    if (!canNotify()) {
      toast(state.role === 'adult' ? 'Включи защиту близких — это отдельная подписка' : 'Включи семейный контур');
      return;
    }
    const who = actor();
    const ref = refOf(item, query);
    if (alreadySent(ref, who)) {
      toast('Такой сигнал уже отправлен');
      return;
    }
    addEvent({
      who: who,
      level: item.level === 'stop' ? 'stop' : 'caution',
      title: item.parentSignal,
      detail: 'Текст сообщения скрыт.',
      kind: 'check',
      ref: ref
    });
    toast(who === 'adult' ? 'Сигнал для мамы Глеба сохранён в «Близких»' : 'Маме ушёл только уровень риска');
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
        title: 'Остановлен перевод во время давления',
        detail: 'Сумма и получатель скрыты. Деньги не ушли.',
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
    toast('Демо сброшено');
  }

  function copyScript() {
    const text = D.parentScript;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast('Фраза скопирована');
      }).catch(function () {
        toast('Выдели фразу и скопируй её');
      });
      return;
    }
    toast('Выдели фразу и скопируй её');
  }

  function demoBar() {
    const roles = [['teen', 'Маша, 16'], ['adult', 'Глеб, 22'], ['parent', 'Анна, мама']];
    return '<div class="demo-bar"><span class="tag">демо</span><label class="sr" for="role">Кто в приложении</label><select id="role" data-act="role-select">' +
      roles.map(function (item) {
        return '<option value="' + item[0] + '"' + (state.role === item[0] ? ' selected' : '') + '>' + item[1] + '</option>';
      }).join('') +
      '</select></div>';
  }

  function svg(body) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
  }

  function cardBlock() {
    const person = D.people[state.role] || D.people.teen;
    const frozen = isFrozen();
    return '<section class="bankcard' + (frozen ? ' is-frozen' : '') + '">' +
      '<div class="bankcard-top"><span>' + esc(person.card) + '</span><span class="wordmark">Щит</span></div>' +
      '<div class="balance">' + esc(person.balance) + '</div>' +
      '<div class="bankcard-foot">' + (frozen ? 'Операции заморожены' : 'Базовая защита включена · бесплатно') + '</div>' +
      '</section>';
  }

  function list(items) {
    return '<ul class="clean">' + items.map(function (item) { return '<li>' + esc(item) + '</li>'; }).join('') + '</ul>';
  }

  function viewHome() {
    const person = D.people[state.role];
    const frozen = isFrozen();
    const lead = state.role === 'adult'
      ? 'Проверка и красная кнопка бесплатные: это слой банка. Подписка нужна только если хочешь предупреждать маму.'
      : 'Можно проверить ссылку или звонок здесь. Не обязательно писать друзьям и не обязательно сразу рассказывать маме.';
    return demoBar() + '<section class="view home">' +
      '<p class="kicker">Щит рядом</p>' +
      '<h1>' + (frozen ? 'Карта на паузе' : 'Привет, ' + esc(person.name)) + '</h1>' +
      '<p class="lead">' + lead + '</p>' +
      cardBlock() +
      '<button type="button" class="situation" data-act="open-pay">' +
        '<span class="sit-kicker">Разобрать ситуацию</span>' +
        '<span class="sit-title">Звонят и просят перевести деньги на «безопасный счёт»</span>' +
        '<span class="sit-more">Открыть перевод и увидеть, где он остановится</span>' +
      '</button>' +
      '<div class="row2">' +
        '<button type="button" class="btn block" data-act="go" data-to="check">Проверить сообщение</button>' +
        '<button type="button" class="btn block ghost" data-act="go" data-to="family">' + (state.role === 'adult' ? 'Близкие' : 'Что видит мама') + '</button>' +
      '</div>' +
      '<button type="button" class="panic-cta" data-act="freeze">Меня обманывают</button>' +
      '<p class="fine-in">Кнопка сразу замораживает карту. Это не жалоба и не разговор с оператором.</p>' +
      '</section>';
  }

  function shareBox(item, query) {
    if (item.level === 'ok' || state.role === 'parent') {
      return state.role === 'parent'
        ? '<div class="sharebox"><p>Это проверка для тебя. Маше ничего не отправляется: у неё своя кнопка и свой экран.</p></div>'
        : '';
    }
    const who = actor();
    const sent = alreadySent(refOf(item, query), who);
    if (state.role === 'teen' && !state.familyOn) {
      return '<div class="sharebox"><p>Семейный контур выключен. Мама не узнает об этой проверке.</p>' +
        '<button type="button" class="btn small ghost" data-act="go" data-to="family">Настроить, что видит мама</button></div>';
    }
    if (state.role === 'adult' && !state.adultCare) {
      return '<div class="sharebox"><p>Сигнал маме входит в защиту близких, ' + esc(D.price.care) + '. Базовая проверка для тебя и так бесплатная.</p>' +
        '<button type="button" class="btn small ghost" data-act="go" data-to="plan">Посмотреть подписку</button></div>';
    }
    if (sent) {
      return '<div class="sharebox"><p>Сигнал уже ушёл одной строкой: «' + esc(item.parentSignal) + '». Текст сообщения не приложен.</p></div>';
    }
    const whoSees = state.role === 'adult' ? 'Мама Глеба увидит' : 'Мама увидит';
    return '<div class="sharebox"><p>' + whoSees + ' только это: «' + esc(item.parentSignal) + '». Вставленный текст, баланс и покупки не уйдут.</p>' +
      '<button type="button" class="btn small" data-act="notify" data-preset="' + esc(item.id && query ? '' : '') + '" data-query="' + esc(query) + '" data-preset-id="' + esc(item.presetUsed || '') + '">Отправить сигнал</button></div>';
  }

  function verdictCard(msg) {
    const item = resolve(msg);
    const label = item.level === 'stop' ? 'Похоже на обман' : (item.level === 'caution' ? 'Лучше остановиться' : 'Явной схемы нет');
    const preset = msg.presetId || '';
    let actions = '';
    if (item.level !== 'ok' && !isFrozen()) {
      actions += '<button type="button" class="btn danger" data-act="freeze">Заморозить карту</button>';
    }
    actions += '<button type="button" class="btn ghost" data-act="lesson" data-lesson="' + esc(item.lessonId || item.id) + '">Урок на 30 секунд</button>';
    if (item.id === 'safe-account') {
      actions += '<button type="button" class="btn ghost" data-act="open-pay">Показать на переводе</button>';
    }
    if (item.level !== 'ok') {
      actions += '<button type="button" class="btn ghost" data-act="crisis">Тяжело думать — в чат</button>';
    }
    const note = item.note ? '<p class="note">Адрес: ' + esc(item.note) + '</p>' : '';
    const notify = '<div class="notify" data-query="' + esc(msg.query || '') + '" data-preset="' + esc(preset) + '"></div>';
    return '<article class="verdict ' + esc(item.level) + '">' +
      '<span class="badge">' + label + '</span>' +
      '<h2>' + esc(item.title) + '</h2>' +
      note +
      list(item.why) +
      '<p class="section-label">Что делать</p>' +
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
        '<span class="shot-go">Проверить скриншот</span></button>';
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
      '<div class="intro"><p class="kicker">Проверка</p><h1>Пришли то, что смутило</h1>' +
      '<p class="lead">Я не читаю чаты сам. Текст остаётся на этой странице и никуда не отправляется. Ответ выбирается по знакомым схемам.</p></div>';
    const shotBlock = state.thread.length ? '' :
      '<p class="section-label">Или пример скриншота</p><div class="shots">' + shots + '</div>';
    return demoBar() + '<section class="view check">' + empty +
      '<div class="thread">' + thread + '</div>' +
      shotBlock +
      '<p class="section-label">Готовые ситуации</p><div class="chips">' + chips + '</div>' +
      '<details class="hints"><summary>Что можно написать своими словами</summary><div class="chips">' + samples + '</div></details>' +
      '<form class="composer" data-act="ask-form" autocomplete="off">' +
        '<label class="sr" for="q">Текст сообщения, ссылка или номер</label>' +
        '<textarea id="q" rows="2" maxlength="600" placeholder="Вставь сообщение, ссылку или номер"' + (state.typing ? ' disabled' : '') + '></textarea>' +
        '<button class="send" type="submit" aria-label="Проверить"' + (state.typing ? ' disabled' : '') + '>→</button>' +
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
        notice = 'Защита близких выключена: маме Глеба сигнал не ушёл. Перевод всё равно остановлен.';
      } else if (state.role === 'teen' && !state.familyOn) {
        notice = 'Семейный контур выключен: маме ничего не ушло. Перевод всё равно остановлен.';
      } else if (shared) {
        notice = 'Близким ушла одна строка без суммы и без имени получателя.';
      } else {
        notice = 'Сигнал близким не отправлялся.';
      }
      if (state.payStep === 3) {
        return demoBar() + '<section class="view"><button type="button" class="back" data-act="pay-reset">Назад к переводу</button>' +
          '<p class="kicker">Если нажать всё равно</p><h1>В жизни деньги бы уже ушли</h1>' +
          '<p class="lead">В прототипе перевод наружу не отправляется. В банке на подтверждении после такого предупреждения вернуть деньги обычно трудно.</p>' +
          '<div class="stack"><button type="button" class="btn danger" data-act="freeze">Заморозить карту</button>' +
          '<button type="button" class="btn" data-act="pay-cancel">Не переводить</button></div></section>';
      }
      return demoBar() + '<section class="view"><p class="kicker">Щит остановил перевод</p><h1>Стоп. Это похоже на обман</h1>' +
        '<p class="lead">«Безопасный счёт» — частая схема. Деньги всё ещё на карте: ' + esc(person.balance) + '. ' +
        (state.onCall ? 'Пока идёт разговор, лучше не принимать решение о переводе.' : 'Даже без звонка такое назначение уже повод остановиться.') + '</p>' +
        '<div class="callout">' + esc(notice) + '</div>' +
        '<div class="stack"><button type="button" class="btn" data-act="pay-cancel">Не переводить</button>' +
        '<button type="button" class="btn danger" data-act="freeze">Заморозить карту</button>' +
        '<button type="button" class="btn ghost" data-act="pay-insist">Я всё равно хочу перевести</button></div></section>';
    }
    return demoBar() + '<section class="view"><button type="button" class="back" data-act="go" data-to="home">На главную</button>' +
      '<p class="kicker">Перевод</p><h1>18 400 ₽</h1>' +
      '<div class="call-banner">Неизвестный номер на линии. Звонок учебный.</div>' +
      '<dl class="pay">' +
        '<div><dt>Откуда</dt><dd>' + esc(person.card) + ' · ' + esc(person.balance) + '</dd></div>' +
        '<div><dt>Кому</dt><dd>Иван П. · вымышленный получатель</dd></div>' +
        '<div><dt>Назначение</dt><dd>Безопасный счёт</dd></div>' +
      '</dl>' +
      '<label class="switchline"><input type="checkbox" id="oncall" checked><span>Я сейчас говорю с этим человеком</span></label>' +
      (frozen
        ? '<p class="callout">Карта заморожена, кнопка перевода закрыта.</p><button type="button" class="btn" data-act="go" data-to="panic">К заморозке</button>'
        : '<p class="fine-in">Если семейный контур включён, при остановке уйдёт только факт риска. Сумму мама не увидит.</p><button type="button" class="btn danger block" data-act="pay-submit">Перевести</button>') +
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
        ? 'Можно предупредить маму Глеба одной строкой. Твои покупки она не увидит.'
        : 'Можно предупредить маму одной строкой: карта заморожена, был риск. Покупки и переписку она не увидит. Забрать карту из-за этого нельзя.') + '</p>' +
        '<button type="button" class="btn small" data-act="share-freeze">Сообщить</button></div>';
    } else if (frozen && shared) {
      share = '<div class="sharebox"><p>Сигнал уже ушёл. Повторно мы его не шлём.</p></div>';
    } else if (frozen && !allowShare) {
      share = '<div class="sharebox"><p>' + (who === 'adult'
        ? 'Защита близких выключена, поэтому маме сигнал не уйдёт.'
        : 'Семейный контур выключен, поэтому маме сигнал не уйдёт.') + '</p></div>';
    }
    const choices = D.branches.map(function (branch) {
      return '<button type="button" class="choice" data-act="branch" data-branch="' + branch.id + '"><b>' + esc(branch.title) + '</b></button>';
    }).join('');
    let unfreeze = '';
    if (state.armUnfreeze) {
      unfreeze = '<div class="callout"><p>Снимай заморозку, только если разговор закончен и ты не диктовал код.</p>' +
        '<div class="row2"><button type="button" class="btn danger" data-act="unfreeze">Снять</button>' +
        '<button type="button" class="btn ghost" data-act="arm-off">Оставить</button></div></div>';
    }
    return demoBar() + '<section class="view"><button type="button" class="back" data-act="go" data-to="home">На главную</button>' +
      '<div class="freeze-hero"><p class="kicker">Красная кнопка</p><h1>' + (frozen ? 'Карта заморожена' : 'Операции не остановлены') + '</h1>' +
      '<p class="lead">' + (frozen
        ? 'Новые переводы и оплаты не проходят. Баланс на месте. Это пауза, не наказание.'
        : 'Нажми кнопку ещё раз, если нужно остановить карту.') + '</p></div>' +
      (frozen ? '' : '<button type="button" class="panic-cta" data-act="freeze">Заморозить карту</button>') +
      share + unfreeze +
      '<h2>Что уже случилось?</h2><div class="choices">' + choices + '</div>' +
      '<div class="stack"><button type="button" class="btn" data-act="crisis">Тяжело собраться — открыть чат</button>' +
      (frozen ? '<button type="button" class="btn ghost" data-act="arm-on">Снять заморозку</button>' : '') +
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
    return demoBar() + '<section class="view"><button type="button" class="back" data-act="go" data-to="panic">К кнопке</button>' +
      '<p class="kicker">Дальше по порядку</p><h1>' + esc(branch.title) + '</h1>' +
      '<p class="lead">Отмечать необязательно. Список нужен, чтобы не решать всё в голове.</p>' +
      '<div class="tickhead"><span id="tickcount">' + done + ' из ' + branch.steps.length + '</span><div class="ticktrack"><i id="tickbar" style="width:' + (branch.steps.length ? (100 * done / branch.steps.length) : 0) + '%"></i></div></div>' +
      steps +
      '<div class="stack"><button type="button" class="btn" data-act="lesson" data-lesson="' + esc(branch.lesson) + '">Урок на 30 секунд</button>' +
      '<button type="button" class="btn ghost" data-act="crisis">Открыть кризис-чат</button>' +
      '<button type="button" class="btn ghost" data-act="settle">Опасность прошла</button></div></section>';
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
    return demoBar() + '<section class="view"><button type="button" class="back" data-act="go" data-to="panic">К шагам</button>' +
      '<p class="kicker">Кризис-чат</p><h1>Без нотаций</h1>' +
      '<p class="lead">Ответы заранее написаны под частые развилки. Это не живой оператор и не отправка текста в банк.</p>' +
      blocks +
      '<button type="button" class="btn ghost" data-act="crisis-reset">Начать разговор заново</button></section>';
  }

  function viewLesson() {
    const lesson = D.lessonOf(state.lessonId);
    return demoBar() + '<section class="view"><button type="button" class="back" data-act="lesson-back">Назад</button>' +
      '<p class="kicker">30 секунд, не курс</p><h1>' + esc(lesson.title) + '</h1>' +
      '<div class="timer" aria-hidden="true"><span></span></div>' +
      '<p class="lead">' + esc(lesson.lead) + '</p>' +
      list(lesson.points) +
      '<p class="fine-in">Этого достаточно. Отдельную вкладку с уроками люди из интервью не открывали бы.</p>' +
      '<button type="button" class="btn" data-act="lesson-back">Понятно</button></section>';
  }

  function meter(level) {
    const amount = { calm: 0.22, watch: 0.55, high: 0.78, frozen: 1 }[level] || 0.22;
    const c = 289;
    const dash = (amount * c).toFixed(1);
    return '<div class="meter ' + level + '"><svg viewBox="0 0 120 120" aria-hidden="true">' +
      '<circle cx="60" cy="60" r="46" class="track"></circle>' +
      '<circle cx="60" cy="60" r="46" class="value" stroke-dasharray="' + dash + ' ' + c + '"></circle>' +
      '</svg><div class="meter-label">' + esc(({ calm: 'тихо', watch: 'есть вопрос', high: 'риск', frozen: 'пауза' })[level]) + '</div></div>';
  }

  function eventList(who, emptyExample) {
    const items = state.events.filter(function (item) { return item.who === who; });
    if (!items.length) {
      return '<article class="event example"><p class="when">пример, не событие</p><h2>' + esc(emptyExample.title) + '</h2><p>' + esc(emptyExample.detail) + '</p></article>';
    }
    return items.map(function (item) {
      return '<article class="event"><p class="when">' + esc(when(item.ts)) + '</p><h2>' + esc(item.title) + '</h2><p>' + esc(item.detail) + '</p></article>';
    }).join('');
  }

  function viewParentDash() {
    const level = dial();
    const copy = {
      calm: ['Спокойно', 'Открытого сигнала нет. Покупки Маши здесь не появятся — так и задумано.'],
      watch: ['Есть сомнение', 'Маша проверяла что-то подозрительное. Текст, который она вставила, скрыт.'],
      high: ['Высокий риск', 'Была опасная ситуация. В прототипе деньги не списываются.'],
      frozen: ['Карта заморожена', 'Маша остановила операции. Это защита. Карту из-за сигнала забрать нельзя: такой кнопки здесь нет.']
    }[level];
    const gate = state.familyOn ? '' : '<div class="callout">Маша выключила новые сигналы. Старые строки ниже, если они были, остаются. Операции всё равно скрыты.</div>';
    return demoBar() + '<section class="view"><p class="kicker">Семейный контур</p><h1>' + esc(copy[0]) + '</h1>' +
      '<p class="lead">' + esc(copy[1]) + '</p>' + meter(level) + gate +
      '<div class="hidden-box"><p class="section-label">Специально не показано</p><p>Баланс, лента покупок, кому Маша пишет, текст проверки.</p></div>' +
      '<p class="section-label">Сигналы</p>' +
      eventList('teen', { title: 'Остановлен рискованный перевод', detail: 'Так будет выглядеть строка, если Маша остановит опасный перевод. Суммы и магазина здесь не будет.' }) +
      '<div class="stack"><button type="button" class="btn" data-act="go" data-to="guide">Что ей сказать</button>' +
      '<button type="button" class="btn ghost" data-act="go" data-to="check">Проверить своё сообщение</button>' +
      '<button type="button" class="btn ghost" data-act="go" data-to="plan">Подписка ' + esc(D.price.family) + '</button></div></section>';
  }

  function viewGuide() {
    return demoBar() + '<section class="view"><button type="button" class="back" data-act="go" data-to="family">К обзору</button>' +
      '<p class="kicker">Без допроса</p><h1>Что сказать Маше</h1>' +
      '<p class="lead">В интервью подростки молчали, потому что боялись лишиться карты. Фраза ниже этого не делает.</p>' +
      '<blockquote class="scriptbox">' + esc(D.parentScript) + '</blockquote>' +
      '<button type="button" class="btn" data-act="copy">Скопировать фразу</button></section>';
  }

  function viewTeenPrivacy() {
    return demoBar() + '<section class="view"><p class="kicker">Семейный контур</p><h1>Мама видит риск, не покупки</h1>' +
      '<p class="lead">После 14 лет родители теряют ленту операций. Щит не возвращает им эту ленту.</p>' +
      '<div class="split"><div><h2>Видно</h2>' + list(['уровень риска', 'что карта заморожена, если ты сам сообщил', 'факт остановленного перевода без суммы']) + '</div>' +
      '<div><h2>Не видно</h2>' + list(['баланс', 'покупки и получатели', 'переписки', 'текст, который ты проверяешь']) + '</div></div>' +
      '<button type="button" class="btn' + (state.familyOn ? '' : ' ghost') + '" data-act="toggle-family">' +
        (state.familyOn ? 'Сигналы маме включены' : 'Сигналы маме выключены') + '</button>' +
      '<p class="fine-in">Базовая проверка и красная кнопка работают и без этого. Их оплачивает банк. Семейный контур — ' + esc(D.price.family) + ', платит родитель. В прототипе деньги не списываются.</p>' +
      '<button type="button" class="btn ghost" data-act="go" data-to="plan">Кто за что платит</button></section>';
  }

  function viewAdultCare() {
    const items = eventList('adult', {
      title: 'Звонок маме с просьбой кода',
      detail: 'Если включить защиту близких, здесь появится сигнал без её покупок и без текста звонка.'
    });
    return demoBar() + '<section class="view"><p class="kicker">Близкие</p><h1>Тебе — бесплатно. Маме — по желанию</h1>' +
      '<p class="lead">Свою проверку и заморозку ты не покупаешь: в интервью это называли работой банка. Платить готовы были за маму или бабушку.</p>' +
      '<button type="button" class="btn' + (state.adultCare ? '' : ' ghost') + '" data-act="toggle-care">' +
        (state.adultCare ? 'Защита мамы в демо включена' : 'Включить защиту мамы в демо') + '</button>' +
      '<p class="fine-in">' + esc(D.price.care) + '. В прототипе оплата не проходит. Мама Глеба не видит его покупки, и Глеб не видит её покупки.</p>' +
      '<p class="section-label">Сигналы, которые увидела бы мама</p>' + items +
      '</section>';
  }

  function viewFamily() {
    if (state.role === 'parent') return viewParentDash();
    if (state.role === 'adult') return viewAdultCare();
    return viewTeenPrivacy();
  }

  function viewPlan() {
    if (state.role === 'parent') {
      return demoBar() + '<section class="view"><button type="button" class="back" data-act="go" data-to="family">К обзору</button>' +
        '<p class="kicker">Shield+</p><h1>' + esc(D.price.family) + '</h1>' +
        '<p class="lead">Столько родители в интервью называли нормальной ценой, чтобы знать о риске и не становиться надзирателем.</p>' +
        '<h2>Входит</h2>' + list(['сигнал, что у ребёнка был риск', 'факт заморозки, если ребёнок сам сообщил', 'подсказка, как поговорить без наказания']) +
        '<h2>Не входит</h2>' + list(['лента покупок', 'баланс ребёнка', 'тексты чатов', 'право закрыть карту в наказание']) +
        '<div class="callout">В прототипе подписка не списывается. Для демо контур уже можно смотреть.</div></section>';
    }
    if (state.role === 'adult') {
      return demoBar() + '<section class="view"><button type="button" class="back" data-act="go" data-to="family">К близким</button>' +
        '<p class="kicker">Два слоя</p><h1>0 ₽ за себя</h1>' +
        '<p class="lead">Проверка сообщения и красная кнопка входят в банк. Отдельно — защита старших, ' + esc(D.price.care) + '.</p>' +
        '<button type="button" class="btn" data-act="toggle-care">' + (state.adultCare ? 'Выключить демо-защиту мамы' : 'Включить демо-защиту мамы') + '</button></section>';
    }
    return demoBar() + '<section class="view"><button type="button" class="back" data-act="go" data-to="family">Назад</button>' +
      '<p class="kicker">Деньги</p><h1>С тебя за защиту не берут</h1>' +
      '<p class="lead">Базовый слой оплачивает банк: ему дешевле остановить перевод, чем разбирать его потом. Семейный контур за ' + esc(D.price.family) + ' может подключить родитель.</p>' +
      '<button type="button" class="btn" data-act="open-parent">Открыть глазами мамы</button></section>';
  }

  function viewMore() {
    return demoBar() + '<section class="view"><p class="kicker">О прототипе</p><h1>Shield+</h1>' +
      '<p class="lead">Учебный прототип защиты внутри банковского приложения для клиентов 14–25 лет. Это не банк и не боевой антифрод.</p>' +
      '<h2>Что можно нажать</h2>' + list([
        'Проверка: вставить текст, ссылку или выбрать скриншот.',
        'Красная кнопка: карта замирает, дальше короткие шаги и чат.',
        'Экран мамы: риск есть, покупок нет.'
      ]) +
      '<h2>Чего здесь нет специально</h2>' + list([
        'Щит не читает переписки в фоне.',
        'Текст проверки не уходит на сервер.',
        'Ответы заранее собраны по схемам из интервью, это не живая модель.',
        'Деньги никуда не переводятся.'
      ]) +
      '<h2>Команда</h2><p>Дарья Михайлова, Екатерина Свириденко, Софья Миненко, Виктория Нарыжная, Екатерина Прокофьева, Дарья Шилова.</p>' +
      '<p class="fine-in">Курс Product Management. Ранние клиенты в работе — семьи с подростками 14–17. 18–25 идут следом и платят не за базовую защиту, а за близких.</p>' +
      '<button type="button" class="btn ghost" data-act="reset">Сбросить демо</button></section>';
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
        ['family', 'Обзор', 'home'],
        ['guide', 'Поддержать', 'chat'],
        ['plan', 'Подписка', 'card'],
        ['more', 'Ещё', 'more']
      ];
    }
    return [
      ['home', 'Главная', 'home'],
      ['check', 'Проверка', 'search'],
      ['panic', 'Стоп', 'stop'],
      ['family', state.role === 'adult' ? 'Близкие' : 'Семья', 'people'],
      ['more', 'Ещё', 'more']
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
      const act = panic ? 'freeze' : 'go';
      return '<button type="button" class="' + cls + '" data-act="' + act + '" data-to="' + id + '" aria-current="' + (on ? 'page' : 'false') + '">' +
        icon(item[2]) + '<span>' + esc(item[1]) + '</span></button>';
    }).join('');
  }

  function paintStatus() {
    const dot = document.getElementById('status-dot');
    if (!dot) return;
    const frozen = state.role === 'adult' ? state.frozenAdult : state.frozenTeen;
    dot.className = frozen ? 'dot on' : 'dot';
    dot.title = frozen ? 'Карта заморожена' : 'Карта работает';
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
    if (label) label.textContent = done + ' из ' + branch.steps.length;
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
    nav.className = state.role === 'parent' ? 'parent-nav' : '';
    paintStatus();
    const changed = prev.screen !== state.screen;
    const grew = state.thread.length !== prev.n || state.typing !== prev.typing;
    render.prev = { screen: state.screen, n: state.thread.length, typing: state.typing };
    if (state.screen === 'check' && (changed || grew)) {
      const nodes = app.querySelectorAll('.bubble, .verdict, .typing');
      const last = nodes[nodes.length - 1];
      const composer = app.querySelector('.composer');
      if (last) {
        const reserve = (composer ? composer.offsetHeight : 0) + 12;
        const overflow = last.getBoundingClientRect().bottom - (app.getBoundingClientRect().bottom - reserve);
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
      toast('Уровень риска для мамы погашен');
    } else if (act === 'pay-submit') {
      if (isFrozen()) {
        toast('Карта заморожена — перевод не уйдёт');
        return;
      }
      const box = document.getElementById('oncall');
      state.onCall = !box || box.checked;
      stopPayment();
    } else if (act === 'pay-cancel') {
      state.payStep = 1;
      toast('Перевод не ушёл');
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
      toast(state.familyOn ? 'Сигналы маме включены' : 'Новые сигналы маме выключены');
    } else if (act === 'toggle-care') {
      state.adultCare = !state.adultCare;
      render();
      toast(state.adultCare ? 'Защита мамы включена в демо' : 'Защита мамы выключена');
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
    clock.textContent = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(new Date());
  }

  function init() {
    if (!D || !app || !nav) {
      if (app) app.textContent = 'Не удалось открыть прототип.';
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
