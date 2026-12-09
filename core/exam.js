(function (root) {
  'use strict';

  var SUBJECTS = {
    korean: {
      name: '국어',
      units: ['매체 비교', '매체 자료 수용과 표현', '토의로 문제 해결하기']
    },
    english: {
      name: '영어',
      units: ['Lesson 7. Save Earth, Save us', 'Lesson 8. Dive into Stories', '핵심 문법']
    },
    math: {
      name: '수학',
      units: ['다각형', '원과 부채꼴', '다면체', '회전체', '입체도형의 겉넓이와 부피', '통계']
    },
    science: {
      name: '과학',
      units: ['마찰력', '힘의 작용과 운동 상태 변화', '태양계']
    },
    social: {
      name: '사회',
      units: ['다양한 문화의 이해', '정치과정과 정치 주체', '재판의 의미와 공정한 재판']
    },
    moral: {
      name: '도덕',
      units: ['가정과 우정', '가상공간 윤리', '인권의 보편성', '문화와 종교의 공존']
    },
    techhome: {
      name: '기술·가정',
      units: ['청소년의 의식주 생활과 건강', '재료와 제품 설계 및 제작']
    }
  };

  var _generators = {};
  var _factsBySubject = {};
  var _factCounter = 0;

  var DIFF_WEIGHTS = {
    easy: [50, 40, 10],
    normal: [30, 50, 20],
    hard: [10, 40, 50]
  };

  var CIRCLED = ['①', '②', '③', '④', '⑤'];

  function normalizeSeed(seed) {
    if (seed === undefined || seed === null || seed === '') {
      return (Math.floor(Math.random() * 900000) + 100000) >>> 0;
    }
    if (typeof seed === 'number' && isFinite(seed)) {
      return (Math.floor(seed) >>> 0);
    }
    var str = String(seed).trim();
    if (/^-?\d+$/.test(str)) {
      return (parseInt(str, 10) >>> 0);
    }
    var h = 2166136261 >>> 0;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function rng(seed) {
    var a = normalizeSeed(seed);
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(rand, arr) {
    var out = arr.slice();
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function clampLevel(lvl) {
    var n = Number(lvl);
    if (n === 1 || n === 2 || n === 3) return n;
    if (n < 1) return 1;
    if (n > 3) return 3;
    return 2;
  }

  function clampHot(hot) {
    var n = Number(hot);
    if (n === 1 || n === 2 || n === 3) return n;
    if (n < 1) return 1;
    if (n > 3) return 3;
    return 1;
  }

  function formatPoint(hot) {
    return '빈출 ' + '★'.repeat(clampHot(hot));
  }

  // 빈칸 뒤 '(이)라', '을(를)' 같은 병기 조사를 받침에 맞게 하나로 고른다. 한글로 끝나지 않으면 병기 그대로 둔다.
  var JOSA = { '(이)라': ['이라', '라'], '을(를)': ['을', '를'], '이(가)': ['이', '가'], '은(는)': ['은', '는'], '와(과)': ['과', '와'], '(으)로': ['으로', '로'] };
  function pickJosa(ch, p) {
    var c = ch.charCodeAt(0);
    if (!(c >= 0xAC00 && c <= 0xD7A3)) return p;
    var jong = (c - 0xAC00) % 28;
    var batchim = p === '(으)로' ? jong !== 0 && jong !== 8 : jong !== 0;
    return JOSA[p][batchim ? 0 : 1];
  }
  var JOSA_RE = /([가-힣])(\(이\)라|을\(를\)|이\(가\)|은\(는\)|와\(과\)|\(으\)로)/g;
  function fixJosa(s) {
    return typeof s === 'string' ? s.replace(JOSA_RE, function (_, ch, p) { return ch + pickJosa(ch, p); }) : s;
  }
  function fixQuestionJosa(q) {
    if (!q) return q;
    q.stem = fixJosa(q.stem);
    if (Array.isArray(q.choices)) q.choices = q.choices.map(fixJosa);
    if (Array.isArray(q.explain)) q.explain = q.explain.map(fixJosa);
    if (typeof q.answer === 'string') q.answer = fixJosa(q.answer);
    q.point = fixJosa(q.point);
    return q;
  }
  function fillBlank(template, text) {
    return fixJosa(String(template).replace(/\{\}/g, String(text)));
  }

  function hasBlank(template) {
    return String(template).indexOf('{}') !== -1;
  }

  function register(subjectKey, gens) {
    if (!subjectKey || !Array.isArray(gens)) return [];
    if (!_generators[subjectKey]) {
      _generators[subjectKey] = [];
    }
    if (!SUBJECTS[subjectKey]) {
      SUBJECTS[subjectKey] = { name: subjectKey, units: [] };
    }
    for (var i = 0; i < gens.length; i++) {
      var g = gens[i];
      if (!g || typeof g.make !== 'function') continue;
      var rawMake = g.make;
      g.make = (function (fn) { return function (rng, level) { return fixQuestionJosa(fn.call(this, rng, level)); }; })(rawMake);
      _generators[subjectKey].push(g);
    }
    return _generators[subjectKey];
  }

  function getGenerators(subjectKey) {
    return (_generators[subjectKey] || []).slice();
  }

  function getRegisteredSubjects() {
    var keys = Object.keys(SUBJECTS);
    var out = [];
    var seen = {};
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (_generators[k] && _generators[k].length > 0) {
        out.push(k);
        seen[k] = true;
      }
    }
    var extra = Object.keys(_generators);
    for (var j = 0; j < extra.length; j++) {
      var ek = extra[j];
      if (!seen[ek] && _generators[ek] && _generators[ek].length > 0) {
        out.push(ek);
      }
    }
    return out;
  }

  function findFactByAnswer(pool, answerText, excludeFact) {
    for (var i = 0; i < pool.length; i++) {
      var f = pool[i];
      if (f !== excludeFact && f.a === answerText && f.why) {
        return f;
      }
    }
    return null;
  }

  function factBank(subjectKey, facts) {
    if (!subjectKey || !Array.isArray(facts) || facts.length === 0) return [];
    if (!_factsBySubject[subjectKey]) {
      _factsBySubject[subjectKey] = [];
    }

    var normalized = [];
    for (var i = 0; i < facts.length; i++) {
      var raw = facts[i];
      if (!raw || !raw.q || raw.a === undefined || raw.a === null) continue;
      var ansStr = String(raw.a).trim();
      if (!ansStr) continue;
      var wrongArr = Array.isArray(raw.wrong)
        ? raw.wrong
            .map(function (w) { return w === undefined || w === null ? '' : String(w).trim(); })
            .filter(function (w) { return w.length > 0 && w !== ansStr; })
        : [];
      // Deduplicate wrongArr
      var wrongUniq = [];
      var wSeen = {};
      for (var wi = 0; wi < wrongArr.length; wi++) {
        if (!wSeen[wrongArr[wi]]) {
          wSeen[wrongArr[wi]] = true;
          wrongUniq.push(wrongArr[wi]);
        }
      }
      var item = {
        _id: subjectKey + '#fact#' + (++_factCounter),
        unit: raw.unit ? String(raw.unit) : '핵심 개념',
        hot: clampHot(raw.hot),
        level: clampLevel(raw.level),
        q: String(raw.q).trim(),
        a: ansStr,
        wrong: wrongUniq,
        why: raw.why ? String(raw.why).trim() : ('정답은 ' + ansStr + '이다.'),
        page: raw.page || null,
        teacher: Boolean(raw.teacher)
      };
      normalized.push(item);
      _factsBySubject[subjectKey].push(item);
    }

    var subjectPool = _factsBySubject[subjectKey];
    var gens = [];

    for (var idx = 0; idx < normalized.length; idx++) {
      var genStart = gens.length;
      (function (fact, factIdx) {
        var point = formatPoint(fact.hot);

        // (a) 빈칸 객관식 5지선다
        gens.push({
          unit: fact.unit,
          hot: fact.hot,
          levels: [fact.level],
          type: 'mc',
          _factId: fact._id,
          make: function (rand, level) {
            var qLevel = clampLevel(level || fact.level);
            var distractors = [];
            var used = {};
            used[fact.a] = true;

            function tryAdd(val) {
              if (distractors.length >= 4) return;
              var s = String(val || '').trim();
              if (!s || used[s]) return;
              used[s] = true;
              distractors.push(s);
            }

            // 1) fact.wrong
            var wShuf = shuffle(rand, fact.wrong);
            for (var i1 = 0; i1 < wShuf.length && distractors.length < 4; i1++) {
              tryAdd(wShuf[i1]);
            }
            // 2) 같은 단원 다른 fact의 a
            if (distractors.length < 4) {
              var sameUnit = shuffle(rand, subjectPool.filter(function (f) {
                return f._id !== fact._id && f.unit === fact.unit;
              }));
              for (var i2 = 0; i2 < sameUnit.length && distractors.length < 4; i2++) {
                tryAdd(sameUnit[i2].a);
              }
            }
            // 3) 같은 과목 다른 fact의 a
            if (distractors.length < 4) {
              var sameSubj = shuffle(rand, subjectPool.filter(function (f) {
                return f._id !== fact._id;
              }));
              for (var i3 = 0; i3 < sameSubj.length && distractors.length < 4; i3++) {
                tryAdd(sameSubj[i3].a);
              }
            }
            // 4) 같은 과목 다른 fact의 wrong
            if (distractors.length < 4) {
              var extraWrong = [];
              for (var i4 = 0; i4 < subjectPool.length; i4++) {
                if (subjectPool[i4]._id === fact._id) continue;
                for (var j4 = 0; j4 < subjectPool[i4].wrong.length; j4++) {
                  extraWrong.push(subjectPool[i4].wrong[j4]);
                }
              }
              extraWrong = shuffle(rand, extraWrong);
              for (var k4 = 0; k4 < extraWrong.length && distractors.length < 4; k4++) {
                tryAdd(extraWrong[k4]);
              }
            }
            // 5) 최후 안전장치
            var fallbackLabels = ['해당 없음', '모두 옳다', '알 수 없다', '조건 부족', '변화 없음'];
            for (var fb = 0; fb < fallbackLabels.length && distractors.length < 4; fb++) {
              tryAdd(fallbackLabels[fb]);
            }

            var choices = shuffle(rand, [fact.a].concat(distractors));
            var answer = choices.indexOf(fact.a);
            var blankStemVariants = [
              '다음 빈칸에 알맞은 것은?',
              '다음 빈칸에 들어갈 말로 옳은 것은?'
            ];
            var stem = hasBlank(fact.q)
              ? blankStemVariants[Math.floor(rand() * blankStemVariants.length)] + '<br>' + fillBlank(fact.q, '(　　　)')
              : fact.q;

            var explain = [fact.why, '정답: ' + CIRCLED[answer] + ' ' + fact.a];
            // 오답 중 하나가 다른 fact의 정답이면 짧은 설명 추가
            for (var d = 0; d < distractors.length; d++) {
              var match = findFactByAnswer(subjectPool, distractors[d], fact);
              if (match) {
                explain.push('오답 참고 — ' + match.a + ': ' + match.why);
                break;
              }
            }

            return {
              subject: subjectKey,
              unit: fact.unit,
              level: qLevel,
              hot: fact.hot,
              type: 'mc',
              stem: stem,
              choices: choices,
              answer: answer,
              explain: explain,
              point: point
            };
          }
        });

        // (b) 서답형 단답
        gens.push({
          unit: fact.unit,
          hot: fact.hot,
          levels: [fact.level],
          type: 'short',
          _factId: fact._id,
          make: function (rand, level) {
            var qLevel = clampLevel(level || fact.level);
            var stem = hasBlank(fact.q)
              ? '다음 빈칸에 알맞은 말을 쓰시오.<br>' + fillBlank(fact.q, '(　　　)')
              : fact.q;

            return {
              subject: subjectKey,
              unit: fact.unit,
              level: qLevel,
              hot: fact.hot,
              type: 'short',
              stem: stem,
              answer: fact.a,
              explain: [fact.why, '정답: ' + fact.a],
              point: point
            };
          }
        });

        // (c) level >= 2: 긍정형 ("옳은 것은?" / "알맞은 것은?")
        if (fact.level >= 2 && hasBlank(fact.q)) {
          var otherCandidatesCount = subjectPool.filter(function (f) {
            return f._id !== fact._id && hasBlank(f.q) && f.wrong.length > 0;
          }).length;

          if (otherCandidatesCount >= 4) {
            var stemVariants = [
              '다음 중 [' + fact.unit + ']에 대한 설명으로 옳은 것은?',
              '다음 중 [' + fact.unit + ']에 대한 설명으로 알맞은 것은?',
              '[' + fact.unit + ']의 내용으로 옳은 것을 고르시오.',
              '[' + fact.unit + ']의 내용으로 알맞은 것을 고르시오.',
              '다음 [' + fact.unit + '] 관련 설명 중 바른 것은?',
              '[' + fact.unit + ']에 대해 올바르게 설명한 것은?'
            ];

            gens.push({
              unit: fact.unit,
              hot: fact.hot,
              levels: [fact.level],
              type: 'mc',
              negative: false,
              _factId: fact._id,
              make: function (rand, level) {
                var qLevel = clampLevel(level || fact.level);
                var correctStmt = fillBlank(fact.q, fact.a);

                // 같은 단원 우선 + 같은 과목 다른 fact에서 틀린 문장 4개 구성
                var sameUnitOthers = shuffle(rand, subjectPool.filter(function (f) {
                  return f._id !== fact._id && f.unit === fact.unit && hasBlank(f.q) && f.wrong.length > 0;
                }));
                var otherUnitOthers = shuffle(rand, subjectPool.filter(function (f) {
                  return f._id !== fact._id && f.unit !== fact.unit && hasBlank(f.q) && f.wrong.length > 0;
                }));
                var orderedOthers = sameUnitOthers.concat(otherUnitOthers);

                var wrongEntries = [];
                var seenStmts = {};
                seenStmts[correctStmt] = true;

                for (var oi = 0; oi < orderedOthers.length && wrongEntries.length < 4; oi++) {
                  var other = orderedOthers[oi];
                  var wList = shuffle(rand, other.wrong);
                  for (var wj = 0; wj < wList.length; wj++) {
                    var fakeStmt = fillBlank(other.q, wList[wj]);
                    if (!seenStmts[fakeStmt]) {
                      seenStmts[fakeStmt] = true;
                      wrongEntries.push({
                        text: fakeStmt,
                        wrongWord: wList[wj],
                        correctWord: other.a
                      });
                      break;
                    }
                  }
                }

                // 부족한 경우(극히 드문 중복 문장 케이스) 안전 보충
                var fbIdx = 1;
                while (wrongEntries.length < 4) {
                  var fbText = fact.unit + '의 핵심 개념과 관련 없는 설명이다. (' + (fbIdx++) + ')';
                  if (!seenStmts[fbText]) {
                    seenStmts[fbText] = true;
                    wrongEntries.push({
                      text: fbText,
                      wrongWord: null,
                      correctWord: null
                    });
                  }
                }

                var items = [{ text: correctStmt, isCorrect: true }].concat(
                  wrongEntries.map(function (e) {
                    return {
                      text: e.text,
                      isCorrect: false,
                      wrongWord: e.wrongWord,
                      correctWord: e.correctWord
                    };
                  })
                );
                items = shuffle(rand, items);

                var choices = [];
                var answer = 0;
                for (var ci = 0; ci < items.length; ci++) {
                  choices.push(items[ci].text);
                  if (items[ci].isCorrect) answer = ci;
                }

                var explain = [
                  fact.why,
                  '정답: ' + CIRCLED[answer] + ' (' + fact.a + ')'
                ];
                for (var ei = 0; ei < items.length; ei++) {
                  if (!items[ei].isCorrect && items[ei].wrongWord && items[ei].correctWord) {
                    explain.push(
                      CIRCLED[ei] + ' 오답: \'' + items[ei].wrongWord + '\'이(가) 아니라 \'' + items[ei].correctWord + '\'이(가) 옳다.'
                    );
                  }
                }

                var stemIdx = (factIdx + Math.floor(rand() * stemVariants.length)) % stemVariants.length;
                return {
                  subject: subjectKey,
                  unit: fact.unit,
                  level: qLevel,
                  hot: fact.hot,
                  type: 'mc',
                  stem: stemVariants[stemIdx],
                  choices: choices,
                  answer: answer,
                  explain: explain,
                  point: point
                };
              }
            });
          }
        }

        // (d) level >= 2: 부정형 ("옳지 않은 것은?" / "알맞지 않은 것은?")
        if (fact.level >= 2 && hasBlank(fact.q) && fact.wrong.length > 0) {
          var otherBlankCount = subjectPool.filter(function (f) {
            return f._id !== fact._id && hasBlank(f.q);
          }).length;

          if (otherBlankCount >= 4) {
            var negStemVariants = [
              '다음 중 [' + fact.unit + ']에 대한 설명으로 옳지 <u><b>않은</b></u> 것은?',
              '다음 중 [' + fact.unit + ']에 대한 설명으로 알맞지 <u><b>않은</b></u> 것은?',
              '[' + fact.unit + ']의 내용으로 옳지 <u><b>않은</b></u> 것을 고르시오.',
              '[' + fact.unit + ']의 내용으로 알맞지 <u><b>않은</b></u> 것을 고르시오.',
              '다음 [' + fact.unit + '] 관련 설명 중 옳지 <u><b>않은</b></u> 것은?',
              '다음 [' + fact.unit + '] 관련 설명 중 알맞지 <u><b>않은</b></u> 것은?'
            ];

            gens.push({
              unit: fact.unit,
              hot: fact.hot,
              levels: [fact.level],
              type: 'mc',
              negative: true,
              _factId: fact._id,
              make: function (rand, level) {
                var qLevel = clampLevel(level || fact.level);
                var trueSelfStmt = fillBlank(fact.q, fact.a);

                function isAnyTrueStmt(stmt) {
                  for (var ai = 0; ai < subjectPool.length; ai++) {
                    var sf = subjectPool[ai];
                    if (hasBlank(sf.q) && fillBlank(sf.q, sf.a) === stmt) return true;
                  }
                  return false;
                }

                // 이 fact의 {}를 wrong 하나로 채운 틀린 문장 1개
                var wCandidates = shuffle(rand, fact.wrong);
                var wrongWord = wCandidates[0];
                var falseStmt = fillBlank(fact.q, wrongWord);
                for (var wi = 0; wi < wCandidates.length; wi++) {
                  var candStmt = fillBlank(fact.q, wCandidates[wi]);
                  if (!isAnyTrueStmt(candStmt)) {
                    wrongWord = wCandidates[wi];
                    falseStmt = candStmt;
                    break;
                  }
                }

                // 같은 단원 우선 + 같은 과목 다른 fact에서 올바른 문장 4개 구성
                var sameUnitTrues = shuffle(rand, subjectPool.filter(function (f) {
                  return f._id !== fact._id && f.unit === fact.unit && hasBlank(f.q);
                }));
                var otherUnitTrues = shuffle(rand, subjectPool.filter(function (f) {
                  return f._id !== fact._id && f.unit !== fact.unit && hasBlank(f.q);
                }));
                var orderedTrues = sameUnitTrues.concat(otherUnitTrues);

                var trueStmts = [];
                var seenNegStmts = {};
                seenNegStmts[falseStmt] = true;

                for (var ti = 0; ti < orderedTrues.length && trueStmts.length < 4; ti++) {
                  var tStmt = fillBlank(orderedTrues[ti].q, orderedTrues[ti].a);
                  if (!seenNegStmts[tStmt]) {
                    seenNegStmts[tStmt] = true;
                    trueStmts.push(tStmt);
                  }
                }

                // 부족한 경우 안전 보충
                var fbNegIdx = 1;
                while (trueStmts.length < 4) {
                  var fbTrueText = fact.unit + '의 핵심 개념은 바르게 이해해야 한다. (' + (fbNegIdx++) + ')';
                  if (!seenNegStmts[fbTrueText]) {
                    seenNegStmts[fbTrueText] = true;
                    trueStmts.push(fbTrueText);
                  }
                }

                var negItems = [{ text: falseStmt, isFalse: true }].concat(
                  trueStmts.map(function (t) {
                    return { text: t, isFalse: false };
                  })
                );
                negItems = shuffle(rand, negItems);

                var negChoices = [];
                var negAnswer = 0;
                for (var nci = 0; nci < negItems.length; nci++) {
                  negChoices.push(negItems[nci].text);
                  if (negItems[nci].isFalse) negAnswer = nci;
                }

                var negExplain = [
                  '틀린 문장: ' + CIRCLED[negAnswer] + ' ' + falseStmt + ' → 바른 내용: ' + trueSelfStmt + ' (' + fact.a + ')',
                  fact.why,
                  '나머지 4개 선지는 모두 옳은 설명이다.'
                ];

                var negStemIdx = (factIdx + Math.floor(rand() * negStemVariants.length)) % negStemVariants.length;
                return {
                  subject: subjectKey,
                  unit: fact.unit,
                  level: qLevel,
                  hot: fact.hot,
                  type: 'mc',
                  stem: negStemVariants[negStemIdx],
                  choices: negChoices,
                  answer: negAnswer,
                  explain: negExplain,
                  point: point,
                  _negative: true,
                  _falseChoice: falseStmt,
                  _correctedChoice: trueSelfStmt
                };
              }
            });
          }
        }
      })(normalized[idx], idx);
      // 학습지 쪽 번호(page)를 이 fact에서 나온 문제에 붙인다 — 기가 페이지가 프린트 순서로 정렬·표시
      if (normalized[idx].page || normalized[idx].teacher) gens.slice(genStart).forEach(function (g) {
        var make = g.make, page = normalized[idx].page, teacher = normalized[idx].teacher;
        if (teacher) g.focus = true;
        g.make = function (rng, level) {
          var q = make(rng, level);
          if (q && page) q.page = page;
          if (q && teacher) q.teacher = true;
          return q;
        };
      });
    }

    register(subjectKey, gens);
    return gens;
  }

  function allocateByWeights(total, weights) {
    var sum = 0;
    for (var i = 0; i < weights.length; i++) sum += weights[i];
    var exact = [];
    var floors = [];
    var used = 0;
    for (var j = 0; j < weights.length; j++) {
      var val = (total * weights[j]) / sum;
      var fl = Math.floor(val);
      exact.push(val - fl);
      floors.push(fl);
      used += fl;
    }
    var rem = total - used;
    while (rem > 0) {
      var bestIdx = 0;
      for (var k = 1; k < exact.length; k++) {
        if (exact[k] > exact[bestIdx]) bestIdx = k;
      }
      floors[bestIdx]++;
      exact[bestIdx] = -1;
      rem--;
    }
    return floors;
  }

  function pickWeighted(rand, list) {
    var totalW = 0;
    for (var i = 0; i < list.length; i++) {
      totalW += clampHot(list[i].hot);
    }
    var r = rand() * totalW;
    for (var j = 0; j < list.length; j++) {
      r -= clampHot(list[j].hot);
      if (r <= 0) return list[j];
    }
    return list[list.length - 1];
  }

  function supportsLevel(gen, level) {
    if (!Array.isArray(gen.levels) || gen.levels.length === 0) return true;
    return gen.levels.indexOf(level) !== -1;
  }

  function isValidQuestion(q) {
    if (!q || typeof q !== 'object') return false;
    if (typeof q.stem !== 'string' || !q.stem.trim()) return false;
    if (q.stem.indexOf('undefined') !== -1 || q.stem.indexOf('NaN') !== -1) return false;
    if (!Array.isArray(q.explain) || q.explain.length === 0) return false;
    if (q.type === 'mc') {
      if (!Array.isArray(q.choices) || q.choices.length !== 5) return false;
      if (typeof q.answer !== 'number' || q.answer < 0 || q.answer > 4) return false;
      var seen = {};
      for (var i = 0; i < 5; i++) {
        var c = q.choices[i];
        if (typeof c !== 'string' || !c.trim() || seen[c]) return false;
        seen[c] = true;
      }
    } else if (q.type === 'short') {
      if (typeof q.answer !== 'string' || !q.answer.trim()) return false;
    } else {
      return false;
    }
    return true;
  }

  function compose(options) {
    var opts = options || {};
    var seed = (opts.seed === undefined || opts.seed === null || opts.seed === '')
      ? normalizeSeed(undefined)
      : opts.seed;
    var rand = rng(seed);

    var count = typeof opts.count === 'number' && isFinite(opts.count)
      ? Math.max(0, Math.floor(opts.count))
      : 20;
    var difficulty = DIFF_WEIGHTS[opts.difficulty] ? opts.difficulty : 'normal';
    var hotOnly = Boolean(opts.hotOnly);

    var requestedSubjects = (Array.isArray(opts.subjects) && opts.subjects.length > 0)
      ? opts.subjects
      : getRegisteredSubjects();

    // Filter to subjects that have eligible generators
    var pools = {};
    var activeSubjects = [];
    for (var s = 0; s < requestedSubjects.length; s++) {
      var sk = requestedSubjects[s];
      if (pools[sk]) continue;
      var allGens = _generators[sk] || [];
      var eligible = allGens.filter(function (g) {
        return (!hotOnly || clampHot(g.hot) >= 3) && (!opts.pick || opts.pick(g));
      });
      if (eligible.length > 0) {
        pools[sk] = eligible;
        activeSubjects.push(sk);
      }
    }

    if (count === 0 || activeSubjects.length === 0) {
      return { seed: seed, questions: [] };
    }

    // Subject quotas (균등 배분)
    var basePerSubj = Math.floor(count / activeSubjects.length);
    var extraSlots = count % activeSubjects.length;
    var subjOrderForExtra = shuffle(rand, activeSubjects);
    var subjectQuotas = {};
    for (var si = 0; si < activeSubjects.length; si++) {
      subjectQuotas[activeSubjects[si]] = basePerSubj;
    }
    for (var ei = 0; ei < extraSlots; ei++) {
      subjectQuotas[subjOrderForExtra[ei]]++;
    }

    // Level plan according to difficulty weights
    var lvlCounts = allocateByWeights(count, DIFF_WEIGHTS[difficulty]);
    var levelSlots = [];
    for (var l = 0; l < 3; l++) {
      for (var c = 0; c < lvlCounts[l]; c++) {
        levelSlots.push(l + 1);
      }
    }
    levelSlots = shuffle(rand, levelSlots);

    // MC (~75%) vs Short (~25%) plan
    var mcTarget = Math.round(count * 0.75);
    var shortTarget = count - mcTarget;
    var typeSlots = [];
    for (var mi = 0; mi < mcTarget; mi++) typeSlots.push('mc');
    for (var shi = 0; shi < shortTarget; shi++) typeSlots.push('short');
    typeSlots = shuffle(rand, typeSlots);

    // Build subject slot list
    var subjectSlots = [];
    for (var sa = 0; sa < activeSubjects.length; sa++) {
      var key = activeSubjects[sa];
      for (var qn = 0; qn < subjectQuotas[key]; qn++) {
        subjectSlots.push(key);
      }
    }
    subjectSlots = shuffle(rand, subjectSlots);

    // Check which active subjects have negative MC generators
    var hasNegGen = {};
    for (var ns = 0; ns < activeSubjects.length; ns++) {
      var nsk = activeSubjects[ns];
      hasNegGen[nsk] = pools[nsk].some(function (g) { return Boolean(g && g.negative); });
    }

    // Plan negative slots (~30% of MC questions, preferring level 2~3)
    var negSlots = [];
    var eligibleL23Mc = [];
    var eligibleL1Mc = [];
    for (var si2 = 0; si2 < count; si2++) {
      negSlots.push(false);
      if (typeSlots[si2] === 'mc' && hasNegGen[subjectSlots[si2]]) {
        if (levelSlots[si2] >= 2) eligibleL23Mc.push(si2);
        else eligibleL1Mc.push(si2);
      }
    }
    var totalEligibleMc = eligibleL23Mc.length + eligibleL1Mc.length;
    var negTarget = Math.round(totalEligibleMc * 0.30);
    var negCandidates = shuffle(rand, eligibleL23Mc).concat(shuffle(rand, eligibleL1Mc));
    for (var nk = 0; nk < negTarget && nk < negCandidates.length; nk++) {
      negSlots[negCandidates[nk]] = true;
    }

    var questions = [];
    var seenStems = {};
    var usedFacts = {};
    var totalAttempts = 0;
    var maxTotalAttempts = Math.max(count * 60, 300);

    function tryGenerateFromSubject(sk, targetLevel, wantType, wantNegative, allowRepeatFact) {
      var pool = pools[sk];
      if (!pool || pool.length === 0) return null;

      function filterPool(matchLevel, matchType, matchNeg, checkFact) {
        return pool.filter(function (g) {
          if (matchLevel && !supportsLevel(g, targetLevel)) return false;
          if (matchType && g.type && g.type !== wantType) return false;
          if (matchNeg && wantType === 'mc') {
            var isNeg = Boolean(g.negative);
            if (wantNegative && !isNeg) return false;
            if (!wantNegative && isNeg) return false;
          }
          if (checkFact && g._factId && usedFacts[g._factId]) return false;
          return true;
        });
      }

      var tiers = [
        filterPool(true, true, true, !allowRepeatFact),
        filterPool(false, true, true, !allowRepeatFact),
        filterPool(true, true, false, !allowRepeatFact),
        filterPool(false, true, false, !allowRepeatFact),
        filterPool(true, false, false, !allowRepeatFact),
        filterPool(false, false, false, !allowRepeatFact)
      ];

      for (var ti = 0; ti < tiers.length; ti++) {
        var candidates = tiers[ti];
        if (candidates.length === 0) continue;
        var tries = Math.min(20, Math.max(8, candidates.length * 2));
        for (var tr = 0; tr < tries && totalAttempts < maxTotalAttempts; tr++) {
          totalAttempts++;
          var gen = pickWeighted(rand, candidates);
          var genLevel = supportsLevel(gen, targetLevel)
            ? targetLevel
            : (Array.isArray(gen.levels) && gen.levels.length > 0 ? gen.levels[0] : targetLevel);
          var q;
          try {
            q = gen.make(rand, genLevel);
          } catch (err) {
            continue;
          }
          if (!isValidQuestion(q)) continue;
          if (ti < 4 && wantType && q.type !== wantType) {
            // If this tier expects wantType and generator returned other type, skip in strict tier
            continue;
          }
          if (seenStems[q.stem]) continue;
          seenStems[q.stem] = true;
          if (gen._factId) usedFacts[gen._factId] = true;
          return q;
        }
      }
      return null;
    }

    // Pass 1: fulfill each subject's balanced quota
    var unfilledSlots = [];
    for (var slotIdx = 0; slotIdx < count && totalAttempts < maxTotalAttempts; slotIdx++) {
      var sk1 = subjectSlots[slotIdx];
      var lvl1 = levelSlots[slotIdx];
      var wt1 = typeSlots[slotIdx];
      var wn1 = negSlots[slotIdx];
      var q1 = tryGenerateFromSubject(sk1, lvl1, wt1, wn1, false);
      if (q1) {
        questions.push(q1);
      } else {
        unfilledSlots.push({ subject: sk1, level: lvl1, wantType: wt1, wantNegative: wn1 });
      }
    }

    // Pass 2: try remaining slots allowing spillover across active subjects (and repeating facts with different types if needed)
    for (var u = 0; u < unfilledSlots.length && questions.length < count && totalAttempts < maxTotalAttempts; u++) {
      var slot = unfilledSlots[u];
      var q2 = tryGenerateFromSubject(slot.subject, slot.level, slot.wantType, slot.wantNegative, true);
      if (!q2) {
        var altSubjects = shuffle(rand, activeSubjects);
        for (var ai = 0; ai < altSubjects.length && !q2 && totalAttempts < maxTotalAttempts; ai++) {
          if (altSubjects[ai] === slot.subject) continue;
          q2 = tryGenerateFromSubject(altSubjects[ai], slot.level, slot.wantType, slot.wantNegative, false);
        }
      }
      if (!q2) {
        var altSubjects2 = shuffle(rand, activeSubjects);
        for (var ai2 = 0; ai2 < altSubjects2.length && !q2 && totalAttempts < maxTotalAttempts; ai2++) {
          q2 = tryGenerateFromSubject(altSubjects2[ai2], slot.level, slot.wantType, slot.wantNegative, true);
        }
      }
      if (q2) {
        questions.push(q2);
      }
    }

    // Put MC questions before short-answer questions (authentic exam paper flow)
    var mcQs = [];
    var shortQs = [];
    for (var qi = 0; qi < questions.length; qi++) {
      if (questions[qi].type === 'mc') mcQs.push(questions[qi]);
      else shortQs.push(questions[qi]);
    }
    var ordered = mcQs.concat(shortQs);

    return {
      seed: seed,
      questions: ordered
    };
  }

  // focusShare 비율만큼은 focus 생성기(선생님 찍어줌)에서, 나머지는 그 밖에서 뽑는다
  function composeFocused(options) {
    var opts = options || {};
    var share = Number(opts.focusShare) || 0;
    if (share <= 0) return compose(opts);
    var seed = (opts.seed === undefined || opts.seed === null || opts.seed === '') ? normalizeSeed(undefined) : opts.seed;
    var n = typeof opts.count === 'number' && isFinite(opts.count) ? Math.max(0, Math.floor(opts.count)) : 20;
    var focus = compose(Object.assign({}, opts, { seed: seed, count: Math.round(n * Math.min(1, share)),
      pick: function (g) { return g.focus; } }));
    var rest = compose(Object.assign({}, opts, { seed: String(seed) + '-rest', count: n - focus.questions.length,
      pick: function (g) { return !g.focus; } }));
    return { seed: seed, questions: focus.questions.concat(rest.questions) };
  }

  var EXAM = {
    SUBJECTS: SUBJECTS,
    composeFocused: composeFocused,
    register: register,
    factBank: factBank,
    rng: rng,
    compose: compose,
    getGenerators: getGenerators,
    getRegisteredSubjects: getRegisteredSubjects
  };

  root.EXAM = EXAM;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = EXAM;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
