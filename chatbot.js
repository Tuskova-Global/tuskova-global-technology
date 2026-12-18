/* "Tuko" - the floating FAQ chatbot. Every answer is predefined; nothing is sent anywhere. */
(function () {
  'use strict';
  const TG = (window.TG = window.TG || {});
  const U = TG.U;
  const EMAIL = (window.TUSKOVA_CONFIG || {}).CONTACT_EMAIL || 'tuskova.talent@gmail.com';
  const mail = '<a href="mailto:' + EMAIL + '">' + EMAIL + '</a>';
  const go = (label, scroll) => '<a href="#/" data-scroll="' + scroll + '">' + label + '</a>';

  const FACE = '<svg viewBox="0 0 64 64" width="38" height="38" aria-hidden="true"><line x1="32" y1="9" x2="32" y2="16" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' +
    '<circle class="ant" cx="32" cy="7" r="4" fill="#99F6E4"/><rect x="10" y="16" width="44" height="36" rx="16" fill="#fff"/>' +
    '<g class="eyes"><ellipse cx="23" cy="33" rx="3.6" ry="4.6" fill="#0F172A"/><ellipse cx="41" cy="33" rx="3.6" ry="4.6" fill="#0F172A"/></g>' +
    '<circle cx="16" cy="40" r="3.4" fill="#5EEAD4" opacity=".55"/><circle cx="48" cy="40" r="3.4" fill="#5EEAD4" opacity=".55"/>' +
    '<path d="M25 42c2.4 3.4 11.6 3.4 14 0" stroke="#0F172A" stroke-width="3" stroke-linecap="round" fill="none"/></svg>';

  /* a touch of warmth: a varied opening line for some answers */
  const OPENERS = ['Happy to help. ', 'Great question. ', 'Of course. ', 'Glad you asked. '];
  let turn = 0;
  const warm = () => OPENERS[turn++ % OPENERS.length];

  const KB = {
    hello: { q: 'Hello', keys: [], a: () => "Hi there, lovely to meet you! What would you like to know?", next: ['about', 'tech', 'roles'] },
    thanks: { q: 'Thanks', keys: [], a: () => "You're very welcome! Is there anything else I can help you with?", next: ['roles', 'apply', 'contact'] },
    about: { q: 'What is Tuskova Global?', keys: ['what is tuskova', 'who are you', 'about tuskova', 'about you', 'company', 'tell me about', 'what is this'],
      a: () => warm() + 'Tuskova Global designs and builds websites, apps, cloud platforms and AI-powered products for ambitious businesses. We are also growing our team, so there is plenty to explore. Start with ' + go('what we do', 'work') + '.', next: ['tech', 'roles', 'apply'] },
    tech: { q: 'What do you do?', keys: ['technology', 'technologies', 'tech stack', 'stack', 'what do you build', 'what do you do', 'services', 'ai', 'web', 'cloud', 'react', 'python', 'build'],
      a: () => warm() + 'We work across four layers: User Experience, Secure Platform, Data &amp; Cloud and Artificial Intelligence. In short, everything between a great idea and a product people rely on. The full picture is in ' + go('what we do', 'work') + '.', next: ['about', 'roles', 'contact'] },
    apply: { q: 'How do I apply?', keys: ['how do i apply', 'how to apply', 'apply', 'application process', 'process', 'sign up', 'register', 'steps'],
      a: () => warm() + 'It is quick, I promise. Pick a role you like, read the brief, then press <b>Apply now</b> and enter your email. After that it is a short three-step form with your resume. You will get a reference number as soon as you finish, plus a confirmation email. ' + go('Browse open roles', 'careers'), next: ['roles', 'needs', 'multi'] },
    roles: { q: 'Which roles are open?', keys: ['open roles', 'which roles', 'roles', 'positions', 'vacancies', 'openings', 'hiring', 'jobs', 'internship'],
      a: async () => {
        const r = await TG.Api.roles();
        if (!r.ok || !r.data.roles.length) return 'Every role is full at the moment, but new rounds open regularly. ' + go('Reach out', 'connect') + ' and we will keep you in mind.';
        return "Here's what is open right now. Tap one to read the brief:<ul class=\"chat-list\">" + r.data.roles.map((x) => '<li><a href="#/roles/' + U.esc(x.slug) + '" data-go>' + U.esc(x.title) + '</a></li>').join('') + '</ul>';
      }, next: ['apply', 'limit', 'needs'] },
    limit: { q: 'Why did a role close?', keys: ['closed', 'limit', 'full', 'no longer', 'deadline', 'spots', 'cap', 'maximum', 'reopen'],
      a: () => 'Each role takes a limited number of applications per round, so every candidate gets a proper look. When it fills up it closes automatically and returns when our recruiters open the next round. Check back soon, or ' + go('reach out', 'connect') + ' and we will let you know.', next: ['roles', 'contact'] },
    needs: { q: 'What do I need to apply?', keys: ['need', 'require', 'documents', 'prepare', 'eligib', 'qualification', 'experience', 'skills'],
      a: () => 'Keep these handy: your resume, LinkedIn profile and GitHub (if it fits the role), your highest degree details, and a few honest lines on why you want to join. Each role page lists the skills we are looking for.', next: ['resume', 'multi', 'apply'] },
    resume: { q: 'Which resume formats work?', keys: ['resume', 'cv', 'file', 'format', 'pdf', 'docx', 'upload', 'size'],
      a: () => 'A PDF, DOC or DOCX up to 5 MB works perfectly.', next: ['needs', 'apply'] },
    multi: { q: 'How many roles can I apply to?', keys: ['more than one', 'multiple', 'another role', 'two roles', 'several', 'how many roles', 'reapply', 're apply', 'again', 'three roles'],
      a: () => 'You can apply to up to three different roles within two months, and once per role. After the two months you are welcome to apply to new ones. My tip: choose the roles you would genuinely enjoy.', next: ['apply', 'roles'] },
    confirm: { q: 'Will I get a confirmation?', keys: ['confirmation', 'confirm', 'received', 'reference', 'email me'],
      a: () => 'Yes. You will see a reference number the moment you submit, and a confirmation email follows.', next: ['wait', 'contact'] },
    wait: { q: 'When will I hear back?', keys: ['hear back', 'how long', 'response', 'reply', 'status', 'result', 'timeline', 'when will'],
      a: () => 'Our team reviews applications in rounds, so I cannot promise a date, but a real person reads every one. If you would like an update, email ' + mail + ' with your reference number.', next: ['contact', 'confirm'] },
    pay: { q: 'Is it paid? How long is it?', keys: ['paid', 'stipend', 'salary', 'pay', 'compensation', 'duration', 'how many months', 'remote', 'location', 'work from', 'hybrid'],
      a: () => 'Every role page shows the work mode, duration and compensation, so you will know all of it before you apply.', next: ['roles', 'contact'] },
    data: { q: 'Is my data safe?', keys: ['data', 'privacy', 'safe', 'secure', 'confidential', 'private'],
      a: () => 'Your information is stored privately and only the Tuskova Global recruiting team can see it. We use it for hiring and nothing else.', next: ['apply', 'contact'] },
    contact: { q: 'How can I contact the team?', keys: ['contact', 'email', 'reach', 'talk to', 'human', 'support', 'help', 'network', 'partner', 'collaborat'],
      a: () => 'We would love to hear from you. Use the ' + go('reach-out form', 'connect') + ' or email ' + mail + '. Questions, ideas and partnerships are all welcome.', next: ['about', 'apply'] }
  };
  const START = ['about', 'tech', 'roles', 'apply', 'limit', 'contact'];
  const norm = (s) => ' ' + String(s).toLowerCase().replace(/[^a-z0-9+ ]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';

  function match(q) {
    const n = norm(q); let best = null, score = 0;
    Object.keys(KB).forEach((id) => {
      let s = 0;
      KB[id].keys.forEach((k) => { if (n.indexOf(' ' + k + ' ') >= 0) s += 2 * k.split(' ').length; else if (k.length > 4 && n.indexOf(k) >= 0) s += k.split(' ').length; });
      if (s > score) { score = s; best = id; }
    });
    return best;
  }

  let panel, list, chips, input, launcher, teaser, opened = false;

  function add(html, who) {
    const m = document.createElement('div');
    m.className = 'msg ' + who; m.innerHTML = html;
    list.appendChild(m); list.scrollTop = list.scrollHeight; return m;
  }
  function setChips(ids) {
    chips.innerHTML = ids.map((id) => '<button type="button" class="chip-btn" data-faq="' + id + '">' + U.esc(KB[id].q) + '</button>').join('');
  }
  async function reply(id, text) {
    if (text) add(U.esc(text), 'me');
    const typing = add('<span class="typing"><i></i><i></i><i></i></span>', 'bot');
    chips.innerHTML = '';
    const entry = id ? KB[id] : null;
    const body = entry ? await entry.a() : null;
    await new Promise((r) => setTimeout(r, 520));
    typing.remove();
    if (entry) { add(body, 'bot'); setChips(entry.next); }
    else {
      add("Hmm, I do not have a ready answer for that one yet, but our team will. Email " + mail + ' or use the ' + go('reach-out form', 'connect') + " and they will get back to you.", 'bot');
      setChips(START);
    }
  }

  function open() {
    if (opened) return; opened = true;
    panel.hidden = false; launcher.setAttribute('aria-expanded', 'true'); launcher.classList.add('is-open');
    if (teaser) teaser.hidden = true;
    if (!list.children.length) {
      add("Hi, I'm <b>Tuko</b>, Tuskova Global's assistant. Ask me about the company, our open roles or how applying works.", 'bot');
      setChips(START);
    }
    setTimeout(() => input.focus(), 50);
  }
  function close() { opened = false; panel.hidden = true; launcher.setAttribute('aria-expanded', 'false'); launcher.classList.remove('is-open'); }

  TG.Chat = {
    init() {
      const host = document.createElement('div');
      host.className = 'chat';
      host.innerHTML =
        '<div class="chat-teaser" id="chat-teaser" hidden><button type="button" class="chat-teaser-x" aria-label="Dismiss">&times;</button>Questions? Ask Tuko.</div>' +
        '<section class="chat-panel" id="chat-panel" hidden aria-label="Chat with Tuko">' +
        '<header class="chat-head"><span class="chat-avatar">' + FACE + '</span><div><strong>Tuko</strong></div>' +
        '<button type="button" class="chat-x" aria-label="Close chat">&times;</button></header>' +
        '<div class="chat-list-wrap" id="chat-msgs" role="log" aria-live="polite"></div>' +
        '<div class="chat-chips" id="chat-chips"></div>' +
        '<form class="chat-form" id="chat-form"><input class="chat-input" id="chat-input" type="text" maxlength="200" placeholder="Type a question" autocomplete="off" aria-label="Type a question">' +
        '<button type="submit" class="chat-send" aria-label="Send"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>' +
        '</section>' +
        '<button type="button" class="chat-launcher" id="chat-launcher" aria-expanded="false" aria-controls="chat-panel" aria-label="Open chat with Tuko">' + FACE + '<span class="chat-ping"></span></button>';
      document.body.appendChild(host);
      panel = U.$('#chat-panel'); list = U.$('#chat-msgs'); chips = U.$('#chat-chips'); input = U.$('#chat-input');
      launcher = U.$('#chat-launcher'); teaser = U.$('#chat-teaser');

      launcher.addEventListener('click', () => (opened ? close() : open()));
      U.$('.chat-x', host).addEventListener('click', () => { close(); launcher.focus(); });
      U.$('.chat-teaser-x', host).addEventListener('click', () => { teaser.hidden = true; U.session.set('tg_teaser', '1'); });
      teaser.addEventListener('click', (e) => { if (!e.target.closest('button')) open(); });
      chips.addEventListener('click', (e) => { const b = e.target.closest('[data-faq]'); if (b) reply(b.dataset.faq, KB[b.dataset.faq].q); });
      panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { close(); launcher.focus(); } });
      list.addEventListener('click', (e) => { if (e.target.closest('a[data-scroll],a[data-go]') && window.innerWidth < 640) close(); });
      U.$('#chat-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const t = input.value.trim(); if (!t) return; input.value = '';
        if (/^(hi|hello|hey|hola|namaste|yo|good (morning|afternoon|evening))\b/i.test(t)) { reply('hello', t); return; }
        if (/\b(thanks|thank you|thx|cheers)\b/i.test(t)) { reply('thanks', t); return; }
        reply(match(t), t);
      });
      if (!U.session.get('tg_teaser')) setTimeout(() => { if (!opened) teaser.hidden = false; }, 7000);
    }
  };
})();
