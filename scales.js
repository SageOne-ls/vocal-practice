'use strict';

// Fixed Do. Offsets are in semitones from A2, including the octave above A3.
const scales = (() => {
  // Spell each major scale in its own key, including C♯ in A and D♭ in D♭.
  const pitches = [
    'A2 B2 C♯3 D3 E3',   'B♭2 C3 D3 E♭3 F3', 'B2 C♯3 D♯3 E3 F♯3',
    'C3 D3 E3 F3 G3',    'D♭3 E♭3 F3 G♭3 A♭3', 'D3 E3 F♯3 G3 A3',
    'E♭3 F3 G3 A♭3 B♭3', 'E3 F♯3 G♯3 A3 B3', 'F3 G3 A3 B♭3 C4',
    'F♯3 G♯3 A♯3 B3 C♯4', 'G3 A3 B3 C4 D4'
  ].map(row => row.split(' '));
  const keys = pitches.map(row => row[0]);
  const degrees = '1 ♭2 2 ♭3 3 4 ♯4 5 ♭6 6 ♭7 7'.split(' ');
  const steps = [0,2,4,5,7,5,4,2,0];
  const noteMs = 700;
  const initial = keys.indexOf('E3');
  const groups = keys.map((name, i) => [
    0, steps.length * noteMs / 1000, '钢琴找音 · A2 – D4',
    name + ' → ' + pitches[i][4] + ' → ' + name,
    i < initial ? '按课堂音型向低处补齐。先听一遍，再用「呼」跟唱。'
                : '课堂练习的第 ' + (i-initial+1) + ' 组。用「呼」跟唱，上行和回落尽量连贯。'
  ]);

  // Generate only the selected phrase. Native audio playback keeps seek, rate
  // and pitch preservation identical to imported classroom clips.
  const cache = new Map();
  function sound(root, single = false) {
    const id = (single ? 'key' : 'group') + root;
    if (cache.has(id)) return cache.get(id);
    const rate = 16000, count = single ? rate * 1.6 : rate * noteMs / 1000;
    const offsets = single ? [0] : steps;
    const bytes = count * offsets.length * 2;
    const pcm = new DataView(new ArrayBuffer(44 + bytes));
    function tag(at, word) {
      for (let i=0; i<word.length; i++) pcm.setUint8(at+i, word.charCodeAt(i));
    }
    tag(0,'RIFF'); tag(8,'WAVEfmt '); tag(36,'data');
    for (const [at,value] of [[4,36+bytes],[16,16],[24,rate],[28,rate*2],[40,bytes]])
      pcm.setUint32(at,value,true);
    for (const [at,value] of [[20,1],[22,1],[32,2],[34,16]])
      pcm.setUint16(at,value,true);
    offsets.forEach((step,k) => {
      const frequency = 110 * 2 ** ((root+step)/12);
      for (let i=0; i<count; i++) {
        const t = i/rate, a = 2*Math.PI*t*frequency;
        const harmonics = Math.sin(a) + .48*Math.exp(-2*t)*Math.sin(2*a) +
          .265*Math.exp(-3*t)*Math.sin(3*a) + .115*Math.exp(-5*t)*Math.sin(4*a) +
          .07*Math.exp(-6*t)*Math.sin(5*a);
        const envelope = Math.min(1,t/.007,(count-i)/rate/.09)*Math.exp(-1.7*t);
        pcm.setInt16(44+2*(k*count+i), Math.round(15800*harmonics*envelope), true);
      }
    });
    const url = URL.createObjectURL(new Blob([pcm],{type:'audio/wav'}));
    cache.set(id,url);
    return url;
  }
  function setup() {
    groups.forEach((_,i) => $('rootKey').add(new Option(keys[i]+' 起音',i)));
    $('rootKey').onchange = () => {
      if (busy()) $('rootKey').value=ix;
      else show(Number($('rootKey').value));
    };
    $('lower').onclick = () => show(ix-1);
    $('higher').onclick = () => show(ix+1);
    $('fromA').onclick = () => runFrom(0);
    $('fromE').onclick = () => runFrom(initial);
    $('climb').onchange = () => {
      if (rest) stopLesson();
      if ($('climb').checked) $('loop').checked=false;
    };
    function runFrom(root) {
      if (busy()) return;
      $('climb').checked=true;
      $('loop').checked=false;
      show(root,true);
    }
  }
  function render(root) {
    $('rootKey').value = root;
    $('lower').disabled = root===0;
    $('higher').disabled = root===groups.length-1;
    $('stamp').textContent = (root+1)+' / '+groups.length;
    $('score').replaceChildren();
    for (const step of steps) {
      const n = root + step, btn = el('button'), digit = el('b'), key = el('span');
      digit.textContent = degrees[n%12];
      digit.classList.toggle('octave',n>=12);
      key.textContent = pitches[root][steps.indexOf(step)];
      btn.setAttribute('aria-label','听 '+key.textContent);
      btn.append(digit,key);
      btn.onclick = async () => {
        if (busy()) return;
        quiet();
        const token = seq;
        jp.src = sound(n,true);
        btn.classList.add('now');
        jp.onended = () => btn.classList.remove('now');
        try { await jp.play() }
        catch { if (token===seq) { halt(); message.textContent='单音播放失败，请重试。' } }
      };
      $('score').append(btn);
    }
  }
  function highlight(seconds) {
    const active = Math.floor(seconds*1000/noteMs);
    Array.from($('score').children).forEach((btn,i)=>btn.classList.toggle('now', i===active));
  }
  return {groups,initial,steps,sound,setup,render,highlight};
})();
