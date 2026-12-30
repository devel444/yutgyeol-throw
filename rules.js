// 윷결 v0.8.37 기준 전투 규칙과 숫자. 화면을 건드리지 않는다.
const cent = x => Math.round(x * 100) / 100;   // 소수는 둘째 자리까지

const R = {
  CHANCES: 3,      // 기본 공격 기회
  THROWS: 3,       // 공격마다 던지는 횟수
  BONUS: 1,        // 윷·모가 나왔을 때 덤 횟수(공격마다)
  KEEP: 2,         // 남길 수 있는 정령 수
  SEND: 5,         // 한 줄에 설 수 있는 정령 수
  FILL: 1.2,       // 게이지가 다 차는 시간(초). 갈수록 빨라진다(시간의 제곱)
  RISE: 0.6,       // 다시 일어선 보스의 체력 배율
  MIGHT: 2.0,      // 우투리 괴력 배수
  EVO_TWO: 2.5,    // 우투리 둘 진화 배수
  CONJURES: 2,     // 전우치 월드마다 보상 카드 다시 뽑기 횟수
  ZEAL: 25,        // 신명 가득 차는 값
  ZEAL_MISS: 3,    // 칸에 적힌 패가 안 나왔거나 낙일 때 채우는 신명(맞으면 1)
  ZEAL_GIFT: 3,    // 총돌격을 켠 공격에서 한 마리씩 더 나오는 던지기 수
  GIFT: [0.22, 0.28, 0.26, 0.16, 0.08],   // 더 나오는 정령의 도·개·걸·윷·모 확률
  ZEAL_EXTRA: 1,   // 신명 총돌격 시 추가 출격 수
  CHICK: 5,        // 병아리 번호
  CHICKS: 3,       // 병아리 카드가 열리기까지 돌격시킬 병아리 수
  EASE: [0.45, 0.42, 0.32, 0.25, 0.2],   // 맛보기는 싸움이 열다섯 번뿐이라 게임 체력에 월드별로 곱한다
  WORLDS: ['', '빼앗긴 산문', '은광의 갱도', '얼어붙은 용궁', '검은 기병의 성문', '뒤집힌 윷판'],
  BG: { 1: ['bg', 'bg_boss'], 2: ['bg_mine', 'bg_mine_boss'], 3: ['bg_sea', 'bg_sea_boss'], 4: ['bg_fort', 'bg_fort_boss'], 5: ['bg_board', 'bg_board_boss'] },

  // 영웅 넷
  HEROES: {
    hong: { id: 'hong', name: '홍길동', skill: '뒤집기', short: '정령 한 단계 바꾸기', how: '손에 든 정령의 윷가락 하나를 뒤집습니다(개 → 도나 걸)' },
    bari: { id: 'bari', name: '바리공주', skill: '넋 부르기', short: '정령 하나 똑같이 부르기', how: '손에 든 정령 하나와 똑같은 정령을 하나 더 부릅니다' },
    utu:  { id: 'utu',  name: '우투리', skill: '괴력', short: '둘만 나란해도 진화 · 힘 ×2', how: '고른 정령의 힘이 이번 공격에서 두 배가 됩니다. 둘만 나란해도 진화합니다' },
    jeon: { id: 'jeon', name: '전우치', skill: '둔갑', short: '정령 바꾸기 · 보상 다시 뽑기', how: '손에 든 정령 하나를 원하는 정령으로 바꿉니다. 월드마다 두 번 보상 카드를 바꿉니다' },
  },

  // 정령: 0 도, 1 개, 2 걸, 3 윷, 4 모, 5 낙(병아리). flats는 앞면 수
  SPIRITS: [
    { id: 'do',   name: '도', who: '돼지',   evoName: '쇠메 두령', power: 2, flats: 1, ink: '#b8323f' },
    { id: 'gae',  name: '개', who: '개',     evoName: '금방울 검객', power: 3, flats: 2, ink: '#cf7a1c' },
    { id: 'geol', name: '걸', who: '양',     evoName: '구름뿔 선녀', power: 4, flats: 3, ink: '#1f8a66' },
    { id: 'yut',  name: '윷', who: '소',     evoName: '무쇠뿔 여걸', power: 6, flats: 4, ink: '#8a4a22' },
    { id: 'mo',   name: '모', who: '말',     evoName: '은월 낭자', power: 8, flats: 0, ink: '#6a52a8' },
    { id: 'nak',  name: '낙', who: '병아리', evoName: '장닭 대감', power: 1, flats: 5, ink: '#77715f' },
  ],

  // 게이지 칸(v0.8.37 duel_data.gd 기준): odds는 도·개·걸·윷·모, nak은 낙
  FORCE: [
    { name: '살살', big: '도·개',    to: 0.25, ink: '#6f9a8d', want: [0, 1],    odds: [0.36, 0.44, 0.13, 0.05, 0.02], nak: 0.0 },
    { name: '보통', big: '개·걸',    to: 0.47, ink: '#c9a25e', want: [1, 2],    odds: [0.12, 0.38, 0.38, 0.10, 0.02], nak: 0.0 },
    { name: '세게', big: '개·걸·윷', to: 0.72, ink: '#b5654a', want: [1, 2, 3], odds: [0.09, 0.28, 0.30, 0.19, 0.02], nak: 0.12 },
    { name: '힘껏', big: '도·모',    to: 0.92, ink: '#a8708c', want: [0, 4],    odds: [0.45, 0.10, 0.10, 0.08, 0.15], nak: 0.12 },
    { name: '넘침', big: '낙',       to: 1.00, ink: '#3b3430', want: [5],       odds: [0, 0, 0, 0, 0],                nak: 1.0 },
  ],
  // 천리마 고삐 보유 시 힘껏 끝에 열리는 모의 칸
  REIN: { name: '이랴', big: '모', from: 0.82, to: 0.93, ink: '#4f6f96', want: [4], odds: [0.15, 0.16, 0.16, 0.07, 0.22], nak: 0.24 },

  // 영웅의 칸: '세게' 자리를 대신한다. 덤은 없고 확률의 성격만 다르다
  // fresh는 아직 안 나온 정령, same은 방금 나온 정령의 확률에 곱한다. wild는 도가 백도일 확률
  OWN: {
    hong: { name: '홍길동',   big: '새 정령',   odds: [0.24, 0.24, 0.22, 0.14, 0.06], nak: 0.10, fresh: 2.2 },
    bari: { name: '바리공주', big: '같은 정령', odds: [0.24, 0.24, 0.22, 0.14, 0.06], nak: 0.08, same: 3.0 },
    utu:  { name: '우투리',   big: '윷·모',     odds: [0.16, 0.18, 0.16, 0.21, 0.09], nak: 0.20 },
    jeon: { name: '전우치',   big: '백도',      odds: [0.40, 0.18, 0.18, 0.12, 0.04], nak: 0.08, wild: 0.75 },
  },
  MO_MOST: 0.15,   // 모는 어느 칸에서든 많아야 이만큼

  // 속성: 정령 하나에 하나. 다시 받으면 레벨 +1
  MARKS: {
    fire:  { name: '불',   img: 'm_fire',  ink: '#ff7a2e', v: 2.0, how: lv => `그 정령의 힘 +${num(2 * lv)}` },
    water: { name: '물',   img: 'm_water', ink: '#4ab4ff', v: 0.5, how: lv => `바로 뒤 정령의 힘 +${num(50 * lv)}%` },
    wind:  { name: '바람', img: 'm_wind',  ink: '#5fe3cf', v: 0.2, how: lv => `줄에 설 때마다 배수 +${num(cent(0.2 * lv))}` },
    wood:  { name: '나무', img: 'm_tree',  ink: '#8fdc4a', v: 1.0, how: lv => `줄에 선 같은 정령마다 힘 +${num(lv)}` },
  },

  // 힘 카드: 모든 정령이 일반 +1, 고급 +2, 희귀 +3
  GROW: [[1, 2, 3], [1, 2, 3], [1, 2, 3], [1, 2, 3], [1, 2, 3], [1, 2, 3]],
  POWER_NAME: ['저돌맹진', '신들린 칼춤', '선녀의 축복', '황소의 뚝심', '달빛 질주', '병아리 돌보기'],
  KING_CARD: 0.25,
  KING_GROW: 1,
  KING_NAME: '정령왕의 단련',
  GRADE: [0.70, 0.25, 0.05],

  // 족보 12종 (진화 6마리 ×13 포함, back은 내리막길)
  COMBOS: {
    pair:  { name: '짝꿍',       x: 1.5, how: '같은 정령 둘이 나란히' },
    evo:   { name: '진화',       n: [4, 7, 10, 13], how: '같은 정령이 셋 이상 나란히' },
    step:  { name: '계단',       n: [3, 5, 8], how: '도·개·걸처럼 차례로 셋 이상 (거꾸로도 됨)' },
    modo:  { name: '모 아니면 도', x: 3, how: '모도모 또는 도모도' },
    echo:  { name: '되돌이',     x: 2, how: '갔다가 돌아오는 셋 (걸·개·걸)' },
    dak:   { name: '닭 쫓던 개', x: 2, hide: true, how: '병아리 바로 뒤에 개' },
    yang:  { name: '양두구육',   x: 2, hide: true, how: '맨 앞은 걸, 맨 뒤는 개 (셋 이상)' },
    gu:    { name: '구우일모',   x: 3, hide: true, how: '윷·윷 다음에 모' },
    sodak: { name: '소 닭 보듯', x: 4, hide: true, how: '윷·병아리·윷 또는 병아리·윷·병아리' },
    gama:  { name: '가마 행차',  x: 2, hide: true, how: '같은 셋을 가운데 두고 양 끝이 같음' },
    dong:  { name: '한 동 나기', x: 2, hide: true, how: '도·개·걸·윷·모' },
    back:  { name: '내리막길',   x: 2, hide: true, how: '모·윷·걸·개·도' },
  },

  // 전투에 쓰는 유물 36개 (금화·상점 전용 gourd, strainer 제외)
  RELIC_WEIGHT: { 2: 40, 3: 30, 4: 20, 5: 10 },
  RELICS: {
    tou_do:   { name: '돈신의 가호',     grade: 2, desc: '도가 돌격할 때마다 배수 +0.05. 원정 내내 쌓임' },
    tou_gae:  { name: '견신의 가호',     grade: 2, desc: '개가 돌격할 때마다 배수 +0.05. 원정 내내 쌓임' },
    tou_geol: { name: '양신의 가호',     grade: 2, desc: '걸이 돌격할 때마다 배수 +0.05. 원정 내내 쌓임' },
    tou_yut:  { name: '우신의 가호',     grade: 3, desc: '윷이 돌격할 때마다 배수 +0.1. 원정 내내 쌓임' },
    tou_mo:   { name: '천마의 가호',     grade: 3, desc: '모가 돌격할 때마다 배수 +0.1. 원정 내내 쌓임' },
    scale:    { name: '이무기 비늘',     grade: 2, desc: '적을 이길 때마다 배수 +0.15. 원정 내내 쌓임' },
    cap:      { name: '도깨비감투',      grade: 2, desc: '가장 약한 정령이 가장 센 정령의 힘을 흉내 냄' },
    pigdream: { name: '돼지꿈',          grade: 2, desc: '맨 앞이 도면 뒤에 선 정령마다 힘 +3' },
    cushion:  { name: '짚방석',          grade: 2, desc: '낙이 나올 확률이 절반. 끝까지 누르면 그대로 낙' },
    trough:   { name: '돼지 구유',       grade: 2, desc: '도가 나올 확률 +5%. 도의 힘 +2' },
    dogbowl:  { name: '개 밥그릇',       grade: 2, desc: '개가 나올 확률 +5%. 개의 힘 +2' },
    hen:      { name: '씨암탉',          grade: 2, desc: '줄에 병아리가 딱 하나면 ×1.5' },
    geese:    { name: '나무 기러기',     grade: 3, desc: '맨 앞과 맨 뒤가 같은 정령이면 ×1.6' },
    echo:     { name: '메아리 바위',     grade: 3, desc: '맨 뒤 정령이 맨 앞 정령의 힘을 더해서 침' },
    twin:     { name: '쌍둥이 장승',     grade: 3, desc: '짝꿍의 배수 +1' },
    fleece:   { name: '황금 양털',       grade: 3, desc: '줄에 선 걸마다 배수 +0.3' },
    jegi:     { name: '제기',            grade: 3, desc: '지난 공격에서 남긴 정령이 돌격할 때마다 배수 +0.3' },
    top:      { name: '팽이',            grade: 3, desc: '지난 공격과 같은 족보를 만들 때마다 배수 +0.3씩 쌓임' },
    mask:     { name: '하회탈',          grade: 3, desc: '병아리 하나가 바로 앞 정령으로 변함. 전투마다 한 번' },
    moonbell: { name: '보름달 방울',     grade: 3, desc: '개가 나와도 한 번 더 던짐 (덤은 공격마다 한 번)' },
    gong:     { name: '꽹과리',          grade: 3, desc: '돌격할 때 족보 하나마다 신명이 2씩 더 참' },
    ember:    { name: '꺼지지 않는 불씨', grade: 3, attr: true, desc: '불 속성 정령이 줄에 설 때마다 배수 +0.3' },
    ledger:   { name: '저승사자의 명부', grade: 4, desc: '마지막 공격 기회의 피해 ×2' },
    drum:     { name: '두레 장구',       grade: 4, desc: '한 줄에 족보가 둘 이상이면 ×1.5' },
    lamp:     { name: '외길 등불',       grade: 4, desc: '한 줄에 족보가 딱 하나면 ×2' },
    seesaw:   { name: '춤추는 널판',     grade: 4, desc: '맨 앞 정령의 힘 세 배' },
    dial:     { name: '앙부일구',        grade: 4, desc: '해가 비추는 정령의 힘 세 배. 공격마다 옮겨 감' },
    gonggi:   { name: '공깃돌',          grade: 4, desc: '다섯 이상 서면 ×1.5' },
    netbag:   { name: '망태기',          grade: 4, desc: '남길 수 있는 정령 +1' },
    wrap:     { name: '비단 보자기',     grade: 4, desc: '낙이 나오지 않음. 끝까지 누르면 그대로 낙' },
    rein:     { name: '천리마 고삐',     grade: 4, desc: '게이지에 모가 잘 나오는 칸이 새로 열림' },
    pearl:    { name: '용왕의 여의주',   grade: 4, attr: true, desc: '물 속성 정령이 돌격하면 다음 공격 윷 한 번 더 (전투당 1회)' },
    knot:     { name: '오색 매듭',       grade: 5, desc: '세 종류 이상 서면 ×1.5' },
    ribbon:   { name: '댕기',            grade: 5, desc: '지난 공격의 맨 뒤 정령과 이번 맨 앞 정령이 같으면 ×2' },
    rods:     { name: '산가지',          grade: 5, desc: '그 전투에서 처음 만든 족보마다 ×1.3' },
    sacred:   { name: '천년 신목',       grade: 5, attr: true, desc: '나무 속성 정령이 돌격할 때마다 모든 정령 힘 +0.1' },
  },
  TOU: { tou_do: [0, 0.05], tou_gae: [1, 0.05], tou_geol: [2, 0.05], tou_yut: [3, 0.1], tou_mo: [4, 0.1] },
  CALLERS: { trough: [0, 0.05, 2.0], dogbowl: [1, 0.05, 2.0] },
  RV: {
    cushion: 0.5, gong: 2, pigdream: 3.0, hen: 1.5, geese: 1.6, twin: 1.0, fleece: 0.3,
    jegi: 0.3, top: 0.3, ember: 0.3, scale: 0.15,
    ledger: 2.0, drum: 1.5, lamp: 2.0, seesaw: 3.0, dial: 3.0, gonggi: 1.5,
    netbag: 1, pearl: 1, knot: 1.5, ribbon: 2.0, rods: 1.3, sacred: 0.1,
  },

  // 적 30종: 체력은 duel_data.gd의 hp × WORLD_HP를 미리 곱한 값(맛보기 배율 EASE는 look에서)
  FOES: {
    patrol:      { name: '해골 창병',     world: 1, hp: 160,  trait: '긴 창',      how: '맨 앞 정령의 힘이 0', front: 0 },
    scout:       { name: '고블린 정찰병', world: 1, hp: 110,  trait: '소매치기',   how: '남긴 정령 중 센 쪽을 훔쳐 감', steal: true },
    ghost:       { name: '갑옷 망령',     world: 1, hp: 110,  trait: '두꺼운 갑옷', how: '정령마다 힘 -2', armor: 2 },
    fox:         { name: '검은 사냥개',   world: 1, hp: 110,  trait: '사나움',     how: '공격 기회가 두 번뿐', chances: 2 },
    elite:       { name: '중갑 오우거',   world: 1, hp: 330,  trait: '느림보',     how: '공격 기회가 네 번', chances: 4 },
    boss:        { name: '고블린 대장',   world: 1, hp: 230,  boss: true, trait: '방패', how: '족보가 없으면 피해 절반', plain: 0.5 },

    kobold:      { name: '코볼트 광부',   world: 2, hp: 414,  trait: '도시락',     how: '못 쓰러뜨리면 체력 15% 회복', heal: 0.15 },
    bat:         { name: '동굴 박쥐 떼',  world: 2, hp: 450,  trait: '떼 지어 날기', how: '넷보다 적게 서면 피해 절반', need: 4, few: 0.5 },
    spider:      { name: '은실 거미',     world: 2, hp: 360,  trait: '거미줄',     how: '맨 뒤 정령의 힘이 0', back: 0 },
    dwarf:       { name: '타락한 드워프', world: 2, hp: 432,  trait: '눈썰미',     how: '같은 정령은 둘째부터 힘 절반', same: 0.5 },
    golem:       { name: '은광 골렘',     world: 2, hp: 504,  trait: '돌 몸',      how: '한 번에 체력의 18%가 안 되면 피해 0', least: 0.18 },
    troll:       { name: '철갑 트롤',     world: 2, hp: 540,  boss: true, trait: '철갑', how: '겹마다 피해 -20%, 족보 하나에 한 겹 깨짐', plate: 3, layer: 0.2 },

    merman:      { name: '인어 창병',     world: 3, hp: 910,  trait: '작살',       how: '가장 센 정령 하나의 힘이 0', top: 0 },
    siren:       { name: '세이렌',        world: 3, hp: 840,  trait: '홀리는 노래', how: '윷·모가 나와도 덤이 없음', bonus: 0 },
    crab:        { name: '얼음 소라게',   world: 3, hp: 805,  trait: '집게',       how: '한 줄에 넷까지만 섬', send: 4 },
    jelly:       { name: '번개 해파리',   world: 3, hp: 910,  trait: '찌릿찌릿',   how: '정령의 속성이 모두 꺼짐', mute: true },
    witch:       { name: '바다 마녀',     world: 3, hp: 945,  trait: '저주',       how: '방금 돌격한 정령은 다음 공격에서 힘 절반', curse: 0.5 },
    kraken:      { name: '크라켄',        world: 3, hp: 1225, boss: true, trait: '다리', unit: '개', how: '다리마다 피해 -15%, 정령 한 종류에 하나씩 잘림', plate: 5, layer: 0.15, kindCut: true },

    wraith:      { name: '망령 기사',     world: 4, hp: 1755, trait: '미늘창',     how: '맨 앞과 맨 뒤 정령의 힘 절반', front: 0.5, back: 0.5 },
    banshee:     { name: '밴시',          world: 4, hp: 1495, trait: '통곡',       how: '가장 큰 족보 하나만 통함', single: true },
    gargoyle:    { name: '가고일',        world: 4, hp: 2015, trait: '돌 피부',    how: '힘이 4 이하인 정령은 안 통함', weak: 4 },
    bombard:     { name: '해골 포차',     world: 4, hp: 1755, trait: '겨누기',     how: '겨눈 정령의 힘이 0. 공격마다 바뀜', aim: 'spirit' },
    nightmare:   { name: '악몽마',        world: 4, hp: 1885, trait: '공포',       how: '뒤에 설수록 힘 -15%씩', fear: 0.15 },
    dullahan:    { name: '듀라한',        world: 4, hp: 1820, boss: true, trait: '돌진', how: '겨눈 두 자리의 힘이 0. 공격마다 바뀜', aim: 'place' },

    blackknight: { name: '타락 성기사',   world: 5, hp: 2970, trait: '큰 방패',    how: '진화하지 않은 정령의 힘 절반', plainSpirit: 0.5 },
    warlock:     { name: '해골 마도사',   world: 5, hp: 3850, trait: '봉인',       how: '족보 하나를 막음. 공격마다 바뀜', aim: 'combo' },
    skulldragon: { name: '스컬 드래곤',   world: 5, hp: 2200, trait: '뼈 비늘',    how: '한 번에 체력의 절반까지만 깎임', cap: 0.5 },
    vampire:     { name: '흡혈귀 백작',   world: 5, hp: 4950, trait: '흡혈',       how: '못 쓰러뜨리면 준 피해의 40%를 되찾음', drain: 0.4 },
    chimera:     { name: '키메라',        world: 5, hp: 4290, trait: '머리 셋',    how: '세 종류보다 적게 서면 피해 절반', kinds: 3, few: 0.5 },
    lich:        { name: '리치 왕',       world: 5, hp: 6380, boss: true, trait: '네 대장의 힘', how: '공격마다 앞선 대장의 특성을 차례로 씀', chances: 4, turns: ['boss', 'troll', 'kraken', 'dullahan'] },
  },
};

