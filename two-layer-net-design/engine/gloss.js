/* ---- 용어 풀이: 카드에 나온 말에 * 를 붙이고 카드 아래에 "용어 : 뜻" 으로 적는다. 두 탭이 같이 쓴다 ---- */
const GLOSS = (() => {
  const T = GLOSS_TERMS, S = GLOSS_SHORT;   // 용어 뜻은 주제의 gloss-data.js 에 있다
  const isCode = k => /^\d/.test(k);
  function mark(root, codesOnly){
    root.querySelectorAll('.gloss').forEach(e => e.remove());
    const used = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('code,button,.eyebrow,.guide__title,sup,.mapparts,.gl,.mk') || n.parentElement.closest('li')?.querySelector('code:first-child') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    for (let n of nodes) for (const k in T) {
      if (used.includes(k) || codesOnly && !isCode(k)) continue;
      const m = (isCode(k) ? new RegExp(`(?<![\\d.,:])${k}(?![\\d,])`) : new RegExp(k)).exec(n.data); if (!m) continue;
      used.push(k); const rest = n.splitText(m.index + k.length), s = document.createElement('sup'); s.className = 'gl'; s.textContent = '*'; rest.before(s); nodes.push(rest);   // 나머지 글자도 이어서 살핀다
    }
    if (used.length) { const d = document.createElement('div'); d.className = 'gloss' + (codesOnly ? ' gloss--line' : ''); d.innerHTML = Object.keys(T).filter(k => used.includes(k)).map(k => `<p><span class="gl">*</span> <b>${k}</b> : ${codesOnly ? S[k] : T[k]}</p>`).join(''); const at = root.querySelector('.mapparts'); at ? at.before(d) : root.append(d); }
  }
  return { mark };
})();
