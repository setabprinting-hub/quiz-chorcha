// One shared sheet lifecycle. Never replace the controls containing form data.
function watchSheets(ids) {
  const stack = [];
  const previous = new WeakMap();
  const top = () => stack[stack.length-1];
  for (const id of ids) {
    const sheet = document.getElementById(id);
    if (!sheet) continue;
    sheet.classList.add('study-sheet');
    sheet.setAttribute('role','dialog');
    sheet.setAttribute('aria-modal','true');
    const title = sheet.querySelector('h1,h2,h3,[id$="-title"]');
    if (title) {
      title.id ||= id+'-heading';
      sheet.setAttribute('aria-labelledby',title.id);
    }
    const close = document.getElementById('close-'+id);
    if (close) {
      close.setAttribute('aria-label','বন্ধ করুন');
      close.classList.add('sheet-dismiss');
      close.innerHTML = '<svg data-symbol="close" aria-hidden="true" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-linecap="round" stroke-width="2.2"/></svg>';
    }
    const sync = () => {
      const index = stack.indexOf(sheet);
      if (!sheet.classList.contains('hidden')) {
        if (index !== -1) return;
        stack.push(sheet);
        previous.set(sheet,document.activeElement);
        if (!sheet.contains(document.activeElement)) (close || sheet.querySelector('button'))?.focus({preventScroll:true});
      } else if (index !== -1) {
        const current = top() === sheet;
        stack.splice(index,1);
        const origin = previous.get(sheet);
        if (current && origin?.isConnected && (!top() || top().contains(origin))) origin.focus({preventScroll:true});
      }
    };
    new MutationObserver(sync).observe(sheet,{attributes:true,attributeFilter:['class']});
    sync();
  }
  document.addEventListener('keydown',e=>{
    const sheet=top();
    if (e.key!=='Tab' || !sheet || !sheet.contains(e.target)) return;
    const list = Array.from(sheet.querySelectorAll('button,input,textarea,select,a[href],[tabindex]'))
      .filter(el=>!el.disabled && el.tabIndex>=0 && el.getClientRects().length);
    if (!list.length) return;
    const first=list[0], last=list[list.length-1];
    if (e.shiftKey ? e.target===first : e.target===last) {
      e.preventDefault();
      (e.shiftKey?last:first).focus();
    }
  });
  return () => {
    const sheet=top();
    if(!sheet) return false;
    const close=document.getElementById('close-'+sheet.id);
    (close || sheet).click();
    return true;
  };
}
