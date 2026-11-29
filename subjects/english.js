(function () {
  if (!globalThis.EXAM) return;
  const EXAM = globalThis.EXAM;

  const facts = [
    // 1. Lesson 7 환경 어휘와 의사소통 (14)
    {
      unit: 'Lesson 7 환경 어휘와 의사소통',
      hot: 3,
      level: 1,
      q: 'We should {} paper, cans, and glass bottles. (우리는 종이, 캔, 유리병을 재활용해야 한다.)',
      a: 'recycle',
      wrong: ['waste', 'pollute', 'throw', 'break'],
      why: 'recycle은 "재활용하다"라는 뜻의 동사이다.'
    },
    {
      unit: 'Lesson 7 환경 어휘와 의사소통',
      hot: 3,
      level: 1,
      q: 'You can {} this cloth bag many times. (너는 이 천 가방을 여러 번 다시 사용할(재사용할) 수 있다.)',
      a: 'reuse',
      wrong: ['burn', 'drop', 'forget', 'lose'],
      why: 'reuse는 "재사용하다, 다시 쓰다"라는 뜻의 동사이다.'
    },
    {
      unit: 'Lesson 7 환경 어휘와 의사소통',
      hot: 3,
      level: 1,
      q: 'Let us {} food waste at school. (학교에서 음식물 쓰레기를 줄이자.)',
      a: 'reduce',
      wrong: ['increase', 'produce', 'collect', 'repeat'],
      why: 'reduce는 "(양·크기를) 줄이다"라는 뜻의 동사이다.'
    },
    {
      unit: 'Lesson 7 환경 어휘와 의사소통',
      hot: 3,
      level: 1,
      q: 'Air {} is a serious problem in big cities. (대기 오염은 대도시에서 심각한 문제이다.)',
      a: 'pollution',
      wrong: ['vacation', 'station', 'question', 'direction'],
      why: 'pollution은 "오염"을 뜻하는 명사로, air pollution은 "대기 오염"이다.'
    },
    {
      unit: 'Lesson 7 환경 어휘와 의사소통',
      hot: 3,
      level: 1,
      q: 'Please {} the lights when you leave the room. (방을 나갈 때 불을 꺼 주세요.)',
      a: 'turn off',
      wrong: ['turn on', 'put on', 'look up', 'get up'],
      why: 'turn off는 전기·불 등을 "끄다"라는 뜻의 이어동사이다. (반대말: turn on)'
    },
    {
      unit: 'Lesson 7 환경 어휘와 의사소통',
      hot: 3,
      level: 1,
      q: 'Everyone needs to {} the earth for the future. (모두는 미래를 위해 지구를 보호할 필요가 있다.)',
      a: 'protect',
      wrong: ['destroy', 'pollute', 'harm', 'ignore'],
      why: 'protect는 "보호하다"라는 뜻의 동사이다.'
    },
    {
      unit: 'Lesson 7 환경 어휘와 의사소통',
      hot: 3,
      level: 1,
      q: 'Do not throw {} on the street. (거리에 쓰레기를 버리지 마라.)',
      a: 'trash',
      wrong: ['energy', 'nature', 'water', 'forest'],
      why: 'trash는 "쓰레기"를 뜻하는 명사이다.'
    },
    {
      unit: 'Lesson 7 환경 어휘와 의사소통',
      hot: 3,
      level: 2,
      q: 'Too many {} bags hurt sea animals. (너무 많은 비닐봉지가 바다 동물들을 해친다.)',
      a: 'plastic',
      wrong: ['wooden', 'healthy', 'natural', 'fresh'],
      why: 'plastic은 "플라스틱의, 비닐의"라는 뜻으로, plastic bag은 "비닐봉지"를 뜻한다.'
    },
    {
      unit: 'Lesson 7 환경 어휘와 의사소통',
      hot: 3,
      level: 2,
      q: 'We must keep our {} clean and green. (우리는 우리의 환경을 깨끗하고 푸르게 유지해야 한다.)',
      a: 'environment',
      wrong: ['advertisement', 'entertainment', 'appointment', 'experiment'],
      why: 'environment는 "환경"을 뜻하는 명사이다.'
    },
    {
      unit: 'Lesson 7 환경 어휘와 의사소통',
      hot: 3,
      level: 2,
      q: 'Unplugging unused devices helps us {}. (사용하지 않는 기기의 플러그를 뽑는 것은 우리가 에너지를 절약하도록 돕는다. — 2단어)',
      a: 'save energy',
      wrong: ['waste water', 'make noise', 'drop trash', 'spend money'],
      why: 'save energy는 "에너지를 절약하다"라는 핵심 환경 표현이다.'
    },
    {
      unit: 'Lesson 7 환경 어휘와 의사소통',
      hot: 3,
      level: 2,
      q: "I'm {} plastic waste in the ocean. (나는 바다의 플라스틱 쓰레기가 걱정된다.)",
      a: 'worried about',
      wrong: ['proud of', 'good at', 'ready for', 'surprised at'],
      why: "I'm worried about ~는 '~에 대해 걱정된다'라고 우려를 표현하는 의사소통 구문이다."
    },
    {
      unit: 'Lesson 7 환경 어휘와 의사소통',
      hot: 3,
      level: 2,
      q: 'Why {} we bring our own tumblers to the cafe? (카페에 우리 텀블러를 가져가는 게 어때?)',
      a: "don't",
      wrong: ['do', 'did', 'are', 'will'],
      why: "Why don't we + 동사원형?은 '우리 ~하는 게 어때?'라고 제안할 때 쓰는 표현이다."
    },
    {
      unit: 'Lesson 7 환경 어휘와 의사소통',
      hot: 3,
      level: 2,
      q: 'How {} riding bikes to school tomorrow? (내일 학교에 자전거를 타고 가는 건 어때?)',
      a: 'about',
      wrong: ['for', 'with', 'to', 'do we'],
      why: 'How about + 동명사(-ing)?는 "~하는 게 어때?"라고 제안하는 표현이며, 전치사 about 뒤에 -ing 형태가 온다.'
    },
    {
      unit: 'Lesson 7 환경 어휘와 의사소통',
      hot: 3,
      level: 3,
      q: 'Why don\'t we {} a tree in the school yard? (학교 운동장에 나무를 한 그루 심는 게 어때?)',
      a: 'plant',
      wrong: ['planting', 'planted', 'to plant', 'plants'],
      why: "제안 표현 'Why don't we ~?' 뒤에는 반드시 동사원형이 와야 하므로 plant가 알맞다."
    },

    // 2. Lesson 8 이야기 어휘와 표현 (10)
    {
      unit: 'Lesson 8 이야기 어휘와 표현',
      hot: 2,
      level: 1,
      q: 'The main {} in this novel is a brave young girl. (이 소설의 주인공은 용감한 어린 소녀이다.)',
      a: 'character',
      wrong: ['author', 'title', 'chapter', 'library'],
      why: 'character는 이야기 속의 "등장인물"을 뜻하며, main character는 "주인공"이다.'
    },
    {
      unit: 'Lesson 8 이야기 어휘와 표현',
      hot: 2,
      level: 1,
      q: 'Who is the {} of this famous fairy tale? (이 유명한 동화의 작가는 누구니?)',
      a: 'author',
      wrong: ['ending', 'plot', 'scene', 'adventure'],
      why: 'author는 책이나 이야기를 쓴 "작가, 저자"를 뜻하는 명사이다.'
    },
    {
      unit: 'Lesson 8 이야기 어휘와 표현',
      hot: 2,
      level: 1,
      q: 'The movie had a happy {} that made everyone smile. (그 영화는 모두를 미소 짓게 한 행복한 결말을 가지고 있었다.)',
      a: 'ending',
      wrong: ['beginning', 'cover', 'writer', 'reader'],
      why: 'ending은 이야기나 영화의 "결말"을 뜻하는 명사이다.'
    },
    {
      unit: 'Lesson 8 이야기 어휘와 표현',
      hot: 2,
      level: 1,
      q: 'They went on an exciting {} across the desert. (그들은 사막을 가로지르는 신나는 모험을 떠났다.)',
      a: 'adventure',
      wrong: ['homework', 'pollution', 'schedule', 'mistake'],
      why: 'adventure는 "모험"을 뜻하는 명사이다.'
    },
    {
      unit: 'Lesson 8 이야기 어휘와 표현',
      hot: 2,
      level: 2,
      q: 'The {} of the mystery story was very interesting and surprising. (그 추리 이야기의 줄거리는 매우 흥미롭고 놀라웠다.)',
      a: 'plot',
      wrong: ['author', 'page', 'pencil', 'shelf'],
      why: 'plot은 소설·영화·연극 등의 "줄거리, 구성"을 뜻하는 명사이다.'
    },
    {
      unit: 'Lesson 8 이야기 어휘와 표현',
      hot: 2,
      level: 2,
      q: 'Close your eyes and {} a world full of magic. (눈을 감고 마법으로 가득한 세상을 상상해 보아라.)',
      a: 'imagine',
      wrong: ['recycle', 'borrow', 'cancel', 'repair'],
      why: 'imagine은 "상상하다"라는 뜻의 동사이다.'
    },
    {
      unit: 'Lesson 8 이야기 어휘와 표현',
      hot: 3,
      level: 2,
      q: '{} do you think of the new fantasy book? (그 새 판타지 책에 대해 어떻게 생각하니?)',
      a: 'What',
      wrong: ['How', 'Where', 'When', 'Why'],
      why: '상대방의 의견을 물을 때는 "What do you think of ~?"를 쓰며, 한국어 "어떻게"에 이끌려 How를 쓰지 않도록 주의한다.'
    },
    {
      unit: 'Lesson 8 이야기 어휘와 표현',
      hot: 1,
      level: 2,
      q: 'The {} of the story is a small village in winter. (그 이야기의 배경은 겨울의 작은 마을이다.)',
      a: 'setting',
      wrong: ['ending', 'character', 'author', 'dialog'],
      why: 'setting은 이야기 속 시간적·공간적 "배경"을 뜻하는 명사이다.'
    },
    {
      unit: 'Lesson 8 이야기 어휘와 표현',
      hot: 1,
      level: 2,
      q: 'This fable gives readers a clear {} about honesty. (이 우화는 독자들에게 정직에 관한 분명한 메시지(교훈)를 준다.)',
      a: 'message',
      wrong: ['adventure', 'character', 'pollution', 'energy'],
      why: 'message는 이야기가 전달하려는 "메시지, 교훈"을 뜻한다.'
    },
    {
      unit: 'Lesson 8 이야기 어휘와 표현',
      hot: 1,
      level: 3,
      q: 'I could not stop reading the last {} of the novel. (나는 그 소설의 마지막 장을 읽는 것을 멈출 수 없었다.)',
      a: 'chapter',
      wrong: ['author', 'setting', 'character', 'message'],
      why: 'chapter는 책이나 소설을 구성하는 "장(章)"을 뜻하는 명사이다.'
    },

    // 3. 핵심 문법: to부정사와 동명사 (10)
    {
      unit: '핵심 문법: to부정사와 동명사',
      hot: 3,
      level: 1,
      q: 'She wants {} a famous children\'s book writer. (그녀는 유명한 동화 작가가 되기를 원한다. — become 활용)',
      a: 'to become',
      wrong: ['becoming', 'became', 'becomes', 'become'],
      why: '동사 want는 목적어로 to부정사(명사적 용법)를 취한다.'
    },
    {
      unit: '핵심 문법: to부정사와 동명사',
      hot: 3,
      level: 2,
      q: 'We use reusable bags {} plastic waste. (우리는 플라스틱 쓰레기를 줄이기 위해 다회용 가방을 사용한다. — reduce 활용)',
      a: 'to reduce',
      wrong: ['reduce', 'reduced', 'reduces', 'reducing'],
      why: '목적("~하기 위하여")을 나타낼 때는 to부정사의 부사적 용법을 쓴다.'
    },
    {
      unit: '핵심 문법: to부정사와 동명사',
      hot: 3,
      level: 2,
      q: 'I need something cold {} after running. (나는 달린 후에 마실 차가운 무언가가 필요하다.)',
      a: 'to drink',
      wrong: ['drink', 'drinking', 'drank', 'drinks'],
      why: '-thing으로 끝나는 대명사는 "대명사 + 형용사 + to부정사(형용사적 용법)" 어순으로 꾸민다.'
    },
    {
      unit: '핵심 문법: to부정사와 동명사',
      hot: 3,
      level: 2,
      q: 'It is important {} water every day. (매일 물을 절약하는 것은 중요하다.)',
      a: 'to save',
      wrong: ['save', 'saved', 'saves', 'to saving'],
      why: '가주어 It 뒤에 진주어로 to부정사(명사적 용법)가 와서 "It is + 형용사 + to부정사" 구문을 이룬다.'
    },
    {
      unit: '핵심 문법: to부정사와 동명사',
      hot: 3,
      level: 2,
      q: 'I was very happy {} my old friend again. (나는 오랜 친구를 다시 만나서 매우 기뻤다. — see 활용)',
      a: 'to see',
      wrong: ['to seeing', 'saw', 'sees', 'see'],
      why: '감정을 나타내는 형용사(happy, glad, sorry 등) 뒤의 to부정사는 감정의 원인("~해서")을 나타내는 부사적 용법이다.'
    },
    {
      unit: '핵심 문법: to부정사와 동명사',
      hot: 3,
      level: 3,
      q: 'He has many interesting adventure books {} this weekend. (그는 이번 주말에 읽을 재미있는 모험 책이 많다.)',
      a: 'to read',
      wrong: ['reads', 'reading', 'readed', 'to reading'],
      why: '앞의 명사 books를 뒤에서 꾸며 "읽을 책"이라는 뜻을 만드는 to부정사의 형용사적 용법이다.'
    },
    {
      unit: '핵심 문법: to부정사와 동명사',
      hot: 3,
      level: 1,
      q: 'Minho enjoys {} comic books in his free time. (민호는 여가 시간에 만화책 읽는 것을 즐긴다.)',
      a: 'reading',
      wrong: ['to read', 'read', 'reads', 'readed'],
      why: '동사 enjoy는 동명사(-ing)만을 목적어로 취한다.'
    },
    {
      unit: '핵심 문법: to부정사와 동명사',
      hot: 3,
      level: 2,
      q: '{} plastic bottles is a good habit for the earth. (플라스틱 병을 재활용하는 것은 지구를 위한 좋은 습관이다. — 1단어)',
      a: 'Recycling',
      wrong: ['Recycle', 'Recycled', 'Recycles', 'Recyclable'],
      why: '동명사(동사원형 + -ing)는 문장의 주어로 쓰여 "~하는 것"이라는 뜻을 나타내며 단수 취급한다.'
    },
    {
      unit: '핵심 문법: to부정사와 동명사',
      hot: 2,
      level: 2,
      q: 'Did you finish {} your short story? (너는 너의 단편 소설 쓰는 것을 끝냈니?)',
      a: 'writing',
      wrong: ['to write', 'write', 'wrote', 'writes'],
      why: '동사 finish는 동명사(-ing)만을 목적어로 취하므로 writing이 맞다.'
    },
    {
      unit: '핵심 문법: to부정사와 동명사',
      hot: 3,
      level: 3,
      q: 'She gave up {} disposable cups and bought a tumbler. (그녀는 일회용 컵 쓰는 것을 포기하고 텀블러를 샀다.)',
      a: 'using',
      wrong: ['to use', 'use', 'used', 'uses'],
      why: '동사구 give up(~을 포기하다)은 동명사(-ing)만을 목적어로 취한다.'
    },

    // 4. 핵심 문법: 접속사·조동사·시제·비교 (10)
    {
      unit: '핵심 문법: 접속사·조동사·시제·비교',
      hot: 3,
      level: 1,
      q: '{} it rains tomorrow, we will stay inside and read books. (만약 내일 비가 오면, 우리는 실내에 머물며 책을 읽을 것이다.)',
      a: 'If',
      wrong: ['Because', 'So', 'But', 'Or'],
      why: '조건("~한다면")을 나타내는 접속사 If가 문맥에 알맞다.'
    },
    {
      unit: '핵심 문법: 접속사·조동사·시제·비교',
      hot: 3,
      level: 1,
      q: 'Turn off the water {} you brush your teeth. (네가 양치질을 할 때 물을 잠가라.)',
      a: 'when',
      wrong: ['because', 'if', 'and', 'but'],
      why: '시간("~할 때")을 나타내는 접속사 when이 알맞다.'
    },
    {
      unit: '핵심 문법: 접속사·조동사·시제·비교',
      hot: 3,
      level: 1,
      q: 'I liked the story {} the ending was touching. (결말이 감동적이었기 때문에 나는 그 이야기가 좋았다.)',
      a: 'because',
      wrong: ['if', 'when', 'but', 'or'],
      why: '원인·이유("~이기 때문에")를 나타내는 접속사 because가 알맞다.'
    },
    {
      unit: '핵심 문법: 접속사·조동사·시제·비교',
      hot: 3,
      level: 3,
      q: 'If you {} trash on the ground, the park will become dirty. (네가 땅에 쓰레기를 버리면, 공원이 더러워질 것이다. — drop 활용)',
      a: 'drop',
      wrong: ['will drop', 'dropped', 'dropping', 'to drop'],
      why: '시간이나 조건을 나타내는 부사절(if, when)에서는 미래의 일이라도 현재시제를 사용한다.'
    },
    {
      unit: '핵심 문법: 접속사·조동사·시제·비교',
      hot: 2,
      level: 1,
      q: 'We {} protect endangered animals together. (우리는 멸종 위기 동물들을 함께 보호해야 한다. — 권고의 조동사, 1단어)',
      a: 'should',
      wrong: ['must not', 'cannot', 'should not', 'need not'],
      why: '조동사 should는 "~해야 한다"라는 의무·권고를 나타내며 뒤에 동사원형이 온다.'
    },
    {
      unit: '핵심 문법: 접속사·조동사·시제·비교',
      hot: 2,
      level: 3,
      q: 'You {} bring a plastic bag because I already have a cloth bag. (내가 이미 천 가방을 가지고 있으므로 너는 비닐봉지를 가져올 필요가 없다. — have 활용, 축약형 3단어)',
      a: "don't have to",
      wrong: ['must not', 'have to', "doesn't have to", "didn't have to"],
      why: "don't have to는 '~할 필요가 없다'(불필요)를 뜻하며, must not은 '~해서는 안 된다'(금지)를 뜻한다."
    },
    {
      unit: '핵심 문법: 접속사·조동사·시제·비교',
      hot: 2,
      level: 2,
      q: 'The author {} a wonderful adventure story last year. (그 작가는 작년에 멋진 모험 이야기를 썼다.)',
      a: 'wrote',
      wrong: ['writed', 'write', 'writing', 'writes'],
      why: 'last year가 있으므로 과거시제가 필요하며, write의 불규칙 과거형은 wrote이다.'
    },
    {
      unit: '핵심 문법: 접속사·조동사·시제·비교',
      hot: 2,
      level: 2,
      q: 'Yesterday, our class {} a lot of trash near the river. (어제 우리 반은 강 근처에서 많은 쓰레기를 발견했다.)',
      a: 'found',
      wrong: ['finded', 'find', 'finds', 'finding'],
      why: 'Yesterday는 과거 시점이므로 find의 불규칙 과거형 found를 써야 한다.'
    },
    {
      unit: '핵심 문법: 접속사·조동사·시제·비교',
      hot: 2,
      level: 2,
      q: 'Riding a bike is {} for the earth than driving a car. (자전거를 타는 것이 자동차를 운전하는 것보다 지구에 더 좋다.)',
      a: 'better',
      wrong: ['gooder', 'best', 'good', 'more good'],
      why: '비교 대상(than)이 있으므로 good의 불규칙 비교급인 better를 써야 한다.'
    },
    {
      unit: '핵심 문법: 접속사·조동사·시제·비교',
      hot: 2,
      level: 3,
      q: 'This is {} interesting story that I have ever read. (이것은 내가 지금껏 읽은 이야기 중 가장 흥미로운 이야기이다.)',
      a: 'the most',
      wrong: ['more', 'most', 'the more', 'very'],
      why: '3음절 이상 형용사(interesting)의 최상급은 "the most + 원급" 형태로 쓴다.'
    }
  ];

  EXAM.factBank('english', facts);
})();
