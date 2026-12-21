'use strict';
let clips=[],targets=[];
const $=id=>document.getElementById(id), all=q=>[...document.querySelectorAll(q)], el=t=>document.createElement(t);
const clock=x=>[Math.floor(x/60),Math.floor(x%60)].map(n=>('0'+n).slice(-2)).join(':');

const player=new Audio(),mine=$('mine'),jp=new Audio();
let ix=0,rest=0,seq=0,rec=null,requesting=false;
function busy(){return requesting||rec?.state==='recording'}
function stopLesson(){player.pause();if(!installed)scales.highlight(-1);clearTimeout(rest);rest=0;$('play').textContent='▶ 播放'}
function halt(){seq++;jp.pause();jp.onended=null;all('#glyphs .now, #score .now').forEach(e=>e.classList.remove('now'))}
function quiet(){stopLesson();halt();mine.pause()}
function show(ix2,play=false){
 if(busy())return;
 quiet();ix=ix2;let [a,b,t,n,d]=clips[ix];$('tag').textContent=t;$('title').textContent=n;$('desc').textContent=d;
 const current=installed?(trackURLs.length===1?trackURLs[0]:trackURLs[ix]):scales.sound(ix);if(player.getAttribute('src')!==current)player.src=current;
 $('stamp').textContent=clock(a)+' – '+clock(Math.round(b));$('seek').max=b-a;$('seek').value=0;$('progress').textContent='00:00';$('dur').textContent=clock(Math.round(b-a));
 all('#clips button').forEach((e,i)=>e.classList.toggle('active',i===ix));
 if(!installed)scales.render(ix);
 if(ix<targets.length){$('base').value=ix;draw()} if(play)start(true)
}
function start(reset){
 if(busy())return;quiet();let [a,b]=clips[ix];if(reset||+$('seek').value>=b-a-.04)$('seek').value=0;
 player.currentTime=a+(+$('seek').value);player.playbackRate=+$('rate').value;
 $('play').textContent='Ⅱ 暂停';player.play().catch(e=>{if(e.name!=='AbortError'){stopLesson();$('packState').textContent='播放失败，请用 Chrome 打开或重新导入音频。'}})
}
function end(){
 stopLesson();$('seek').value=0;$('progress').textContent='00:00';
 if($('loop').checked){$('play').textContent='停止跟唱';rest=setTimeout(()=>start(true),12000)}
 else if(!installed && $('climb').checked && ix+1<clips.length){
   $('play').textContent='停止连练';
   rest=setTimeout(()=>show(ix+1,true),2000);
 }
}
setInterval(()=>{if(player.paused)return;const [a,b]=clips[ix];let n=Math.max(0,player.currentTime-a);$('seek').value=n;$('progress').textContent=clock(n);if(!installed)scales.highlight(n);if(player.currentTime>=b&&!player.ended)end()},35);
player.onended=()=>{if(player.ended)end()};$('loop').onchange=()=>{if(rest)stopLesson();if($('loop').checked)$('climb').checked=false};$('play').onclick=()=>player.paused&&!rest?start(false):stopLesson();$('again').onclick=()=>start(true);
$('rate').onchange=()=>player.playbackRate=+$('rate').value;
$('seek').oninput=()=>{if(rest)stopLesson();player.currentTime=clips[ix][0]+Number($('seek').value);$('progress').textContent=clock(+$('seek').value)};