const num = x => Math.abs(x - Math.round(x)) < 1e-6 ? String(Math.round(x)) : String(cent(x));
const newBuild = () => ({ power: R.SPIRITS.map(s => s.power), mark: [0, 0, 0, 0, 0, 0], combo: {}, sprout: 0 });

// 게이지 구역 목록(천리마 고삐 보유 시 이랴 칸 추가). f를 주면 '세게' 자리가 그 영웅의 칸이 된다
function forceZones(relics = [], f = null) {
  const out = R.FORCE.map(z => ({ ...z }));
  if (f) {
    const own = R.OWN[f.hero], odds = own.odds.slice(), last = f.hand[f.hand.length - 1];
    for (let s = 0; s < 5; s++) if (own.fresh && !f.hand.some(h => h.s === s)) odds[s] *= own.fresh;
    if (own.same && last && last.s < 5) odds[last.s] *= own.same;
    const all = odds.reduce((a, b) => a + b, 0);
    odds.forEach((o, s) => odds[s] = o / all * (1 - own.nak));
    if (odds[4] > R.MO_MOST) {   // 넘친 모는 나머지 넷이 나눠 갖는다
      const rest = 1 - own.nak - odds[4];
      for (let s = 0; s < 4; s++) odds[s] *= (1 - own.nak - R.MO_MOST) / rest;
      odds[4] = R.MO_MOST;
    }
    out[2] = { ...own, to: R.FORCE[2].to, ink: '#a87a1e', want: null, odds };
  }
  if (!relics.includes('rein')) return out;
  out[3].to = R.REIN.from;
  out.splice(4, 0, R.REIN);
  return out;
}

