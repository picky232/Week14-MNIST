/* ---- 모든 단계가 같이 쓰는 것: 자리, 길, 언제부터 나오나 ---- */
// 앞 줄(y=0): 미니배치가 층을 지나는 길(forward는 오른쪽, backward는 왼쪽). 가운데 줄: params. 뒤 줄: SGD
const BUS = 0, MID = -110, BACK = -250;
const AT = { data:[0,BUS], aff1:[190,BUS], relu:[340,BUS], aff2:[490,BUS], loss:[650,BUS], params:[340,MID], sgd:[340,BACK], newarr:[540,BACK] };
const SINCE = { aff1:1, params:1, aff2:2, relu:3, loss:4, sgd:8 };   // loss 노드는 4단계(exp 넘침)부터   // 한 번 나오면 끝까지 남는다 (newarr 는 8단계에만)
const ROAD = {
  in: [AT.data, AT.aff1],                                                         // 미니배치 x → Affine1
  fwd: t => t === 2 ? [AT.aff1, AT.aff2] : t === 3 ? [AT.aff1, AT.relu, AT.aff2] : [AT.aff1, AT.relu, AT.aff2, AT.loss],
  back: [AT.loss, AT.aff2, AT.relu, AT.aff1],
  dl: [AT.loss, AT.aff2],                                                         // 6단계: 출력층 gradient 가 Affine2 로                                     // gradient: 출력층 → 입력층
  nan: [AT.loss, AT.aff2, AT.relu, AT.aff1, AT.data],                             // NaN 이 거꾸로 퍼진다
  upd: [AT.sgd, AT.params],                                                       // SGD → params
  share1: [AT.params, [AT.aff1[0], MID], AT.aff1],                                // params 의 W1, b1 = Affine1 의 W, b (같은 배열)
  share2: [AT.params, [AT.aff2[0], MID], AT.aff2],
  newarr: [AT.sgd, AT.newarr],                                                    // = 대입: 새 배열
};

