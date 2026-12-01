/* ---------- engine ---------- */
const cache={};
function geo(n,k){
  const key=n+'x'+k;if(cache[key])return cache[key];
  const lines=[],through=Array.from({length:n*n},()=>[]);
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)for(const[dr,dc]of[[0,1],[1,0],[1,1],[1,-1]]){
    const er=r+dr*(k-1),ec=c+dc*(k-1);
    if(er<0||er>=n||ec<0||ec>=n)continue;
    const l=Array.from({length:k},(_,i)=>(r+dr*i)*n+c+dc*i);
    lines.push(l);l.forEach(i=>through[i].push(l));
  }
  return cache[key]={n,k,lines,through};
}
const other=p=>p==='X'?'O':'X';
const empties=b=>b.reduce((a,v,i)=>(v||a.push(i),a),[]);
const pick=a=>a[Math.floor(Math.random()*a.length)];
function winner(b,g){
  for(const l of g.lines){const w=b[l[0]];if(w&&l.every(i=>b[i]===w))return{who:w,line:l}}
  return b.every(Boolean)?{who:'draw',line:[]}:null;
}
function winningCells(b,g,p){
  const out=new Set();
  for(const l of g.lines){let own=0,gap=-1,bad=false;
    for(const i of l){if(b[i]===p)own++;else if(b[i])bad=true;else gap=i}
    if(!bad&&own===g.k-1)out.add(gap);}
  return[...out];
}
const W=[0,1,12,140,2000,20000];
function moveValue(b,g,i,p){
  let s=0;
  for(const l of g.through[i]){let a=0,o=0;
    for(const j of l){if(b[j]===p)a++;else if(b[j])o++}
    if(!o)s+=W[a+1];if(!a)s+=W[o+1]*.85;}
  const m=(g.n-1)/2;
  return s-(Math.abs(Math.floor(i/g.n)-m)+Math.abs(i%g.n-m))*.1;
}
const candidates=(b,g,p,limit)=>empties(b).map(i=>[i,moveValue(b,g,i,p)]).sort((a,c)=>c[1]-a[1]).slice(0,limit).map(a=>a[0]);
function evaluate(b,g,p){
  const q=other(p);
  if(winningCells(b,g,p).length)return 90000;
  const threats=winningCells(b,g,q).length;
  if(threats>1)return -80000;
  let s=threats?-200:0;
  for(const l of g.lines){let a=0,o=0;
    for(const i of l){if(b[i]===p)a++;else if(b[i]===q)o++}
    if(!o)s+=W[a];if(!a)s-=W[o]*.9;}
  return s;
}
function search(b,g,p,depth,alpha,beta){
  if(!b.includes(''))return 0;
  if(depth===0)return evaluate(b,g,p);
  if(winningCells(b,g,p).length)return 100000+depth;
  const must=winningCells(b,g,other(p));
  for(const i of(must.length?[must[0]]:candidates(b,g,p,8))){
    b[i]=p;const s=-search(b,g,other(p),depth-1,-beta,-alpha);b[i]='';
    if(s>alpha)alpha=s;
    if(alpha>=beta)break;
  }
  return alpha;
}
function solve3(b,g,p,d){ // exact value for the 3x3 board, from the player to move
  const w=winner(b,g);
  if(w)return w.who==='draw'?0:(w.who===p?10-d:d-10);
  let best=-99;
  for(const i of empties(b)){b[i]=p;best=Math.max(best,-solve3(b,g,other(p),d+1));b[i]=''}
  return best;
}
function forced(b,g,p,d){ // a move that starts a win by repeated threats, or null
  const wins=winningCells(b,g,p);if(wins.length)return wins[0];
  const q=other(p);if(d<1||winningCells(b,g,q).length)return null;
  for(const i of empties(b)){
    if(!g.through[i].some(l=>l.reduce((n,j)=>n<0||b[j]===q?-1:n+(b[j]===p),0)===g.k-2))continue;
    b[i]=p;const t=winningCells(b,g,p);let ok=t.length>1;
    if(t.length===1){b[t[0]]=q;ok=!winningCells(b,g,q).length&&forced(b,g,p,d-1)!==null;b[t[0]]=''}
    b[i]='';
    if(ok)return i;
  }
  return null;
}
function bestMove(b,g,p,depth,vision=0){
  const wins=winningCells(b,g,p);if(wins.length)return pick(wins);
  const blocks=winningCells(b,g,other(p));if(blocks.length)return blocks[0];
  if(g.n===3){
    let best=-99,m=[];
    for(const i of empties(b)){b[i]=p;const s=-solve3(b,g,other(p),1);b[i]='';
      if(s>best){best=s;m=[i]}else if(s===best)m.push(i)}
    return pick(m);
  }
  if(!b.some(Boolean))return Math.floor(g.n*g.n/2);
  let pool=candidates(b,g,p,12);
  if(vision){
    const own=forced(b,g,p,vision);if(own!==null)return own;
    const safe=i=>{b[i]=p;const ok=forced(b,g,other(p),vision)===null;b[i]='';return ok};
    let ok=pool.filter(safe);
    if(!ok.length)ok=candidates(b,g,p,g.n*g.n).filter(safe).slice(0,12);
    if(ok.length)pool=ok;
  }
  let best=-Infinity,move;
  for(const i of pool){
    const tie=moveValue(b,g,i,p)*.01;
    b[i]=p;const s=-search(b,g,other(p),depth-1,-Infinity,Infinity)+tie;b[i]='';
    if(s>best){best=s;move=i}
  }
  return move;
}