function zoneOf(p, relics = []) {
  const list = forceZones(relics);
  const i = list.findIndex(z => p < z.to);
  return i < 0 ? list.length - 1 : i;
}

// 구역에서 뗐을 때 [도, 개, 걸, 윷, 모, 낙] 확률
function chanceOf(zone, relics = [], f = null) {
  const z = forceZones(relics, f)[zone];
  if (!z || z.nak >= 1) return [0, 0, 0, 0, 0, 1];
  const out = z.odds.slice();
  const nak = relics.includes('wrap') ? 0 : z.nak * (relics.includes('cushion') ? R.RV.cushion : 1);
  out.push(nak);
  for (const id in R.CALLERS) if (relics.includes(id)) out[R.CALLERS[id][0]] += R.CALLERS[id][1];
  const all = out.reduce((a, b) => a + b, 0);
  return out.map(x => x / all);
}

// 게이지 구역 하나로 던진 결과. 5는 낙
function toss(zone, rnd = Math.random, relics = [], f = null) {
  const o = chanceOf(zone, relics, f);
  let x = rnd(), last = 0;
  for (let i = 0; i < 6; i++) if (o[i] > 0) { last = i; if ((x -= o[i]) < 0) return i; }
  return last;
}

// 줄에서 찾은 족보: [{ id, x, from, n }]
function combos(l, two = false) {
  const out = [], n = l.length;
  const add = (id, from, k, x) => { if (!out.some(c => c.id === id)) out.push({ id, from, n: k, x: x || R.COMBOS[id].x }); };
  const runs = (id, least, ok, mulFn) => {
    let best = null;
    for (let i = 0; i < n; i++) {
      let j = i + 1;
      while (j < n && ok(i, j)) j++;
      if (j - i >= least && (!best || j - i > best[1])) best = [i, j - i];
    }
    if (best) add(id, best[0], best[1], mulFn ? mulFn(best[1]) : R.COMBOS[id].n?.[Math.min(best[1] - 3, R.COMBOS[id].n.length - 1)]);
  };
  runs('evo', two ? 2 : 3, (i, j) => l[j] === l[i], k => k === 2 ? R.EVO_TWO : R.COMBOS.evo.n[Math.min(k - 3, R.COMBOS.evo.n.length - 1)]);
  if (!two) {
    for (let i = 0; i + 1 < n; i++) if (l[i] === l[i + 1] && l[i - 1] !== l[i] && l[i + 2] !== l[i]) add('pair', i, 2);
  }
  runs('modo', 3, (i, j) => l[i] % 4 === 0 && l[j] === 4 - l[j - 1]);
  runs('step', 3, (i, j) => l[i] < 5 && l[j] < 5 && Math.abs(l[i + 1] - l[i]) === 1 && l[j] - l[j - 1] === l[i + 1] - l[i]);
  for (let i = 0; i + 1 < n; i++) {
    const a = l[i], b = l[i + 1];
    if (a === 5 && b === 1) add('dak', i, 2);
    if (i + 2 >= n) continue;
    const c = l[i + 2];
    if (a === c && a !== b && !(a + b === 4 && a * b === 0)) add(a + b === 8 && a !== 4 ? 'sodak' : 'echo', i, 3);
    if (a === 3 && b === 3 && c === 4) add('gu', i, 3);
  }
  if (n >= 3 && l[0] === 2 && l[n - 1] === 1) add('yang', 0, n);
  for (let i = 0; i <= n - 5; i++) {
    const sub = l.slice(i, i + 5);
    if (sub[0] === sub[4] && sub[1] === sub[2] && sub[2] === sub[3] && sub[0] !== sub[1]) add('gama', i, 5);
    if (sub.join('') === '01234') add('dong', i, 5);
    if (sub.join('') === '43210') add('back', i, 5);
  }
  return out;
}