function scene(s, i){
  const t = s.step, map = t === 11, ents = [], links = [], pills = [];
  const on = id => t >= SINCE[id], isNew = id => t === SINCE[id] ? 'new' : '';
  /* --- 도형 --- */
  ents.push({ id:'data', kind:'slab', x:-42, y:-42, w:84, d:84, h:16, tone:'slab', icon:'list', label:'미니배치 x' });
  pills.push({ id:'dataPad', of:'data', at:[8, 76, 0], dx:-36, text:'', plain:true });
  ents.push(node('aff1', 'blue', 'layers', 'Affine1', { sub:'x @ W1 + b1', glow:isNew('aff1') }));
  ents.push(store('params', 'stone', 'db', 'params', { sub: t === 1 ? 'W1 b1' : 'W1 b1 W2 b2', glow:isNew('params') }));
  if (on('aff2')) ents.push(node('aff2', 'blue', 'layers', 'Affine2', { sub:'h @ W2 + b2', glow: t === 2 ? 'bad' : isNew('aff2') }));
  if (on('relu')) ents.push(node('relu', 'purple', 'activity', 'ReLU', { sub:'mask 저장', glow:isNew('relu') }));
  if (on('loss')) ents.push(node('loss', 'orange', 'check', 'Softmax + Loss', { sub: t === 4 ? 'NaN' : 'loss', glow: t === 4 ? 'bad' : isNew('loss') }));
  if (on('sgd')) ents.push(node('sgd', 'yellow', 'replay', 'SGD', { sub: t === 8 ? 'params[k] = …' : 'params[k] -= …', glow: t === 8 ? 'bad' : isNew('sgd') }));
  if (t === 8) ents.push(store('newarr', 'stone', 'db', '새 배열', { sub:'dict만 가리킴', glow:'bad' }));

  /* --- 구역: model(TwoLayerNet) 은 Affine·ReLU·params 를 담는다. criterion(Loss)·optimizer(SGD) 는 따로 있는 객체라 밖에 둔다 --- */
  const X1 = on('aff2') ? 560 : 260, Z = { x0:120, x1:X1, y0:-164, y1:62 };
  links.push({ id:'zone', kind:'zone', ends:'none', pts:[[Z.x0 + 24, Z.y1], [Z.x1, Z.y1], [Z.x1, Z.y0], [Z.x0, Z.y0], [Z.x0, Z.y1], [Z.x0 + 24, Z.y1]] });
  pills.push({ id:'zone', at:[Z.x1, Z.y0, 0], dy:-18, text:'model (TwoLayerNet)' });   // 위쪽 모서리: 앞 줄 아래 말풍선과 겹치지 않게
  // 이름 알약이 도형 오른쪽에 붙는 저장소는 폰에서 잘리지 않게 오른쪽 자리를 잡아 둔다
  pills.push({ id:'ppad', of:'params', at:[AT.params[0], MID, 0], dx:96, text:'', plain:true });
  if (t === 8) pills.push({ id:'npad', of:'newarr', at:[AT.newarr[0], BACK, 0], dx:96, text:'', plain:true });
  [[Z.x0, Z.y0], [Z.x1, Z.y0], [Z.x0, Z.y1]].forEach((p, k) => pills.push({ id:'zpad' + k, at:[p[0], p[1], 0], text:'', plain:true }));

  /* --- 길: 겹치지 않는 조각. seg 는 조각이 놓인 자리 --- */
  const L = (id, of, pts, o = {}) => links.push({ id, of, pts, seg:[pts[0], pts[pts.length - 1]], ...o });
  const segs = pts => pts.slice(1).map((p, k) => [pts[k], p]);
  L('d2a', 'aff1', [AT.data, AT.aff1]);
  if (t === 2) L('a2b', 'aff2', [AT.aff1, AT.aff2]);
  if (on('relu')) { L('a2r', 'relu', [AT.aff1, AT.relu]); L('r2b', 'aff2', [AT.relu, AT.aff2]); }
  if (on('loss')) L('b2l', 'loss', [AT.aff2, AT.loss]);
  links.push({ id:'sh1', of:'aff1', pts:ROAD.share1, ends:'end', segs:segs(ROAD.share1) });
  if (on('aff2')) links.push({ id:'sh2', of:'aff2', pts:ROAD.share2, ends:'end', segs:segs(ROAD.share2) });
  if (on('sgd')) L('upd', 'sgd', ROAD.upd, { ends:'end' });
  if (t === 8) L('new', 'newarr', ROAD.newarr, { ends:'end' });

  /* --- 단계마다 다른 것: 말풍선. 길을 가리지 않게 비켜 둔다 --- */
  const note = (id, of, at, text, o = {}) => pills.push({ id, of, at, text, ...o });
  const top = (id, of, x, text, o = {}) => note(id, of, [x, BUS, 0], text, { dx:0, dy:44, ...o });   // 앞 줄 아래쪽
  if (t === 1) { note('n1', 'data', [0, 0, 16], '(B, 784)', { dy:-40 }); top('n2', 'aff1', 190, '→ (B, 128), x 저장', { tone:'info' }); }
  if (t === 2) { top('n1', 'aff2', 490, 'W1 @ W2 = 행렬 하나', { tone:'bad', icon:'warn' }); }
  if (t === 3) { top('n1', 'relu', 340, '0 이하 → 0', { tone:'info' }); }
  if (t === 4) { note('n1', 'loss', [650, BUS, 0], 'exp(1000) = inf → NaN', { dx:40, dy:-40, tone:'bad', icon:'x' }); top('n2', 'loss', 650, 'logits (B, 10)', { tone:'info' }); }
  if (t === 5) { note('n1', 'loss', [650, BUS, 0], 'loss 0.6845', { dx:30, dy:-40, tone:'ok', icon:'check' }); top('n2', 'loss', 650, 'max(axis=1, keepdims=True)', { dy:48 }); }
  if (t === 6) { top('n1', 'loss', 650, '(p − y) / B', { tone:'info' }); note('n2', 'loss', [650, BUS, 0], '합 = 0', { dx:30, dy:-40, tone:'ok' }); }
  // 7단계 n3: 폰 폭에서는 자리가 없어 뺀다(of 가 focus 에 없는 이름)
  if (t === 7) { top('n1', 'phone-off', 490, 'db = batch 방향 합', { tone:'info' }); top('n2', 'relu', 340, 'mask 칸 → 0'); note('n3', 'phone-off', [490, BUS, 0], 'dW2 = h.T @ dout', { dx:40, dy:-40 }); }
  if (t === 8) { note('n1', 'newarr', [540, BACK, 0], '레이어는 옛 배열', { dx:0, dy:-70, tone:'bad', icon:'warn' }); note('n2', 'data', [0, 0, 16], 'loss 0.6845 그대로', { dy:-40, tone:'bad' }); }
  if (t === 9) { note('n1', 'sgd', [340, BACK, 0], 'W -= lr × dW', { dx:84, dy:0 }); note('n2', 'data', [0, 0, 16], 'loss 0.6845 → 0.4533', { dy:-40, tone:'ok', icon:'check' }); }

  const ledger = t === 10 && { title:'축소판 한 바퀴의 결과', rows:[['처음 loss','0.6845'],['정답 확률','0.53 · 0.48'],['한 번 고친 뒤 loss','0.4533'],['고친 뒤 정답 확률','0.66 · 0.62']], sum:['gradient check','통과'], note:'샘플 2개, lr 0.5. 같은 값을 NumPy로 따로 계산해 맞춰 봤어요' };
  const base = ['data', 'aff1', 'params'];
  const FOCUS = { 1:base, 2:[...base, 'aff2'], 3:[...base, 'relu', 'aff2'], 4:[...base, 'relu', 'aff2', 'loss'], 5:[...base, 'relu', 'aff2', 'loss'], 6:[...base, 'relu', 'aff2', 'loss'], 7:[...base, 'relu', 'aff2', 'loss'], 8:['data', 'aff1', 'aff2', 'params', 'sgd', 'newarr'], 9:['data', 'aff1', 'aff2', 'params', 'sgd'], 10:[...base, 'relu', 'aff2', 'loss', 'sgd'] };
  return { t, ents, links, pills, ledger, focus: map ? undefined : FOCUS[t], map };
}
