(function () {
  if (!globalThis.EXAM) {
    globalThis.EXAM = {
      SUBJECTS: {
        math:{name:'수학'}, korean:{name:'국어'}, english:{name:'영어'},
        science:{name:'과학'}, social:{name:'사회'}, moral:{name:'도덕'},
        techhome:{name:'기술·가정'}
      },
      compose:function (options) {
        const subjects = options.subjects && options.subjects.length ? options.subjects : ['math'];
        const demo = [
          {subject:'math',unit:'원과 부채꼴',level:1,hot:3,type:'mc',
            stem:'반지름이 6 cm인 원의 넓이는 얼마인가?',
            choices:['12π cm²','24π cm²','36π cm²','48π cm²','72π cm²'],answer:2,
            explain:['원의 넓이는 πr²이다.','π × 6² = 36π이므로 ③이다.'],point:'원의 넓이는 πr²이다.'},
          {subject:'korean',unit:'대중 매체와 인터넷 방송',level:2,hot:2,type:'mc',
            stem:'다음 중 개인 인터넷 방송의 특징으로 옳은 것은?',
            choices:['누구나 실시간으로 소통할 수 있다.','방송은 반드시 녹화본만 제공한다.','시청자는 의견을 낼 수 없다.','내용은 전문가만 제작한다.','지상파 방송과 제작 방식이 같다.'],answer:0,
            explain:['개인 인터넷 방송은 제작자와 시청자가 실시간으로 소통할 수 있다.','①이 옳다.'],point:'인터넷 방송은 쌍방향 소통이 가능하다.'},
          {subject:'science',unit:'마찰력',level:2,hot:3,type:'short',
            stem:'접촉면에서 운동을 방해하는 방향으로 작용하는 힘을 무엇이라 하는가?',
            answer:'마찰력',
            explain:['접촉면에서 운동 또는 운동하려는 방향의 반대 방향으로 작용하는 힘을 마찰력이라 한다.','정답은 마찰력이다.'],point:'마찰력은 운동을 방해하는 힘이다.'}
        ];
        const count = Number(options.count) || demo.length;
        const questions = [];
        for (let i=0;i<count;i++) {
          const base = demo[i % demo.length];
          questions.push(Object.assign({},base,{subject:subjects[i % subjects.length]}));
        }
        return {seed:options.seed,questions:questions};
      }
    };
  }

  const EXAM = globalThis.EXAM;
  const state = {count:20,difficulty:'normal',seed:randomSeed(),questions:[],results:[]};
  const $ = function (selector) { return document.querySelector(selector); };
  let scorePanel=null;

  function randomSeed() { return Math.floor(100000 + Math.random() * 900000); }

  function initSubjects() {
    const list = $('#subjectList');
    list.textContent = '';
    Object.keys(EXAM.SUBJECTS).forEach(function (key) {
      const label = document.createElement('label');
      label.className = 'check-label';
      const input = document.createElement('input');
      input.type = 'checkbox'; input.className = 'subject-checkbox';
      input.value = key; input.checked = true;
      const text = document.createElement('span');
      text.textContent = EXAM.SUBJECTS[key].name;
      label.append(input,text); list.append(label);
    });
  }

  function selectedSubjects() {
    return Array.from(document.querySelectorAll('.subject-checkbox:checked'))
      .map(function (input) { return input.value; });
  }

  function setupControls() {
    createScorePanel();
    setupStudentName();
    $('#seedInput').value = String(state.seed);
    $('#selectAll').addEventListener('change',function () {
      document.querySelectorAll('.subject-checkbox').forEach(function (input) {
        input.checked = $('#selectAll').checked;
      });
    });
    document.querySelectorAll('.subject-checkbox').forEach(function (input) {
      input.addEventListener('change',syncSelectAll);
    });
    document.querySelectorAll('#countOptions .segment').forEach(function (button) {
      button.addEventListener('click',function () {
        setActive('#countOptions',button); state.count = Number(button.dataset.count);
      });
    });
    document.querySelectorAll('.difficulty-options .segment').forEach(function (button) {
      button.addEventListener('click',function () {
        setActive('.difficulty-options',button); state.difficulty = button.dataset.difficulty;
      });
    });
    $('#makeExam').addEventListener('click',makeExam);
    $('#shuffleExam').addEventListener('click',function () {
      state.seed = randomSeed(); $('#seedInput').value = String(state.seed); makeExam();
    });
    $('#printExam').addEventListener('click',function () {
      speak('retriever','배달 간다 멍!');
      window.print();
    });
  }

  function setupStudentName() {
    const input=$('#studentName');
    const output=$('#studentNameOut');
    let savedName='';
    try {
      savedName=localStorage.getItem('kkakkaStudentName')||'';
    } catch (error) {
      savedName='';
    }
    input.value=savedName;
    output.textContent=savedName.trim();
    input.addEventListener('input',function () {
      const name=input.value.trim();
      output.textContent=name;
      try {
        localStorage.setItem('kkakkaStudentName',input.value);
      } catch (error) {}
    });
  }

  function syncSelectAll() {
    const boxes = Array.from(document.querySelectorAll('.subject-checkbox'));
    $('#selectAll').checked = boxes.length > 0 && boxes.every(function (input) { return input.checked; });
  }

  function setActive(selector,button) {
    document.querySelectorAll(selector+' .segment').forEach(function (item) {
      const active = item === button;
      item.classList.toggle('active',active);
      item.setAttribute('aria-checked',active?'true':'false');
    });
  }

  function makeExam() {
    const raw = $('#seedInput').value.trim();
    const parsed = Number(raw);
    state.seed = raw && Number.isFinite(parsed) ? Math.trunc(parsed) : randomSeed();
    $('#seedInput').value = String(state.seed);
    const subjects = selectedSubjects();
    if (!subjects.length) {
      $('#examStatus').textContent='과목을 선택하세요';
      $('#questionList').textContent='';
      $('#answerSection').hidden=true;
      state.questions=[];
      state.results=[];
      updateScorePanel();
      return;
    }
    const teacherOnly=$('#teacherOnly');
    const result = EXAM.composeFocused({
      subjects:subjects,count:state.count,difficulty:state.difficulty,
      seed:state.seed,hotOnly:$('#hotOnly').checked,
      focusShare:teacherOnly ? (teacherOnly.checked ? 1 : 0.6) : 0
    });
    state.questions=result.questions || [];
    if (document.body.dataset.only && EXAM.PRINT_UNIT_END) state.questions.sort(function (a,b) { return printOrder(a)-printOrder(b); });
    resetGrading();
    renderExam();
  }

  function resetGrading() {
    state.results=state.questions.map(function () { return null; });
    if (scorePanel) scorePanel.hidden=false;
    updateScorePanel();
  }

  function subjectName(key) {
    return EXAM.SUBJECTS[key] ? EXAM.SUBJECTS[key].name : key;
  }

  function difficultyName() {
    return state.difficulty==='easy'?'쉬움':state.difficulty==='hard'?'어려움':'보통';
  }

  function levelName(level) { return level===1?'하':level===3?'상':'중'; }

  function renderExam() {
    const subjects = selectedSubjects();
    $('#metaSubjects').textContent=subjects.map(subjectName).join(', ');
    $('#metaCount').textContent=state.questions.length+'문항';
    $('#metaDifficulty').textContent=difficultyName();
    $('#metaSeed').textContent=String(state.seed);
    $('#examStatus').textContent=state.questions.length+'문항 완성';
    const container=$('#questionList');
    container.textContent='';

    if ($('#groupBySubject').checked) {
      subjects.forEach(function (subject) {
        const sectionQuestions=state.questions.filter(function (question) {
          return question.subject===subject;
        });
        if (!sectionQuestions.length) return;
        const heading=document.createElement('h3');
        heading.className='subject-section'; heading.textContent=subjectName(subject);
        container.append(heading);
        sectionQuestions.forEach(function (question) {
          container.append(createQuestion(question,state.questions.indexOf(question)+1));
        });
      });
    } else {
      state.questions.forEach(function (question,index) {
        container.append(createQuestion(question,index+1));
      });
    }
    renderAnswers();
    updateScorePanel();
    animateSubjectDogs();
  }

  function createQuestion(question,number) {
    const block=document.createElement('section');
    block.className='question-block';
    block.dataset.questionIndex=String(number-1);
    const marks=document.createElement('span');
    marks.className='question-marks';
    marks.textContent='난이도 '+levelName(question.level)+' · 빈출 '+'★'.repeat(question.hot||1);
    if (document.body.dataset.only && EXAM.PRINT_PAGES) {
      const src=document.createElement('span'); src.className='print-source';
      src.textContent=question.page ? '프린트 '+question.page+'번째 장 · '+EXAM.PRINT_PAGES[question.page] : '교과서 보충 · '+question.unit;
      marks.prepend(src);
    }
    if (question.teacher) {
      const pick=document.createElement('span'); pick.className='teacher-pick';
      pick.textContent='⭐ 기가선생 찍어줌'; marks.prepend(pick);
    }
    block.append(marks);

    const stem=document.createElement('p');
    stem.className='question-stem';
    const numberSpan=document.createElement('span');
    numberSpan.className='question-number'; numberSpan.textContent=number+'.';
    stem.append(numberSpan,' ');
    const stemHtml=document.createElement('span');
    stemHtml.innerHTML=String(question.stem||'');
    stem.append(stemHtml); block.append(stem);

    if (question.type==='mc' && Array.isArray(question.choices)) {
      const circles=['①','②','③','④','⑤'];
      const choices=document.createElement('ol');
      choices.className='choices';
      question.choices.forEach(function (choice,index) {
        const item=document.createElement('li');
        const button=document.createElement('button');
        button.type='button';
        button.className='choice-button';
        button.setAttribute('role','button');
        button.setAttribute('aria-pressed','false');
        const circle=document.createElement('span');
        circle.className='choice-circle';
        circle.textContent=circles[index];
        const choiceText=document.createElement('span');
        choiceText.className='choice-text';
        choiceText.innerHTML=String(choice);
        button.append(circle,choiceText);
        button.addEventListener('click',function () {
          gradeChoice(block,question,number-1,index,choices);
        });
        item.append(button);
        choices.append(item);
      });
      block.append(choices);
    } else {
      const shortArea=document.createElement('div');
      shortArea.className='short-answer';
      const input=document.createElement('input');
      input.type='text';
      input.className='short-answer-input';
      input.setAttribute('aria-label',number+'번 서답형 답안');
      const gradeButton=document.createElement('button');
      gradeButton.type='button';
      gradeButton.className='short-grade-button';
      gradeButton.textContent='채점';
      const submit=function () { gradeShort(block,question,number-1,input); };
      gradeButton.addEventListener('click',submit);
      input.addEventListener('keydown',function (event) {
        if (event.key==='Enter') {
          event.preventDefault();
          submit();
        }
      });
      shortArea.append(input,gradeButton);
      block.append(shortArea);
      const line=document.createElement('div');
      line.className='answer-line short-print-line';
      line.setAttribute('aria-label',number+'번 서답형 답안 밑줄');
      block.append(line);
    }

    const feedback=document.createElement('p');
    feedback.className='grading-feedback';
    feedback.setAttribute('role','status');
    feedback.hidden=true;
    block.append(feedback);

    const toggle=document.createElement('button');
    toggle.type='button'; toggle.className='explain-toggle';
    toggle.textContent='풀이 보기'; toggle.setAttribute('aria-expanded','false');
    const explanation=document.createElement('div');
    explanation.className='question-explanation'; explanation.hidden=true;
    const steps=document.createElement('ol');
    (question.explain||[]).forEach(function (step) {
      const item=document.createElement('li'); item.textContent=String(step); steps.append(item);
    });
    explanation.append(steps);
    if (question.point) {
      const point=document.createElement('p');
      point.className='point'; point.textContent='빈출 포인트: '+question.point;
      explanation.append(point);
    }
    toggle.addEventListener('click',function () {
      const open=explanation.hidden;
      explanation.hidden=!open;
      toggle.setAttribute('aria-expanded',open?'true':'false');
      toggle.textContent=open?'풀이 닫기':'풀이 보기';
    });
    block.append(toggle,explanation);
    return block;
  }

  function gradeChoice(block,question,index,chosen,choices) {
    if (state.results[index]!==null) return;
    const correct=chosen===question.answer;
    state.results[index]=correct;
    const buttons=choices.querySelectorAll('.choice-button');
    buttons.forEach(function (button,choiceIndex) {
      button.disabled=true;
      button.setAttribute('aria-pressed',choiceIndex===chosen?'true':'false');
    });
    const chosenButton=buttons[chosen];
    const correctButton=buttons[question.answer];
    chosenButton.classList.add(correct?'choice-correct':'choice-wrong');
    if (!correct) correctButton.classList.add('choice-correct');
    addChoiceMark(chosenButton,correct?'✓':'✗');
    if (!correct) addChoiceMark(correctButton,'✓');
    const feedback=block.querySelector('.grading-feedback');
    feedback.hidden=false;
    feedback.className='grading-feedback '+(correct?'feedback-correct':'feedback-wrong');
    feedback.textContent=correct?'정답!':'오답! 정답은 '+['①','②','③','④','⑤'][question.answer]+'입니다.';
    finishQuestion(block);
  }

  function addChoiceMark(button,mark) {
    if (!button.querySelector('.choice-mark')) {
      const span=document.createElement('span');
      span.className='choice-mark';
      span.textContent=mark;
      button.append(span);
    }
  }

  function gradeShort(block,question,index,input) {
    if (state.results[index]!==null) return;
    const correct=normalizeAnswer(input.value)===normalizeAnswer(String(question.answer));
    state.results[index]=correct;
    input.disabled=true;
    const gradeButton=block.querySelector('.short-grade-button');
    gradeButton.disabled=true;
    block.classList.add(correct?'short-correct':'short-wrong');
    const feedback=block.querySelector('.grading-feedback');
    feedback.hidden=false;
    feedback.className='grading-feedback '+(correct?'feedback-correct':'feedback-wrong');
    feedback.textContent=(correct?'정답! ':'오답! ')+'정답: '+String(question.answer)+(correct?'':' · 입력: '+input.value.trim());
    finishQuestion(block);
  }

  function finishQuestion(block) {
    block.dataset.locked='true';
    const explanation=block.querySelector('.question-explanation');
    const toggle=block.querySelector('.explain-toggle');
    explanation.hidden=false;
    toggle.setAttribute('aria-expanded','true');
    toggle.textContent='풀이 닫기';
    updateScorePanel();
  }

  function createScorePanel() {
    const preview=$('.preview-area');
    scorePanel=document.createElement('section');
    scorePanel.className='grading-panel';
    scorePanel.setAttribute('aria-label','채점 점수판');
    preview.parentNode.insertBefore(scorePanel,preview);
  }

  function updateScorePanel() {
    if (!scorePanel) return;
    const total=state.questions.length;
    const solved=state.results.filter(function (result) { return result!==null; }).length;
    const correct=state.results.filter(function (result) { return result===true; }).length;
    const score=total?(correct/total*100):0;
    scorePanel.textContent='';
    const text=document.createElement('p');
    text.className='score-line';
    text.textContent='푼 문제 '+solved+' / '+total+' · 맞힘 '+correct+' · 점수 '+score.toFixed(1)+'점(100점 만점 환산)';
    scorePanel.append(text);
    if (total && solved===total) {
      const summary=document.createElement('div');
      summary.className='result-summary';
      const counts=document.createElement('p');
      counts.className='subject-result';
      const bySubject={};
      state.questions.forEach(function (question,index) {
        if (!bySubject[question.subject]) bySubject[question.subject]={correct:0,total:0};
        bySubject[question.subject].total++;
        if (state.results[index]===true) bySubject[question.subject].correct++;
      });
      counts.textContent=Object.keys(bySubject).map(function (subject) {
        return subjectName(subject)+': '+bySubject[subject].correct+' / '+bySubject[subject].total;
      }).join(' · ');
      summary.append(counts);
      const wrongNumbers=[];
      state.results.forEach(function (result,index) {
        if (result===false) wrongNumbers.push(index+1);
      });
      const wrongRow=document.createElement('p');
      wrongRow.className='wrong-list';
      if (wrongNumbers.length) {
        wrongRow.append(document.createTextNode('틀린 문제: '));
        wrongNumbers.forEach(function (number,index) {
          if (index) wrongRow.append(document.createTextNode(', '));
          const link=document.createElement('button');
          link.type='button';
          link.className='wrong-number';
          link.textContent=String(number);
          link.addEventListener('click',function () {
            const block=document.querySelector('.question-block[data-question-index="'+(number-1)+'"]');
            if (block) block.scrollIntoView({behavior:'smooth',block:'center'});
          });
          wrongRow.append(link);
        });
      } else {
        wrongRow.textContent='틀린 문제: 없음';
      }
      summary.append(wrongRow);
      const retry=document.createElement('button');
      retry.type='button';
      retry.className='retry-wrong-button';
      retry.textContent='틀린 문제만 다시 풀기';
      retry.addEventListener('click',retryWrongQuestions);
      summary.append(retry);
      scorePanel.append(summary);
      if (score>=80) {
        const name=$('#studentName').value.trim();
        speak('kkakka',name?`${name}, 최고다 멍!`:'최고다 멍!');
      } else {
        const firstWrong=state.results.findIndex(function (result) { return result===false; });
        const subject=firstWrong>=0?state.questions[firstWrong].subject:null;
        const dogMap={math:'shiba',science:'collie',techhome:'collie',korean:'jindo',english:'jindo',social:'jindo',moral:'jindo'};
        speak(dogMap[subject]||'retriever','틀린 거 다시 보자 멍');
      }
    }
  }

  function retryWrongQuestions() {
    state.results.forEach(function (result,index) {
      if (result!==false) return;
      state.results[index]=null;
      const block=document.querySelector('.question-block[data-question-index="'+index+'"]');
      if (!block) return;
      block.dataset.locked='false';
      const feedback=block.querySelector('.grading-feedback');
      feedback.hidden=true;
      feedback.textContent='';
      feedback.className='grading-feedback';
      block.classList.remove('short-correct','short-wrong');
      const explanation=block.querySelector('.question-explanation');
      const toggle=block.querySelector('.explain-toggle');
      explanation.hidden=true;
      toggle.setAttribute('aria-expanded','false');
      toggle.textContent='풀이 보기';
      const choices=block.querySelectorAll('.choice-button');
      if (choices.length) {
        choices.forEach(function (button) {
          button.disabled=false;
          button.className='choice-button';
          button.setAttribute('aria-pressed','false');
          const mark=button.querySelector('.choice-mark');
          if (mark) mark.remove();
        });
      }
      const input=block.querySelector('.short-answer-input');
      const gradeButton=block.querySelector('.short-grade-button');
      if (input) {
        input.disabled=false;
        input.value='';
        gradeButton.disabled=false;
      }
    });
    updateScorePanel();
  }

  function renderAnswers() {
    const section=$('#answerSection');
    section.textContent='';
    section.hidden=!$('#includeAnswers').checked;
    if (!$('#includeAnswers').checked) return;
    const title=document.createElement('h3'); title.textContent='정답 및 풀이';
    section.append(title);
    state.questions.forEach(function (question,index) {
      const item=document.createElement('article'); item.className='answer-item';
      const answer=document.createElement('p');
      const label=document.createElement('strong'); label.textContent=(index+1)+'번 정답: ';
      answer.append(label);
      if (question.type==='mc' && typeof question.answer==='number') {
        answer.append(document.createTextNode(['①','②','③','④','⑤'][question.answer]));
      } else {
        answer.append(document.createTextNode(String(question.answer)));
      }
      item.append(answer);
      const steps=document.createElement('ol');
      (question.explain||[]).forEach(function (step) {
        const li=document.createElement('li'); li.textContent=String(step); steps.append(li);
      });
      item.append(steps);
      if (question.point) {
        const point=document.createElement('p');
        const pointLabel=document.createElement('strong'); pointLabel.textContent='빈출 포인트: ';
        point.append(pointLabel,document.createTextNode(question.point)); item.append(point);
      }
      section.append(item);
    });
  }

  function initDock() {
    const dock=$('#dock');
    dock.textContent='';
    (Array.isArray(globalThis.DOGS)?globalThis.DOGS:[]).forEach(function (dog) {
      const card=document.createElement('article');
      card.className='dog-card'; card.dataset.dogId=dog.id;
      card.innerHTML=dog.svg;
      const name=document.createElement('strong'); name.textContent=dog.name;
      card.append(name);
      const bubble=document.createElement('div');
      bubble.className='dog-bubble'; bubble.setAttribute('role','status');
      bubble.textContent='';
      card.append(bubble); dock.append(card);
    });
  }

  function dockCard(id) {
    return document.querySelector('.dog-card[data-dog-id="'+id+'"]');
  }

  function speak(id,message) {
    document.querySelectorAll('.dog-card.speaking').forEach(function (card) {
      card.classList.remove('speaking');
    });
    const card=dockCard(id);
    if (!card) return;
    card.querySelector('.dog-bubble').textContent=message;
    card.classList.remove('jump'); void card.offsetWidth; card.classList.add('jump');
    card.classList.add('speaking');
  }

  function animateSubjectDogs() {
    const counts={};
    state.questions.forEach(function (question) {
      counts[question.subject]=(counts[question.subject]||0)+1;
    });
    const priority=['math','science','techhome','korean','english','social','moral'];
    const subject=priority.find(function (key) { return counts[key]; });
    if (!subject) return;
    const dogMap={math:'shiba',science:'collie',techhome:'collie',korean:'jindo',english:'jindo',social:'jindo',moral:'jindo'};
    speak(dogMap[subject],subjectName(subject)+' '+counts[subject]+'문제 출동 멍!');
  }

  window.addEventListener('beforeprint',function () {
    const card=dockCard('retriever');
    if (card) {
      card.querySelector('.dog-bubble').textContent='배달 간다 멍!';
      card.classList.add('speaking');
    }
  });

  initSubjects();
  setupControls();
  initDock();
  setupOnlyMode();
  makeExam();

  // 기가 페이지: 학습지 쪽 순서(1→18), 쪽 번호 없는 보충 문항은 같은 단원 마지막 쪽 뒤
  function printOrder(q) { return q.page || ((EXAM.PRINT_UNIT_END[q.unit]||99)+0.5); }

  // <body data-only="techhome"> (giga.html) → 한 과목 전용 문제집: 과목 고르기 숨김, 맨 아래 '다음 세트'로 끝없이 새 문제
  function setupOnlyMode() {
    const only=document.body.dataset.only;
    if (!only || !EXAM.SUBJECTS[only]) return;
    document.querySelectorAll('.subject-checkbox').forEach(function (input) { input.checked=input.value===only; });
    $('#subjectList').closest('.control-section').hidden=true;
    $('#includeAnswers').checked=false;
    $('#shuffleExam').textContent='새 세트';
    const next=document.createElement('button');
    next.type='button'; next.className='primary-button next-set'; next.textContent='다음 세트 풀기 ▶';
    next.addEventListener('click',function () { $('#shuffleExam').click(); $('#paper').scrollIntoView({behavior:'smooth'}); });
    $('#questionList').after(next);
  }

  function normalizeAnswer(s) {
    let normalized=String(s==null?'':s).trim().toLowerCase();
    normalized=normalized.replace(/\s+/g,'');
    normalized=normalized.replace(/π/g,'pi');
    normalized=normalized.replace(/(\d|pi)(cm[²³23]?|°|개|명|점|%)$/,'$1');
    return normalized;
  }
})();
