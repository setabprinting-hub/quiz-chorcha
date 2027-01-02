// Keep link targets and filterable text available even for offscreen graphs.
// Defer only expensive SVG sanitizing, equation typesetting and plotting.
let graphObserver;
let printGraphs;
// Permit wrapping only between complete equations. A comma in a
// fraction, coordinate, matrix or decimal is part of the expression.
function graphEquation(part) {
  const tex = part.replace(/^\$\$?|\$\$?$/g, '')
    .replace(/\b([IVR])_([A-Z]{2,})\b/g, '$1_{\\mathrm{$2}}')
    .replace(/\bArea(?=_)/g, '\\mathrm{Area}')
    .replace(/(\d)\s+(mA|mV|kV|V|A|Hz|kg|cm|mm|mol|Pa)\b/g, '$1\\,\\mathrm{$2}');
  if (part.startsWith('\\(') || /\\(?:begin|left|right)\b/.test(tex)) return part;
  let depth=0, start=0;
  const pieces=[];
  for (let i=0;i<tex.length;i++) {
    if ('([{'.includes(tex[i])) depth++;
    if (')]}'.includes(tex[i])) depth--;
    if (depth || i===start) continue;
    if ((tex[i]===',' && /\s/.test(tex[i+1]) && /^[\s\w_{}\\]+\s*=/.test(tex.slice(i+1))) ||
        tex.startsWith('\\Rightarrow ',i)) {
      const comma=tex[i]===',';
      pieces.push('$'+tex.slice(start,i).trim()+'$'+(comma?', ':' '));
      start=i+Number(comma);
    }
  }
  return pieces.join('')+'$'+tex.slice(start).trim()+'$';
}

// Keep explicit TeX untouched. Group legacy runs as expressions so the
// operator, its inverse exponent, and its argument share one math baseline.
function graphCaption(text) {
  const source = String(text || '').replace(/\s*\n+\s*:/g, ': ');
  const engine = window.PallaQBEngine;
  if (!engine) return escapeHtml(source);
  const parts = source.split(/(\$\$[^$]+\$\$|\$[^$]+\$|\\\(.+?\\\))/g);
  const marked = parts.map((part, i) => {
    if (i % 2) return graphEquation(part);
    return part.replace(/[^\u0980-\u09ff,;\n$]+/g, run => {
      const expr = run.trim();
      if (!/[=√⇒→≤≥±⁰¹²³⁴⁵⁶⁷⁸⁹⁻₀-₉α-ω½¼¾∫]|[A-Za-z]_[A-Za-z0-9]|\b(?:sin|cos|tan|cot|log|ln)\b/.test(expr)) return run;
      // Keep prose, identifiers and existing commands outside auto-conversion.
      if (/\\|\b(?!Area\b|sin\b|cos\b|tan\b|cot\b|log\b|ln\b|dy\b|dx\b)[A-Za-z]{3,}\b/.test(expr)) return run;
      const tex = asciiMathToTex(expr)
        .replace(/→/g, '\\to ')
        .replace(/\bArea(?=_|\b)/g, '\\mathrm{Area}')
        .replace(/(\d)\s+(mA|mV|kV|V|A|Hz|kg|cm|mm|mol|Pa)\b/g, '$1\\,\\mathrm{$2}');
      return run.replace(expr, () => '$' + tex + '$');
    });
  }).join('');
  return engine.renderRichMathInline(marked);
}

window.PallaGraphCaption = graphCaption;

// Older saved SVGs can still have the truncated label and 320-unit canvas.
// Only repair the known legacy drawing. User-edited labels remain untouched.
function fitGraphLabels(svg, id) {
  if (!svg) return;
  if (id === 'g_kuet_1920_m09_triangles' && svg.getAttribute('viewBox') === '0 0 320 200') {
    svg.setAttribute('viewBox','0 0 346 200');
    for (const t of svg.querySelectorAll('text[y="44"]')) {
      if (t.textContent.includes('tan⁻¹...')) t.textContent = t.textContent.replace('tan⁻¹...', 'tan⁻¹(√(1−x²)/x)');
      t.setAttribute('x', t.textContent.includes('θ') ? '81' : '235');
      t.setAttribute('text-anchor','middle');
    }
  }
  for (const t of svg.querySelectorAll('text')) {
    if (t.children.length || !/\b[IVR]_[A-Z]/.test(t.textContent)) continue;
    const parts = t.textContent.split(/(?<=\b[IVR])_([A-Z]{1,3})\b/);
    t.replaceChildren(...parts.map((value,i)=>{
      if (!(i%2)) return value;
      const sub = document.createElementNS(svg.namespaceURI,'tspan');
      sub.setAttribute('baseline-shift','sub');
      sub.setAttribute('font-size','72%');
      sub.textContent = value;
      return sub;
    }));
  }
}

