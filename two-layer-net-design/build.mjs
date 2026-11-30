// 조립: engine/(고정) + 주제 폴더 → out.html(게시용), preview/index.html(로컬 미리보기용), script.js(문법 검사용)
// 실행: node build.mjs [주제 폴더=topic].  결과는 topic 이면 이 폴더, 다른 주제면 그 주제 폴더 안에 놓는다. view.js·map.js 같은 파일이 없으면 그 기능 없이 조립한다
import fs from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
const K = new URL('.', import.meta.url).pathname, TOPIC = (process.argv[2] || 'topic').replace(/\/$/, ''), S = K + TOPIC + '/', O = TOPIC === 'topic' ? K : S;   // O: 결과를 놓는 곳
const E = f => 'engine/' + f, hasE = f => fs.existsSync(K + E(f));
const has = f => fs.existsSync(S + f), r = f => fs.readFileSync(S + f, 'utf8').trim(), opt = f => has(f) ? r(f) : '';
const re = f => fs.readFileSync(K + E(f), 'utf8').trim(), opte = f => hasE(f) ? re(f) : '';
const LESSON = vm.runInNewContext(r('data.js') + ';LESSON'), [AMT, LO, MID, HI] = LESSON.amount || ['요청 양', '적게', '보통', '많이'];   // 제목과 요청 양 단추 글자는 주제의 data.js 에서 읽는다
const t = fs.readFileSync(K + E('template.html'), 'utf8');
const a = t.indexOf('/* ==================== 1) 레슨 데이터');
const b = t.indexOf('/* ==================== 레슨 데이터 끝 ==================== */');
if (a < 0 || b < 0) throw new Error('template markers not found');
const mid = [
  '/* ==================== 1) 레슨 데이터 ==================== */', r('data.js'), r('steps-text.js'),
  'const steps = STEP_TEXT.map((t, i) => ({ ...t, apply: APPLY[i] }));', '',
  '/* ==================== 2) 장면 ==================== */', re('kit.js'), r('scene.js'), opt('map-data.js'), r('gloss-data.js'), '' ].join('\n');
