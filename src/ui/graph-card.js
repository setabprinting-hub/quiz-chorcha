// Keep link targets and filterable text available even for offscreen graphs.
// Defer only expensive SVG sanitizing, equation typesetting and plotting.
let graphObserver;
let printGraphs;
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
    <h3>${window.PallaQBEngine?.renderRichMathInline?.(title) || escapeHtml(title)}</h3>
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
  const raw = graph.rawSvg || graph.svg;
  const clean = raw && window.PallaQBEngine?.sanitizeSvg?.(raw);
  if (clean) {
    view.classList.add('graph-svg-inline');
    view.dataset.zoomSvg = '1';
    view.innerHTML = clean;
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