all('nav button').forEach((btn,i)=>btn.onclick=()=>{quiet();all('nav button').forEach((b,j)=>b.classList.toggle('active',j===i));all('article section').forEach((s,j)=>s.hidden=i!==j)});
const songs=[
 ['李克勤 · 粤语','https://www.feitsui.com/zh-hans/lyrics/154','月半小夜曲\n分手　她佔有　每刻','先听「月」jyut6 和「曲」kuk1。前者收 -t，后者收 -k，收住就停，别在后面多加一个元音。'],
 ['张学友 · 粤语版 · 自练','https://www.feitsui.com/zh-hant/lyrics/51','愛是永恆\n不　終　百　樣　痛','留心「永」wing5 和「恆」hang4 的 -ng 鼻尾。再交替念「不」bat1 和「百」baak3，对比 -t 和 -k。以粤语版原唱核对整句。']
];
let song=-1,lines=songs.map(s=>s[2]),choices=[{},{}],units=[];
function change(i){
 if(song>=0)lines[song]=$('line').value;song=i;quiet();$('singer').textContent=songs[i][0];$('source').href=songs[i][1];$('line').value=lines[i];$('tip').textContent=songs[i][3];all('#songs button').forEach((e,j)=>e.classList.toggle('active',i===j));render()
}
all('#songs button').forEach((e,i)=>e.onclick=()=>change(i));
$('sample').onclick=()=>{$('line').value=songs[song][2];choices[song]={};render()};$('line').oninput=()=>{choices[song]={};render()};
function render(){
 halt();units=[];$('glyphs').replaceChildren();$('msg').textContent='';
 for(const c of $('line').value){
 if(c==='\n'){let d=el('div');d.className='blank';$('glyphs').append(d);continue}
 if(/[\p{P}\p{Z}\s]/u.test(c))continue;
 let cell=el('div'),b=el('button'),a=chars[c]||[],i=units.length,x={cell,j:choices[song][i]||a[0],c};units.push(x);b.textContent=c;b.onclick=()=>say(i,false);cell.append(b);
 if(a.length>1){let s=el('select');s.ariaLabel=c+' 的读音';a.forEach(j=>s.add(new Option(j,j)));s.value=x.j;s.onchange=()=>{choices[song][i]=x.j=s.value;cell.classList.toggle('missing',!sounds[x.j]);say(i,false)};cell.append(s)}
 else{let k=el('span');k.textContent=x.j||'未收录';cell.append(k)}
 cell.classList.toggle('missing',!sounds[x.j]);$('glyphs').append(cell)
 }
}
function say(i,chain){
 if(busy())return;quiet();let token=seq;$('msg').textContent='';
 async function next(){
 if(seq!==token||i>=units.length)return;
 let {j,c,cell}=units[i++];if(!sounds[j]){$('msg').textContent='「'+c+'」缺少单音，请核对这个字。';return}
 cell.classList.add('now');
 try{
   const data=await pronunciation(j);if(token!==seq)return;
   jp.src='data:audio/ogg;base64,'+data;
   jp.onended=()=>{cell.classList.remove('now');if(chain)setTimeout(next,190)};
   await jp.play()
 }catch{if(token===seq){halt();$('msg').textContent='单音未播放，请检查网络后再点一次。'}}

 }next()
}
$('read').onclick=()=>say(0,true);$('halt').onclick=halt;