// 정령 기본 힘 + 구유/밥그릇 유물 힘
function powerOf(s, B, relics = []) {
  let out = B.power[s];
  for (const id in R.CALLERS) if (relics.includes(id) && R.CALLERS[id][0] === s) out += R.CALLERS[id][2];
  return out;
}

// 하회탈: 줄에서 앞에 병아리가 아닌 정령이 있는 첫 병아리를 앞 정령으로 복사 치환
function masked(line, relics, maskReady) {
  if (!maskReady || !relics.includes('mask')) return line;
  for (let i = 1; i < line.length; i++) {
    if (line[i].s !== R.CHICK || line[i - 1].s === R.CHICK) continue;
    const out = line.slice();
    out[i] = { ...line[i], s: line[i - 1].s, masked: true };
    return out;
  }
  return line;
}

// 유물 배수 더하기(plus)와 곱하기(times)
function relicGifts(line, l, list, lv, S) {
  const relics = S.relics || [], n = l.length, out = { plus: 0, times: 1, fx: {}, top: 0 };
  const ids = list.map(c => c.id);
  const plus = (id, v) => { if (!relics.includes(id) || v <= 0) return; out.plus += v; out.fx[id] = '+' + num(v); };
  const times = (id, yes, v) => { if (!relics.includes(id) || !yes) return; const m = v || R.RV[id]; out.times *= m; out.fx[id] = '×' + num(m); };
  for (const id in R.TOU) plus(id, S.stacks?.[id] || 0);
  plus('scale', S.scale || 0);
  plus('fleece', R.RV.fleece * l.filter(s => s === 2).length);
  plus('jegi', R.RV.jegi * line.filter(h => h.kept).length);
  plus('ember', R.RV.ember * l.filter(s => lv(s, 'fire') > 0).length);
  if (relics.includes('top') && ids.some(id => (S.lastCombos || []).includes(id))) out.top = cent((S.topStack || 0) + R.RV.top);
  plus('top', out.top);
  times('ledger', S.leftChances === 1);
  times('geese', n > 1 && l[0] === l[n - 1]);
  times('hen', l.filter(s => s === R.CHICK).length === 1);
  times('knot', new Set(l).size >= 3);
  times('gonggi', n >= R.SEND);
  times('drum', list.length >= 2);
  times('lamp', list.length === 1);
  times('ribbon', (S.last || []).length > 0 && S.last[S.last.length - 1] === l[0]);
  const fresh = ids.filter(id => !(S.usedCombos || []).includes(id)).length;
  times('rods', fresh > 0, cent(Math.pow(R.RV.rods, fresh)));
  return out;
}

function betterTally(a, b) {
  if (!b) return true;
  if (a.shown !== b.shown) return a.shown > b.shown;
  return a.damage > b.damage;
}