let out = t.slice(0, a) + mid + t.slice(b);
// 엔진에서 바꿀 곳. 찾는 글자가 정확히 한 번 나오지 않으면 멈춘다
const swap = (from, to) => { if (out.split(from).length !== 2) throw new Error('swap: ' + from.slice(0, 70)); out = out.replace(from, () => to); };
const cut = (from, until, to) => { const x = out.indexOf(from), y = out.indexOf(until, x); if (x < 0 || y < 0) throw new Error('cut: ' + from); out = out.slice(0, x) + to + out.slice(y); };
swap('<title>레슨 제목</title>', `<title>${LESSON.title}</title>`);
swap('/* ===== 페이지 전용 ===== */', ['/* ===== 페이지 전용 ===== */', opte('page.css'), opte('flow.css'), opte('view.css'), opte('map.css'), opte('boom.css'), ...(has('topic.css') ? [opt('topic.css')] : [])].join('\n'));
swap('<g id="lk"></g><g id="en"></g><g id="pk"></g>', '<g id="lk"></g><g id="pk"></g><g id="en"></g><g id="ga"></g>');   // 점이 네모 뒤로 지나가게. ga = 게이지
swap('<g id="ov"></g>`', '<g id="ov"></g><g id="fx"></g>`');   // fx = 터지는 효과
swap("const TONES = ['orange','green','blue','yellow','purple','slab','stone'];", "const TONES = ['orange','green','blue','yellow','purple','slab','stone','hot','dead'];");   // 부하가 넘친 블록과 꺼진 블록의 색
swap("pkt:$('pk'), over:$('ov') };", "pkt:$('pk'), gauge:$('ga'), over:$('ov') };");
cut('  flows = REDUCED ? []', '  moving = true; tick(', '  LIVE.reset();\n');
cut('function buildFlow(legs){', 'const inOut =', r('rules.js') + '\n' + re('boom.js') + '\n' + re('flow.js') + '\n');
swap('if (playing && !force) sim += Math.min(60, now - lastT);\n  lastT = now; if (!REDUCED) packets();', 'const dt = playing && !force ? Math.min(60, now - lastT) : 0;\n  lastT = now; LIVE.tick(dt);');
swap("cam = c; svg.setAttribute('viewBox', c.map(n1).join(' '));", "cam = c; svg.setAttribute('viewBox', VIEW.box(c).map(n1).join(' '));");
swap('function go(i, animate = true){', 'function go(i, animate = true){\n  MAP.leave(); VIEW.reset();');
swap('function replay(){ setPlay(true);', 'function replay(){ setPlay(true); LIVE.clear(); if (MAP.on) return MAP.replay();');
swap("if (e.key === 'ArrowRight' && idx < steps.length - 1) go(idx + 1); else if (e.key === 'ArrowLeft' && idx) go(idx - 1);", "if (e.key === 'ArrowRight' && !MAP.on && idx < steps.length - 1) go(idx + 1); else if (e.key === 'ArrowLeft' && !MAP.on && idx) go(idx - 1);");
swap("$('guide').scrollTop = 0;", "GLOSS.mark($('guide'), true); $('guide').scrollTop = 0;");
swap('tight(); go(hashStep() ?? 0, false);', [re('gloss.js'), hasE('view.js') ? re('view.js') : 'const VIEW = { box:c => c, reset(){} };', hasE('map.js') ? re('map.js') : 'const MAP = { on:false, start(){}, leave(){}, replay(){} };', 'tight(); go(hashStep() ?? 0, false); MAP.start();'].join('\n'));
// 화면 뼈대
swap('</section><div id="ledger"></div>', '</section><div class="load" id="load"><div class="load__grp load__amount" role="group" aria-label="' + AMT + '"><span>' + AMT + '</span><div class="load__set"><button type="button" data-v="low" aria-pressed="false">' + LO + '</button><button type="button" data-v="mid" aria-pressed="true">' + MID + '</button><button type="button" data-v="high" aria-pressed="false">' + HI + '</button></div></div><div class="load__grp" role="group" aria-label="배속"><span>배속</span><div class="load__set">' + [['0.25','0.25×'],['0.5','0.5×'],['1','1×'],['2','2×'],['4','4×']].map(([v, t]) => `<button type="button" data-s="${v}" aria-label="${v}배속" aria-pressed="${v === '1'}">${t}</button>`).join('') + '</div></div></div><div id="ledger"></div>');
if (hasE('view.js')) swap('<div class="tools" id="tools"></div>', '<div class="tools" id="tools"></div>\n      <div class="zoom" id="zoom" role="group" aria-label="그림 크기"></div>');
if (hasE('map.js')) {
  swap('<div class="crumb" id="crumb"></div>', '<div class="crumb" id="crumb"></div><div class="tabs" id="tabs" role="tablist" aria-label="보기"><button type="button" role="tab" id="tabSteps" aria-selected="true">단계별 학습</button><button type="button" role="tab" id="tabMap" aria-selected="false">전체 설계도</button></div>');
  swap('<div class="hud" id="hud"></div>', '<div class="hud" id="hud"></div><div class="hud hud--map" id="hudMap"></div>');
  swap('aria-label="단계 목록"></nav>', 'aria-label="단계 목록"></nav>\n    <section class="situ card" id="situ" aria-label="상황 고르기"></section>');
  swap('id="guide" aria-live="polite"></div>', 'id="guide" aria-live="polite"></div>\n      <div class="guide__content mapcard" id="mapCard" aria-live="polite"></div>');
  swap('<section class="goals card" id="goals"></section>', '<section class="goals card" id="goals"></section>\n    <section class="goals card" id="mapLog"></section>');
}
fs.writeFileSync(O + 'out.html', out);
fs.mkdirSync(O + 'preview', { recursive:true });
fs.writeFileSync(O + 'preview/index.html', '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>' + out + '</body></html>');
const js = out.slice(out.indexOf('<script>') + 8, out.lastIndexOf('</script>'));
fs.writeFileSync(O + 'script.js', js);
execFileSync('node', ['--check', O + 'script.js'], { stdio:'inherit' });
console.log('build ok', out.length, 'bytes', TOPIC, ['view.js','flow.css','map.js'].filter(hasE).join(' '));
