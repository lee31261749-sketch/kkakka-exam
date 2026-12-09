// 기가 선생님 찍어줌 (2026-12-09 선생님 학습관 25문항·암기카드·요약노트 기반)
(function () {
  if (!globalThis.EXAM) return;
  const EXAM = globalThis.EXAM;
  const C = ['①', '②', '③', '④', '⑤'];

  const UNITS = {
    u1: '청소년기 영양과 식생활',
    u2: '의생활과 주거 생활',
    u3: '의생활과 주거 생활',
    u4: '재료의 종류와 특성',
    u5: '공구 사용과 안전',
    u6: '제품 설계와 제도'
  };

  function randInt(rand, min, max) {
    return Math.floor(rand() * (max - min + 1)) + min;
  }

  function shuffleWithAnswer(rand, options, answerIdx, fixed) {
    if (fixed) {
      return { choices: options.slice(), answer: answerIdx };
    }
    const indexed = options.map(function (text, idx) {
      return { text: text, isAns: idx === answerIdx };
    });
    for (let i = indexed.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = indexed[i];
      indexed[i] = indexed[j];
      indexed[j] = tmp;
    }
    const choices = [];
    let answer = 0;
    for (let k = 0; k < indexed.length; k++) {
      choices.push(indexed[k].text);
      if (indexed[k].isAns) answer = k;
    }
    return { choices: choices, answer: answer };
  }

  function buildChoices(rand, ansStr, candidates, fallbackFn) {
    const list = [ansStr];
    const seen = {};
    seen[ansStr] = true;
    for (let i = 0; i < candidates.length && list.length < 5; i++) {
      const c = String(candidates[i]).trim();
      if (!c || c.indexOf('NaN') !== -1 || c.indexOf('undefined') !== -1 || seen[c]) continue;
      seen[c] = true;
      list.push(c);
    }
    let k = 1;
    while (list.length < 5 && k <= 60) {
      const fb = String(fallbackFn(k)).trim();
      if (fb && fb.indexOf('NaN') === -1 && fb.indexOf('undefined') === -1 && !seen[fb]) {
        seen[fb] = true;
        list.push(fb);
      }
      k++;
    }
    for (let si = list.length - 1; si > 0; si--) {
      const sj = Math.floor(rand() * (si + 1));
      const tmp = list[si];
      list[si] = list[sj];
      list[sj] = tmp;
    }
    return { choices: list, answer: list.indexOf(ansStr) };
  }

  function escBogi(s) {
    return String(s).replace(/<보기>/g, '&lt;보기&gt;');
  }

  function fmtNum(n) {
    return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(1)));
  }

  // =========================================================
  // (A) 고정 25문항 — 선생님 학습관 QUIZ_DATA
  // =========================================================
  const FIXED_ITEMS = [
    {
      id: 1, unitKey: 'u1', page: 1, fixed: false, negative: false,
      q: '성장기 청소년 민수가 운동 후 근육을 만들고, 몸의 기능을 조절하는 호르몬과 효소를 구성하기 위해 챙겨 먹어야 하며, 소화되면 아미노산으로 분해되어 흡수되는 영양소는?',
      options: ['탄수화물', '단백질', '지방', '무기질', '비타민'],
      answer: 1,
      exp: '단백질은 근육·피부·혈액 등 신체 조직과 호르몬·효소를 구성하며, 몸속에서 아미노산으로 분해되어 흡수됩니다.'
    },
    {
      id: 2, unitKey: 'u1', page: 2, fixed: true, negative: false,
      q: '비타민에 대한 설명으로 옳은 것만을 <보기>에서 모두 고른 것은?',
      box: '<보기>\nㄱ. 지용성 비타민은 물에 잘 녹아 과잉 섭취 시 소변으로 배출된다.\nㄴ. 비타민 A가 부족하면 어두운 곳에서 잘 보이지 않는 야맹증이 생긴다.\nㄷ. 비타민 D는 칼슘과 인의 흡수를 도와 뼈 건강을 유지하며 부족 시 구루병이 생긴다.\nㄹ. 비타민 B₁과 C는 기름에 녹는 지용성 비타민이다.',
      options: ['ㄱ, ㄴ', 'ㄱ, ㄹ', 'ㄴ, ㄷ', 'ㄴ, ㄹ', 'ㄷ, ㄹ'],
      answer: 2,
      exp: 'ㄴ, ㄷ이 옳습니다. 지용성 비타민(A, D, E, K)은 기름에 녹아 체내에 저장되며, 수용성 비타민(B군, C)은 물에 녹아 과잉 섭취 시 소변으로 배출됩니다.'
    },
    {
      id: 3, unitKey: 'u1', page: 1, fixed: true, negative: false,
      q: '어떤 영양 간식 1봉지의 총 열량이 150kcal이다. 이 간식에 탄수화물 15g과 단백질 9g이 들어 있다면, 지방은 몇 g 들어 있는가? (단, 에너지는 세 영양소에서만 공급된다.)',
      options: ['4g', '5g', '6g', '7g', '8g'],
      answer: 2,
      exp: '탄수화물(15×4 = 60kcal) + 단백질(9×4 = 36kcal) = 96kcal입니다. 남은 열량 150 - 96 = 54kcal를 지방 1g당 열량(9kcal)으로 나누면 54 ÷ 9 = 6g입니다.'
    },
    {
      id: 4, unitKey: 'u1', page: 2, fixed: false, negative: false,
      q: '평소 얼굴이 창백하고 어지럼증을 자주 느끼는 학생이 혈액 속 헤모글로빈 부족으로 빈혈 진단을 받았다. 이 학생에게 가장 필요한 무기질과, 그 무기질의 체내 흡수를 돕는 비타민의 조합으로 바른 것은?',
      options: ['칼슘 - 비타민 A', '칼슘 - 비타민 B₁', '철 - 비타민 C', '철 - 비타민 D', '나트륨 - 비타민 B₂'],
      answer: 2,
      exp: '헤모글로빈을 구성해 빈혈을 예방하는 무기질은 ‘철’이며, 철의 체내 흡수를 돕는 영양소는 ‘비타민 C’입니다.'
    },
    {
      id: 5, unitKey: 'u1', page: 3, fixed: false, negative: true,
      q: '다음은 지우의 하루 식생활 일기이다. 지우의 식습관을 건강하게 개선하기 위한 조언으로 가장 적절하지 <u><b>않은</b></u> 것은?',
      box: '[지우의 식생활 일기]\n늦잠을 자서 아침을 거르고, 점심에는 채소 반찬을 모두 남겼다. 하교 후 편의점에서 컵라면과 탄산음료를 먹고, 밤 11시에 치킨을 시켜 먹었다.',
      options: [
        '아침 식사를 챙겨 먹어 두뇌 활동에 필요한 에너지를 공급한다.',
        '채소와 과일을 골고루 섭취해 비타민과 무기질을 보충한다.',
        '탄산음료 대신 물을 충분히 마시는 습관을 들인다.',
        '밤늦은 야식은 소화 불량과 비만을 유발하므로 줄인다.',
        '부족한 영양을 채우기 위해 다음 날 점심 한 끼에 하루 치 음식을 몰아서 먹는다.'
      ],
      answer: 4,
      exp: '한 끼에 하루 치 음식을 몰아서 먹는 폭식은 위장에 부담을 주고 비만을 유발하므로, 세 끼를 규칙적으로 적정량 먹는 것이 바람직합니다.'
    },
    {
      id: 6, unitKey: 'u2', page: 4, fixed: false, negative: false,
      q: '소방관의 제복, 학교 교복, 병원 의사의 가운에서 공통으로 가장 두드러지게 나타나는 의복의 기능은?',
      options: [
        '추위와 더위로부터 체온을 조절하는 기능',
        '개인의 개성과 취향을 자유롭게 표현하는 기능',
        '소속 집단이나 직업, 사회적 역할을 드러내는 기능',
        '자외선이나 외부 충격으로부터 피부를 보호하는 기능',
        '몸의 움직임을 편하게 하여 활동성을 높이는 기능'
      ],
      answer: 2,
      exp: '제복, 교복, 의사 가운 등은 착용자가 속한 집단이나 직업, 사회적 역할을 외부에 명확하게 드러내는 사회적 표현 기능입니다.'
    },
    {
      id: 7, unitKey: 'u2', page: 5, fixed: false, negative: false,
      q: '키가 작고 통통한 체형을 가진 친구가 키가 좀 더 커 보이고 날씬해 보이도록 옷을 고르려 한다. 의복 디자인 요소의 착시 효과를 가장 잘 활용한 조합은?',
      options: [
        '가로선 + 밝은 난색 + 두껍고 거친 재질',
        '세로선 + 어두운 한색 + 얇고 매끄러운 재질',
        '곡선 + 화려한 원색 대비 + 큰 무늬',
        '가로선 + 광택이 강한 재질 + 큰 체크무늬',
        '사선 + 밝은 파스텔 톤 + 부피감 있는 패딩 재질'
      ],
      answer: 1,
      exp: '세로선은 시선을 위아래로 유도해 키가 커 보이게 하고, 어두운 한색과 얇고 매끄러운 재질은 체형이 축소되어 날씬해 보이게 합니다.'
    },
    {
      id: 8, unitKey: 'u2', page: 6, fixed: false, negative: true,
      q: 'T.P.O.(시간·장소·상황)에 맞는 옷차림으로 적절하지 <u><b>않은</b></u> 것은?',
      options: [
        '등산할 때: 땀 흡수가 잘되고 활동하기 편한 기능성 복장과 등산화',
        '결혼식 하객으로 참석할 때: 신부보다 눈에 띄지 않는 단정하고 예의 바른 정장',
        '병문안을 갈 때: 환자에게 부담을 주지 않는 깔끔하고 차분한 옷차림',
        '여름철 야외 체육대회에 참가할 때: 통풍이 잘되는 반소매 운동복과 운동화',
        '조용한 클래식 음악회에 갈 때: 움직일 때마다 소리가 크게 나는 장식이 달린 옷'
      ],
      answer: 4,
      exp: '조용히 감상해야 하는 클래식 음악회에서는 소음을 유발하는 장식이 달린 옷을 피하고 단정하고 정숙한 옷차림을 해야 합니다.'
    },
    {
      id: 9, unitKey: 'u2', page: 5, fixed: false, negative: false,
      q: '얼굴이 둥근 편이라 시선을 아래로 분산시켜 얼굴이 덜 동그랗고 갸름해 보이도록 연출하고 싶을 때, 가장 어울리는 목둘레선(네크라인)은?',
      options: [
        '둥근 모양의 라운드 네크라인',
        '목을 답답하게 감싸는 높은 터틀넥',
        '직선으로 깊게 파인 V 네크라인',
        '가로로 넓게 퍼진 보트 네크라인',
        '주름과 프릴이 목 주변에 풍성한 칼라'
      ],
      answer: 2,
      exp: '둥근 얼굴형은 직선으로 길게 파인 V 네크라인을 입으면 시선이 세로로 분산되어 얼굴이 갸름해 보이는 효과가 있습니다.'
    },
    {
      id: 10, unitKey: 'u3', page: 7, fixed: false, negative: true,
      q: '주거의 기능과 일상생활 사례를 연결한 것 중 옳지 <u><b>않은</b></u> 것은?',
      options: [
        '휴식 및 재충전의 공간 - 하루 일과를 마치고 침실에서 편안히 잠을 잔다.',
        '외부 위험으로부터의 보호 - 태풍과 폭우를 피해 안전한 집 안에서 지낸다.',
        '사생활 보호의 공간 - 각자의 방에서 타인의 방해 없이 일기를 쓰거나 공부한다.',
        '자녀 양육 및 가족 보호 - 어린아이를 돌보고 가족이 모여 정서적 안정을 나눈다.',
        '가사노동의 공간 - 이웃 주민들과 동네 공원에 모여 플리마켓을 연다.'
      ],
      answer: 4,
      exp: '가사노동은 식사 준비, 설거지, 청소, 세탁 등 가정생활을 유지하는 활동입니다. 동네 공원 플리마켓은 지역사회 교류 활동입니다.'
    },
    {
      id: 11, unitKey: 'u3', page: 7, fixed: false, negative: false,
      q: '스마트폰 앱으로 외출 중에도 집 안의 조명, 보일러, 보안 카메라를 원격 제어하는 스마트홈을 꾸미려는 가족이 추구하는 주생활 양식은?',
      options: ['간소함 추구', '자연 친화 추구', '전통 생활 양식 추구', '첨단 정보 기술 추구', '취미 추구'],
      answer: 3,
      exp: '사물인터넷(IoT)과 스마트폰 등을 활용해 편리하고 안전하게 주거를 관리하는 것은 ‘첨단 정보 기술 추구’ 양식입니다.'
    },
    {
      id: 12, unitKey: 'u3', page: 8, fixed: true, negative: false,
      q: '근린 환경 중 ‘사회적 환경’에 해당하는 것만을 <보기>에서 고른 것은?',
      box: '<보기>\nㄱ. 집 앞 시내버스 정류장\nㄴ. 아파트 주민 자치 회의\nㄷ. 동네 주민들이 함께하는 마을 봉사 동아리\nㄹ. 집 근처에 새로 지어진 공공 체육관',
      options: ['ㄱ, ㄴ', 'ㄱ, ㄹ', 'ㄴ, ㄷ', 'ㄴ, ㄹ', 'ㄷ, ㄹ'],
      answer: 2,
      exp: '주민 자치 회의(ㄴ), 마을 봉사 동아리(ㄷ)처럼 사람과 인간관계, 공동체 활동은 사회적 환경이며, 버스 정류장(ㄱ)과 공공 체육관(ㄹ)은 물리적 환경입니다.'
    },
    {
      id: 13, unitKey: 'u3', page: 8, fixed: false, negative: false,
      q: '다음 설명에 해당하는 공동체 주거 형태는?',
      box: '개별 가족이 각자 독립된 주택에서 사생활을 유지하며 생활하되, 공동 식당·세탁실·도서관·정원 등의 공간을 함께 마련해 이용하고 공동체의 일을 민주적으로 결정한다.',
      options: ['코하우징', '셰어 하우스', '원룸', '단독 주택', '기숙사'],
      answer: 0,
      exp: '독립된 주택을 따로 가지면서 공동 시설을 함께 이용하는 주거 형태는 ‘코하우징’입니다. (한집에서 각자 방을 쓰고 거실·부엌을 공유하면 셰어 하우스)'
    },
    {
      id: 14, unitKey: 'u4', page: 9, fixed: false, negative: false,
      q: '목재 중 원목은 크게 ‘연한 목재’와 ‘단단한 목재’로 나뉜다. 느티나무, 물푸레나무, 호두나무 등이 속하는 ‘단단한 목재’의 특징으로 옳은 것은?',
      options: [
        '무게가 가볍고 색이 매우 밝다.',
        '무겁고 색이 진하며 나뭇결 무늬가 아름답다.',
        '톱질이나 대패질이 연한 목재보다 훨씬 쉽다.',
        '나무를 잘게 부숴 접착제로 붙여서 만든다.',
        '열과 전기를 금속처럼 매우 잘 전달한다.'
      ],
      answer: 1,
      exp: '단단한 목재(활엽수)는 무겁고 색이 진하며 나뭇결 무늬가 아름다워 고급 가구나 바닥재로 많이 쓰입니다.'
    },
    {
      id: 15, unitKey: 'u4', page: 9, fixed: false, negative: false,
      q: '목재 섬유를 접착제와 섞은 뒤 열과 압력을 가해 만들며, 재질이 균일하고 가공하기 쉬워 복잡한 모양의 실내 내장재나 가구 제작에 많이 쓰이는 가공재는?',
      options: ['원목', '합판', '집성재', '파티클 보드', '중밀도 섬유판(MDF)'],
      answer: 4,
      exp: '목재 섬유(fiber)와 접착제를 고온·고압으로 압착해 재질이 균일하고 가공이 쉬운 가공재는 중밀도 섬유판(MDF)입니다.'
    },
    {
      id: 16, unitKey: 'u4', page: 9, fixed: false, negative: false,
      q: '금속을 높은 열로 녹인 뒤 거푸집(틀)에 부어 굳혀서 동상, 종, 맨홀 뚜껑처럼 복잡한 모양의 제품을 만드는 데 주로 이용되는 금속의 성질은?',
      options: ['전성', '연성', '주조성', '열전도성', '전기 전도성'],
      answer: 2,
      exp: '금속을 녹여서 틀(거푸집)에 부어 원하는 모양으로 굳히는 성질을 ‘주조성’이라고 합니다.'
    },
    {
      id: 17, unitKey: 'u4', page: 9, fixed: false, negative: false,
      q: '철 금속(순철, 탄소강, 주철)에 대한 설명으로 옳은 것은?',
      options: [
        '철 금속은 모두 자석에 붙지 않는다.',
        '탄소 함유량이 적을수록 철의 강도가 더 단단해진다.',
        '순철은 탄소가 거의 없어 무르고 전기가 잘 통한다.',
        '주철은 탄소가 거의 없어 자동차 철판이나 칼을 만드는 데 쓴다.',
        '탄소강은 절대 녹이 슬지 않아 주방용품으로만 사용한다.'
      ],
      answer: 2,
      exp: '순철은 탄소 함유량이 거의 없어 무르지만 전기와 자기가 잘 통합니다. 주철은 탄소가 가장 많고, 녹이 슬지 않는 것은 스테인리스 스틸입니다.'
    },
    {
      id: 18, unitKey: 'u4', page: 10, fixed: false, negative: false,
      q: '알루미늄은 가볍지만 강도가 약하다는 단점이 있다. 이를 보완하기 위해 알루미늄에 구리와 마그네슘 등을 섞어 가볍고 튼튼하게 만들어 비행기나 자전거 프레임에 사용하는 합금은?',
      options: ['황동', '청동', '두랄루민', '스테인리스 스틸', '주철'],
      answer: 2,
      exp: '알루미늄 + 구리 + 마그네슘 합금인 ‘두랄루민’은 가벼우면서도 강도가 뛰어나 항공기 동체나 고급 자전거 프레임에 사용됩니다.'
    },
    {
      id: 19, unitKey: 'u4', page: 10, fixed: false, negative: false,
      q: '뜨거운 국이나 음식을 담아도 모양이 쉽게 변하거나 녹지 않아 급식 식기나 그릇으로 널리 쓰이며, 한 번 굳고 나면 열을 가해도 다시 녹지 않는 플라스틱은?',
      options: [
        '멜라민 수지',
        '폴리프로필렌 수지(PP)',
        '폴리스티렌 수지(PS)',
        '폴리염화 비닐 수지(PVC)',
        '폴리에틸렌 테레프탈레이트 수지(PET)'
      ],
      answer: 0,
      exp: '멜라민 수지는 열에 강한 열경화성 플라스틱으로, 급식 식기나 그릇 등에 널리 쓰입니다. 나머지 ②~⑤는 모두 열가소성 플라스틱입니다.'
    },
    {
      id: 20, unitKey: 'u4', page: 11, fixed: false, negative: false,
      q: '탄소 원자가 육각형 벌집 모양의 얇은 한 층으로 연결된 신소재로, 강철보다 훨씬 강하면서도 유연하고 전기 전도성이 뛰어나 휘어지는 디스플레이 등에 활용되는 것은?',
      options: ['그래핀', '초전도체', '파인 세라믹스', '생분해성 플라스틱', '스테인리스 스틸'],
      answer: 0,
      exp: '탄소 원자가 육각형 벌집 모양으로 한 층을 이루며 강도·유연성·전기 전도성이 뛰어난 신소재는 ‘그래핀’입니다.'
    },
    {
      id: 21, unitKey: 'u5', page: 12, fixed: false, negative: false,
      q: '기술실 제품 제작 실습 중 학생들의 행동으로 안전사고 위험이 가장 큰 것은?',
      options: [
        '작업 전 공구의 손잡이가 헐겁지 않은지 확인한다.',
        '먼지나 톱밥이 날리는 작업을 할 때 환기 장치를 켠다.',
        '드릴로 구멍을 뚫을 때 회전하는 날에 감길 수 있으므로 면장갑을 벗고 작업한다.',
        '톱질할 때 재료가 흔들리지 않도록 바이스나 클램프로 단단히 고정한다.',
        '작업을 빨리 끝내기 위해 친구와 장난치며 전동 공구를 한 손으로만 잡고 사용한다.'
      ],
      answer: 4,
      exp: '전동 공구를 사용할 때는 절대 장난치지 말고, 두 손으로 안전하게 잡거나 올바른 자세로 작업해야 합니다.'
    },
    {
      id: 22, unitKey: 'u5', page: 12, fixed: false, negative: false,
      q: '다음 작업 상황에 가장 알맞은 공구를 바르게 연결한 것은?',
      box: '(가) 발포 플라스틱(우드록)을 열을 이용해 깔끔하게 자른다.\n(나) 금속 판재 두 장에 구멍을 뚫어 영구적으로 단단히 결합한다.',
      options: [
        '(가) 함석가위 - (나) 대패',
        '(가) 열선 커터기 - (나) 리베터',
        '(가) 스카시 톱 - (나) 글루건',
        '(가) 줄 - (나) 드라이버',
        '(가) 전동 샌더 - (나) 장도리'
      ],
      answer: 1,
      exp: '우드록·스티로폼을 열로 자르는 공구는 ‘열선 커터기’, 금속 판재를 리벳으로 단단히 결합하는 공구는 ‘리베터’입니다.'
    },
    {
      id: 23, unitKey: 'u6', page: 15, fixed: false, negative: false,
      q: '아래 그림으로 제시된 두 종류의 선 (가)와 (나)의 명칭과 용도를 바르게 연결한 것은?',
      svg: '<div class="q-figure">' +
        '<div><b>(가)</b> <svg viewBox="0 0 260 18" width="260" height="18" style="max-width:100%;height:auto;vertical-align:middle"><line x1="6" y1="9" x2="254" y2="9" stroke="#0f172a" stroke-width="2.4" stroke-dasharray="10,6"/></svg></div>' +
        '<div><b>(나)</b> <svg viewBox="0 0 260 18" width="260" height="18" style="max-width:100%;height:auto;vertical-align:middle"><line x1="6" y1="9" x2="254" y2="9" stroke="#0f172a" stroke-width="1.6" stroke-dasharray="22,5,3,5"/></svg></div>' +
        '</div>',
      options: [
        '(가) 외형선(보이는 부분) - (나) 가상선(움직임 표현)',
        '(가) 숨은선(보이지 않는 부분) - (나) 중심선(물체·도형의 중심)',
        '(가) 치수선(크기 표시) - (나) 해칭선(절단면 표시)',
        '(가) 중심선(도형의 중심) - (나) 숨은선(보이지 않는 부분)',
        '(가) 가상선(움직임 표현) - (나) 외형선(보이는 부분)'
      ],
      answer: 1,
      exp: '(가) 파선(짧은 점선)은 가려져서 보이지 않는 모서리를 나타내는 ‘숨은선’, (나) 가는 1점 쇄선은 물체나 원의 중심을 나타내는 ‘중심선’입니다.'
    },
    {
      id: 24, unitKey: 'u6', page: 15, fixed: true, negative: false,
      q: '실제 지름이 8mm인 아주 작은 시계 부품을 척도 5:1(배척)로 확대하여 도면에 그렸다. 도면 위에서 자로 잰 원의 지름 길이(A)와, 도면의 치수선에 적어야 하는 치수 표기(B)를 바르게 연결한 것은?',
      options: [
        'A: 8mm,  B: Ø8',
        'A: 40mm,  B: Ø40',
        'A: 40mm,  B: Ø8',
        'A: 1.6mm,  B: Ø8',
        'A: 40mm,  B: R8'
      ],
      answer: 2,
      exp: '배척 5:1이므로 도면 위 실제 선 길이는 8 × 5 = 40mm입니다. 하지만 치수선에 적는 치수는 척도와 무관하게 항상 실제 크기(8)를 적고 지름 기호 Ø를 붙여 ‘Ø8’로 표기합니다.'
    },
    {
      id: 25, unitKey: 'u6', page: 16, fixed: true, negative: false,
      q: '다음 입체도형을 제3각법에 따라 위에서 내려다본 모양(평면도)으로 옳은 것은? (단, 화살표는 정면을 보는 방향이며, 윗면 중앙의 사각형 홈은 앞쪽 끝에서 뒤쪽 끝까지 일자로 파여 있다.)',
      svg: '<div class="q-figure"><svg viewBox="0 0 280 185" width="280" height="185" style="max-width:100%;height:auto">' +
        '<polygon points="40,56 74,75 146,35 112,16" fill="#e2e8f0" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>' +
        '<polygon points="74,75 74,101 146,61 146,35" fill="#cbd5e1" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>' +
        '<polygon points="74,101 108,120 180,80 146,61" fill="#f1f5f9" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>' +
        '<polygon points="108,94 142,113 214,73 180,54" fill="#e2e8f0" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>' +
        '<polygon points="40,108 142,165 142,113 108,94 108,120 74,101 74,75 40,56" fill="#ffffff" stroke="#0f172a" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<polygon points="142,165 214,125 214,73 142,113" fill="#cbd5e1" stroke="#0f172a" stroke-width="2" stroke-linejoin="round"/>' +
        '<defs><marker id="tArrow25" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><polygon points="0 0, 8 3, 0 6" fill="#4f46e5"/></marker></defs>' +
        '<line x1="42" y1="162" x2="78" y2="142" stroke="#4f46e5" stroke-width="2.5" marker-end="url(#tArrow25)"/>' +
        '<text x="18" y="172" font-size="12" font-weight="bold" fill="#4f46e5">정면</text>' +
        '</svg></div>',
      options: [
        '<svg viewBox="0 0 72 52" width="72" height="52" style="vertical-align:middle"><rect x="6" y="6" width="60" height="40" fill="#fff" stroke="#0f172a" stroke-width="2.2"/><line x1="26" y1="6" x2="26" y2="46" stroke="#0f172a" stroke-width="2.2"/><line x1="46" y1="6" x2="46" y2="46" stroke="#0f172a" stroke-width="2.2"/></svg> 세로 실선 2개로 3등분',
        '<svg viewBox="0 0 72 52" width="72" height="52" style="vertical-align:middle"><rect x="6" y="6" width="60" height="40" fill="#fff" stroke="#0f172a" stroke-width="2.2"/><line x1="26" y1="6" x2="26" y2="46" stroke="#0f172a" stroke-width="1.8" stroke-dasharray="5,3"/><line x1="46" y1="6" x2="46" y2="46" stroke="#0f172a" stroke-width="1.8" stroke-dasharray="5,3"/></svg> 세로 파선 2개로 3등분',
        '<svg viewBox="0 0 72 52" width="72" height="52" style="vertical-align:middle"><rect x="6" y="6" width="60" height="40" fill="#fff" stroke="#0f172a" stroke-width="2.2"/><line x1="6" y1="19" x2="66" y2="19" stroke="#0f172a" stroke-width="2.2"/><line x1="6" y1="33" x2="66" y2="33" stroke="#0f172a" stroke-width="2.2"/></svg> 가로 실선 2개로 3등분',
        '<svg viewBox="0 0 72 52" width="72" height="52" style="vertical-align:middle"><polygon points="6,6 26,6 26,26 46,26 46,6 66,6 66,46 6,46" fill="#fff" stroke="#0f172a" stroke-width="2.2" stroke-linejoin="round"/></svg> U자 모양 — 정면도',
        '<svg viewBox="0 0 72 52" width="72" height="52" style="vertical-align:middle"><rect x="6" y="6" width="60" height="40" fill="#fff" stroke="#0f172a" stroke-width="2.2"/></svg> 안쪽 선이 없는 직사각형'
      ],
      answer: 0,
      exp: '위에서 내려다본 평면도에서는 중앙 홈의 양쪽 모서리가 가려지지 않고 직접 눈으로 보이므로, 굵은 실선(외형선) 2개가 세로로 그려진 ①이 정답입니다.'
    }
  ];

  const gens = FIXED_ITEMS.map(function (item) {
    const unit = UNITS[item.unitKey];
    let stem = escBogi(item.q);
    if (item.box) {
      stem += '<div class="q-box">' + escBogi(item.box).replace(/\n/g, '<br>') + '</div>';
    }
    if (item.svg) {
      stem += item.svg;
    }
    const gen = {
      unit: unit,
      hot: 3,
      levels: [1, 2, 3],
      type: 'mc',
      focus: true,
      make: function (rand, level) {
        const res = shuffleWithAnswer(rand, item.options, item.answer, item.fixed);
        const choiceLabel = String(res.choices[res.answer]).replace(/<svg[\s\S]*?<\/svg>\s*/g, '').trim();
        return {
          subject: 'techhome',
          unit: unit,
          level: level || 2,
          hot: 3,
          type: 'mc',
          stem: stem,
          choices: res.choices,
          answer: res.answer,
          explain: [item.exp, '정답: ' + C[res.answer] + ' ' + choiceLabel],
          page: item.page,
          teacher: true
        };
      }
    };
    if (item.negative) gen.negative = true;
    return gen;
  });

  // =========================================================
  // (B) 수치 생성기 2종 (열량 계산, 척도)
  // =========================================================
  gens.push({
    unit: UNITS.u1,
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    focus: true,
    make: function (rand, level) {
      const lvl = level || 2;
      const a = randInt(rand, 3, 30);
      const b = randInt(rand, 3, 30);
      const c = randInt(rand, 3, 30);
      const total = 4 * a + 4 * b + 9 * c;

      if (lvl === 3) {
        const ans = c + ' g';
        const divBy4 = Math.floor((9 * c) / 4);
        const noSubtract = Math.round(total / 9);
        const mc = buildChoices(rand, ans, [
          divBy4 + ' g',
          noSubtract + ' g',
          (c + 1) + ' g',
          (c > 1 ? c - 1 : c + 2) + ' g',
          (c + 2) + ' g',
          (c > 2 ? c - 2 : c + 3) + ' g'
        ], function (k) { return (c + k + 2) + ' g'; });
        return {
          subject: 'techhome',
          unit: UNITS.u1,
          level: 3,
          hot: 3,
          type: 'mc',
          stem: '총 열량이 ' + total + ' kcal인 간식에 탄수화물 ' + a + ' g과 단백질 ' + b + ' g이 들어 있다. 이 간식에 들어 있는 지방은 몇 g인가? (단, 열량은 탄수화물·단백질·지방에서만 공급된다.)',
          choices: mc.choices,
          answer: mc.answer,
          explain: [
            '탄수화물과 단백질은 1 g당 4 kcal, 지방은 1 g당 9 kcal의 열량을 낸다.',
            '탄수화물·단백질 열량 합 = (' + a + ' × 4) + (' + b + ' × 4) = ' + (4 * a) + ' + ' + (4 * b) + ' = ' + (4 * a + 4 * b) + ' kcal',
            '지방 열량 = ' + total + ' - ' + (4 * a + 4 * b) + ' = ' + (9 * c) + ' kcal이므로 지방 = ' + (9 * c) + ' ÷ 9 = ' + c + ' g이다.',
            '정답: ' + C[mc.answer] + ' ' + ans
          ],
          point: '탄수화물·단백질 1 g = 4 kcal, 지방 1 g = 9 kcal',
          page: 1,
          teacher: true
        };
      }

      const ans = total + ' kcal';
      const mc = buildChoices(rand, ans, [
        (4 * (a + b + c)) + ' kcal',
        (9 * (a + b + c)) + ' kcal',
        (4 * a + 9 * b + 4 * c) + ' kcal',
        (total + 9) + ' kcal',
        (total - 9) + ' kcal',
        (9 * a + 4 * b + 4 * c) + ' kcal'
      ], function (k) { return (total + k * 4) + ' kcal'; });
      return {
        subject: 'techhome',
        unit: UNITS.u1,
        level: lvl,
        hot: 3,
        type: 'mc',
        stem: '어떤 식품에 탄수화물 ' + a + ' g, 단백질 ' + b + ' g, 지방 ' + c + ' g이 들어 있을 때, 이 식품이 내는 총 열량은 몇 kcal인가?',
        choices: mc.choices,
        answer: mc.answer,
        explain: [
          '탄수화물과 단백질은 1 g당 4 kcal, 지방은 1 g당 9 kcal의 열량을 낸다.',
          '총 열량 = (' + a + ' × 4) + (' + b + ' × 4) + (' + c + ' × 9) = ' + (4 * a) + ' + ' + (4 * b) + ' + ' + (9 * c) + ' = ' + total + ' kcal이다.',
          '정답: ' + C[mc.answer] + ' ' + ans
        ],
        point: '탄4 · 단4 · 지9 → 총 열량 = 4a + 4b + 9c',
        page: 1,
        teacher: true
      };
    }
  });

  const SCALES = [
    { label: '1:2 축척', num: 1, den: 2 },
    { label: '1:5 축척', num: 1, den: 5 },
    { label: '2:1 배척', num: 2, den: 1 },
    { label: '5:1 배척', num: 5, den: 1 },
    { label: '1:1 현척', num: 1, den: 1 }
  ];

  gens.push({
    unit: UNITS.u6,
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    focus: true,
    make: function (rand, level) {
      const lvl = level || 2;
      const askDim = rand() < 0.3;
      const L = lvl === 1 ? 10 * randInt(rand, 1, 12) : 2 * randInt(rand, 5, 60);
      const scale = askDim
        ? SCALES[randInt(rand, 0, 3)]
        : SCALES[randInt(rand, 0, SCALES.length - 1)];
      const drawn = (L * scale.num) / scale.den;
      const opposite = (L * scale.den) / scale.num;

      if (askDim) {
        const ans = String(L);
        const mc = buildChoices(rand, ans, [
          fmtNum(drawn),
          fmtNum(opposite),
          fmtNum(L / 2),
          fmtNum(L * 2),
          fmtNum(L / 5),
          fmtNum(L * 5)
        ], function (k) { return String(L + k * 10); });
        return {
          subject: 'techhome',
          unit: UNITS.u6,
          level: lvl,
          hot: 3,
          type: 'mc',
          stem: '실제 길이가 ' + L + ' mm인 물체를 ' + scale.label + '으로 도면에 그렸다. 이 도면의 치수선에 단위 없이 적는 치수는?',
          choices: mc.choices,
          answer: mc.answer,
          explain: [
            '도면의 치수는 항상 실제 크기(mm 단위, 단위 기호는 생략해 숫자만 기입)를 적는다.',
            '척도 ' + scale.label + '으로 그리면 도면 위 선의 길이는 ' + fmtNum(drawn) + ' mm이지만, 치수선에 적는 치수는 척도와 무관하게 ' + L + '이다.',
            '정답: ' + C[mc.answer] + ' ' + ans
          ],
          point: '치수는 항상 실제 크기(mm 숫자만 기입)',
          page: 15,
          teacher: true
        };
      }

      const ans = fmtNum(drawn) + ' mm';
      const mc = buildChoices(rand, ans, [
        L + ' mm',
        fmtNum(opposite) + ' mm',
        fmtNum(L / 2) + ' mm',
        fmtNum(L * 2) + ' mm',
        fmtNum(L / 5) + ' mm',
        fmtNum(L * 5) + ' mm'
      ], function (k) { return fmtNum(drawn + k * 5) + ' mm'; });
      return {
        subject: 'techhome',
        unit: UNITS.u6,
        level: lvl,
        hot: 3,
        type: 'mc',
        stem: '실제 길이가 ' + L + ' mm인 물체를 ' + scale.label + '으로 도면에 그릴 때, 도면에 그려지는 선의 길이는?',
        choices: mc.choices,
        answer: mc.answer,
        explain: [
          '척도 A : B에서 A는 도면에서의 크기, B는 물체의 실제 크기를 나타낸다.',
          scale.label + '이므로 도면에 그려지는 길이 = ' + L + ' × (' + scale.num + '/' + scale.den + ') = ' + fmtNum(drawn) + ' mm이다. (참고: 치수는 척도와 관계없이 항상 실제 크기를 적는다 → ' + L + ')',
          '정답: ' + C[mc.answer] + ' ' + ans
        ],
        point: '척도 = 도면 크기 : 실제 크기 (치수는 항상 실제 크기)',
        page: 15,
        teacher: true
      };
    }
  });

  EXAM.register('techhome', gens);

  // =========================================================
  // (C) 사실 카드 65개 — 암기카드 20장 + 요약노트 + 25문항 역방향
  // =========================================================
  const facts = [
    // 1. 청소년기 영양과 식생활 (14 facts, p.1~3)
    {
      unit: UNITS.u1, hot: 3, level: 2, page: 1, teacher: true,
      q: '단백질은 근육과 호르몬·효소를 구성하며, 몸속에서 소화되면 {}(으)로 분해되어 흡수된다.',
      a: '아미노산',
      wrong: ['포도당', '지방산', '식이섬유', '글리세롤'],
      why: '단백질은 소화 과정을 거쳐 아미노산으로 분해된 뒤 소장에서 흡수된다.'
    },
    {
      unit: UNITS.u1, hot: 3, level: 3, page: 1, teacher: true,
      q: '6대 영양소 중 에너지 공급, 신체 조직 구성, 생리 기능 조절의 세 가지 기능을 모두 수행하는 영양소는 {}이다.',
      a: '단백질',
      wrong: ['탄수화물', '지방', '무기질', '비타민'],
      why: '단백질은 열량을 내는 동시에 신체 조직을 구성하고 효소·호르몬으로 생리 기능을 조절한다.'
    },
    {
      unit: UNITS.u1, hot: 3, level: 1, page: 1, teacher: true,
      q: '3대 열량 영양소 중 1g당 9kcal로 가장 농축된 에너지를 내며 지용성 비타민의 흡수를 돕는 것은 {}이다.',
      a: '지방',
      wrong: ['탄수화물', '단백질', '무기질', '비타민'],
      why: '지방은 1g당 9kcal의 에너지를 공급하고 체온 유지와 지용성 비타민 흡수를 돕는다.'
    },
    {
      unit: UNITS.u1, hot: 3, level: 2, page: 1, teacher: true,
      q: '몸속에서 소화·흡수되지 않지만 변비와 비만을 예방하며, 분류상 탄수화물의 종류에 속하는 성분은 {}이다.',
      a: '식이섬유',
      wrong: ['포화 지방산', '필수 아미노산', '콜레스테롤', '트랜스 지방'],
      why: '식이섬유는 탄수화물의 일종으로 장운동을 촉진해 변비와 비만을 예방한다.'
    },
    {
      unit: UNITS.u1, hot: 3, level: 2, page: 2, teacher: true,
      q: '칼슘과 인의 흡수를 도와 뼈 건강을 지키는 비타민 D가 부족할 때 나타나는 대표적인 결핍증은 {}이다.',
      a: '구루병',
      wrong: ['야맹증', '각기병', '괴혈병', '빈혈'],
      why: '비타민 D가 결핍되면 칼슘과 인의 흡수가 줄어 성장기 구루병이나 성인 골다공증이 생긴다.'
    },
    {
      unit: UNITS.u1, hot: 3, level: 2, page: 2, teacher: true,
      q: '기름에 녹아 체내에 저장되며 지방과 함께 섭취할 때 잘 흡수되는 지용성 비타민에 속하는 네 가지는 비타민 {}이다.',
      a: 'A·D·E·K',
      wrong: ['B₁·B₂·C·D', 'A·B₁·B₂·C', 'B₁·B₂·E·K', 'C·D·E·K'],
      why: '지용성 비타민은 비타민 A, D, E, K이며 수용성 비타민은 비타민 B군과 C이다.'
    },
    {
      unit: UNITS.u1, hot: 3, level: 2, page: 2, teacher: true,
      q: '물에 잘 녹아 필요 이상 섭취하면 소변으로 배출되므로 매일 적당량을 섭취해야 하는 비타민 분류는 {}이다.',
      a: '수용성 비타민',
      wrong: ['지용성 비타민', '필수 지방산', '포화 지방산', '필수 아미노산'],
      why: '비타민 B₁·B₂·C 같은 수용성 비타민은 물에 녹아 과잉분이 소변으로 빠져나간다.'
    },
    {
      unit: UNITS.u1, hot: 3, level: 1, page: 2, teacher: true,
      q: '시력 조절과 피부 건강에 관여하는 비타민 A가 부족하면 어두운 곳에서 잘 보이지 않는 {}이(가) 발생한다.',
      a: '야맹증',
      wrong: ['구루병', '각기병', '괴혈병', '구내염'],
      why: '비타민 A가 결핍되면 어두운 곳에서 시력이 떨어지는 야맹증과 성장 부진이 나타난다.'
    },
    {
      unit: UNITS.u1, hot: 3, level: 2, page: 2, teacher: true,
      q: '돼지고기·현미·콩에 많고 에너지 대사를 도우며, 결핍되면 피로감과 각기병을 일으키는 영양소는 {}이다.',
      a: '비타민 B₁',
      wrong: ['비타민 A', '비타민 D', '비타민 B₂', '비타민 C'],
      why: '비타민 B₁은 탄수화물 등 에너지 대사를 도우며 부족할 경우 피로감과 각기병이 생긴다.'
    },
    {
      unit: UNITS.u1, hot: 3, level: 2, page: 2, teacher: true,
      q: '에너지 대사를 돕는 비타민 B₂가 부족할 때 설염·입술염과 함께 입안 점막에 잘 생기는 결핍증은 {}이다.',
      a: '구내염',
      wrong: ['야맹증', '각기병', '괴혈병', '구루병'],
      why: '수용성 비타민 B₂가 결핍되면 혀와 입술·구강 점막에 설염, 입술염, 구내염이 나타난다.'
    },
    {
      unit: UNITS.u1, hot: 3, level: 2, page: 2, teacher: true,
      q: '상처 치유와 항산화 작용, 철 흡수를 도우며 결핍 시 괴혈병을 일으키는 수용성 비타민은 {}이다.',
      a: '비타민 C',
      wrong: ['비타민 A', '비타민 D', '비타민 B₁', '비타민 B₂'],
      why: '채소류와 과일류에 풍부한 비타민 C는 철의 흡수를 돕고 부족하면 괴혈병이 생긴다.'
    },
    {
      unit: UNITS.u1, hot: 3, level: 1, page: 2, teacher: true,
      q: '혈액 속 적혈구의 헤모글로빈을 구성하여 산소를 운반하며, 부족할 때 빈혈을 일으키는 무기질은 {}이다.',
      a: '철',
      wrong: ['칼슘', '나트륨', '인', '아이오딘'],
      why: '철은 헤모글로빈의 핵심 성분으로 청소년기 급성장과 혈액량 증가로 필요량이 늘어난다.'
    },
    {
      unit: UNITS.u1, hot: 3, level: 1, page: 2, teacher: true,
      q: '열량을 내지 않지만 혈액의 주성분으로서 영양소를 운반하고 소변·땀으로 노폐물을 배출하며 체온을 조절하는 것은 {}이다.',
      a: '물',
      wrong: ['식이섬유', '비타민', '무기질', '단백질'],
      why: '물은 체내에서 영양소 운반, 노폐물 배출, 체온 조절을 담당하는 필수 성분이다.'
    },
    {
      unit: UNITS.u1, hot: 3, level: 2, page: 3, teacher: true,
      q: '음식을 많이 먹은 후 체중이 늘까 봐 억지로 토해 내어 위 확장과 식도 손상을 일으키는 섭식 장애는 {}이다.',
      a: '폭식증',
      wrong: ['거식증', '야맹증', '각기병', '빈혈'],
      why: '거식증은 극단적 식사 거부이고 폭식증은 폭식 뒤 구토를 반복해 식도를 손상시킨다.'
    },

    // 2. 의생활과 주거 생활 (13 facts, p.4~8)
    {
      unit: UNITS.u2, hot: 3, level: 1, page: 4, teacher: true,
      q: '추위·더위·비·외부 위험으로부터 신체를 안전하고 쾌적하게 지켜 주는 의복의 가장 기본적인 역할은 {} 기능이다.',
      a: '보호',
      wrong: ['소속 표시', '직업 표시', '예의 표현', '신분 과시'],
      why: '의복은 외부 환경으로부터 몸을 지키는 보호의 기능과 직업·개성·예의를 나타내는 표현의 기능을 가진다.'
    },
    {
      unit: UNITS.u2, hot: 3, level: 2, page: 4, teacher: true,
      q: '청소년기의 옷차림은 신체 건강뿐 아니라 자신의 생각과 감정을 드러내고 {}을(를) 형성하는 데 영향을 준다.',
      a: '자아 정체성',
      wrong: ['기초 대사량', '체질량 지수', '근린 환경', '주거 가치관'],
      why: '긍정적인 자기 표현 옷차림은 청소년기의 자신감과 건강한 자아 정체성 형성에 도움을 준다.'
    },
    {
      unit: UNITS.u2, hot: 3, level: 2, page: 5, teacher: true,
      q: '의복 색의 착시 효과에서 빨강·주황 같은 난색과 명도가 높은 밝은색은 체형이 {} 보이는 느낌을 준다.',
      a: '확대되어',
      wrong: ['축소되어', '날씬해', '가늘어', '작아'],
      why: '난색과 밝은색은 실제보다 크고 팽창해 보이며, 한색과 어두운색은 축소되어 보인다.'
    },
    {
      unit: UNITS.u2, hot: 3, level: 2, page: 5, teacher: true,
      q: '의복 디자인에서 시선을 좌우로 이끌어 편안하고 안정된 느낌을 주지만 체형이 넓고 짧아 보이게 하는 선은 {}이다.',
      a: '가로선',
      wrong: ['세로선', '사선', '수직선', '대각선'],
      why: '가로선은 넓고 짧아 보이는 착시를 주며, 세로선은 좁고 길어 보이는 착시를 준다.'
    },
    {
      unit: UNITS.u2, hot: 3, level: 3, page: 5, teacher: true,
      q: '좁고 길어 보이는 효과를 주는 세로선이라도 선과 선 사이의 간격이 좁게 반복되면 체형이 오히려 {} 보이는 착시가 생긴다.',
      a: '넓어',
      wrong: ['길어', '날씬해', '작아', '가늘어'],
      why: '간격이 좁게 반복된 세로선은 시선이 옆으로 이동해 오히려 넓어 보이고, 좁게 반복된 가로선은 길어 보인다.'
    },
    {
      unit: UNITS.u2, hot: 3, level: 2, page: 5, teacher: true,
      q: '얼굴형을 보완하는 목둘레선 가운데 V넥은 둥근형에, 보트넥은 긴형에 어울리며, 모든 목둘레선이 잘 어울리는 얼굴형은 {}이다.',
      a: '달걀형',
      wrong: ['둥근형', '사각형', '긴형', '역삼각형'],
      why: '달걀형 얼굴은 균형이 잡혀 있어 어떤 형태의 목둘레선도 무난하게 잘 어울린다.'
    },
    {
      unit: UNITS.u2, hot: 3, level: 1, page: 6, teacher: true,
      q: '시간(Time), 장소(Place), 상황(Occasion)에 맞는 옷차림으로 상대방에 대한 배려와 예의를 표현하는 원칙을 {} 원칙이라 한다.',
      a: 'T.P.O.',
      wrong: ['MDF', 'BMI', 'KS', 'IoT'],
      why: 'T.P.O.에 맞는 옷차림은 활동의 편리함과 함께 상대방에 대한 예의를 나타낸다.'
    },
    {
      unit: UNITS.u2, hot: 3, level: 2, page: 6, teacher: true,
      q: '전통 한복은 직선과 곡선이 조화를 이루며 청·적·황·백·흑 다섯 색을 배색하는 {}을(를) 활용해 품위 있는 아름다움을 낸다.',
      a: '오방색',
      wrong: ['단색', '무채색', '유사색', '형광색'],
      why: '전통 한복은 오방색의 조화로운 배색과 자연 염색을 통해 화려하면서도 품위 있는 미감을 표현한다.'
    },
    {
      unit: UNITS.u3, hot: 3, level: 1, page: 7, teacher: true,
      q: '식사 준비, 청소, 세탁처럼 가정생활을 유지하는 데 필요한 활동이 이루어지는 주거의 역할은 {} 공간 기능이다.',
      a: '가사 노동',
      wrong: ['근린 교류', '지역 봉사', '상업 거래', '산업 생산'],
      why: '주거는 휴식과 가족 보호뿐 아니라 식사와 위생을 관리하는 가사 노동의 공간 역할을 한다.'
    },
    {
      unit: UNITS.u3, hot: 3, level: 2, page: 7, teacher: true,
      q: '다양한 주생활 양식 가운데 가구의 수를 최소화하고 공간을 단순하고 간결하게 구성하여 생활하는 방식은 {}이다.',
      a: '간소함 추구',
      wrong: ['첨단 정보 기술 추구', '자연 친화 추구', '전통 생활 양식 추구', '취미 추구'],
      why: '간소함 추구 양식은 불필요한 가구와 장식을 줄이고 단순·간결하게 공간을 구성한다.'
    },
    {
      unit: UNITS.u3, hot: 3, level: 2, page: 8, teacher: true,
      q: '주거를 둘러싼 근린 환경 가운데 학교, 의료 기관, 도서관, 버스 정류장처럼 눈에 보이는 생활 기반 시설은 {} 환경이다.',
      a: '물리적',
      wrong: ['사회적', '정서적', '윤리적', '가상'],
      why: '근린 환경은 물리적 시설·자연조건을 뜻하는 물리적 환경과 이웃 간 유대 관계를 뜻하는 사회적 환경으로 나뉜다.'
    },
    {
      unit: UNITS.u3, hot: 3, level: 2, page: 8, teacher: true,
      q: '한 집에서 각자 개인 방을 따로 확보하면서 거실·부엌·식당·세탁실 등을 공동으로 사용하는 주거 형태는 {}이다.',
      a: '셰어 하우스',
      wrong: ['코하우징', '단독 주택', '원룸', '마을 공동체'],
      why: '셰어 하우스는 한 주택 안에서 개인 방 외의 공용 공간을 함께 쓰며 주거비를 절약하고 교류하는 형태다.'
    },
    {
      unit: UNITS.u3, hot: 3, level: 3, page: 8, teacher: true,
      q: '모든 주민이 평등한 관계에서 자발적으로 참여해 공동 육아나 마을 기업 등 공동 문제를 함께 해결하는 자치 형태는 {}이다.',
      a: '마을 공동체',
      wrong: ['셰어 하우스', '기숙사', '단독 주택', '원룸'],
      why: '마을 공동체는 주민들이 자발적 의지로 모여 마을 사업과 공동 문제를 민주적으로 추진한다.'
    },

    // 3. 재료의 종류와 특성 (18 facts, p.9~11)
    {
      unit: UNITS.u4, hot: 3, level: 1, page: 9, teacher: true,
      q: '소나무 같은 침엽수로 만들어 무게가 가볍고 색이 밝으며 톱질과 대패질 등 가공성이 좋은 원목은 {}이다.',
      a: '연한 목재',
      wrong: ['단단한 목재', '합판', '집성재', '파티클보드'],
      why: '연한 목재는 가볍고 밝으며 가공이 쉬운 반면, 단단한 목재는 무겁고 색이 진하며 무늬가 아름답다.'
    },
    {
      unit: UNITS.u4, hot: 3, level: 2, page: 9, teacher: true,
      q: '목재는 가볍고 가공하기 쉬우며 열과 전기를 전달하지 않지만, 불에 타거나 {}에 변형되기 쉬운 단점이 있다.',
      a: '습기',
      wrong: ['자기장', '빛', '소리', '정전기'],
      why: '목재는 수분을 흡수하거나 잃으면 수축·팽창하며 휘거나 갈라지는 등 습기에 의한 변형이 일어나기 쉽다.'
    },
    {
      unit: UNITS.u4, hot: 3, level: 2, page: 9, teacher: true,
      q: '원목을 얇게 벗긴 단판을 나뭇결이 서로 직각이 되도록 홀수 장으로 겹쳐 압착하여 변형을 줄인 가공재는 {}이다.',
      a: '합판',
      wrong: ['집성재', '원목', '파티클보드', '중밀도 섬유판(MDF)'],
      why: '합판은 단판의 결을 직각으로 교차시켜 홀수 장으로 압착해 뒤틀림을 막고 재질을 균일하게 만든다.'
    },
    {
      unit: UNITS.u4, hot: 3, level: 2, page: 9, teacher: true,
      q: '잘게 자른 목재를 나뭇결에 평행하도록 접착하여 외관이 아름답고 강도가 높으며 원하는 길이·단면으로 만드는 가공재는 {}이다.',
      a: '집성재',
      wrong: ['합판', '파티클보드', '중밀도 섬유판(MDF)', '원목'],
      why: '집성재는 목재 조각을 결에 평행하게 이어 붙여 원목보다 강도가 높고 큰 규격으로 만들 수 있다.'
    },
    {
      unit: UNITS.u4, hot: 3, level: 2, page: 9, teacher: true,
      q: '금속을 두드리거나 눌러서 균열 없이 알루미늄 포일처럼 얇은 판 모양으로 넓게 펼 수 있는 성질을 {}(이)라 한다.',
      a: '전성',
      wrong: ['연성', '주조성', '전도성', '강도'],
      why: '얇은 판으로 펴지는 성질은 전성이고, 가늘고 긴 선으로 늘어나는 성질은 연성이다.'
    },
    {
      unit: UNITS.u4, hot: 3, level: 2, page: 9, teacher: true,
      q: '금속을 잡아당겼을 때 끊어지지 않고 구리 전선처럼 가늘고 긴 선 모양으로 늘어나는 성질을 {}(이)라 한다.',
      a: '연성',
      wrong: ['전성', '주조성', '취성', '경도'],
      why: '선으로 가늘고 길게 뽑히는 성질인 연성은 전선이나 철사 제작에 활용된다.'
    },
    {
      unit: UNITS.u4, hot: 3, level: 3, page: 9, teacher: true,
      q: '철 금속 가운데 탄소 함유량이 많아 압축에 강하고 주조성이 뛰어나지만 큰 충격에 깨질 수 있어 맨홀 뚜껑에 쓰이는 것은 {}이다.',
      a: '주철',
      wrong: ['순철', '탄소강', '구리', '알루미늄'],
      why: '철 금속은 탄소가 많을수록 단단해지며, 탄소가 많은 주철은 주조성이 우수하나 충격에 약하다.'
    },
    {
      unit: UNITS.u4, hot: 3, level: 2, page: 10, teacher: true,
      q: '비철 금속 중 매우 가볍고 전성·연성과 전도성이 좋지만 강도가 약한 편이어서 음료수 캔이나 창틀에 쓰이는 금속은 {}이다.',
      a: '알루미늄',
      wrong: ['구리', '순철', '탄소강', '주철'],
      why: '알루미늄은 가볍고 가공이 쉽지만 강도가 약해 비행기 등에 쓸 때는 합금인 두랄루민으로 보완한다.'
    },
    {
      unit: UNITS.u4, hot: 3, level: 2, page: 10, teacher: true,
      q: '열과 전기가 잘 통해 전선과 배관에 널리 쓰이지만 공기 중에서 산화되어 변색되고 부식될 수 있는 비철 금속은 {}이다.',
      a: '구리',
      wrong: ['알루미늄', '스테인리스 스틸', '주철', '순철'],
      why: '구리는 전기·열 전도성이 뛰어나지만 공기와 닿으면 산화되어 붉은빛이 변색·부식될 수 있다.'
    },
    {
      unit: UNITS.u4, hot: 3, level: 3, page: 10, teacher: true,
      q: '가볍고 강도가 높은 합금인 두랄루민은 알루미늄의 약한 강도를 보완하기 위해 알루미늄에 구리와 {}을(를) 섞어 만든다.',
      a: '마그네슘',
      wrong: ['아연', '주석', '크롬', '탄소'],
      why: '두랄루민은 알루미늄에 구리와 마그네슘을 합금해 가벼우면서도 강도를 높여 항공기와 자전거에 쓴다.'
    },
    {
      unit: UNITS.u4, hot: 3, level: 2, page: 10, teacher: true,
      q: '구리에 아연을 섞어 만들어 색이 밝고 아름다우며 가공이 쉬워 고급 악기, 장신구, 밸브 등에 쓰이는 합금은 {}이다.',
      a: '황동',
      wrong: ['청동', '두랄루민', '스테인리스 스틸', '주철'],
      why: '황동은 구리+아연 합금이며, 청동은 구리+주석 합금이다.'
    },
    {
      unit: UNITS.u4, hot: 3, level: 2, page: 10, teacher: true,
      q: '구리에 주석을 섞어 만들어 강도가 높고 물에 잘 부식되지 않아 동상이나 기계 부품 제작에 쓰이는 합금은 {}이다.',
      a: '청동',
      wrong: ['황동', '두랄루민', '스테인리스 스틸', '탄소강'],
      why: '청동은 구리와 주석의 합금으로 내식성과 강도가 뛰어나 동상과 기계 부품에 활용된다.'
    },
    {
      unit: UNITS.u4, hot: 3, level: 1, page: 10, teacher: true,
      q: '철에 크롬 등을 섞어 녹이 슬지 않고 세척이 쉬워 주방용품, 수술용 도구, 액세서리에 쓰이는 위생적인 합금은 {}이다.',
      a: '스테인리스 스틸',
      wrong: ['황동', '청동', '두랄루민', '탄소강'],
      why: '스테인리스 스틸은 철과 크롬의 합금으로 녹슬지 않고 변색되지 않아 위생용품에 많이 쓰인다.'
    },
    {
      unit: UNITS.u4, hot: 3, level: 2, page: 10, teacher: true,
      q: '열을 가하면 부드러워져 다시 성형할 수 있는 열가소성 플라스틱의 한 종류로, 음료 용기나 섬유에 쓰이는 것은 {}이다.',
      a: 'PET',
      wrong: ['멜라민 수지', '페놀 수지', '실리콘 수지', '폴리에스테르 수지'],
      why: 'PET·PP·PS·PVC는 열가소성 플라스틱이고, 멜라민·페놀·실리콘·폴리에스테르 수지는 열경화성 플라스틱이다.'
    },
    {
      unit: UNITS.u4, hot: 3, level: 3, page: 10, teacher: true,
      q: '한번 굳고 나면 열을 가해도 녹지 않는 열경화성 플라스틱 가운데, 내열성과 절연성이 커서 플러그와 소켓에 쓰이는 것은 {}이다.',
      a: '페놀 수지',
      wrong: ['폴리프로필렌(PP)', '폴리스티렌(PS)', '폴리염화 비닐(PVC)', 'PET'],
      why: '페놀 수지는 열에 녹지 않는 열경화성 플라스틱으로 전기 플러그, 소켓, 회로 기판에 사용된다.'
    },
    {
      unit: UNITS.u4, hot: 3, level: 2, page: 11, teacher: true,
      q: '매우 낮은 온도에서 전기 저항이 0이 되고 자기 부상 현상을 나타내어 MRI와 자기 부상 열차에 쓰이는 신소재는 {}이다.',
      a: '초전도체',
      wrong: ['그래핀', '파인 세라믹스', '탄소나노 튜브', '두랄루민'],
      why: '초전도체는 극저온에서 전기 저항이 사라지고 강한 자기장을 밀어내는 특성을 가진다.'
    },
    {
      unit: UNITS.u4, hot: 3, level: 2, page: 11, teacher: true,
      q: '기존 세라믹의 순도를 높여 열에 잘 견디고 강도와 화학적 안정성이 뛰어나 우주선 표면과 인공 뼈·치아에 쓰이는 신소재는 {}이다.',
      a: '파인 세라믹스',
      wrong: ['초전도체', '그래핀', '탄소나노 튜브', '스테인리스 스틸'],
      why: '파인 세라믹스는 고순도 원료로 만든 첨단 세라믹 신소재로 내열성과 생체 적합성이 우수하다.'
    },
    {
      unit: UNITS.u4, hot: 3, level: 3, page: 11, teacher: true,
      q: '탄소 원자가 원통 형태로 연결되어 탄성과 유연성, 전기 전도성과 강도가 매우 높아 반도체와 바이오 센서에 쓰이는 신소재는 {}이다.',
      a: '탄소나노 튜브',
      wrong: ['초전도체', '파인 세라믹스', '그래핀', '페놀 수지'],
      why: '탄소나노 튜브는 탄소로 이루어진 튜브 구조의 나노 신소재로 탄성·전도성·강도가 뛰어나다.'
    },

    // 4. 공구 사용과 안전 (7 facts, p.12~13)
    {
      unit: UNITS.u5, hot: 3, level: 2, page: 12, teacher: true,
      q: '전동 드릴이나 드릴링 머신처럼 고속으로 회전하는 공구를 사용할 때는 회전 날에 감길 수 있으므로 {} 착용을 금지한다.',
      a: '면장갑',
      wrong: ['보안경', '귀마개', '안전모', '안전화'],
      why: '회전하는 드릴 날에 면장갑이 말려 들어가면 큰 부상을 입을 수 있어 보호장비 중 장갑은 벗고 작업한다.'
    },
    {
      unit: UNITS.u5, hot: 3, level: 2, page: 12, teacher: true,
      q: '얇은 금속 판재를 자를 때 판재의 두께에 맞는 가윗날 크기를 선택하여 사용하는 공구는 {}이다.',
      a: '함석가위',
      wrong: ['아크릴커터기', '스카시 톱', '대패', '리베터'],
      why: '함석가위는 얇은 금속 판재를 재단할 때 사용하며 판재 두께에 맞춰 가위 크기를 고른다.'
    },
    {
      unit: UNITS.u5, hot: 3, level: 2, page: 12, teacher: true,
      q: '목재의 직선과 곡선을 모두 가공할 때 사용하며 재료를 손으로 누른 상태에서 톱날에 천천히 밀어 넣어 자르는 공구는 {}이다.',
      a: '스카시 톱',
      wrong: ['함석가위', '아크릴커터기', '대패', '리베터'],
      why: '스카시 톱은 목재의 직선과 곡선 절단에 쓰이며 재료를 천천히 밀어 넣어 자른다.'
    },
    {
      unit: UNITS.u5, hot: 3, level: 2, page: 12, teacher: true,
      q: '우드록과 같은 발포 플라스틱을 원하는 길이에 맞춰 고정한 뒤 밀어 넣어 깔끔하게 자를 때 쓰는 공구는 {}이다.',
      a: '아크릴커터기',
      wrong: ['함석가위', '스카시 톱', '대패', '리베터'],
      why: '학습지에서는 발포 플라스틱(우드록) 절단 공구로 아크릴커터기(보충 자료에서는 열선 커터기)를 다룬다.'
    },
    {
      unit: UNITS.u5, hot: 3, level: 1, page: 12, teacher: true,
      q: '목재를 고정한 후 공구를 누른 상태로 잡아당기면서 목재 표면을 수평으로 깎아 낼 때 사용하는 공구는 {}이다.',
      a: '대패',
      wrong: ['줄', '사포', '스카시 톱', '글루건'],
      why: '대패는 목재 표면을 평평하고 매끄럽게 깎아 내는 공구이다.'
    },
    {
      unit: UNITS.u5, hot: 3, level: 2, page: 12, teacher: true,
      q: '재료의 미세한 표면이나 거친 모서리를 원하는 위치에 공구를 대고 왕복하며 갈아서 다듬을 때 사용하는 공구는 {}이다.',
      a: '줄',
      wrong: ['대패', '전동 드릴', '리베터', '함석가위'],
      why: '줄은 촘촘한 날이 있어 재료의 작은 면과 모서리를 왕복 운동으로 다듬는 데 사용한다.'
    },
    {
      unit: UNITS.u5, hot: 3, level: 2, page: 13, teacher: true,
      q: '드라이버로 나사못을 결합할 때는 나사못이 재료와 90°가 되게 유지한 채 강한 힘으로 누르며 {}(으)로 돌린다.',
      a: '시계 방향',
      wrong: ['반시계 방향', '수직 방향', '좌우 방향', '지그재그 방향'],
      why: '나사못을 조일 때는 수직(90°)을 유지하면서 시계 방향으로 돌려 결합한다.'
    },

    // 5. 제품 설계와 제도 (13 facts, p.14~16)
    {
      unit: UNITS.u6, hot: 3, level: 2, page: 14, teacher: true,
      q: '제품의 모양, 재료, 구조, 크기, 조립 방법 등 제품을 직접 제작할 때 필요한 정보를 나타낸 도면을 {}(이)라 한다.',
      a: '제작도',
      wrong: ['설명도', '투시도', '스케치', '배치도'],
      why: '도면은 용도에 따라 제품을 만들 때 쓰는 제작도(조립도·부품도)와 사용자 안내용 설명도로 구분된다.'
    },
    {
      unit: UNITS.u6, hot: 3, level: 2, page: 14, teacher: true,
      q: '제작도 가운데 제품 전체의 조립 상태를 나타낸 도면은 조립도이고, 각 부품의 모양과 크기를 자세히 나타낸 도면은 {}이다.',
      a: '부품도',
      wrong: ['설명도', '평면도', '우측면도', '전개도'],
      why: '제작도는 전체 조립을 보여 주는 조립도와 개별 부품을 상세히 그린 부품도로 나뉜다.'
    },
    {
      unit: UNITS.u6, hot: 3, level: 1, page: 14, teacher: true,
      q: '가구 조립 설명서처럼 제작자가 사용자에게 제품의 원리, 기능, 구조, 사용 방법을 알기 쉽게 설명하려고 만든 도면은 {}이다.',
      a: '설명도',
      wrong: ['제작도', '부품도', '조립도', '정투상도'],
      why: '설명도는 소비자가 제품의 구조와 조립·사용 방법을 쉽게 이해하도록 만든 도면이다.'
    },
    {
      unit: UNITS.u6, hot: 3, level: 3, page: 14, teacher: true,
      q: '한국 산업 표준(KS)이 규정한 5가지 도면 크기(A0~A4) 가운데 가장 기본이 되는 A4 용지의 규격은 {} mm이다.',
      a: '210×297',
      wrong: ['297×420', '420×594', '594×841', '841×1189'],
      why: '도면 규격은 A0(841×1189)를 절반씩 접어 A1, A2, A3, A4(210×297mm) 순으로 작아진다.'
    },
    {
      unit: UNITS.u6, hot: 3, level: 1, page: 15, teacher: true,
      q: '도면에서 물체의 눈에 보이는 모서리나 윤곽 부분을 나타낼 때 사용하는 외형선의 모양은 {}이다.',
      a: '굵은 실선',
      wrong: ['가는 실선', '파선', '가는 1점 쇄선', '가는 2점 쇄선'],
      why: '외형선은 굵은 실선, 숨은선은 파선, 중심선은 가는 1점 쇄선, 가상선은 가는 2점 쇄선으로 그린다.'
    },
    {
      unit: UNITS.u6, hot: 3, level: 2, page: 15, teacher: true,
      q: '도면에서 부품의 이동이나 회전 궤적, 가상의 상태를 표시할 때 사용하는 가상선의 모양은 {}이다.',
      a: '가는 2점 쇄선',
      wrong: ['굵은 실선', '파선', '가는 1점 쇄선', '가는 실선'],
      why: '가상선은 움직이는 부품의 위치나 궤적을 나타낼 때 가는 2점 쇄선으로 그린다.'
    },
    {
      unit: UNITS.u6, hot: 3, level: 2, page: 15, teacher: true,
      q: '도면에서 물체를 자른 절단면을 표시하기 위해 45° 방향의 가는 실선 빗금으로 그려 넣는 선은 {}이다.',
      a: '해칭선',
      wrong: ['외형선', '숨은선', '중심선', '가상선'],
      why: '해칭선은 절단된 내부 면을 구분하기 위해 45° 기울기의 가는 실선을 나란히 그어 표시한다.'
    },
    {
      unit: UNITS.u6, hot: 3, level: 2, page: 15, teacher: true,
      q: '도면에 치수를 기입할 때 원의 지름을 표시하기 위해 치수 숫자 앞에 붙이는 기호는 {}이다.',
      a: 'Ø',
      wrong: ['R', 't', 'C', 'mm'],
      why: '치수 보조 기호에서 Ø는 원의 지름, R은 원호의 반지름, t는 판의 두께를 뜻한다.'
    },
    {
      unit: UNITS.u6, hot: 3, level: 2, page: 15, teacher: true,
      q: '도면의 치수 기입에서 원호나 둥근 모서리의 반지름을 나타낼 때 치수 숫자 앞에 붙이는 기호는 {}이다.',
      a: 'R',
      wrong: ['Ø', 't', 'D', 'mm'],
      why: '도면에서 지름은 Ø, 반지름은 R 기호를 치수 숫자 앞에 붙여 구분한다.'
    },
    {
      unit: UNITS.u6, hot: 3, level: 2, page: 15, teacher: true,
      q: '도면에 치수를 기입할 때 기본 단위는 밀리미터(mm)이며, 치수선 위에는 단위 기호 없이 {}만 기입한다.',
      a: '숫자',
      wrong: ['기호 mm', '축척 비율', 'cm 단위', '도면 번호'],
      why: 'KS 제도 원칙에 따라 치수의 기본 단위는 mm이지만 도면 위에는 단위를 생략하고 숫자만 쓴다.'
    },
    {
      unit: UNITS.u6, hot: 3, level: 2, page: 16, teacher: true,
      q: '한국 산업 표준(KS)인 제3각법 정투상도에서 물체를 위에서 내려다본 평면도는 정면도의 {}에 배치한다.',
      a: '위쪽',
      wrong: ['아래쪽', '오른쪽', '왼쪽', '대각선'],
      why: '제3각법에서는 정면도를 기준으로 평면도는 위쪽, 우측면도는 오른쪽에 배치한다.'
    },
    {
      unit: UNITS.u6, hot: 3, level: 3, page: 16, teacher: true,
      q: '제3각법 정투상도에서 정면도와 평면도는 서로 너비가 같고, 정면도와 우측면도는 서로 {}이(가) 같다.',
      a: '높이',
      wrong: ['깊이', '두께', '부피', '면적'],
      why: '정면도와 평면도는 좌우 너비가 일치하고, 정면도와 우측면도는 위아래 높이가 일치해야 한다.'
    },
    {
      unit: UNITS.u6, hot: 3, level: 2, page: 16, teacher: true,
      q: '물체의 정면·평면·측면을 동시에 입체로 표현하는 등각 투상법에서 물체의 모서리가 이루는 세 축 사이의 각도는 {}이다.',
      a: '120°',
      wrong: ['30°', '45°', '60°', '90°'],
      why: '등각 투상법은 좌우 두 축이 수평선과 30°를 이루며 세 기준 축이 서로 120° 각도를 이룬다.'
    }
  ];

  EXAM.factBank('techhome', facts);
})();