const curves=[];
let own=[],context,version=0,currentURL='',timer,limit;
function contour(buf){
 // Downsample mono, then estimate periodicity in 60 ms windows. Gaps mean uncertain pitch.
 const src=buf.getChannelData(0),ratio=buf.sampleRate/8000,data=new Float32Array(Math.floor(Math.min(45,buf.duration)*8000));
 for(let i=0;i<data.length;i++){let n=Math.floor(i*ratio),end=Math.floor((i+1)*ratio);while(n<end)data[i]+=src[n++]/ratio}
 const out=[];let peak=0;
 for(let k=0;k+600<data.length;k+=320){
 let en=0;for(let i=0;i<480;i++)en+=data[k+i]**2;peak=Math.max(peak,en);
 let best=0,lag=0;
 if(en>.00005)for(let d=14;d<=108;d++){
 let c=0,e=en;for(let i=k;i<k+480;i++){c+=data[i]*data[i+d];e+=data[i+d]**2}
 const val=2*c/e*(1-.0012*d);if(val>best){best=val;lag=d}
 }
 out.push([best>.60?69+12*Math.log2(8000/lag/440):null,en]);
 }
 const raw=out.map(([v,e])=>e>.005*peak?v:null),p=raw.map((v,i)=>{
 if(v===null)return null;let a=raw.slice(Math.max(0,i-2),i+3).filter(t=>t!==null).sort((x,y)=>x-y);return a.length>=3?a[Math.floor(a.length/2)]:null
 });
 const ok=p.filter(v=>v!==null);if(ok.length<10)return [];
 const center=ok.sort((x,y)=>x-y)[Math.floor(ok.length/2)];
 return p.slice(p.findIndex(v=>v!==null),p.length-[...p].reverse().findIndex(v=>v!==null)).map(v=>v===null||Math.abs(v-center)>11?null:v-center)
}
function draw(){
 const c=$('plot').getContext('2d');c.clearRect(0,0,700,285);
 c.strokeStyle='#dbdfd4';c.lineWidth=2;for(let y=42;y<260;y+=50){c.beginPath();c.moveTo(12,y);c.lineTo(688,y);c.stroke()}
 function line(a,color){if(!a?.length)return;c.strokeStyle=color;c.lineWidth=5;c.lineCap='round';c.beginPath();let prev=null;
 a.forEach((v,i)=>{if(v!==null){const x=16+668*i/(a.length-1),y=142-v*11;if(prev===null||Math.abs(v-prev)>5)c.moveTo(x,y);else c.lineTo(x,y)}prev=v});c.stroke()}
 line(curves[+$('base').value],'#127360');line(own,'#d27633')
}
$('base').onchange=draw;$('ref').onclick=()=>start(true);
async function compare(blob){
 const n=++version;own=[];draw();$('analysis').textContent='正在本机分析前 45 秒…';
 try{
 context??=new AudioContext();
 for(let i=0;i<targets.length;i++)if(!curves[i]){const curve=contour(await context.decodeAudioData(Uint8Array.from(atob(targets[i]),c=>c.charCodeAt(0)).buffer));if(version!==n)return;curves[i]=curve}
 const data=await context.decodeAudioData(await blob.arrayBuffer());if(version!==n)return;own=contour(data);draw();
 $('analysis').textContent=own.length&&!curves[0]?'橙线显示个人音高变化。单独的录音没有标准对照线。':own.length?'只适合一次无伴奏的「呼」。两条线分别按中间音高和总时长对齐，每格约 4.5 个半音。断线也可能是气声、噪音或检测误差。图上看不出气流大小。':'没有足够清晰的音高。请回听原声，或录一遍单独的「呼」。'
 }catch(e){if(version===n)$('analysis').textContent='无法分析该录音。可改用短 WAV 文件，或直接回听。'}
}
function take(blob,name){
 quiet();if(currentURL)URL.revokeObjectURL(currentURL);currentURL=URL.createObjectURL(blob);mine.src=currentURL;$('save').href=currentURL;$('save').download=name;$('take').hidden=false;$('status').textContent='';compare(blob)
}
mine.onplay=()=>{if(busy()){mine.pause();return}halt();stopLesson()};
$('file').onchange=e=>{const f=e.target.files[0];if(f&&!busy()){if(f.size>30e6)$('status').textContent='请选择 30 MB 以内的短录音。';else take(f,f.name)}e.target.value=''};
function resetRec(){clearInterval(timer);clearTimeout(limit);$('rec').textContent='● 开始录音';$('rec').className='go';$('file').disabled=false;requesting=false}
$('rec').onclick=async()=>{
 if(requesting)return;if(busy()){rec.stop();return}
 quiet();requesting=true;$('file').disabled=true;$('status').textContent='请允许浏览器访问麦克风。';let stream;
 try{
 stream=await navigator.mediaDevices.getUserMedia({audio:{autoGainControl:false,echoCancellation:false,noiseSuppression:false}});
 const parts=[];rec=new MediaRecorder(stream);rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
 rec.onstop=()=>{stream.getTracks().forEach(t=>t.stop());resetRec();if(!parts.length){$('status').textContent='没有收到录音。';return}
 const b=new Blob(parts,{type:parts[0].type});take(b,'声乐练习-'+Date.now()+(b.type.includes('mp4')?'.m4a':b.type.includes('ogg')?'.ogg':'.webm'))};
 rec.start();requesting=false;let t=Date.now();$('status').textContent='正在录音…';$('rec').textContent='■ 停止录音';$('rec').className='stop';
 timer=setInterval(()=>$('status').textContent='正在录音　'+clock((Date.now()-t)/1000),250);
 limit=setTimeout(()=>{if(rec.state==='recording')rec.stop()},45000)
 }catch(e){stream?.getTracks().forEach(t=>t.stop());resetRec();$('status').textContent='无法访问麦克风。可以用手机语音备忘录录好，再导入。'}
};
window.addEventListener('pagehide',()=>{if(rec?.state==='recording')rec.stop();quiet()});
const plan=[
 ['留一份起点','听音阶或课堂示范，用舒服的高度录一个「呼」。两首歌各分四段，清读第一段。'],
 ['听起音','起音轻一点，观察上行时有没有突然冲响。两首歌分别清读第二段，标出不确定的字。'],
 ['听最高音','先听参考音，再唱一遍。清读两首歌的第三段，专听字尾。'],
 ['听下行','从最高处回到起点，听有没有突然断掉。清读第四段，各挑三个难字。'],
 ['把字连起来','先念最难的短句，回听和原唱的差异。两首歌各连读一遍，时间不够可以分开。'],
 ['把字放进旋律','试着听同一个字的两种音色。每首选一句先念再唱，留意唱的时候漏掉了哪个字尾。'],
 ['复盘或休息','回听第一天和现在的同一练习，选一遍舒服的和一遍有疑问的。写下要请老师确认的一件事。']
];
const key='vocal-practice-week-one',labels=['听示范并检查体感','月半小夜曲','愛是永恆','回听与记录'];
let logs=plan.map(()=>({done:[],note:''})),day=0;
try{let d=JSON.parse(localStorage.getItem(key));if(d?.length===7)logs=d}catch{}
function persist(){try{localStorage.setItem(key,JSON.stringify(logs));$('saved').textContent='已存到当前浏览器'}catch{$('saved').textContent='请导出保存'}}
function setDay(i){day=i;all('#days button').forEach((e,j)=>e.classList.toggle('active',i===j));$('task').textContent='第 '+(1+i)+' 天 · '+plan[i][0];$('todo').textContent=plan[i][1];$('note').value=logs[i].note;$('checks').replaceChildren();
 labels.forEach((t,j)=>{let l=el('label'),x=el('input');x.type='checkbox';x.checked=!!logs[day].done[j];x.onchange=()=>{logs[day].done[j]=x.checked;persist()};l.className='entry';l.append(x,' '+t);$('checks').append(l)})}
