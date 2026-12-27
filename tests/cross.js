// Vies au hasard : l'accueil, « Dis-le », le rapport, « Quand consulter », l'agenda et les moments racontent-ils la même chose ?
import * as ui from './ui.js';
const N='../js/',{S,render}=await import(N+'app.ts'),{addDays,setToday,diff}=await import(N+'core.ts'),{defaultState}=await import(N+'model.ts'),{analyze}=await import(N+'cycles.ts'),{fmtRange,fmtShort}=await import(N+'i18n.ts'),{reportHtml}=await import(N+'info.ts'),{icsText}=await import(N+'tools.ts'),{consultFlags}=await import(N+'insights.ts'),{visibleAlerts}=await import(N+'alerts.ts'),{suggestedQuestions}=await import(N+'review.ts');
let seed=7;const r=()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;},pick=a=>a[Math.floor(r()*a.length)];
const strip=h=>h.replace(/<svg[\s\S]*?<\/svg>/g,'').replace(/<[^>]+>/g,'|').replace(/&#39;/g,"'").replace(/\s+/g,' ').replace(/(\| ?)+/g,' | ');
const bad={};const note=(k,i,x='')=>{(bad[k]??=[]).push(i+(x?' '+x:''));};
await import(N+'say.ts');let seen=0;const n=1000;
for(let i=0;i<n;i++){const T=addDays('2026-06-15',Math.floor(r()*300));setToday(T);S.month=T.slice(0,7);const s=defaultState('fr');s.onboarded=true;s.settings.fertileAck=true;const mu=pick([23,26,28,28,30,33,40,60]),sd=pick([0,1,3,8]);
 let d=addDays(T,-Math.floor(r()*70));for(let k=0;k<Math.floor(r()*9);k++){const len=2+Math.floor(r()*6);for(let j=0;j<len;j++){const x=addDays(d,j);if(x<=T)s.days[x]={flow:pick(['light','medium','heavy','xheavy']),u:1,...(r()<.4?{pain:Math.floor(r()*4)}:{})};}d=addDays(d,-Math.max(15,Math.round(mu+(r()-.5)*2*sd)));}
 for(let k=0;k<6;k++){const x=addDays(T,-Math.floor(r()*120));s.days[x]={...(s.days[x]||{}),u:1,...pick([{sym:['headache']},{flow:'spotting'},{mood:['sad']},{temp:36.6},{lh:'pos'},{note:'x'}])};}
 s.profile.mode=pick(['standard','standard','standard','conception','pregnancy','postpartum','perimenopause','hormone']);s.profile.contra=pick(['none','none','none','pill','hiud','copper','implant','condom']);if(s.profile.contra==='pill'){s.profile.regimen='21_7';s.profile.packStart=addDays(T,-Math.floor(r()*28));}
 if(s.profile.mode==='pregnancy')s.profile.pregStart=addDays(T,-20-Math.floor(r()*250));if(s.profile.mode==='postpartum')s.profile.birth=addDays(T,-Math.floor(r()*300));if(r()<.05)s.days[addDays(T,-Math.floor(r()*30))]={ptest:'pos',u:1};
 S.state=s;S.sheets=[];S.tab='today';try{render();}catch(e){note('plantage accueil',i,e.message);continue;}
 const a=S.a,h=strip(ui.html()),say=async q=>{S.sheets=[{type:'say',q}];render();return strip(ui.html());};
 S.sheets=[{type:'previsions'}];render();const pv=strip(ui.html());S.sheets=[];const win=/Prochaines règles \| ((?:Entre|D'ici) [^|]+?) \|/.exec(pv)?.[1];
 if(i===0){await say('x');await new Promise(z=>setTimeout(z,500));}
 const q=await say('quand arrivent mes prochaines règles ?');const an=q.split('Dis-le à Nacre').pop();
 if(win&&!a.inPeriod&&a.late<=0)seen++;if(win&&!a.inPeriod&&a.late<=0&&!an.includes(win))note('Dis-le ne dit pas la même fourchette',i,win+' / '+an.slice(0,90));
 if(a.kind==='pregnancy'&&/Fenêtre fertile estimée|Mes règles ont commencé|En retard/.test(h))note('enceinte : règles ou fenêtre fertile',i);
 if(a.ptest&&/jours? de retard|Fenêtre fertile estimée/.test(h))note('test positif : retard ou fenêtre fertile',i);
 if(['pill','hiud','implant'].includes(s.profile.contra)&&a.kind!=='pregnancy'&&s.profile.mode!=='pregnancy'&&/Fenêtre fertile estimée/.test(h))note('contraception hormonale : fenêtre fertile',i);
 let rep='';try{rep=strip(reportHtml());}catch(e){note('plantage rapport',i,e.message);}
 if(/undefined|NaN|\{\w+\}/.test(rep+h))note('texte cassé',i);
 if(a.lastStart&&a.kind==='normal'&&!a.ptest&&!rep.includes('Dernières règles le '+fmtShort(a.lastStart))&&!/Test de grossesse positif/.test(rep))note('rapport : dernières règles différentes',i,a.lastStart+' '+(/Dernières règles le [^|]+/.exec(rep)?.[0]||'absent'));
 const fl=consultFlags(s,a),va=visibleAlerts(s,a);for(const x of va){if(!fl.some(f=>f.id===x.id||f.title.startsWith(x.title.slice(0,9)))&&fl.length===0)note('alerte à l\'accueil, rien à signaler dans consulter',i,x.id);}
 if(a.kind==='pregnancy'&&suggestedQuestions().some(x=>/contraception|plus mes règles/.test(x)))note('enceinte : question déplacée',i);
 if(a.next){const ics=icsText(a,true,true),f=[...ics.matchAll(/DTEND;VALUE=DATE:(\d{8})/g)].map(m=>m[1]);if(f.some(x=>x<=T.replace(/-/g,'')))note('agenda : événement passé',i);}
 const m=await say('suis-je en retard ?');if(a.kind==='normal'&&!a.ptest&&!a.lost&&!a.paused&&a.next&&s.profile.mode!=='perimenopause'&&s.profile.mode!=='hormone'){const late=/Oui, \d+ jour/.test(m);if(late!==(a.late>0&&!a.inPeriod))note('retard : réponse différente',i,'late='+a.late+' '+m.split('Dis-le à Nacre').pop().slice(0,80));}
}
for(const k in bad)console.error(`ÉCHEC : ${k} (${bad[k].length}) ${bad[k].slice(0,3).join(' ; ')}`);
if(seen<150)console.error(`ÉCHEC : seulement ${seen} fourchettes comparées`);
const ko=Object.keys(bad).length||seen<150;if(!ko)console.log(`Écrans d'accord entre eux OK (${n} vies, ${seen} fourchettes comparées)`);process.exit(ko?1:0);
