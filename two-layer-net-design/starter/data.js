// 새 주제의 글 틀. 여기를 바꾸세요: 제목·설명·지표 칸·배울 내용·단계마다 바뀌는 값(APPLY)
// 단계 수(APPLY 와 steps-text.js 의 칸 수)를 늘리면 scene.js 의 단계 번호와 rules.js 의 t 도 같이 맞추세요. amount:['요청 양','적게','보통','많이'] 로 단추 글자를 바꿀 수 있어요
const LESSON = {
  crumb:['캐시','조회'], title:'캐시가 있는 조회', minutes:3, level:'입문',
  subtitle:'같은 조회가 오면 서버가 매번 데이터베이스에 묻지 않고 캐시가 바로 답하는 모습을 따라가요.',
  legend:[['req','요청'],['res','응답'],['bad','실패']],
  metrics:[
    { key:'src', label:'답한 곳', icon:'server' },
    { key:'lat', label:'걸린 시간', icon:'timer' },
    { key:'ans', label:'받은 응답', icon:'check' } ],
  goals:[
    { text:'서버가 데이터베이스에 묻는 길', at:1 },
    { text:'같은 조회가 느려지는 이유', at:2 },
    { text:'캐시가 바로 답하는 과정', at:3 } ],
  sources:[ '이 글은 새 주제를 만드는 예시예요. 점의 빠르기와 처리 시간은 보기 좋게 정한 값이에요.' ],
};
const initial = { step:0, m:{ src:'—', lat:'—', ans:'—' }, lv:{} };
// 단계마다 바뀌는 것만 적는다. 장면은 s.step 하나만 본다
const APPLY = [
  s => { s.step = 1; s.m.src = '데이터베이스'; s.m.lat = '0.1초'; s.m.ans = '200'; s.lv.ans = 'good'; },
  s => { s.step = 2; s.m.lat = '1.2초'; s.lv.lat = 'bad'; },
  s => { s.step = 3; s.m.src = '캐시'; s.m.lat = '2 ms'; s.lv.lat = 'good'; },
];