plan.forEach((a,i)=>{let e=el('button');e.textContent=['一','二','三','四','五','六','日'][i];e.onclick=()=>setDay(i);$('days').append(e)});
$('note').oninput=()=>{logs[day].note=$('note').value;persist()};
$('export').onclick=()=>{let s=logs.map((d,i)=>'## 第 '+(1+i)+' 天 · '+plan[i][0]+'\n'+labels.map((t,j)=>'- ['+(d.done[j]?'x':' ')+'] '+t).join('\n')+'\n\n'+d.note).join('\n\n');let a=el('a');a.href=URL.createObjectURL(new Blob([s],{type:'text/plain;charset=utf-8'}));a.download='声乐练习记录-第一周.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};



// Never load local HTML as a document. Only read the three data fields of the old export.
const message = $('packState');
let installed=null, trackURLs=[], db=null;
function displayClips(){
  $('clips').replaceChildren();
  clips.forEach(([a,b,t,n],i)=>{
    const button=el('button');
    for (const [tag,word] of [['time',clock(a)],['span',n],['small',t]]){
      const child=el(tag);child.textContent=word;button.append(child)
    }
    button.onclick=()=>show(i,true);
    $('clips').append(button)
  });
}
function applyPack(pack){
  quiet(); version++;curves.length=0;
  trackURLs.forEach(url=>URL.revokeObjectURL(url));
  installed=pack;
  trackURLs=pack?pack.audio.map(b=>URL.createObjectURL(b)):[];
  for(const id of ['runs','scalePanel','climbLabel']) $(id).hidden=!!pack;
  document.querySelector('.wave').hidden=!pack;
  $('toScale').hidden=!pack;
  $('base').value='0';
  clips=pack?pack.clips:scales.groups;
  targets=pack?pack.targets:[];
  $('base').hidden=targets.length<2;
  $('refline').textContent=targets.length?'● 老师':pack?'':'● 音阶';
  if(!targets.length&&!pack)curves[0]=scales.steps.flatMap(x=>Array(12).fill(x-4));
  $('clearPack').hidden=!pack;
  $('pick').textContent=pack?'新增课堂':'导入课堂';
  $('packHelp').hidden=!!pack;
  $('listCard').hidden=!pack;
  $('ref').textContent=pack?'听选中片段':'听音阶';
  displayClips();show(pack?0:scales.initial);draw();
  if(currentURL)fetch(currentURL).then(r=>r.blob()).then(compare).catch(()=>{})
}
function extract(text, prefix, suffix){
  const p=text.indexOf(prefix), q=text.indexOf(suffix,p+prefix.length);
  if(p<0||q<0)throw Error('文件不符合课堂格式');
  return JSON.parse(text.slice(p+prefix.length,q))
}
function unpackAudio(base64,type){
  if(typeof base64!=='string')throw Error();
  const chunks=[];
  for(let i=0;i<base64.length;i+=262144){
    let raw=atob(base64.slice(i,i+262144)), output=new Uint8Array(raw.length);
    for(let j=0;j<raw.length;j++)output[j]=raw.charCodeAt(j);
    chunks.push(output)
  }
  return new Blob(chunks,{type})
}
function duration(b){
  return new Promise((resolve,reject)=>{
    const a=new Audio(),u=URL.createObjectURL(b);
    const done=()=>{clearTimeout(timer);URL.revokeObjectURL(u); const length=a.duration;
      a.removeAttribute('src'); Number.isFinite(length)&&length>0?resolve(length):reject(Error())};
    const timer=setTimeout(done,10000);
    a.onloadedmetadata=done;a.onerror=done;a.preload='metadata';a.src=u
  })
}
async function readPack(files){
  if(files.reduce((s,f)=>s+f.size,0)>75000000||files.length>12)throw Error();
  if(files.length===1&&!/\.(m4a|mp3|wav|ogg|aac|webm)$/i.test(files[0].name)){
    const f=files[0];
    const header=await f.slice(0,65536).text();
    const rows=extract(header,'const clips=',',chars=');
    // Skip the 25 MB dictionary in the middle of the export.
    const tail=await f.slice(Math.max(0,f.size-14000000)).text();
    const src=extract(tail,',lesson=',';');
    const refs=extract(tail,'const targets=',',curves=');
    if(!Array.isArray(refs)||refs.length!==2||!refs.every(x=>typeof x==='string'&&x.startsWith('UklGR')&&x.length<2000000))throw Error();
    const audio=unpackAudio(src,'audio/mp4'),len=await duration(audio);
    if(!Array.isArray(rows)||!rows.length||rows.length>100)throw Error();
    for(const row of rows){
      if(!Array.isArray(row)||row.length!==5)throw Error();
      const [a,b,...parts]=row;
      if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<=a||b>len+.5||!parts.every(v=>typeof v==='string'&&v.length<500))throw Error()
    }
    return {clips:rows,audio:[audio],targets:refs}
  }
  const audio=files.sort((a,b)=>a.name.localeCompare(b.name));
  const rows=[];
  for (const file of audio){
    if(!/\.(m4a|mp3|wav|ogg|aac|webm)$/i.test(file.name))throw Error();
    const len=await duration(file);
    rows.push([0,len,'本机音频',file.name.replace(/\.[^.]+$/,''),'回听这一段，选一个细节跟练。'])
  }
  const targets=[];
  if(/^01 .*\.wav$/i.test(audio[0].name)&&/^02 .*\.wav$/i.test(audio[1]?.name)&&audio[0].size<1e6&&audio[1].size<1e6){
    for (let f of audio.slice(0,2)) targets.push(await new Promise((res,rej)=>{
      const r=new FileReader();r.onload=()=>res(r.result.split(',')[1]);r.onerror=rej;r.readAsDataURL(f)
    }))
  }
  return {clips:rows,audio,targets}
}
function database(){
  return new Promise((resolve,reject)=>{
    const r=indexedDB.open('vocal-practice-local-v1',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('class');
    r.onsuccess=()=>resolve(r.result);r.onerror=reject
  })
}
function access(op){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('class','readwrite'), req=op(tx.objectStore('class'));
    tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(Error())
  })
}
// Store a small index alongside the original "current" entry. Keep legacy recordings
// in place. Each catalog change commits the audio and its index together.
let catalog=[],selected='';
function refreshCatalog(){
  const select=$('classes');
  select.replaceChildren();
  select.add(new Option('钢琴找音 · A2 – D4',''));
  if(!selected && installed)select.add(new Option('当前未保存','temporary'));
  for(const item of catalog)select.add(new Option(item.title,item.key));
  select.value=(!selected && installed)?'temporary':selected;
  select.hidden=!catalog.length;
}
async function saveLesson(pack,title){
  const key='lesson-'+Date.now()+'-'+Math.random().toString(36).slice(2);
  const items=[{key,title},...catalog];
  await access(s=>{
    s.add(pack,key);
    return s.put({items,selected:key},'catalog')
  });
  catalog=items;selected=key
}
async function openLesson(key){
  const pack=key?await access(s=>s.get(key)):null;
  if(key&&!pack)throw Error();
  await access(s=>s.put({items:catalog,selected:key},'catalog'));
  selected=key;applyPack(pack);refreshCatalog();
  message.textContent=pack?'本机已保存 '+clips.length+' 段。':'课堂副本已清除。'
}
function lockPack(flag){
  $('toScale').disabled=$('classes').disabled=$('pick').disabled=$('pack').disabled=$('clearPack').disabled=$('rec').disabled=flag
}
$('toScale').onclick=()=>{
  if(busy())return;
  $('classes').value='';
  $('classes').dispatchEvent(new Event('change'));
};
$('classes').onchange=async e=>{
  if(busy()){refreshCatalog();return}
  lockPack(true);
  try{
    if(!e.target.value){
      selected='';applyPack(null);refreshCatalog();message.textContent='';
      if(db)await access(s=>s.put({items:catalog,selected:''},'catalog'));
    }else await openLesson(e.target.value)
  }
  catch{refreshCatalog();message.textContent='读取失败，请重试或重新导入原件。'}
  finally{lockPack(false)}
};
$('pick').onclick=()=>$('pack').click();
$('pack').onchange=async e=>{
  const files=[...e.target.files];e.target.value='';
  if(!files.length||busy())return;
  quiet();lockPack(true);message.textContent='正在本机读取…';
  try{
    const pack=await readPack(files);
    const title=new Date().toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+' · '+files[0].name;
    selected='';applyPack(pack);
    message.textContent='已导入 '+clips.length+' 段。浏览器未保存，请保留原文件。';
    if(db)try{
      await saveLesson(pack,title);
      message.textContent='已保存 '+clips.length+' 段到本机浏览器。'
    }catch{}
    refreshCatalog()
  }catch{message.textContent='请选择旧版课堂 HTML 或本机音频。每次最多 12 个文件，总大小不超过 75 MB。'}
  finally{lockPack(false)}
};
$('clearPack').onclick=async()=>{
  if(busy()||!confirm('清除当前这一堂的本机副本？其他课堂和原文件会保留。'))return;
  lockPack(true);
  try{
    if(db&&selected){
      const items=catalog.filter(x=>x.key!==selected);
      await access(s=>{
        s.delete(selected);
        return s.put({items,selected:items[0]?.key||''},'catalog')
      });
      catalog=items
    }
    if(catalog.length)await openLesson(catalog[0].key);
    else{selected='';applyPack(null);refreshCatalog();message.textContent='课堂副本已清除。'}
  }catch{message.textContent='本机存储不可用，请刷新查看。'}
  finally{lockPack(false)}
};
async function restore(){
  lockPack(true);
  try{
    db=await database();
    const index=await access(s=>s.get('catalog'));
    if(index){
      catalog=index.items;
      if(index.selected)await openLesson(index.selected)
    }else if(await access(s=>s.count('current'))){
      catalog=[{key:'current',title:'首次导入的课堂'}];
      await openLesson('current')
    }
    refreshCatalog()
  }catch{message.textContent='当前浏览器无法读取课堂存储，请保留原文件。'}
  finally{lockPack(false)}
}


const loaded=new Map();
async function pronunciation(j){
  let part=sounds[j];
  if(!loaded.has(part)){
    const req=fetch('./sounds/'+part+'.json').then(r=>{if(!r.ok)throw Error();return r.json()});
    loaded.set(part,req);req.catch(()=>loaded.delete(part))
  }
  return (await loaded.get(part))[j]
}
scales.setup();setDay(0);change(0);applyPack(null);restore();
$('jump').onclick=()=>{$('rec').scrollIntoView({block:'center',behavior:'smooth'})};