/* ---------- levels ---------- */
const CHAPTERS=[
  {name:'Rookie',n:3,k:3},{name:'Rival',n:5,k:4},{name:'Expert',n:6,k:4},{name:'Master',n:7,k:4}];
function levelInfo(L){
  const t=(L-1)/99,c=Math.floor((L-1)/25);
  return{L,c,...CHAPTERS[c],
    smart:.08+.89*Math.pow(t,.65),            // chance of playing its best move
    takeWin:Math.min(1,.35+.65*L/60),
    block:Math.min(1,.06+.94*L/55),
    depth:L<55?1:L<80?2:3,
    vision:L<32?0:L<46?1:L<62?2:L<82?4:6, // how far ahead it spots traps
    time:L<11?0:Math.round(30-(L-11)*20/89)}; // seconds per move
}
function aiMove(b,g,info,p='O'){
  const wins=winningCells(b,g,p);if(wins.length&&Math.random()<info.takeWin)return pick(wins);
  const blocks=winningCells(b,g,other(p));if(blocks.length&&Math.random()<info.block)return pick(blocks);
  if(Math.random()<info.smart)return bestMove(b,g,p,info.depth,info.vision);
  // a careless move: next to existing marks, ignoring any threats
  const free=empties(b),n=g.n;
  const near=free.filter(i=>b.some((v,j)=>v&&Math.abs((i/n|0)-(j/n|0))<2&&Math.abs(i%n-j%n)<2));
  return pick(near.length?near:free);
}

/* ---------- saved progress ---------- */
const KEY='ttt-save';
const fresh=()=>({unlocked:1,stars:{},stats:{wins:0,losses:0,draws:0,duels:0,streak:0,best:0},ach:[],
  set:{skin:'auto',sound:true},duo:{x:'Player 1',o:'Player 2',board:0,target:3,time:0}});
function merge(a,b){ // keep the furthest progress of both copies
  if(!b||typeof b!=='object')return a;
  a.unlocked=Math.min(100,Math.max(a.unlocked,Number(b.unlocked)||1));
  for(const[l,s]of Object.entries(b.stars||{}))if(+l>=1&&+l<=100)a.stars[+l]=Math.max(a.stars[+l]||0,Math.min(3,Number(s)||0));
  for(const k in a.stats)a.stats[k]=Math.max(a.stats[k],Number(b.stats&&b.stats[k])||0);
  if(Array.isArray(b.ach))a.ach=[...new Set([...a.ach,...b.ach.filter(x=>typeof x==='string')])];
  return a;
}
function adopt(raw){
  const s=merge(fresh(),raw);
  if(raw){Object.assign(s.set,raw.set);Object.assign(s.duo,raw.duo);if(raw.stats)s.stats.streak=Number(raw.stats.streak)||0}
  return s;
}
let save=fresh();
try{save=adopt(JSON.parse(localStorage.getItem(KEY)))}catch(e){}
function persist(){
  try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}
}