// 줄 선 정령들의 피해 계산 (백도 흰 돼지 자동 최적화 포함)
// line: 정령 번호 배열 또는 정령 객체 배열 [{ s, key, wild, kept, ... }]
function score(line, found = {}, B = newBuild(), T = {}, S = {}) {
  const norm = line.map((h, i) => typeof h === 'number' ? { s: h, key: i + 1 } : h);
  const wilds = [];
  for (let i = 0; i < norm.length; i++) if (norm[i].wild) wilds.push(i);
  if (!wilds.length) return scorePlain(norm, found, B, T, S);
  const work = norm.map(h => ({ ...h }));
  let best = null;
  if (wilds.length === 1) {
    for (let s = 0; s < 5; s++) {
      work[wilds[0]].s = s;
      const r = scorePlain(work, found, B, T, S);
      if (betterTally(r, best)) best = r;
    }
    return best;
  }
  if (wilds.length === 2) {
    for (let s0 = 0; s0 < 5; s0++) {
      work[wilds[0]].s = s0;
      for (let s1 = 0; s1 < 5; s1++) {
        work[wilds[1]].s = s1;
        const r = scorePlain(work, found, B, T, S);
        if (betterTally(r, best)) best = r;
      }
    }
    return best;
  }
  // 셋 이상은 앞에서부터 차례로 최적 정령 선택 (rules_duel.gd와 동일)
  for (const idx of wilds) {
    let pickS = 0, stepBest = null;
    for (let s = 0; s < 5; s++) {
      work[idx].s = s;
      const r = scorePlain(work, found, B, T, S);
      if (betterTally(r, stepBest)) { stepBest = r; pickS = s; }
    }
    work[idx].s = pickS;
    best = stepBest;
  }
  return best;
}

// rules_duel.gd _score_plain 1:1 이식
function scorePlain(rawLine, found = {}, B = newBuild(), T = {}, S = {}) {
  const relics = S.relics || [];
  const line = masked(rawLine, relics, S.maskReady);
  const l = line.map(h => h.s), n = l.length;
  const M = R.MARKS;
  const lv = (s, k) => !T.mute && B.mark[s]?.k === k ? B.mark[s].lv : 0;
  const all = combos(l, S.hero === 'utu')
    .filter(c => !(T.aim === 'combo' && c.id === S.aim))
    .map(c => ({ ...c, x: c.x + (B.combo[c.id] || 0) + (c.id === 'pair' && relics.includes('twin') ? R.RV.twin : 0) }));
  const evo = all.find(c => c.id === 'evo') || null;
  const fx = {};
  for (const id in R.CALLERS) if (relics.includes(id) && l.includes(R.CALLERS[id][0])) fx[id] = '힘 +' + num(R.CALLERS[id][2]);

  // 1. 기본 힘 + 불 + 나무
  const own = line.map(h => {
    const s = h.s;
    return powerOf(s, B, relics) + M.fire.v * lv(s, 'fire') + M.wood.v * lv(s, 'wood') * l.filter(x => x === s).length;
  });

  // 2. 돼지꿈, 도깨비감투
  if (relics.includes('pigdream') && n > 1 && l[0] === 0) {
    for (let i = 1; i < n; i++) own[i] += R.RV.pigdream;
    fx.pigdream = '힘 +' + num(R.RV.pigdream);
  }
  if (relics.includes('cap') && n > 1) {
    const mn = Math.min(...own), mx = Math.max(...own);
    if (mn < mx) { own[own.indexOf(mn)] = mx; fx.cap = '힘 ' + num(mx); }
  }

  // 3. 적 특성(정령별)
  const each = [];
  for (let i = 0; i < n; i++) {
    const s = l[i];
    let v = own[i], k = 1;
    if (T.armor) v = Math.max(0, v - T.armor);
    if (T.weak && v <= T.weak) k = 0;
    if (T.same && l.indexOf(s) < i) k *= T.same;
    if (T.curse && S.last?.includes(s)) k *= T.curse;
    if (T.aim === 'spirit' && s === S.aim || T.aim === 'place' && S.aim?.includes(i)) k = 0;
    if ('front' in T && i === 0) k *= T.front;
    if ('back' in T && i === n - 1) k *= T.back;
    if (T.fear) k *= Math.max(0, 1 - T.fear * i);
    if (T.plainSpirit && !(evo && i >= evo.from && i < evo.from + evo.n)) k *= T.plainSpirit;
    each.push(cent(v * k));
  }
  if ('top' in T && n) each[each.indexOf(Math.max(...each))] *= T.top;

  // 4. 춤추는 널판, 앙부일구
  if (relics.includes('seesaw') && n > 0) {
    each[0] = cent(each[0] * R.RV.seesaw);
    fx.seesaw = '힘 ×' + num(R.RV.seesaw);
  }
  if ((S.sun ?? -1) >= 0 && relics.includes('dial') && l.includes(S.sun)) {
    for (let i = 0; i < n; i++) if (l[i] === S.sun) each[i] = cent(each[i] * R.RV.dial);
    fx.dial = '힘 ×' + num(R.RV.dial);
  }

  // 5. 물, 바람, 우투리 괴력
  let wind = 1;
  for (let i = 0; i < n; i++) {
    if (i + 1 < n) each[i + 1] = cent(each[i + 1] * (1 + M.water.v * lv(l[i], 'water')));
    wind += M.wind.v * lv(l[i], 'wind');
    if (S.mightKey && line[i].key === S.mightKey) each[i] *= R.MIGHT;
  }
  wind = cent(wind);

  // 6. 메아리 바위
  if (relics.includes('echo') && n > 1) {
    each[n - 1] = cent(each[n - 1] + each[0]);
    fx.echo = '힘 +' + num(each[0]);
  }

  const sum = cent(each.reduce((a, b) => a + b, 0));
  const kinds = new Set(l).size;
  const seen = all.filter(c => !R.COMBOS[c.id].hide || found[c.id]);
  const use = a => T.single && a.length > 1 ? [a.reduce((p, c) => c.x > p.x ? c : p)] : a;
  const layers = a => Math.max(0, (S.plate || 0) - (T.kindCut ? kinds : a.length));
  const cut = a => {
    if (!n) return 1;
    if (T.plain && !a.length) return T.plain;
    if (T.need && n < T.need || T.kinds && kinds < T.kinds) return T.few;
    return T.plate ? cent(1 - (T.layer || 0.2) * layers(a)) : 1;
  };
  const gifts = a => n > 0 ? relicGifts(line, l, a, lv, S) : { plus: 0, times: 1, fx: {}, top: 0 };
  const mul = (a, full) => {
    const g = gifts(a);
    return cent(a.reduce((m, c) => m * c.x, wind + g.plus) * cut(full) * g.times);
  };
  const maxHp = S.max || 1;
  const most = T.cap ? Math.round(T.cap * maxHp) : Infinity;
  const leastNeed = T.least ? T.least * maxHp : 0;
  const hurt = (a, full) => {
    const d = Math.round(sum * mul(a, full));
    return T.least && d < leastNeed ? 0 : Math.min(d, most);
  };

  const list = use(all), known = use(seen);
  const gKnown = gifts(known), gAll = gifts(list);
  Object.assign(fx, gKnown.fx);
  if (relics.includes('mask') && line.some(h => h.masked)) fx.mask = '변신';
  if (relics.includes('twin') && known.some(c => c.id === 'pair')) fx.twin = '+' + num(R.RV.twin);
  if (relics.includes('gong') && known.length && (S.zeal ?? 0) < R.ZEAL && !S.fever) fx.gong = '신명 +' + (R.RV.gong * known.length);

  return {
    resolved: l, each, sum, wind,
    mult: mul(list, all), damage: hurt(list, all), cut: cut(all), plate: layers(all),
    combos: list, all, known, knownMult: mul(known, seen), knownCut: cut(seen),
    secret: all.length - seen.length, shown: hurt(known, seen),
    evo, most, leastNeed: Math.ceil(leastNeed),
    fx, top: gAll.top,
    relicPlus: gKnown.plus, relicTimes: gKnown.times,
    relicPlusAll: gAll.plus, relicTimesAll: gAll.times,
    has: id => all.some(c => c.id === id),
  };
}

