/* Célian Ringwald's interactive slides, ported from the 3DArcheo deck
 * (https://cringwald.codeberg.page/3DArcheo-usecase-slides/, assets/deck.js, commit a4ba719):
 *   - CHS-ODP graph with the RupeMagna RTI and CeramiX overlays   (3DArcheo #/6)
 *   - application-profile hub around the CHS-ODP core              (3DArcheo #/9)
 *   - Ca' Nova workbook → graphlets → CIDOC CRM modelets stepper   (3DArcheo #/crowdsource)
 * Data, texts and layout are his; only the wiring changed: a reveal.js plugin (registered
 * after RevealXDig), image paths, and slides with data-fit-refs keep their .frame above
 * the reference band whatever its height. */
window.RevealProfiles = (() => {
  const SVGNS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.append(n);
    return n;
  };
  const text = (parent, x, y, str, cls) => { const t = el('text', { x, y, class: cls || '' }, parent); t.textContent = str; return t; };
  // clicks and keys inside widgets must not move the deck
  const trap = node => ['click', 'keydown', 'wheel', 'pointerdown'].forEach(ev => node.addEventListener(ev, e => {
    if (ev === 'keydown' && !['Enter', ' ', '+', '-', '=', '_'].includes(e.key)) return;
    e.stopPropagation();
  }));

  // ───────── CHS-ODP graph, redrawn from orig/Diagramme sans nom-Pagina-1.drawio.svg ─────────
  // Profile overlays list the classes of orig/rupemagna-rti-1_7-global.ttl and orig/ceramic_ontology(1).ttl
  // that specialise (or hook into) each CHS-ODP class.
  const LAYERS = {
    survey: { c: 'var(--l-survey)', name: 'Survey layer', txt: 'Every survey starts within a <code>CulturalHeritageProject</code> and targets a <code>CulturalProperty</code>; sampling produces samples that are part of it.' },
    obs: { c: 'var(--l-obs)', name: 'Observation layer', txt: 'Individual acts of observing, grouped in collections, using a <code>Method</code> on a <code>FeatureOfInterest</code> and producing <code>Results</code>, with agent roles and time.' },
    tech: { c: 'var(--l-tech)', name: 'Technical layer', txt: 'The <code>EquipmentConfiguration</code> used by the survey: hardware such as the RTI dome and camera, and software such as RelightLab.' },
    interp: { c: 'var(--l-interp)', name: 'Interpretation layer', txt: 'An <code>Interpretation</code>, based on observations (or on other interpretations), supports a <code>Claim</code>.' },
  };
  const NODES = {
    project: ['chs:CulturalHeritageProject', 770, 163, 'survey'], desc: ['dul:Description', 985, 173, 'survey', 1],
    survey: ['chs:CulturalHeritageSurvey', 770, 273, 'survey'], prop: ['chs:CulturalProperty', 1325, 273, 'survey'],
    sampling: ['chs:Sampling', 1165, 453, 'survey'], sample: ['chs:Sample', 1365, 453, 'survey'],
    equip: ['chs:Equipment', 140, 217, 'tech'], conf: ['chs:EquipmentConfiguration', 360, 284, 'tech'],
    hw: ['chs:Hardware', 45, 328, 'tech'], sw: ['chs:Software', 225, 328, 'tech'],
    time: ['chs:TemporalEntity', 340, 383, 'obs'], foi: ['chs:FeatureOfInterest', 285, 453, 'obs'],
    obs: ['chs:Observation', 585, 453, 'obs'], coll: ['chs:ObservationCollection', 770, 453, 'obs'],
    oprop: ['chs:ObservableProperty', 280, 535, 'obs'], sit: ['dul:Situation', 440, 613, 'obs', 1],
    result: ['chs:Result', 630, 613, 'obs'], role: ['AgentRole', 870, 600, 'obs', 1], method: ['chs:Method', 1005, 603, 'obs'],
    interp: ['chs:Interpretation', 995, 453, 'interp'], claim: ['chs:Claim', 1175, 579, 'interp'],
  };
  const EDGES = [
    ['project', 'survey', 'hasSurvey'], ['survey', 'desc', 'subClassOf', 1], ['survey', 'conf', 'usesEquipmentConfiguration'],
    ['conf', 'equip', 'usesEquipment'], ['hw', 'equip', 'subClassOf', 1], ['sw', 'equip', 'subClassOf', 1],
    ['survey', 'prop', 'isSurveyOn'], ['survey', 'time', 'hasTemporalEntity'], ['survey', 'obs', 'hasObservation'],
    ['survey', 'coll', 'hasObservationCollection'], ['survey', 'role', 'hasAgentRole'], ['survey', 'method', 'usesMethod'],
    ['survey', 'interp', 'hasInterpretation'], ['survey', 'sampling', 'hasSampling'], ['sampling', 'sample', 'produces'],
    ['sample', 'prop', 'isPartOf'], ['interp', 'interp', 'basedOn'], ['interp', 'obs', 'basedOn'], ['interp', 'claim', 'supports'],
    ['obs', 'time', 'hasTemporalEntity'], ['obs', 'foi', 'hasFeatureOfInterest'], ['obs', 'oprop', 'hasObservableProperty'],
    ['obs', 'sit', 'subClassOf', 1], ['obs', 'result', 'hasResult'], ['obs', 'role', 'hasAgentRole'], ['obs', 'method', 'usesMethod'],
    ['coll', 'obs', 'hasMember'], ['coll', 'role', 'hasAgentRole'],
  ];
  // [odp node, class label, superclasses as declared in the TTL, placement]
  const PROFILES = {
    rti: { c: 'var(--num)', name: 'RupeMagna RTI application profile', meta: 'v1.7 · 875 triples · 12 local classes · aligned to CRMdig and ArCo', url: 'https://codeberg.org/infinity-project/rupe-magna-rti-ontology', chips: [
      ['survey', 'RTI Survey', 'chs:CulturalHeritageSurvey, crmdig:D2 Digitization Process'],
      ['coll', 'Raw Capture Set', 'chs:ObservationCollection, crmdig:D9 Data Object — the 48 RAW images'],
      ['method', 'RTI Method', 'chs:Method'],
      ['prop', 'Rock Art Figure', 'arco:ArchaeologicalProperty, crm:E25 Human-Made Feature — F01–F11'],
      ['role', 'Photographer role', 'roapit:Role'], ['role', 'Analyst role', 'roapit:Role'],
      ['result', 'Developed Image Set', 'crmdig:D9 Data Object — the 48 JPEGs'], ['result', 'RTI Model', 'crmdig:D9 Data Object — PTM / HSH'],
      ['sw', 'RAW Development', 'crmdig:D10 Software Execution', -70], ['sw', 'RTI Fitting', 'crmdig:D10 Software Execution', -70],
    ] },
    cer: { c: 'var(--lilac)', name: 'CeramiX · Ceramic Parallels Knowledge Graph', meta: '808 triples · 18 classes · 17 properties · CIDOC-CRM, CRMarchaeo, CRMsci, CRMinf', url: 'https://codeberg.org/cringwald/CeramiX_onto', chips: [
      ['survey', 'Ceramic Excavation Survey', 'chs:CulturalHeritageSurvey, crm:E7 Activity — surveyCoversUS ⊑ chs:isSurveyOn'],
      ['obs', 'Archaeological Observation', 'chs:Observation, crmsci:S4 Observation'],
      ['interp', 'Archaeological Belief Adoption', 'chs:Interpretation, crminf:I7 Belief Adoption'],
      ['interp', 'evidence: Parallel · Atlas Entry', 'is_based_on_evidence ⊑ chs:basedOn, crminf:J7'],
      ['foi', 'Stratigraphic Unit', 'chs:FeatureOfInterest, crmarchaeo:A8 — isAnteriorTo / isPosteriorTo', 'left'],
      ['foi', 'Architectural Unit', 'ckg:StratigraphicUnit', 'left'],
      ['prop', 'Fragment', 'chs:CulturalProperty, crm:E22 Human-Made Object'], ['prop', 'Vase', 'chs:CulturalProperty, crm:E22 Human-Made Object'],
    ] },
  };

  function odpGraph(root) {
    const info = root.querySelector('.odp-info');
    const svg = el('svg', { viewBox: '-10 128 1440 590', class: 'odpg', role: 'group', 'aria-label': 'Cultural Heritage Survey ODP: classes and relations' }, root.querySelector('.odp-graph'));
    const gE = el('g', {}, svg), gN = el('g', {}, svg), gC = el('g', {}, svg), gL = el('g', {}, svg);
    const box = {};
    for (const [k, [label, x, y, layer, imp]] of Object.entries(NODES)) box[k] = { x, y, w: Math.max(90, label.length * 6.7 + 18), h: 38, label, layer, imp };
    const clip = (a, b, pad = 0) => {  // point where the segment a→b leaves rect a
      const dx = b.x - a.x, dy = b.y - a.y;
      const t = Math.min(dx ? (a.w / 2 + pad) / Math.abs(dx) : Infinity, dy ? (a.h / 2 + pad) / Math.abs(dy) : Infinity);
      return [a.x + dx * t, a.y + dy * t];
    };
    const edges = EDGES.map(([f, t, lbl, sub]) => {
      const A = box[f], B = box[t];
      let d, lx, ly;
      if (f === t) { d = `M${A.x + 30} ${A.y - 20} C${A.x + 30} ${A.y - 62} ${A.x + 110} ${A.y - 62} ${A.x + 110} ${A.y - 30} L${A.x + 86} ${A.y - 2}`; lx = A.x + 70; ly = A.y - 58; }
      else { const [x1, y1] = clip(A, B), [x2, y2] = clip(B, A, 3); d = `M${x1} ${y1} L${x2} ${y2}`; lx = (x1 + x2) / 2; ly = (y1 + y2) / 2 - 5; }
      const p = el('path', { d, class: `ed${sub ? ' sub' : ''}` }, gE);
      const l = text(gL, lx, ly, sub ? 'rdfs:subClassOf' : `chs:${lbl}`, 'el');
      return { f, t, lbl, sub, p, l };
    });
    const state = { node: null, layer: null, profile: null };
    const nodes = {};
    for (const [k, b] of Object.entries(box)) {
      const g = el('g', { class: `nd${b.imp ? ' imp' : ''}`, tabindex: 0, role: 'button', 'aria-label': b.label, style: `--c:${LAYERS[b.layer].c}` }, gN);
      el('rect', { x: b.x - b.w / 2, y: b.y - b.h / 2, width: b.w, height: b.h, rx: 7 }, g);
      text(g, b.x, b.y, b.label);
      const pick = e => { e.stopPropagation(); state.node = state.node === k ? null : k; state.layer = null; render(); };
      g.addEventListener('click', pick);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e); } });
      nodes[k] = g;
    }
    // profile chips hanging off the class they specialise
    for (const [pk, P] of Object.entries(PROFILES)) {
      const count = {};
      P.chips.forEach(([k, label, , place]) => {
        const b = box[k], i = count[k] = (count[k] ?? -1) + 1, w = label.length * 7 + 20, left = place === 'left';
        const cx = left ? b.x - b.w / 2 - 14 - w / 2 : b.x + (typeof place === 'number' ? place : 0);
        const cy = left ? b.y - 12 + i * 26 : b.y + b.h / 2 + 18 + i * 26;
        const g = el('g', { class: `chip ${pk}`, style: `--pc:${P.c}` }, gC);
        if (i === 0) el('line', left ? { x1: b.x - b.w / 2, y1: b.y, x2: cx + w / 2, y2: cy } : { x1: b.x, y1: b.y + b.h / 2, x2: cx, y2: cy - 11 }, g);
        el('rect', { x: cx - w / 2, y: cy - 11, width: w, height: 22, rx: 11 }, g);
        text(g, cx, cy, label);
      });
    }
    const rel = k => [
      ...edges.filter(e => e.f === k).map(e => `${e.sub ? 'subClassOf' : e.lbl} → ${box[e.t].label}`),
      ...edges.filter(e => e.t === k && e.f !== k).map(e => `${e.sub ? 'subClassOf' : e.lbl} ← ${box[e.f].label}`),
    ];
    function render() {
      const { node, layer, profile } = state;
      svg.classList.toggle('focus', !!(node || layer));
      svg.dataset.profile = profile || '';
      const hiN = new Set();
      edges.forEach(e => {
        const on = node ? (e.f === node || e.t === node) : layer ? (box[e.f].layer === layer && box[e.t].layer === layer) : false;
        e.p.classList.toggle('hi', on); e.l.classList.toggle('hi', on);
        if (on) { hiN.add(e.f); hiN.add(e.t); }
      });
      for (const [k, g] of Object.entries(nodes)) {
        g.classList.toggle('sel', k === node);
        g.classList.toggle('hi', k === node || hiN.has(k) || box[k].layer === layer);
      }
      root.querySelectorAll('[data-layer]').forEach(b => b.classList.toggle('on', b.dataset.layer === layer));
      root.querySelectorAll('[data-profile]').forEach(b => b.classList.toggle('on', b.dataset.profile === profile));
      const P = profile && PROFILES[profile];
      let html;
      if (node) {
        const b = box[node], L = LAYERS[b.layer];
        info.style.setProperty('--c', L.c);
        const spec = P ? P.chips.filter(c => c[0] === node) : [];
        html = `<b>${b.label}</b> <span class="m">· ${L.name}${b.imp ? ' · imported pattern' : ''}</span><br>` + rel(node).join(' · ') +
          (spec.length ? `<br><b style="color:${P.c}">${P.name.split(' ·')[0]}:</b> ` + spec.map(c => `${c[1]} <span class="m">⊑ ${c[2]}</span>`).join(' · ') : '');
      } else if (layer) {
        const L = LAYERS[layer]; info.style.setProperty('--c', L.c);
        html = `<b>${L.name}</b><br>${L.txt}`;
      } else if (P) {
        info.style.setProperty('--c', P.c);
        html = `<b>${P.name}</b> <span class="m">· ${P.meta} · </span><a href="${P.url}" target="_blank" rel="noopener">${P.url.replace('https://', '')}</a><br>` + P.chips.map(c => `${c[1]} <span class="m">⊑ ${c[2].split(' — ')[0]}</span>`).join(' · ');
      } else {
        info.style.removeProperty('--c');
        html = `<b>Cultural Heritage Survey ODP</b> <span class="m">· aligned with CIDOC-CRM, ArCo and DOLCE UltraLight</span><br>Click a class to see its relations, a layer to highlight it, or overlay an application profile to see which classes specialise the pattern.`;
      }
      info.innerHTML = html;
    }
    root.querySelectorAll('[data-layer]').forEach(b => b.addEventListener('click', () => { state.layer = state.layer === b.dataset.layer ? null : b.dataset.layer; state.node = null; render(); }));
    root.querySelectorAll('[data-profile]').forEach(b => b.addEventListener('click', () => { state.profile = state.profile === b.dataset.profile ? null : b.dataset.profile; render(); }));
    svg.addEventListener('click', () => { state.node = null; state.layer = null; render(); });
    trap(root);
    render();
  }

  // ───────── Application-profile hub ─────────
  const HUB = [
    { k: 'rti', t: 'RTI survey', s: 'Rupe Magna', st: 'done', c: 'var(--sun)', html: `<h3>RTI-survey profile</h3><p>A specific technique and its processing workflow: the RupeMagna application profile presented today.</p><p><a href="https://codeberg.org/infinity-project/rupe-magna-rti-ontology" target="_blank" rel="noopener">codeberg.org/infinity-project/rupe-magna-rti-ontology</a></p>` },
    { k: 'cer', t: 'Ceramic survey', s: 'analytic workflow', st: 'wip', c: 'var(--kw)', html: `<h3>Ceramic-survey profile</h3><p>A specific analytic workflow: nomenclature, typology, atlas and parallels, as seen in the lab at Ca' Nova.</p><p>The CeramiX Ceramic Parallels KG already has 18 classes and 17 properties: stratigraphic units and their anterior / posterior relations, fragments and vases, observations, and belief adoptions based on parallels and atlas entries.</p><p><a href="https://codeberg.org/cringwald/CeramiX_onto" target="_blank" rel="noopener">codeberg.org/cringwald/CeramiX_onto</a></p>` },
    { k: 'zoo', t: 'Zooarchaeology', s: 'point of view', st: 'idea', c: 'var(--str)', html: `<h3>Zooarchaeologist's view</h3><p>Integrate the analysis of faunal remains as another perspective on the same stratigraphic units.</p>` },
    { k: 'bot', t: 'Archaeobotany', s: 'point of view', st: 'idea', c: 'var(--str)', html: `<h3>Archaeobotanist's view</h3><p>Integrate plant remains and their sampling as their own observation workflow.</p>` },
    { k: 'geo', t: 'Geology', s: 'point of view', st: 'idea', c: 'var(--str)', html: `<h3>Geologist's view</h3><p>Integrate the geological reading of deposits and landscape.</p>` },
    { k: 'pho', t: 'Photogrammetry', s: 'field method', st: 'idea', c: 'var(--num)', html: `<h3>Photogrammetry</h3><p>New methods used on the ground: the same survey / equipment / result pattern as RTI, with different parameters.</p>` },
    { k: 'scan', t: '3D scan', s: 'field method', st: 'idea', c: 'var(--num)', html: `<h3>3D scanning</h3><p>Another acquisition technique whose configuration must be recorded to make results reproducible.</p>` },
    { k: 'tr', t: 'Processing', s: 'transformations', st: 'idea', c: 'var(--lilac)', html: `<h3>New transformation processes</h3><p>Integrate new processing and transformation steps between acquisition and publication.</p>` },
  ];
  function hub(root) {
    const host = root.querySelector('[data-hub-svg]'), pane = root.querySelector('.hub-panel');
    const svg = el('svg', { viewBox: '0 0 600 520', class: 'hubg', role: 'group', 'aria-label': 'Application profiles around the CHS-ODP core' }, host);
    const cx = 300, cy = 260, rad = 195;
    const nodes = HUB.map((h, i) => {
      const a = -Math.PI / 2 + i * 2 * Math.PI / HUB.length;
      return { ...h, x: cx + rad * Math.cos(a), y: cy + rad * Math.sin(a) };
    });
    nodes.forEach(n => el('line', { x1: cx, y1: cy, x2: n.x, y2: n.y, class: `spoke ${n.st}` }, svg));
    const core = el('g', { class: 'core' }, svg);
    el('circle', { cx, cy, r: 66 }, core); text(core, cx, cy - 2, 'CHS-ODP'); text(core, cx, cy + 16, 'core pattern').setAttribute('style', 'font-size:11px;font-weight:400;fill:#a3a3a3');
    const intro = `<h3>One pattern, many profiles</h3><p>The RTI profile is only the first. Each technique and each specialist's perspective on an excavation can become its own application profile on the same core. Click a node.</p><div class="legend"><span><i></i>available</span><span><i class="wip"></i>in progress</span><span><i class="idea"></i>envisioned</span></div>`;
    const show = n => {
      svg.querySelectorAll('.n').forEach(g => g.classList.toggle('on', g.dataset.k === n.k));
      pane.style.setProperty('--c', n.c); pane.innerHTML = n.html + intro.slice(intro.indexOf('<div class="legend">'));
    };
    nodes.forEach(n => {
      const g = el('g', { class: `n ${n.st}`, tabindex: 0, role: 'button', 'aria-label': n.t, 'data-k': n.k, style: `--c:${n.c}` }, svg);
      el('circle', { cx: n.x, cy: n.y, r: 50 }, g);
      text(g, n.x, n.y + 1, n.t); text(g, n.x, n.y + 16, n.s, 's');
      g.addEventListener('click', () => show(n));
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(n); } });
    });
    pane.innerHTML = intro;
    trap(root);
  }

  // hidden fragments drive a stepper: → advances it, show(i) paints step i; returns a jump-to-step function for clicks
  function stepper(reveal, root, show) {
    const slide = root.closest('section'), frags = [...root.querySelectorAll('.step-f')];
    const sync = () => show(frags.filter(f => f.classList.contains('visible')).length);
    reveal.on('fragmentshown', e => { if (frags.includes(e.fragment)) sync(); });
    reveal.on('fragmenthidden', e => { if (frags.includes(e.fragment)) sync(); });
    reveal.on('slidechanged', e => { if (e.currentSlide === slide) sync(); });
    reveal.on('ready', e => { if (e.currentSlide === slide) sync(); });
    sync();
    return i => reveal.navigateFragment(i - 1);
  }

  // ───────── Crowdsourcing: the Ca' Nova metadata workbook as a draft schema, cut into graphlets ─────────
  // Extracted from CaNova_Metadata.xlsx (template v4): one node per record sheet 01–30, one edge per "→ sheet" column.
  // Draft classes are the ones the workbook's README proposes. References to 02_Actor (who recorded what) are not drawn.
  const GRAPHLETS = {  // key: [label, colour, column, row, example competency question]
    ctx: ['Site & campaign', 'var(--lilac)', 0, 0, 'Which trenches and sectors were opened in a given campaign?'],
    str: ['Stratigraphy', 'var(--sun)', 1, 0, 'Which units cover, cut or fill a given unit, and who recorded it?'],
    fnd: ['Finds & samples', 'var(--str)', 2, 0, 'Which finds and samples come from a given unit, and how were they dated?'],
    ppl: ['People & instruments', 'var(--kw)', 0, 1, 'Who took part in which campaign, in which role, with which instrument?'],
    srv: ['Survey & acquisition', 'var(--num)', 1, 1, 'Which sessions surveyed a given unit, with which instrument and parameters?'],
    doc: ['Documents & 3D', 'var(--red)', 2, 1, 'Which photos, drawings and 3D models document a given unit, and what were they derived from?'],
  };
  // [sheet, label, draft class, columns, rows filled, graphlet, col, row, short class]
  const SHEETS = [
    [1, 'Site', 'crm:E27_Site', 14, 1, 'ctx', 0, 0], [5, 'Excavation', 'crmarchaeo:A9_Archaeological_Excavation', 16, 2, 'ctx', 1, 0, 'A9 Archaeol. Excavation'],
    [4, 'Phase', 'crm:E4_Period', 15, 2, 'ctx', 0, 1], [6, 'Excavation object', 'crm:E53_Place / crmarchaeo:A2', 12, 6, 'ctx', 1, 1, 'E53 Place / A2'],
    [2, 'Actor', 'crm:E39_Actor', 13, 34, 'ppl', 0, 0], [7, 'Actor × campaign', 'crm:E7_Activity', 4, 12, 'ppl', 1, 0],
    [3, 'Instrument', 'crm:E22_Human-Made_Object', 10, 0, 'ppl', 0, 1], [8, 'Instr. × campaign', 'crm:E7_Activity', 3, 0, 'ppl', 1, 1],
    [10, 'Cut morphology', 'crmarchaeo:A3_Stratigraphic_Interface', 9, 0, 'str', 0, 0, 'A3 Stratigr. Interface'], [12, 'Archaeological obj.', 'crmarchaeo:A6_Group_Declaration_Event', 14, 0, 'str', 1, 0, 'A6 Group Declaration'],
    [9, 'Unità stratigrafica', 'crmarchaeo:A8_Stratigraphic_Unit', 73, 31, 'str', 0, 1], [11, 'Stratigr. relations', 'crmarchaeo:AP11 / AP12', 6, 127, 'str', 1, 1, 'AP11 / AP12'],
    [13, 'Observation event', 'crmsci:S4_Observation', 15, 0, 'str', 0, 2],
    [15, 'Find', 'crm:E19_Physical_Object', 29, 0, 'fnd', 0, 0], [18, 'Sample', 'crmsci:S13_Sample', 26, 0, 'fnd', 1, 0],
    [17, 'Conservation', 'crm:E11_Modification', 12, 0, 'fnd', 0, 1], [19, 'Dating', 'crmsci:S19_Encounter_Event / crm:E16_Measurement', 17, 0, 'fnd', 1, 1, 'S19 Encounter / E16'],
    [16, 'Bulk find tally', 'crm:E19_Physical_Object', 9, 0, 'fnd', 0, 2],
    [22, 'ETS point', 'crmsci:S21_Measurement', 19, 0, 'srv', 0, 0], [25, 'Photogrammetry', 'crmdig:D9_Data_Object', 8, 0, 'srv', 1, 0],
    [20, 'Survey session', 'crmsci:S4_Observation', 17, 25, 'srv', 0, 1], [21, 'Survey point', 'crmsci:S21_Measurement', 20, 0, 'srv', 1, 1],
    [26, 'Lidar', 'crmdig:D9_Data_Object', 6, 0, 'srv', 0, 2], [27, 'Structured light', 'crmdig:D9_Data_Object', 6, 0, 'srv', 1, 2],
    [24, 'Elenco fotografico', 'crm:E31_Document', 22, 320, 'doc', 0, 0], [14, 'Diario di scavo', 'crm:E31_Document', 18, 0, 'doc', 1, 0],
    [23, 'Document', 'crm:E31_Document', 35, 0, 'doc', 0, 1], [28, '3D model', 'crmdig:D9_Data_Object', 14, 0, 'doc', 1, 1],
    [29, 'Ortomodello', 'crmdig:D9_Data_Object', 5, 0, 'doc', 0, 2], [30, 'Model comparison', 'crmdig:D9_Data_Object', 10, 0, 'doc', 1, 2],
  ];
  // [from sheet, to sheet, referencing columns]
  const REFS = [[4, 4, 'Parent_Phase_ID'], [5, 1, 'Site_ID'], [6, 5, 'Excavation_ID'], [6, 6, 'Parent_Excavation_Object_ID'], [7, 2, 'Actor_ID'], [7, 5, 'Excavation_ID'], [8, 3, 'Instrument_ID'], [8, 5, 'Excavation_ID'],
    [9, 4, 'Periodo, Fase'], [9, 5, 'Excavation_ID'], [9, 6, 'Excavation_Object_ID'], [9, 12, 'Archaeological_Object_ID'], [9, 23, 'Piante, Prospetti, Sezioni, Fotografie'], [10, 9, 'SU_ID'], [11, 9, 'SU_A_ID, SU_B_ID'], [12, 4, 'Phase_ID'],
    [13, 5, 'Excavation_ID'], [13, 6, 'Excavation_Object_ID'], [13, 9, 'SU_ID'], [14, 6, 'Excavation_Object_ID'], [14, 9, 'SU_Opened, SU_Excavated'], [14, 23, 'Documents_Produced, Document_ID'],
    [15, 9, 'SU_ID_Origin'], [15, 14, 'Diary_ID'], [15, 21, 'Point_ID'], [15, 23, 'Document_IDs'], [16, 9, 'SU_ID'], [17, 15, 'Find_ID'], [17, 23, 'Document_IDs'],
    [18, 9, 'SU_ID_Origin'], [18, 14, 'Diary_ID'], [18, 21, 'Point_ID'], [18, 23, 'Analysis_Result_Document_ID'], [19, 18, 'Sample_ID'], [19, 23, 'Result_Document_ID'],
    [20, 3, 'Instrument_ID'], [20, 6, 'Excavation_Object_IDs'], [20, 9, 'SU_IDs'], [20, 20, 'Related_Session'], [20, 21, 'GCP_Reference'], [20, 23, 'Output_Document_IDs'],
    [21, 3, 'Instrument_ID'], [21, 6, 'Excavation_Object_ID'], [21, 9, 'SU_ID'], [21, 20, 'Survey_Session_ID'], [22, 3, 'Instrument_ID'], [22, 20, 'Survey_Session_ID'], [22, 21, 'Promoted_To_Point_ID'],
    [23, 3, 'Instrument_ID'], [23, 5, 'Excavation_ID'], [23, 6, 'Excavation_Object_IDs'], [23, 9, 'SU_IDs'], [23, 12, 'Archaeological_Object_IDs'], [23, 14, 'Diary_ID'], [23, 15, 'Find_IDs'], [23, 18, 'Sample_IDs'], [23, 20, 'Survey_Session_ID'],
    [24, 3, 'Instrument_ID'], [24, 6, 'Excavation_Object_ID'], [24, 9, 'SU_IDs'], [24, 15, 'Find_IDs'], [24, 23, 'Document_ID'], [25, 20, 'Survey_Session_ID'], [26, 20, 'Survey_Session_ID'], [27, 20, 'Survey_Session_ID'],
    [28, 23, 'Document_ID, Derived_From_Document_ID'], [29, 23, 'Document_ID'], [30, 23, 'Model_A_Document_ID, Model_B_Document_ID']];

  function schema(reveal, root) {
    const bar = root.querySelector('.sch-bar'), pane = root.querySelector('.sch-panel');
    const NW = 122, NH = 44, CW = 268, CH = 194;
    const svg = el('svg', { viewBox: '-4 -4 848 452', class: 'schg', role: 'group', 'aria-label': 'Draft schema of the Ca\' Nova metadata workbook: 30 record sheets and the references between them, grouped into six graphlets' }, root.querySelector('.sch-svg'));
    const gH = el('g', {}, svg), gE = el('g', {}, svg), gN = el('g', {}, svg);
    const pad = n => String(n).padStart(2, '0');
    const short = c => c.replace(/\w+:/g, '').replace(/_/g, ' ');
    const N = {};
    SHEETS.forEach(([n, label, cls, cols, rows, g, c, r, sc]) => {
      const [, , gc, gr] = GRAPHLETS[g], few = SHEETS.filter(s => s[5] === g).length < 5;
      N[n] = { n, label, cls, cols, rows, g, sc: sc || short(cls), x: gc * 286 + 8 + c * (NW + 8) + NW / 2, y: gr * 250 + 26 + (few ? 28 : 0) + r * (NH + 12) + NH / 2 };
    });
    const hulls = {};
    for (const [k, [label, colour, gc, gr]] of Object.entries(GRAPHLETS)) {
      const g = el('g', { class: 'hull', tabindex: 0, role: 'button', 'aria-label': `Graphlet: ${label}`, style: `--c:${colour}` }, gH);
      el('rect', { x: gc * 286, y: gr * 250, width: CW, height: CH, rx: 14 }, g);
      text(g, gc * 286 + 12, gr * 250 + 17, label);
      hulls[k] = g;
    }
    // where the segment p → q leaves p's box
    const clip = (p, q) => {
      const dx = q.x - p.x, dy = q.y - p.y, t = Math.min(dx ? NW / 2 / Math.abs(dx) : 9, dy ? NH / 2 / Math.abs(dy) : 9);
      return [p.x + dx * t, p.y + dy * t];
    };
    const edges = REFS.map(([a, b, cols]) => {
      const p = N[a], q = N[b], same = p.g === q.g;
      let d;
      if (a === b) d = `M${p.x + 38} ${p.y - NH / 2} C${p.x + 38} ${p.y - NH / 2 - 16} ${p.x + NW / 2 + 16} ${p.y - NH / 2 - 14} ${p.x + NW / 2} ${p.y - 8}`;
      else {
        const [x1, y1] = clip(p, q), [x2, y2] = clip(q, p);
        d = `M${x1} ${y1} Q${(x1 + x2) / 2 - (y2 - y1) * .08} ${(y1 + y2) / 2 + (x2 - x1) * .08} ${x2} ${y2}`;
      }
      return { a, b, cols, same, p: el('path', { d, class: `e ${same ? 'in' : 'x'}`, style: `--c:${GRAPHLETS[p.g][1]}` }, gE) };
    });
    Object.values(N).forEach(n => {
      const g = el('g', { class: 'n', tabindex: 0, role: 'button', 'aria-label': `Sheet ${pad(n.n)}: ${n.label}`, style: `--c:${GRAPHLETS[n.g][1]}` }, gN);
      el('rect', { x: n.x - NW / 2, y: n.y - NH / 2, width: NW, height: NH, rx: 7 }, g);
      text(g, n.x - NW / 2 + 9, n.y - 3, n.label);
      text(g, n.x - NW / 2 + 9, n.y + 13, `${pad(n.n)} · ${n.cols} columns`, 'd');
      text(g, n.x - NW / 2 + 9, n.y + 13, n.sc, 'c');
      n.el = g;
    });
    const cross = edges.filter(e => !e.same).length;
    const STAGES = [
      ['Draft schema', 'A first draft, straight from the field record', `The Ca' Nova metadata workbook, drawn as a graph: one box per record sheet, one arrow per column that points to another sheet.`,
        `<div class="sch-stats"><div><b>${SHEETS.length}</b>record sheets</div><div><b>${SHEETS.reduce((s, x) => s + x[3], 0)}</b>columns</div><div><b>${REFS.length}</b>links between sheets</div><div><b>58</b>controlled vocabularies</div></div><p class="m">Not drawn: the 41 columns pointing to the Actor register (who recorded what).</p>`],
      ['Graphlets', 'Cut into six graphlets', `Too large to model in one go: each graphlet is a coherent piece that <b>one student group</b> can own. Dashed arrows are the ${cross} seams where the pieces will have to meet again.`,
        `<div class="sch-gl">${Object.entries(GRAPHLETS).map(([k, [label, colour]]) => { const s = SHEETS.filter(x => x[5] === k); return `<button data-g="${k}" style="--c:${colour}"><b>${label}</b><span>${s.length} sheets · ${s.reduce((t, x) => t + x[3], 0)} cols</span></button>`; }).join('')}</div>`],
      ['CIDOC CRM modelets', 'One group, one graphlet, one modelet', `Each group develops its graphlet with CIDOC CRM, following <b>SAMOD</b>. The classes on the boxes are the workbook's first guess, to be challenged.`,
        `<ol class="sch-samod"><li><b>1</b><span><strong>Modelet</strong>: scenario, competency questions, glossary; sheets become classes, columns become properties</span></li><li><b>2</b><span><strong>Merge</strong> with the shared model, at the seams</span></li><li><b>3</b><span><strong>Refactor</strong>: reuse, alignment, documentation</span></li></ol>
         <div class="sch-xd"><img src="assets/img/xdig-logo.png" alt="X-DigCheck logo"><span><b>X-DigCheck at every iteration</b><br>model test: SHACL shapes · data test: sheet rows as RDF · query test: competency questions as SPARQL</span></div>`],
    ];
    STAGES.forEach(([label], i) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = `${i + 1} · ${label}`; bar.append(b); });
    let stage = 0, sel = null;  // sel: a sheet number or a graphlet key
    function render() {
      const node = typeof sel === 'number' ? N[sel] : null, gl = node ? null : sel;
      svg.dataset.stage = stage;
      svg.classList.toggle('focus', sel !== null);
      bar.querySelectorAll('.btn').forEach((b, i) => b.classList.toggle('on', i === stage));
      const on = e => node ? e.a === sel || e.b === sel : N[e.a].g === gl || N[e.b].g === gl;
      edges.forEach(e => e.p.classList.toggle('on', sel !== null && on(e)));
      const near = new Set(node ? edges.filter(on).flatMap(e => [e.a, e.b]) : []);
      Object.values(N).forEach(n => { n.el.classList.toggle('sel', n.n === sel); n.el.classList.toggle('nb', node ? near.has(n.n) : n.g === gl); });
      Object.entries(hulls).forEach(([k, g]) => g.classList.toggle('on', k === gl || (node && node.g === k)));
      const [, h, p, body] = STAGES[stage];
      let detail = stage === 2 ? '' : `<div class="card sch-detail"><span class="m">Click a sheet${stage ? ' or a graphlet' : ''} to see what it holds and what it points to.</span></div>`;
      if (node) {
        const out = edges.filter(e => e.a === sel && e.b !== sel).map(e => pad(e.b)), inn = edges.filter(e => e.b === sel && e.a !== sel).map(e => pad(e.a));
        detail = `<div class="card sch-detail" style="--c:${stage ? GRAPHLETS[node.g][1] : 'var(--sun)'}"><b>${pad(node.n)} · ${node.label}</b><span>draft class <code>${node.cls}</code></span>
          <span class="m">${node.cols} columns · ${node.rows ? `${node.rows} rows filled so far` : 'no rows filled yet'}</span>
          <span class="m">points to ${out.length ? out.join(', ') : 'no other sheet'} · pointed at by ${inn.length ? inn.join(', ') : 'none'}</span></div>`;
      } else if (gl) {
        const [label, colour, , , cq] = GRAPHLETS[gl], others = new Set(edges.filter(e => !e.same && on(e)).flatMap(e => [N[e.a].g, N[e.b].g]));
        others.delete(gl);
        detail = `<div class="card sch-detail" style="--c:${colour}"><b>${label}</b><span>A competency question to start from: <i>${cq}</i></span>
          <span class="m">seams with ${[...others].map(k => GRAPHLETS[k][0]).join(', ')}</span></div>`;
      }
      pane.innerHTML = `<p class="kicker">Step ${stage + 1} of ${STAGES.length}</p><h3>${h}</h3>${stage === 2 && sel !== null ? '' : `<p>${p}</p>`}${body}${detail}`;
      pane.querySelectorAll('[data-g]').forEach(b => { b.classList.toggle('on', b.dataset.g === gl); b.addEventListener('click', () => pick(b.dataset.g)); });
    }
    const pick = v => { sel = sel === v ? null : v; render(); };
    const act = (g, v) => {
      g.addEventListener('click', e => { e.stopPropagation(); pick(v); });
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(v); } });
    };
    Object.values(N).forEach(n => act(n.el, n.n));
    Object.entries(hulls).forEach(([k, g]) => act(g, k));
    svg.addEventListener('click', () => { sel = null; render(); });
    const go = stepper(reveal, root, i => { stage = i; if (!i && typeof sel !== 'number') sel = null; render(); });
    bar.querySelectorAll('.btn').forEach((b, i) => b.addEventListener('click', () => go(i)));
    trap(root);
  }

  // ───────── keep the .frame above the reference band, whatever its height ─────────
  function fitRefs(slide) {
    if (!slide || !slide.hasAttribute('data-fit-refs')) return;
    const refs = slide.querySelector(':scope > .slide-references'), frame = slide.querySelector(':scope > .frame');
    if (!refs || !frame || !refs.offsetHeight) return;
    frame.style.bottom = `${refs.offsetHeight + 12 + 16}px`;  // band sits 12px above the edge, 16px gap
  }

  return {
    id: 'profiles',
    init(reveal) {
      document.querySelectorAll('[data-odp]').forEach(odpGraph);
      document.querySelectorAll('[data-hub]').forEach(hub);
      document.querySelectorAll('[data-schema]').forEach(r => schema(reveal, r));
      const fitAll = () => document.querySelectorAll('section[data-fit-refs]').forEach(fitRefs);
      reveal.on('ready', e => { fitAll(); fitRefs(e.currentSlide); });
      reveal.on('slidechanged', e => fitRefs(e.currentSlide));
      if (document.fonts) document.fonts.ready.then(() => { fitAll(); fitRefs(reveal.getCurrentSlide()); });
    }
  };
})();