function graphPanel(g) {
  const id = escapeHtml(g.id);
  const subject = FORMULA_SUBJECT_META[g.subject] || FORMULA_SUBJECT_META.physics;
  const title = g.title || 'গ্রাফ';
  const action = (key, label, path) =>
    `<button class="graph-${key}-btn" type="button" data-graph-${key}="${id}" title="${label}" aria-label="${label}">
       <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>
     </button>`;
  return `<article class="graph-card plot" data-graph-id="${id}">
    <header>
      <span>${escapeHtml(subject.short)} · ${g.paper==='2'?'২য়':'১ম'} পত্র</span>
      <span>${escapeHtml(g.topic || 'সাধারণ')}</span>
    </header>
    <h3>${escapeHtml(title)}</h3>
    <div class="plot-window" aria-busy="true"></div>
    ${g.latex ? `<div class="formula-eq-box math-render">$$${escapeHtml(g.latex)}$$</div>` : ''}
    ${g.note ? `<p>${escapeHtml(g.note)}</p>` : ''}
    <footer>
      ${action('move','অন্য টপিকে সরান','M4 8h16l-4-4M20 16H4l4 4')}
      ${action('dl','SVG ডাউনলোড','M12 3v12m-5-5 5 5 5-5M4 16v3q0 2 2 2h12q2 0 2-2v-3')}
      ${action('del','গ্রাফ মুছুন','M4 6h16M10 3h4M6 9l1 10q0 2 2 2h6q2 0 2-2l1-10M10 10v6m4-6v6')}
    </footer>
  </article>`;
}

function plotGraph(card, graph) {
  const view = card.querySelector('.plot-window');
  for (const label of card.querySelectorAll('h3, p, header span+span')) {
    label.innerHTML = graphCaption(label.textContent);
  }
  const raw = graph.rawSvg || graph.svg;
  const clean = raw && window.PallaQBEngine?.sanitizeSvg?.(raw);
  if (clean) {
    view.classList.add('graph-svg-inline');
    view.dataset.zoomSvg = '1';
    view.innerHTML = clean;
    fitGraphLabels(view.querySelector('svg'),graph.id);
  } else {
    const url = raw ? sanitizeImageSrc(graph.image || '') : getGraphDataUrl(graph);
    const unavailable = () => { view.textContent = 'গ্রাফ আঁকা যায়নি। ছবি বা সমীকরণটি যাচাই করুন।'; };
    if (url) {
      const image = new Image();
      image.className = 'zoomable-media-img';
      image.alt = graph.title || 'গ্রাফ';
      image.decoding = 'async';
      image.onerror = unavailable;
      image.src = url;
      view.replaceChildren(image);
    } else unavailable();
  }
  view.removeAttribute('aria-busy');
  renderMathAll(card);
}

function showGraphPanels(grid, graphs) {
  graphObserver?.disconnect();
  if (printGraphs) window.removeEventListener('beforeprint', printGraphs);
  if (!graphs.length) {
    grid.innerHTML = '<p class="col-span-full p-6 text-center">কোনো গ্রাফ পাওয়া যায়নি। ফিল্টার বদলান বা নতুন গ্রাফ যোগ করুন।</p>';
    return;
  }
  grid.innerHTML = graphs.map(graphPanel).join('');
  const pending = new Map(Array.from(grid.children, (card,i)=>[card,graphs[i]]));
  const mount = card => {
    if (!pending.has(card) || card.parentElement !== grid) return;
    const graph = pending.get(card);
    pending.delete(card);
    observer?.unobserve(card);
    plotGraph(card,graph);
  };
  const observer = graphObserver = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) mount(entry.target);
      }, {rootMargin:'600px 0px'})
    : null;
  printGraphs = () => { for (const card of pending.keys()) mount(card); };
  window.addEventListener('beforeprint',printGraphs);
  for (const card of pending.keys()) {
    if (observer) observer.observe(card);
    else mount(card);
  }
}