// 개별 전투 상태
class Fight {
  constructor(saved) {
    Object.assign(this, {
      hp: 1, max: 1, hero: 'hong', B: newBuild(), T: {},
      relics: [], stacks: {}, scale: 0, zeal: 0, fever: false,
      risen: false, rose: false,
      plate: 0, last: [], aim: null, turn: 0, left: R.THROWS, bonus: R.BONUS, wish: 0,
      skillReady: true, mightKey: -1,
      sun: -1, maskReady: true, pearlUsed: false, nextExtra: 0,
      topStack: 0, lastCombos: [], usedCombos: [],
      hand: [], phase: 'throw', log: [], next: 1,
      drawn: 0, gift: 0, backReady: true, swap: false,   // 이번 공격에 던진 수, 총돌격으로 더 나올 수, 물리기
    }, saved || {});
    if (!saved?.log) {
      this.sun = this.relics.includes('dial') ? Math.floor(Math.random() * 5) : -1;
      this.ready();
    }
  }

  get chances() { return this.T.chances || R.CHANCES; }
  get leftChances() { return Math.max(0, this.chances - this.turn); }
  get keepMax() { return R.KEEP + (this.relics.includes('netbag') ? R.RV.netbag : 0); }
  get send() { return (this.now.send || R.SEND) + (this.fever ? R.ZEAL_EXTRA : 0); }
  get now() {
    return this.T.turns
      ? { ...R.FOES[this.T.turns[this.turn % this.T.turns.length]], chances: this.T.chances }
      : this.T;
  }

  ready(rnd = Math.random) {
    const T = this.now, pick = a => a[Math.floor(rnd() * a.length)];
    this.left = R.THROWS + this.nextExtra;
    this.drawn = this.gift = 0;
    this.nextExtra = 0;
    this.wish = 0;
    this.fever = false;
    this.mightKey = -1;
    if (this.sun >= 0) this.sun = (this.sun + 1) % 5;
    this.bonus = T.bonus ?? R.BONUS;
    if (this.T.turns || !this.turn || this.rose) this.plate = T.plate || 0;
    if (T.aim === 'spirit') this.aim = pick([0, 1, 2, 3, 4].filter(s => s !== this.aim));
    else if (T.aim === 'combo') this.aim = pick(['evo', 'step', 'modo'].filter(s => s !== this.aim));
    else if (T.aim === 'place') {
      const a = pick([0, 1, 2, 3]);
      this.aim = [a, pick([0, 1, 2, 3].filter(b => b !== a))].sort();
    } else this.aim = null;
  }

  throwYut(zone, rnd = Math.random) {
    if (this.phase !== 'throw' || this.left <= 0) return null;
    const z = forceZones(this.relics, this)[zone];
    const got = toss(zone, rnd, this.relics, this);
    const wild = got === 0 && rnd() < (z.wild ?? 0.25);   // 1번 가락만 앞면이면 백도(흰 돼지)
    this.left--;
    this.drawn++;
    this.hand.push({ s: got, key: this.next++, old: false, kept: false, wild, at: 0 });
    // 물리기로 다시 던질 때는 바꾸기만 하고 덤도 신명도 없다
    if (this.swap) {
      this.swap = false;
      this.phase = 'choose';
      return { got, wild, again: false, wished: false, missed: false, gift: -1 };
    }
    const missed = got === R.CHICK || !!z.want && !z.want.includes(got);
    if (!this.fever) this.zeal = Math.min(R.ZEAL, this.zeal + (missed ? R.ZEAL_MISS : 1));
    let again = false, wished = false, gift = -1;
    if (this.bonus > 0) {
      if (got === 3 || (got === 1 && this.relics.includes('moonbell'))) {
        this.bonus--; this.left++; again = true;
      } else if (got === 4) {
        this.bonus--; this.wish++; wished = true;
      }
    }
    if (this.gift > 0) {
      this.gift--;
      let x = rnd();
      gift = Math.max(0, R.GIFT.findIndex(o => (x -= o) < 0));
      this.hand.push({ s: gift, key: this.next++, old: false, kept: false, wild: false, at: 0, from: 'zeal' });
    }
    if (this.left === 0) this.phase = this.wish > 0 ? 'wish' : 'choose';
    return { got, wild, again, wished, missed, gift };
  }

  // 물리기: 싸움마다 한 번, 한 마리를 돌려보내고 한 번 다시 던진다
  canBack() { return this.backReady && this.phase === 'choose' && this.hand.length > 0; }
  takeBack(key) {
    if (!this.canBack() || !this.held(key)) return false;
    this.clear();
    this.hand = this.hand.filter(h => h.key !== key);
    if (this.mightKey === key) this.mightKey = -1;
    this.backReady = false;
    this.swap = true;
    this.left = 1;
    this.phase = 'throw';
    return true;
  }

  // 모의 덤: 다 던진 뒤 원하는 정령 하나 부르기
  callWish(s) {
    if (this.phase !== 'wish' || this.wish <= 0 || s < 0 || s > 4) return false;
    this.wish--;
    this.hand.push({ s, key: this.next++, old: false, kept: false, wild: false, at: 0, from: 'wish' });
    if (this.wish === 0) this.phase = 'choose';
    return true;
  }

  // 신명 총돌격: 첫 윷을 던지기 전에 켜거나 취소한다. 세 번 던지는 동안 한 마리씩 더 나오고 여섯까지 선다
  canZeal() { return this.phase === 'throw' && !this.drawn && !this.swap && (this.fever || this.zeal >= R.ZEAL); }
  useZeal() {
    if (!this.canZeal()) return false;
    this.fever = !this.fever;
    this.zeal = this.fever ? 0 : R.ZEAL;
    this.gift = this.fever ? R.ZEAL_GIFT : 0;
    return true;
  }

  // 영웅 재주 (전투마다 한 번)
  canSkill() { return this.skillReady && (this.phase === 'throw' || this.phase === 'choose') && this.hand.length > 0; }
  held(key) { return this.hand.find(h => h.key === key) || null; }

  // 홍길동: 윷가락 하나 뒤집기 (앞면 +1 또는 -1)
  flipTo(key, way) {
    const h = this.held(key);
    if (!h || h.s === R.CHICK) return -1;
    const target = R.SPIRITS[h.s].flats + way;
    if (target < 0 || target > 4) return -1;
    return R.SPIRITS.findIndex(sp => sp.flats === target);
  }
  skillFlip(key, way) {
    const to = this.flipTo(key, way);
    if (this.hero !== 'hong' || !this.canSkill() || to < 0) return false;
    const h = this.held(key);
    h.s = to; h.wild = false;
    this.skillReady = false;
    return true;
  }
  // 바리공주: 똑같은 정령 하나 더 부르기
  skillCall(key) {
    const src = this.held(key);
    if (this.hero !== 'bari' || !this.canSkill() || !src) return false;
    this.hand.push({ s: src.s, key: this.next++, old: false, kept: false, wild: !!src.wild, at: 0, from: 'soul' });
    this.skillReady = false;
    return true;
  }
  // 우투리: 고른 정령 이번 공격 힘 2배
  skillMight(key) {
    const h = this.held(key);
    if (this.hero !== 'utu' || !this.canSkill() || !h) return false;
    this.mightKey = key;
    this.skillReady = false;
    return true;
  }
  // 전우치: 고른 정령을 원하는 정령(0~4)으로 바꾸기
  skillTransform(key, s) {
    const h = this.held(key);
    if (this.hero !== 'jeon' || !this.canSkill() || !h || s < 0 || s > 4 || h.s === s) return false;
    h.s = s; h.wild = false;
    this.skillReady = false;
    return true;
  }