/* ---------- little helpers ---------- */
const $=id=>document.getElementById(id);
function el(tag,props={},...kids){
  const e=document.createElement(tag);
  for(const[k,v]of Object.entries(props)){if(k.startsWith('on'))e[k]=v;else if(k in e&&k!=='list')e[k]=v;else e.setAttribute(k,v)}
  e.append(...kids.filter(x=>x!==null&&x!==false));return e;
}
const btn=(label,fn,cls='')=>el('button',{type:'button',className:cls,onclick:()=>{tone('tap');fn()}},label);
let audio;
function tone(type){
  if(!save.set.sound)return;
  try{
    audio=audio||new(window.AudioContext||window.webkitAudioContext)();audio.resume();
    const notes={tap:[330],X:[520],O:[390],win:[523,659,784,1047],lose:[330,262,196],draw:[392,392],tick:[880]}[type];
    notes.forEach((f,i)=>{
      const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime+i*.11;
      o.type='triangle';o.frequency.value=f;v.gain.setValueAtTime(type==='tap'?.04:.12,t);v.gain.exponentialRampToValueAtTime(.001,t+.16);
      o.connect(v).connect(audio.destination);o.start(t);o.stop(t+.17);
    });
  }catch(e){}
}
let toastTimer;
function toast(msg){const t=$('toast');t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,2800)}
function confetti(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const c=$('confetti'),x=c.getContext('2d'),css=getComputedStyle(document.documentElement);
  c.width=innerWidth;c.height=innerHeight;
  const cols=['--x','--o','--gold','--primary'].map(v=>css.getPropertyValue(v));
  const bits=Array.from({length:110},()=>({x:Math.random()*c.width,y:-Math.random()*c.height*.5,v:2+Math.random()*4,d:Math.random()*2-1,a:Math.random()*6,c:pick(cols)}));
  const start=performance.now();
  (function frame(now){
    x.clearRect(0,0,c.width,c.height);
    if(now-start>2400)return;
    for(const b of bits){b.x+=b.d;b.y+=b.v;b.a+=.15;x.save();x.translate(b.x,b.y);x.rotate(b.a);x.fillStyle=b.c;x.fillRect(-4,-2,9,5);x.restore()}
    requestAnimationFrame(frame);
  })(start);
}
const SKINS=['auto','neon','wood'],SKIN_NAME={auto:'Classic',neon:'Neon',wood:'Wood'};
function applySkin(){
  if(!SKINS.includes(save.set.skin))save.set.skin='auto';
  if(save.set.skin==='auto')document.documentElement.removeAttribute('data-skin');else document.documentElement.setAttribute('data-skin',save.set.skin);
  $('theme').textContent='Theme: '+SKIN_NAME[save.set.skin];
  $('sound').textContent=save.set.sound?'Sound on':'Sound off';
}

/* ---------- achievements ---------- */
const totalStars=()=>Object.values(save.stars).reduce((a,b)=>a+b,0);
const AWARDS=[
  ['first','First victory','Beat any level',()=>save.stats.wins>0],
  ['streak','Hat trick','Win 3 level games in a row',()=>save.stats.best>=3],
  ['duo','Friendly rivalry','Finish a two-player round',()=>save.stats.duels>0],
  ['rook','Rookie graduate','Beat level 25',()=>save.stars[25]>0],
  ['rival','Rival defeated','Beat level 50',()=>save.stars[50]>0],
  ['expert','Expert eliminated','Beat level 75',()=>save.stars[75]>0],
  ['master','Grand master','Beat level 100',()=>save.stars[100]>0],
  ['stars','Star collector','Earn 75 stars',()=>totalStars()>=75],
  ['buzzer','Buzzer beater','Win with under 3 seconds on the clock',()=>false]];
