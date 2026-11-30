// 규칙: 점이 어디로 가고 무엇을 세는가. 여기를 바꾸세요: 상수(GAP·TTL), serve(요청이 가는 길), begin(상황), labels(도형 아래 글자), gauges(막대 비율)
// 엔진(flow.js)이 부르는 이름은 바꾸지 마세요: codes counters gap sit0 fresh arrival step begin prewarm afterPrewarm labels gauges isCut
// 엔진이 주는 도구(api): rnd wait has dot move after log say hold openReq closeReq arrive room W — 점은 move/dot, 시간 지난 뒤는 after, 요청 세기는 openReq/closeReq
const RULES = api => {
  const { rnd, has, dot, move, after, log, say, hold, openReq, closeReq, arrive, room, W } = api;
  const GAP = { low:2000, mid:700, high:250 }, TTL = 6000, FAST = [50, 150];   // GAP: 요청 양 단추가 정하는 간격(ms). TTL: 캐시 사본이 남는 시간
  // 응답이 나가는 순간 코드를 세고, 서버에서 클라이언트로 점을 돌려보낸다
  const reply = (rq, d, over) => { closeReq(rq, 200); move(d, 'res', ROAD.reply, () => arrive(rq, 200), over); };
  // 요청이 서버에 닿은 일: 사본이 있으면 캐시에서, 없으면 데이터베이스에서 답한다
  function serve(d, over){
    const rq = { wait:0, via:'데이터베이스' }; openReq(rq);
    if (has('cache') && W.copy > W.now) { rq.via = '캐시'; return move(d, 'req', ROAD.ask('cache'), (d2, o2) => move(d2, 'res', ROAD.back('cache'), (d3, o3) => reply(rq, d3, o3), o2), over); }
    move(d, 'req', ROAD.ask('db'), () => {
      const ms = rnd(...W.proc); rq.wait += ms; W.db++; hold(ROAD.ask('db'), 1);   // 데이터베이스가 처리하는 동안은 점이 없어도 그 길을 강조한다
      after(ms, () => { hold(ROAD.ask('db'), -1); W.db--; log('데이터베이스에서 답을 받음'); dot('res', ROAD.back('db'), (d3, o3) => { if (has('cache')) W.copy = W.now + TTL; reply(rq, d3, o3); }); });
    }, over);
  }
  return {
    codes:[200], counters:[], gap:lv => GAP[lv], sit0:'normal',   // 응답 코드 목록, 따로 세는 값, 요청 양 간격, 설계도를 처음 열 때 상황
    fresh: t => ({ copy:0, db:0, nextFlush:0, proc: t === 2 ? [900, 1600] : FAST }),   // 세계에 더할 값
    arrival(){ if (room(0)) dot('req', ROAD.request, serve); },   // 새 요청이 올 차례
    step(){ if (W.sit === 'flush' && W.now >= W.nextFlush) { W.nextFlush = W.now + 4000; W.copy = 0; log('캐시를 비움'); } },   // 시간에 따라 하는 일
    begin(k){ W.nextFlush = W.now + 1000; if (k === 'slowdb') { W.proc = [1500, 3500]; log('데이터베이스가 느려짐'); } },   // 설계도에서 상황을 고를 때
    prewarm: () => 8000, afterPrewarm(){},   // 처음부터 흐르는 중으로 보이게 미리 돌릴 시간(ms)
    labels(){ say('db', `조회 중 ${W.db}개`); if (has('cache')) say('cache', W.copy > W.now ? '사본 있음' : '비어 있음'); },
    gauges: () => ({ db: W.db / 10 }),   // 부품 id → 0~1 막대
    isCut: () => false,   // 길 조각이 끊겼는지(부품이 꺼졌을 때)
  };
};