  score(found, line) { return score(line || this.sent(), found, this.B, this.now, this); }
  sent() { return this.hand.filter(h => h.at).sort((a, b) => a.at - b.at); }
  kept() { return this.hand.filter(h => !h.at); }

  pick(key) {
    if (this.phase !== 'choose') return false;
    const h = this.hand.find(x => x.key === key), n = this.sent().length;
    if (!h || (!h.at && n >= this.send)) return false;
    if (h.at) {
      const at = h.at; h.at = 0;
      for (const o of this.hand) if (o.at > at) o.at--;
    } else h.at = n + 1;
    return true;
  }
  clear() { for (const h of this.hand) h.at = 0; }

  problem() {
    if (this.phase === 'throw') return `윷을 ${this.left}번 더 던지세요`;
    if (this.phase === 'wish') return '부를 정령을 고르세요';
    if (this.phase !== 'choose') return '싸움이 끝남';
    const n = this.sent().length;
    const over = Math.min(this.kept().length - this.keepMax, this.send - n);
    if (over > 0) return `${['', '하나', '둘', '셋', '넷', '다섯', '여섯'][Math.min(6, over)]} 더 줄 세우기`;
    if (n === 0) return '정령을 줄 세우기';
    return '';
  }

  // 돌격 후 유물 누적
  relicsAfter(r, T) {
    const l = r.resolved;
    for (const id in R.TOU) {
      if (this.relics.includes(id)) {
        const cnt = l.filter(s => s === R.TOU[id][0]).length;
        this.stacks[id] = cent((this.stacks[id] || 0) + R.TOU[id][1] * cnt);
      }
    }
    const marked = k => T.mute ? 0 : l.filter(s => this.B.mark[s]?.k === k).length;
    if (this.relics.includes('sacred')) {
      const w = marked('wood');
      if (w > 0) for (let s = 0; s < 6; s++) this.B.power[s] = cent(this.B.power[s] + R.RV.sacred * w);
    }
    if (this.relics.includes('pearl') && !this.pearlUsed && marked('water') > 0) {
      this.pearlUsed = true;
      this.nextExtra = R.RV.pearl;
    }
    if (this.relics.includes('gong') && !this.fever) {
      this.zeal = Math.min(R.ZEAL, this.zeal + R.RV.gong * r.combos.length);
    }
    if (r.fx.mask) this.maskReady = false;
    this.topStack = r.top;
    this.lastCombos = r.combos.map(c => c.id);
    for (const id of this.lastCombos) if (!this.usedCombos.includes(id)) this.usedCombos.push(id);
  }

  attack() {
    if (this.problem()) return null;
    const line = this.sent(), r = this.score({}), after = {}, T = this.now;
    const wasFever = this.fever;
    this.hp = Math.max(0, this.hp - r.damage);
    this.plate = r.plate;
    this.relicsAfter(r, T);
    this.last = r.resolved.slice();
    this.fever = false;
    this.rose = false;
    this.log.push({ line: r.resolved.slice(), damage: r.damage, combos: r.combos.map(c => c.id), fever: wasFever });
    this.B.power[R.CHICK] += this.B.sprout * r.resolved.filter(s => s === R.CHICK).length;
    this.hand = this.kept().map(h => ({ ...h, old: true, kept: true, at: 0 }));
    this.turn++;

    // 보스 두 번째 몸: 처음 쓰러지면 60% 체력으로 다시 일어서고 공격 기회 회복
    if (this.hp <= 0 && this.T.boss && !this.risen) {
      this.risen = true;
      this.rose = true;
      this.max = Math.round(this.max * R.RISE);
      this.hp = this.max;
      this.turn = 0;
      this.phase = 'throw';
      this.ready();
      return { line, ...r, after, trait: T.trait, rose: true, fever: wasFever };
    }

    this.phase = this.hp <= 0 ? 'won' : this.turn >= this.chances ? 'lost' : 'throw';
    if (this.phase === 'throw') {
      const heal = Math.round((T.heal || 0) * this.max + (T.drain || 0) * r.damage);
      if (heal > 0) { after.heal = Math.min(heal, this.max - this.hp); this.hp += after.heal; }
      if (T.steal && this.hand.length) {
        after.stolen = this.hand.reduce((a, b) => powerOf(b.s, this.B, this.relics) > powerOf(a.s, this.B, this.relics) ? b : a);
        this.hand = this.hand.filter(h => h !== after.stolen);
      }
      this.ready();
    }
    return { line, ...r, after, trait: T.trait, rose: false, fever: wasFever };
  }

  save() {
    const {
      hp, max, hero, risen, rose, plate, last, aim, turn, left, bonus, wish,
      zeal, fever, skillReady, mightKey, sun, maskReady, pearlUsed, nextExtra,
      topStack, lastCombos, usedCombos, hand, phase, log, next, drawn, gift, backReady, swap,
    } = this;
    return {
      hp, max, hero, risen, rose, plate, last, aim, turn, left, bonus, wish,
      zeal, fever, skillReady, mightKey, sun, maskReady, pearlUsed, nextExtra,
      topStack, lastCombos, usedCombos, hand, phase, log, next, drawn, gift, backReady, swap,
    };
  }
}

// 원정: 영웅 하나로 5월드 15전투 진행
class Run {
  constructor(saved) {
    Object.assign(this, {
      v: 9, hero: 'hong', n: 0, lost: 0, road: null,
      B: newBuild(), chicks: 0,
      relics: [], stacks: {}, scale: 0, zeal: 0,
      conjures: 0, rewardStep: null, offer: null, relicOffer: null, got: [],
    }, saved || {});
    this.road = this.road || Run.road();
    if (saved?.conjures === undefined) this.conjures = this.hero === 'jeon' ? R.CONJURES : 0;
    if (saved?.fight) {
      this.fight = new Fight({
        ...saved.fight, hero: this.hero, B: this.B, T: this.foe,
        relics: this.relics, stacks: this.stacks, scale: this.scale,
      });
      this.zeal = this.fight.zeal;
    } else this.start();
  }

  static road(rnd = Math.random) {
    return [1, 2, 3, 4, 5].flatMap(w => {
      const all = Object.keys(R.FOES).filter(k => R.FOES[k].world === w);
      const few = all.filter(k => !R.FOES[k].boss);
      // 첫 싸움은 배우기 쉽게 공격 기회가 네 번인 중갑 오우거
      const a = few.splice(w === 1 ? few.indexOf('elite') : Math.floor(rnd() * few.length), 1);
      const b = few.splice(Math.floor(rnd() * few.length), 1);
      return [...a, ...b, all.find(k => R.FOES[k].boss)];
    });
  }

