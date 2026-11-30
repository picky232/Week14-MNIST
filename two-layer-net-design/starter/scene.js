// 장면: 도형 자리(AT), 길(ROAD), 언제부터 나오나(SINCE), 단계마다 다른 말풍선. 여기를 바꾸세요: 부품 이름과 자리, 길, 말풍선 글자
// 길은 축과 나란한 선분만 쓰고, 요청과 응답은 같은 길을 오가요. 단계 4 는 설계도(map:true)라서 단계 수 + 1 로 맞추세요
const BUS = 0;
const AT = { client:[0,BUS], server:[190,BUS], cache:[350,-100], db:[510,BUS] };
const SINCE = { server:1, db:1, cache:3 };   // 한 번 나오면 끝까지 남는다
const ROAD = {
  request: [AT.client, AT.server],                                           // 요청: 클라이언트 → 서버
  reply: [AT.server, AT.client],
  ask: x => x === 'cache' ? [AT.server, [AT.cache[0], BUS], AT.cache] : [AT.server, AT.db],   // 서버 → 캐시·데이터베이스
  back: x => [...ROAD.ask(x)].reverse(),
};

function scene(s, i){
  const t = s.step, ents = [], links = [], pills = [], on = id => t >= SINCE[id], isNew = id => t === SINCE[id] ? 'new' : '';
  ents.push({ id:'client', kind:'slab', x:-42, y:-42, w:84, d:84, h:16, tone:'slab', icon:'user', label:'클라이언트' });
  pills.push({ id:'clientPad', of:'client', at:[8, 76, 0], dx:-36, text:'', plain:true });
  ents.push(node('server', 'yellow', 'cpu', '서버'), store('db', 'stone', 'db', '데이터베이스', { sub:'조회 중 0개' }));
  if (on('cache')) ents.push(node('cache', 'orange', 'memory', '캐시', { sub:'비어 있음', glow:isNew('cache') }));
  // 울타리: 선으로 그려야 다른 선과 점을 가리지 않는다. 모서리마다 빈 자리표를 둬서 카메라가 울타리를 자르지 않게 한다
  const Z = { x0:120, x1:600, y0:-176, y1:70 };
  links.push({ id:'zone', kind:'zone', ends:'none', pts:[[Z.x0 + 24, Z.y1], [Z.x1, Z.y1], [Z.x1, Z.y0], [Z.x0, Z.y0], [Z.x0, Z.y1], [Z.x0 + 24, Z.y1]] });
  pills.push({ id:'zone', at:[Z.x1, Z.y1, 0], dy:18, text:'서버 컴퓨터' });
  [[Z.x0, Z.y0], [Z.x1, Z.y0], [Z.x0, Z.y1]].forEach((p, k) => pills.push({ id:'zpad' + k, at:[p[0], p[1], 0], text:'', plain:true }));
  // 길 조각: seg 는 조각이 놓인 자리. 어느 요청이 어느 조각을 지나는지 엔진이 이 값으로 알아낸다
  const L = (id, of, pts, o = {}) => links.push({ id, of, pts, ...o });
  L('c2s', 'server', [AT.client, AT.server], { seg:[AT.client, AT.server] });
  if (on('cache')) { L('bus-server-cache', 'cache', [[190, BUS], [350, BUS]], { ends:'none', seg:[[190, BUS], [350, BUS]] }); L('bus-cache-db', 'db', [[350, BUS], [510, BUS]], { ends:'none', seg:[[350, BUS], [510, BUS]] }); L('br-cache', 'cache', [[350, BUS], AT.cache], { seg:[[350, BUS], AT.cache] }); }
  else L('bus-server-db', 'db', [AT.server, AT.db], { seg:[AT.server, AT.db] });
  // 말풍선
  const note = (id, of, at, text, o = {}) => pills.push({ id, of, at, text, ...o });
  note('ask', 'client', [0, 0, 16], 'GET /item/7', { dy:-40 });
  if (t === 1) note('answer', 'server', [95, BUS, 0], '0.1초', { dx:18, dy:-28, tone:'ok', icon:'check' });
  if (t === 2) note('answer', 'server', [95, BUS, 0], '1.2초', { dx:18, dy:-28, tone:'bad', icon:'timer' });
  if (t === 3) { note('answer', 'server', [95, BUS, 0], '2 ms', { dx:18, dy:-28, tone:'ok', icon:'check' }); note('p1', 'cache', [AT.cache[0] + 28, -100, 0], '사본이 있으면 바로', { dx:66, dy:4 }); }
  return { t, ents, links, pills, ledger:false, map:t === 4 };
}
