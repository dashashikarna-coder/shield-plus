'use strict';

(function () {
  function fold(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/ё/g, 'е')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const people = {
    teen: { name: 'Masha', age: '16', card: 'Youth card', balance: '4,280 RUB' },
    adult: { name: 'Gleb', age: '22', card: 'Personal', balance: '48,600 RUB' },
    parent: { name: 'Anna', child: 'Masha' }
  };

  const price = { family: '250 RUB/month', care: '300–500 RUB/month' };

  const parentScript = 'Masha, I can only see that there was a risk. I do not know what you bought, and I will not take the card away. If you want, we can sort it out together. If not, just know I am here.';

  const lessons = {
    'safe-account': {
      title: 'There is no safe account',
      lead: 'If someone asks you to move money in order to “save” it, the money goes to them.',
      points: [
        'The bank can stop a suspicious payment itself. It does not need a transfer to another account.',
        'You can hang up without explaining.',
        'Call back only on the number printed on the card, never the one they dictate.'
      ]
    },
    flowers: {
      title: 'An SMS code is not a flower delivery',
      lead: 'Flowers, a courier, and a “surprise” are often there so you read out a code while you are pleased or flustered.',
      points: [
        'The code confirms a transfer or a login, not a parcel.',
        'A bank, a courier, and a clinic never ask for that code.',
        'Do not forward the next SMS, even if they say the order will expire.'
      ]
    },
    avito: {
      title: 'Pay inside the marketplace',
      lead: 'A fake “delivery” page looks like a shop you know, but the address is different.',
      points: [
        'The word Avito in a link proves nothing. The domain has to be avito.ru.',
        'Do not enter a card on a page someone sent in a chat.',
        '“Another buyer is waiting” is there so you do not look at the address.'
      ]
    },
    'friend-loan': {
      title: 'Check a loan request with a real call',
      lead: 'A stranger in a familiar account writes the way a friend would. A voice on the usual number does not.',
      points: [
        'Call the number you already had, not a button in this chat.',
        'Do not send money if they cannot talk and they are rushing you.',
        'Warn a mutual friend if the account really was taken over.'
      ]
    },
    'block-link': {
      title: 'A link does not save an account',
      lead: 'The fear of a block is how they get you to open a fake site and hand over the login.',
      points: [
        'A bank does not verify you through a link in an SMS or a messenger.',
        'A familiar word in the address is not the bank’s website.',
        'Open the bank from the app icon, or type the address yourself.'
      ]
    },
    skins: {
      title: 'Too cheap, and they still want a code',
      lead: 'Skins, accounts, and a “private price” are often paid as a transfer to a stranger.',
      points: [
        'An official marketplace does not ask for a bank code.',
        'A price far below the market is a reason to stop, not to hurry.',
        'Do not install a program that is “needed to transfer the skin”.'
      ]
    },
    'code-pretext': {
      title: 'A code is not for an appointment',
      lead: 'A clinic, an intercom company, and a booking desk do not get access to money through an SMS.',
      points: [
        'A bank SMS code opens a payment or a login.',
        'You can hang up even if they sound official.',
        'If the code was already read out, freeze the card and call the number on the card.'
      ]
    },
    'courier-threat': {
      title: 'A threat is pressure, not a task',
      lead: 'Gosuslugi does not hire couriers by phone, and it does not threaten your family.',
      points: [
        '“Do this now or there will be problems” almost always leads to a transfer or a code.',
        'Real notices open in the app that is already on the phone, not from a link in a call.',
        'Do not go and “collect a parcel” because a stranger told you to.'
      ]
    },
    'fake-call': {
      title: 'The number on the screen proves nothing',
      lead: 'Caller ID can show “bank”. What matters is the request, not the number.',
      points: [
        'A code, a card, or an urgent transfer on a call is a reason to hang up.',
        'Security staff do not check you by asking for an SMS out loud.',
        'After that, call the number printed on the card.'
      ]
    },
    'official-ok': {
      title: 'This address looks official',
      lead: 'A bank website does not, by itself, ask for a code or tell you to move all your money.',
      points: [
        'Read the whole domain, not just a familiar word.',
        'If a call comes next and asks for a code, that is a different and dangerous step.',
        'A payment you doubt can simply stay unconfirmed.'
      ]
    },
    'odd-site': {
      title: 'Unfamiliar address',
      lead: 'A strange domain is not a place for a card, a code, or a passport.',
      points: [
        'Do not enter details, even if the page looks like a checkout.',
        'Open the service again yourself, from a bookmark or the app.',
        'If the card was already entered, freeze it and ask the bank for a new one.'
      ]
    },
    caution: {
      title: 'There is pressure, but not a full scheme',
      lead: 'Urgency, a code, or a link is already enough to send nothing.',
      points: [
        'Do not read out a code and do not transfer “before you change your mind”.',
        'If they are rushing you right now, the red button matters more than the analysis.',
        'You can paste the full message again afterwards.'
      ]
    },
    unknown: {
      title: 'No typical scheme in this text',
      lead: 'This is not a stamp that says “safe”. It only means these words do not match a known trick.',
      points: [
        'Still do not give anyone a code, a card, or an urgent transfer.',
        'If the conversation starts pushing, send the next line.',
        'A doubt by itself is a reason to wait.'
      ]
    },
    shame: {
      title: 'Shame is part of the scheme',
      lead: 'Staying quiet after a mistake usually costs more than the call to the bank.',
      points: [
        'People get caught at any age. That does not make them stupid.',
        'Family can be told only “there was a risk”, with no list of purchases.',
        'The bank needs one sentence: “I was talked into making a transfer.”'
      ]
    },
    card: {
      title: 'A strange site is no place for a card',
      lead: 'A card number and the three digits on the back, on someone else’s page, are a reason to reissue the card.',
      points: [
        'Do not type anything else on that page.',
        'A freeze blocks new payments while the bank issues a new card.',
        'Change passwords you typed on the same site.'
      ]
    },
    sent: {
      title: 'If the money has already gone',
      lead: 'The chance of stopping a transfer is higher when the bank hears immediately. A refund cannot be promised.',
      points: [
        'The freeze holds new payments.',
        'Call the bank: “I was talked into a transfer. Please stop the payment.”',
        'Hiding the transfer from the bank makes it harder to stop.'
      ]
    }
  };

  function lessonOf(id) {
    return lessons[id] || lessons.unknown;
  }

  const scenarios = [
    {
      id: 'flowers',
      chip: 'Bouquet and a code',
      sample: 'A courier has an anonymous bouquet. To receive the delivery, read out the code from the SMS.',
      patterns: [['букет'], ['bouquet'], ['flower'], ['цвет', 'код'], ['flowers', 'code']],
      level: 'stop',
      title: 'Stop. An SMS code is not a bouquet',
      why: [
        'The code confirms a transfer or a login, not a delivery.',
        'The trick uses a feeling: “there is a surprise, and it has to be now”.',
        'After a code like this, people often get into a bank or Gosuslugi account.'
      ],
      steps: [
        'Do not read the code out and do not forward the SMS.',
        'Hang up or close the chat.',
        'If the code already went out, freeze the card and call the number on it.'
      ],
      parentSignal: 'Someone asked for an SMS code, pretending it was a delivery',
      shot: {
        app: 'Messages',
        from: 'Flower delivery',
        lines: ['An anonymous bouquet is waiting.', 'Read out the SMS code so the courier can hand it over.']
      }
    },
    {
      id: 'skins',
      chip: 'Cheap skins',
      sample: 'Selling CS skins at half price. Pay by transfer to a card, then send the bank code, or the order expires.',
      patterns: [['скины'], ['скина'], ['скинов'], ['стим'], ['steam'], ['заказ сгорит'], ['skins'], ['skin']],
      level: 'stop',
      title: 'Stop. This sells nothing and takes the code',
      why: [
        'The price is far below normal, and the payment goes to a person, not the marketplace.',
        'A bank code is not needed to hand over a skin.',
        '“The order will expire” is there so you do not think.'
      ],
      steps: [
        'Do not transfer money and do not send the code.',
        'Do not download a program “for the trade”.',
        'If the card details are already on the page, freeze the card.'
      ],
      parentSignal: 'Suspicious game-item payment and a request for a code',
      shot: {
        app: 'Game chat',
        from: 'Skin seller',
        lines: ['I will give the knife for half the price.', 'Send it to the card plus the bank code, or it goes to someone else.']
      }
    },
    {
      id: 'avito',
      chip: 'Avito payment link',
      sample: 'The Avito seller says they can send the tablet cheaper, with no commission. Here is the delivery payment: https://avito-pay-delivery.ru/order/1842. Another buyer is waiting.',
      patterns: [['avito-pay'], ['avito', 'доставк'], ['авито', 'доставк'], ['без комиссии'], ['планшет'], ['avito', 'delivery'], ['tablet']],
      level: 'stop',
      title: 'Stop. This is not Avito checkout',
      why: [
        'Real payment stays on avito.ru, not on a site that only has the word Avito in the name.',
        'They want the card entered on a page sent in a chat.',
        '“Another buyer is waiting” is so you do not look at the link.'
      ],
      steps: [
        'Close the page and enter nothing.',
        'Message the seller only inside Avito.',
        'If the card or the code was already entered, freeze the card.'
      ],
      parentSignal: 'A payment link dressed up as a familiar marketplace',
      shot: {
        app: 'Messenger',
        from: 'Tablet seller',
        lines: ['I can do it without commission, through another service.', 'Here is the delivery link. Pay now.']
      }
    },
    {
      id: 'code-pretext',
      chip: 'Clinic or intercom',
      sample: 'Hello, this is the clinic. To confirm the doctor appointment, read out the code from the SMS.',
      patterns: [['поликлиник'], ['домофон'], ['интерком'], ['clinic'], ['запис', 'врач'], ['intercom'], ['appointment', 'code']],
      level: 'stop',
      title: 'Stop. A booking does not need a bank code',
      why: [
        'Neither a clinic nor an intercom technician gets paid through a bank code.',
        'An SMS code opens a transfer or someone else’s login.',
        'A polite voice and an “official” service do not change that.'
      ],
      steps: [
        'Hang up.',
        'Do not say the digits from the SMS.',
        'If you already did, freeze the card and call the bank on the number on the card.'
      ],
      parentSignal: 'Someone asked for a code while pretending to be a service'
    },
    {
      id: 'courier-threat',
      chip: 'Courier and a threat',
      sample: 'This is Gosuslugi. You need to go out urgently as a courier and collect a parcel, or there will be problems for you and your family.',
      patterns: [['будут проблемы'], ['курьер', 'госуслуг'], ['курьером'], ['gosuslugi', 'job'], ['there will be problems'], ['gosuslugi', 'courier']],
      level: 'stop',
      title: 'Stop. Gosuslugi does not threaten people by phone',
      why: [
        'The service does not hire couriers through threats.',
        'Fear for your family is how they stop you checking who is calling.',
        'Real notices open in the app that is already installed, not from a link in the call.'
      ],
      steps: [
        'Hang up and do not go anywhere because of this call.',
        'Open Gosuslugi yourself, from the icon on the phone.',
        'If you already followed a link and entered details, freeze the card.'
      ],
      parentSignal: 'A threatening call that demanded urgent action'
    },
    {
      id: 'safe-account',
      chip: 'Safe account',
      sample: 'This is the bank security service. Someone is charging your card. Urgently transfer all the money to a safe account. I will dictate the number. Do not hang up.',
      patterns: [['безопасн', 'счет'], ['safe', 'account'], ['служб', 'безопасност', 'счет'], ['служб', 'безопасност', 'перевод'], ['защитн', 'счет'], ['security service', 'transfer']],
      level: 'stop',
      title: 'Stop. There is no “safe account”',
      why: [
        'A bank does not save money by having you send it to a stranger.',
        '“Do not hang up” and “urgently” are pressure, not help.',
        'A number dictated on the call is not the bank’s account.'
      ],
      steps: [
        'Hang up. You do not need to explain.',
        'Do not transfer money and do not say the code.',
        'If the transfer already left, freeze the card and call the number on it.'
      ],
      parentSignal: 'This looks like the “safe account” scheme',
      shot: null
    },
    {
      id: 'block-link',
      chip: 'Account will be blocked',
      sample: 'Your account will be blocked in 15 minutes. Confirm your identity: https://alfa-id-secure.ru/login',
      patterns: [['заблок', 'счет'], ['подтвердите личность'], ['alfa-id'], ['15 минут'], ['15 minutes'], ['confirm your identity'], ['account will be blocked'], ['card', 'blocked'], ['confirm your account']],
      level: 'stop',
      title: 'Stop. This is not a message from the bank',
      why: [
        'A bank does not verify you through a link in a chat or an SMS.',
        'The address can contain a familiar word and still be someone else’s domain.',
        'Fear of a block is exactly what stops you checking the address.'
      ],
      steps: [
        'Do not open the link and do not enter anything.',
        'Check the bank from the app icon.',
        'If a login or a card was already entered, freeze the card and change the password.'
      ],
      parentSignal: 'A link that threatened to block the account',
      shot: {
        app: 'SMS',
        from: 'Bank-Alert',
        lines: ['Your account will be blocked in 15 minutes.', 'Confirm your identity through the link.']
      }
    },
    {
      id: 'friend-loan',
      chip: 'A friend asks for money',
      sample: 'Hey, it is me. Urgently send 3,000 to the card tonight. My phone died, I cannot call.',
      patterns: [['в долг'], ['телефон сел'], ['скинь', 'на карту'], ['займи'], ['borrow'], ['phone died'], ['send', 'card']],
      level: 'stop',
      title: 'Stop. A normal call first, not a transfer',
      why: [
        'A familiar account can be taken over. Text is easy to fake. A voice on the old number is not.',
        'Refusing to call and rushing you usually come together.',
        'A friend who really needs money can confirm it outside this chat.'
      ],
      steps: [
        'Do not send money from this chat.',
        'Call the number you already had.',
        'If they confirm the account is not theirs, warn mutual friends.'
      ],
      parentSignal: 'A chat asked for an urgent transfer in a friend’s name',
      shot: {
        app: 'Telegram',
        from: 'Alina',
        lines: ['It is me, my phone died.', 'Send 3,000 to the card tonight. I will pay you back.']
      }
    },
    {
      id: 'fake-call',
      chip: 'A call “from the bank”',
      sample: 'A call from a city number. They said they were bank security and asked for the SMS code to cancel a purchase.',
      patterns: [['код из смс'], ['код из sms'], ['продиктуйте код'], ['назвать код'], ['sms', 'code'], ['отменить покупку'], ['cancel a purchase'], ['cancel the purchase'], ['verification code']],
      level: 'stop',
      title: 'Stop. The bank does not ask for a code to cancel a purchase',
      why: [
        'An SMS code confirms a payment or a login. It does not cancel one.',
        'A city number and the label “bank” on the screen can be faked.',
        'A real cancellation happens in the app, or on the number on the card, after you call it yourself.'
      ],
      steps: [
        'Hang up.',
        'Do not say the digits, even if they are only “checking”.',
        'Open the app and look at the payments. If something is unfamiliar, freeze the card.'
      ],
      parentSignal: 'A call asked for the SMS code'
    },
    {
      id: 'official-ok',
      chip: 'Real bank website',
      sample: 'https://alfabank.ru',
      patterns: [],
      level: 'ok',
      title: 'This looks like an official address',
      why: [
        'The domain matches the real one, with no extra word and no swapped letters.',
        'By itself this is not a request for a code or an urgent transfer.',
        'If a call then asks for a code, paste that text. That is a different situation.'
      ],
      steps: [
        'The site is fine if you opened it yourself.',
        'Still never read an SMS code to anyone.',
        'A lookalike link is worth pasting here again.'
      ],
      parentSignal: 'Check of an official address',
      lessonId: 'official-ok'
    }
  ];

  scenarios.forEach(function (item) {
    item.lessonId = item.lessonId || item.id;
  });

  const officialHosts = {
    'alfabank.ru': true,
    'online.alfabank.ru': true,
    'sberbank.ru': true,
    'online.sberbank.ru': true,
    'tbank.ru': true,
    'tinkoff.ru': true,
    'vtb.ru': true,
    'online.vtb.ru': true,
    'gosuslugi.ru': true,
    'avito.ru': true,
    'ozon.ru': true,
    'wildberries.ru': true,
    'steampowered.com': true,
    'store.steampowered.com': true
  };

  function hosts(raw) {
    const text = String(raw || '').toLowerCase();
    const re = /(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:ru|com|net|org|su))\b/g;
    const found = [];
    let match;
    while ((match = re.exec(text))) found.push(match[1]);
    return found;
  }

  function isOfficial(host) {
    if (officialHosts[host]) return true;
    const names = Object.keys(officialHosts);
    for (let i = 0; i < names.length; i += 1) {
      if (host.length > names[i].length && host.endsWith('.' + names[i])) return true;
    }
    return false;
  }

  function lookalike(host) {
    if (isOfficial(host)) return { ok: true, host: host };
    if (host.indexOf('avito') !== -1) return { id: 'avito' };
    if (host.indexOf('gosuslugi') !== -1 || host.indexOf('gosuslug') !== -1) return { id: 'courier-threat' };
    if (host.indexOf('sber') !== -1 || host.indexOf('alfa') !== -1 || host.indexOf('tinkoff') !== -1 || host.indexOf('tbank') !== -1 || host.indexOf('vtb') !== -1) {
      return { id: 'block-link' };
    }
    if (host.indexOf('ozon') !== -1 || host.indexOf('wildberries') !== -1 || host.indexOf('steam') !== -1) {
      return { id: 'skins' };
    }
    return null;
  }

  function byId(id) {
    for (let i = 0; i < scenarios.length; i += 1) {
      if (scenarios[i].id === id) return scenarios[i];
    }
    return null;
  }

  function hits(text, groups) {
    return groups.some(function (group) {
      return group.every(function (token) {
        return text.indexOf(fold(token)) !== -1;
      });
    });
  }

  function synthetic(id, level, title, why, steps, parentSignal, note) {
    return {
      id: id,
      level: level,
      title: title,
      why: why,
      steps: steps,
      parentSignal: parentSignal,
      lessonId: id,
      note: note || ''
    };
  }

  const weak = ['срочн', 'код', 'cvv', 'cvc', 'парол', 'безопасн', 'смс', 'sms', 'ссылк', 'http', 'заблок', 'продикт', 'urgent', 'password', 'hurry'];

  function match(raw) {
    const text = fold(raw).slice(0, 2000);
    if (!text) {
      return synthetic(
        'unknown',
        'ok',
        'Paste a message, a link, or a number',
        ['There is no message yet, and chats are not read in the background.', 'Paste a line from a chat, or tap a ready example.', 'You do not need to add the real code or the full card number.'],
        ['Pick an example below, or paste the message in your own words.'],
        'Empty check',
        ''
      );
    }

    for (let i = 0; i < scenarios.length; i += 1) {
      const item = scenarios[i];
      if (!item.patterns || !item.patterns.length) continue;
      if (hits(text, item.patterns)) return item;
    }

    const found = hosts(raw);
    for (let j = 0; j < found.length; j += 1) {
      const verdict = lookalike(found[j]);
      if (!verdict) {
        return synthetic(
          'odd-site',
          'caution',
          'I do not recognise this address',
          [
            'The domain ' + found[j] + ' does not look like an official bank or marketplace site.',
            'A card, a code, and a password do not belong on an address like this.',
            'If someone sent the page and is rushing the payment, close it.'
          ],
          [
            'Enter nothing on this page.',
            'Open the service again yourself, from the app or a bookmark.',
            'If the card was already entered, freeze it.'
          ],
          'Check of an unfamiliar link',
          found[j]
        );
      }
      if (verdict.ok) {
        const base = byId('official-ok');
        return {
          id: base.id,
          level: base.level,
          title: base.title,
          why: base.why,
          steps: base.steps,
          parentSignal: base.parentSignal,
          lessonId: base.lessonId,
          note: found[j]
        };
      }
      return byId(verdict.id);
    }

    const risky = weak.some(function (token) { return text.indexOf(token) !== -1; });
    if (risky) {
      return synthetic(
        'caution',
        'caution',
        'There is a reason to stop',
        [
          'The text has urgency, a code, a link, or a request to confirm something.',
          'I do not see the whole scheme, but that is enough to send nothing.',
          'If someone is on the line right now, hang up first and look at this after.'
        ],
        [
          'Do not say the code and do not transfer the money.',
          'The red button is there if it is already hard to think.',
          'Paste the whole message if you want a closer look.'
        ],
        'A message with signs of pressure',
        ''
      );
    }

    return synthetic(
      'unknown',
      'ok',
      'No obvious scheme here',
      [
        'This text has no typical ask: a code, a strange link, a safe account, a threat.',
        'This is not a stamp that says the message can be trusted. It is only about these words.',
        'If the next line asks for a card or starts rushing you, paste that too.'
      ],
      [
        'Do not send a code “just in case”.',
        'A payment you doubt can simply stay unconfirmed.',
        'The red button is there if the conversation is already pressing.'
      ],
      'A check with no obvious scheme',
      ''
    );
  }

  const branches = [
    {
      id: 'oncall',
      title: 'I am still on the call',
      lesson: 'safe-account',
      steps: [
        'Hang up. You do not have to give a reason.',
        'Do not call back the number from this conversation.',
        'Do not transfer money until you have caught your breath.',
        'If a code or a card already came up, choose that separately.'
      ]
    },
    {
      id: 'code',
      title: 'The SMS code was already said',
      lesson: 'fake-call',
      steps: [
        'Do not tell anyone the next code that arrives.',
        'Keep the card frozen.',
        'Call the bank on the number on the back of the card.',
        'If the code could open Gosuslugi, open that app yourself and end other sessions.'
      ]
    },
    {
      id: 'card',
      title: 'Card details are already on a site',
      lesson: 'card',
      steps: [
        'Close that page and type nothing else there.',
        'The freeze already blocks new payments.',
        'In a real bank, the next step is to reissue the card.',
        'Change passwords you typed on the same site.'
      ]
    },
    {
      id: 'sent',
      title: 'The money has already gone',
      lesson: 'sent',
      steps: [
        'The freeze holds new transfers. That is already done if the red button was used.',
        'Call the number on the card and say: “I was talked into a transfer. Please stop it.”',
        'Do not call the number the other person dictated.',
        'A refund is not guaranteed. Hiding the transfer from the bank makes it harder to stop.'
      ]
    },
    {
      id: 'link',
      title: 'I only opened a link',
      lesson: 'block-link',
      steps: [
        'If you did not enter a card, a code, or a password, the money is probably still there.',
        'Close the tab and do not install what the page offers.',
        'Check the balance in the app, not on that page.',
        'If you did enter details, open the card step.'
      ]
    },
    {
      id: 'shame',
      title: 'I am ashamed to tell anyone',
      lesson: 'shame',
      steps: [
        'You do not need a polished explanation.',
        'Mom can be sent only the fact of the risk. Purchases and chats do not go with it.',
        'The bank only needs a sentence about the transfer. You do not have to explain why it worked.',
        'In this prototype the card cannot be taken away because of a signal. The parent has no such button.'
      ]
    }
  ];

  const crisis = {
    start: {
      text: 'I am here. There is no lecture, and nobody you have to justify yourself to. Say what has already happened.',
      replies: [
        { label: 'I am still on the call', go: 'node', node: 'oncall' },
        { label: 'The SMS code was already said', go: 'node', node: 'code' },
        { label: 'Card details are already on a site', go: 'node', node: 'card' },
        { label: 'The money has already gone', go: 'node', node: 'sent' },
        { label: 'I only opened a link', go: 'node', node: 'link' },
        { label: 'I am ashamed to talk about it', go: 'node', node: 'shame' }
      ]
    },
    oncall: {
      text: 'Hang up now. You do not have to explain. Just end the call. Do not call back the number they gave you.',
      replies: [
        { label: 'I hung up', go: 'node', node: 'after-call' },
        { label: 'I am afraid to hang up', go: 'node', node: 'fear' }
      ]
    },
    fear: {
      text: 'While you listen, they fill your head with speed. Hanging up is a normal action, not rudeness. This screen will still be here.',
      replies: [
        { label: 'All right, I am hanging up', go: 'node', node: 'after-call' },
        { label: 'What do I tell the bank later', go: 'node', node: 'bank-line' }
      ]
    },
    'after-call': {
      text: 'Good. Do not transfer money “so they can sort it out”. If a code or a card already came up, choose that. If not, the freeze is enough until you settle.',
      replies: [
        { label: 'The code was already said', go: 'node', node: 'code' },
        { label: 'I did not manage to say anything', go: 'node', node: 'calm-end' }
      ]
    },
    code: {
      text: 'An SMS code is a key, not “confirmation of a booking”. The same call cannot cancel it. Do not tell anyone the next code. Keep the card frozen and call the number on the card itself. If the code could have been for Gosuslugi, open that app yourself and close other sessions.',
      replies: [
        { label: 'Where is the bank’s number', go: 'node', node: 'bank-line' },
        { label: 'Show the short lesson', go: 'lesson', lesson: 'fake-call' }
      ]
    },
    card: {
      text: 'A card number and the digits on the back, on someone else’s site, are a reason to reissue the card, not just to check the balance. Close the page. This prototype does not order a new card: in the bank that lives in the card settings. Change passwords from that same site.',
      replies: [
        { label: 'Show the short lesson', go: 'lesson', lesson: 'card' },
        { label: 'I am ashamed to call', go: 'node', node: 'shame' }
      ]
    },
    sent: {
      text: 'The sooner the bank knows, the better the chance of stopping the transfer. The freeze already holds new payments. The line for the call is short: “I was talked into making a transfer. Please stop it.” Money that has already left cannot be promised back. Hiding it does not help.',
      replies: [
        { label: 'I do not want to explain it to the operator', go: 'node', node: 'bank-line' },
        { label: 'Show the short lesson', go: 'lesson', lesson: 'sent' }
      ]
    },
    link: {
      text: 'If the page never got a card, a code, or a password, the money is probably still there. Close the tab and do not install what it asks you to download. If you did enter details, that is a different step.',
      replies: [
        { label: 'I did not enter anything', go: 'node', node: 'calm-end' },
        { label: 'I did enter the card', go: 'node', node: 'card' }
      ]
    },
    shame: {
      text: 'This is how the trick works: first they rush you, then it is shameful to tell anyone. That is why people do not call the bank and lose more. Mom can be sent only the fact of the risk. She does not see purchases, chats, or the balance here. She has no “take the card away” button.',
      replies: [
        { label: 'Show me the steps', go: 'node', node: 'start' },
        { label: 'A short lesson about shame', go: 'lesson', lesson: 'shame' }
      ]
    },
    'bank-line': {
      text: 'The bank’s number is on the back of the card and in the app, in the contact section. Do not use the number from the call or the message. The operator does not need a neat story. One sentence about the transfer or the code is enough.',
      replies: [
        { label: 'Show the lesson', go: 'lesson', lesson: 'safe-account' },
        { label: 'Home', go: 'home' }
      ]
    },
    'calm-end': {
      text: 'Good stop. Money does not leave this prototype, and in a pause like this it usually does not leave in real life either. There is a half-minute lesson if you want one. It is not a course.',
      replies: [
        { label: '30-second lesson', go: 'lesson', lesson: 'block-link' },
        { label: 'Home', go: 'home' }
      ]
    }
  };

  const tryLines = [
    'This is bank security, transfer the money to a safe account',
    'The courier wants the SMS code so they can hand over the bouquet',
    'https://avito-pay-delivery.ru/order/1842',
    'https://alfabank.ru',
    'Hey, urgently send 3000 to the card, my phone died'
  ];

  const chipsFor = {
    teen: ['avito', 'flowers', 'skins', 'safe-account', 'friend-loan', 'block-link'],
    adult: ['safe-account', 'fake-call', 'flowers', 'friend-loan', 'code-pretext', 'official-ok'],
    parent: ['safe-account', 'code-pretext', 'block-link', 'courier-threat', 'flowers', 'official-ok']
  };

  const shotsFor = ['flowers', 'avito', 'friend-loan', 'skins', 'block-link'];

  window.ShieldData = {
    people: people,
    price: price,
    parentScript: parentScript,
    scenarios: scenarios,
    branches: branches,
    crisis: crisis,
    tryLines: tryLines,
    chipsFor: chipsFor,
    shotsFor: shotsFor,
    byId: byId,
    match: match,
    lessonOf: lessonOf,
    fold: fold
  };
})();
