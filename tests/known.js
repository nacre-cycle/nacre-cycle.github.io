// Chaque question toute prête (js/content/*/reponses.ts), tapée telle quelle : elle a sa réponse, sans numéro d'urgence que cette réponse ne demande pas (0.113).
let bad = 0, tot = 0;
const R='../', log=console.log, exit=process.exit; process.exit=()=>{}; console.log=()=>{};
await import(R+'tests/ui.js'); console.log=log; process.exit=exit;
const {S,render}=await import(R+'js/app.ts'),{today}=await import(R+'js/core.ts'),{defaultState}=await import(R+'js/model.ts'),{loadLang}=await import(R+'js/i18n.ts'),{loadContent}=await import(R+'js/content.ts'),{careOf}=await import(R+'js/care.ts');
const {setWeights}=await import(R+'js/hear.ts'),W=(await import(R+'js/hearw.ts')).default; setWeights(W.w,W.k,W.b);
const T=today();
for(const lang of ['fr','en','es','pt','de','it']){ await loadLang(lang); await loadContent(lang); const xs=(await import(`../js/content/${lang}/index.ts`)).default.answers; let n=0,soft=0,miss=0; const out=[];
 const show=(q)=>{ const s=defaultState(lang); s.onboarded=true; s.settings.lang=lang; s.profile.birthYear=+T.slice(0,4)-(q.p===1?14:28); S.state=s; S.locked=false; S.sheets=[{type:'say',q:q.q,started:true}]; render(); const a=document.getElementById('app').innerHTML; return a.slice(a.indexOf('id="say-out"')); };
 show(xs[0]); await new Promise(r=>setTimeout(r,80));
 const d=(y)=>y.replace(/<[^>]+>/g,'').replace(/&#39;|&apos;/g,"'").replace(/&amp;/g,'&').replace(/[\u00a0\u202f]/g,' ').replace(/\*/g,'');
 for(const x of xs){ const h=show(x), c=careOf(x.q), tels=(h.match(/href="(?:tel|sms):/g)||[]).length, got=d(h).includes(d(x.a).slice(0,20)) || (x.art==='amenorrhea' && x.k.some((g)=>/(?:^|\|)13/.test(g)) && d(h).includes(d(x.a).replace(/^[^.]*\. /,''))); if(tels) soft++; if(!got) miss++; const heads=[...h.matchAll(/<(?:h3|b)[^>]*>([^<]{4,60})</g)].map(m=>m[1]).slice(0,3).join(' / '); if((tels&&!/112|999|192/.test(x.a))||!got) out.push(`${tels?'☎':' '} ${got?'réponse':'PAS DE RÉPONSE'} [${c}] ${x.q} → ${heads}`); }
 tot += xs.length; for (const o of out) if (!/\[(?:loss|preg)\]|Triste|déprimer/.test(o) || /PAS DE/.test(o)) { bad++; log('ÉCHEC', lang, o); } }
log(bad ? `${bad} problème(s) sur ${tot}` : `Questions connues OK (${tot} questions, 6 langues)`);
process.exit(bad ? 1 : 0);
