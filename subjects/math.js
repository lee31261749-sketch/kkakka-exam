(function () {
  'use strict';

  var EXAM = globalThis.EXAM;
  if (!EXAM) return;

  // ---------- Utility Helpers ----------
  function randInt(rng, min, max) {
    return Math.floor(rng() * (max - min + 1)) + min;
  }

  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length)];
  }

  function shuffle(rng, arr) {
    var out = arr.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b !== 0) {
      var t = b;
      b = a % b;
      a = t;
    }
    return a || 1;
  }

  function fmtNum(n) {
    if (Number.isInteger(n)) return String(n);
    return String(Number(n.toFixed(2)));
  }

  function fmtPi(num, den, unit) {
    var d = den || 1;
    var g = gcd(num, d);
    var nn = num / g;
    var dd = d / g;
    var coeff = dd === 1
      ? (nn === 1 ? 'π' : nn + 'π')
      : (nn + '/' + dd + 'π');
    return unit ? coeff + ' ' + unit : coeff;
  }

  function polyName(n) {
    if (n === 3) return '삼각형';
    if (n === 4) return '사각형';
    return n + '각형';
  }

  function regPolyName(n) {
    if (n === 3) return '정삼각형';
    if (n === 4) return '정사각형';
    return '정' + n + '각형';
  }

  function buildMC(rng, correctStr, distractors, fallbackFn, allowNegative) {
    var ansStr = String(correctStr);
    var list = [ansStr];
    var seen = {};
    seen[ansStr] = true;

    function isAcceptable(s) {
      if (typeof s !== 'string') return false;
      var trimmed = s.trim();
      if (!trimmed) return false;
      if (trimmed.indexOf('NaN') !== -1 || trimmed.indexOf('undefined') !== -1) return false;
      if (!allowNegative && /^-/.test(trimmed)) return false;
      if (seen[trimmed]) return false;
      return true;
    }

    for (var i = 0; i < distractors.length && list.length < 5; i++) {
      var cand = String(distractors[i]);
      if (isAcceptable(cand)) {
        seen[cand.trim()] = true;
        list.push(cand.trim());
      }
    }

    var attempt = 1;
    while (list.length < 5 && attempt <= 80) {
      var fb = String(fallbackFn(attempt));
      if (isAcceptable(fb)) {
        seen[fb.trim()] = true;
        list.push(fb.trim());
      }
      attempt++;
    }

    var shuffled = shuffle(rng, list);
    return {
      choices: shuffled,
      answer: shuffled.indexOf(ansStr)
    };
  }

  function makeQ(opts) {
    var q = {
      subject: 'math',
      unit: opts.unit,
      level: opts.level,
      hot: opts.hot,
      type: opts.type,
      stem: opts.stem,
      answer: opts.answer,
      explain: opts.explain,
      point: opts.point
    };
    if (opts.type === 'mc') {
      q.choices = opts.choices;
    }
    return q;
  }

  // ---------- Precomputed Exact Geometry Pools ----------
  var SECTOR_ANGLES = [30, 40, 45, 60, 72, 90, 108, 120, 135, 144, 150, 180, 210, 240, 270];
  var ARC_PAIRS_EASY = [];
  var ARC_PAIRS_ALL = [];
  var AREA_PAIRS_EASY = [];
  var AREA_PAIRS_ALL = [];
  var BOTH_PAIRS = [];
  var DONUT_TUPLES = [];
  var CONE_NET_PAIRS = [];

  (function buildPools() {
    var easyAngles = { 60: 1, 90: 1, 120: 1, 180: 1 };
    for (var r = 3; r <= 15; r++) {
      for (var ai = 0; ai < SECTOR_ANGLES.length; ai++) {
        var x = SECTOR_ANGLES[ai];
        var arcOk = (r * x) % 180 === 0;
        var areaOk = (r * r * x) % 360 === 0;
        if (arcOk) {
          var p1 = { r: r, x: x, arc: (r * x) / 180 };
          ARC_PAIRS_ALL.push(p1);
          if (easyAngles[x] && r <= 12) ARC_PAIRS_EASY.push(p1);
        }
        if (areaOk) {
          var p2 = { r: r, x: x, area: (r * r * x) / 360 };
          AREA_PAIRS_ALL.push(p2);
          if (easyAngles[x] && r <= 12) AREA_PAIRS_EASY.push(p2);
        }
        if (arcOk && areaOk && x <= 240) {
          BOTH_PAIRS.push({ r: r, x: x, arc: (r * x) / 180, area: (r * r * x) / 360 });
        }
      }
    }

    var donutAngles = [60, 90, 120, 150, 180];
    for (var R = 6; R <= 12; R++) {
      for (var sr = 2; sr <= R - 2; sr++) {
        for (var di = 0; di < donutAngles.length; di++) {
          var dx = donutAngles[di];
          if (((R * R - sr * sr) * dx) % 360 === 0) {
            DONUT_TUPLES.push({ R: R, r: sr, x: dx, area: ((R * R - sr * sr) * dx) / 360 });
          }
        }
      }
    }

    var coneAngles = [60, 72, 90, 108, 120, 135, 144, 150, 180, 216, 240];
    for (var l = 6; l <= 18; l++) {
      for (var ci = 0; ci < coneAngles.length; ci++) {
        var cx = coneAngles[ci];
        if ((l * cx) % 360 === 0) {
          var cr = (l * cx) / 360;
          if (cr >= 2 && cr < l) {
            CONE_NET_PAIRS.push({ l: l, x: cx, r: cr });
          }
        }
      }
    }
  })();

  // ====================================================================
  // 1. 다각형 (Polygons)
  // ====================================================================

  // Gen 1: 다각형 내각의 크기의 합
  var genPolyInteriorSum = {
    unit: '다각형',
    hot: 2,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      if (level === 1) {
        var n = randInt(rng, 5, 11);
        var sum = 180 * (n - 2);
        var ans = sum + '°';
        var mc = buildMC(rng, ans, [
          (180 * n) + '°',
          (180 * (n - 1)) + '°',
          (180 * (n - 3)) + '°',
          (360 * (n - 2)) + '°',
          (180 * (n + 1)) + '°'
        ], function (k) { return (sum + k * 90) + '°'; });
        return makeQ({
          unit: '다각형', level: 1, hot: 2, type: 'mc',
          stem: n + '각형의 내각의 크기의 합은?',
          choices: mc.choices, answer: mc.answer,
          explain: [
            'n각형의 내각의 크기의 합은 180° × (n - 2)이다.',
            n + '각형이므로 180° × (' + n + ' - 2) = 180° × ' + (n - 2) + ' = ' + sum + '°이다.'
          ],
          point: 'n각형의 내각의 크기의 합 = 180° × (n - 2)'
        });
      }

      if (level === 2) {
        var n2 = randInt(rng, 6, 15);
        var sum2 = 180 * (n2 - 2);
        var ans2 = polyName(n2);
        var mc2 = buildMC(rng, ans2, [
          polyName(n2 - 2),
          polyName(n2 - 1),
          polyName(n2 + 1),
          polyName(n2 + 2),
          polyName(n2 + 3)
        ], function (k) { return polyName(n2 + k + 2); });
        return makeQ({
          unit: '다각형', level: 2, hot: 2, type: 'mc',
          stem: '내각의 크기의 합이 ' + sum2 + '°인 다각형은?',
          choices: mc2.choices, answer: mc2.answer,
          explain: [
            'n각형의 내각의 크기의 합은 180° × (n - 2)이다.',
            '180 × (n - 2) = ' + sum2 + '에서 n - 2 = ' + (n2 - 2) + '이므로 n = ' + n2 + '이다.',
            '따라서 구하는 다각형은 ' + n2 + '각형이다.'
          ],
          point: '내각의 합을 180°로 나눈 뒤 2를 더하면 꼭짓점의 수 n을 구할 수 있다.'
        });
      }

      // level 3: 내각의 합 → n 구하기 → 대각선 개수
      var n3 = randInt(rng, 6, 12);
      var sum3 = 180 * (n3 - 2);
      var diag = (n3 * (n3 - 3)) / 2;
      var ans3 = diag + '개';
      var mc3 = buildMC(rng, ans3, [
        (n3 * (n3 - 3)) + '개',
        (((n3 - 2) * (n3 - 5)) / 2 > 0 ? ((n3 - 2) * (n3 - 5)) / 2 : n3 - 3) + '개',
        ((n3 * (n3 - 1)) / 2) + '개',
        (((n3 - 1) * (n3 - 4)) / 2) + '개',
        (((n3 + 1) * (n3 - 2)) / 2) + '개'
      ], function (k) { return (diag + k * 3) + '개'; });
      return makeQ({
        unit: '다각형', level: 3, hot: 2, type: 'mc',
        stem: '내각의 크기의 합이 ' + sum3 + '°인 다각형의 대각선의 총 개수는?',
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: 180° × (n - 2) = ' + sum3 + '°에서 n - 2 = ' + (n3 - 2) + '이므로 n = ' + n3 + ' (' + n3 + '각형)이다.',
          '2단계: ' + n3 + '각형의 대각선의 총 개수는 ' + n3 + ' × (' + n3 + ' - 3) ÷ 2 = ' + diag + '개이다.'
        ],
        point: '내각의 합으로 n을 먼저 구한 뒤 n(n-3)/2에 대입한다.'
      });
    }
  };

  // Gen 2: 정n각형의 한 내각과 한 외각
  var genRegularPolyAngle = {
    unit: '다각형',
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      var cleanNs = [5, 6, 8, 9, 10, 12, 15, 18, 20];

      if (level === 1) {
        var n = pick(rng, [5, 6, 8, 9, 10, 12]);
        var ext = 360 / n;
        var intr = 180 - ext;
        var askInt = rng() < 0.6;
        if (askInt) {
          var ans = intr + '°';
          var mc = buildMC(rng, ans, [
            ext + '°',
            (180 - Math.round(180 / n)) + '°',
            (intr - 10) + '°',
            (intr + 10) + '°',
            (intr - 15) + '°',
            (intr + 15) + '°'
          ], function (k) { return (intr + k * 5) + '°'; });
          return makeQ({
            unit: '다각형', level: 1, hot: 3, type: 'mc',
            stem: '정' + n + '각형의 한 내각의 크기는?',
            choices: mc.choices, answer: mc.answer,
            explain: [
              '정' + n + '각형의 한 외각의 크기는 360° ÷ ' + n + ' = ' + ext + '°이다.',
              '한 내각과 한 외각의 합은 180°이므로 한 내각의 크기는 180° - ' + ext + '° = ' + intr + '°이다.'
            ],
            point: '정n각형 한 내각 = 180° - (360° ÷ n)로 구하면 빠르다.'
          });
        } else {
          var ansE = ext + '°';
          var mcE = buildMC(rng, ansE, [
            intr + '°',
            Math.round(180 / n) + '°',
            (ext + 10) + '°',
            (ext > 10 ? ext - 10 : ext + 15) + '°',
            (ext * 2) + '°'
          ], function (k) { return (ext + k * 6) + '°'; });
          return makeQ({
            unit: '다각형', level: 1, hot: 3, type: 'mc',
            stem: '정' + n + '각형의 한 외각의 크기는?',
            choices: mcE.choices, answer: mcE.answer,
            explain: [
              '다각형의 외각의 크기의 합은 항상 360°이다.',
              '정' + n + '각형의 한 외각의 크기는 360° ÷ ' + n + ' = ' + ext + '°이다.'
            ],
            point: '정n각형의 한 외각의 크기 = 360° ÷ n'
          });
        }
      }

      if (level === 2) {
        var n2 = pick(rng, cleanNs);
        var ext2 = 360 / n2;
        var intr2 = 180 - ext2;
        var givenInt = rng() < 0.65;
        var ans2 = regPolyName(n2);
        var mc2 = buildMC(rng, ans2, [
          regPolyName(n2 - 2),
          regPolyName(n2 - 1),
          regPolyName(n2 + 1),
          regPolyName(n2 + 2),
          regPolyName(Math.max(3, Math.round(180 / ext2)))
        ], function (k) { return regPolyName(n2 + k + 2); });

        if (givenInt) {
          return makeQ({
            unit: '다각형', level: 2, hot: 3, type: 'mc',
            stem: '한 내각의 크기가 ' + intr2 + '°인 정다각형은?',
            choices: mc2.choices, answer: mc2.answer,
            explain: [
              '한 외각의 크기는 180° - ' + intr2 + '° = ' + ext2 + '°이다.',
              '360° ÷ ' + ext2 + '° = ' + n2 + '이므로 정' + n2 + '각형이다.'
            ],
            point: '한 내각이 주어지면 180°에서 빼서 한 외각을 먼저 구한다.'
          });
        } else {
          return makeQ({
            unit: '다각형', level: 2, hot: 3, type: 'mc',
            stem: '한 외각의 크기가 ' + ext2 + '°인 정다각형은?',
            choices: mc2.choices, answer: mc2.answer,
            explain: [
              '정n각형의 한 외각의 크기는 360° ÷ n이다.',
              '360° ÷ ' + ext2 + '° = ' + n2 + '이므로 정' + n2 + '각형이다.'
            ],
            point: '정다각형의 꼭짓점 수 n = 360° ÷ (한 외각의 크기)'
          });
        }
      }

      // level 3: 한 내각 : 한 외각 비가 주어질 때 대각선의 개수 또는 내각의 합
      var ratioPool = [
        { a: 2, b: 1, ext: 60, n: 6 },
        { a: 3, b: 1, ext: 45, n: 8 },
        { a: 7, b: 2, ext: 40, n: 9 },
        { a: 4, b: 1, ext: 36, n: 10 },
        { a: 5, b: 1, ext: 30, n: 12 },
        { a: 13, b: 2, ext: 24, n: 15 },
        { a: 8, b: 1, ext: 20, n: 18 },
        { a: 9, b: 1, ext: 18, n: 20 }
      ];
      var item = pick(rng, ratioPool);
      var askDiag = rng() < 0.5;
      if (askDiag) {
        var d3 = (item.n * (item.n - 3)) / 2;
        var ans3 = d3 + '개';
        var mc3 = buildMC(rng, ans3, [
          (item.n * (item.n - 3)) + '개',
          (((item.n - 1) * (item.n - 4)) / 2) + '개',
          (((item.n + 1) * (item.n - 2)) / 2) + '개',
          (item.n - 3) + '개',
          ((item.n * (item.n - 1)) / 2) + '개'
        ], function (k) { return (d3 + k * 5) + '개'; });
        return makeQ({
          unit: '다각형', level: 3, hot: 3, type: 'mc',
          stem: '한 내각의 크기와 한 외각의 크기의 비가 ' + item.a + ' : ' + item.b + '인 정다각형의 대각선의 총 개수는?',
          choices: mc3.choices, answer: mc3.answer,
          explain: [
            '1단계: 한 내각과 한 외각의 합은 180°이므로 한 외각의 크기는 180° × ' + item.b + '/' + (item.a + item.b) + ' = ' + item.ext + '°이다.',
            '2단계: n = 360° ÷ ' + item.ext + '° = ' + item.n + '이므로 정' + item.n + '각형이다.',
            '3단계: 대각선의 총 개수는 ' + item.n + ' × (' + item.n + ' - 3) ÷ 2 = ' + d3 + '개이다.'
          ],
          point: '내각과 외각의 합 180°를 비례배분해 한 외각 → n → 대각선 순서로 구한다.'
        });
      } else {
        var s3 = 180 * (item.n - 2);
        var ans3s = s3 + '°';
        var mc3s = buildMC(rng, ans3s, [
          (180 * item.n) + '°',
          (180 * (item.n - 1)) + '°',
          (180 * (item.n - 3)) + '°',
          (180 * (item.n + 1)) + '°'
        ], function (k) { return (s3 + k * 180) + '°'; });
        return makeQ({
          unit: '다각형', level: 3, hot: 3, type: 'mc',
          stem: '한 내각의 크기와 한 외각의 크기의 비가 ' + item.a + ' : ' + item.b + '인 정다각형의 내각의 크기의 합은?',
          choices: mc3s.choices, answer: mc3s.answer,
          explain: [
            '1단계: 한 외각의 크기는 180° × ' + item.b + '/' + (item.a + item.b) + ' = ' + item.ext + '°이다.',
            '2단계: n = 360° ÷ ' + item.ext + '° = ' + item.n + '이므로 정' + item.n + '각형이다.',
            '3단계: 내각의 크기의 합은 180° × (' + item.n + ' - 2) = ' + s3 + '°이다.'
          ],
          point: '한 내각 + 한 외각 = 180°를 이용해 정n각형의 n을 먼저 찾는다.'
        });
      }
    }
  };

  // Gen 3: 다각형의 대각선 개수
  var genPolyDiagonals = {
    unit: '다각형',
    hot: 2,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      if (level === 1) {
        var n = randInt(rng, 5, 11);
        var d = (n * (n - 3)) / 2;
        var ans = d + '개';
        var mc = buildMC(rng, ans, [
          (n * (n - 3)) + '개',
          (((n + 1) * (n - 2)) / 2) + '개',
          (n - 3) + '개',
          (((n - 1) * (n - 4)) / 2) + '개',
          ((n * (n - 1)) / 2) + '개'
        ], function (k) { return (d + k * 2) + '개'; });
        return makeQ({
          unit: '다각형', level: 1, hot: 2, type: 'mc',
          stem: n + '각형의 대각선의 총 개수는?',
          choices: mc.choices, answer: mc.answer,
          explain: [
            'n각형의 대각선의 총 개수는 n(n - 3) ÷ 2이다.',
            n + ' × (' + n + ' - 3) ÷ 2 = ' + n + ' × ' + (n - 3) + ' ÷ 2 = ' + d + '개이다.'
          ],
          point: '대각선의 총 개수 = n(n - 3) ÷ 2 (중복 때문에 2로 나눈다)'
        });
      }

      if (level === 2) {
        var k = randInt(rng, 3, 10);
        var n2 = k + 3;
        var d2 = (n2 * k) / 2;
        var ans2 = d2 + '개';
        var mc2 = buildMC(rng, ans2, [
          (n2 * k) + '개',
          ((k * (k + 1)) / 2) + '개',
          (k > 3 ? (k * (k - 3)) / 2 : k + 3) + '개',
          (((n2 - 1) * (n2 - 4)) / 2) + '개',
          ((n2 * (n2 - 1)) / 2) + '개'
        ], function (t) { return (d2 + t * 3) + '개'; });
        return makeQ({
          unit: '다각형', level: 2, hot: 2, type: 'mc',
          stem: '한 꼭짓점에서 그을 수 있는 대각선이 ' + k + '개인 다각형의 대각선의 총 개수는?',
          choices: mc2.choices, answer: mc2.answer,
          explain: [
            '한 꼭짓점에서 그을 수 있는 대각선의 개수는 n - 3이다.',
            'n - 3 = ' + k + '이므로 n = ' + n2 + ' (' + n2 + '각형)이다.',
            '대각선의 총 개수는 ' + n2 + ' × ' + k + ' ÷ 2 = ' + d2 + '개이다.'
          ],
          point: '한 꼭짓점 대각선 수 = n - 3 → n을 구한 뒤 n(n - 3) ÷ 2 계산'
        });
      }

      // level 3: 총 대각선 수 → n → 내각의 합
      var n3 = randInt(rng, 6, 12);
      var d3 = (n3 * (n3 - 3)) / 2;
      var sum3 = 180 * (n3 - 2);
      var ans3 = sum3 + '°';
      var mc3 = buildMC(rng, ans3, [
        (180 * n3) + '°',
        (180 * (n3 - 1)) + '°',
        (180 * (n3 - 3)) + '°',
        (180 * (n3 + 1)) + '°'
      ], function (t) { return (sum3 + t * 180) + '°'; });
      return makeQ({
        unit: '다각형', level: 3, hot: 2, type: 'mc',
        stem: '대각선의 총 개수가 ' + d3 + '개인 다각형의 내각의 크기의 합은?',
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: n(n - 3) ÷ 2 = ' + d3 + '에서 n(n - 3) = ' + (2 * d3) + '이므로 n = ' + n3 + ' (' + n3 + '각형)이다.',
          '2단계: ' + n3 + '각형의 내각의 크기의 합은 180° × (' + n3 + ' - 2) = ' + sum3 + '°이다.'
        ],
        point: 'n(n - 3) = 2 × (대각선 수)로 n을 찾고 180°(n - 2)를 계산한다.'
      });
    }
  };

  // Gen 4: 삼각형의 외각의 성질
  var genTriExterior = {
    unit: '다각형',
    hot: 2,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      if (level === 1) {
        var A = randInt(rng, 30, 75);
        var B = randInt(rng, 25, Math.min(75, 145 - A));
        var ext = A + B;
        var C = 180 - ext;
        var ans = ext + '°';
        var mc = buildMC(rng, ans, [
          C + '°',
          (180 - A) + '°',
          (180 - B) + '°',
          (ext - 10) + '°',
          (ext + 10) + '°'
        ], function (k) { return (ext + k * 5) + '°'; });
        return makeQ({
          unit: '다각형', level: 1, hot: 2, type: 'mc',
          stem: '삼각형 ABC에서 ∠A = ' + A + '°, ∠B = ' + B + '°일 때, ∠C의 외각의 크기는?',
          choices: mc.choices, answer: mc.answer,
          explain: [
            '삼각형의 한 외각의 크기는 그와 이웃하지 않는 두 내각의 크기의 합과 같다.',
            '따라서 ∠C의 외각의 크기는 ' + A + '° + ' + B + '° = ' + ext + '°이다.'
          ],
          point: '삼각형의 한 외각 = 이웃하지 않는 두 내각의 합'
        });
      }

      if (level === 2) {
        var ext2 = randInt(rng, 95, 150);
        var A2 = randInt(rng, 25, ext2 - 25);
        var B2 = ext2 - A2;
        var C2 = 180 - ext2;
        var ans2 = B2 + '°';
        var mc2 = buildMC(rng, ans2, [
          C2 + '°',
          (180 - B2) + '°',
          (B2 + 10) + '°',
          (B2 > 10 ? B2 - 10 : B2 + 15) + '°',
          (180 - A2) + '°'
        ], function (k) { return (B2 + k * 5) + '°'; });
        return makeQ({
          unit: '다각형', level: 2, hot: 2, type: 'mc',
          stem: '삼각형 ABC에서 ∠C의 외각의 크기가 ' + ext2 + '°이고 ∠A = ' + A2 + '°일 때, ∠B의 크기는?',
          choices: mc2.choices, answer: mc2.answer,
          explain: [
            '삼각형의 한 외각의 크기는 이웃하지 않는 두 내각의 합과 같으므로 ∠A + ∠B = ' + ext2 + '°이다.',
            '따라서 ∠B = ' + ext2 + '° - ' + A2 + '° = ' + B2 + '°이다.'
          ],
          point: '외각 = 이웃하지 않는 두 내각의 합을 역으로 적용한다.'
        });
      }

      // level 3: 일차방정식과 결합 (2x + a) + (x + b) = (4x - c)
      var a = randInt(rng, 5, 12);
      var b = randInt(rng, 5, 12);
      var x = randInt(rng, a + b + 5, 36);
      var c = x - (a + b); // >= 5
      var angA = 2 * x + a;
      var angB = x + b;
      var ext3 = 4 * x - c; // === 3x + a + b === angA + angB <= 132
      var angC = 180 - ext3;
      var ans3 = angA + '°';
      var mc3 = buildMC(rng, ans3, [
        x + '°',
        angB + '°',
        angC + '°',
        ext3 + '°',
        (2 * x - a) + '°'
      ], function (k) { return (angA + k * 4) + '°'; });
      return makeQ({
        unit: '다각형', level: 3, hot: 2, type: 'mc',
        stem: '삼각형 ABC에서 ∠A = (2x + ' + a + ')°, ∠B = (x + ' + b + ')°이고 ∠C의 외각의 크기가 (4x - ' + c + ')°일 때, ∠A의 크기는?',
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: 외각의 성질에 의해 (2x + ' + a + ') + (x + ' + b + ') = 4x - ' + c + '이다.',
          '정리하면 3x + ' + (a + b) + ' = 4x - ' + c + '이므로 x = ' + x + '이다.',
          '2단계: ∠A = 2 × ' + x + ' + ' + a + ' = ' + angA + '°이다.'
        ],
        point: '외각의 성질로 방정식을 세워 x를 구한 뒤, 구하는 각에 다시 대입한다.'
      });
    }
  };

  // Gen 5 (Short): 다각형 서답형
  var genPolyShort = {
    unit: '다각형',
    hot: 2,
    levels: [1, 2, 3],
    type: 'short',
    make: function (rng, level) {
      if (level === 1) {
        var n = randInt(rng, 5, 10);
        var sum = 180 * (n - 2);
        return makeQ({
          unit: '다각형', level: 1, hot: 2, type: 'short',
          stem: n + '각형의 내각의 크기의 합을 구하시오. (단위 ° 포함)',
          answer: sum + '°',
          explain: [
            'n각형의 내각의 크기의 합은 180° × (n - 2)이다.',
            '180° × (' + n + ' - 2) = ' + sum + '°'
          ],
          point: 'n각형 내각의 합 = 180° × (n - 2)'
        });
      }
      if (level === 2) {
        var n2 = pick(rng, [6, 8, 9, 10, 12, 15, 18]);
        var ext2 = 360 / n2;
        var intr2 = 180 - ext2;
        return makeQ({
          unit: '다각형', level: 2, hot: 2, type: 'short',
          stem: '정' + n2 + '각형의 한 내각의 크기를 구하시오. (단위 ° 포함)',
          answer: intr2 + '°',
          explain: [
            '한 외각의 크기는 360° ÷ ' + n2 + ' = ' + ext2 + '°이다.',
            '한 내각의 크기는 180° - ' + ext2 + '° = ' + intr2 + '°이다.'
          ],
          point: '정n각형 한 내각 = 180° - 360°/n'
        });
      }
      var n3 = pick(rng, [6, 8, 9, 10, 12, 15]);
      var ext3 = 360 / n3;
      var d3 = (n3 * (n3 - 3)) / 2;
      return makeQ({
        unit: '다각형', level: 3, hot: 2, type: 'short',
        stem: '한 외각의 크기가 ' + ext3 + '°인 정다각형의 대각선의 총 개수를 구하시오. (단위 개 포함)',
        answer: d3 + '개',
        explain: [
          '1단계: n = 360° ÷ ' + ext3 + '° = ' + n3 + '이므로 정' + n3 + '각형이다.',
          '2단계: 대각선의 총 개수는 ' + n3 + ' × (' + n3 + ' - 3) ÷ 2 = ' + d3 + '개이다.'
        ],
        point: '한 외각으로 n을 먼저 구한 뒤 대각선 공식 적용'
      });
    }
  };

  // ====================================================================
  // 2. 원과 부채꼴 (Circles & Sectors)
  // ====================================================================

  // Gen 6: 부채꼴의 호의 길이
  var genSectorArc = {
    unit: '원과 부채꼴',
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      if (level === 1) {
        var p = pick(rng, ARC_PAIRS_EASY);
        var ans = fmtPi(p.arc, 1, 'cm');
        var areaApprox = Math.max(1, Math.round((p.r * p.r * p.x) / 360));
        var mc = buildMC(rng, ans, [
          p.arc + ' cm',
          fmtPi(2 * p.r, 1, 'cm'),
          fmtPi(p.arc * 2, 1, 'cm'),
          fmtPi(areaApprox, 1, 'cm'),
          fmtPi(p.arc + p.r, 1, 'cm')
        ], function (k) { return fmtPi(p.arc + k, 1, 'cm'); });
        return makeQ({
          unit: '원과 부채꼴', level: 1, hot: 3, type: 'mc',
          stem: '반지름의 길이가 ' + p.r + ' cm이고 중심각의 크기가 ' + p.x + '°인 부채꼴의 호의 길이는?',
          choices: mc.choices, answer: mc.answer,
          explain: [
            '부채꼴의 호의 길이는 2πr × (중심각 ÷ 360°)이다.',
            '2π × ' + p.r + ' × (' + p.x + '/360) = ' + ans + '이다.'
          ],
          point: '부채꼴 호의 길이 l = 2πr × (x/360) — π를 빠뜨리지 않도록 주의!'
        });
      }

      if (level === 2) {
        var p2 = pick(rng, ARC_PAIRS_ALL.filter(function (it) { return it.x <= 240 && it.r >= 4; }));
        var ans2 = p2.x + '°';
        var mc2 = buildMC(rng, ans2, [
          Math.round(p2.x / 2) + '°',
          (360 - p2.x) + '°',
          (p2.x + 30) + '°',
          (p2.x > 30 ? p2.x - 30 : p2.x + 45) + '°',
          Math.min(350, p2.x * 2) + '°'
        ], function (k) { return (p2.x + k * 15) + '°'; });
        return makeQ({
          unit: '원과 부채꼴', level: 2, hot: 3, type: 'mc',
          stem: '반지름의 길이가 ' + p2.r + ' cm이고 호의 길이가 ' + fmtPi(p2.arc, 1, 'cm') + '인 부채꼴의 중심각의 크기는?',
          choices: mc2.choices, answer: mc2.answer,
          explain: [
            '호의 길이 공식에 대입하면 2π × ' + p2.r + ' × (x/360) = ' + fmtPi(p2.arc, 1, '') + '이다.',
            'x = ' + p2.arc + ' × 360 ÷ ' + (2 * p2.r) + ' = ' + p2.x + '°이다.'
          ],
          point: '호의 길이에서 중심각을 역산할 때 2πr의 2를 놓치지 않는다.'
        });
      }

      // level 3: 부채꼴의 둘레의 길이 (호 + 반지름 × 2)
      var p3 = pick(rng, ARC_PAIRS_ALL.filter(function (it) { return it.r >= 4 && it.r <= 12 && it.x <= 240; }));
      var ans3 = '(' + fmtPi(p3.arc, 1, '') + ' + ' + (2 * p3.r) + ') cm';
      var mc3 = buildMC(rng, ans3, [
        fmtPi(p3.arc, 1, 'cm'),
        '(' + fmtPi(p3.arc, 1, '') + ' + ' + p3.r + ') cm',
        fmtPi(p3.arc + 2 * p3.r, 1, 'cm'),
        '(' + fmtPi(p3.arc * 2, 1, '') + ' + ' + (2 * p3.r) + ') cm',
        '(' + fmtPi(p3.arc, 1, '') + ' + ' + (p3.r * p3.r) + ') cm'
      ], function (k) { return '(' + fmtPi(p3.arc + k, 1, '') + ' + ' + (2 * p3.r) + ') cm'; });
      return makeQ({
        unit: '원과 부채꼴', level: 3, hot: 3, type: 'mc',
        stem: '반지름의 길이가 ' + p3.r + ' cm이고 중심각의 크기가 ' + p3.x + '°인 부채꼴의 둘레의 길이는?',
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: 호의 길이는 2π × ' + p3.r + ' × (' + p3.x + '/360) = ' + fmtPi(p3.arc, 1, 'cm') + '이다.',
          '2단계: 부채꼴의 둘레는 (호의 길이) + 2 × (반지름)이므로 ' + fmtPi(p3.arc, 1, '') + ' + 2 × ' + p3.r + ' = ' + ans3 + '이다.'
        ],
        point: '부채꼴 둘레 = 호의 길이 + 반지름 2개 (반지름 2개를 꼭 더한다!)'
      });
    }
  };

  // Gen 7: 부채꼴의 넓이 (πr² · x/360)
  var genSectorArea = {
    unit: '원과 부채꼴',
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      if (level === 1) {
        var p = pick(rng, AREA_PAIRS_EASY);
        var ans = fmtPi(p.area, 1, 'cm²');
        var arcApprox = Math.max(1, Math.round((2 * p.r * p.x) / 360));
        var mc = buildMC(rng, ans, [
          p.area + ' cm²',
          fmtPi(arcApprox, 1, 'cm²'),
          fmtPi(p.r * p.r, 1, 'cm²'),
          fmtPi(p.area * 2, 1, 'cm²'),
          fmtPi(Math.max(1, Math.round(p.area / 2)), 1, 'cm²')
        ], function (k) { return fmtPi(p.area + k * 2, 1, 'cm²'); });
        return makeQ({
          unit: '원과 부채꼴', level: 1, hot: 3, type: 'mc',
          stem: '반지름의 길이가 ' + p.r + ' cm이고 중심각의 크기가 ' + p.x + '°인 부채꼴의 넓이는?',
          choices: mc.choices, answer: mc.answer,
          explain: [
            '부채꼴의 넓이는 πr² × (중심각 ÷ 360°)이다.',
            'π × ' + p.r + '² × (' + p.x + '/360) = ' + ans + '이다.'
          ],
          point: '부채꼴 넓이 S = πr² × (x/360)'
        });
      }

      if (level === 2) {
        var p2 = pick(rng, AREA_PAIRS_ALL.filter(function (it) { return it.x <= 240 && it.r >= 4; }));
        var ans2 = p2.x + '°';
        var mc2 = buildMC(rng, ans2, [
          Math.round(p2.x / 2) + '°',
          (360 - p2.x) + '°',
          (p2.x + 30) + '°',
          (p2.x > 30 ? p2.x - 30 : p2.x + 45) + '°',
          Math.min(350, p2.x * 2) + '°'
        ], function (k) { return (p2.x + k * 15) + '°'; });
        return makeQ({
          unit: '원과 부채꼴', level: 2, hot: 3, type: 'mc',
          stem: '반지름의 길이가 ' + p2.r + ' cm이고 넓이가 ' + fmtPi(p2.area, 1, 'cm²') + '인 부채꼴의 중심각의 크기는?',
          choices: mc2.choices, answer: mc2.answer,
          explain: [
            'π × ' + p2.r + '² × (x/360) = ' + fmtPi(p2.area, 1, '') + '이다.',
            'x = ' + p2.area + ' × 360 ÷ ' + (p2.r * p2.r) + ' = ' + p2.x + '°이다.'
          ],
          point: '넓이 공식 πr² × (x/360)에서 r²으로 나누어 중심각을 구한다.'
        });
      }

      // level 3: 큰 부채꼴 - 작은 부채꼴 (도넛 조각 넓이)
      var d = pick(rng, DONUT_TUPLES);
      var ans3 = fmtPi(d.area, 1, 'cm²');
      var wrongDiffSq = Math.max(1, Math.round(((d.R - d.r) * (d.R - d.r) * d.x) / 360));
      var bigOnly = Math.max(1, Math.round((d.R * d.R * d.x) / 360));
      var mc3 = buildMC(rng, ans3, [
        fmtPi(wrongDiffSq, 1, 'cm²'),
        fmtPi(bigOnly, 1, 'cm²'),
        d.area + ' cm²',
        fmtPi(d.R * d.R - d.r * d.r, 1, 'cm²'),
        fmtPi(d.area * 2, 1, 'cm²')
      ], function (k) { return fmtPi(d.area + k * 3, 1, 'cm²'); });
      return makeQ({
        unit: '원과 부채꼴', level: 3, hot: 3, type: 'mc',
        stem: '중심이 같고 중심각의 크기가 ' + d.x + '°인 두 부채꼴의 반지름의 길이가 각각 ' + d.R + ' cm, ' + d.r + ' cm일 때, 큰 부채꼴에서 작은 부채꼴을 제외한 부분의 넓이는?',
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: (큰 부채꼴 넓이) - (작은 부채꼴 넓이) = π(' + d.R + '² - ' + d.r + '²) × (' + d.x + '/360)이다.',
          '2단계: ' + d.R + '² - ' + d.r + '² = ' + (d.R * d.R) + ' - ' + (d.r * d.r) + ' = ' + (d.R * d.R - d.r * d.r) + '이므로 넓이는 ' + ans3 + '이다.'
        ],
        point: '(R - r)²이 아니라 (R² - r²)으로 계산해야 한다!'
      });
    }
  };

  // Gen 8: 부채꼴의 넓이 = ½rl
  var genSectorHalfRL = {
    unit: '원과 부채꼴',
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      if (level === 1) {
        var r = randInt(rng, 4, 12);
        // Ensure l = kπ < 2πr and r*k is even
        var validKs = [];
        for (var k = 2; k < 2 * r; k++) {
          if ((r * k) % 2 === 0) validKs.push(k);
        }
        var lCoeff = pick(rng, validKs);
        var area = (r * lCoeff) / 2;
        var ans = fmtPi(area, 1, 'cm²');
        var mc = buildMC(rng, ans, [
          fmtPi(r * lCoeff, 1, 'cm²'),
          area + ' cm²',
          fmtPi(r * r, 1, 'cm²'),
          fmtPi(area + r, 1, 'cm²'),
          fmtPi(area + lCoeff, 1, 'cm²')
        ], function (t) { return fmtPi(area + t * 2, 1, 'cm²'); });
        return makeQ({
          unit: '원과 부채꼴', level: 1, hot: 3, type: 'mc',
          stem: '반지름의 길이가 ' + r + ' cm이고 호의 길이가 ' + fmtPi(lCoeff, 1, 'cm') + '인 부채꼴의 넓이는?',
          choices: mc.choices, answer: mc.answer,
          explain: [
            '부채꼴의 넓이는 S = ½ × r × l이다.',
            'S = ½ × ' + r + ' × ' + fmtPi(lCoeff, 1, '') + ' = ' + ans + '이다.'
          ],
          point: '중심각이 없어도 반지름과 호의 길이로 S = ½rl 바로 계산!'
        });
      }

      if (level === 2) {
        var p2 = pick(rng, BOTH_PAIRS);
        var ans2 = fmtPi(p2.arc, 1, 'cm');
        var mc2 = buildMC(rng, ans2, [
          fmtPi(Math.max(1, Math.round(p2.area / p2.r)), 1, 'cm'),
          p2.arc + ' cm',
          fmtPi(p2.arc * 2, 1, 'cm'),
          fmtPi(2 * p2.r, 1, 'cm'),
          fmtPi(p2.arc + 2, 1, 'cm')
        ], function (t) { return fmtPi(p2.arc + t, 1, 'cm'); });
        return makeQ({
          unit: '원과 부채꼴', level: 2, hot: 3, type: 'mc',
          stem: '반지름의 길이가 ' + p2.r + ' cm이고 넓이가 ' + fmtPi(p2.area, 1, 'cm²') + '인 부채꼴의 호의 길이는?',
          choices: mc2.choices, answer: mc2.answer,
          explain: [
            '부채꼴의 넓이 공식 S = ½rl에 대입하면 ½ × ' + p2.r + ' × l = ' + fmtPi(p2.area, 1, '') + '이다.',
            'l = 2 × ' + p2.area + 'π ÷ ' + p2.r + ' = ' + ans2 + '이다.'
          ],
          point: 'S = ½rl에서 l = 2S ÷ r (2를 곱하는 것을 잊지 말자)'
        });
      }

      // level 3: 호의 길이와 넓이 → 반지름 r → 중심각 x°
      var p3 = pick(rng, BOTH_PAIRS.filter(function (it) { return it.x <= 240 && it.arc >= 2; }));
      var ans3 = p3.x + '°';
      var mc3 = buildMC(rng, ans3, [
        Math.round(p3.x / 2) + '°',
        (360 - p3.x) + '°',
        (p3.x + 30) + '°',
        (p3.x > 30 ? p3.x - 30 : p3.x + 45) + '°',
        Math.min(350, p3.x * 2) + '°'
      ], function (t) { return (p3.x + t * 15) + '°'; });
      return makeQ({
        unit: '원과 부채꼴', level: 3, hot: 3, type: 'mc',
        stem: '호의 길이가 ' + fmtPi(p3.arc, 1, 'cm') + '이고 넓이가 ' + fmtPi(p3.area, 1, 'cm²') + '인 부채꼴의 중심각의 크기는?',
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: S = ½rl에서 ½ × r × ' + fmtPi(p3.arc, 1, '') + ' = ' + fmtPi(p3.area, 1, '') + '이므로 r = ' + p3.r + ' cm이다.',
          '2단계: 2π × ' + p3.r + ' × (x/360) = ' + fmtPi(p3.arc, 1, '') + '에서 x = ' + p3.x + '°이다.'
        ],
        point: '호와 넓이만 주어지면 S = ½rl로 r을 먼저 구한 뒤 중심각을 찾는다.'
      });
    }
  };

  // Gen 9: 중심각과 호·넓이의 비례
  var genCentralProportion = {
    unit: '원과 부채꼴',
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      if (level === 1) {
        var unitAngle = pick(rng, [15, 20, 25, 30, 35, 40]);
        var k = randInt(rng, 2, 4);
        var x1 = unitAngle;
        var x2 = unitAngle * k;
        var val1 = randInt(rng, 3, 9);
        var val2 = val1 * k;
        var isArea = rng() < 0.5;
        var label = isArea ? '넓이' : '호의 길이';
        var u = isArea ? 'cm²' : 'cm';
        var ans = val2 + ' ' + u;
        var mc = buildMC(rng, ans, [
          (val1 + k) + ' ' + u,
          (val2 + val1) + ' ' + u,
          (val2 - val1) + ' ' + u,
          (val1 * k * k) + ' ' + u,
          (val2 + 2) + ' ' + u
        ], function (t) { return (val2 + t * 3) + ' ' + u; });
        return makeQ({
          unit: '원과 부채꼴', level: 1, hot: 3, type: 'mc',
          stem: '한 원에서 중심각의 크기가 ' + x1 + '°인 부채꼴의 ' + label + '가 ' + val1 + ' ' + u + '일 때, 중심각의 크기가 ' + x2 + '°인 부채꼴의 ' + label + '는?',
          choices: mc.choices, answer: mc.answer,
          explain: [
            '한 원에서 부채꼴의 ' + label + '는 중심각의 크기에 정비례한다.',
            x1 + ' : ' + x2 + ' = ' + val1 + ' : □ 이므로 □ = ' + val1 + ' × ' + k + ' = ' + val2 + ' ' + u + '이다.'
          ],
          point: '한 원에서 호의 길이와 부채꼴의 넓이는 중심각에 정비례한다. (현의 길이는 비례 X)'
        });
      }

      if (level === 2) {
        var baseA = pick(rng, [15, 20, 25, 30]);
        var m = pick(rng, [2, 3]);
        var n = pick(rng, [5, 7]);
        var x1 = baseA * m;
        var x2 = baseA * n; // <= 210
        var unitV = randInt(rng, 2, 5);
        var v1 = unitV * m;
        var v2 = unitV * n;
        var ans2 = x2 + '°';
        var mc2 = buildMC(rng, ans2, [
          (x1 + (v2 - v1)) + '°',
          (x2 - baseA) + '°',
          (x2 + baseA) + '°',
          (360 - x2) + '°',
          Math.round((x1 * v1) / v2) + '°'
        ], function (t) { return (x2 + t * 10) + '°'; });
        return makeQ({
          unit: '원과 부채꼴', level: 2, hot: 3, type: 'mc',
          stem: '한 원에서 중심각의 크기가 ' + x1 + '°인 부채꼴의 넓이가 ' + v1 + ' cm²일 때, 넓이가 ' + v2 + ' cm²인 부채꼴의 중심각의 크기는?',
          choices: mc2.choices, answer: mc2.answer,
          explain: [
            '부채꼴의 넓이는 중심각의 크기에 정비례하므로 ' + x1 + ' : x = ' + v1 + ' : ' + v2 + '이다.',
            'x = ' + x1 + ' × ' + v2 + ' ÷ ' + v1 + ' = ' + x2 + '°이다.'
          ],
          point: '중심각 비 = 호의 길이 비 = 부채꼴 넓이 비'
        });
      }

      // level 3: 중심각의 비와 합이 주어질 때 큰 부채꼴 넓이 구하기
      var pairs = [[2, 3], [2, 5], [3, 4], [3, 5], [4, 5], [3, 7]];
      var pr = pick(rng, pairs);
      var a = pr[0], b = pr[1];
      var mult = randInt(rng, 3, 8);
      var total = (a + b) * mult;
      var big = b * mult;
      var small = a * mult;
      var ans3 = big + ' cm²';
      var mc3 = buildMC(rng, ans3, [
        small + ' cm²',
        mult + ' cm²',
        (big - small) + ' cm²',
        (total - mult) + ' cm²',
        (big + mult) + ' cm²'
      ], function (t) { return (big + t * 2) + ' cm²'; });
      return makeQ({
        unit: '원과 부채꼴', level: 3, hot: 3, type: 'mc',
        stem: '한 원에 있는 두 부채꼴의 중심각의 크기의 비가 ' + a + ' : ' + b + '이고, 두 부채꼴의 넓이의 합이 ' + total + ' cm²일 때, 더 큰 부채꼴의 넓이는?',
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: 한 원에서 부채꼴의 넓이는 중심각에 정비례하므로 두 부채꼴의 넓이의 비도 ' + a + ' : ' + b + '이다.',
          '2단계: 비례배분하면 더 큰 부채꼴의 넓이는 ' + total + ' × ' + b + '/(' + a + ' + ' + b + ') = ' + big + ' cm²이다.'
        ],
        point: '중심각의 비가 넓이의 비와 같으므로 비례배분으로 구한다.'
      });
    }
  };

  // Gen 10 (Short): 원과 부채꼴 서답형
  var genSectorShort = {
    unit: '원과 부채꼴',
    hot: 3,
    levels: [1, 2, 3],
    type: 'short',
    make: function (rng, level) {
      if (level === 1) {
        var p = pick(rng, ARC_PAIRS_EASY);
        var ans = fmtPi(p.arc, 1, 'cm');
        return makeQ({
          unit: '원과 부채꼴', level: 1, hot: 3, type: 'short',
          stem: '반지름의 길이가 ' + p.r + ' cm이고 중심각의 크기가 ' + p.x + '°인 부채꼴의 호의 길이를 구하시오. (π와 단위 cm 포함)',
          answer: ans,
          explain: [
            '호의 길이 = 2π × ' + p.r + ' × (' + p.x + '/360) = ' + ans
          ],
          point: '부채꼴 호의 길이 l = 2πr × (x/360)'
        });
      }
      if (level === 2) {
        var p2 = pick(rng, BOTH_PAIRS);
        var ans2 = fmtPi(p2.area, 1, 'cm²');
        return makeQ({
          unit: '원과 부채꼴', level: 2, hot: 3, type: 'short',
          stem: '반지름의 길이가 ' + p2.r + ' cm이고 호의 길이가 ' + fmtPi(p2.arc, 1, 'cm') + '인 부채꼴의 넓이를 구하시오. (π와 단위 cm² 포함)',
          answer: ans2,
          explain: [
            'S = ½ × r × l = ½ × ' + p2.r + ' × ' + fmtPi(p2.arc, 1, '') + ' = ' + ans2
          ],
          point: '부채꼴 넓이 S = ½rl'
        });
      }
      var p3 = pick(rng, BOTH_PAIRS);
      return makeQ({
        unit: '원과 부채꼴', level: 3, hot: 3, type: 'short',
        stem: '호의 길이가 ' + fmtPi(p3.arc, 1, 'cm') + '이고 넓이가 ' + fmtPi(p3.area, 1, 'cm²') + '인 부채꼴의 반지름의 길이를 구하시오. (단위 cm 포함)',
        answer: p3.r + ' cm',
        explain: [
          'S = ½rl에 대입하면 ½ × r × ' + fmtPi(p3.arc, 1, '') + ' = ' + fmtPi(p3.area, 1, '') + '이다.',
          '따라서 r = 2 × ' + p3.area + ' ÷ ' + p3.arc + ' = ' + p3.r + ' cm이다.'
        ],
        point: 'S = ½rl에서 r = 2S ÷ l'
      });
    }
  };

  // ====================================================================
  // 3. 다면체 (Polyhedra)
  // ====================================================================

  function polyStats(kind, n) {
    if (kind === '각뿔') {
      return { name: n + '각뿔', F: n + 1, E: 2 * n, V: n + 1 };
    }
    return { name: n + kind, F: n + 2, E: 3 * n, V: 2 * n };
  }

  // Gen 11: 각기둥·각뿔·각뿔대의 면·모서리·꼭짓점 수
  var genPolyhedronCounts = {
    unit: '다면체',
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      var kinds = ['각기둥', '각뿔', '각뿔대'];
      var kind = pick(rng, kinds);

      if (level === 1) {
        var n = randInt(rng, 4, 9);
        var st = polyStats(kind, n);
        var props = [
          { label: '면', val: st.F, formula: kind === '각뿔' ? 'n + 1' : 'n + 2' },
          { label: '모서리', val: st.E, formula: kind === '각뿔' ? '2n' : '3n' },
          { label: '꼭짓점', val: st.V, formula: kind === '각뿔' ? 'n + 1' : '2n' }
        ];
        var target = pick(rng, props);
        var ans = target.val + '개';
        var mc = buildMC(rng, ans, [
          (n + 1) + '개',
          (n + 2) + '개',
          (2 * n) + '개',
          (3 * n) + '개',
          n + '개',
          (target.val + 2) + '개'
        ], function (k) { return (target.val + k) + '개'; });
        return makeQ({
          unit: '다면체', level: 1, hot: 3, type: 'mc',
          stem: st.name + '의 ' + target.label + '의 개수는?',
          choices: mc.choices, answer: mc.answer,
          explain: [
            'n' + kind + '의 ' + target.label + '의 개수는 ' + target.formula + '이다.',
            'n = ' + n + '을 대입하면 ' + target.val + '개이다.'
          ],
          point: 'n각기둥·n각뿔대: 면 n+2, 모서리 3n, 꼭짓점 2n / n각뿔: 면 n+1, 모서리 2n, 꼭짓점 n+1'
        });
      }

      if (level === 2) {
        var n2 = randInt(rng, 4, 10);
        var st2 = polyStats(kind, n2);
        var askFace = rng() < 0.5;
        var ansVal = askFace ? st2.F : st2.V;
        var askLabel = askFace ? '면' : '꼭짓점';
        var ans2 = ansVal + '개';
        var mc2 = buildMC(rng, ans2, [
          n2 + '개',
          (n2 + 1) + '개',
          (n2 + 2) + '개',
          (2 * n2) + '개',
          (ansVal + 1) + '개',
          (ansVal - 1) + '개'
        ], function (k) { return (ansVal + k + 1) + '개'; });
        return makeQ({
          unit: '다면체', level: 2, hot: 3, type: 'mc',
          stem: '모서리의 개수가 ' + st2.E + '개인 ' + kind + '의 ' + askLabel + '의 개수는?',
          choices: mc2.choices, answer: mc2.answer,
          explain: [
            '1단계: n' + kind + '의 모서리 수는 ' + (kind === '각뿔' ? '2n' : '3n') + '이므로 n = ' + n2 + ' (' + st2.name + ')이다.',
            '2단계: ' + st2.name + '의 ' + askLabel + '의 개수는 ' + ansVal + '개이다.'
          ],
          point: '모서리 개수로 밑면의 변의 수 n을 먼저 구한다.'
        });
      }

      // level 3: 꼭짓점 + 면의 합이 주어질 때 모서리 개수
      var n3 = randInt(rng, 4, 11);
      var st3 = polyStats(kind, n3);
      var vfSum = st3.V + st3.F;
      var ans3 = st3.E + '개';
      var mc3 = buildMC(rng, ans3, [
        n3 + '개',
        (kind === '각뿔' ? 3 * n3 : 2 * n3) + '개',
        (vfSum + 2) + '개',
        (st3.E + 2) + '개',
        (st3.E - 2) + '개',
        (st3.E + 3) + '개'
      ], function (k) { return (st3.E + k * 2) + '개'; });
      return makeQ({
        unit: '다면체', level: 3, hot: 3, type: 'mc',
        stem: '꼭짓점의 개수와 면의 개수의 합이 ' + vfSum + '개인 ' + kind + '의 모서리의 개수는?',
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: n' + kind + '에서 (꼭짓점 수) + (면의 수) = ' + (kind === '각뿔' ? '(n + 1) + (n + 1) = 2n + 2' : '2n + (n + 2) = 3n + 2') + '이다.',
          '따라서 ' + (kind === '각뿔' ? '2n + 2' : '3n + 2') + ' = ' + vfSum + '에서 n = ' + n3 + ' (' + st3.name + ')이다.',
          '2단계: ' + st3.name + '의 모서리의 개수는 ' + st3.E + '개이다. (검산: V - E + F = ' + st3.V + ' - ' + st3.E + ' + ' + st3.F + ' = 2)'
        ],
        point: '꼭짓점과 면의 합으로 n을 구한 뒤 모서리 개수를 계산한다.'
      });
    }
  };

  // Gen 12: 정다면체 5가지 성질
  var PLATONIC = [
    { name: '정사면체', face: '정삼각형', deg: 3, F: 4, E: 6, V: 4 },
    { name: '정육면체', face: '정사각형', deg: 3, F: 6, E: 12, V: 8 },
    { name: '정팔면체', face: '정삼각형', deg: 4, F: 8, E: 12, V: 6 },
    { name: '정십이면체', face: '정오각형', deg: 3, F: 12, E: 30, V: 20 },
    { name: '정이십면체', face: '정삼각형', deg: 5, F: 20, E: 30, V: 12 }
  ];

  var genPlatonic = {
    unit: '다면체',
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      var sol = pick(rng, PLATONIC);

      if (level === 1) {
        var mode = randInt(rng, 0, 2);
        if (mode === 0) {
          var choices0 = shuffle(rng, PLATONIC.map(function (p) { return p.name; }));
          return makeQ({
            unit: '다면체', level: 1, hot: 3, type: 'mc',
            stem: '면의 모양이 ' + sol.face + '이고, 한 꼭짓점에 모이는 면의 개수가 ' + sol.deg + '개인 정다면체는?',
            choices: choices0,
            answer: choices0.indexOf(sol.name),
            explain: [
              '면이 ' + sol.face + '이고 한 꼭짓점에 ' + sol.deg + '개의 면이 모이는 정다면체는 ' + sol.name + '이다.',
              '참고: ' + sol.name + '는 면 ' + sol.F + '개, 모서리 ' + sol.E + '개, 꼭짓점 ' + sol.V + '개이다.'
            ],
            point: '정다면체 5가지의 면 모양과 한 꼭짓점에 모이는 면 수 암기 필수!'
          });
        } else if (mode === 1) {
          var ans1 = sol.E + '개';
          var mc1 = buildMC(rng, ans1, ['6개', '8개', '12개', '20개', '30개', '16개'], function (k) {
            return (sol.E + k * 2) + '개';
          });
          return makeQ({
            unit: '다면체', level: 1, hot: 3, type: 'mc',
            stem: sol.name + '의 모서리의 개수는?',
            choices: mc1.choices, answer: mc1.answer,
            explain: [
              sol.name + '는 면 ' + sol.F + '개, 모서리 ' + sol.E + '개, 꼭짓점 ' + sol.V + '개로 이루어져 있다.'
            ],
            point: '정다면체 모서리 수: 6, 12, 12, 30, 30'
          });
        } else {
          var ans2 = sol.V + '개';
          var mc2 = buildMC(rng, ans2, ['4개', '6개', '8개', '12개', '20개'], function (k) {
            return (sol.V + k * 2) + '개';
          });
          return makeQ({
            unit: '다면체', level: 1, hot: 3, type: 'mc',
            stem: sol.name + '의 꼭짓점의 개수는?',
            choices: mc2.choices, answer: mc2.answer,
            explain: [
              sol.name + '의 꼭짓점의 개수는 ' + sol.V + '개이다. (면 ' + sol.F + '개, 모서리 ' + sol.E + '개)'
            ],
            point: '정다면체 꼭짓점 수: 정사(4), 정육(8), 정팔(6), 정십이(20), 정이십(12)'
          });
        }
      }

      if (level === 2) {
        var ans2b = sol.E + '개';
        var mc2b = buildMC(rng, ans2b, ['6개', '12개', '18개', '24개', '30개'], function (k) {
          return (sol.E + k * 3) + '개';
        });
        return makeQ({
          unit: '다면체', level: 2, hot: 3, type: 'mc',
          stem: '꼭짓점의 개수가 ' + sol.V + '개인 정다면체의 모서리의 개수는?',
          choices: mc2b.choices, answer: mc2b.answer,
          explain: [
            '1단계: 꼭짓점의 개수가 ' + sol.V + '개인 정다면체는 ' + sol.name + '이다.',
            '2단계: ' + sol.name + '의 모서리의 개수는 ' + sol.E + '개이다.'
          ],
          point: '5가지 정다면체의 꼭짓점 수(4, 8, 6, 20, 12)는 모두 다르다.'
        });
      }

      // level 3: 조건으로 정다면체 찾고 V + E - F 계산
      var exprVal = sol.V + sol.E - sol.F;
      var ans3 = String(exprVal);
      var mc3 = buildMC(rng, ans3, [
        String(sol.V + sol.E + sol.F),
        String(sol.E - sol.V + sol.F),
        String(sol.E),
        String(sol.V + sol.F),
        String(exprVal + 4),
        String(Math.max(1, exprVal - 4))
      ], function (k) { return String(exprVal + k * 2); });
      return makeQ({
        unit: '다면체', level: 3, hot: 3, type: 'mc',
        stem: '면의 모양이 ' + sol.face + '이고 한 꼭짓점에 모이는 면의 개수가 ' + sol.deg + '개인 정다면체에서 (꼭짓점의 개수) + (모서리의 개수) - (면의 개수)의 값은?',
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: 조건을 만족하는 정다면체는 ' + sol.name + '이다.',
          '2단계: ' + sol.name + '는 꼭짓점 ' + sol.V + '개, 모서리 ' + sol.E + '개, 면 ' + sol.F + '개이다.',
          '3단계: ' + sol.V + ' + ' + sol.E + ' - ' + sol.F + ' = ' + exprVal + '이다.'
        ],
        point: '조건으로 정다면체를 먼저 판별하고 V, E, F 값을 대입한다.'
      });
    }
  };

  // Gen 13 (Short): 다면체 서답형
  var genPolyhedronShort = {
    unit: '다면체',
    hot: 3,
    levels: [1, 2, 3],
    type: 'short',
    make: function (rng, level) {
      if (level === 1) {
        var kind = pick(rng, ['각기둥', '각뿔', '각뿔대']);
        var n = randInt(rng, 4, 9);
        var st = polyStats(kind, n);
        return makeQ({
          unit: '다면체', level: 1, hot: 3, type: 'short',
          stem: st.name + '의 모서리의 개수를 구하시오. (단위 개 포함)',
          answer: st.E + '개',
          explain: [
            'n' + kind + '의 모서리 수는 ' + (kind === '각뿔' ? '2n' : '3n') + '이므로 ' + st.E + '개이다.'
          ],
          point: '모서리 수: 각기둥·각뿔대 3n, 각뿔 2n'
        });
      }
      if (level === 2) {
        var kind2 = pick(rng, ['각기둥', '각뿔']);
        var n2 = randInt(rng, 5, 10);
        var st2 = polyStats(kind2, n2);
        return makeQ({
          unit: '다면체', level: 2, hot: 3, type: 'short',
          stem: '꼭짓점의 개수가 ' + st2.V + '개인 ' + kind2 + '의 면의 개수를 구하시오. (단위 개 포함)',
          answer: st2.F + '개',
          explain: [
            '꼭짓점이 ' + st2.V + '개인 ' + kind2 + '은 ' + st2.name + '이다.',
            st2.name + '의 면의 개수는 ' + st2.F + '개이다.'
          ],
          point: '꼭짓점 수로 n을 구한 뒤 면의 개수를 계산'
        });
      }
      var sol = pick(rng, PLATONIC);
      return makeQ({
        unit: '다면체', level: 3, hot: 3, type: 'short',
        stem: '면의 모양이 ' + sol.face + '이고 한 꼭짓점에 모이는 면의 개수가 ' + sol.deg + '개인 정다면체의 이름을 쓰시오.',
        answer: sol.name,
        explain: [
          '면이 ' + sol.face + '이고 한 꼭짓점에 ' + sol.deg + '개의 면이 모이는 정다면체는 ' + sol.name + '이다.'
        ],
        point: '정다면체 5가지의 성질표 정확히 기억하기'
      });
    }
  };

  // ====================================================================
  // 4. 회전체 (Solids of Revolution)
  // ====================================================================

  var REV_SOLIDS = [
    { name: '원기둥', axial: '직사각형', perp: '원', plane: '직사각형의 한 변을 회전축으로 하여' },
    { name: '원뿔', axial: '이등변삼각형', perp: '원', plane: '직각삼각형의 직각을 낀 한 변을 회전축으로 하여' },
    { name: '원뿔대', axial: '등변사다리꼴', perp: '원', plane: '윗변과 아랫변에 수직인 변을 회전축으로 하여 사다리꼴을' },
    { name: '구', axial: '원', perp: '원', plane: '반원의 지름을 회전축으로 하여' }
  ];

  // Gen 14: 회전체의 단면 모양 및 단면 넓이
  var genRevCrossSection = {
    unit: '회전체',
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      if (level === 1) {
        var solid = pick(rng, REV_SOLIDS);
        var isAxial = rng() < 0.7;
        var ans = isAxial ? solid.axial : solid.perp;
        var mc = buildMC(rng, ans, [
          '원', '직사각형', '이등변삼각형', '등변사다리꼴', '마름모', '정오각형', '평행사변형'
        ], function (k) { return '정' + (k + 5) + '각형'; });
        return makeQ({
          unit: '회전체', level: 1, hot: 3, type: 'mc',
          stem: solid.name + '을(를) ' + (isAxial ? '회전축을 포함하는 평면' : '회전축에 수직인 평면') + '으로 자를 때 생기는 단면의 모양은?',
          choices: mc.choices, answer: mc.answer,
          explain: [
            isAxial
              ? solid.name + '을(를) 회전축을 포함하는 평면으로 자른 단면은 항상 ' + solid.axial + '이다.'
              : '모든 회전체를 회전축에 수직인 평면으로 자른 단면의 경계는 항상 원이다.'
          ],
          point: '회전축에 수직인 단면은 항상 원! 회전축 포함 단면은 회전체마다 다르다.'
        });
      }

      if (level === 2) {
        var subtype = randInt(rng, 0, 2);
        if (subtype === 0) {
          // 원기둥 회전축 포함 단면 넓이 = 2r × h
          var r = randInt(rng, 3, 8);
          var h = randInt(rng, 5, 12);
          var area = 2 * r * h;
          var ans = area + ' cm²';
          var mc = buildMC(rng, ans, [
            (r * h) + ' cm²',
            fmtPi(r * r, 1, 'cm²'),
            (4 * r * h) + ' cm²',
            (2 * (2 * r + h)) + ' cm²',
            (area + 2 * r) + ' cm²'
          ], function (k) { return (area + k * 4) + ' cm²'; });
          return makeQ({
            unit: '회전체', level: 2, hot: 3, type: 'mc',
            stem: '밑면의 반지름의 길이가 ' + r + ' cm이고 높이가 ' + h + ' cm인 원기둥을 회전축을 포함하는 평면으로 자를 때 생기는 단면의 넓이는?',
            choices: mc.choices, answer: mc.answer,
            explain: [
              '원기둥의 회전축 포함 단면은 가로가 지름(2r = ' + (2 * r) + ' cm), 세로가 높이(' + h + ' cm)인 직사각형이다.',
              '단면의 넓이는 ' + (2 * r) + ' × ' + h + ' = ' + area + ' cm²이다.'
            ],
            point: '단면의 가로 길이는 반지름 r이 아니라 지름 2r이다!'
          });
        } else if (subtype === 1) {
          // 원뿔 회전축 포함 단면(이등변삼각형) 넓이 = ½ × 2r × h = rh
          var r1 = randInt(rng, 3, 9);
          var h1 = randInt(rng, 4, 12);
          var area1 = r1 * h1;
          var ans1 = area1 + ' cm²';
          var mc1 = buildMC(rng, ans1, [
            (2 * r1 * h1) + ' cm²',
            fmtNum((r1 * h1) / 2) + ' cm²',
            fmtPi(r1 * h1, 1, 'cm²'),
            (area1 + r1) + ' cm²',
            (area1 + h1) + ' cm²'
          ], function (k) { return (area1 + k * 3) + ' cm²'; });
          return makeQ({
            unit: '회전체', level: 2, hot: 3, type: 'mc',
            stem: '밑면의 반지름의 길이가 ' + r1 + ' cm이고 높이가 ' + h1 + ' cm인 원뿔을 회전축을 포함하는 평면으로 자를 때 생기는 단면의 넓이는?',
            choices: mc1.choices, answer: mc1.answer,
            explain: [
              '원뿔의 회전축 포함 단면은 밑변이 지름(' + (2 * r1) + ' cm), 높이가 ' + h1 + ' cm인 이등변삼각형이다.',
              '단면의 넓이는 ½ × ' + (2 * r1) + ' × ' + h1 + ' = ' + area1 + ' cm²이다.'
            ],
            point: '원뿔 단면 삼각형의 밑변은 반지름의 2배(지름)이다.'
          });
        } else {
          // 원뿔대 회전축 포함 단면(등변사다리꼴) 넓이 = ½(2r1 + 2r2)h = (r1 + r2)h
          var rTop = randInt(rng, 2, 5);
          var rBot = randInt(rng, rTop + 2, 9);
          var h2 = randInt(rng, 4, 10);
          var area2 = (rTop + rBot) * h2;
          var ans2 = area2 + ' cm²';
          var mc2 = buildMC(rng, ans2, [
            fmtNum(((rTop + rBot) * h2) / 2) + ' cm²',
            (2 * (rTop + rBot) * h2) + ' cm²',
            (rBot * h2) + ' cm²',
            (area2 + h2) + ' cm²',
            (area2 - h2) + ' cm²'
          ], function (k) { return (area2 + k * 4) + ' cm²'; });
          return makeQ({
            unit: '회전체', level: 2, hot: 3, type: 'mc',
            stem: '두 밑면의 반지름의 길이가 각각 ' + rTop + ' cm, ' + rBot + ' cm이고 높이가 ' + h2 + ' cm인 원뿔대를 회전축을 포함하는 평면으로 자를 때 생기는 단면의 넓이는?',
            choices: mc2.choices, answer: mc2.answer,
            explain: [
              '원뿔대의 회전축 포함 단면은 윗변이 ' + (2 * rTop) + ' cm, 아랫변이 ' + (2 * rBot) + ' cm, 높이가 ' + h2 + ' cm인 등변사다리꼴이다.',
              '단면의 넓이는 ½ × (' + (2 * rTop) + ' + ' + (2 * rBot) + ') × ' + h2 + ' = ' + area2 + ' cm²이다.'
            ],
            point: '등변사다리꼴의 윗변과 아랫변은 각각 반지름의 2배(지름)이다.'
          });
        }
      }

      // level 3: 단면의 넓이와 반지름 → 높이 구하기 → 원뿔 부피 구하기
      var r3 = pick(rng, [3, 6, 9]);
      var h3 = randInt(rng, 4, 10);
      var secArea = r3 * h3;
      var vol3 = (r3 * r3 * h3) / 3;
      var ans3 = fmtPi(vol3, 1, 'cm³');
      var mc3 = buildMC(rng, ans3, [
        fmtPi(r3 * r3 * h3, 1, 'cm³'),
        vol3 + ' cm³',
        fmtPi(vol3 * 2, 1, 'cm³'),
        fmtPi(Math.max(1, Math.round(vol3 / 2)), 1, 'cm³'),
        fmtPi(vol3 + r3 * r3, 1, 'cm³')
      ], function (k) { return fmtPi(vol3 + k * 3, 1, 'cm³'); });
      return makeQ({
        unit: '회전체', level: 3, hot: 3, type: 'mc',
        stem: '밑면의 반지름의 길이가 ' + r3 + ' cm인 원뿔을 회전축을 포함하는 평면으로 자른 단면의 넓이가 ' + secArea + ' cm²일 때, 이 원뿔의 부피는?',
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: 단면은 밑변이 ' + (2 * r3) + ' cm인 이등변삼각형이므로 ½ × ' + (2 * r3) + ' × h = ' + secArea + '에서 높이 h = ' + h3 + ' cm이다.',
          '2단계: 원뿔의 부피는 ⅓ × π × ' + r3 + '² × ' + h3 + ' = ' + ans3 + '이다.'
        ],
        point: '단면의 넓이로 높이 h를 먼저 구한 뒤 ⅓πr²h에 대입한다.'
      });
    }
  };

  // Gen 15: 평면도형 → 회전체 판별 및 회전 부피
  var genRevIdentify = {
    unit: '회전체',
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      if (level === 1) {
        var solid = pick(rng, REV_SOLIDS);
        var mc = buildMC(rng, solid.name, ['원기둥', '원뿔', '원뿔대', '구', '사각기둥', '사각뿔'], function (k) {
          return (k + 4) + '각기둥';
        });
        return makeQ({
          unit: '회전체', level: 1, hot: 3, type: 'mc',
          stem: solid.plane + ' 1회전 시킬 때 생기는 회전체는?',
          choices: mc.choices, answer: mc.answer,
          explain: [
            solid.plane + ' 1회전 시켜 생기는 회전체는 ' + solid.name + '이다.'
          ],
          point: '직사각형(한 변)→원기둥, 직각삼각형(직각을 낀 변)→원뿔, 사다리꼴(두 밑변에 수직인 변)→원뿔대, 반원(지름)→구'
        });
      }

      if (level === 2) {
        var w = randInt(rng, 3, 7);
        var h = randInt(rng, 4, 10);
        if (w === h) h++;
        var vol = w * w * h;
        var ans = fmtPi(vol, 1, 'cm³');
        var mc = buildMC(rng, ans, [
          fmtPi(h * h * w, 1, 'cm³'),
          vol + ' cm³',
          fmtPi(2 * w * h, 1, 'cm³'),
          fmtPi(Math.max(1, Math.round(vol / 3)), 1, 'cm³'),
          fmtPi(4 * w * w * h, 1, 'cm³')
        ], function (k) { return fmtPi(vol + k * 4, 1, 'cm³'); });
        return makeQ({
          unit: '회전체', level: 2, hot: 3, type: 'mc',
          stem: '가로가 ' + w + ' cm, 세로가 ' + h + ' cm인 직사각형을 세로 변을 회전축으로 하여 1회전 시킬 때 생기는 회전체의 부피는?',
          choices: mc.choices, answer: mc.answer,
          explain: [
            '세로 변을 회전축으로 하면 반지름이 ' + w + ' cm, 높이가 ' + h + ' cm인 원기둥이 만들어진다.',
            '부피는 π × ' + w + '² × ' + h + ' = ' + ans + '이다.'
          ],
          point: '회전축과 붙어 있는 변이 높이, 회전축에 수직인 변이 밑면의 반지름이 된다.'
        });
      }

      // level 3: 직각삼각형 1회전 → 원뿔 부피
      var r = pick(rng, [3, 4, 5, 6]);
      var h3 = pick(rng, [3, 6, 9, 12]);
      if (r === h3) h3 += 3;
      var vol3 = (r * r * h3) / 3;
      var swapVol = (h3 * h3 * r) % 3 === 0 ? (h3 * h3 * r) / 3 : r * r * h3;
      var ans3 = fmtPi(vol3, 1, 'cm³');
      var mc3 = buildMC(rng, ans3, [
        fmtPi(r * r * h3, 1, 'cm³'),
        fmtPi(swapVol, 1, 'cm³'),
        vol3 + ' cm³',
        fmtPi(vol3 * 2, 1, 'cm³'),
        fmtPi(vol3 + r * h3, 1, 'cm³')
      ], function (k) { return fmtPi(vol3 + k * 3, 1, 'cm³'); });
      return makeQ({
        unit: '회전체', level: 3, hot: 3, type: 'mc',
        stem: '직각을 낀 두 변의 길이가 각각 밑변 ' + r + ' cm, 높이 ' + h3 + ' cm인 직각삼각형을 높이가 되는 변을 회전축으로 하여 1회전 시켜 만든 회전체의 부피는?',
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: 높이가 되는 변을 축으로 회전하면 밑면의 반지름이 ' + r + ' cm, 높이가 ' + h3 + ' cm인 원뿔이 된다.',
          '2단계: 원뿔의 부피는 ⅓ × π × ' + r + '² × ' + h3 + ' = ' + ans3 + '이다.'
        ],
        point: '직각삼각형을 회전축 기준으로 반지름·높이를 구분하고 ⅓πr²h 적용!'
      });
    }
  };

  // ====================================================================
  // 5. 입체도형의 겉넓이와 부피 (Surface Area & Volume)
  // ====================================================================

  // Gen 16: 각기둥의 겉넓이와 부피
  var genPrismSV = {
    unit: '입체도형의 겉넓이와 부피',
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      if (level === 1) {
        var a = randInt(rng, 3, 7);
        var b = randInt(rng, 3, 7);
        var h = randInt(rng, 4, 10);
        var askSurf = rng() < 0.55;
        if (askSurf) {
          var surf = 2 * (a * b + b * h + h * a);
          var ans = surf + ' cm²';
          var mc = buildMC(rng, ans, [
            (a * b + 2 * (a + b) * h) + ' cm²',
            (2 * (a + b) * h) + ' cm²',
            (a * b + b * h + h * a) + ' cm²',
            (a * b * h) + ' cm²',
            (surf + 2 * a * b) + ' cm²'
          ], function (k) { return (surf + k * 4) + ' cm²'; });
          return makeQ({
            unit: '입체도형의 겉넓이와 부피', level: 1, hot: 3, type: 'mc',
            stem: '밑면이 가로 ' + a + ' cm, 세로 ' + b + ' cm인 직사각형이고 높이가 ' + h + ' cm인 사각기둥(직육면체)의 겉넓이는?',
            choices: mc.choices, answer: mc.answer,
            explain: [
              '(밑넓이) = ' + a + ' × ' + b + ' = ' + (a * b) + ' cm², (옆넓이) = 2(' + a + ' + ' + b + ') × ' + h + ' = ' + (2 * (a + b) * h) + ' cm²이다.',
              '(겉넓이) = 2 × ' + (a * b) + ' + ' + (2 * (a + b) * h) + ' = ' + surf + ' cm²이다.'
            ],
            point: '기둥의 겉넓이 = (밑넓이) × 2 + (밑면의 둘레) × (높이)'
          });
        } else {
          var vol = a * b * h;
          var ansV = vol + ' cm³';
          var mcV = buildMC(rng, ansV, [
            (2 * (a * b + b * h + h * a)) + ' cm³',
            Math.round(vol / 2) + ' cm³',
            (a * b + h) + ' cm³',
            (vol + a * b) + ' cm³',
            (vol * 2) + ' cm³'
          ], function (k) { return (vol + k * 6) + ' cm³'; });
          return makeQ({
            unit: '입체도형의 겉넓이와 부피', level: 1, hot: 3, type: 'mc',
            stem: '밑면이 가로 ' + a + ' cm, 세로 ' + b + ' cm인 직사각형이고 높이가 ' + h + ' cm인 사각기둥의 부피는?',
            choices: mcV.choices, answer: mcV.answer,
            explain: [
              '각기둥의 부피 = (밑넓이) × (높이) = ' + a + ' × ' + b + ' × ' + h + ' = ' + vol + ' cm³이다.'
            ],
            point: '각기둥의 부피 = 밑넓이 × 높이'
          });
        }
      }

      if (level === 2) {
        // 직각삼각기둥 (피타고라스 수)
        var pyth = pick(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15]]);
        var a2 = pyth[0], b2 = pyth[1], c2 = pyth[2];
        var h2 = randInt(rng, 4, 10);
        var baseArea = (a2 * b2) / 2;
        var sideArea = (a2 + b2 + c2) * h2;
        var surf2 = 2 * baseArea + sideArea;
        var ans2 = surf2 + ' cm²';
        var mc2 = buildMC(rng, ans2, [
          (baseArea + sideArea) + ' cm²',
          sideArea + ' cm²',
          (baseArea * h2) + ' cm²',
          (2 * baseArea + (a2 + b2) * h2) + ' cm²',
          (surf2 + baseArea) + ' cm²'
        ], function (k) { return (surf2 + k * 5) + ' cm²'; });
        return makeQ({
          unit: '입체도형의 겉넓이와 부피', level: 2, hot: 3, type: 'mc',
          stem: '밑면이 세 변의 길이가 ' + a2 + ' cm, ' + b2 + ' cm, ' + c2 + ' cm인 직각삼각형(빗변 ' + c2 + ' cm)이고 높이가 ' + h2 + ' cm인 삼각기둥의 겉넓이는?',
          choices: mc2.choices, answer: mc2.answer,
          explain: [
            '밑넓이 = ½ × ' + a2 + ' × ' + b2 + ' = ' + baseArea + ' cm²이므로 두 밑면의 넓이 합은 ' + (2 * baseArea) + ' cm²이다.',
            '옆넓이 = (' + a2 + ' + ' + b2 + ' + ' + c2 + ') × ' + h2 + ' = ' + sideArea + ' cm²이다.',
            '따라서 겉넓이는 ' + (2 * baseArea) + ' + ' + sideArea + ' = ' + surf2 + ' cm²이다.'
          ],
          point: '삼각기둥 겉넓이에서 밑면 2개와 세 옆면(둘레×높이) 모두 빠짐없이 더한다.'
        });
      }

      // level 3: 부피와 밑면 → 높이 → 겉넓이
      var a3 = randInt(rng, 3, 7);
      var b3 = randInt(rng, 4, 8);
      var h3 = randInt(rng, 5, 12);
      var vol3 = a3 * b3 * h3;
      var surf3 = 2 * (a3 * b3 + (a3 + b3) * h3);
      var ans3 = surf3 + ' cm²';
      var mc3 = buildMC(rng, ans3, [
        (a3 * b3 + 2 * (a3 + b3) * h3) + ' cm²',
        (2 * (a3 + b3) * h3) + ' cm²',
        (a3 * b3 + (a3 + b3) * h3) + ' cm²',
        (surf3 + a3 * b3) + ' cm²',
        (surf3 - 2 * a3 * b3 + a3) + ' cm²'
      ], function (k) { return (surf3 + k * 4) + ' cm²'; });
      return makeQ({
        unit: '입체도형의 겉넓이와 부피', level: 3, hot: 3, type: 'mc',
        stem: '밑면이 가로 ' + a3 + ' cm, 세로 ' + b3 + ' cm인 직사각형이고 부피가 ' + vol3 + ' cm³인 사각기둥의 겉넓이는?',
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: 밑넓이는 ' + a3 + ' × ' + b3 + ' = ' + (a3 * b3) + ' cm²이므로 높이 h = ' + vol3 + ' ÷ ' + (a3 * b3) + ' = ' + h3 + ' cm이다.',
          '2단계: 겉넓이는 2 × ' + (a3 * b3) + ' + 2(' + a3 + ' + ' + b3 + ') × ' + h3 + ' = ' + surf3 + ' cm²이다.'
        ],
        point: '부피 ÷ 밑넓이 = 높이를 먼저 구한 뒤 겉넓이를 계산한다.'
      });
    }
  };

  // Gen 17: 원기둥의 겉넓이와 부피
  var genCylinderSV = {
    unit: '입체도형의 겉넓이와 부피',
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      if (level === 1) {
        var r = randInt(rng, 2, 7);
        var h = randInt(rng, 4, 10);
        var askSurf = rng() < 0.5;
        if (askSurf) {
          var surf = 2 * r * r + 2 * r * h;
          var ans = fmtPi(surf, 1, 'cm²');
          var mc = buildMC(rng, ans, [
            fmtPi(r * r + 2 * r * h, 1, 'cm²'),
            fmtPi(2 * r * h, 1, 'cm²'),
            fmtPi(2 * r * r + r * h, 1, 'cm²'),
            surf + ' cm²',
            fmtPi(r * r * h, 1, 'cm²')
          ], function (k) { return fmtPi(surf + k * 2, 1, 'cm²'); });
          return makeQ({
            unit: '입체도형의 겉넓이와 부피', level: 1, hot: 3, type: 'mc',
            stem: '밑면의 반지름의 길이가 ' + r + ' cm이고 높이가 ' + h + ' cm인 원기둥의 겉넓이는?',
            choices: mc.choices, answer: mc.answer,
            explain: [
              '원기둥의 겉넓이 = 2πr² + 2πrh이다.',
              '2π × ' + r + '² + 2π × ' + r + ' × ' + h + ' = ' + (2 * r * r) + 'π + ' + (2 * r * h) + 'π = ' + ans + '이다.'
            ],
            point: '원기둥 겉넓이 = 2πr² + 2πrh (밑면 2개 잊지 말기!)'
          });
        } else {
          var vol = r * r * h;
          var ansV = fmtPi(vol, 1, 'cm³');
          var mcV = buildMC(rng, ansV, [
            vol + ' cm³',
            fmtPi(2 * r * h, 1, 'cm³'),
            fmtPi(2 * r * r * h, 1, 'cm³'),
            fmtPi(4 * r * r * h, 1, 'cm³'),
            fmtPi(2 * r * r + 2 * r * h, 1, 'cm³')
          ], function (k) { return fmtPi(vol + k * 4, 1, 'cm³'); });
          return makeQ({
            unit: '입체도형의 겉넓이와 부피', level: 1, hot: 3, type: 'mc',
            stem: '밑면의 반지름의 길이가 ' + r + ' cm이고 높이가 ' + h + ' cm인 원기둥의 부피는?',
            choices: mcV.choices, answer: mcV.answer,
            explain: [
              '원기둥의 부피 = πr²h = π × ' + r + '² × ' + h + ' = ' + ansV + '이다.'
            ],
            point: '원기둥 부피 = πr²h'
          });
        }
      }

      if (level === 2) {
        // 지름 함정!
        var r2 = randInt(rng, 3, 7);
        var d2 = 2 * r2;
        var h2 = randInt(rng, 4, 10);
        var surf2 = 2 * r2 * r2 + 2 * r2 * h2;
        var ans2 = fmtPi(surf2, 1, 'cm²');
        var mc2 = buildMC(rng, ans2, [
          fmtPi(2 * d2 * d2 + 2 * d2 * h2, 1, 'cm²'),
          fmtPi(r2 * r2 + 2 * r2 * h2, 1, 'cm²'),
          fmtPi(2 * r2 * h2, 1, 'cm²'),
          surf2 + ' cm²',
          fmtPi(r2 * r2 * h2, 1, 'cm²')
        ], function (k) { return fmtPi(surf2 + k * 4, 1, 'cm²'); });
        return makeQ({
          unit: '입체도형의 겉넓이와 부피', level: 2, hot: 3, type: 'mc',
          stem: '밑면의 지름의 길이가 ' + d2 + ' cm이고 높이가 ' + h2 + ' cm인 원기둥의 겉넓이는?',
          choices: mc2.choices, answer: mc2.answer,
          explain: [
            '지름이 ' + d2 + ' cm이므로 반지름 r = ' + r2 + ' cm이다.',
            '겉넓이 = 2π × ' + r2 + '² + 2π × ' + r2 + ' × ' + h2 + ' = ' + (2 * r2 * r2) + 'π + ' + (2 * r2 * h2) + 'π = ' + ans2 + '이다.'
          ],
          point: '지름이 주어지면 반드시 2로 나누어 반지름 r부터 구한다!'
        });
      }

      // level 3: 원기둥 부피와 반지름 → 높이 → 겉넓이
      var r3 = randInt(rng, 2, 6);
      var h3 = randInt(rng, 4, 10);
      var vol3 = r3 * r3 * h3;
      var surf3 = 2 * r3 * r3 + 2 * r3 * h3;
      var ans3 = fmtPi(surf3, 1, 'cm²');
      var mc3 = buildMC(rng, ans3, [
        fmtPi(r3 * r3 + 2 * r3 * h3, 1, 'cm²'),
        fmtPi(2 * r3 * h3, 1, 'cm²'),
        surf3 + ' cm²',
        fmtPi(2 * r3 * r3 + r3 * h3, 1, 'cm²'),
        fmtPi(surf3 + 2 * r3, 1, 'cm²')
      ], function (k) { return fmtPi(surf3 + k * 4, 1, 'cm²'); });
      return makeQ({
        unit: '입체도형의 겉넓이와 부피', level: 3, hot: 3, type: 'mc',
        stem: '밑면의 반지름의 길이가 ' + r3 + ' cm이고 부피가 ' + fmtPi(vol3, 1, 'cm³') + '인 원기둥의 겉넓이는?',
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: π × ' + r3 + '² × h = ' + fmtPi(vol3, 1, '') + '에서 높이 h = ' + vol3 + ' ÷ ' + (r3 * r3) + ' = ' + h3 + ' cm이다.',
          '2단계: 겉넓이 = 2π × ' + r3 + '² + 2π × ' + r3 + ' × ' + h3 + ' = ' + ans3 + '이다.'
        ],
        point: '부피로 높이를 구한 뒤 2πr² + 2πrh로 겉넓이를 계산한다.'
      });
    }
  };

  // Gen 18: 각뿔의 겉넓이와 부피
  var genPyramidSV = {
    unit: '입체도형의 겉넓이와 부피',
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      if (level === 1) {
        var a = randInt(rng, 3, 9);
        var b = randInt(rng, 3, 9);
        var h = pick(rng, [3, 6, 9, 12]);
        var vol = (a * b * h) / 3;
        var ans = vol + ' cm³';
        var mc = buildMC(rng, ans, [
          (a * b * h) + ' cm³',
          Math.round((a * b * h) / 2) + ' cm³',
          (vol * 2) + ' cm³',
          (vol + a * b) + ' cm³',
          (a * b + h) + ' cm³'
        ], function (k) { return (vol + k * 5) + ' cm³'; });
        return makeQ({
          unit: '입체도형의 겉넓이와 부피', level: 1, hot: 3, type: 'mc',
          stem: '밑면이 가로 ' + a + ' cm, 세로 ' + b + ' cm인 직사각형이고 높이가 ' + h + ' cm인 사각뿔의 부피는?',
          choices: mc.choices, answer: mc.answer,
          explain: [
            '뿔의 부피 = ⅓ × (밑넓이) × (높이)이다.',
            '⅓ × (' + a + ' × ' + b + ') × ' + h + ' = ' + vol + ' cm³이다.'
          ],
          point: '뿔의 부피 = ⅓ × 밑넓이 × 높이 (⅓ 곱하기 필수!)'
        });
      }

      if (level === 2) {
        var a2 = randInt(rng, 4, 10);
        var l2 = randInt(rng, a2, a2 + 6);
        var base2 = a2 * a2;
        var side2 = 2 * a2 * l2; // 4 × (½ × a × l)
        var surf2 = base2 + side2;
        var ans2 = surf2 + ' cm²';
        var mc2 = buildMC(rng, ans2, [
          (base2 + 4 * a2 * l2) + ' cm²',
          side2 + ' cm²',
          (2 * base2 + side2) + ' cm²',
          (base2 + a2 * l2) + ' cm²',
          (surf2 + a2) + ' cm²'
        ], function (k) { return (surf2 + k * 4) + ' cm²'; });
        return makeQ({
          unit: '입체도형의 겉넓이와 부피', level: 2, hot: 3, type: 'mc',
          stem: '밑면이 한 변의 길이가 ' + a2 + ' cm인 정사각형이고, 옆면인 합동인 이등변삼각형의 높이가 ' + l2 + ' cm인 정사각뿔의 겉넓이는?',
          choices: mc2.choices, answer: mc2.answer,
          explain: [
            '밑넓이 = ' + a2 + ' × ' + a2 + ' = ' + base2 + ' cm²이다.',
            '옆넓이 = 4 × (½ × ' + a2 + ' × ' + l2 + ') = ' + side2 + ' cm²이다.',
            '따라서 겉넓이는 ' + base2 + ' + ' + side2 + ' = ' + surf2 + ' cm²이다.'
          ],
          point: '정사각뿔 겉넓이 = 밑면(1개) + 삼각형 옆면 4개 (삼각형 ½ 잊지 않기!)'
        });
      }

      // level 3: 정사각뿔대의 부피 (큰 각뿔 - 작은 각뿔)
      var scale = pick(rng, [2, 3]);
      var sa = randInt(rng, 2, 4);
      var sh = pick(rng, [3, 6]);
      var ba = sa * scale;
      var bh = sh * scale;
      var bigV = (ba * ba * bh) / 3;
      var smallV = (sa * sa * sh) / 3;
      var frustV = bigV - smallV;
      var ans3 = frustV + ' cm³';
      var mc3 = buildMC(rng, ans3, [
        (3 * frustV) + ' cm³',
        bigV + ' cm³',
        (bigV + smallV) + ' cm³',
        Math.round((ba * ba * (bh - sh)) / 3) + ' cm³',
        (frustV - smallV) + ' cm³'
      ], function (k) { return (frustV + k * 9) + ' cm³'; });
      return makeQ({
        unit: '입체도형의 겉넓이와 부피', level: 3, hot: 3, type: 'mc',
        stem: '밑면이 한 변의 길이가 ' + ba + ' cm인 정사각형이고 높이가 ' + bh + ' cm인 정사각뿔에서, 윗부분의 밑면 한 변이 ' + sa + ' cm이고 높이가 ' + sh + ' cm인 작은 정사각뿔을 잘라낸 정사각뿔대의 부피는?',
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: 큰 정사각뿔의 부피 = ⅓ × ' + ba + '² × ' + bh + ' = ' + bigV + ' cm³이다.',
          '2단계: 작은 정사각뿔의 부피 = ⅓ × ' + sa + '² × ' + sh + ' = ' + smallV + ' cm³이다.',
          '3단계: 정사각뿔대의 부피 = ' + bigV + ' - ' + smallV + ' = ' + frustV + ' cm³이다.'
        ],
        point: '각뿔대의 부피 = (큰 각뿔의 부피) - (잘라낸 작은 각뿔의 부피)'
      });
    }
  };

  // Gen 19: 원뿔의 겉넓이와 부피
  var genConeSV = {
    unit: '입체도형의 겉넓이와 부피',
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      if (level === 1) {
        var askSurf = rng() < 0.55;
        if (askSurf) {
          var r = randInt(rng, 2, 7);
          var l = randInt(rng, r + 2, r + 8);
          var surf = r * r + r * l;
          var ans = fmtPi(surf, 1, 'cm²');
          var mc = buildMC(rng, ans, [
            fmtPi(r * l, 1, 'cm²'),
            fmtPi(2 * r * r + r * l, 1, 'cm²'),
            fmtPi(r * r + 2 * r * l, 1, 'cm²'),
            surf + ' cm²',
            fmtPi(r * r * l, 1, 'cm²')
          ], function (k) { return fmtPi(surf + k * 2, 1, 'cm²'); });
          return makeQ({
            unit: '입체도형의 겉넓이와 부피', level: 1, hot: 3, type: 'mc',
            stem: '밑면의 반지름의 길이가 ' + r + ' cm이고 모선의 길이가 ' + l + ' cm인 원뿔의 겉넓이는?',
            choices: mc.choices, answer: mc.answer,
            explain: [
              '원뿔의 겉넓이 = πr² + πrl이다.',
              'π × ' + r + '² + π × ' + r + ' × ' + l + ' = ' + (r * r) + 'π + ' + (r * l) + 'π = ' + ans + '이다.'
            ],
            point: '원뿔 겉넓이 = πr² + πrl (옆넓이 πrl에 밑넓이 πr² 꼭 더하기!)'
          });
        } else {
          var rV = randInt(rng, 2, 7);
          var hV = pick(rng, [3, 6, 9, 12]);
          var vol = (rV * rV * hV) / 3;
          var ansV = fmtPi(vol, 1, 'cm³');
          var mcV = buildMC(rng, ansV, [
            fmtPi(rV * rV * hV, 1, 'cm³'),
            vol + ' cm³',
            fmtPi(vol * 2, 1, 'cm³'),
            fmtPi(Math.max(1, Math.round((rV * rV * hV) / 2)), 1, 'cm³'),
            fmtPi(rV * hV, 1, 'cm³')
          ], function (k) { return fmtPi(vol + k * 3, 1, 'cm³'); });
          return makeQ({
            unit: '입체도형의 겉넓이와 부피', level: 1, hot: 3, type: 'mc',
            stem: '밑면의 반지름의 길이가 ' + rV + ' cm이고 높이가 ' + hV + ' cm인 원뿔의 부피는?',
            choices: mcV.choices, answer: mcV.answer,
            explain: [
              '원뿔의 부피 = ⅓πr²h = ⅓ × π × ' + rV + '² × ' + hV + ' = ' + ansV + '이다.'
            ],
            point: '원뿔의 부피 = ⅓πr²h'
          });
        }
      }

      if (level === 2) {
        // 전개도 부채꼴 중심각 → 밑면 반지름 r
        var cp = pick(rng, CONE_NET_PAIRS);
        var ans2 = cp.r + ' cm';
        var mc2 = buildMC(rng, ans2, [
          (cp.r * 2) + ' cm',
          Math.max(1, cp.r - 1) + ' cm',
          (cp.r + 1) + ' cm',
          (cp.r + 2) + ' cm',
          cp.l + ' cm'
        ], function (k) { return (cp.r + k + 2) + ' cm'; });
        return makeQ({
          unit: '입체도형의 겉넓이와 부피', level: 2, hot: 3, type: 'mc',
          stem: '전개도에서 옆면인 부채꼴의 반지름의 길이가 ' + cp.l + ' cm이고 중심각의 크기가 ' + cp.x + '°인 원뿔의 밑면의 반지름의 길이는?',
          choices: mc2.choices, answer: mc2.answer,
          explain: [
            '밑면의 둘레는 옆면 부채꼴의 호의 길이와 같으므로 2πr = 2π × ' + cp.l + ' × (' + cp.x + '/360)이다.',
            '따라서 r = ' + cp.l + ' × (' + cp.x + '/360) = ' + cp.r + ' cm이다.'
          ],
          point: '원뿔 전개도 핵심: r = l × (중심각/360°)'
        });
      }

      // level 3: 전개도 부채꼴 (l, x) → r 구하기 → 원뿔의 겉넓이
      var cp3 = pick(rng, CONE_NET_PAIRS);
      var surf3 = cp3.r * cp3.r + cp3.r * cp3.l;
      var ans3 = fmtPi(surf3, 1, 'cm²');
      var mc3 = buildMC(rng, ans3, [
        fmtPi(cp3.r * cp3.l, 1, 'cm²'),
        fmtPi(2 * cp3.r * cp3.r + cp3.r * cp3.l, 1, 'cm²'),
        fmtPi(cp3.r * cp3.r + 2 * cp3.r * cp3.l, 1, 'cm²'),
        surf3 + ' cm²',
        fmtPi(cp3.l * cp3.l, 1, 'cm²')
      ], function (k) { return fmtPi(surf3 + k * 3, 1, 'cm²'); });
      return makeQ({
        unit: '입체도형의 겉넓이와 부피', level: 3, hot: 3, type: 'mc',
        stem: '전개도에서 옆면인 부채꼴의 반지름의 길이가 ' + cp3.l + ' cm이고 중심각의 크기가 ' + cp3.x + '°인 원뿔의 겉넓이는?',
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: 밑면의 반지름 r = ' + cp3.l + ' × (' + cp3.x + '/360) = ' + cp3.r + ' cm이다.',
          '2단계: 겉넓이 = πr² + πrl = π × ' + cp3.r + '² + π × ' + cp3.r + ' × ' + cp3.l + ' = ' + ans3 + '이다.'
        ],
        point: '전개도에서 r = l × (x/360)를 구한 뒤 πr² + πrl을 계산한다.'
      });
    }
  };

  // Gen 20: 구와 반구의 겉넓이와 부피
  var genSphereSV = {
    unit: '입체도형의 겉넓이와 부피',
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      if (level === 1) {
        var askSurf = rng() < 0.5;
        if (askSurf) {
          var r = randInt(rng, 2, 8);
          var surf = 4 * r * r;
          var ans = fmtPi(surf, 1, 'cm²');
          var mc = buildMC(rng, ans, [
            fmtPi(r * r, 1, 'cm²'),
            fmtPi(2 * r * r, 1, 'cm²'),
            fmtPi(4 * r, 1, 'cm²'),
            surf + ' cm²',
            fmtPi(3 * r * r, 1, 'cm²')
          ], function (k) { return fmtPi(surf + k * 4, 1, 'cm²'); });
          return makeQ({
            unit: '입체도형의 겉넓이와 부피', level: 1, hot: 3, type: 'mc',
            stem: '반지름의 길이가 ' + r + ' cm인 구의 겉넓이는?',
            choices: mc.choices, answer: mc.answer,
            explain: [
              '구의 겉넓이 = 4πr² = 4π × ' + r + '² = ' + ans + '이다.'
            ],
            point: '구의 겉넓이 = 4πr²'
          });
        } else {
          var rV = pick(rng, [3, 6, 9]);
          var vol = (4 * rV * rV * rV) / 3;
          var ansV = fmtPi(vol, 1, 'cm³');
          var mcV = buildMC(rng, ansV, [
            fmtPi(4 * rV * rV * rV, 1, 'cm³'),
            fmtPi(vol / 2, 1, 'cm³'),
            fmtPi(4 * rV * rV, 1, 'cm³'),
            vol + ' cm³',
            fmtPi(rV * rV * rV, 1, 'cm³')
          ], function (k) { return fmtPi(vol + k * 12, 1, 'cm³'); });
          return makeQ({
            unit: '입체도형의 겉넓이와 부피', level: 1, hot: 3, type: 'mc',
            stem: '반지름의 길이가 ' + rV + ' cm인 구의 부피는?',
            choices: mcV.choices, answer: mcV.answer,
            explain: [
              '구의 부피 = 4/3πr³ = 4/3 × π × ' + rV + '³ = ' + ansV + '이다.'
            ],
            point: '구의 부피 = 4/3πr³ (r의 세제곱과 4/3 기억!)'
          });
        }
      }

      if (level === 2) {
        // 반구의 겉넓이 (3πr²) — 단면 원(πr²) 추가 함정!
        var r2 = randInt(rng, 2, 8);
        var hemiSurf = 3 * r2 * r2;
        var ans2 = fmtPi(hemiSurf, 1, 'cm²');
        var mc2 = buildMC(rng, ans2, [
          fmtPi(2 * r2 * r2, 1, 'cm²'),
          fmtPi(4 * r2 * r2, 1, 'cm²'),
          fmtPi(r2 * r2, 1, 'cm²'),
          hemiSurf + ' cm²',
          fmtPi(3 * r2, 1, 'cm²')
        ], function (k) { return fmtPi(hemiSurf + k * 3, 1, 'cm²'); });
        return makeQ({
          unit: '입체도형의 겉넓이와 부피', level: 2, hot: 3, type: 'mc',
          stem: '반지름의 길이가 ' + r2 + ' cm인 구를 정확히 반으로 잘라 만든 반구의 겉넓이는?',
          choices: mc2.choices, answer: mc2.answer,
          explain: [
            '반구의 곡면 부분 넓이는 ½ × 4πr² = 2πr²이고, 잘린 단면 원의 넓이는 πr²이다.',
            '따라서 반구의 겉넓이 = 2πr² + πr² = 3πr² = 3π × ' + r2 + '² = ' + ans2 + '이다.'
          ],
          point: '반구 겉넓이 = 2πr²(곡면) + πr²(단면) = 3πr²! 단면을 꼭 더한다.'
        });
      }

      // level 3: 구의 겉넓이 → r 구하기 → 구의 부피
      var r3 = pick(rng, [3, 6, 9]);
      var surf3 = 4 * r3 * r3;
      var vol3 = (4 * r3 * r3 * r3) / 3;
      var ans3 = fmtPi(vol3, 1, 'cm³');
      var mc3 = buildMC(rng, ans3, [
        fmtPi(4 * r3 * r3 * r3, 1, 'cm³'),
        fmtPi(vol3 / 2, 1, 'cm³'),
        vol3 + ' cm³',
        fmtPi(r3 * r3 * r3, 1, 'cm³'),
        fmtPi(surf3, 1, 'cm³')
      ], function (k) { return fmtPi(vol3 + k * 12, 1, 'cm³'); });
      return makeQ({
        unit: '입체도형의 겉넓이와 부피', level: 3, hot: 3, type: 'mc',
        stem: '겉넓이가 ' + fmtPi(surf3, 1, 'cm²') + '인 구의 부피는?',
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: 4πr² = ' + fmtPi(surf3, 1, '') + '에서 r² = ' + (r3 * r3) + '이므로 반지름 r = ' + r3 + ' cm이다.',
          '2단계: 구의 부피 = 4/3 × π × ' + r3 + '³ = ' + ans3 + '이다.'
        ],
        point: '4πr²으로 r을 먼저 구한 뒤 4/3πr³에 대입한다.'
      });
    }
  };

  // Gen 21: 원뿔 : 구 : 원기둥 부피비 (1 : 2 : 3)
  var genVolumeRatio123 = {
    unit: '입체도형의 겉넓이와 부피',
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      if (level === 1) {
        var unitV = pick(rng, [12, 15, 18, 24, 27, 30, 36]);
        var cylV = 3 * unitV;
        var askSphere = rng() < 0.6;
        var ansVal = askSphere ? 2 * unitV : unitV;
        var targetName = askSphere ? '구' : '원뿔';
        var ans = fmtPi(ansVal, 1, 'cm³');
        var mc = buildMC(rng, ans, [
          fmtPi(askSphere ? unitV : 2 * unitV, 1, 'cm³'),
          fmtPi(Math.round(cylV / 2), 1, 'cm³'),
          ansVal + ' cm³',
          fmtPi(cylV, 1, 'cm³'),
          fmtPi(ansVal + unitV, 1, 'cm³')
        ], function (k) { return fmtPi(ansVal + k * 6, 1, 'cm³'); });
        return makeQ({
          unit: '입체도형의 겉넓이와 부피', level: 1, hot: 3, type: 'mc',
          stem: '부피가 ' + fmtPi(cylV, 1, 'cm³') + '인 원기둥 안에 꼭 맞게 들어가는 ' + targetName + '의 부피는?',
          choices: mc.choices, answer: mc.answer,
          explain: [
            '원기둥에 꼭 맞게 들어가는 (원뿔) : (구) : (원기둥)의 부피비는 1 : 2 : 3이다.',
            targetName + '의 부피는 원기둥 부피의 ' + (askSphere ? '⅔' : '⅓') + '이므로 ' + fmtPi(cylV, 1, '') + ' × ' + (askSphere ? '⅔' : '⅓') + ' = ' + ans + '이다.'
          ],
          point: '원뿔 : 구 : 원기둥의 부피비 = 1 : 2 : 3'
        });
      }

      if (level === 2) {
        var coneV = pick(rng, [10, 12, 16, 18, 20, 24, 30]);
        var askCyl = rng() < 0.5;
        var ansVal2 = askCyl ? 3 * coneV : 2 * coneV;
        var target2 = askCyl ? '원기둥' : '구';
        var ans2 = fmtPi(ansVal2, 1, 'cm³');
        var mc2 = buildMC(rng, ans2, [
          fmtPi(askCyl ? 2 * coneV : 3 * coneV, 1, 'cm³'),
          ansVal2 + ' cm³',
          fmtPi(4 * coneV, 1, 'cm³'),
          fmtPi(coneV, 1, 'cm³'),
          fmtPi(Math.round(coneV * 1.5), 1, 'cm³')
        ], function (k) { return fmtPi(ansVal2 + k * 4, 1, 'cm³'); });
        return makeQ({
          unit: '입체도형의 겉넓이와 부피', level: 2, hot: 3, type: 'mc',
          stem: '밑면의 지름과 높이가 같은 원기둥 안에 원뿔과 구가 각각 꼭 맞게 들어 있다. 원뿔의 부피가 ' + fmtPi(coneV, 1, 'cm³') + '일 때, ' + target2 + '의 부피는?',
          choices: mc2.choices, answer: mc2.answer,
          explain: [
            '(원뿔) : (구) : (원기둥)의 부피비는 1 : 2 : 3이다.',
            '원뿔의 부피가 ' + fmtPi(coneV, 1, 'cm³') + '이므로 ' + target2 + '의 부피는 ' + (askCyl ? '3배인 ' : '2배인 ') + ans2 + '이다.'
          ],
          point: '원뿔 부피를 기준으로 구는 2배, 원기둥은 3배이다.'
        });
      }

      // level 3: 반지름 r인 구가 꼭 맞게 들어 있는 원기둥에서 구를 뺀 남은 부피
      var r3 = pick(rng, [3, 6, 9]);
      var cyl3 = 2 * r3 * r3 * r3;
      var sph3 = (4 * r3 * r3 * r3) / 3;
      var rem3 = cyl3 - sph3; // 2/3 r³
      var ans3 = fmtPi(rem3, 1, 'cm³');
      var mc3 = buildMC(rng, ans3, [
        fmtPi(sph3, 1, 'cm³'),
        fmtPi(cyl3, 1, 'cm³'),
        fmtPi(r3 * r3 * r3, 1, 'cm³'),
        rem3 + ' cm³',
        fmtPi(rem3 / 2, 1, 'cm³')
      ], function (k) { return fmtPi(rem3 + k * 6, 1, 'cm³'); });
      return makeQ({
        unit: '입체도형의 겉넓이와 부피', level: 3, hot: 3, type: 'mc',
        stem: '반지름의 길이가 ' + r3 + ' cm인 구가 원기둥 안에 꼭 맞게 들어 있다. 원기둥에서 구를 제외한 빈 공간의 부피는?',
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: 원기둥의 높이는 구의 지름과 같은 2 × ' + r3 + ' = ' + (2 * r3) + ' cm이므로 원기둥 부피는 π × ' + r3 + '² × ' + (2 * r3) + ' = ' + fmtPi(cyl3, 1, 'cm³') + '이다.',
          '2단계: 구의 부피는 4/3 × π × ' + r3 + '³ = ' + fmtPi(sph3, 1, 'cm³') + '이다.',
          '3단계: 남은 부피 = ' + fmtPi(cyl3, 1, '') + ' - ' + fmtPi(sph3, 1, '') + ' = ' + ans3 + '이다. (원기둥 부피의 ⅓)'
        ],
        point: '원기둥 - 구 = 원기둥의 ⅓ (원뿔 부피와 같다!)'
      });
    }
  };

  // Gen 22 (Short): 입체도형 겉넓이·부피 서답형
  var genSolidShort = {
    unit: '입체도형의 겉넓이와 부피',
    hot: 3,
    levels: [1, 2, 3],
    type: 'short',
    make: function (rng, level) {
      if (level === 1) {
        var r = randInt(rng, 2, 7);
        var surf = 4 * r * r;
        var ans = fmtPi(surf, 1, 'cm²');
        return makeQ({
          unit: '입체도형의 겉넓이와 부피', level: 1, hot: 3, type: 'short',
          stem: '반지름의 길이가 ' + r + ' cm인 구의 겉넓이를 구하시오. (π와 단위 cm² 포함)',
          answer: ans,
          explain: [
            '구의 겉넓이 = 4πr² = 4π × ' + r + '² = ' + ans
          ],
          point: '구의 겉넓이 = 4πr²'
        });
      }
      if (level === 2) {
        var r2 = randInt(rng, 2, 6);
        var l2 = randInt(rng, r2 + 2, r2 + 7);
        var surf2 = r2 * r2 + r2 * l2;
        var ans2 = fmtPi(surf2, 1, 'cm²');
        return makeQ({
          unit: '입체도형의 겉넓이와 부피', level: 2, hot: 3, type: 'short',
          stem: '밑면의 반지름의 길이가 ' + r2 + ' cm이고 모선의 길이가 ' + l2 + ' cm인 원뿔의 겉넓이를 구하시오. (π와 단위 cm² 포함)',
          answer: ans2,
          explain: [
            '원뿔의 겉넓이 = πr² + πrl = ' + (r2 * r2) + 'π + ' + (r2 * l2) + 'π = ' + ans2
          ],
          point: '원뿔의 겉넓이 = πr² + πrl'
        });
      }
      var r3 = pick(rng, [3, 6]);
      var rem3 = (2 * r3 * r3 * r3) / 3;
      var ans3 = fmtPi(rem3, 1, 'cm³');
      return makeQ({
        unit: '입체도형의 겉넓이와 부피', level: 3, hot: 3, type: 'short',
        stem: '반지름의 길이가 ' + r3 + ' cm인 구가 꼭 맞게 들어가는 원기둥에서 구를 제외한 나머지 부분의 부피를 구하시오. (π와 단위 cm³ 포함)',
        answer: ans3,
        explain: [
          '원기둥 부피 = π × ' + r3 + '² × ' + (2 * r3) + ' = ' + fmtPi(2 * r3 * r3 * r3, 1, 'cm³'),
          '구 부피 = 4/3 × π × ' + r3 + '³ = ' + fmtPi((4 * r3 * r3 * r3) / 3, 1, 'cm³'),
          '나머지 부피 = ' + ans3
        ],
        point: '원기둥에서 꼭 맞는 구를 뺀 부피 = 원기둥 부피의 ⅓'
      });
    }
  };

  // ====================================================================
  // 6. 통계 (Statistics — 상대도수 제외)
  // ====================================================================

  function ensureUnsorted(rng, arr) {
    var out = shuffle(rng, arr);
    var sorted = arr.slice().sort(function (a, b) { return a - b; });
    if (out.join(',') === sorted.join(',') && out.length >= 2) {
      var tmp = out[0];
      out[0] = out[out.length - 1];
      out[out.length - 1] = tmp;
    }
    return out;
  }

  // Gen 23: 대푯값 (평균·중앙값·최빈값, 짝수 개 중앙값 포함)
  var genCentralTendency = {
    unit: '통계',
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      if (level === 1) {
        var sub = randInt(rng, 0, 2);
        if (sub === 0) {
          // 평균
          var mean = randInt(rng, 10, 22);
          var diffs = [-4, -2, 0, 2, 4];
          var d1 = randInt(rng, -5, -1);
          var d2 = randInt(rng, -3, 1);
          var d3 = randInt(rng, 1, 5);
          var d4 = randInt(rng, -2, 4);
          var d5 = -(d1 + d2 + d3 + d4);
          if (mean + d5 <= 1) {
            d1 = diffs[0]; d2 = diffs[1]; d3 = diffs[2]; d4 = diffs[3]; d5 = diffs[4];
          }
          var arr = ensureUnsorted(rng, [mean + d1, mean + d2, mean + d3, mean + d4, mean + d5]);
          var sorted = arr.slice().sort(function (a, b) { return a - b; });
          var ans = mean + '점';
          var mc = buildMC(rng, ans, [
            sorted[2] + '점',
            (mean + 1) + '점',
            (mean - 1) + '점',
            (mean + 2) + '점',
            (mean - 2) + '점'
          ], function (k) { return (mean + k + 2) + '점'; });
          return makeQ({
            unit: '통계', level: 1, hot: 3, type: 'mc',
            stem: '다음 5개의 자료의 평균은?<br>[' + arr.join(', ') + '] (단위: 점)',
            choices: mc.choices, answer: mc.answer,
            explain: [
              '평균 = (자료의 총합) ÷ (자료의 개수)이다.',
              '(' + arr.join(' + ') + ') ÷ 5 = ' + (5 * mean) + ' ÷ 5 = ' + mean + '점이다.'
            ],
            point: '평균 = 모든 변량의 합 ÷ 자료의 개수'
          });
        } else if (sub === 1) {
          // 홀수 개 중앙값
          var base = randInt(rng, 6, 15);
          var raw = [base, base + randInt(rng, 1, 3), base + randInt(rng, 4, 6), base + randInt(rng, 7, 10), base + randInt(rng, 11, 14)];
          var arr1 = ensureUnsorted(rng, raw);
          var med = raw[2];
          var ans1 = String(med);
          var mc1 = buildMC(rng, ans1, [
            String(arr1[2]),
            String(raw[1]),
            String(raw[3]),
            String(med + 1),
            String(med - 1)
          ], function (k) { return String(med + k + 1); });
          return makeQ({
            unit: '통계', level: 1, hot: 3, type: 'mc',
            stem: '다음 자료의 중앙값은?<br>[' + arr1.join(', ') + ']',
            choices: mc1.choices, answer: mc1.answer,
            explain: [
              '자료를 작은 값부터 순서대로 나열하면 ' + raw.join(', ') + '이다.',
              '자료가 5개(홀수)이므로 한가운데(3번째) 값인 ' + med + '이(가) 중앙값이다.'
            ],
            point: '중앙값을 구할 때는 반드시 작은 값부터 크기순으로 먼저 정렬한다!'
          });
        } else {
          // 최빈값 (유일한 최빈값 보장)
          var pool = [];
          var start = randInt(rng, 3, 12);
          for (var i = 0; i < 6; i++) pool.push(start + i);
          pool = shuffle(rng, pool);
          var modeVal = pool[0];
          var arr2 = shuffle(rng, [modeVal, modeVal, modeVal, pool[1], pool[1], pool[2], pool[3], pool[4]]);
          var ans2 = String(modeVal);
          var mc2 = buildMC(rng, ans2, [
            String(pool[1]),
            String(pool[2]),
            String(pool[3]),
            String(pool[4]),
            String(pool[5])
          ], function (k) { return String(modeVal + k + 5); });
          return makeQ({
            unit: '통계', level: 1, hot: 3, type: 'mc',
            stem: '다음 자료의 최빈값은?<br>[' + arr2.join(', ') + ']',
            choices: mc2.choices, answer: mc2.answer,
            explain: [
              '최빈값은 자료 중 가장 많이 나타나는 값이다.',
              modeVal + '이(가) 3번으로 가장 많이 나타나므로 최빈값은 ' + modeVal + '이다.'
            ],
            point: '최빈값 = 도수가 가장 큰(가장 자주 나오는) 값'
          });
        }
      }

      if (level === 2) {
        // 짝수 개(6개) 자료의 중앙값!
        var st = randInt(rng, 5, 16);
        var v1 = st;
        var v2 = st + randInt(rng, 1, 3);
        var v3 = v2 + randInt(rng, 1, 3);
        var v4 = v3 + randInt(rng, 1, 4);
        var v5 = v4 + randInt(rng, 1, 3);
        var v6 = v5 + randInt(rng, 1, 4);
        var sorted2 = [v1, v2, v3, v4, v5, v6];
        var arr2e = ensureUnsorted(rng, sorted2);
        var med2 = (v3 + v4) / 2;
        var unsortMid = (arr2e[2] + arr2e[3]) / 2;
        var ans2e = fmtNum(med2);
        var mc2e = buildMC(rng, ans2e, [
          String(v3),
          String(v4),
          fmtNum(unsortMid),
          fmtNum(med2 + 1),
          fmtNum(med2 - 1),
          fmtNum(med2 + 0.5)
        ], function (k) { return fmtNum(med2 + k); });
        return makeQ({
          unit: '통계', level: 2, hot: 3, type: 'mc',
          stem: '다음 6개의 자료의 중앙값은?<br>[' + arr2e.join(', ') + ']',
          choices: mc2e.choices, answer: mc2e.answer,
          explain: [
            '1단계: 작은 값부터 순서대로 나열하면 ' + sorted2.join(', ') + '이다.',
            '2단계: 자료가 6개(짝수)이므로 가운데 두 값인 ' + v3 + '과 ' + v4 + '의 평균을 구한다.',
            '(' + v3 + ' + ' + v4 + ') ÷ 2 = ' + ans2e + '이다.'
          ],
          point: '자료의 개수가 짝수이면 크기순 정렬 후 가운데 두 값의 평균이 중앙값이다!'
        });
      }

      // level 3: 평균이 주어졌을 때 미지수 x 구하고 중앙값 구하기
      var mean3 = randInt(rng, 12, 20);
      var offsets = shuffle(rng, [-5, -3, -1, 2, 7]);
      // sum of offsets = 0!
      var full = offsets.map(function (o) { return mean3 + o; });
      var hideIdx = randInt(rng, 0, 4);
      var xVal = full[hideIdx];
      var visible = full.filter(function (_, idx) { return idx !== hideIdx; });
      visible = shuffle(rng, visible);
      var sorted3 = full.slice().sort(function (a, b) { return a - b; });
      var med3 = sorted3[2];
      var sumVis = visible.reduce(function (s, v) { return s + v; }, 0);
      var ans3 = String(med3);
      var mc3 = buildMC(rng, ans3, [
        String(xVal),
        String(mean3),
        String(sorted3[1]),
        String(sorted3[3]),
        String(med3 + 1),
        String(med3 - 1)
      ], function (k) { return String(med3 + k + 2); });
      return makeQ({
        unit: '통계', level: 3, hot: 3, type: 'mc',
        stem: '5개의 자료 ' + visible.join(', ') + ', x의 평균이 ' + mean3 + '일 때, 이 자료의 중앙값은?',
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: 5개 자료의 합은 ' + mean3 + ' × 5 = ' + (5 * mean3) + '이므로 x = ' + (5 * mean3) + ' - ' + sumVis + ' = ' + xVal + '이다.',
          '2단계: 자료 5개를 작은 값부터 나열하면 ' + sorted3.join(', ') + '이므로 중앙값은 ' + med3 + '이다.'
        ],
        point: '평균으로 x를 먼저 구한 뒤, 5개 모두 정렬해서 중앙값을 찾는다.'
      });
    }
  };

  // Gen 24: 줄기와 잎 그림 읽기 (HTML 표)
  function renderStemLeafTable(stems, leafMap, unitLabel) {
    var firstStem = stems[0];
    var firstLeaf = leafMap[firstStem][0];
    var leafJosa = (firstLeaf === 2 || firstLeaf === 4 || firstLeaf === 5 || firstLeaf === 9) ? '는' : '은';
    var rows = '';
    for (var i = 0; i < stems.length; i++) {
      var st = stems[i];
      rows += '<tr>' +
        '<td style="border-right:2px solid #444;padding:3px 10px;text-align:center;font-weight:bold;">' + st + '</td>' +
        '<td style="padding:3px 10px;text-align:left;letter-spacing:2px;">' + leafMap[st].join(' ') + '</td>' +
        '</tr>';
    }
    return '<div style="margin:6px 0;">' +
      '<div style="font-size:0.85em;color:#555;margin-bottom:2px;">(' + firstStem + ' | ' + firstLeaf + leafJosa + ' ' + (firstStem * 10 + firstLeaf) + unitLabel + ')</div>' +
      '<table style="border-collapse:collapse;font-size:0.9em;border-top:2px solid #444;border-bottom:1px solid #888;">' +
      '<thead><tr>' +
      '<th style="border-bottom:1px solid #444;border-right:2px solid #444;padding:3px 10px;">줄기</th>' +
      '<th style="border-bottom:1px solid #444;padding:3px 10px;text-align:left;">잎</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  var genStemAndLeaf = {
    unit: '통계',
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      var baseStem = pick(rng, [1, 2, 5, 6]);
      var stems = [baseStem, baseStem + 1, baseStem + 2, baseStem + 3];
      var unitLabel = baseStem >= 5 ? '점' : '회';
      var title = baseStem >= 5 ? '수학 수행평가 점수' : '줄넘기 기록';

      // Choose counts per stem depending on level
      var counts;
      if (level === 3) {
        // Total = 20 for exact integer % (every count × 5%)
        counts = [randInt(rng, 3, 5), randInt(rng, 5, 7), randInt(rng, 4, 6), 0];
        counts[3] = 20 - counts[0] - counts[1] - counts[2];
        if (counts[3] < 2) {
          counts = [4, 6, 6, 4];
        }
      } else {
        counts = [randInt(rng, 2, 4), randInt(rng, 3, 5), randInt(rng, 3, 5), randInt(rng, 2, 4)];
      }

      var leafMap = {};
      var allVals = [];
      for (var si = 0; si < stems.length; si++) {
        var st = stems[si];
        var leaves = [];
        for (var ci = 0; ci < counts[si]; ci++) {
          leaves.push(randInt(rng, 0, 9));
        }
        leaves.sort(function (a, b) { return a - b; });
        leafMap[st] = leaves;
        for (var li = 0; li < leaves.length; li++) {
          allVals.push(st * 10 + leaves[li]);
        }
      }
      allVals.sort(function (a, b) { return a - b; });
      var totalN = allVals.length;
      var tableHtml = renderStemLeafTable(stems, leafMap, unitLabel);

      if (level === 1) {
        var askRange = rng() < 0.5;
        if (askRange) {
          var diff = allVals[totalN - 1] - allVals[0];
          var ans = diff + unitLabel;
          var mc = buildMC(rng, ans, [
            (allVals[totalN - 1] - allVals[1]) + unitLabel,
            (allVals[totalN - 2] - allVals[0]) + unitLabel,
            (diff + 10) + unitLabel,
            (diff > 10 ? diff - 10 : diff + 5) + unitLabel,
            (diff + 1) + unitLabel
          ], function (k) { return (diff + k * 2) + unitLabel; });
          return makeQ({
            unit: '통계', level: 1, hot: 3, type: 'mc',
            stem: '다음은 어느 반 학생들의 ' + title + '을(를) 나타낸 줄기와 잎 그림이다. 가장 큰 값과 가장 작은 값의 차는?' + tableHtml,
            choices: mc.choices, answer: mc.answer,
            explain: [
              '가장 큰 값은 ' + allVals[totalN - 1] + unitLabel + ', 가장 작은 값은 ' + allVals[0] + unitLabel + '이다.',
              '따라서 차는 ' + allVals[totalN - 1] + ' - ' + allVals[0] + ' = ' + diff + unitLabel + '이다.'
            ],
            point: '줄기와 잎 그림에서 최댓값은 마지막 줄기의 마지막 잎, 최솟값은 첫 줄기의 첫 잎이다.'
          });
        } else {
          var ansN = totalN + '명';
          var mcN = buildMC(rng, ansN, [
            (totalN - 1) + '명',
            (totalN + 1) + '명',
            (totalN - 2) + '명',
            (totalN + 2) + '명',
            (totalN + 4) + '명'
          ], function (k) { return (totalN + k + 2) + '명'; });
          return makeQ({
            unit: '통계', level: 1, hot: 3, type: 'mc',
            stem: '다음은 어느 반 학생들의 ' + title + '을(를) 나타낸 줄기와 잎 그림이다. 전체 학생 수는?' + tableHtml,
            choices: mcN.choices, answer: mcN.answer,
            explain: [
              '전체 학생 수는 모든 잎의 개수의 합과 같다.',
              counts.join(' + ') + ' = ' + totalN + '명이다.'
            ],
            point: '줄기와 잎 그림에서 전체 자료의 개수 = 잎의 총 개수'
          });
        }
      }

      if (level === 2) {
        var cutStem = stems[2];
        var cutLeaf = pick(rng, [0, 5]);
        var cutVal = cutStem * 10 + cutLeaf;
        var cntAbove = allVals.filter(function (v) { return v >= cutVal; }).length;
        var cntStrict = allVals.filter(function (v) { return v > cutVal; }).length;
        var ans2 = cntAbove + '명';
        var mc2 = buildMC(rng, ans2, [
          cntStrict + '명',
          (cntAbove - 1) + '명',
          (cntAbove + 1) + '명',
          (totalN - cntAbove) + '명',
          (cntAbove + 2) + '명'
        ], function (k) { return (cntAbove + k + 2) + '명'; });
        return makeQ({
          unit: '통계', level: 2, hot: 3, type: 'mc',
          stem: '다음 줄기와 잎 그림에서 ' + title + '이(가) ' + cutVal + unitLabel + ' 이상인 학생은 모두 몇 명인가?' + tableHtml,
          choices: mc2.choices, answer: mc2.answer,
          explain: [
            cutVal + unitLabel + ' 이상인 값을 모두 세면 ' + allVals.filter(function (v) { return v >= cutVal; }).join(', ') + '이다.',
            '따라서 모두 ' + cntAbove + '명이다.'
          ],
          point: '~이상은 경계값을 포함하고, ~초과는 경계값을 포함하지 않는다.'
        });
      }

      // level 3: totalN = 20, 특정 기준 이상인 학생 비율 (%)
      var cutVal3 = stems[2] * 10;
      var cnt3 = allVals.filter(function (v) { return v >= cutVal3; }).length;
      var pct3 = (cnt3 * 100) / totalN; // exact integer since totalN === 20
      var ans3 = pct3 + '%';
      var mc3 = buildMC(rng, ans3, [
        (100 - pct3) + '%',
        (pct3 + 5) + '%',
        (pct3 >= 10 ? pct3 - 5 : pct3 + 10) + '%',
        (pct3 + 10) + '%',
        cnt3 + '%'
      ], function (k) { return (pct3 + k * 5) + '%'; });
      return makeQ({
        unit: '통계', level: 3, hot: 3, type: 'mc',
        stem: '다음 줄기와 잎 그림에서 ' + title + '이(가) ' + cutVal3 + unitLabel + ' 이상인 학생은 전체의 몇 %인가?' + tableHtml,
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: 전체 학생 수는 ' + counts.join(' + ') + ' = ' + totalN + '명이다.',
          '2단계: ' + cutVal3 + unitLabel + ' 이상인 학생은 줄기 ' + stems[2] + ', ' + stems[3] + '에 해당하므로 ' + counts[2] + ' + ' + counts[3] + ' = ' + cnt3 + '명이다.',
          '3단계: 비율은 (' + cnt3 + '/' + totalN + ') × 100 = ' + pct3 + '%이다.'
        ],
        point: '전체 잎의 수와 해당 조건의 잎의 수를 세어 백분율(%)로 구한다.'
      });
    }
  };

  // Gen 25: 도수분포표 읽기 (상대도수 제외)
  function renderFreqTable(start, width, freqs, hideIdx, unitLabel) {
    var total = freqs.reduce(function (s, v) { return s + v; }, 0);
    var rows = '';
    for (var i = 0; i < freqs.length; i++) {
      var lo = start + i * width;
      var hi = lo + width;
      var fCell = i === hideIdx ? '<b>A</b>' : String(freqs[i]);
      rows += '<tr>' +
        '<td style="border:1px solid #888;padding:3px 10px;text-align:center;">' + lo + ' 이상 ~ ' + hi + ' 미만</td>' +
        '<td style="border:1px solid #888;padding:3px 10px;text-align:center;">' + fCell + '</td>' +
        '</tr>';
    }
    rows += '<tr style="font-weight:bold;background:#f5f5f5;">' +
      '<td style="border:1px solid #888;padding:3px 10px;text-align:center;">합계</td>' +
      '<td style="border:1px solid #888;padding:3px 10px;text-align:center;">' + total + '</td>' +
      '</tr>';
    return '<table style="border-collapse:collapse;margin:6px 0;font-size:0.9em;">' +
      '<thead><tr style="background:#f0f0f0;">' +
      '<th style="border:1px solid #888;padding:3px 10px;">계급(' + unitLabel + ')</th>' +
      '<th style="border:1px solid #888;padding:3px 10px;">도수(명)</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table>';
  }

  function makeFreqs(rng, total) {
    // 5 classes, each >= 2, sum === total
    var f = [2, 2, 2, 2, 2];
    var rem = total - 10;
    for (var i = 0; i < rem; i++) {
      f[randInt(rng, 0, 4)]++;
    }
    return f;
  }

  var genFreqTable = {
    unit: '통계',
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      var width = pick(rng, [5, 10]);
      var start = width === 10 ? pick(rng, [40, 50]) : pick(rng, [10, 15, 20]);
      var unitLabel = width === 10 ? '점' : '분';
      var total = pick(rng, [20, 25, 50]);
      var freqs = makeFreqs(rng, total);

      if (level === 1) {
        var askWidth = rng() < 0.45;
        if (askWidth) {
          var table1 = renderFreqTable(start, width, freqs, -1, unitLabel);
          var ans = width + unitLabel;
          var mc = buildMC(rng, ans, [
            (width === 5 ? 25 : width / 2) + unitLabel,
            (width * 2) + unitLabel,
            '5' + unitLabel,
            '10' + unitLabel,
            '15' + unitLabel,
            '20' + unitLabel,
            '25' + unitLabel
          ], function (k) { return (width + k * 5) + unitLabel; });
          return makeQ({
            unit: '통계', level: 1, hot: 3, type: 'mc',
            stem: '다음 도수분포표에서 계급의 크기는?' + table1,
            choices: mc.choices, answer: mc.answer,
            explain: [
              '계급의 크기는 구간의 너비(큰 끝값 - 작은 끝값)이다.',
              (start + width) + ' - ' + start + ' = ' + width + unitLabel + '이다.'
            ],
            point: '계급의 크기 = 계급의 양 끝값의 차 (계급의 개수와 혼동 금지!)'
          });
        } else {
          var hideIdx1 = randInt(rng, 1, 3);
          var table1b = renderFreqTable(start, width, freqs, hideIdx1, unitLabel);
          var aVal = freqs[hideIdx1];
          var otherSum = total - aVal;
          var ans1b = aVal + '명';
          var mc1b = buildMC(rng, ans1b, [
            (aVal + 1) + '명',
            (aVal > 1 ? aVal - 1 : aVal + 3) + '명',
            (aVal + 2) + '명',
            (aVal > 2 ? aVal - 2 : aVal + 4) + '명',
            otherSum + '명'
          ], function (k) { return (aVal + k + 2) + '명'; });
          return makeQ({
            unit: '통계', level: 1, hot: 3, type: 'mc',
            stem: '다음 도수분포표에서 빈칸 A에 알맞은 도수는?' + table1b,
            choices: mc1b.choices, answer: mc1b.answer,
            explain: [
              '모든 계급의 도수의 합은 전체 합계 ' + total + '명과 같다.',
              'A = ' + total + ' - ' + otherSum + ' = ' + aVal + '명이다.'
            ],
            point: '도수의 총합에서 나머지 계급의 도수를 빼면 빈칸 도수를 구할 수 있다.'
          });
        }
      }

      if (level === 2) {
        var cutIdx = pick(rng, [2, 3]);
        var cutVal = start + cutIdx * width;
        var table2 = renderFreqTable(start, width, freqs, -1, unitLabel);
        var sumAbove = 0;
        for (var i2 = cutIdx; i2 < freqs.length; i2++) sumAbove += freqs[i2];
        var ans2 = sumAbove + '명';
        var mc2 = buildMC(rng, ans2, [
          freqs[cutIdx] + '명',
          (total - sumAbove) + '명',
          (sumAbove + freqs[cutIdx - 1]) + '명',
          (sumAbove + 1) + '명',
          (sumAbove > 1 ? sumAbove - 1 : sumAbove + 2) + '명'
        ], function (k) { return (sumAbove + k + 2) + '명'; });
        return makeQ({
          unit: '통계', level: 2, hot: 3, type: 'mc',
          stem: '다음 도수분포표에서 ' + cutVal + unitLabel + ' 이상인 학생은 모두 몇 명인가?' + table2,
          choices: mc2.choices, answer: mc2.answer,
          explain: [
            cutVal + unitLabel + ' 이상에 해당하는 계급의 도수를 모두 더한다.',
            freqs.slice(cutIdx).join(' + ') + ' = ' + sumAbove + '명이다.'
          ],
          point: '~이상인 학생 수는 해당 계급부터 마지막 계급까지 도수를 모두 합한다.'
        });
      }

      // level 3: 빈칸 A를 포함한 ~이상인 학생 비율(%) 구하기
      var hideIdx3 = pick(rng, [2, 3]);
      var cutIdx3 = 2; // cutVal <= hidden class so A MUST be found first!
      var cutVal3 = start + cutIdx3 * width;
      var table3 = renderFreqTable(start, width, freqs, hideIdx3, unitLabel);
      var aVal3 = freqs[hideIdx3];
      var sumAbove3 = freqs[2] + freqs[3] + freqs[4];
      var pct3 = (sumAbove3 * 100) / total; // exact integer since total ∈ {20, 25, 50}
      var ans3 = pct3 + '%';
      var mc3 = buildMC(rng, ans3, [
        (100 - pct3) + '%',
        (((sumAbove3 - aVal3) * 100) / total) + '%',
        ((aVal3 * 100) / total) + '%',
        (pct3 + 4) + '%',
        (pct3 >= 8 ? pct3 - 4 : pct3 + 8) + '%'
      ], function (k) { return (pct3 + k * 4) + '%'; });
      return makeQ({
        unit: '통계', level: 3, hot: 3, type: 'mc',
        stem: '다음 도수분포표에서 ' + cutVal3 + unitLabel + ' 이상인 학생은 전체의 몇 %인가?' + table3,
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: 도수의 총합이 ' + total + '명이므로 A = ' + total + ' - ' + (total - aVal3) + ' = ' + aVal3 + '명이다.',
          '2단계: ' + cutVal3 + unitLabel + ' 이상인 학생 수는 ' + freqs[2] + ' + ' + freqs[3] + ' + ' + freqs[4] + ' = ' + sumAbove3 + '명이다.',
          '3단계: 전체의 비율은 (' + sumAbove3 + '/' + total + ') × 100 = ' + pct3 + '%이다.'
        ],
        point: '빈칸 도수 A를 먼저 구한 뒤, 해당 범위 도수의 합을 전체로 나누어 %로 바꾼다.'
      });
    }
  };

  // Gen 26: 히스토그램 직사각형 넓이의 합
  var genHistogramArea = {
    unit: '통계',
    hot: 3,
    levels: [1, 2, 3],
    type: 'mc',
    make: function (rng, level) {
      if (level === 1) {
        var w = pick(rng, [2, 4, 5, 10]);
        var n = randInt(rng, 20, 45);
        var area = w * n;
        var ans = String(area);
        var mc = buildMC(rng, ans, [
          String(w + n),
          String(n),
          String(Math.round((w * n) / 2)),
          String((w + 1) * n),
          String(area + w)
        ], function (k) { return String(area + k * w); });
        return makeQ({
          unit: '통계', level: 1, hot: 3, type: 'mc',
          stem: '계급의 크기가 ' + w + '이고 전체 학생 수(도수의 총합)가 ' + n + '명인 히스토그램에서 모든 직사각형의 넓이의 합은?',
          choices: mc.choices, answer: mc.answer,
          explain: [
            '히스토그램에서 모든 직사각형의 넓이의 합 = (계급의 크기) × (도수의 총합)이다.',
            w + ' × ' + n + ' = ' + area + '이다.'
          ],
          point: '히스토그램 직사각형 넓이의 합 = 계급의 크기 × 도수의 총합'
        });
      }

      if (level === 2) {
        var w2 = pick(rng, [4, 5, 8, 10]);
        var n2 = randInt(rng, 20, 50);
        var area2 = w2 * n2;
        var ans2 = n2 + '명';
        var mc2 = buildMC(rng, ans2, [
          (area2 - w2) + '명',
          (n2 + w2) + '명',
          (n2 > w2 ? n2 - w2 : n2 + 2 * w2) + '명',
          Math.round(n2 / 2) + '명',
          (n2 * 2) + '명'
        ], function (k) { return (n2 + k * 2) + '명'; });
        return makeQ({
          unit: '통계', level: 2, hot: 3, type: 'mc',
          stem: '계급의 크기가 ' + w2 + '인 히스토그램에서 모든 직사각형의 넓이의 합이 ' + area2 + '일 때, 전체 학생 수는?',
          choices: mc2.choices, answer: mc2.answer,
          explain: [
            '(직사각형 넓이의 합) = (계급의 크기) × (전체 학생 수)이므로 ' + w2 + ' × (전체 학생 수) = ' + area2 + '이다.',
            '따라서 전체 학생 수는 ' + area2 + ' ÷ ' + w2 + ' = ' + n2 + '명이다.'
          ],
          point: '전체 도수 = (히스토그램 넓이의 합) ÷ (계급의 크기)'
        });
      }

      // level 3: 히스토그램 넓이 합 + 나머지 4개 계급 도수 → 빠진 계급 도수 A
      var w3 = pick(rng, [5, 10]);
      var total3 = randInt(rng, 25, 45);
      var freqs3 = makeFreqs(rng, total3);
      var area3 = w3 * total3;
      var a3 = freqs3[2];
      var others = [freqs3[0], freqs3[1], freqs3[3], freqs3[4]];
      var otherSum3 = total3 - a3;
      var ans3 = a3 + '명';
      var mc3 = buildMC(rng, ans3, [
        total3 + '명',
        (a3 + 2) + '명',
        (a3 > 2 ? a3 - 2 : a3 + 4) + '명',
        (a3 + w3) + '명',
        (a3 + 1) + '명'
      ], function (k) { return (a3 + k + 2) + '명'; });
      return makeQ({
        unit: '통계', level: 3, hot: 3, type: 'mc',
        stem: '계급의 크기가 ' + w3 + '이고 계급이 5개인 히스토그램에서 모든 직사각형의 넓이의 합이 ' + area3 + '이다. 4개 계급의 도수가 각각 ' + others.join(', ') + '명일 때, 나머지 한 계급의 도수는?',
        choices: mc3.choices, answer: mc3.answer,
        explain: [
          '1단계: 도수의 총합 = ' + area3 + ' ÷ ' + w3 + ' = ' + total3 + '명이다.',
          '2단계: 나머지 한 계급의 도수는 ' + total3 + ' - (' + others.join(' + ') + ') = ' + total3 + ' - ' + otherSum3 + ' = ' + a3 + '명이다.'
        ],
        point: '넓이 합 ÷ 계급 크기로 도수 총합을 구한 뒤 나머지 도수의 합을 뺀다.'
      });
    }
  };

  // Gen 27 (Short): 통계 서답형
  var genStatsShort = {
    unit: '통계',
    hot: 3,
    levels: [1, 2, 3],
    type: 'short',
    make: function (rng, level) {
      if (level === 1) {
        var w = pick(rng, [4, 5, 10]);
        var n = randInt(rng, 20, 40);
        var area = w * n;
        return makeQ({
          unit: '통계', level: 1, hot: 3, type: 'short',
          stem: '계급의 크기가 ' + w + '이고 도수의 총합이 ' + n + '인 히스토그램에서 모든 직사각형의 넓이의 합을 구하시오.',
          answer: String(area),
          explain: [
            '직사각형 넓이의 합 = ' + w + ' × ' + n + ' = ' + area
          ],
          point: '히스토그램 넓이 합 = 계급의 크기 × 도수의 총합'
        });
      }
      if (level === 2) {
        var st = randInt(rng, 4, 15);
        var v1 = st;
        var v2 = st + randInt(rng, 1, 3);
        var v3 = v2 + randInt(rng, 1, 3);
        var v4 = v3 + randInt(rng, 1, 4);
        var v5 = v4 + randInt(rng, 1, 3);
        var v6 = v5 + randInt(rng, 1, 3);
        var sorted = [v1, v2, v3, v4, v5, v6];
        var arr = ensureUnsorted(rng, sorted);
        var med = (v3 + v4) / 2;
        return makeQ({
          unit: '통계', level: 2, hot: 3, type: 'short',
          stem: '다음 6개 자료의 중앙값을 구하시오.<br>[' + arr.join(', ') + ']',
          answer: fmtNum(med),
          explain: [
            '크기순으로 정렬하면 ' + sorted.join(', ') + '이다.',
            '가운데 두 값의 평균 = (' + v3 + ' + ' + v4 + ') ÷ 2 = ' + fmtNum(med)
          ],
          point: '짝수 개 자료의 중앙값 = 가운데 두 값의 평균'
        });
      }
      var width = 10;
      var start = 50;
      var total = pick(rng, [20, 25]);
      var freqs = makeFreqs(rng, total);
      var hideIdx = 3;
      var cutIdx = 2;
      var cutVal = start + cutIdx * width;
      var table = renderFreqTable(start, width, freqs, hideIdx, '점');
      var aVal = freqs[hideIdx];
      var sumAbove = freqs[2] + freqs[3] + freqs[4];
      var pct = (sumAbove * 100) / total;
      return makeQ({
        unit: '통계', level: 3, hot: 3, type: 'short',
        stem: '다음 도수분포표에서 ' + cutVal + '점 이상인 학생은 전체의 몇 %인지 구하시오. (단위 % 포함)' + table,
        answer: pct + '%',
        explain: [
          '1단계: A = ' + total + ' - ' + (total - aVal) + ' = ' + aVal + '명이다.',
          '2단계: ' + cutVal + '점 이상은 ' + freqs[2] + ' + ' + freqs[3] + ' + ' + freqs[4] + ' = ' + sumAbove + '명이므로 (' + sumAbove + '/' + total + ') × 100 = ' + pct + '%이다.'
        ],
        point: '빈칸 A를 먼저 구한 뒤 조건 범위의 백분율을 계산한다.'
      });
    }
  };

  // ====================================================================
  // 7. 부정형 개념·성질 판별 생성기 ("옳지 않은 것은?" / "알맞지 않은 것은?")
  // ====================================================================

  var CIRCLED_MATH = ['①', '②', '③', '④', '⑤'];

  function makeNegFromCards(rng, unit, level, hot, stems, cards, falsePoolIndices, point) {
    var poolIdxs = (Array.isArray(falsePoolIndices) && falsePoolIndices.length > 0)
      ? falsePoolIndices
      : cards.map(function (_, idx) { return idx; });
    var falseIdx = pick(rng, poolIdxs);
    var falseCard = cards[falseIdx];

    var otherIdxs = [];
    for (var i = 0; i < cards.length; i++) {
      if (i !== falseIdx) otherIdxs.push(i);
    }
    otherIdxs = shuffle(rng, otherIdxs);

    var trueTexts = [];
    var seen = {};
    seen[falseCard.f.text] = true;
    for (var j = 0; j < otherIdxs.length && trueTexts.length < 4; j++) {
      var tt = cards[otherIdxs[j]].t;
      if (tt && !seen[tt]) {
        seen[tt] = true;
        trueTexts.push(tt);
      }
    }

    var items = [{ text: falseCard.f.text, isFalse: true }].concat(
      trueTexts.map(function (t) { return { text: t, isFalse: false }; })
    );
    items = shuffle(rng, items);

    var choices = [];
    var answer = 0;
    for (var ci = 0; ci < items.length; ci++) {
      choices.push(items[ci].text);
      if (items[ci].isFalse) answer = ci;
    }

    var q = makeQ({
      unit: unit,
      level: level,
      hot: hot,
      type: 'mc',
      stem: pick(rng, stems),
      choices: choices,
      answer: answer,
      explain: [
        '틀린 문장: ' + CIRCLED_MATH[answer] + ' ' + falseCard.f.text + ' → 바른 내용: ' + falseCard.f.fix,
        falseCard.f.reason,
        '나머지 4개 선지는 모두 옳은 설명이다.'
      ],
      point: point
    });
    q._negative = true;
    q._falseChoice = falseCard.f.text;
    q._correctedChoice = falseCard.f.fix;
    return q;
  }

  // Gen 28 (Negative): 다면체 개념·성질 옳지 않은 것
  var genPolyhedronNeg = {
    unit: '다면체',
    hot: 3,
    levels: [2, 3],
    type: 'mc',
    negative: true,
    make: function (rng, level) {
      var n1 = pick(rng, [4, 5, 6, 7, 8]);
      var n2 = pick(rng, [4, 5, 6, 7, 8]);
      var n3 = pick(rng, [4, 5, 6, 7]);
      var plat = pick(rng, PLATONIC);
      var wrongDeg = plat.deg === 3 ? 4 : 3;

      var cards = [
        {
          t: '각뿔대의 옆면의 모양은 모두 사다리꼴이다.',
          f: {
            text: '각뿔대의 옆면의 모양은 모두 직사각형이다.',
            fix: '각뿔대의 옆면의 모양은 모두 사다리꼴이다.',
            reason: '각뿔대는 각뿔을 밑면에 평행한 평면으로 잘라 만든 입체도형이므로 옆면은 모두 사다리꼴이다. (직사각형은 각기둥의 옆면이다.)'
          }
        },
        {
          t: n3 + '각뿔대의 면의 개수는 ' + (n3 + 2) + '개이다.',
          f: {
            text: n3 + '각뿔대의 면의 개수는 ' + (n3 + 1) + '개이다.',
            fix: n3 + '각뿔대의 면의 개수는 ' + (n3 + 2) + '개이다.',
            reason: 'n각뿔대는 두 밑면과 n개의 옆면으로 이루어져 면의 개수가 n + 2개이다. (n + 1개는 각뿔의 면의 개수이다.)'
          }
        },
        {
          t: '정다면체는 정사면체, 정육면체, 정팔면체, 정십이면체, 정이십면체의 5가지뿐이다.',
          f: {
            text: '정다면체는 면의 모양이 정육각형인 정다면체를 포함하여 6가지이다.',
            fix: '정다면체는 정사면체, 정육면체, 정팔면체, 정십이면체, 정이십면체의 5가지뿐이다.',
            reason: '정육각형의 한 내각은 120°이므로 한 꼭짓점에 3개만 모여도 360°가 되어 입체도형을 만들 수 없다.'
          }
        },
        {
          t: n1 + '각기둥의 모서리의 개수는 ' + (3 * n1) + '개이다.',
          f: {
            text: n1 + '각기둥의 모서리의 개수는 ' + (2 * n1) + '개이다.',
            fix: n1 + '각기둥의 모서리의 개수는 ' + (3 * n1) + '개이다.',
            reason: 'n각기둥의 모서리는 위 밑면 n개, 아래 밑면 n개, 옆 모서리 n개로 총 3n개이다. (2n개는 각뿔의 모서리 개수이다.)'
          }
        },
        {
          t: n2 + '각뿔의 꼭짓점의 개수는 ' + (n2 + 1) + '개이다.',
          f: {
            text: n2 + '각뿔의 꼭짓점의 개수는 ' + (2 * n2) + '개이다.',
            fix: n2 + '각뿔의 꼭짓점의 개수는 ' + (n2 + 1) + '개이다.',
            reason: 'n각뿔의 꼭짓점은 밑면의 n개와 각뿔의 꼭짓점 1개를 합하여 n + 1개이다. (2n개는 각기둥·각뿔대의 꼭짓점 개수이다.)'
          }
        },
        {
          t: plat.name + '의 면의 모양은 ' + plat.face + '이고, 한 꼭짓점에 모이는 면의 개수는 ' + plat.deg + '개이다.',
          f: {
            text: plat.name + '의 면의 모양은 ' + plat.face + '이고, 한 꼭짓점에 모이는 면의 개수는 ' + wrongDeg + '개이다.',
            fix: plat.name + '의 면의 모양은 ' + plat.face + '이고, 한 꼭짓점에 모이는 면의 개수는 ' + plat.deg + '개이다.',
            reason: plat.name + '는 면의 모양이 ' + plat.face + '이고 한 꼭짓점에 ' + plat.deg + '개의 면이 모인다.'
          }
        },
        {
          t: '각뿔대의 두 밑면은 서로 평행하지만 합동은 아니다.',
          f: {
            text: '각뿔대의 두 밑면은 서로 평행하고 합동이다.',
            fix: '각뿔대의 두 밑면은 서로 평행하지만 합동은 아니다.',
            reason: '두 밑면이 서로 평행하고 합동인 다면체는 각기둥이며, 각뿔대는 두 밑면의 크기가 달라 합동이 아니다.'
          }
        }
      ];

      var stems = [
        '다음 중 다면체에 대한 설명으로 옳지 <u><b>않은</b></u> 것은?',
        '다음 중 다면체에 대한 설명으로 알맞지 <u><b>않은</b></u> 것은?',
        '다면체의 성질에 대한 다음 설명 중 옳지 <u><b>않은</b></u> 것은?'
      ];
      var falsePool = level === 1 ? [0, 1, 2, 3, 4] : (level === 3 ? [2, 5, 6] : [0, 1, 2, 3, 4, 5, 6]);
      return makeNegFromCards(
        rng, '다면체', level, 3, stems, cards, falsePool,
        '각기둥·각뿔·각뿔대의 면·모서리·꼭짓점 수와 정다면체 5가지 성질을 정확히 구분한다.'
      );
    }
  };

  // Gen 29 (Negative): 회전체와 단면 모양 옳지 않은 것
  var genRevNeg = {
    unit: '회전체',
    hot: 3,
    levels: [2, 3],
    type: 'mc',
    negative: true,
    make: function (rng, level) {
      var r = randInt(rng, 3, 7);
      var h = randInt(rng, 5, 10);

      var cards = [
        {
          t: '원기둥을 회전축을 포함하는 평면으로 자른 단면은 직사각형이다.',
          f: {
            text: '원기둥을 회전축을 포함하는 평면으로 자른 단면은 이등변삼각형이다.',
            fix: '원기둥을 회전축을 포함하는 평면으로 자른 단면은 직사각형이다.',
            reason: '원기둥의 회전축 포함 단면은 직사각형이고, 이등변삼각형은 원뿔의 회전축 포함 단면이다.'
          }
        },
        {
          t: '원뿔을 회전축을 포함하는 평면으로 자른 단면은 이등변삼각형이다.',
          f: {
            text: '원뿔을 회전축을 포함하는 평면으로 자른 단면은 등변사다리꼴이다.',
            fix: '원뿔을 회전축을 포함하는 평면으로 자른 단면은 이등변삼각형이다.',
            reason: '원뿔의 회전축 포함 단면은 이등변삼각형이고, 등변사다리꼴은 원뿔대의 회전축 포함 단면이다.'
          }
        },
        {
          t: '원뿔대를 회전축을 포함하는 평면으로 자른 단면은 등변사다리꼴이다.',
          f: {
            text: '원뿔대를 회전축을 포함하는 평면으로 자른 단면은 직사각형이다.',
            fix: '원뿔대를 회전축을 포함하는 평면으로 자른 단면은 등변사다리꼴이다.',
            reason: '원뿔대의 두 밑면은 반지름이 다르므로 회전축을 포함하는 평면으로 자른 단면은 등변사다리꼴이다.'
          }
        },
        {
          t: '구를 어떤 평면으로 자르더라도 그 단면의 모양은 항상 원이다.',
          f: {
            text: '구를 회전축을 포함하는 평면으로 자른 단면은 직사각형이다.',
            fix: '구를 어떤 평면으로 자르더라도 그 단면의 모양은 항상 원이다.',
            reason: '구는 어느 방향의 평면으로 잘라도 단면이 항상 원이며, 중심을 지날 때 가장 큰 원이 된다.'
          }
        },
        {
          t: '모든 회전체를 회전축에 수직인 평면으로 자른 단면의 경계는 항상 원이다.',
          f: {
            text: '회전체를 회전축에 수직인 평면으로 자른 단면은 회전체의 종류에 따라 삼각형이나 사각형이 된다.',
            fix: '모든 회전체를 회전축에 수직인 평면으로 자른 단면의 경계는 항상 원이다.',
            reason: '회전체는 평면도형을 1회전 시켜 만들므로 회전축에 수직인 평면으로 자르면 항상 원 모양의 단면이 생긴다.'
          }
        },
        {
          t: '회전체를 회전축을 포함하는 평면으로 자른 단면은 모두 합동이며 회전축에 대하여 선대칭도형이다.',
          f: {
            text: '회전체를 회전축을 포함하는 평면으로 자른 단면은 자르는 방향에 따라 서로 합동이 아닐 수도 있다.',
            fix: '회전체를 회전축을 포함하는 평면으로 자른 단면은 모두 합동이며 회전축에 대하여 선대칭도형이다.',
            reason: '회전체는 회전축 둘레로 대칭이므로 회전축을 포함하는 어느 평면으로 잘라도 단면은 모두 합동인 선대칭도형이다.'
          }
        },
        {
          t: '밑면의 반지름이 ' + r + ' cm이고 높이가 ' + h + ' cm인 원기둥을 회전축을 포함하는 평면으로 자른 단면의 넓이는 ' + (2 * r * h) + ' cm²이다.',
          f: {
            text: '밑면의 반지름이 ' + r + ' cm이고 높이가 ' + h + ' cm인 원기둥을 회전축을 포함하는 평면으로 자른 단면의 넓이는 ' + (r * h) + ' cm²이다.',
            fix: '단면은 가로가 지름(' + (2 * r) + ' cm), 세로가 ' + h + ' cm인 직사각형이므로 넓이는 ' + (2 * r * h) + ' cm²이다.',
            reason: '원기둥의 회전축 포함 단면의 가로 길이는 반지름 r이 아니라 지름 2r이므로 넓이는 2r × h = ' + (2 * r * h) + ' cm²이다.'
          }
        }
      ];

      var stems = [
        '다음 중 회전체와 단면 모양에 대한 설명으로 옳지 <u><b>않은</b></u> 것은?',
        '다음 중 회전체의 성질과 단면에 대한 설명으로 알맞지 <u><b>않은</b></u> 것은?',
        '회전체와 그 단면을 설명한 내용으로 옳지 <u><b>않은</b></u> 것은?'
      ];
      var falsePool = level === 1 ? [0, 1, 2, 3, 4] : (level === 3 ? [4, 5, 6] : [0, 1, 2, 3, 4, 5, 6]);
      return makeNegFromCards(
        rng, '회전체', level, 3, stems, cards, falsePool,
        '회전축에 수직인 단면은 항상 원! 회전축 포함 단면: 원기둥(직사각형)·원뿔(이등변삼각형)·원뿔대(등변사다리꼴)·구(원).'
      );
    }
  };

  // Gen 30 (Negative): 통계(대푯값·자료의 정리) 옳지 않은 것 (상대도수 제외)
  var genStatsNeg = {
    unit: '통계',
    hot: 3,
    levels: [2, 3],
    type: 'mc',
    negative: true,
    make: function (rng, level) {
      var m = randInt(rng, 8, 16);
      var w = pick(rng, [5, 10]);
      var n = pick(rng, [20, 25, 30, 40]);
      var histArea = w * n;

      var cards = [
        {
          t: '자료에 매우 크거나 매우 작은 극단적인 값이 있을 때는 평균보다 중앙값이 대푯값으로 더 적절하다.',
          f: {
            text: '자료에 매우 크거나 매우 작은 극단적인 값이 있을 때는 중앙값보다 평균이 대푯값으로 더 적절하다.',
            fix: '자료에 매우 크거나 매우 작은 극단적인 값이 있을 때는 평균보다 중앙값이 대푯값으로 더 적절하다.',
            reason: '평균은 극단적인 값의 영향을 크게 받지만, 중앙값은 크기순으로 가운데 위치한 값이므로 극단적인 값의 영향을 덜 받는다.'
          }
        },
        {
          t: '최빈값은 자료에 따라 두 개 이상 존재할 수도 있고, 모든 변량의 도수가 같으면 없을 수도 있다.',
          f: {
            text: '모든 자료에는 최빈값이 반드시 하나만 존재한다.',
            fix: '최빈값은 자료에 따라 두 개 이상 존재할 수도 있고, 모든 변량의 도수가 같으면 없을 수도 있다.',
            reason: '가장 많이 나타나는 값이 여러 개이면 최빈값이 여러 개이고, 모든 값이 같은 횟수로 나타나면 최빈값이 없다.'
          }
        },
        {
          t: '자료의 개수가 짝수일 때 중앙값은 크기순으로 나열했을 때 한가운데 있는 두 값의 평균이다.',
          f: {
            text: '자료의 개수가 짝수일 때 중앙값은 크기순으로 나열했을 때 한가운데 있는 두 값의 합이다.',
            fix: '자료의 개수가 짝수일 때 중앙값은 크기순으로 나열했을 때 한가운데 있는 두 값의 평균이다.',
            reason: '자료가 짝수 개이면 크기순으로 정렬한 뒤 가운데 두 값을 더하여 2로 나눈 평균을 중앙값으로 구한다.'
          }
        },
        {
          t: '자료 ' + (m - 3) + ', ' + (m - 1) + ', ' + m + ', ' + (m + 1) + ', ' + (m + 3) + '의 평균은 ' + m + '이다.',
          f: {
            text: '자료 ' + (m - 3) + ', ' + (m - 1) + ', ' + m + ', ' + (m + 1) + ', ' + (m + 3) + '의 평균은 ' + (m + 2) + '이다.',
            fix: '다섯 자료의 합은 ' + (5 * m) + '이므로 평균은 ' + (5 * m) + ' ÷ 5 = ' + m + '이다.',
            reason: '평균은 모든 변량의 합을 자료의 개수로 나눈 값이므로 ' + (5 * m) + ' ÷ 5 = ' + m + '이다.'
          }
        },
        {
          t: '자료의 개수가 짝수인 경우, 중앙값은 원래 자료에 들어 있지 않은 값이 될 수도 있다.',
          f: {
            text: '중앙값은 항상 원래 자료에 포함된 값 중 하나가 된다.',
            fix: '자료의 개수가 짝수인 경우, 중앙값은 원래 자료에 들어 있지 않은 값이 될 수도 있다.',
            reason: '예를 들어 자료 2, 4, 6, 8의 중앙값은 (4 + 6) ÷ 2 = 5로, 원래 자료에 포함되지 않은 값이다.'
          }
        },
        {
          t: '줄기와 잎 그림은 자료의 분포 상태를 한눈에 알 수 있으면서도 원래의 변량을 정확히 알 수 있다.',
          f: {
            text: '줄기와 잎 그림에서는 각 변량의 정확한 값을 알 수 없고 계급의 범위만 알 수 있다.',
            fix: '줄기와 잎 그림은 줄기와 잎을 합쳐 원래 변량의 정확한 값을 모두 알 수 있다.',
            reason: '정확한 변량 대신 계급의 구간만 남는 것은 도수분포표와 히스토그램이며, 줄기와 잎 그림은 원래 값을 그대로 보존한다.'
          }
        },
        {
          t: '계급의 크기가 ' + w + '이고 도수의 총합이 ' + n + '인 히스토그램에서 모든 직사각형의 넓이의 합은 ' + histArea + '이다.',
          f: {
            text: '계급의 크기가 ' + w + '이고 도수의 총합이 ' + n + '인 히스토그램에서 모든 직사각형의 넓이의 합은 ' + (w + n) + '이다.',
            fix: '모든 직사각형의 넓이의 합은 (계급의 크기) × (도수의 총합) = ' + w + ' × ' + n + ' = ' + histArea + '이다.',
            reason: '히스토그램에서 모든 직사각형의 넓이의 합은 계급의 크기와 도수의 총합의 곱(' + w + ' × ' + n + ' = ' + histArea + ')이다.'
          }
        }
      ];

      var stems = [
        '다음 중 대푯값과 자료의 정리에 대한 설명으로 옳지 <u><b>않은</b></u> 것은?',
        '다음 중 대푯값과 그래프에 대한 설명으로 알맞지 <u><b>않은</b></u> 것은?',
        '통계(대푯값·도수분포)에 대한 다음 설명 중 옳지 <u><b>않은</b></u> 것은?'
      ];
      var falsePool = level === 1 ? [0, 1, 2, 3, 5] : (level === 3 ? [0, 1, 4, 6] : [0, 1, 2, 3, 4, 5, 6]);
      return makeNegFromCards(
        rng, '통계', level, 3, stems, cards, falsePool,
        '대푯값(평균·중앙값·최빈값)의 성질과 줄기와 잎 그림·히스토그램의 특징을 정확히 구분한다.'
      );
    }
  };

  // Gen 31 (Negative): 다각형과 원·부채꼴 옳지 않은 것
  var genPolygonCircleNeg = {
    unit: '다각형',
    hot: 3,
    levels: [2, 3],
    type: 'mc',
    negative: true,
    make: function (rng, level) {
      var n = randInt(rng, 5, 10);
      var m = randInt(rng, 5, 9);
      var k = randInt(rng, 5, 8);
      var diag = (k * (k - 3)) / 2;
      var p = pick(rng, [5, 6, 9, 10, 12]);
      var extP = 360 / p;
      var r = pick(rng, [4, 6, 8, 10]);
      var l = pick(rng, [3, 5, 7]);
      var secArea = (r * l) / 2;

      var cards = [
        {
          t: n + '각형의 외각의 크기의 합은 항상 360°이다.',
          f: {
            text: n + '각형의 외각의 크기의 합은 ' + (180 * (n - 2)) + '°이다.',
            fix: '모든 다각형의 외각의 크기의 합은 변의 수에 관계없이 항상 360°이다.',
            reason: '180° × (n - 2)는 내각의 크기의 합이며, 모든 다각형의 외각의 크기의 합은 항상 360°이다.'
          }
        },
        {
          t: m + '각형의 내각의 크기의 합은 ' + (180 * (m - 2)) + '°이다.',
          f: {
            text: m + '각형의 내각의 크기의 합은 ' + (180 * m) + '°이다.',
            fix: m + '각형의 내각의 크기의 합은 180° × (' + m + ' - 2) = ' + (180 * (m - 2)) + '°이다.',
            reason: 'n각형은 한 꼭짓점에서 그은 대각선에 의해 (n - 2)개의 삼각형으로 나누어지므로 내각의 합은 180° × (n - 2)이다.'
          }
        },
        {
          t: k + '각형의 대각선의 총 개수는 ' + diag + '개이다.',
          f: {
            text: k + '각형의 대각선의 총 개수는 ' + (k * (k - 3)) + '개이다.',
            fix: k + '각형의 대각선의 총 개수는 ' + k + ' × (' + k + ' - 3) ÷ 2 = ' + diag + '개이다.',
            reason: '각 대각선을 양 끝 꼭짓점에서 두 번 세게 되므로 n(n - 3)을 반드시 2로 나누어야 한다.'
          }
        },
        {
          t: '정' + p + '각형의 한 외각의 크기는 ' + extP + '°이다.',
          f: {
            text: '정' + p + '각형의 한 외각의 크기는 ' + (180 / p) + '°이다.',
            fix: '정' + p + '각형의 한 외각의 크기는 360° ÷ ' + p + ' = ' + extP + '°이다.',
            reason: '외각의 크기의 합은 360°이므로 정n각형의 한 외각의 크기는 360° ÷ n이다.'
          }
        },
        {
          t: '삼각형의 한 외각의 크기는 그와 이웃하지 않는 두 내각의 크기의 합과 같다.',
          f: {
            text: '삼각형의 한 외각의 크기는 그와 이웃하는 내각의 크기와 항상 같다.',
            fix: '삼각형의 한 외각의 크기는 그와 이웃하지 않는 두 내각의 크기의 합과 같다.',
            reason: '이웃하는 내각과 외각의 합은 180°이며, 외각의 크기는 이웃하지 않는 두 내각의 합과 같다.'
          }
        },
        {
          t: '한 원에서 부채꼴의 호의 길이와 넓이는 중심각의 크기에 정비례하지만, 현의 길이는 중심각의 크기에 정비례하지 않는다.',
          f: {
            text: '한 원에서 현의 길이는 중심각의 크기에 정비례한다.',
            fix: '한 원에서 호의 길이와 부채꼴의 넓이는 중심각의 크기에 정비례하지만, 현의 길이는 정비례하지 않는다.',
            reason: '중심각이 2배가 되어도 현의 길이는 2배보다 작으므로 현의 길이는 중심각의 크기에 정비례하지 않는다.'
          }
        },
        {
          t: '반지름의 길이가 ' + r + ' cm이고 호의 길이가 ' + l + 'π cm인 부채꼴의 넓이는 ' + secArea + 'π cm²이다.',
          f: {
            text: '반지름의 길이가 ' + r + ' cm이고 호의 길이가 ' + l + 'π cm인 부채꼴의 넓이는 ' + (r * l) + 'π cm²이다.',
            fix: '부채꼴의 넓이는 ½ × r × l = ½ × ' + r + ' × ' + l + 'π = ' + secArea + 'π cm²이다.',
            reason: '부채꼴의 넓이 공식 S = ½rl에서 ½을 빠뜨리면 안 된다.'
          }
        }
      ];

      var stems = [
        '다음 중 다각형과 원·부채꼴에 대한 설명으로 옳지 <u><b>않은</b></u> 것은?',
        '평면도형(다각형·부채꼴)에 대한 설명으로 알맞지 <u><b>않은</b></u> 것은?',
        '다음 다각형과 부채꼴의 성질 중 옳지 <u><b>않은</b></u> 것을 고르시오.'
      ];
      var falsePool = level === 1 ? [0, 1, 2, 3, 4] : (level === 3 ? [2, 5, 6] : [0, 1, 2, 3, 4, 5, 6]);
      return makeNegFromCards(
        rng, '다각형', level, 3, stems, cards, falsePool,
        '다각형 외각 합은 항상 360°, 한 원에서 현의 길이는 중심각에 정비례하지 않는다!'
      );
    }
  };

  // Gen 32 (Negative): 입체도형의 겉넓이와 부피 옳지 않은 것
  var genSolidSVNeg = {
    unit: '입체도형의 겉넓이와 부피',
    hot: 3,
    levels: [2, 3],
    type: 'mc',
    negative: true,
    make: function (rng, level) {
      var r1 = randInt(rng, 2, 6);
      var r2 = randInt(rng, 2, 6);
      var r3 = pick(rng, [3, 6]);
      var vSph = (4 * r3 * r3 * r3) / 3;
      var rc = randInt(rng, 2, 5);
      var lc = rc + randInt(rng, 2, 5);
      var cSurf = rc * rc + rc * lc;

      var cards = [
        {
          t: '밑면이 합동이고 높이가 같은 각뿔의 부피는 각기둥 부피의 ⅓이다.',
          f: {
            text: '밑면이 합동이고 높이가 같은 각뿔의 부피는 각기둥 부피의 ½이다.',
            fix: '밑면이 합동이고 높이가 같은 각뿔의 부피는 각기둥 부피의 ⅓이다.',
            reason: '모든 뿔의 부피는 밑넓이와 높이가 같은 기둥 부피의 ⅓이다.'
          }
        },
        {
          t: '원기둥에 꼭 맞게 들어가는 원뿔, 구, 원기둥의 부피의 비는 1 : 2 : 3이다.',
          f: {
            text: '원기둥에 꼭 맞게 들어가는 원뿔, 구, 원기둥의 부피의 비는 1 : 2 : 4이다.',
            fix: '원기둥에 꼭 맞게 들어가는 원뿔, 구, 원기둥의 부피의 비는 1 : 2 : 3이다.',
            reason: '밑면의 반지름이 r이고 높이가 2r일 때 원뿔 ⅔πr³, 구 4/3πr³, 원기둥 2πr³이므로 부피비는 1 : 2 : 3이다.'
          }
        },
        {
          t: '반지름의 길이가 ' + r1 + ' cm인 구의 겉넓이는 ' + (4 * r1 * r1) + 'π cm²이다.',
          f: {
            text: '반지름의 길이가 ' + r1 + ' cm인 구의 겉넓이는 ' + (2 * r1 * r1) + 'π cm²이다.',
            fix: '구의 겉넓이는 4πr² = 4π × ' + r1 + '² = ' + (4 * r1 * r1) + 'π cm²이다.',
            reason: '구의 겉넓이는 반지름이 같은 원의 넓이(πr²)의 4배인 4πr²이다.'
          }
        },
        {
          t: '반지름의 길이가 ' + r2 + ' cm인 구를 정확히 반으로 자른 반구의 겉넓이는 ' + (3 * r2 * r2) + 'π cm²이다.',
          f: {
            text: '반지름의 길이가 ' + r2 + ' cm인 구를 정확히 반으로 자른 반구의 겉넓이는 ' + (2 * r2 * r2) + 'π cm²이다.',
            fix: '반구의 겉넓이는 곡면(2πr²)과 단면 원(πr²)을 합한 3πr² = ' + (3 * r2 * r2) + 'π cm²이다.',
            reason: '반구의 겉넓이를 구할 때는 곡면 2πr²에 잘린 단면 원의 넓이 πr²을 반드시 더해야 한다.'
          }
        },
        {
          t: '반지름의 길이가 ' + r3 + ' cm인 구의 부피는 ' + vSph + 'π cm³이다.',
          f: {
            text: '반지름의 길이가 ' + r3 + ' cm인 구의 부피는 ' + (4 * r3 * r3 * r3) + 'π cm³이다.',
            fix: '구의 부피는 4/3πr³ = 4/3 × π × ' + r3 + '³ = ' + vSph + 'π cm³이다.',
            reason: '구의 부피 공식은 4πr³이 아니라 4/3πr³이다.'
          }
        },
        {
          t: '원기둥의 겉넓이는 두 밑면의 넓이의 합(2πr²)에 옆넓이(2πrh)를 더하여 구한다.',
          f: {
            text: '원기둥의 겉넓이는 밑면 하나의 넓이(πr²)에 옆넓이(2πrh)를 더하여 구한다.',
            fix: '원기둥의 겉넓이는 두 밑면의 넓이의 합(2πr²)에 옆넓이(2πrh)를 더하여 구한다.',
            reason: '원기둥은 합동인 밑면이 위아래로 2개 있으므로 밑넓이를 반드시 2배 해야 한다.'
          }
        },
        {
          t: '밑면의 반지름이 ' + rc + ' cm이고 모선의 길이가 ' + lc + ' cm인 원뿔의 겉넓이는 ' + cSurf + 'π cm²이다.',
          f: {
            text: '밑면의 반지름이 ' + rc + ' cm이고 모선의 길이가 ' + lc + ' cm인 원뿔의 겉넓이는 ' + (rc * lc) + 'π cm²이다.',
            fix: '원뿔의 겉넓이는 πr² + πrl = ' + (rc * rc) + 'π + ' + (rc * lc) + 'π = ' + cSurf + 'π cm²이다.',
            reason: 'πrl은 원뿔의 옆넓이일 뿐이므로 밑면의 넓이 πr²을 반드시 더해야 겉넓이가 된다.'
          }
        }
      ];

      var stems = [
        '다음 중 입체도형의 겉넓이와 부피에 대한 설명으로 옳지 <u><b>않은</b></u> 것은?',
        '입체도형의 겉넓이와 부피에 대한 설명으로 알맞지 <u><b>않은</b></u> 것은?',
        '다음 입체도형의 겉넓이·부피 공식과 성질 중 옳지 <u><b>않은</b></u> 것은?'
      ];
      var falsePool = level === 1 ? [0, 1, 2, 5] : (level === 3 ? [3, 4, 6] : [0, 1, 2, 3, 4, 5, 6]);
      return makeNegFromCards(
        rng, '입체도형의 겉넓이와 부피', level, 3, stems, cards, falsePool,
        '반구 겉넓이 3πr², 원뿔 겉넓이 πr² + πrl, 원뿔:구:원기둥 부피비 1:2:3을 정확히 기억한다.'
      );
    }
  };

  EXAM.register('math', [
    // 다각형
    genPolyInteriorSum,
    genRegularPolyAngle,
    genPolyDiagonals,
    genTriExterior,
    genPolyShort,
    // 원과 부채꼴
    genSectorArc,
    genSectorArea,
    genSectorHalfRL,
    genCentralProportion,
    genSectorShort,
    // 다면체
    genPolyhedronCounts,
    genPlatonic,
    genPolyhedronShort,
    // 회전체
    genRevCrossSection,
    genRevIdentify,
    // 입체도형의 겉넓이와 부피
    genPrismSV,
    genCylinderSV,
    genPyramidSV,
    genConeSV,
    genSphereSV,
    genVolumeRatio123,
    genSolidShort,
    // 통계 (상대도수 제외)
    genCentralTendency,
    genStemAndLeaf,
    genFreqTable,
    genHistogramArea,
    genStatsShort,
    // 부정형 개념·성질 판별
    genPolyhedronNeg,
    genRevNeg,
    genStatsNeg,
    genPolygonCircleNeg,
    genSolidSVNeg
  ]);
})();