  look(n) {
    const id = this.road[n];
    return id && { id, ...R.FOES[id], hp: Math.round(R.FOES[id].hp * R.EASE[R.FOES[id].world - 1]), bg: R.BG[R.FOES[id].world][+!!R.FOES[id].boss] };
  }
  get foe() { return this.look(this.n); }

  start() {
    this.back = JSON.stringify([this.B, this.chicks, this.stacks, this.scale, this.zeal]);
    const T = this.foe, hp = Math.round(T.hp * Math.max(0.4, 0.85 ** this.lost));   // 지고 다시 할 때마다 적 체력 -15%
    this.fight = new Fight({
      hp, max: hp, hero: this.hero, B: this.B, T,
      relics: this.relics, stacks: this.stacks, scale: this.scale, zeal: this.zeal,
    });
    this.rewardStep = null;
    this.offer = null;
    this.relicOffer = null;
  }

  retry() {
    this.lost++;
    [this.B, this.chicks, this.stacks, this.scale, this.zeal] = JSON.parse(this.back);
    this.start();
  }

  attack() {
    const r = this.fight.attack();
    if (!r) return null;
    this.chicks += r.resolved.filter(s => s === R.CHICK).length;
    this.zeal = this.fight.zeal;
    if (this.fight.phase === 'won') {
      if (this.relics.includes('scale')) this.scale = cent(this.scale + R.RV.scale);
      if (!this.done) this.rewardStep = this.foe.boss ? 'relic' : 'card';
    }
    return r;
  }

  get done() { return this.fight.phase === 'won' && this.n === this.road.length - 1; }

  // 전우치 보상 카드 다시 뽑기 (유물 보상은 제외)
  canReroll() { return this.hero === 'jeon' && this.conjures > 0 && (this.rewardStep === 'card' || this.rewardStep === 'boss_attr') && !!this.offer; }
  reroll(rnd = Math.random) {
    if (!this.canReroll()) return false;
    this.conjures--;
    this.offer = null;
    this.offers(rnd);
    return true;
  }

  // 보스 처치 후 전투 유물 셋 뽑기 (등급 가중치, 보스 유물 최소 1개 보장)
  relicOffers(rnd = Math.random) {
    if (this.relicOffer) return this.relicOffer;
    const w = this.foe.world;
    const pool = Object.keys(R.RELICS).filter(id => {
      if (this.relics.includes(id)) return false;
      if (id === 'cushion' && this.relics.includes('wrap')) return false;
      const info = R.RELICS[id];
      // 일반 속성 유물(불씨)은 월드 2부터, 보스 속성 유물(여의주·신목)은 월드 1 보스부터 가능
      if (info.attr && info.grade < 4 && w < 2) return false;
      return true;
    });
    const pickWeighted = arr => {
      const sum = arr.reduce((a, id) => a + R.RELIC_WEIGHT[R.RELICS[id].grade], 0);
      let x = rnd() * sum;
      for (const id of arr) { x -= R.RELIC_WEIGHT[R.RELICS[id].grade]; if (x <= 0) return id; }
      return arr[arr.length - 1];
    };
    const out = [];
    // 보스 유물(등급 4·5) 최소 하나는 포함
    const bosses = pool.filter(id => R.RELICS[id].grade >= 4);
    if (bosses.length) {
      const first = pickWeighted(bosses);
      out.push(first);
      pool.splice(pool.indexOf(first), 1);
    }
    while (out.length < 3 && pool.length) {
      const id = pickWeighted(pool);
      out.push(id);
      pool.splice(pool.indexOf(id), 1);
    }
    // 순서 섞기
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return this.relicOffer = out;
  }

  takeRelic(i) {
    const id = this.relicOffer?.[i];
    if (!id) return false;
    this.relics.push(id);
    this.got.push({ t: 'relic', id });
    this.relicOffer = null;
    this.rewardStep = 'boss_attr';
    this.offer = null;
    return true;
  }

  offers(rnd = Math.random) {
    if (this.offer) return this.offer;
    const pick = a => a[Math.floor(rnd() * a.length)], out = [], big = this.foe.world > 1, B = this.B;
    const same = (a, b) => a.t === b.t && a.s === b.s && a.id === b.id;
    const grade = () => { const x = rnd(); return x < R.GRADE[0] ? 0 : x < R.GRADE[0] + R.GRADE[1] ? 1 : 2; };
    const power = s => {
      const g = grade();
      if (s !== R.CHICK && g === 2 && !out.some(c => c.t === 'all') && rnd() < R.KING_CARD) {
        return { t: 'all', s: -1, g: 2, n: R.KING_GROW };
      }
      return { t: 'power', s, g, n: R.GROW[s][g] };
    };
    const combo = () => {
      const g = grade();
      const ids = this.hero === 'utu' ? ['evo', 'step', 'modo'] : ['pair', 'evo', 'step', 'modo'];
      const id = pick(ids);
      return { t: 'combo', id, g, n: (g + 1) / (id === 'pair' ? 4 : 2) };
    };
    const mark = () => {
      const avail = [0, 1, 2, 3, 4].filter(s => !out.some(c => c.t === 'mark' && c.s === s));
      const s = pick(avail), m = B.mark[s];
      const ks = Object.keys(R.MARKS).filter(k => !out.some(c => c.t === 'mark' && c.id === k));
      return { t: 'mark', s, id: m ? m.k : pick(ks.length ? ks : Object.keys(R.MARKS)), g: m ? 3 : 2, n: m ? m.lv + 1 : 1 };
    };
    const add = f => { for (let i = 0; i < 30; i++) { const c = f(); if (!out.some(o => same(o, c))) { out.push(c); return; } } };

    if (this.rewardStep === 'boss_attr' || this.n % 3 === 2) {
      while (out.length < 3) add(mark);
    } else {
      if (this.chicks >= R.CHICKS) add(() => B.sprout || rnd() < 0.5 ? power(R.CHICK) : { t: 'sprout', s: R.CHICK, g: 4, n: 1 });
      if (big) add(mark);
      add(() => power(pick([0, 1])));
      while (out.length < 3) add(() => rnd() < 0.5 ? combo() : power(pick([0, 1, 2, 3, 4])));
    }
    return this.offer = out;
  }

  take(i) {
    const c = this.offer?.[i], B = this.B;
    if (!c) return false;
    if (c.t === 'power') B.power[c.s] = cent(B.power[c.s] + c.n);
    if (c.t === 'all') for (let s = 0; s < 5; s++) B.power[s] = cent(B.power[s] + c.n);
    if (c.t === 'combo') B.combo[c.id] = cent((B.combo[c.id] || 0) + c.n);
    if (c.t === 'mark') B.mark[c.s] = { k: c.id, lv: c.n };
    if (c.t === 'sprout') B.sprout += c.n;
    this.got.push(c);
    const prevWorld = this.foe.world;
    this.offer = null;
    this.rewardStep = null;
    this.n++; this.lost = 0;
    if (this.foe && this.foe.world !== prevWorld && this.hero === 'jeon') this.conjures = R.CONJURES;
    this.start();
    return true;
  }

  save() {
    const { v, hero, n, lost, road, B, chicks, relics, stacks, scale, zeal, conjures, rewardStep, offer, relicOffer, got, back } = this;
    return JSON.parse(JSON.stringify({
      v, hero, n, lost, road, B, chicks, relics, stacks, scale, zeal, conjures, rewardStep, offer, relicOffer, got, back,
      fight: this.fight.save(),
    }));
  }
}

if (typeof module !== 'undefined') module.exports = { R, cent, num, forceZones, zoneOf, chanceOf, toss, combos, powerOf, score, newBuild, Fight, Run };
