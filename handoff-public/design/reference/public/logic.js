window.LandLogic = class extends DCLogic {
  state = { screen: null, mode: 'gross', value: '8000', alloc: null, goal: 'trip', goalName: '', goalCost: '5000', rule: 0, tries: 0, code: '', limit: null, bank: null, startRule: true, next: null, settled: false, email: '', pw: '', show: false, msg: '', done: '' };
  f(n) { return String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  // Tax only: CAS 25%, CASS 10%, income tax 10% after the personal deduction. No costs are assumed.
  tax(g) {
    if (!(g > 0)) return { cas: 0, cass: 0, tax: 0, net: 0 };
    const r = (x) => Math.floor(x + 0.5 + 1e-9), M = 4325;
    const base = g - (g === M ? 200 : 0), cas = r(base * 0.25), cass = r(base * 0.1);
    let ded = g <= M ? 865 : 0;
    if (g > M && g <= M + 2000) ded = Math.max(0, r(865 - Math.ceil((g - M) / 50) * 21.625));
    const tax = r(Math.max(0, base - cas - cass - ded) * 0.1);
    return { cas, cass, tax, net: g - cas - cass - tax };
  }
  // Smallest gross that gives this take-home, preferring an exact match.
  grossFor(n) {
    if (!(n > 0)) return 0;
    const M = 4325;
    let g = n < 2699 ? n : Math.max(M, Math.floor(n * 1.5));
    while (this.tax(g).net < n) g += 1;
    for (let k = g; k < g + 250; k += 1) if (this.tax(k).net === n) return k;
    return g;
  }
  unitFor(net) { return net <= 6000 ? 100 : net <= 15000 ? 250 : net <= 40000 ? 500 : Math.ceil(net / 40000) * 500; }
  renderVals() {
    const s = this.state, f = (n) => this.f(n);
    const SH = window.SHELL, screen = s.screen || this.props.screen || 'landing', wide = false;
    const isGross = s.mode === 'gross', typed = Number(s.value) || 0;
    const g = isGross ? typed : this.grossFor(typed), t = this.tax(g), net = isGross ? t.net : typed;
    const unit = this.unitFor(net);
    const demo = { home: 0, food: 0, move: 0, fun: 0, save: 0 };
    const alloc = s.alloc || demo;
    const names = [['home', 'Rent and bills'], ['food', 'Food'], ['move', 'Transport'], ['fun', 'Fun'], ['save', 'Savings']];
    const used = names.reduce((a, [k]) => a + alloc[k], 0), left = net - used, over = left < 0;
    const setAlloc = (k, v) => this.setState({ alloc: { ...alloc, [k]: Math.max(0, Math.min(999999, v)) } });
    const digits = (e) => String(e.target.value).replace(/\D/g, '').slice(0, 6);
    const count = net > 0 ? Math.ceil(net / unit) : 0;
    const blocks = [];
    for (let i = 0; i < count; i += 1) {
      const mid = i * unit + Math.min(unit, net - i * unit) / 2;
      let upto = 0, cls = 'c-none';
      for (const [k] of names) { upto += alloc[k]; if (mid < upto) { cls = 'c-' + k; break; } }
      blocks.push({ cls });
    }
    if (over) for (let i = 0; i < Math.min(20, Math.ceil(-left / unit)); i += 1) blocks.push({ cls: 'c-over' });
    const whole = Math.max(net, used, 1);
    const parts = names.map(([k]) => ({ cls: 'c-' + k, w: (alloc[k] / whole * 100).toFixed(1) + '%' })).filter((p) => p.w !== '0.0%');
    if (left > 0) parts.push({ cls: 'r3-stripes', w: (left / whole * 100).toFixed(1) + '%' });
    // goals
    const goalList = [['trip', 'Holiday', 3000], ['rain', 'Emergency cushion', 10000], ['coat', 'Winter coat', 1200], ['own', 'Your own', Number(s.goalCost) || 0]];
    const gl = goalList.find((x) => x[0] === s.goal) || goalList[0];
    const cost = gl[2], save = alloc.save, months = save > 0 && cost > 0 ? Math.ceil(cost / save) : 0;
    const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const when = months ? MONTHS[(months - 1) % 12] + ' ' + (2027 + Math.floor((months - 1) / 12)) : '';
    const steps = months ? Math.min(24, months) : 12;
    const climb = Array.from({ length: steps }, (_, i) => ({ h: Math.round(18 + 82 * (i + 1) / steps - (i % 3 === 1 ? 7 : 0)) + '%' }));
    // challenge
    const ruleNames = ['No food delivery', 'No taxis', 'Cook at home', 'Weekly cap'];
    const tries = s.tries, isCapRule = s.rule === 3;
    const TRY = ['Log a Glovo order', 'Log a taxi', 'Log a lunch out', 'Add a 40 lei dinner'];
    const BROKE = ['Broken today: Glovo, 54 lei.', 'Broken today: Bolt, 31 lei.', 'Broken today: lunch out, 38 lei.'];
    const capSpent = 90 + 40 * (isCapRule ? tries : 0), capOver = capSpent > 150;
    const full = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const week = full.map((n, i) => { const off = i > 5, bad = i === 5 && tries > 0 && !isCapRule; return { k: (SH.lang === 'ro' ? 'LMMJVSD' : 'MTWTFSS')[i], cls: off ? 'off' : bad ? 'bad' : 'ok', mk: off ? '' : bad ? '×' : '✓', label: n + (off ? ', not yet' : bad ? ', broken' : ', kept') }; });
    const weekLine = isCapRule ? (capOver ? (capSpent - 150) + ' lei over the cap. Argali says so right away.' : (150 - capSpent) + ' lei left before the cap.') : tries ? BROKE[s.rule] : 'Six days kept. One to go.';
    const okEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.email);
    const go = (x) => () => { this.setState({ screen: x, msg: '', alloc }, () => window.scrollTo(0, 0)); };
    const pct = (v) => (g > 0 ? Math.max(0, Math.min(100, v / g * 100)) : 0).toFixed(1) + '%';
    const belowMin = isGross ? g > 0 && g < 4325 : typed > 0 && typed < 2699;
    return {
      rootCls: 'ar-root r3' + (screen === 'landing' ? ' is-long' : ' is-screen') + (wide && screen === 'landing' ? ' is-wide' : '') + (SH.theme === 'light' ? ' th-light' : ''),
      twoCls: screen === 'landing' ? 'r3-two' : '', threeCls: 'r3-three',
      isLanding: screen === 'landing', isSplit: false, showTop: screen === 'landing',
      isSignup: screen === 'signup', isSignin: screen === 'signin', isCode: screen === 'code', isSetup: screen === 'setup', canBack: screen !== 'landing',
      toStart: screen === 'code' ? go('signup') : go('landing'), toSignin: go('signin'), toSignup: go('signup'),
      isRo: SH.lang === 'ro', isEn: SH.lang === 'en', useRo: () => SH.setLang('ro'), useEn: () => SH.setLang('en'), isDark: SH.theme === 'dark', isLight: SH.theme === 'light', useDark: () => SH.setTheme('dark'), useLight: () => SH.setTheme('light'),
      isGross, isNet: !isGross,
      useGross: () => { if (!isGross) this.setState({ mode: 'gross', value: String(g || '') }); },
      useNet: () => { if (isGross) this.setState({ mode: 'net', value: String(net || '') }); },
      inLabel: isGross ? 'Gross salary, per month' : 'Take-home, per month',
      value: s.value, onValue: (e) => this.setState({ value: digits(e) }),
      outLabel: isGross ? 'You take home' : 'Your gross is', outValue: f(isGross ? net : g),
      cas: f(t.cas), cass: f(t.cass), tax: f(t.tax), netPct: pct(t.net), taxPct: pct(g - t.net),
      taxAria: 'Of ' + f(g) + ' lei gross, ' + f(t.net) + ' is yours and ' + f(g - t.net) + ' is tax.',
      hasNote: belowMin, note: 'Below the full-time minimum, 4 325 gross or 2 699 take-home, part-time rules apply. Treat these taxes as rough.',
      netF: f(net),
      statusCls: 'r3-status' + (over ? ' is-over' : ''),
      statusBig: f(left) + ' lei',
      statusText: over ? 'over. You cannot spend the same leu twice.' : left === 0 && net > 0 ? 'left without a job. Every leu is spoken for.' : used === 0 ? 'without a job yet. Money with no job disappears.' : 'still without a job.',
      blocks, blocksAria: f(used) + ' of ' + f(net) + ' lei given a job: ' + names.map(([k, n]) => n + ' ' + f(alloc[k])).join(', ') + '.',
      unitNote: 'One square is ' + f(unit) + ' lei.' + (net % unit ? ' The last one is smaller.' : ''),
      jobs: names.map(([k, n]) => ({
        id: 'r3-' + k, cls: 'c-' + k, name: n, value: String(alloc[k]), lessL: 'Take ' + unit + ' lei from ' + n, moreL: 'Add ' + unit + ' lei to ' + n,
        less: () => setAlloc(k, alloc[k] - unit),
        more: () => setAlloc(k, alloc[k] + (left > 0 && left < unit ? left : unit)),
        set: (e) => setAlloc(k, Number(digits(e)) || 0)
      })),
      goals: goalList.map(([k, n]) => ({ name: n, on: k === s.goal, pick: () => this.setState({ goal: k }) })),
      isCustom: s.goal === 'own', goalName: s.goalName, goalCost: s.goalCost,
      onGoalName: (e) => this.setState({ goalName: e.target.value.slice(0, 30) }), onGoalCost: (e) => this.setState({ goalCost: digits(e) }),
      goalTitle: s.goal === 'own' ? (s.goalName || 'Your goal') : gl[1], goalPrice: f(cost),
      climbCls: 'r3-climb' + (months ? '' : ' is-idle'), climb,
      goalLine: !cost ? 'Give it a price.' : months ? 'At ' + f(save) + ' lei a month you get there in ' + months + (months === 1 ? ' month, ' : ' months, ') + when + '.' : 'Put something in Savings and it gets a date.',
      rules: ruleNames.map((n, i) => ({ name: n, on: i === s.rule, pick: () => this.setState({ rule: i, tries: 0 }) })),
      isCapRule, isDayRule: !isCapRule, week, weekLine, tryL: TRY[s.rule], tried: tries > 0,
      tryLog: () => this.setState({ tries: isCapRule ? Math.min(3, tries + 1) : 1 }), tryUndo: () => this.setState({ tries: isCapRule ? tries - 1 : 0 }),
      capSpent: String(capSpent), capOf: 'of 150 lei', capW: Math.min(100, capSpent / 1.5).toFixed(0) + '%', capCls: capOver ? 'over' : 'ok', capAria: capSpent + ' of 150 lei used',
      ...(() => {
        const sug = net > 0 ? Math.max(10, Math.floor((net - alloc.home - alloc.save) / 30 / 10) * 10) : 100;
        const lim = s.limit == null ? sug : s.limit, bank = s.bank == null ? String(net || '') : s.bank;
        const why = net > 0 && !alloc.home && !alloc.save ? 'Suggested: ' + f(net) + ' take-home over 30 days. Rent and savings come out first if you split them.' : net > 0 ? 'Suggested: ' + f(net) + ' take-home, minus ' + f(alloc.home) + ' rent and bills, minus ' + f(alloc.save) + ' savings, over 30 days.' : 'Pick what you want to spend on a normal day.';
        const ch = s.rule === 3 ? { type: 'cap', name: 'Going out', cat: 'fun', cap: 150 } : (({ words, name, type }) => ({ type, name, words }))(window.FEAT.preset(s.rule, 14));
        return {
          limit: String(lim || ''), limWhy: why,
          limLess: () => this.setState({ limit: Math.max(10, lim - 10) }), limMore: () => this.setState({ limit: Math.min(99990, lim + 10) }),
          onLimit: (e) => this.setState({ limit: Number(digits(e)) || 0, msg: '' }),
          bank, onBank: (e) => this.setState({ bank: digits(e), msg: '' }),
          hasRule: true, ruleTitle: s.rule === 3 ? 'Going out under 150 lei this week' : ch.name, ruleOn: s.startRule, ruleOff: !s.startRule,
          useRule: () => this.setState({ startRule: true }), skipRule: () => this.setState({ startRule: false }),
          openApp: () => {
            if (lim < 10) return this.setState({ msg: 'Set a daily limit of 10 lei or more.' });
            if (bank === '') return this.setState({ msg: 'Type what your bank shows today. Zero is fine.' });
            SH.openNew(s.email, {
              limit: lim, bank: Number(bank),
              lims: { food: alloc.food, transport: alloc.move, home: alloc.home, fun: alloc.fun, health: 0, other: 0 },
              goal: cost >= 50 ? [s.goal === 'own' ? (s.goalName.trim() || 'Your goal') : gl[1], cost] : null,
              ch: s.startRule ? ch : null
            });
          }
        };
      })(),
      code: s.code, onCode: (e) => this.setState({ code: digits(e).slice(0, 6), msg: '' }),
      codeText: s.email ? 'We sent a 6-digit code to ' + s.email + '.' : 'We sent you a 6-digit code.',
      confirmCode: () => (String(s.code).length === 6 ? go('setup')() : this.setState({ msg: 'Type all 6 digits.' })),
      codeKey: (e) => { if (e.key === 'Enter' && String(this.state.code).length === 6) go('setup')(); },
      resend: () => this.setState({ msg: 'Sent again. Look in spam too.' }),
      oweLine: s.settled ? 'Settled. Nothing owed.' : 'Mihai owes you 45 lei', settleL: s.settled ? 'Undo' : 'Settle up',
      settle: () => this.setState({ settled: !s.settled }),
      endTitle: used > 0 ? 'Your plan has ' + f(used) + ' lei spoken for.' : f(net) + ' lei is waiting for a plan.',
      parts, planLine: used === 0 ? 'Nothing split yet. You can do it after signing up.' : 'Savings ' + f(alloc.save) + ' lei. ' + (over ? f(left) + ' lei over.' : f(left) + ' lei without a job.'),
      email: s.email, pw: s.pw, onEmail: (e) => this.setState({ email: e.target.value, msg: '' }), onPw: (e) => this.setState({ pw: e.target.value, msg: '' }),
      pwType: s.show ? 'text' : 'password', showLabel: s.show ? 'Hide' : 'Show', togglePw: () => this.setState({ show: !s.show }),
      msg: s.msg, hasMsg: !!s.msg,
      submitUp: () => {
        if (!okEmail) return this.setState({ msg: 'Type an email like name@example.com.' });
        if (s.pw.length < 10) return this.setState({ msg: 'Use at least 10 characters.' });
        go('code')();
      },
      submitIn: () => {
        if (!okEmail || !s.pw) return this.setState({ msg: 'Type your email and password.' });
        SH.signIn(s.email);
      },
      forgot: () => this.setState({ msg: okEmail ? 'If that email has an account, a reset link is on its way.' : 'Type your email first, then ask for a reset link.' }),
      oauth: () => (screen === 'signin' ? SH.signIn('') : go('setup')()),
    };
  }
}