function unlock(extra){
  for(const[id,name,,test]of AWARDS)if(!save.ach.includes(id)&&(test()||id===extra)){save.ach.push(id);toast('Achievement unlocked: '+name)}
}

/* ---------- screens ---------- */
let screen='home',game=null,match=null,tab=null;
function stopClocks(){if(game){clearTimeout(game.ai);clearTimeout(game.later);clearInterval(game.clock)}}
function go(name){
  stopClocks();if(name!=='game')game=null;
  screen=name;const v=$('view');v.textContent='';
  $('back').hidden=name==='home';
  ({home,duo:duoSetup,levels,awards,game:drawGame})[name](v);
}
const XSVG='<svg viewBox="0 0 100 100" class="sx" aria-hidden="true"><path pathLength="100" d="M22 22 L78 78"/><path pathLength="100" d="M78 22 L22 78"/></svg>';
const OSVG='<svg viewBox="0 0 100 100" class="so" aria-hidden="true"><path pathLength="100" d="M50 19 a31 31 0 1 1 -.1 0"/></svg>';
function modeCard(svg,title,sub,fn){
  const b=btn('',fn,'mode');const art=el('span',{className:'mark'});art.innerHTML=svg;
  b.append(art,el('span',{},el('b',{},title),el('small',{},sub)));return b;
}
function home(v){
  const h=el('h1');h.innerHTML='<span class="xc">Tic</span> Tac <span class="oc">Toe</span>';
  const bar=el('div',{className:'bar'},el('i'));bar.firstChild.style.width=totalStars()/3+'%';
  v.append(h,
    modeCard(XSVG,'Two players','Play a friend on this screen',()=>go('duo')),
    modeCard(OSVG,'100 levels',`Next up: level ${save.unlocked}`,()=>{tab=null;go('levels')}),
    el('div',{className:'field'},el('span',{},`${totalStars()} of 300 stars`),bar),
    btn('Achievements and stats',()=>go('awards')),
    el('p',{className:'muted'},'Your progress is saved in this browser.'));
}
const BOARDS=[{n:3,k:3},{n:5,k:4},{n:7,k:4},{n:9,k:5}];
function chips(label,options,current,set){
  const row=el('div',{className:'chips'});
  options.forEach(([val,text])=>{
    const b=btn(text,()=>{set(val);[...row.children].forEach(c=>c.setAttribute('aria-pressed',String(c===b)))});
    b.setAttribute('aria-pressed',String(val===current));row.append(b);
  });
  return el('div',{className:'field'},el('span',{},label),row);
}
function duoSetup(v){
  const d=save.duo;
  const name=(key,label,cls)=>{
    const i=el('input',{id:'name-'+key,value:d[key],maxLength:14,autocomplete:'off',oninput:()=>d[key]=i.value});
    return el('label',{className:'field'},el('span',{className:cls},label),i);
  };
  v.append(el('h2',{},'Two-player match'),
    el('div',{className:'duo'},name('x','Plays X','xc'),name('o','Plays O','oc')),
    chips('Board',BOARDS.map((b,i)=>[i,`${b.n}×${b.n}, ${b.k} in a row`]),d.board,x=>d.board=x),
    chips('Match length',[[1,'1 round'],[3,'First to 3'],[5,'First to 5'],[0,'Endless']],d.target,x=>d.target=x),
    chips('Time per move',[[0,'No limit'],[20,'20 sec'],[10,'10 sec'],[5,'5 sec']],d.time,x=>d.time=x),
    btn('Start match',()=>{
      persist();
      match={...BOARDS[d.board]||BOARDS[0],names:{X:d.x.trim()||'Player 1',O:d.o.trim()||'Player 2'},score:{X:0,O:0},target:d.target,time:d.time,starter:'X'};
      startDuo();
    },'primary'));
}
function levels(v){
  if(tab===null)tab=Math.floor((save.unlocked-1)/25);
  const tabs=el('div',{className:'tabs'});
  CHAPTERS.forEach((c,i)=>{
    const b=btn('',()=>{tab=i;go('levels')});
    b.append(c.name,el('small',{},`${c.n}×${c.n}`));b.setAttribute('aria-pressed',String(i===tab));tabs.append(b);
  });
  const map=el('div',{className:'map'});
  for(let L=tab*25+1;L<=tab*25+25;L++){
    const s=save.stars[L]||0,locked=L>save.unlocked;
    const b=btn('',()=>startLevel(L),'lvl'+(L===save.unlocked&&!s?' current':''));
    b.disabled=locked;b.append(String(L),el('small',{},'★'.repeat(s)));
    b.setAttribute('aria-label',`Level ${L}${locked?', locked':`, ${s} stars`}`);map.append(b);
  }
  const c=CHAPTERS[tab],first=levelInfo(tab*25+1);
  v.append(el('h2',{},'Choose a level'),tabs,
    el('p',{className:'muted'},`Get ${c.k} in a row on a ${c.n}×${c.n} board. The computer gets sharper every level${tab?' and the clock gets shorter':', and a move clock starts at level 11'}.`),map,
    save.unlocked<first.L?el('p',{className:'muted'},`Beat level ${first.L-1} to open this chapter.`):'',
    btn(`Play level ${save.unlocked}`,()=>startLevel(save.unlocked),'primary'));
}
function awards(v){
  const s=save.stats;
  const stat=(n,t)=>el('div',{},el('b',{},String(n)),el('span',{className:'muted'},t));
  v.append(el('h2',{},'Achievements and stats'),
    el('div',{className:'stats'},stat(s.wins,'Level wins'),stat(s.losses,'Losses'),stat(s.draws,'Draws'),stat(s.best,'Best streak'),stat(s.duels,'2P rounds'),stat(totalStars(),'Stars')),
    el('ul',{className:'list'},...AWARDS.map(([id,name,how])=>{
      const got=save.ach.includes(id);
      return el('li',{className:got?'':'locked'},el('div',{},el('b',{},name),el('p',{className:'muted'},how)),got?el('span',{className:'tick'},'Earned'):null);
    })));
}

