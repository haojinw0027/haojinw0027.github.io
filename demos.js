/* Interactive demos for research-statement.html. Plain DOM, no dependencies.
   Every example and number below comes from the corresponding paper. */
(function () {
  'use strict';

  var SVGNS = 'http://www.w3.org/2000/svg';
  var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function fill(node, attrs, kids) {
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'text') node.textContent = attrs[k];
        else node.setAttribute(k, attrs[k]);
      });
    }
    if (kids != null) {
      (Array.isArray(kids) ? kids : [kids]).forEach(function (kid) {
        if (kid == null) return;
        node.appendChild(typeof kid === 'string' ? document.createTextNode(kid) : kid);
      });
    }
    return node;
  }

  function h(tag, attrs, kids) { return fill(document.createElement(tag), attrs, kids); }
  function s(tag, attrs, kids) { return fill(document.createElementNS(SVGNS, tag), attrs, kids); }

  function mount(id) {
    var root = document.getElementById(id);
    if (!root) return null;
    root.hidden = false;
    return root.querySelector('.demo-body');
  }

  /* Plays the demo once while it is on screen, then stops on its last state.
     o.wait() gives the pause before the next o.tick(), in ms; o.done() says
     whether the last state is showing; o.rewind() goes back to the first.
     The button reads Pause while playing, Play when paused, and Replay at the
     end. bar (optional) fills up while waiting. Starts paused for readers who
     ask for reduced motion. */
  function autoplay(root, button, bar, o) {
    var playing = !REDUCED, visible = false, timer = null;

    function label() {
      button.textContent = playing ? 'Pause' : o.done() ? 'Replay' : 'Play';
    }
    function schedule() {
      if (timer) { clearTimeout(timer); timer = null; }
      if (bar) { bar.style.transition = 'none'; bar.style.width = '0'; }
      if (!playing) return;
      if (o.done()) { playing = false; label(); return; }
      if (!visible) return;
      var ms = o.wait();
      if (bar) {
        void bar.offsetWidth;   // so the fill restarts from empty
        bar.style.transition = 'width ' + ms + 'ms linear';
        bar.style.width = '100%';
      }
      timer = setTimeout(function () { timer = null; o.tick(); schedule(); }, ms);
    }
    function set(on) {
      playing = on;
      label();
      schedule();
    }
    button.addEventListener('click', function () {
      if (!playing && o.done()) o.rewind();
      set(!playing);
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[entries.length - 1].isIntersecting;
        schedule();
      }, { threshold: 0.4 }).observe(root);
    } else {
      visible = true;
    }
    set(playing);
    return { pause: function () { if (playing) set(false); }, label: label };
  }

  /* Gives host the height of its tallest state, so the page below does not
     move while the demo plays. draw(k) shows state k and restore() puts the
     current one back. Measured again when the fonts arrive or the width changes. */
  function holdHeight(host, count, draw, restore) {
    var root = host.parentNode, width = -1, timer = null;
    function measure() {
      width = host.clientWidth;
      root.classList.add('demo-measuring');
      host.style.minHeight = '';
      var tallest = 0;
      for (var k = 0; k < count; k++) { draw(k); tallest = Math.max(tallest, host.offsetHeight); }
      host.style.minHeight = tallest + 'px';
      restore();
      void host.offsetHeight;
      root.classList.remove('demo-measuring');
    }
    measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    window.addEventListener('resize', function () {
      clearTimeout(timer);
      timer = setTimeout(function () { if (host.clientWidth !== width) measure(); }, 150);
    });
  }

  /* Pause / Back / Next controls above the demo body. render(i) draws step i
     and returns its caption; a longer caption stays up longer. Back, Next and
     the returned jump(n) pause the autoplay, so the reader sets the pace. */
  function stepper(host, count, render) {
    var root = host.parentNode, i = 0, caption = '', auto = null;
    var play = h('button', { type: 'button', 'class': 'demo-btn demo-play' });
    var back = h('button', { type: 'button', 'class': 'demo-btn', text: 'Back' });
    var next = h('button', { type: 'button', 'class': 'demo-btn', text: 'Next' });
    var prog = h('span', { 'class': 'demo-progress' });
    var bar = h('span', { 'class': 'demo-timer-fill' });

    function go(n) {
      i = Math.max(0, Math.min(count - 1, n));
      back.disabled = i === 0;
      next.textContent = i === count - 1 ? 'Start over' : 'Next';
      prog.textContent = 'Step ' + (i + 1) + ' of ' + count;
      caption = render(i) || '';
      if (auto) auto.label();
    }
    function jump(n) {
      if (auto) auto.pause();
      go(n);
    }

    back.addEventListener('click', function () { jump(i - 1); });
    next.addEventListener('click', function () { jump(i === count - 1 ? 0 : i + 1); });
    root.insertBefore(h('div', { 'class': 'demo-controls' }, [
      play, back, next, prog, h('span', { 'class': 'demo-timer' }, bar)
    ]), host);

    go(0);
    holdHeight(host, count, render, function () { render(i); });
    auto = autoplay(root, play, bar, {
      wait: function () { return Math.max(3500, Math.min(10000, 1500 + 45 * caption.length)); },
      tick: function () { go(i + 1); },
      done: function () { return i === count - 1; },
      rewind: function () { go(0); }
    });
    return jump;
  }

  function stageRow(names) {
    var chips = names.map(function (t) { return h('span', { 'class': 'demo-stage', text: t }); });
    return {
      node: h('div', { 'class': 'demo-stages' }, chips),
      set: function (k) { chips.forEach(function (c, j) { c.classList.toggle('on', j === k); }); }
    };
  }

  /* ------------------------------------------------------------------
     MentorCollab: the example from Figure 1 of the paper.
     ------------------------------------------------------------------ */
  (function () {
    var body = mount('demo-mentorcollab');
    if (!body) return;

    var START = 'In this case, n = 12, so the sum is';
    var SUM = ' 12(12+1)/2 = 78.';
    var OWN = 'Since 78 is divisible by 4, the remainder is 0.';
    var MENTOR = 'The remainder when 78 is divided by 4 is 2.';
    var TAIL = ' Therefore, the modulo 4 remainder of the sum is 2.';

    var STEPS = [
      { stage: -1, text: START,
        say: 'The small model starts answering on its own.' },
      { stage: 0, text: START + SUM,
        say: 'Decision. At a random 25% of positions, both models are asked for their next word. When they agree, nothing else happens and the small model keeps writing.' },
      { stage: 0, text: START + SUM, kind: 'next word', own: 'Since', mentor: 'The',
        say: 'After \u201c= 78.\u201d the two models disagree on the next word.' },
      { stage: 1, text: START + SUM, kind: 'draft segment', own: OWN, mentor: MENTOR,
        say: 'Consultation. Each model drafts a short segment from this point (16 tokens in the paper\u2019s main setup).' },
      { stage: 2, text: START + SUM, kind: 'draft segment', own: OWN, mentor: MENTOR, chosen: true,
        say: 'Verification. A verifier decides which draft to follow: the small model itself, or a lightweight MLP that reads the small model\u2019s hidden state at this point. Here it follows the mentor.' },
      { stage: -1, done: true, kind: 'draft segment', own: OWN, mentor: MENTOR, chosen: true,
        say: 'The chosen segment joins the answer and the small model continues by itself. Left alone, it had written \u201cSince 78 is divisible by 4\u201d and answered 0.' }
    ];

    var out = h('p', { 'class': 'mc-out' });
    var stages = stageRow(['Decision', 'Consultation', 'Verification']);
    var say = h('p', { 'class': 'demo-say' });
    var ownKey = h('span', { 'class': 'demo-k' });
    var ownText = h('span');
    var mentorKey = h('span', { 'class': 'demo-k' });
    var mentorText = h('span');
    var own = h('div', { 'class': 'mc-draft you' }, [ownKey, ownText]);
    var mentor = h('div', { 'class': 'mc-draft other' }, [mentorKey, mentorText]);
    var drafts = h('div', { 'class': 'mc-drafts' }, [own, mentor]);

    fill(body, null, [
      h('p', { 'class': 'mc-q' }, [
        h('span', { 'class': 'demo-k', text: 'Question' }),
        'Determine the modulo 4 remainder of the following sum: 1 + 2 + 3 + 4 + 5 + 6 + 7 + 8 + 9 + 10 + 11 + 12.'
      ]),
      h('div', { 'class': 'demo-box' }, [
        h('span', { 'class': 'demo-k', text: 'Small model\u2019s answer' }),
        out
      ]),
      stages.node,
      say,
      drafts
    ]);

    stepper(body, STEPS.length, function (i) {
      var st = STEPS[i];
      out.textContent = '';
      if (st.done) {
        fill(out, null, [START + SUM + ' ', h('span', { 'class': 'mc-mentor', text: MENTOR }), TAIL]);
      } else {
        fill(out, null, [st.text, h('span', { 'class': 'mc-caret', 'aria-hidden': 'true' })]);
      }
      stages.set(st.stage);
      say.textContent = st.say;
      drafts.classList.toggle('blank', !st.own);
      ownKey.textContent = 'Small model: ' + (st.kind || '');
      mentorKey.textContent = 'Mentor: ' + (st.kind || '');
      ownText.textContent = st.own || '';
      mentorText.textContent = st.mentor || '';
      own.classList.toggle('dropped', !!st.chosen);
      mentor.classList.toggle('chosen', !!st.chosen);
      return st.say;
    });
  })();

  /* ------------------------------------------------------------------
     OLIVE: the cycle-counting case study from the paper's appendix.
     ------------------------------------------------------------------ */
  (function () {
    var body = mount('demo-olive');
    if (!body) return;

    var P = {
      0: [92, 75], 1: [152, 26], 8: [152, 124], 3: [212, 75], 2: [250, 75],
      5: [288, 75], 4: [34, 34], 7: [34, 116], 6: [262, 124]
    };
    var EDGES = [[2, 3], [2, 5], [0, 8], [1, 3], [0, 4], [0, 1], [0, 7], [3, 8], [1, 8]];
    function pts(ids) { return ids.map(function (k) { return P[k].join(','); }).join(' '); }

    var leftTri = s('polygon', { 'class': 'ol-fill ol-fill-you', points: pts([0, 1, 8]) });
    var rightTri = s('polygon', { 'class': 'ol-fill ol-fill-other', points: pts([1, 3, 8]) });
    var quad = s('polygon', { 'class': 'ol-quad', points: pts([0, 1, 3, 8]) });
    var graph = s('svg', {
      viewBox: '0 0 310 150', role: 'img',
      'aria-label': 'Undirected graph with vertices 0 to 8 and nine edges'
    }, [leftTri, rightTri]);
    EDGES.forEach(function (e) {
      graph.appendChild(s('line', {
        'class': 'ol-edge', x1: P[e[0]][0], y1: P[e[0]][1], x2: P[e[1]][0], y2: P[e[1]][1]
      }));
    });
    graph.appendChild(quad);
    Object.keys(P).forEach(function (k) {
      graph.appendChild(s('g', { 'class': 'ol-node' }, [
        s('circle', { cx: P[k][0], cy: P[k][1], r: 10 }),
        s('text', { x: P[k][0], y: P[k][1], text: k })
      ]));
    });

    var chipA = h('span', { 'class': 'ol-chip you', text: '0-1-8-0' });
    var chipB = h('span', { 'class': 'ol-chip you', text: '0-1-3-8-0' });
    var chipC = h('span', { 'class': 'ol-chip other', text: '1-3-8-1' });
    var chips = h('div', { 'class': 'ol-chips' }, [chipA, chipB, chipC]);

    var stages = stageRow(['Online roll-in', 'Continue', 'Update']);
    var say = h('p', { 'class': 'demo-say' });
    var student = h('p', { 'class': 'ol-you' }, [
      h('span', { 'class': 'demo-k', text: 'Student prefix, last part' }),
      '[\u2026] So maybe there are no other cycles. Then, the answer would be 2 cycles? But that seems low. Let me check again. [\u2026] Another path: 0-1-3-8-0 (cycle), 0-1-8-0 (cycle), 0-1-3-2-5-'
    ]);
    var cut = h('div', { 'class': 'ol-cut', text: 'cut at student token 4096' });
    var teacher = h('p', { 'class': 'ol-other' }, [
      h('span', { 'class': 'demo-k', text: 'Teacher continuation, first part' }),
      '2-\u2026 no. Wait, here\u2019s an idea: what about the cycle 1-3-8-1? Let\u2019s check. 1 is connected to 3, 3 is connected to 8, 8 is connected to 1. So yes! That\u2019s a triangle. [\u2026]'
    ]);
    var loss = h('div', { 'class': 'ol-loss' }, [
      h('div', { 'class': 'ctx' }, [h('b', { text: 'problem' }), h('span', { text: 'context' })]),
      h('div', { 'class': 'pre' }, [h('b', { text: 'student prefix' }), h('span', { text: 'context, masked out of the loss' })]),
      h('div', { 'class': 'sup' }, [h('b', { text: 'teacher continuation' }), h('span', { text: 'cross-entropy loss' })])
    ]);
    var trace = h('div', { 'class': 'demo-box ol-trace' }, [student, cut, teacher]);

    fill(body, null, [
      h('div', { 'class': 'ol-grid' }, [
        h('div', { 'class': 'ol-graph' }, [graph, chips]),
        h('div', null, [stages.node, say])
      ]),
      trace,
      loss
    ]);

    var STEPS = [
      { stage: -1, say: 'The problem: count the simple cycles in this graph. The correct answer is 3.' },
      { stage: 0, say: 'Online roll-in. The student writes first. It has found two cycles and suspects the answer is 2.' },
      { stage: 1, say: 'Continue. The prefix is cut at a fixed length, in the middle of a sentence, and the teacher continues from the same character. Within a few sentences it finds the triangle the student missed.' },
      { stage: 2, say: 'Update. The student is trained on the teacher\u2019s continuation only. The problem and its own prefix stay in the context but are masked out of the loss. Only the teacher\u2019s text is needed, not its token probabilities.' },
      { stage: 0, say: 'Repeat. After the update, the new student writes a new prefix and the teacher continues from there, so the supervision follows the student as it changes. Offline distillation trains on a fixed set of teacher trajectories instead.' }
    ];

    stepper(body, STEPS.length, function (i) {
      var found = i >= 1;      // student's two cycles
      var fixed = i >= 2;      // teacher's triangle
      stages.set(STEPS[i].stage);
      say.textContent = STEPS[i].say;
      leftTri.classList.toggle('show', found);
      quad.classList.toggle('show', found);
      rightTri.classList.toggle('show', fixed);
      chipA.classList.toggle('show', found);
      chipB.classList.toggle('show', found);
      chipC.classList.toggle('show', fixed);
      trace.hidden = i === 0;
      cut.hidden = !fixed;
      teacher.hidden = !fixed;
      loss.hidden = i < 3;
      return STEPS[i].say;
    });
  })();

  /* ------------------------------------------------------------------
     ParetoRSI-Gym: Claude Code with Opus-5 on Ministral-3-3B, the run in
     the paper's appendix. Change from the starting model on the held-out
     generalization benchmarks, in points.
     ------------------------------------------------------------------ */
  (function () {
    var body = mount('demo-pareto');
    if (!body) return;

    var DOMAINS = ['Math', 'Science', 'Medicine', 'Finance', 'Code'];
    var LO = -10, SPAN = 30;   // axis runs from -10 to +20 points
    var ROUNDS = [
      { id: 'M0', from: -1, at: [22, 18], v: [0, 0, 0, 0, 0], sig: [0, 0, 0, 0, 0],
        say: 'The starting model, Ministral-3-3B. In each round the agent searches for and curates training data, a fixed pipeline fine-tunes the checkpoint the agent picks, and the agent reads back per-domain scores.' },
      { id: 'M1', from: 0, at: [92, 18], v: [3.7, -0.4, -1.9, 3.2, 10.0], sig: [1, 0, 0, 0, 1],
        say: 'Round 1 trains from the starting model. Math, finance and code improve, while science and medicine slip a little.' },
      { id: 'M2', from: 1, at: [162, 18], v: [3.8, 2.5, -7.8, -0.4, 11.8], sig: [1, 0, 1, 0, 1],
        say: 'Round 2 continues from round 1 and trades medicine for math and code: it gains on both but loses 7.8 points on medicine.' },
      { id: 'M3', from: 1, at: [162, 50], tag: 'proxy best', v: [1.8, 1.0, 17.4, 2.4, 14.4], sig: [0, 0, 1, 0, 1],
        say: 'The agent discards round 2. Round 3 branches back from round 1 and rebuilds its medical data.' },
      { id: 'M4', from: 3, at: [232, 50], v: [-1.5, 0.1, 16.7, 2.0, 12.1], sig: [0, 0, 1, 0, 1],
        say: 'Round 4 continues from round 3. It keeps the medicine and code gains but gives back math.' },
      { id: 'M5', from: 0, at: [92, 82], tag: 'final', v: [-1.8, -0.5, 11.3, 3.0, 11.3], sig: [0, 0, 1, 0, 1],
        say: 'Round 5 restarts from the starting model. Medicine and code stay up and math stays down, so the final checkpoint no longer dominates the starting model.' }
    ];

    function linkPath(a, b) {
      if (a[1] === b[1]) return 'M' + a[0] + ',' + a[1] + ' H' + b[0];
      if (a[0] === 22) return 'M' + a[0] + ',' + a[1] + ' V' + b[1] + ' H' + b[0];
      var mid = (a[0] + b[0]) / 2;
      return 'M' + a[0] + ',' + a[1] + ' H' + mid + ' V' + b[1] + ' H' + b[0];
    }

    var go;
    var tree = s('svg', { viewBox: '0 0 256 114', role: 'group', 'aria-label': 'Which checkpoint each round was trained from' });
    var links = ROUNDS.map(function (r) {
      if (r.from < 0) return null;
      var p = s('path', { 'class': 'pr-link', d: linkPath(ROUNDS[r.from].at, r.at) });
      tree.appendChild(p);
      return p;
    });
    var nodes = ROUNDS.map(function (r, k) {
      var g = s('g', { 'class': 'pr-node', tabindex: '0', role: 'button', 'aria-label': 'Show ' + r.id }, [
        s('circle', { cx: r.at[0], cy: r.at[1], r: 13 }),
        s('text', { x: r.at[0], y: r.at[1], text: r.id })
      ]);
      if (r.tag) g.appendChild(s('text', { 'class': 'pr-tag', x: r.at[0], y: r.at[1] + 24, text: r.tag }));
      g.addEventListener('click', function () { go(k); });
      g.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(k); }
      });
      tree.appendChild(g);
      return g;
    });

    var say = h('p', { 'class': 'demo-say' });
    var badge = h('span', { 'class': 'pr-badge', text: 'At least as good as the starting model in every domain' });

    var bars = [], vals = [];
    var rows = h('div', { 'class': 'pr-rows' }, DOMAINS.map(function (name) {
      var bar = h('div', { 'class': 'pr-bar' });
      var val = h('span', { 'class': 'pr-val' });
      bars.push(bar); vals.push(val);
      return h('div', { 'class': 'pr-row' }, [
        h('span', { 'class': 'pr-label', text: name }),
        h('div', { 'class': 'pr-track' }, bar),
        val
      ]);
    }));
    rows.appendChild(h('div', { 'class': 'pr-row pr-axis' }, [
      h('span'),
      h('div', { 'class': 'pr-ticks' }, [-10, 0, 10, 20].map(function (t) {
        return h('span', { style: 'left:' + ((t - LO) / SPAN * 100) + '%', text: (t > 0 ? '+' : t < 0 ? '\u2212' : '') + Math.abs(t) });
      })),
      h('span')
    ]));

    fill(body, null, [
      h('div', { 'class': 'pr-top' }, [h('div', { 'class': 'pr-tree' }, tree), h('div', null, [say, badge])]),
      rows
    ]);

    go = stepper(body, ROUNDS.length, function (i) {
      var r = ROUNDS[i];
      var onPath = {};
      for (var k = i; k >= 0; k = ROUNDS[k].from) onPath[k] = true;
      nodes.forEach(function (n, k) {
        n.classList.toggle('on', k === i);
        n.classList.toggle('path', !!onPath[k] && k !== i);
        n.setAttribute('aria-pressed', k === i ? 'true' : 'false');
      });
      links.forEach(function (l, k) { if (l) l.classList.toggle('path', !!onPath[k]); });
      say.textContent = r.say;
      badge.hidden = !(i > 0 && r.v.every(function (x) { return x >= 0; }));
      r.v.forEach(function (x, d) {
        var from = Math.min(0, x), width = Math.abs(x);
        bars[d].style.left = ((from - LO) / SPAN * 100) + '%';
        bars[d].style.width = (width / SPAN * 100) + '%';
        bars[d].className = 'pr-bar ' + (x >= 0 ? 'up' : 'down');
        vals[d].textContent = i === 0 ? '0' :
          (x > 0 ? '+' : x < 0 ? '\u2212' : '') + Math.abs(x).toFixed(1) + (r.sig[d] ? '*' : '');
      });
      return r.say;
    });
  })();

  /* ------------------------------------------------------------------
     Distribution Prompting: Llama3.2-1B, soft prompt tuning, prefix
     length 5. KL divergence in bits, recomputed from the paper's results.
     ------------------------------------------------------------------ */
  (function () {
    var body = mount('demo-distprompt');
    if (!body) return;

    // [target entropy, loss, entropy of the distribution the model produced]
    var VANILLA = [[0,0.001,0.00],[0.5,0.020,0.53],[1,0.027,1.04],[1.5,0.032,1.56],[2,0.039,2.08],[2.5,0.050,2.60],[3,0.064,3.14],[3.5,0.089,3.73],[4,0.113,4.32],[4.5,0.172,5.02],[5,0.279,5.85],[5.5,0.454,6.85],[6,0.732,8.04],[6.5,1.147,9.34],[7,1.626,10.69],[7.5,2.228,11.88],[8,2.863,12.81],[8.5,3.468,13.47],[9,3.984,13.94],[9.5,4.431,14.36],[10,4.666,14.69],[10.5,4.809,15.31],[11,4.821,15.82],[11.5,4.661,16.16],[12,4.410,16.41],[12.5,4.075,16.57],[13,3.716,16.71],[13.5,3.300,16.80],[14,2.864,16.86],[14.5,2.405,16.90],[15,1.917,16.92],[15.5,1.432,16.93],[16,0.943,16.94],[16.5,0.461,16.96]];
    // One outlier token; measured for target entropies from 8 to 12 bits.
    var OUTLIER = [[8,0.569],[8.5,0.529],[9,0.564],[9.5,0.451],[10,0.551],[10.5,0.502],[11,0.604],[11.5,0.521]];
    // LM-generated targets, mean per 1-bit bin, plotted at the bin centre.
    var LM = [[5.5,0.010],[6.5,0.017],[7.5,0.011],[8.5,0.007],[9.5,0.009],[10.5,0.009],[11.5,0.008],[12.5,0.010]];

    var narrow = body.clientWidth > 0 && body.clientWidth < 480;
    var W = narrow ? 370 : 640, H = narrow ? 240 : 236, L = narrow ? 40 : 46, R = 12, T = 10, B = 38, XMAX = 17, YMAX = 5.2;
    function x(v) { return L + v / XMAX * (W - L - R); }
    function y(v) { return T + (1 - v / YMAX) * (H - T - B); }
    function line(data, cls) {
      return s('polyline', { 'class': 'dp-line ' + cls, points: data.map(function (p) { return x(p[0]).toFixed(1) + ',' + y(p[1]).toFixed(1); }).join(' ') });
    }

    var svg = s('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Approximation loss against target entropy for three kinds of target distribution' });
    [0, 1, 2, 3, 4, 5].forEach(function (t) {
      svg.appendChild(s('line', { 'class': t ? 'dp-grid' : 'dp-axis', x1: L, x2: W - R, y1: y(t), y2: y(t) }));
      svg.appendChild(s('text', { 'class': 'dp-tick', x: L - 7, y: y(t), 'text-anchor': 'end', 'dominant-baseline': 'central', text: String(t) }));
    });
    (narrow ? [0, 4, 8, 12, 16] : [0, 2, 4, 6, 8, 10, 12, 14, 16]).forEach(function (t) {
      svg.appendChild(s('text', { 'class': 'dp-tick', x: x(t), y: H - B + 15, 'text-anchor': 'middle', text: String(t) }));
    });
    svg.appendChild(s('text', { 'class': 'dp-tick', x: (L + W - R) / 2, y: H - 4, 'text-anchor': 'middle', text: 'Target entropy (bits)' }));
    svg.appendChild(s('text', { 'class': 'dp-tick', transform: 'translate(12,' + ((T + H - B) / 2) + ') rotate(-90)', 'text-anchor': 'middle', text: 'Loss (KL, bits)' }));
    var cursor = s('line', { 'class': 'dp-cursor', y1: T, y2: H - B });
    svg.appendChild(cursor);
    svg.appendChild(line(VANILLA, 'dp-van'));
    svg.appendChild(line(OUTLIER, 'dp-out'));
    svg.appendChild(line(LM, 'dp-lm'));
    var dotV = s('circle', { 'class': 'dp-dot dp-van', r: 4.5 });
    var dotO = s('circle', { 'class': 'dp-dot dp-out', r: 4.5 });
    var dotL = s('circle', { 'class': 'dp-dot dp-lm', r: 4.5 });
    fill(svg, null, [dotV, dotO, dotL]);

    var slider = h('input', { type: 'range', 'class': 'dp-slider', min: '0', max: '16.5', step: '0.5', value: REDUCED ? '9' : '0', 'aria-label': 'Target entropy in bits' });
    var head = h('p', { 'class': 'dp-head' });
    var rV = h('span'), rO = h('span'), rL = h('span');
    function row(cls, name, value) {
      return h('div', { 'class': 'dp-read' }, [h('i', { 'class': 'dp-key ' + cls }), h('b', { text: name }), value]);
    }

    var play = h('button', { type: 'button', 'class': 'demo-btn demo-play' });
    body.parentNode.insertBefore(h('div', { 'class': 'demo-controls' }, [
      play, h('span', { 'class': 'demo-hint', text: 'or drag the slider yourself' })
    ]), body);

    fill(body, null, [
      h('div', { 'class': 'dp-chart' }, svg),
      slider,
      head,
      row('dp-van', 'Constructed target', rV),
      row('dp-out', 'With one outlier token', rO),
      row('dp-lm', 'LM-generated target', rL)
    ]);

    function place(dot, px, py, show) {
      dot.style.display = show ? '' : 'none';
      if (show) { dot.setAttribute('cx', px); dot.setAttribute('cy', py); }
    }

    function at(e) {
      var bin = Math.floor(e);
      return {
        v: VANILLA[Math.round(e * 2)],
        o: OUTLIER.filter(function (p) { return p[0] === e; })[0],
        l: LM.filter(function (p) { return p[0] === bin + 0.5; })[0],
        bin: bin
      };
    }

    function readout(e) {
      var d = at(e);
      head.textContent = 'Target entropy: ' + e.toFixed(1) + ' bits (the maximum for this vocabulary is 16.97)';
      rV.textContent = 'loss ' + d.v[1].toFixed(2) + ' bits; the distribution the model produces has entropy ' + d.v[2].toFixed(2) + ' bits';
      rO.textContent = d.o ? 'loss ' + d.o[1].toFixed(2) + ' bits' : 'measured between 8 and 12 bits only';
      rO.className = d.o ? '' : 'dp-none';
      rL.textContent = d.l ? 'loss ' + d.l[1].toFixed(3) + ' bits (mean over targets between ' + d.bin + ' and ' + (d.bin + 1) + ' bits)' : 'measured between 5 and 13 bits only';
      rL.className = d.l ? '' : 'dp-none';
    }

    function update() {
      var e = parseFloat(slider.value), d = at(e);
      cursor.setAttribute('x1', x(e)); cursor.setAttribute('x2', x(e));
      place(dotV, x(e), y(d.v[1]), true);
      place(dotO, x(e), d.o ? y(d.o[1]) : 0, !!d.o);
      place(dotL, x(e), d.l ? y(d.l[1]) : 0, !!d.l);
      readout(e);
    }

    // Line the slider's travel up with the chart's x axis (the thumb is about 16px wide).
    slider.style.marginLeft = 'calc(' + (L / W * 100).toFixed(3) + '% - 8px)';
    slider.style.width = 'calc(' + (16.5 / XMAX * (W - L - R) / W * 100).toFixed(3) + '% + 16px)';
    update();
    holdHeight(body, VANILLA.length, function (k) { readout(k / 2); }, function () { readout(parseFloat(slider.value)); });

    // Sweep the target entropy from 0 to the top once, then rest at REST, where
    // all three kinds of target were measured. Setting the value from script
    // fires no input event, so an input event always means the reader.
    var REST = 11, swept = false;
    var auto = autoplay(body.parentNode, play, null, {
      wait: function () { return parseFloat(slider.value) >= 16.5 ? 1200 : 500; },
      tick: function () {
        var e = parseFloat(slider.value);
        swept = e >= 16.5;
        slider.value = String(swept ? REST : e + 0.5);
        update();
      },
      done: function () { return swept; },
      rewind: function () { swept = false; slider.value = '0'; update(); }
    });
    ['pointerdown', 'keydown'].forEach(function (ev) {
      slider.addEventListener(ev, function () { auto.pause(); });
    });
    slider.addEventListener('input', function () { auto.pause(); update(); });
  })();
})();
