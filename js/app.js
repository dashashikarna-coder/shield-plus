'use strict';

(function () {
  const D = window.ShieldData;
  const KEY = 'nova-bank-shield-v1';
  const screens = ['home', 'payments', 'cards', 'security', 'profile', 'check', 'result', 'emergency', 'recovery', 'lessons', 'lesson', 'family', 'support'];

  const customer = {
    name: 'Alex Morgan',
    balance: '₽ 48,520.80',
    pan: '4412',
    expiry: '12/28'
  };

  const transactions = [
    { name: 'Coffee House', meta: 'Today, 08:40', amount: '−₽ 350', dir: 'out' },
    { name: 'Marketplace', meta: 'Yesterday', amount: '−₽ 1,290', dir: 'out' },
    { name: 'Salary', meta: '1 Dec', amount: '+₽ 45,000', dir: 'in' },
    { name: 'Mobile payment', meta: '28 Nov', amount: '−₽ 450', dir: 'out' }
  ];

  const lessons = [
    { id: 'safe', title: 'What is a “safe account” scam?', takeaway: 'A bank does not ask you to move money to keep it safe.', body: 'If a caller says your money must be moved to a safe account, the account is theirs. Hang up. Open the bank yourself. Do not use the number they dictate.' },
    { id: 'sms', title: 'Why you never share an SMS code', takeaway: 'The code approves a payment or a login. It is not a delivery confirmation.', body: 'A courier, a clinic, and a marketplace do not need the code from your bank. Read it to nobody. If you already did, freeze the card in this app.' },
    { id: 'fake', title: 'How to recognize a fake bank message', takeaway: 'Open the bank from its icon. Do not follow a link in the message.', body: 'A block, a fine, or a “confirm your account” line is there to make you hurry. The real bank is the app you already have. A familiar word in a link is not the bank.' },
    { id: 'market', title: 'How marketplace scams work', takeaway: 'Pay inside the marketplace. A chat link is not the checkout.', body: 'A cheaper delivery and “another buyer is waiting” are pressure. The name of a shop in the link does not make the site that shop. Do not enter a card on a page someone sent.' },
    { id: 'rush', title: 'What to do when someone creates urgency', takeaway: 'Urgency is the tool. Stopping is the response.', body: 'A timer, a threat, or “do it while I am on the line” is meant to skip your judgment. Put the phone down. Use I’m being scammed if you cannot think it through.' },
    { id: 'pay', title: 'How to verify a payment request', takeaway: 'Check the purpose before you confirm. A strange purpose is a reason to stop.', body: 'Look at who is paid and why. If the purpose is a safe account, a fine, or a code you were told to send, do not confirm. Contact the bank from this app, not from the call.' }
  ];

  const samples = [
    'Your card is blocked. Transfer the money to a safe account and send the verification code.',
    'https://avito-pay-delivery.ru/order/1842',
    '+7 999 000 00 00 calling from bank security'
  ];

  let state = load();
  state.detail = false;

  const app = document.getElementById('app');
  const nav = document.getElementById('nav');
  const modal = document.getElementById('modal');
  const toastEl = document.getElementById('toast');
  let toastTimer = 0;

  function load() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) || '{}');
      return {
        screen: 'home',
        hideBalance: !!saved.hideBalance,
        frozen: !!saved.frozen,
        recovery: saved.recovery || {},
        familyOn: saved.familyOn !== false,
        familyPush: saved.familyPush !== false,
        activity: saved.activity || [
          { title: 'Suspicious marketplace link', meta: 'Reviewed' },
          { title: 'Unknown phone number', meta: 'Checked' },
          { title: 'Payment request', meta: 'No action taken' }
        ],
        mode: 'message',
        draft: '',
        preview: '',
        result: null,
        lessonId: lessons[0].id,
        payNote: '',
        modal: ''
      };
    } catch (err) {
      return { screen: 'home', hideBalance: false, frozen: false, recovery: {}, familyOn: true, familyPush: true, activity: [], mode: 'message', draft: '', preview: '', result: null, lessonId: lessons[0].id, payNote: '', modal: '' };
    }
  }

  function save() {
    const keep = {
      hideBalance: state.hideBalance,
      frozen: state.frozen,
      recovery: state.recovery,
      familyOn: state.familyOn,
      familyPush: state.familyPush,
      activity: state.activity.slice(0, 8)
    };
    sessionStorage.setItem(KEY, JSON.stringify(keep));
  }

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function svg(body) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
  }

  function icon(name) {
    if (name === 'home') return svg('<path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z"/>');
    if (name === 'pay') return svg('<path d="M4 7h16v10H4z"/><path d="M4 11h16"/><path d="M8 15h4"/>');
    if (name === 'card') return svg('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18"/>');
    if (name === 'shield') return svg('<path d="M12 3 5 6v6c0 4.2 2.8 7.2 7 8.5 4.2-1.3 7-4.3 7-8.5V6z"/>');
    if (name === 'user') return svg('<circle cx="12" cy="8" r="3"/><path d="M5 19c1.4-3 3.8-4.5 7-4.5S17.6 16 19 19"/>');
    if (name === 'bell') return svg('<path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6"/><path d="M10 18a2 2 0 0 0 4 0"/>');
    if (name === 'eye') return svg('<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>');
    if (name === 'transfer') return svg('<path d="M7 7h11l-3-3"/><path d="M17 17H6l3 3"/>');
    if (name === 'plus') return svg('<path d="M12 6v12M6 12h12"/>');
    if (name === 'gear') return svg('<circle cx="12" cy="12" r="3"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>');
    return svg('<circle cx="12" cy="12" r="8"/>');
  }

  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  function go(screen) {
    state.screen = screen;
    state.payNote = '';
    const target = '#' + screen;
    if (location.hash !== target) history.pushState({ screen: screen }, '', target);
    render();
  }

  function greeting() {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }

  function bankbar(subtitle) {
    return '<header class="bankbar"><div class="brand"><div class="mark">N</div><div><b>NOVA BANK</b><span>' + esc(subtitle || greeting()) + '</span></div></div>' +
      '<button type="button" class="iconbtn" data-act="go" data-to="support" aria-label="Notifications">' + icon('bell') + '</button></header>';
  }

  function cardFace() {
    return '<section class="bankcard' + (state.frozen ? ' frozen' : '') + '">' +
      '<div class="meta"><span>NOVA BANK</span><span>' + (state.frozen ? 'Frozen' : 'Active') + '</span></div>' +
      '<div class="pan">•••• •••• •••• ' + customer.pan + '</div>' +
      '<div class="meta"><span>' + customer.name.toUpperCase() + '</span><span>' + customer.expiry + '</span></div>' +
      '</section>';
  }

  function txRow(item) {
    return '<div class="tx"><span class="dotico">' + icon('pay') + '</span><span><b>' + esc(item.name) + '</b><small>' + esc(item.meta) + '</small></span><span class="' + item.dir + '">' + esc(item.amount) + '</span></div>';
  }

  function viewHome() {
    const shown = state.hideBalance ? '••••••' : customer.balance;
    return bankbar(customer.name) +
      '<section class="balance-card"><div class="balance-top"><span class="eyebrow">Total balance</span>' +
      '<button type="button" class="iconbtn" data-act="toggle-balance" aria-label="Show or hide balance">' + icon('eye') + '</button></div>' +
      '<p class="amount">' + esc(shown) + '</p></section>' +
      cardFace() +
      '<div class="shortcuts">' +
        '<button type="button" data-act="go" data-to="payments">' + icon('transfer') + 'Transfer</button>' +
        '<button type="button" data-act="go" data-to="payments">' + icon('pay') + 'Pay</button>' +
        '<button type="button" data-act="topup">' + icon('plus') + 'Top up</button>' +
        '<button type="button" data-act="go" data-to="cards">' + icon('gear') + 'Card settings</button>' +
      '</div>' +
      '<button type="button" class="shield-entry" data-act="go" data-to="security"><b>Shield+ Protection</b><span>Check suspicious messages, links, or payment requests before you act.</span><i>Open Security Center</i></button>' +
      '<h2>Recent transactions</h2>' +
      transactions.map(txRow).join('');
  }

  function viewPayments() {
    return bankbar('Payments') +
      '<h1>Payments</h1><p class="lead">Move money inside NOVA BANK. This demo does not send a payment.</p>' +
      '<label class="eyebrow" for="to">To</label><input class="field" id="to" placeholder="Name or phone" style="margin:6px 0 10px">' +
      '<label class="eyebrow" for="sum">Amount</label><input class="field" id="sum" inputmode="decimal" placeholder="₽ 0" style="margin:6px 0 10px">' +
      (state.frozen ? '<div class="callout">The card is frozen. Payments stay closed until you unfreeze it.</div>' : '') +
      (state.payNote ? '<div class="callout">' + esc(state.payNote) + '</div>' : '') +
      '<button type="button" class="btn block" data-act="pay-demo"' + (state.frozen ? ' disabled' : '') + '>Continue</button>' +
      '<h2>Recent</h2>' + transactions.map(txRow).join('');
  }

  function viewCards() {
    return bankbar('Cards') +
      '<h1>Cards</h1>' +
      cardFace() +
      '<p class="lead">Status: <b>' + (state.frozen ? 'Frozen' : 'Active') + '</b>. The same status is used in Security.</p>' +
      '<div class="stack">' +
        '<button type="button" class="btn' + (state.frozen ? '' : ' ghost') + '" data-act="ask-freeze">' + (state.frozen ? 'Unfreeze card' : 'Freeze card') + '</button>' +
        '<button type="button" class="btn ghost" data-act="go" data-to="security">Shield+ Protection</button>' +
      '</div>' +
      '<h2>Card information</h2><div class="panel" style="padding:12px"><p>NOVA debit · •••• ' + customer.pan + '</p><p class="note">Fictional card. Nothing here is a real account.</p></div>';
  }

  function viewSecurity() {
    return bankbar('Security Center') +
      '<p class="kicker">Shield+ Protection</p>' +
      '<h1>Security Center</h1>' +
      '<p class="lead">Your built-in assistant for safer payments and online interactions. It is part of NOVA BANK, not a separate app.</p>' +
      '<div class="status"><span class="shield">' + icon('shield') + '</span><div><b>' + (state.frozen ? 'Card is frozen' : 'Protection is active') + '</b><p class="lead" style="margin:4px 0 0">Shield+ helps you identify suspicious links, messages, and payment requests. The check and the emergency freeze are included with the bank.</p></div></div>' +
      '<div class="stack">' +
        '<button type="button" class="choice" data-act="open-check" data-mode="message"><span class="dotico">' + icon('shield') + '</span><span><b>Check a message</b><small>Upload a screenshot or paste a suspicious message.</small></span></button>' +
        '<button type="button" class="choice" data-act="open-check" data-mode="link"><span class="dotico">' + icon('pay') + '</span><span><b>Check a link</b><small>Find out whether a website may be unsafe.</small></span></button>' +
        '<button type="button" class="choice" data-act="open-check" data-mode="number"><span class="dotico">' + icon('bell') + '</span><span><b>Check a number</b><small>Review a suspicious caller or sender.</small></span></button>' +
      '</div>' +
      '<button type="button" class="sos" data-act="go" data-to="emergency">I’M BEING SCAMMED</button>' +
      '<h2>Recent checks</h2>' +
      state.activity.map(function (item) {
        return '<div class="alert-row"><span class="dotico">' + icon('shield') + '</span><span><b>' + esc(item.title) + '</b><small>' + esc(item.meta) + '</small></span></div>';
      }).join('') +
      '<div class="stack">' +
        '<button type="button" class="btn ghost" data-act="go" data-to="lessons">Learn in 30 seconds</button>' +
        '<button type="button" class="btn ghost" data-act="go" data-to="family">Family Circuit</button>' +
      '</div>';
  }

  function viewCheck() {
    const modes = [['message', 'Message'], ['link', 'Link'], ['number', 'Number'], ['shot', 'Screenshot']];
    const chips = samples.map(function (line) {
      return '<button type="button" class="btn ghost" data-act="use-sample" data-text="' + esc(line) + '">' + esc(line.slice(0, 42)) + (line.length > 42 ? '…' : '') + '</button>';
    }).join('');
    let field = '';
    if (state.mode === 'link') {
      field = '<input class="field" id="draft" placeholder="https://example.com" value="' + esc(state.draft) + '">';
    } else if (state.mode === 'number') {
      field = '<input class="field" id="draft" inputmode="tel" placeholder="+1 000 000 0000" value="' + esc(state.draft) + '">';
    } else if (state.mode === 'shot') {
      field = '<label class="btn ghost block" style="display:block;text-align:center">Choose an image<input id="file" type="file" accept="image/*" hidden></label>' +
        (state.preview ? '<div class="preview"><img alt="Selected screenshot" src="' + state.preview + '"><button type="button" data-act="clear-shot">Remove</button></div>' : '') +
        '<textarea id="draft" rows="3" placeholder="Optional: type the words visible in the screenshot">' + esc(state.draft) + '</textarea>';
    } else {
      field = '<textarea id="draft" rows="5" placeholder="Paste the suspicious message here...">' + esc(state.draft) + '</textarea>';
    }
    return bankbar('Shield+') +
      '<button type="button" class="back" data-act="go" data-to="security">Security Center</button>' +
      '<h1>Check before you trust</h1>' +
      '<p class="lead">Send a suspicious message, link, or phone number. Shield+ will explain the warning signs. This demo does not call a live model, and the text stays in the browser.</p>' +
      '<div class="modes">' + modes.map(function (item) {
        return '<button type="button" class="' + (state.mode === item[0] ? 'on' : '') + '" data-act="mode" data-mode="' + item[0] + '">' + item[1] + '</button>';
      }).join('') + '</div>' +
      field +
      '<div class="stack" style="margin-top:10px"><button type="button" class="btn block soft" data-act="analyze">Analyze</button></div>' +
      '<h2>Try a demo</h2><div class="stack">' + chips + '</div>';
  }

  function riskCopy(level) {
    if (level === 'stop') {
      return {
        badge: 'HIGH RISK',
        cls: 'stop',
        title: 'This message may be a scam',
        action: 'Do not click the link or transfer money. Contact the bank through this app.'
      };
    }
    if (level === 'caution') {
      return {
        badge: 'NEEDS REVIEW',
        cls: 'caution',
        title: 'We could not confirm whether this is safe',
        action: 'Contact the organization through its official channel. Do not share personal information until you do.'
      };
    }
    return {
      badge: 'LOW RISK',
      cls: 'ok',
      title: 'No obvious fraud indicators found',
      action: 'Shield+ did not identify strong warning signs in this demo analysis. This does not guarantee that the message is safe.'
    };
  }

  function viewResult() {
    const item = state.result;
    if (!item) return viewSecurity();
    const tone = riskCopy(item.level);
    return bankbar('Shield+') +
      '<button type="button" class="back" data-act="go" data-to="security">Security Center</button>' +
      '<article class="result ' + tone.cls + '">' +
        '<span class="badge ' + tone.cls + '">' + tone.badge + '</span>' +
        '<h1 style="margin-top:10px">' + esc(tone.title) + '</h1>' +
        '<p class="lead">' + esc(item.title) + '</p>' +
        '<h2>Warning signs</h2><ul class="clean">' + (item.why || []).map(function (line) { return '<li>' + esc(line) + '</li>'; }).join('') + '</ul>' +
        '<h2>Recommended next step</h2><p>' + esc(tone.action) + '</p>' +
        (state.detail ? '<h2>Detailed explanation</h2><ul class="clean">' + (item.steps || []).map(function (line) { return '<li>' + esc(line) + '</li>'; }).join('') + '</ul>' : '') +
      '</article>' +
      '<div class="stack">' +
        '<button type="button" class="btn block" data-act="go" data-to="emergency">Protect my account</button>' +
        '<button type="button" class="btn ghost" data-act="toggle-detail">' + (state.detail ? 'Hide detailed explanation' : 'View detailed explanation') + '</button>' +
        '<button type="button" class="btn ghost" data-act="go" data-to="security">Back to Security Center</button>' +
      '</div>';
  }

  function viewEmergency() {
    return bankbar('Security Center') +
      '<button type="button" class="back" data-act="go" data-to="security">Security Center</button>' +
      '<h1>Stop. You can still protect yourself.</h1>' +
      '<p class="lead">Do not transfer money or share verification codes. Secure the account in this app first. This freeze is a demo. No real card is blocked.</p>' +
      '<div class="panel" style="padding:12px">' +
        '<p><b>1. Stop the transfer</b></p><p class="lead">Do not approve any new payments or share SMS codes.</p>' +
        '<p><b>2. Freeze your card</b></p><p class="lead">Status now: ' + (state.frozen ? 'Frozen' : 'Active') + '.</p>' +
        '<button type="button" class="btn block" data-act="ask-freeze">' + (state.frozen ? 'Card is frozen' : 'Freeze my card') + '</button>' +
        '<p style="margin-top:12px"><b>3. Review recent activity</b></p>' +
        '<button type="button" class="btn ghost block" data-act="go" data-to="home">Review recent transactions</button>' +
        '<p style="margin-top:12px"><b>4. Contact the bank</b></p>' +
        '<button type="button" class="btn ghost block" data-act="go" data-to="support">Contact bank support</button>' +
        '<p style="margin-top:12px"><b>5. Already sent money?</b></p>' +
        '<button type="button" class="btn ghost block" data-act="go" data-to="recovery">I already transferred money</button>' +
      '</div>';
  }

  function viewRecovery() {
    const steps = [
      'Freeze the card if the card details may be compromised.',
      'Contact the bank through this app, not through a number from the call.',
      'Report the suspicious transaction.',
      'Do not keep talking to the suspected scammer.',
      'Save screenshots and the details you still have.'
    ];
    const rows = steps.map(function (step, index) {
      const on = !!state.recovery[index];
      return '<label class="checkrow"><input type="checkbox" data-act="tick" data-key="' + index + '"' + (on ? ' checked' : '') + '><span>' + esc(step) + '</span></label>';
    }).join('');
    let done = 0;
    steps.forEach(function (_, index) { if (state.recovery[index]) done += 1; });
    return bankbar('Security Center') +
      '<button type="button" class="back" data-act="go" data-to="emergency">Emergency</button>' +
      '<h1>If money already left</h1>' +
      '<p class="lead">' + done + ' of ' + steps.length + ' done. This list is the recovery path. The demo cannot recall a real transfer.</p>' +
      rows +
      '<div class="stack"><button type="button" class="btn block" data-act="go" data-to="support">Contact bank support</button></div>';
  }

  function viewLessons() {
    return bankbar('Shield+') +
      '<button type="button" class="back" data-act="go" data-to="security">Security Center</button>' +
      '<h1>Learn in 30 seconds</h1>' +
      '<p class="lead">Short notes tied to real situations. Not a course.</p>' +
      lessons.map(function (lesson) {
        return '<button type="button" class="lesson" data-act="open-lesson" data-lesson="' + lesson.id + '"><span class="dotico">' + icon('shield') + '</span><span><b>' + esc(lesson.title) + '</b><small>' + esc(lesson.takeaway) + '</small></span></button>';
      }).join('');
  }

  function viewLesson() {
    const lesson = lessons.filter(function (item) { return item.id === state.lessonId; })[0] || lessons[0];
    return bankbar('Shield+') +
      '<button type="button" class="back" data-act="go" data-to="lessons">All lessons</button>' +
      '<p class="kicker">30 seconds</p><h1>' + esc(lesson.title) + '</h1>' +
      '<p class="lead">' + esc(lesson.body) + '</p>' +
      '<div class="callout">' + esc(lesson.takeaway) + '</div>' +
      '<button type="button" class="btn block" data-act="go" data-to="security">Back to Security Center</button>';
  }

  function viewFamily() {
    return bankbar('Security Center') +
      '<button type="button" class="back" data-act="go" data-to="security">Security Center</button>' +
      '<p class="kicker">Optional</p><h1>Family Circuit</h1>' +
      '<p class="lead">Help your family stay safer online without exposing every transaction. This is separate from the free protection the bank includes.</p>' +
      '<div class="status"><span class="shield">' + icon('user') + '</span><div><b>' + (state.familyOn ? 'Protection status: Active' : 'Protection status: Off') + '</b><p class="lead" style="margin:4px 0 0">Linked in this demo: Jordan Morgan, 16. Alerts describe risk. They do not list purchases.</p></div></div>' +
      '<h2>Risk alert</h2>' +
      '<div class="alert-row"><span class="dotico">' + icon('shield') + '</span><span><b>Suspicious payment request</b><small>A family member recently met a suspicious payment request. Shield+ recommends the safety checklist. No merchant, amount, or message text is included.</small></span></div>' +
      '<h2>What a parent does not see</h2>' +
      '<ul class="clean"><li>The full transaction history</li><li>Merchants and amounts</li><li>The account balance</li><li>Private messages</li></ul>' +
      '<label class="switchline"><input type="checkbox" data-act="family" ' + (state.familyOn ? 'checked' : '') + '> Family Circuit in this demo</label>' +
      '<label class="switchline"><input type="checkbox" data-act="push" ' + (state.familyPush ? 'checked' : '') + '> Risk notifications</label>' +
      '<p class="note">Family Circuit is the optional paid layer in the brief (250 RUB/month for parents of 14–17). This demo does not charge anyone.</p>';
  }

  function viewSupport() {
    return bankbar('Support') +
      '<button type="button" class="back" data-act="go" data-to="security">Security Center</button>' +
      '<h1>Contact the bank</h1>' +
      '<p class="lead">Use the bank inside this app. Do not call a number that a message or a caller just gave you.</p>' +
      '<div class="panel" style="padding:12px"><p><b>NOVA BANK support</b></p><p class="lead">In-app only. This demo does not place a call and is not connected to a real bank.</p></div>' +
      '<div class="stack"><button type="button" class="btn block" data-act="support-demo">Open in-app support</button></div>';
  }

  function viewProfile() {
    return bankbar('Profile') +
      '<h1>' + esc(customer.name) + '</h1>' +
      '<p class="lead">NOVA BANK customer · demo id NV-20481</p>' +
      '<div class="panel" style="padding:12px"><p>Shield+ is included in Security. Family Circuit is optional.</p><p class="note">Fictional customer. No real bank, card, or fraud service is connected.</p></div>' +
      '<div class="stack">' +
        '<button type="button" class="btn ghost" data-act="go" data-to="cards">Card settings</button>' +
        '<button type="button" class="btn ghost" data-act="reset">Reset demo</button>' +
      '</div>';
  }

  function viewFor(screen) {
    if (screen === 'payments') return viewPayments();
    if (screen === 'cards') return viewCards();
    if (screen === 'security') return viewSecurity();
    if (screen === 'profile') return viewProfile();
    if (screen === 'check') return viewCheck();
    if (screen === 'result') return viewResult();
    if (screen === 'emergency') return viewEmergency();
    if (screen === 'recovery') return viewRecovery();
    if (screen === 'lessons') return viewLessons();
    if (screen === 'lesson') return viewLesson();
    if (screen === 'family') return viewFamily();
    if (screen === 'support') return viewSupport();
    return viewHome();
  }

  function navItems() {
    return [
      ['home', 'Home', 'home'],
      ['payments', 'Payments', 'pay'],
      ['cards', 'Cards', 'card'],
      ['security', 'Security', 'shield'],
      ['profile', 'Profile', 'user']
    ];
  }

  function navOn(id) {
    if (id === 'security') return ['security', 'check', 'result', 'emergency', 'recovery', 'lessons', 'lesson', 'family', 'support'].indexOf(state.screen) !== -1;
    return state.screen === id;
  }

  function renderNav() {
    nav.innerHTML = navItems().map(function (item) {
      const on = navOn(item[0]);
      return '<button type="button" class="' + (on ? 'on' : '') + '" data-act="go" data-to="' + item[0] + '" aria-current="' + (on ? 'page' : 'false') + '">' + icon(item[2]) + '<span>' + item[1] + '</span></button>';
    }).join('');
  }

  function renderModal() {
    if (!state.modal) {
      modal.innerHTML = '';
      return;
    }
    const freezing = state.modal === 'freeze';
    modal.innerHTML = '<div class="modal"><div class="sheet" role="dialog" aria-modal="true">' +
      '<h2>' + (freezing ? 'Freeze this card?' : 'Unfreeze this card?') + '</h2>' +
      '<p class="lead">' + (freezing
        ? 'This is a demo action. No real card will be blocked. In the prototype, the card status becomes Frozen in Cards and in Security.'
        : 'The demo freeze will be lifted. No real card is involved.') + '</p>' +
      '<div class="stack"><button type="button" class="btn block" data-act="confirm-modal">' + (freezing ? 'Freeze my card' : 'Unfreeze') + '</button>' +
      '<button type="button" class="btn ghost" data-act="close-modal">Cancel</button></div></div></div>';
  }

  function render() {
    save();
    app.innerHTML = viewFor(state.screen);
    renderNav();
    renderModal();
    app.scrollTop = 0;
  }

  function readDraft() {
    const field = document.getElementById('draft');
    if (field) state.draft = field.value;
  }

  function analyze() {
    // Demo logic only. This is a local keyword script, not a fraud model and not an API.
    readDraft();
    let text = (state.draft || '').trim();
    if (state.mode === 'shot' && state.preview && !text) {
      state.result = {
        level: 'caution',
        title: 'The screenshot is on this page only',
        why: [
          'This demo does not read pixels in an image and does not upload the file.',
          'Type the words from the screenshot, then analyze again.',
          'A picture alone is not treated as proof that a message is safe.'
        ],
        steps: ['Paste the text from the image.', 'Do not enter a card on a page you were sent.', 'Use I’m being scammed if someone is rushing you.']
      };
    } else if (!text) {
      toast('Paste a message, a link, or a number');
      return;
    } else if (D && D.match) {
      state.result = D.match(text);
    } else {
      state.result = { level: 'caution', title: 'Demo check unavailable', why: ['The demo rules did not load.'], steps: ['Reload the page.'] };
    }
    const tone = riskCopy(state.result.level);
    state.detail = false;
    state.activity.unshift({ title: text ? text.slice(0, 42) : 'Screenshot', meta: tone.badge });
    go('result');
  }

  function onClick(event) {
    const el = event.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'go') go(el.dataset.to);
    else if (act === 'toggle-balance') {
      state.hideBalance = !state.hideBalance;
      render();
    } else if (act === 'topup') toast('Top up is not available in this demo');
    else if (act === 'pay-demo') {
      state.payNote = 'No payment was sent. NOVA BANK in this prototype is not connected to a payment network.';
      render();
    } else if (act === 'open-check') {
      state.mode = el.dataset.mode || 'message';
      state.draft = '';
      go('check');
    } else if (act === 'mode') {
      readDraft();
      state.mode = el.dataset.mode;
      render();
    } else if (act === 'use-sample') {
      state.mode = 'message';
      state.draft = el.dataset.text || '';
      const field = document.getElementById('draft');
      if (field) field.value = state.draft;
      analyze();
    } else if (act === 'analyze') analyze();
    else if (act === 'clear-shot') {
      state.preview = '';
      render();
    } else if (act === 'ask-freeze') {
      state.modal = state.frozen ? 'unfreeze' : 'freeze';
      renderModal();
    } else if (act === 'close-modal') {
      state.modal = '';
      renderModal();
    } else if (act === 'confirm-modal') {
      state.frozen = state.modal === 'freeze';
      state.modal = '';
      toast(state.frozen ? 'Card frozen in this demo' : 'Freeze lifted in this demo');
      render();
    } else if (act === 'toggle-detail') {
      state.detail = !state.detail;
      render();
    } else if (act === 'open-lesson') {
      state.lessonId = el.dataset.lesson || 'safe';
      go('lesson');
    } else if (act === 'family') {
      state.familyOn = el.checked;
      save();
    } else if (act === 'push') {
      state.familyPush = el.checked;
      save();
    } else if (act === 'support-demo') toast('No call was placed. Support stays inside this demo.');
    else if (act === 'reset') {
      sessionStorage.removeItem(KEY);
      state = load();
      go('home');
      toast('Demo reset');
    }
  }

  function onChange(event) {
    const el = event.target;
    if (el.dataset.act === 'tick') {
      state.recovery[el.dataset.key] = el.checked;
      save();
      const label = app.querySelector('.lead');
      if (label && state.screen === 'recovery') {
        let done = 0;
        Object.keys(state.recovery).forEach(function (key) { if (state.recovery[key]) done += 1; });
        label.textContent = done + ' of 5 done. This list is the recovery path. The demo cannot recall a real transfer.';
      }
    } else if (el.dataset.act === 'family') {
      state.familyOn = el.checked;
      save();
      render();
    } else if (el.dataset.act === 'push') {
      state.familyPush = el.checked;
      save();
    } else if (el.id === 'file' && el.files && el.files[0]) {
      const reader = new FileReader();
      reader.onload = function () {
        state.preview = String(reader.result || '');
        render();
      };
      reader.readAsDataURL(el.files[0]);
    }
  }

  document.body.addEventListener('click', onClick);
  document.body.addEventListener('change', onChange);
  function fromHash() {
    const hash = location.hash.replace('#', '');
    state.screen = screens.indexOf(hash) === -1 ? 'home' : hash;
    render();
  }

  window.addEventListener('hashchange', fromHash);
  window.addEventListener('popstate', fromHash);

  const hash = location.hash.replace('#', '');
  if (screens.indexOf(hash) !== -1) state.screen = hash;
  render();
})();
