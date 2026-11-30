// 주의: 이 예시의 파일·줄(server.c:30 등)은 지어낸 것이에요. 실제 주제에서는 코드를 직접 열어 확인한 것만 적어요
// 전체 설계도 탭의 글. 여기를 바꾸세요: PARTS(부품 설명), SITU(상황), MAPCFG(단추 묶음·지표 칸·사건 문장 분류)
// PICKS 는 "고르는 곳"(로드 밸런싱 같은 것)이 있을 때만 채워요. 부품 하나에 step 은 그 부품을 배우는 단계 번호예요
const PARTS = {
  client:{ name:'클라이언트', step:1, what:'조회를 보내는 쪽이에요.', real:'서버 입장에서는 요청을 보내는 상대예요.',
    code:[['server.c:10', 'accept_one', '요청 받기']], ifnot:'요청이 없으면 서버는 할 일이 없어요.' },
  server:{ name:'서버', step:1, what:'조회를 받아 캐시나 데이터베이스에서 답을 찾아 돌려줘요.', real:'<code>handle</code>이 캐시를 먼저 보고, 없으면 데이터베이스에 물어요.',
    code:[['server.c:30', 'handle', '조회 하나 처리']], ifnot:'서버가 없으면 클라이언트가 데이터베이스에 직접 몰려요.' },
  cache:{ name:'캐시', step:3, what:'자주 쓰는 답의 사본을 가까이 두는 곳이에요.', real:'<code>cache_get</code>이 사본이 있으면 바로 돌려줘요.',
    code:[['cache.c:12', 'cache_get', '사본 찾기'], ['cache.c:40', 'cache_put', '사본 남기기']], ifnot:'캐시가 없으면 같은 조회도 매번 데이터베이스까지 가요.' },
  db:{ name:'데이터베이스', step:1, what:'자료를 보관하고 조회에 답하는 곳이에요.', real:'<code>db_query</code>가 자료를 찾아 돌려줘요.',
    code:[['db.c:20', 'db_query', '자료 찾기']], ifnot:'자료를 보관하는 곳이 없으면 답할 것이 없어요.' },
};
const PICKS = {};
// 상황마다: key 이름, label 단추 글자, grp 단추 묶음, what 설명, does 하는 일(번호 목록), code [파일:줄, 함수, 설명], time 줄여 보인 시간, watch 볼 곳
const SITU = [
  { key:'normal', label:'정상', grp:'기본', what:'같은 조회가 계속 와요. 데이터베이스는 건강해요.',
    does:['서버가 캐시를 먼저 봐요.', '사본이 없을 때만 데이터베이스에 다녀와 사본을 남겨요.', '다음 같은 조회는 캐시가 바로 답해요.'],
    code:[['server.c:30', 'handle', '캐시 먼저 보기']], time:'', watch:'점이 캐시에서 돌아오는 비율과 낮은 막대를 보세요.' },
  { key:'flush', label:'캐시 비우기', grp:'기본', what:'캐시가 4초마다 비워져요. 그 직후 조회는 데이터베이스까지 가요.',
    does:['캐시가 비워지면 사본이 없어요.', '다음 조회는 데이터베이스에서 답을 받아 사본을 다시 남겨요.'],
    code:[['cache.c:40', 'cache_put', '사본 다시 남기기']], time:'', watch:'캐시의 글자가 "비어 있음"과 "사본 있음"으로 바뀌어요.' },
  { key:'slowdb', label:'데이터베이스가 느림', grp:'데이터베이스', what:'데이터베이스가 1.5~3.5초씩 걸려요.',
    does:['사본이 없는 조회만 오래 걸려요.', '사본이 생기면 캐시가 바로 답해서 평균이 내려가요.'],
    code:[['db.c:20', 'db_query', '느려진 조회']], time:'평균 응답에 걸린 시간이 그대로 보여요.', watch:'데이터베이스 막대가 차오르는 모습을 보세요.' },
];
const MAPCFG = {
  scene:[{ step:4, m:{}, lv:{} }, 3],   // 설계도 장면을 부를 때 넘기는 [상태, i]. 단계 수 + 1
  does:'서버가 하는 일',   // 상황 카드의 번호 목록 제목
  grps:['기본', '데이터베이스'],   // 상황 단추 묶음(SITU 의 grp 와 같은 글자)
  normalTags:['normal'],   // 위쪽 글자에 "기법"을 붙일 상황(나머지는 "문제")
  alias:{}, pills:{},   // 같은 부품으로 보는 도형, 알약 글자 → 고르는 곳(PICKS)
  list:['client', 'server', 'cache', 'db'],   // "부품 하나씩 보기" 단추 순서
  chips:[['sent', '보낸 요청', 'right'], ['200', '200', 'check'], ['lat', '평균 응답', 'timer', '최근 20개 요청이 처리되고 기다린 시간의 평균. 점이 움직인 시간은 빼요']],   // [키, 글자, 아이콘, 설명]
  quiet:['sent', '200', 'lat'],   // 계속 늘어나서 번쩍이지 않는 칸
  chipValue: s => ({ sent:s.sent, 200:s.codes[200], lat: s.avg == null ? '—' : s.avg < 50 ? '바로' : (s.avg / 1000).toFixed(1) + '초' }),   // 지표 칸에 적을 값
  level: (k, v, s) => k === 'lat' ? s.avg == null ? '' : s.avg < 1500 ? 'good' : s.avg < 3000 ? 'warn' : 'bad' : v[k] && k === '200' ? 'good' : '',   // 칸 색: good·warn·bad
  kind: t => /비움/.test(t) ? 'mod' : /느려짐/.test(t) ? 'del' : 'add',   // 사건 문장 → 더함(add)·바뀜(mod)·빠짐(del)
};
