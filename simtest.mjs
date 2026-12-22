import {Game,botInput,TICK,CHARS,COUNT_T} from './src/sim.js';
const wins=[0,0,0,0],pl=[0,0,0,0],ko=[0,0,0,0];let bad=0;
for(let map=0;map<3;map++)for(const lv of [0,1,2]){let len=0,n=48,self=0,tot=0,to=0,ks=[];const t0=performance.now();let ticks=0;
 for(let k=0;k<n;k++){const ro=Array.from({length:4+(k%5)},(_,i)=>({c:(i+k)%4}));const G=new Game(map,k*77+lv,ro);G.F.forEach(f=>f.ai.lv=lv);
  while(!G.over&&G.tick<9000){G.step(G.F.map(f=>botInput(G,f)));ticks++;for(const e of G.ev)if(e[0]=='k'){tot++;if(e[2]<0)self++;}for(const f of G.F)for(const q in f)if(typeof f[q]==='number'&&!isFinite(f[q])){bad++;}}
  for(const e of G.ev)if(e[0]=='end'&&e[1])to++;len+=(G.tick-COUNT_T)/TICK;const w=G.ranking()[0].id;wins[G.F[w].c]++;G.F.forEach(f=>{pl[f.c]++;ko[f.c]+=f.ko});}
 console.log('map',map,'lv',lv,'avg',(len/n).toFixed(0)+'s','timeouts',to,'KO',tot,'selfKO',self,'us/tick',((performance.now()-t0)*1000/ticks).toFixed(0));}
console.log('winrate',wins.map((w,i)=>CHARS[i].name+(w/pl[i]*100).toFixed(0)+'%').join(' '),'ko/match',ko.map((w,i)=>(w/pl[i]).toFixed(2)).join(' '),'bad',bad);
