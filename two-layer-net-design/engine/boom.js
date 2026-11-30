/* ---- 터지는 효과(BOOM)와 살아나는 효과(RISE) ---- */
/* ---- 터지는 효과: 번쩍 → 고리 → 파편·불꽃 → 연기, 무대 흔들림. 도형 위 층(#fx)에 그리고 끝나면 지운다 ---- */
const BOOM = (() => {
  const NS = 'http://www.w3.org/2000/svg', r = (a, b) => a + Math.random() * (b - a);
  const el = (g, tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return g.appendChild(e); };
  const run = (e, frames, ms, delay = 0, easing = 'cubic-bezier(.15,.7,.3,1)') => e.animate(frames, { duration:ms, delay, easing, fill:'both' });
  let shakeAt = 0;
  return id => {
    const t = live.get('ent:' + id), fx = $('fx'); if (!t || !fx || REDUCED) return;   // 움직임 줄이기: 효과 없이 흐려지기만 한다
    const [x, y, z, w, d, h] = t.now, [cx, cy] = P(x + w / 2, y + d / 2, (z || 0) + h / 2), R = Math.max(w, d) * 1.05, tone = t.desc.tone || 'orange';
    const g = el(fx, 'g', { class:'boom', transform:`translate(${n1(cx)} ${n1(cy)})` });
    run(el(g, 'circle', { r:R, fill:'#fff6d6' }), [{ transform:'scale(.2)', opacity:1 }, { transform:'scale(1.5)', opacity:0 }], 320);
    run(el(g, 'circle', { r:R * .8, fill:'#ffb03b' }), [{ transform:'scale(.1)', opacity:.95 }, { transform:'scale(1.15)', opacity:0 }], 460);
    for (let k = 0; k < 2; k++) run(el(g, 'circle', { r:R, fill:'none', stroke: k ? '#e5534b' : '#ff8a3d', 'stroke-width':5 - k * 2 }), [{ transform:'scale(.3)', opacity:.95 }, { transform:`scale(${2 + k * .5})`, opacity:0 }], 700, k * 90);
    for (let k = 0; k < 16; k++) {                                  // 파편: 도형 색 조각이 튀었다가 떨어진다
      const a = k / 16 * Math.PI * 2 + r(-.2, .2), v = r(R * 1.1, R * 2.3), dx = Math.cos(a) * v, dy = Math.sin(a) * v * .75 - r(8, 30), s = r(5, 11), q = [0, 1, 2].map(j => `${n1(Math.cos(j * 2.1 + a) * s)},${n1(Math.sin(j * 2.1 + a) * s)}`).join(' ');
      run(el(g, 'polygon', { points:q, style:`fill:var(--${tone}-${['a', 'b', 'c', 'd'][k % 4]});stroke:var(--edge);stroke-width:1.2` }),
        [{ transform:'translate(0,0) rotate(0deg) scale(.6)', opacity:1 }, { transform:`translate(${n1(dx)}px,${n1(dy)}px) rotate(${n1(r(-200, 200))}deg) scale(1)`, opacity:1, offset:.55 }, { transform:`translate(${n1(dx * 1.15)}px,${n1(dy + r(38, 80))}px) rotate(${n1(r(-420, 420))}deg) scale(.7)`, opacity:0 }], r(850, 1250), 30);
    }
    for (let k = 0; k < 12; k++) { const a = r(0, 6.28), v = r(R * 1.2, R * 2.8); run(el(g, 'circle', { r:n1(r(1.6, 3.4)), fill: k % 3 ? '#ffb03b' : '#e5534b' }), [{ transform:'translate(0,0)', opacity:1 }, { transform:`translate(${n1(Math.cos(a) * v)}px,${n1(Math.sin(a) * v * .8)}px)`, opacity:0 }], r(420, 760), 20); }
    for (let k = 0; k < 6; k++) run(el(g, 'circle', { r:n1(r(9, 17)), cx:n1(r(-18, 18)), cy:n1(r(-8, 12)), style:'fill:var(--muted)' }), [{ transform:'translate(0,0) scale(.4)', opacity:0 }, { transform:'translate(0,-12px) scale(1)', opacity:.24, offset:.3 }, { transform:`translate(${n1(r(-22, 22))}px,${n1(r(-70, -42))}px) scale(1.9)`, opacity:0 }], r(1200, 1800), 160, 'ease-out');
    setTimeout(() => g.remove(), 2300);
    const now = performance.now(); if (now - shakeAt > 350) { shakeAt = now; $('canvas').animate([0, 5, -5, 4, -3, 2, 0].map((v, i) => ({ transform:`translate(${v}px,${i % 2 ? -v * .6 : v * .5}px)` })), { duration:420, easing:'linear' }); }   // 여러 개가 한꺼번에 터져도 흔들림은 한 번
  };
})();
/* ---- 살아나는 효과: 바닥 고리 → 빛기둥 → 반짝이가 떠오르며 도형이 솟아난다 ---- */
const RISE = (() => {
  const NS = 'http://www.w3.org/2000/svg', r = (a, b) => a + Math.random() * (b - a);
  const el = (g, tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return g.appendChild(e); };
  const run = (e, frames, ms, delay = 0, easing = 'cubic-bezier(.2,.7,.3,1)') => e.animate(frames, { duration:ms, delay, easing, fill:'both' });
  return id => {
    const t = live.get('ent:' + id), fx = $('fx'); if (!t || !fx || REDUCED) return;
    const [x, y, z, w, d, h] = t.now, [cx, cy] = P(x + w / 2, y + d / 2, z || 0), R = Math.max(w, d) * .95, H = h * 3.4, g = el(fx, 'g', { class:'boom', transform:`translate(${n1(cx)} ${n1(cy)})` });
    for (let k = 0; k < 3; k++) run(el(g, 'ellipse', { rx:R, ry:R / 2, fill:'none', stroke:['#3fae2a', '#f2b632', '#6fd35a'][k], 'stroke-width':5 - k }), [{ transform:'scale(.2)', opacity:.95 }, { transform:`scale(${1.5 + k * .45})`, opacity:0 }], 900, k * 140);
    run(el(g, 'ellipse', { rx:R * .95, ry:R * .475, fill:'#8be36f' }), [{ transform:'scale(.3)', opacity:0 }, { transform:'scale(1)', opacity:.8, offset:.25 }, { transform:'scale(1.1)', opacity:0 }], 1100);
    for (const [k, q, o] of [[1, '#6fd35a', .5], [.64, '#ffe56b', .6], [.28, '#ffffff', .95]])   // 빛기둥: 아래에서 위로 솟았다가 가늘어지며 사라진다
      run(el(g, 'rect', { x:n1(-R * .72 * k), y:n1(-H), width:n1(R * 1.44 * k), height:n1(H), rx:n1(R * .5 * k), fill:q, style:'transform-origin:50% 100%' }), [{ transform:'scale(.5,0)', opacity:0 }, { transform:'scale(1,1)', opacity:o, offset:.3 }, { transform:'scale(.75,1.05)', opacity:o * .8, offset:.6 }, { transform:'scale(0,1.2)', opacity:0 }], 1250, 60);
    for (let k = 0; k < 18; k++) { const sx = r(-R * .8, R * .8), s = r(2.2, 5), star = k % 3 === 0, at = star ? { points:`0,${-s * 1.7} ${s * .45},${-s * .45} ${s * 1.7},0 ${s * .45},${s * .45} 0,${s * 1.7} ${-s * .45},${s * .45} ${-s * 1.7},0 ${-s * .45},${-s * .45}`, fill:'#ffd84a', stroke:'#8a5a00', 'stroke-width':.9 } : { r:n1(s * .7), fill: k % 2 ? '#5fcf47' : '#ffc93c', stroke:'#2f6b22', 'stroke-width':.8 };
      run(el(g, star ? 'polygon' : 'circle', at), [{ transform:`translate(${n1(sx)}px,${n1(r(-4, 14))}px) scale(0) rotate(0deg)`, opacity:0 }, { transform:`translate(${n1(sx * 1.05)}px,${n1(-H * .25)}px) scale(1) rotate(60deg)`, opacity:1, offset:.3 }, { transform:`translate(${n1(sx * .7)}px,${n1(-H * r(.7, 1.15))}px) scale(.2) rotate(200deg)`, opacity:0 }], r(900, 1500), r(60, 420), 'ease-out'); }
    for (const e of [t.el, t.lab]) if (e) { e.style.transformBox = 'fill-box'; e.style.transformOrigin = '50% 100%';   // 도형이 바닥에서 솟아나 살짝 튀고 자리를 잡는다
      e.animate([{ transform:'translateY(10px) scale(.35,.1)', filter:'brightness(2.2)' }, { transform:'translateY(-9px) scale(.96,1.14)', filter:'brightness(1.6)', offset:.45 }, { transform:'translateY(0) scale(1.05,.95)', filter:'brightness(1.2)', offset:.7 }, { transform:'translateY(0) scale(1)', filter:'brightness(1)' }], { duration:950, delay:140, easing:'cubic-bezier(.3,.7,.3,1)', fill:'backwards' }); }
    setTimeout(() => g.remove(), 2200);
  };
})();
