// Compiled inside the app module. Use the same math, escaping and delegated actions as the sheet.
function formulaCard(f, index) {
  const id = escapeHtml(f.id);
  const title = renderCleanRichTextHtml(formatFormulaTitleDisplay(f.title));
  const image = getFormulaGraphDataUrl(f);
  const count = formulaTerms(f).length;
  const tip = formulaCondition(f);
  const advanced = f.level === 'advanced';
  const action = (name, label, d) =>
    `<button type="button" class="formula-${name}-btn" data-formula-${name}="${id}" aria-label="${label}" title="${label}"
      ${name==='star' ? 'aria-pressed="'+advanced+'"' : ''}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`;
  return `<article class="formula-card atlas" data-formula-id="${id}">
    <header><b>${toBnNum(index+1)}</b><h4 class="formula-card-title">${title}</h4>
      ${action('star','অ্যাডভান্স সূত্র','M12 3 15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9Z')}
    </header>
    ${f.isAdminShared||f.isAuto ? '<small>'+[f.isAdminShared?'ক্লাউড':'',f.isAuto?'অটো':''].filter(Boolean).join(' · ')+'</small>' : ''}
    <div class="formula-eq-box">${formulaEquation(f)}</div>
    ${image ? `<img class="zoomable-media-img" loading="lazy" decoding="async" src="${escapeHtml(image)}" alt="${escapeHtml(f.title||'সূত্রের চিত্র')}" ${!f.image && /#(?:0[0-9a-f]|1[0-9a-f])[0-9a-f]{4}/i.test(f.rawSvg||'#0f172a')?'data-m-diagram="dark"':''}>` : ''}
    <footer>
      ${count || tip ? `<details data-atlas-vars><summary>রাশি ও শর্ত${count?' · '+toBnNum(count):''}</summary></details>` : ''}
      <details class="atlas-tools"><summary aria-label="সূত্রের আরও কাজ"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.1M12 12h.1M19 12h.1" stroke-width="4"/></svg></summary>
        <div>${action('copy','LaTeX কপি','M9 8h11v13H9zM5 16H4V3h11v1')}
        ${action('move','অন্য টপিকে সরাও','M3 7h17l-4-4M21 17H4l4 4')}
        ${action('edit','সম্পাদনা','M4 20l1-5L17 3l4 4L9 19zM14 6l4 4')}
        ${action('del','মুছুন','M4 6h16M9 3h6M6 9l1 12h10l1-12M12 10v7')}</div>
      </details>
    </footer>
  </article>`;
}

function formulaTerms(f) {
  return Array.isArray(f.vars) ? f.vars.filter(row => Array.isArray(row) &&
    row.some(value => /[^—–\s-]/.test(String(value ?? '')))) : [];
}

function formulaCondition(f) {
  if (state.formulaShowTips === false) return '';
  const text = formatFormulaTipDisplay(f.tip);
  return /[^—–\s-]/.test(text) ? text : '';
}

function loadFormulaVars(details, target = details) {
  if (target === details && details.childElementCount > 1) return;
  const id = details.closest('[data-formula-id]').dataset.formulaId;
  const f = state.formulas.find(item => String(item.id) === id);
  if (!f) return;
  const panel = document.createElement('div');
  const tip = formulaCondition(f);
  panel.innerHTML = formulaTerms(f).map(([symbol, desc, unit]) =>
    `<p class="formula-var-text"><strong>${formatVarSymHtml(symbol || '')}</strong> ${renderCleanRichTextHtml(desc || '')}
    ${unit && !/^[—–\s-]*$/.test(unit) ? ' · '+formatUnitLatexHtml(unit) : ''}</p>`).join('');
  if (tip) panel.insertAdjacentHTML('beforeend', `<p class="formula-tip-text">${renderCleanRichTextHtml(tip)}</p>`);
  if (!panel.childElementCount) return;
  target.append(panel);
  renderMathAll(panel);
  return panel;
}

// One detached preview avoids changing grid row heights while the mouse moves.
// Native details remains the persistent, keyboard and touch path.
function bindFormulaPreview(grid) {
  if (!grid) return;
  const preview = document.createElement('aside');
  preview.className = 'atlas-preview';
  preview.hidden = true;
  document.body.append(preview);
  let anchor, timer;
  function hide() {
    clearTimeout(timer);
    anchor = null;
    preview.hidden = true;
    preview.replaceChildren();
  }
  function leave() {
    clearTimeout(timer);
    timer = setTimeout(hide, 160);
  }
  function show() {
    if (!anchor?.isConnected || !anchor.matches(':hover') || anchor.parentElement.open || window.__pallaIsScrolling) return hide();
    if (!loadFormulaVars(anchor.parentElement, preview)) return hide();
    const rect = anchor.getBoundingClientRect();
    preview.hidden = false;
    const above = rect.top > innerHeight - rect.bottom;
    preview.style.maxHeight = Math.max(80, (above ? rect.top : innerHeight - rect.bottom) - 20) + 'px';
    preview.style.top = (above ? rect.top - preview.offsetHeight - 6 : rect.bottom + 6) + 'px';
    preview.style.left = Math.max(10,Math.min(innerWidth - preview.offsetWidth - 10,rect.left)) + 'px';
  }
  grid.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse' || window.__pallaIsScrolling) return;
    const summary = e.target.closest('[data-atlas-vars]:not([open]) > summary');
    if (!summary) return;
    if (summary === anchor && !preview.hidden) { clearTimeout(timer); return; }
    hide();
    anchor = summary;
    timer = setTimeout(show, 145);
  });
  grid.addEventListener('pointerout', e => {
    if (anchor?.contains(e.target) && !anchor.contains(e.relatedTarget)) leave();
  });
  preview.addEventListener('pointerenter', () => clearTimeout(timer));
  preview.addEventListener('pointerleave', leave);
  document.addEventListener('pointerdown',e=>{if (anchor && !preview.contains(e.target)) hide()},true);
  document.addEventListener('keydown',e=>{if (anchor) hide()});
  window.addEventListener('scroll',e=>{if (anchor && !preview.contains(e.target instanceof Node ? e.target : null)) hide()},{passive:true,capture:true});
  window.addEventListener('resize',hide);
}