/* ---------- playing ---------- */
function newGame(o){
  stopClocks();
  game={...o,g:geo(o.n,o.k),b:Array(o.n*o.n).fill(''),history:[],over:null,hints:3,undos:3,helped:false,left:o.time};
  go('game');startClock();
}
function startLevel(L){const i=levelInfo(L);newGame({mode:'level',info:i,n:i.n,k:i.k,time:i.time,turn:'X'})}
function startDuo(){newGame({mode:'duo',n:match.n,k:match.k,time:match.time,turn:match.starter})}
function startClock(){
  const G=game;clearInterval(G.clock);G.left=G.time;showClock();
  if(!G.time||G.over||(G.mode==='level'&&G.turn!=='X'))return;
  let last=Date.now(),shown=Math.ceil(G.left);
  G.clock=setInterval(()=>{
    const now=Date.now();if(!document.hidden)G.left-=Math.min(1,(now-last)/1000);last=now;
    const s=Math.ceil(G.left);if(s!==shown){shown=s;if(s<=3&&s>0)tone('tick')}
    showClock();
    if(G.left<=0)finish({who:other(G.turn),line:[],timeout:true});
  },100);
}
function showClock(){
  const c=$('clock');if(!c)return;
  const G=game;
  c.textContent=G.time?Math.max(0,Math.ceil(G.left))+'s':'vs';
  c.classList.toggle('low',!!G.time&&G.left<=3);
}
function drawGame(v){
  const G=game,lvl=G.mode==='level';
  const title=lvl?`Level ${G.info.L}`:'Two-player match';
  const rule=`${G.k} in a row wins`+(lvl?`  ·  ${G.info.name}`:match.target>1?`  ·  First to ${match.target}`:'');
  const card=p=>el('div',{className:'player p'+p.toLowerCase(),id:'card'+p},
    el('span',{},lvl?(p==='X'?'You (X)':'Computer (O)'):`${match.names[p]} (${p})`),
    el('b',{id:'pts'+p}));
  const board=el('div',{className:'board',id:'board'});
  const n=G.n;board.style.gridTemplateColumns=board.style.gridTemplateRows=`repeat(${n},minmax(0,1fr))`;
  board.style.setProperty('--gap',(n>6?5:n>3?7:12)+'px');board.style.setProperty('--r',(n>6?8:n>3?12:18)+'px');
  G.cells=G.b.map((_,i)=>{
    const c=el('button',{type:'button',className:'cell',onclick:()=>{if(G.mode==='level'&&G.turn!=='X')return;place(i)}});
    board.append(c);return c;
  });
  board.onkeydown=e=>{
    const d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-n,ArrowDown:n}[e.key],i=G.cells.indexOf(document.activeElement);
    if(!d||i<0)return;e.preventDefault();G.cells[(i+d+n*n)%(n*n)].focus();
  };
  const strike=document.createElementNS('http://www.w3.org/2000/svg','svg');strike.id='strike';
  v.append(el('div',{},el('h2',{},title),el('p',{className:'muted'},rule)),
    el('div',{className:'players'},card('X'),el('div',{className:'mid',id:'clock'}),card('O')),
    el('p',{id:'status',role:'status'}),
    el('div',{className:'boardwrap'},board,strike),
    el('div',{id:'after',className:'screen'}));
  update();
}
function update(){
  const G=game,lvl=G.mode==='level';
  G.cells.forEach((c,i)=>{
    const m=G.b[i];
    if(c.dataset.m!==m){c.dataset.m=m;c.innerHTML=m==='X'?XSVG:m==='O'?OSVG:''}
    c.classList.toggle('win',!!G.over&&G.over.line.includes(i));
    c.classList.toggle('last',!G.over&&G.history[G.history.length-1]===i);
    c.classList.remove('hint');
    c.setAttribute('aria-disabled',String(!!(m||G.over||(lvl&&G.turn!=='X'))));
    c.setAttribute('aria-label',`Row ${(i/G.n|0)+1}, column ${i%G.n+1}: ${m||'empty'}`);
  });
  for(const p of['X','O']){
    $('card'+p).classList.toggle('on',!G.over&&G.turn===p);
    $('pts'+p).textContent=lvl?(p==='X'?'★'.repeat(save.stars[G.info.L]||0)+'☆'.repeat(3-(save.stars[G.info.L]||0)):Math.round(G.info.smart*100)+'% skill'):match.score[p];
  }
  $('status').textContent=G.over?'':lvl?(G.turn==='X'?'Your turn':'Computer is thinking…'):`${match.names[G.turn]}'s turn`;
  if(G.over)return;
  const a=$('after');a.textContent='';
  const mine=!lvl||G.turn==='X';
  const undo=btn(lvl?`Undo (${G.undos})`:'Undo',undoMove);
  undo.disabled=!mine||G.history.length<(lvl?2:1)||(lvl&&!G.undos);
  const hint=lvl?btn(`Hint (${G.hints})`,showHint):null;
  if(hint)hint.disabled=!mine||!G.hints;
  const restart=btn('Restart',()=>{if(lvl){if(G.history.length){save.stats.streak=0;persist()}startLevel(G.info.L)}else startDuo()});
  a.append(el('div',{className:'actions'},undo,hint,restart));
}
function place(i){
  const G=game;if(!G||G.over||G.b[i])return;
  G.b[i]=G.turn;G.history.push(i);tone(G.turn);
  const w=winner(G.b,G.g);
  if(w){finish(w);return}
  G.turn=other(G.turn);update();startClock();computerTurn();
}
function computerTurn(){
  const G=game;if(G.mode!=='level'||G.turn!=='O'||G.over)return;
  G.ai=setTimeout(()=>{if(game===G)place(aiMove(G.b,G.g,G.info))},420);
}
function undoMove(){
  const G=game,lvl=G.mode==='level';
  if(G.over)return;
  if(lvl){G.undos--;G.helped=true;for(let j=0;j<2;j++)G.b[G.history.pop()]=''}
  else{G.b[G.history.pop()]='';G.turn=other(G.turn)}
  update();startClock();
}
function showHint(){
  const G=game;G.hints--;G.helped=true;
  const i=bestMove(G.b,G.g,'X',2,4);update();G.cells[i].classList.add('hint');
}
function finish(w){
  const G=game;if(G.over)return;
  G.over=w;clearTimeout(G.ai);clearInterval(G.clock);
  if(w.line.length){
    const at=i=>{const c=G.cells[i];return[c.offsetLeft+c.offsetWidth/2,c.offsetTop+c.offsetHeight/2]};
    const[a,b]=[at(w.line[0]),at(w.line[w.line.length-1])],s=$('strike'),box=$('board');
    s.setAttribute('viewBox',`0 0 ${box.offsetWidth} ${box.offsetHeight}`);
    s.innerHTML=`<line pathLength="100" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
  }
  let head,sub,stars=0,buttons=[],party=false;
  if(G.mode==='level'){
    const L=G.info.L,s=save.stats;
    if(w.who==='X'){
      const moves=G.history.filter((_,j)=>j%2===0).length,small=G.n===3;
      stars=moves<=(small?3:6)?3:moves<=(small?4:10)?2:1;
      if(G.helped)stars=Math.min(stars,2);
      save.stars[L]=Math.max(save.stars[L]||0,stars);
      save.unlocked=Math.max(save.unlocked,Math.min(100,L+1));
      s.wins++;s.streak++;s.best=Math.max(s.best,s.streak);party=true;
      head=L===100?'You beat all 100 levels!':`Level ${L} cleared`;
      sub=`Won in ${moves} moves.`+(G.helped&&stars===2?' Win without hints or undo for 3 stars.':'');
      if(L<100)buttons.push(btn('Next level',()=>startLevel(L+1),'primary'));
      buttons.push(btn('Replay',()=>startLevel(L)));
    }else{
      if(w.who==='O'){s.losses++;head=w.timeout?'Time ran out':'The computer wins'}else{s.draws++;head="It's a draw"}
      s.streak=0;sub='You need a win to clear this level.';
      buttons.push(btn('Try again',()=>startLevel(L),'primary'));
    }
    buttons.push(btn('All levels',()=>{tab=G.info.c;go('levels')}));
    unlock(w.who==='X'&&G.time&&G.left<3?'buzzer':null);
    tone(w.who==='X'?'win':w.who==='O'?'lose':'draw');
  }else{
    save.stats.duels++;
    if(w.who!=='draw')match.score[w.who]++;
    match.starter=other(match.starter);
    const champ=match.target&&match.score[w.who]>=match.target;
    party=w.who!=='draw';
    head=w.who==='draw'?"It's a draw":champ&&match.target>1?`${match.names[w.who]} wins the match!`:`${match.names[w.who]} wins!`;
    sub=(w.timeout?`${match.names[other(w.who)]} ran out of time. `:'')+`Score: ${match.score.X} – ${match.score.O}`;
    if(champ)buttons.push(btn('Rematch',()=>{match.score={X:0,O:0};startDuo()},'primary'));
    else buttons.push(btn('Next round',startDuo,'primary'));
    buttons.push(btn('Match settings',()=>go('duo')));
    unlock();tone(w.who==='draw'?'draw':'win');
  }
  persist();update();if(party)confetti();
  const card=el('div',{className:'result'},el('h2',{},head),
    stars?el('div',{className:'stars'},'★'.repeat(stars)+'☆'.repeat(3-stars)):null,
    el('p',{className:'muted'},sub),el('div',{className:'actions'},...buttons));
  $('after').textContent='';$('after').append(card);
  G.later=setTimeout(()=>card.scrollIntoView({block:'nearest',behavior:'smooth'}),500);
}

$('back').onclick=()=>{
  tone('tap');
  if(screen==='game'){if(game.mode==='level'){tab=game.info.c;if(!game.over&&game.history.length){save.stats.streak=0;persist()}go('levels')}else go('duo')}
  else go('home');
};
$('theme').onclick=()=>{save.set.skin=SKINS[(SKINS.indexOf(save.set.skin)+1)%SKINS.length];applySkin();persist();tone('tap')};
$('sound').onclick=()=>{save.set.sound=!save.set.sound;applySkin();persist();tone('tap')};
applySkin();go('home');
