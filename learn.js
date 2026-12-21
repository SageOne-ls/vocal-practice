'use strict';
(() => {
  const storageKey='vocal-practice-journal-v1';
  const dateKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  const blank=()=>({time:[0,0],blows:[],answers:[],notes:{}});
  const dateField=$('entryDate');
  let records={}, dayKey=dateKey(), focusDay=dayKey, writeFailed=false;
  try{records=JSON.parse(localStorage.getItem(storageKey)||'{}')||{}}catch{writeFailed=true}
  function todayData(){return records[dayKey]??=blank()}
  function save(){
    try{localStorage.setItem(storageKey,JSON.stringify(records));writeFailed=false}
    catch{writeFailed=true}
    $('storeError').textContent=writeFailed?'浏览器存储失败，请立即导出笔记。':'';
    $('journalState').textContent=writeFailed?'未保存，请导出':'已存到本机';
    history();
  }
  const fields=[
    ['ref','录音文件与时间点','文件名、哪首歌、哪一句或哪一秒'],
    ['goal','今天只核对一项',['气息稳定','高位置与音色','音准','粤语听读','英文听读','咬字','音乐表达']],
    ['cue','老师原话与示范','写清口令和时间，分开记录你自己的解释'],
    ['guess','先自评 · 我听见了什么','我选 A 还是 B？哪一秒突然变了？有几分把握？'],
    ['feel','体感 · 我做了什么','当时哪一处轻松、发紧，或什么都没感觉到？'],
    ['lang','听读 · 哪个音没听清','先盲听再看歌词，对照清读和唱词'],
    ['teacher','后复核 · 老师怎么判断','老师选哪一遍，依据是什么？没有复核就留空'],
    ['match','自评与老师复核',['待复核','一致','部分一致','不一致','无明确结论']],
    ['repeat','换一天能重现吗',['未测试','能独立复现','需要提示','尚未复现']],
    ['next','下次只改一个地方','下一条录音希望检验什么？']
  ];
  const names=['气息练习','强气息'];
  const formatTime=ms=>clock(Math.floor(ms/1000));
  const seconds=ms=>(ms/1000).toFixed(1)+' 秒';
  function stats(data){
    const stable=data.blows.filter(b=>b.ok).map(b=>b.ms);
    const score=data.answers.filter(a=>a.ok).length;
    return names.map((s,i)=>s+' '+formatTime(data.time[i])).join(' · ')+' · 轻吹 '+data.blows.length+' 次'+
      (stable.length?'，平稳最长 '+seconds(Math.max(...stable)):'')+' · 听辨 '+(data.answers.length?score+'/'+data.answers.length:'未练');
  }
  function history(){
    $('dayStats').textContent=stats(records[focusDay]||blank());
    const list=$('recent');list.replaceChildren();
    const dates=Object.keys(records).sort().reverse();
    if(!dates.length)list.textContent='第一条记录会显示在这里。';
    for(const date of dates){
      const n=records[date].notes, btn=el('button');
      btn.textContent=[date,n.goal,n.match||'待复核',n.repeat].filter(Boolean).join(' · ');
      btn.onclick=()=>{openDate(date);dateField.scrollIntoView({block:'center'})};
      list.append(btn)
    }
  }
  function openDate(date){
    focusDay=date;dateField.value=date;$('journalState').textContent='';
    for(const [id] of fields)$('log-'+id).value=records[date]?.notes[id]||'';
    history()
  }
  for(const [id,title,hint] of fields){
    const label=el('label');label.textContent=title;
    const input=el(Array.isArray(hint)?'select':'textarea');
    input.id='log-'+id;
    if(Array.isArray(hint)){
      input.add(new Option('请选择',''));
      hint.forEach(v=>input.add(new Option(v,v)))
    }else{input.placeholder=hint;input.rows=2}
    input.oninput=()=>{
      const data=records[focusDay]??=blank();
      data.notes[id]=input.value;save()
    };
    label.append(input);$('entryFields').append(label)
  }
  dateField.onchange=()=>openDate(dateField.value||dayKey);
  $('today').onclick=()=>openDate(dayKey);
  $('journalExport').onclick=()=>{
    const body=['# 声乐学习档案','每次先保留自己的判断，复核后写下一次可验证的变化。'];
    const dates=Object.keys(records).sort();
    for(const date of dates.length?dates:[focusDay]){
      const d=records[date]||blank();
      body.push('## '+date,stats(d));
      if(d.blows.length)body.push('轻吹记录　'+d.blows.map(b=>seconds(b.ms)+(b.ok?' 平稳':' 有波动')).join('、'));
      if(d.answers.length)body.push('听辨回看　'+d.answers.map(a=>a.j+' → '+a.choice+(a.ok?' ✓':' ×')).join('、'));
      for(const [id,label] of fields)body.push('### '+label+'\n\n'+(d.notes[id]||'待补充'))
    }
    const a=el('a');a.href=URL.createObjectURL(new Blob([body.join('\n\n')],{type:'text/markdown;charset=utf-8'}));
    a.download='声乐学习档案-'+dayKey+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000)
  };

  // Accumulate elapsed wall time so that background tab throttling does not add drift.
  // Navigation or a hidden page pauses the timer. On a new day preserve the previous total.
  const target=15*60*1000;
  let active=-1, last=0, lightStart=null, lastBlow=null, checkpoint=0;
  const timerItems=names.map((name,i)=>{
    const holder=el('div'),row=el('div'),label=el('b'),time=el('time'),bar=el('progress'),btn=el('button'),reset=el('button');
    row.className='row split';label.textContent=name;btn.className='go';bar.max=target;bar.setAttribute('aria-label',name);
    reset.textContent='重置';reset.onclick=()=>{
      if(!confirm('清零今天的「'+name+'」计时？'))return;
      tick();if(active===i)active=-1;todayData().time[i]=0;save();paint()
    };
    btn.onclick=()=>{
      tick();const was=active;
      active=was===i?-1:i;last=checkpoint=Date.now();
      $('timerMessage').textContent=active===-1?'已暂停。':names[active]+'计时中，切换到其他应用或锁屏时自动暂停。';
      if(was!==-1)save();paint()
    };
    row.append(label,time,btn,reset);holder.append(row,bar);$('timers').append(holder);
    return {time,bar,btn,reset}
  });
  function paint(){
    const data=records[dayKey]||blank();
    $('sessionDate').textContent=dayKey+'　/　今日累计';
    timerItems.forEach(({time,bar,btn,reset},i)=>{
      const value=data.time[i];time.textContent=formatTime(value);
      bar.value=value;btn.disabled=value>=target;reset.disabled=!value&&active!==i;
      btn.textContent=active===i?'暂停':value>=target?'已完成':value?'继续':'开始'
    })
  }
  function tick(){
    const now=Date.now();
    if(dateKey()!==dayKey){
      const yesterday=dayKey;
      active=-1;dayKey=dateKey();cancelBlow();save();
      if(focusDay===yesterday)openDate(dayKey);
      $('timerMessage').textContent='已进入新的一天，请重新开始。';refreshStats();paint();return
    }
    if(active!==-1){
      const d=todayData(), i=active;
      d.time[i]=Math.min(target,d.time[i]+Math.max(0,now-last));last=now;
      if(d.time[i]>=target){active=-1;$('timerMessage').textContent=names[i]+'已累计 15 分钟，先休息。'}
      if(now-checkpoint>=5000||active===-1){save();checkpoint=now}
      paint()
    }
    if(lightStart!==null)$('lightTime').textContent=seconds(performance.now()-lightStart)
  }
  function cancelBlow(){
    lightStart=null;lastBlow=null;
    $('lightTime').textContent='0.0 秒';$('reviewLight').hidden=$('cancelLight').hidden=true;
    $('light').disabled=false;$('light').textContent='开始轻吹'
  }
  $('light').onclick=()=>{
    tick();
    if(lightStart===null){
      lightStart=performance.now();$('cancelLight').hidden=false;$('light').textContent='结束轻吹';
    }else{
      lastBlow=Math.round(performance.now()-lightStart);lightStart=null;
      $('lightTime').textContent=seconds(lastBlow);$('light').disabled=true;$('reviewLight').hidden=false
    }
  };
  $('cancelLight').onclick=cancelBlow;
  for(const id of ['stable','unsteady'])$(id).onclick=()=>{
    tick();if(lastBlow===null)return;
    todayData().blows.push({ms:lastBlow,ok:id==='stable'});cancelBlow();save();refreshStats()
  };
  function pause(){
    tick();if(active!==-1){active=-1;save();paint();$('timerMessage').textContent='计时已暂停，回来后点继续。'}
    if(lightStart!==null)cancelBlow()
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else tick()});
  window.addEventListener('pagehide',pause);setInterval(tick,200);

  const pairs=[[['香','hoeng1'],['康','hong1']],[['薑','goeng1'],['江','gong1']],[['良','loeng4'],['郎','long4']]];
  const songsToHear=[['月半小夜曲',[['想','soeng2'],['天上 · 上','soeng5']]],['愛是永恆',[['樣','joeng6'],['兩','loeng5']]]];
  async function pronounce(j){
    if(busy()){$('soundError').textContent='先结束录音，再播放单音。';return false}
    quiet();const token=seq;$('soundError').textContent='';
    try{
      const b64=await pronunciation(j);if(token!==seq)return false;
      jp.src='data:audio/ogg;base64,'+b64;
      await jp.play();return seq===token
    }catch{
      if(token===seq)$('soundError').textContent='未能播放，请检查网络后重试。';
      return false
    }
  }
  function addSound(node,[word,j]){
    const btn=el('button'),sub=el('small');
    btn.textContent=word;sub.textContent=j;btn.append(sub);btn.onclick=()=>pronounce(j);node.append(btn)
  }
  pairs.flat().forEach(item=>addSound($('pairDemo'),item));
  for(const [name,items] of songsToHear){
    const title=el('b'),div=el('div');title.textContent=name;div.className='words';
    items.forEach(item=>addSound(div,item));$('songWords').append(title,div)
  }
  let question=null,heard=false;
  function refreshStats(){
    const {blows,answers}=records[dayKey]||blank();
    const stable=blows.filter(b=>b.ok);
    $('lightHistory').textContent=blows.length?'最近三次　'+blows.slice(-3).map(b=>seconds(b.ms)+(b.ok?' 平稳':' 有波动')).join(' / ')+(stable.length?' · 平稳最长 '+seconds(Math.max(...stable.map(b=>b.ms))):''):'计时后选体感，仅用平稳的一次比较时长。';
    $('quizScore').textContent='今日听辨　'+answers.filter(a=>a.ok).length+' / '+answers.length+' 题正确'
  }
  function allowGuess(yes){heard=yes;all('[data-answer]').forEach(b=>b.disabled=!yes)}
  async function testTone(){
    allowGuess(false);$('quizAgain').disabled=false;
    $('feedback').textContent='正在加载…';
    const current=question;
    const ok=await pronounce(current[1]);
    if(current!==question)return;
    allowGuess(ok);$('feedback').textContent=ok?'你听到的是哪个韵母？':'点「再听一次」重试。'
  }
  $('quizPlay').onclick=()=>{
    const options=pairs.flat();question=options[Math.floor(Math.random()*options.length)];testTone()
  };
  $('quizAgain').onclick=()=>{if(question)testTone()};
  all('[data-answer]').forEach(btn=>btn.onclick=()=>{
    if(!question||!heard)return;
    tick();const [word,j]=question,choice=btn.dataset.answer,actual=j.includes('oeng')?'oeng':'ong';
    const ok=actual===choice;todayData().answers.push({j,choice,ok});
    $('feedback').textContent=(ok?'听对了。':'再比较一下。')+word+' '+j+'，韵母是 '+actual+'。';
    allowGuess(false);question=null;$('quizAgain').disabled=true;$('quizPlay').textContent='下一题';refreshStats();save()
  });
  const organs=[
    ['呼吸 · 什么在供气？','吸气时膈肌收缩下降，胸廓扩张。发声时呼出的气流经过喉部，胸廓回弹和呼吸肌共同调节呼气。','用同一短句观察开头是否喷得很响、句尾又突然变弱。音量会受麦克风影响，不能直接当作气压读数。'],
    ['振动 · 高音怎么来？','声带振动频率提高，音高就上升。环甲肌参与拉长声带，甲杓肌参与调节长度、厚度和张力，两者会协同。','跟音阶唱到舒服的高度，找突然断开或变紧的那一步。把位置记下来给老师听，不凭录音猜是哪一块肌肉。'],
    ['共鸣 · 为什么音高一样，音色不同？','咽腔和口腔形状会改变不同频率的相对强弱。舌、唇、下颌参与塑形，软腭调节通往鼻腔的通道。','比较同一音高的哼鸣和元音。体感可以帮助记住动作，听感则要靠录音和老师复核。']
  ];
  all('[data-part]').forEach(btn=>btn.onclick=()=>{
    all('[data-part]').forEach(b=>b.classList.toggle('chosen',b===btn));
    const [name,text,test]=organs[+btn.dataset.part];
    $('partInfo').replaceChildren();
    for(const [tag,s] of [['h3',name],['p',text],['small',test]]){
      const e=el(tag);e.textContent=s;$('partInfo').append(e)
    }
  });
  const route=['breath','oeng','body','journal'];
  function showUnit(id){
    quiet();if(id!=='breath')pause();
    all('.unit').forEach(u=>u.hidden=u.id!==id);
    all('[data-unit]').forEach(b=>{b.classList.toggle('chosen',b.dataset.unit===id);b.setAttribute('aria-pressed',String(b.dataset.unit===id))});
    if(id==='journal')history()
  }
  function routeTo(id){
    if(location.hash==='#'+id)showUnit(id);else location.hash=id
  }
  function switchTab(){
    const id=location.hash.slice(1);
    if(route.includes(id)){
      showUnit(id);all('nav button')[3].click();
      requestAnimationFrame(()=>document.querySelector('nav').scrollIntoView({block:'start'}))
    }else if(['listen','words','week',''].includes(id)){
      all('nav button')[Math.max(0,['listen','words','week'].indexOf(id))].click()
    }
  }
  all('[data-unit],[data-open]').forEach(b=>b.onclick=()=>routeTo(b.dataset.unit||b.dataset.open));
  all('nav button').forEach((b,i)=>b.addEventListener('click',()=>{
    if(i!==3)pause();
    const dest=i===3?document.querySelector('#studio .unit:not([hidden])').id:['listen','words','week'][i];
    if(location.hash!=='#'+dest)window.history.replaceState(null,'','#'+dest)
  }));
  window.addEventListener('hashchange',switchTab);
  openDate(dayKey);paint();refreshStats();$('body').querySelector('[data-part="2"]').click();showUnit('breath');
  if(location.hash)switchTab()
})();
