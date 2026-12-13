
/* ================= BETA b5 : mode Niveaux (monde 1 : Stade, 5 niveaux à graine fixe, 3 étoiles) ================= */
/* Chaque niveau : un monde, une longueur (ligne d'arrivée), une vitesse et une difficulté qui montent du départ à l'arrivée,
   des oiseaux ou non, les power-ups autorisés. Le hasard des obstacles part d'une graine fixe : même parcours à chaque essai.
   Étoiles : 1 = franchir la ligne, 2 = attraper N disques, 3 = défi propre au niveau (les étoiles 2 et 3 demandent aussi d'arriver au bout).
   Le mode infini, le record, le classement et le défi du jour ne changent pas. */
const LV = (() => {
  const KEY = 'stellyrun_levels', STAR_REW = 100;
  /* th : monde ; len : longueur (px, 30 px = 1 m) ; sp / d : vitesse et difficulté au départ puis à l'arrivée ;
     it : power-ups autorisés (s chaussette, f gourde, c chrono) ; disc : disques pour l'étoile 2 ; g3 : [mesure, objectif] de l'étoile 3 */
  const LEVELS = [
    { th:0, seed:11, len:8000,  sp:[235, 245], d:[.05, .2],  birds:false, it:'s',   disc:35, g3:['streak', 15] },
    { th:0, seed:22, len:10000, sp:[240, 265], d:[.15, .35], birds:true,  it:'sc',  disc:35, g3:['ko', 2] },
    { th:0, seed:33, len:12000, sp:[250, 285], d:[.3, .5],   birds:true,  it:'f',   disc:50, g3:['smash', 6] },
    { th:0, seed:44, len:13000, sp:[260, 300], d:[.45, .65], birds:true,  it:'',    disc:45, g3:['streak', 25] },
    { th:0, seed:55, len:16000, sp:[270, 330], d:[.55, .85], birds:true,  it:'sfc', disc:70, g3:['ko', 3] }
  ];
  Object.assign(TEXTS, {
    'lv.title':   { fr:'Niveaux', en:'Levels', es:'Niveles' },
    'lv.world0':  { fr:'Stade', en:'Stadium', es:'Estadio' },
    'lv.n':       { fr:'Niveau {n}', en:'Level {n}', es:'Nivel {n}' },
    'lv.play':    { fr:'Jouer', en:'Play', es:'Jugar' },
    'lv.g1':      { fr:'Franchir la ligne d’arrivée', en:'Cross the finish line', es:'Cruza la meta' },
    'lv.g2':      { fr:'Attraper {n} disques', en:'Catch {n} discs', es:'Atrapa {n} discos' },
    'lv.streak':  { fr:'Faire une série de {n} disques', en:'Get a {n}-disc streak', es:'Haz una racha de {n} discos' },
    'lv.ko':      { fr:'Assommer {n} oiseaux', en:'Knock out {n} birds', es:'Noquea {n} pájaros' },
    'lv.smash':   { fr:'Casser {n} obstacles en invincible', en:'Smash {n} obstacles while invincible', es:'Rompe {n} obstáculos siendo invencible' },
    'lv.noPow':   { fr:'Aucun power-up dans ce niveau', en:'No power-ups in this level', es:'Sin power-ups en este nivel' },
    'lv.locked':  { fr:'Termine le niveau {n} pour le débloquer', en:'Finish level {n} to unlock it', es:'Termina el nivel {n} para desbloquearlo' },
    'lv.soon':    { fr:'D’autres mondes arrivent bientôt', en:'More worlds coming soon', es:'Pronto llegarán más mundos' },
    'lv.win':     { fr:'Niveau réussi !', en:'Level complete!', es:'¡Nivel superado!' },
    'lv.prog':    { fr:'Parcouru : {n} %', en:'Distance: {n}%', es:'Recorrido: {n} %' },
    'lv.reward':  { fr:'+{n} disques', en:'+{n} discs', es:'+{n} discos' },
    'lv.retry':   { fr:'Réessayer', en:'Retry', es:'Reintentar' },
    'lv.next':    { fr:'Suivant', en:'Next', es:'Siguiente' }
  });
  /* générateur à graine (mulberry32) */
  const rngOf = s => () => { s = s + 0x6D2B79F5 | 0; let q = Math.imul(s ^ s >>> 15, 1 | s); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; };
  let P0 = []; try { const j = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(j)) P0 = j; } catch(e){}
  const stars = LEVELS.map((_, i) => +P0[i] || 0);   /* masque des étoiles gagnées : 1 arrivée, 2 disques, 4 défi */
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(stars)); } catch(e){} };
  const nStars = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1);
  const unlocked = i => i === 0 || !!(stars[i - 1] & 1);
  const S = { on:false, i:0, cur:null, rnd:Math.random, won:false, endT:0, shown:false, smash:0 };
  const prog = () => S.cur ? Math.max(0, Math.min(1, dist / S.cur.len)) : 0;
  const mix = a => a[0] + (a[1] - a[0]) * prog();
  const g3Val = () => ({ streak: bestStreak, ko: koCount, smash: S.smash })[S.cur.g3[0]] || 0;
  const g3Txt = L => txt('lv.' + L.g3[0], { n: L.g3[1] });

  /* hasard à graine pour le tracé (obstacles, disques, oiseaux) ; plus rien n'apparaît juste avant l'arrivée */
  const seeded = fn => function(){ if (!S.on) return fn.apply(this, arguments); const m = Math.random; Math.random = S.rnd; try { return fn.apply(this, arguments); } finally { Math.random = m; } };
  { const so = seeded(spawnObstacle); spawnObstacle = function(){ if (S.on && S.cur.len - dist < W + 120){ nextObs = 1e9; return; } return so.apply(this, arguments); }; }
  spawnFlyer = seeded(spawnFlyer);
  { const f = TR.smash; TR.smash = function(n){ if (S.on) S.smash += n || 1; return f.apply(this, arguments); }; }

  /* ---------- styles ---------- */
  const css = document.createElement('style');
  css.textContent = '#lvbtn{ position:relative; height:100%; aspect-ratio:1; padding:0; display:flex; align-items:center; justify-content:center; }'
    + '#lvbtn canvas{ height:calc(var(--s)*11px); width:auto; image-rendering:pixelated; display:block; }'
    + '#lvbtn[hidden]{ display:none; }'
    + '#levels{ position:absolute; inset:0; z-index:30; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:calc(var(--s)*4px);'
    + ' background:repeating-linear-gradient(135deg, rgba(255,255,255,.035) 0 calc(var(--s)*6px), transparent 0 calc(var(--s)*12px)), var(--plum);'
    + ' border-bottom:calc(var(--s)*2px) solid var(--yellow); transform:translateY(calc(-100% - var(--s)*6px)); transition:transform .45s cubic-bezier(.6,0,.4,1); }'
    + '#levels.open{ transform:none; transition:transform .55s cubic-bezier(.25,1.25,.45,1); }'
    + '#levels[hidden]{ display:none; }'
    + '#levels h2{ margin:0; font-weight:700; line-height:1; font-size:calc(var(--s)*12px); color:var(--yellow); }'
    + '#levels .trhead span{ font-family:var(--num); font-size:max(calc(var(--s)*5px),10px); color:var(--white); display:flex; align-items:center; gap:calc(var(--s)*1px); }'
    + '#lvclose{ position:absolute; top:calc(var(--s)*7px); right:calc(var(--s)*9px); font-size:max(calc(var(--s)*7px),12px); padding:calc(var(--s)*1.5px) calc(var(--s)*5px) calc(var(--s)*2px); }'
    + '#lvtiles{ display:flex; gap:calc(var(--s)*4px); }'
    + '.lvt{ position:relative; width:calc(var(--s)*38px); height:calc(var(--s)*34px); padding:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:calc(var(--s)*1.5px);'
    + ' font-family:var(--num); font-size:max(calc(var(--s)*11px),18px); line-height:1; color:var(--plum); transition:transform .18s cubic-bezier(.3,1.6,.5,1); }'
    + '.lvt.sel{ background:var(--yellow); transform:translateY(calc(var(--s)*-2px)) scale(1.06); }'
    + '.lvt.lock{ background:#CFC6D6; color:#8E7C93; }'
    + '.lvt .st{ display:flex; gap:calc(var(--s)*.6px); }'
    + '.lvs{ width:calc(var(--s)*6px); height:calc(var(--s)*6px); display:block; }'
    + '.lvs polygon{ fill:#D8CBDD; stroke:var(--plum); stroke-width:2; stroke-linejoin:round; }'
    + '.lvs.on polygon{ fill:var(--yellow); }'
    + '.lvt.sel .lvs.on polygon{ fill:var(--white); }'
    + '#lvdet{ width:calc(var(--s)*206px); flex-direction:column; align-items:stretch; gap:calc(var(--s)*2px); padding:calc(var(--s)*4px) calc(var(--s)*6px); }'
    + '#lvdet .gl{ display:flex; align-items:center; gap:calc(var(--s)*3px); font-size:max(calc(var(--s)*5.5px),11px); font-weight:700; line-height:1.2; }'
    + '#lvdet .gl .lvs{ width:calc(var(--s)*7px); height:calc(var(--s)*7px); flex:none; }'
    + '#lvdet .note{ font-size:max(calc(var(--s)*4.5px),9px); color:#8E7C93; font-weight:700; }'
    + '#lvdet .ft{ display:flex; align-items:center; justify-content:space-between; margin-top:calc(var(--s)*1px); }'
    + '#lvdet .ft .btn{ font-size:max(calc(var(--s)*7px),13px); padding:calc(var(--s)*2px) calc(var(--s)*9px); }'
    + '#lvsoon{ color:var(--white); opacity:.7; font-size:max(calc(var(--s)*4.5px),9px); font-weight:700; }'
    + '#lvbar{ position:absolute; left:50%; top:calc(var(--s)*5px); transform:translateX(-50%); width:calc(var(--s)*110px); display:flex; align-items:center; gap:calc(var(--s)*3px); pointer-events:none; z-index:5; }'
    + '#lvbar[hidden]{ display:none; }'
    + '#lvbar b{ font-family:var(--num); font-weight:400; font-size:max(calc(var(--s)*4.5px),9px); color:var(--white); -webkit-text-stroke:calc(var(--s)*.9px) var(--plum); paint-order:stroke fill; white-space:nowrap; }'
    + '#lvbar .tr{ flex:1; height:calc(var(--s)*3px); background:rgba(46,14,48,.55); border:calc(var(--s)*.8px) solid var(--plum); border-radius:9px; overflow:hidden; }'
    + '#lvbar .tr i{ display:block; height:100%; width:0; background:var(--yellow); }'
    + '#lvend{ display:flex; align-items:center; justify-content:center; background:rgba(23,57,31,.3); z-index:20; }'
    + '#lvend.won{ background:rgba(23,57,31,.08); }'
    + '#lvend[hidden]{ display:none; }'
    + '#lvend .bigst{ display:flex; gap:calc(var(--s)*3px); margin:calc(var(--s)*1px) 0; }'
    + '#lvend .bigst .lvs{ width:calc(var(--s)*16px); height:calc(var(--s)*16px); }'
    + '#lvend .bigst .lvs.on{ animation:lvpop .45s cubic-bezier(.3,1.8,.5,1) both; }'
    + '@keyframes lvpop{ from{ transform:scale(0) rotate(-40deg); } to{ transform:none; } }'
    + '#lvend .gls{ display:flex; flex-direction:column; gap:calc(var(--s)*1px); }'
    + '#lvend .gl{ display:flex; align-items:center; gap:calc(var(--s)*2px); font-size:max(calc(var(--s)*4.8px),10px); font-weight:700; color:var(--white); }'
    + '#lvend .gl.ko{ opacity:.55; }'
    + '#lvend .gl .lvs{ width:calc(var(--s)*6px); height:calc(var(--s)*6px); flex:none; }'
    + '#lvend .rw{ color:var(--yellow); font-family:var(--num); font-size:max(calc(var(--s)*5px),10px); }';
  document.head.appendChild(css);
  const STAR = '<svg class="lvs" viewBox="0 0 24 24"><polygon points="12,1.5 14.9,8.6 22.5,9.2 16.7,14.2 18.5,21.6 12,17.6 5.5,21.6 7.3,14.2 1.5,9.2 9.1,8.6"/></svg>';
  const star = on => STAR.replace('class="lvs"', 'class="lvs' + (on ? ' on' : '') + '"');

  /* ---------- bouton de l'accueil (drapeau à damier, à côté des trophées) ---------- */
  const FLAG = mk(12, 12, g => pm(g, ['ooooooooooo.', 'owwkkwwkkwo.', 'owwkkwwkkwo.', 'okkwwkkwwko.', 'okkwwkkwwko.', 'owwkkwwkkwo.', 'owwkkwwkkwo.', 'ooooooooooo.',
    'oo..........', 'oo..........', 'oo..........', 'oo..........'], 0, 0, false, { o:C.plum, w:C.white, k:C.purple }));
  const btn = document.createElement('button'); btn.id = 'lvbtn'; btn.className = 'btn alt'; btn.type = 'button'; btn.appendChild(cvOf(FLAG));
  $('trobtn').before(btn);

  /* ---------- page des niveaux ---------- */
  const page = document.createElement('div'); page.id = 'levels'; page.hidden = true; page.setAttribute('role', 'dialog'); page.setAttribute('aria-modal', 'true');
  page.innerHTML = '<div class="trhead"><h2></h2><span class="tot"></span></div><button id="lvclose" class="btn alt"></button><div id="lvtiles"></div><article id="lvdet" class="nart"></article><p id="lvsoon"></p>';
  $('news').parentElement.appendChild(page);
  let isOpen = false, hideT = 0, sel = 0;
  function render(){
    page.querySelector('h2').textContent = txt('lv.title') + ' · ' + txt('lv.world0');
    page.querySelector('.tot').innerHTML = star(1) + ' ' + stars.reduce((a, m) => a + nStars(m), 0) + '/' + LEVELS.length*3;
    $('lvclose').textContent = txt('ui.close'); $('lvsoon').textContent = txt('lv.soon');
    const tl = $('lvtiles'); tl.textContent = '';
    LEVELS.forEach((L, i) => { const b = document.createElement('button'); b.type = 'button'; const lk = !unlocked(i);
      b.className = 'btn alt lvt' + (i === sel ? ' sel' : '') + (lk ? ' lock' : '');
      b.setAttribute('aria-label', txt('lv.n', { n: i + 1 }));
      b.innerHTML = '<span>' + (lk ? '🔒' : i + 1) + '</span><span class="st">' + [1, 2, 4].map(k => star(stars[i] & k)).join('') + '</span>';
      b.addEventListener('click', e => { e.stopPropagation(); if (sel !== i){ sel = i; sfx.disc(1); render(); } else if (unlocked(i)) play(i); });
      tl.appendChild(b); });
    const L = LEVELS[sel], m = stars[sel], d = $('lvdet');
    if (!unlocked(sel)){ d.innerHTML = '<div class="gl"></div>'; d.querySelector('.gl').textContent = txt('lv.locked', { n: sel }); return; }
    d.innerHTML = [txt('lv.g1'), txt('lv.g2', { n: L.disc }), g3Txt(L)].map((s, k) => '<div class="gl">' + star(m & (1 << k)) + '<span></span></div>').join('')
      + '<div class="ft"><span class="note"></span><button class="btn" type="button"></button></div>';
    [txt('lv.g1'), txt('lv.g2', { n: L.disc }), g3Txt(L)].forEach((s, k) => { d.querySelectorAll('.gl span')[k].textContent = s; });
    d.querySelector('.note').textContent = L.it ? '' : txt('lv.noPow');
    const go = d.querySelector('.ft .btn'); go.textContent = txt('lv.n', { n: sel + 1 }) + ' ▶'; go.addEventListener('click', e => { e.stopPropagation(); play(sel); });
  }
  function open(){ if (isOpen || state !== 'title') return; sel = Math.max(0, LEVELS.findIndex((L, i) => unlocked(i) && !(stars[i] & 1))); if (sel < 0) sel = 0;
    render(); clearTimeout(hideT); page.hidden = false; void page.offsetWidth; page.classList.add('open'); isOpen = true; $('soundmenu').hidden = true; sfx.start(); }
  function close(){ if (!isOpen) return; isOpen = false; page.classList.remove('open'); clearTimeout(hideT); hideT = setTimeout(() => { if (!isOpen) page.hidden = true; }, 500); if (document.activeElement) document.activeElement.blur(); }
  btn.addEventListener('click', e => { e.stopPropagation(); ensureAudio(); open(); });
  $('lvclose').addEventListener('click', e => { e.stopPropagation(); close(); });
  page.addEventListener('pointerdown', e => e.stopPropagation());
  /* le mode niveaux s'ouvre une fois le tutoriel terminé */
  const refreshBtn = () => { btn.hidden = ONB.need(); };
  setInterval(() => { if (state === 'title') refreshBtn(); }, 1000); refreshBtn();

  /* ---------- barre de progression pendant le niveau ---------- */
  const bar = document.createElement('div'); bar.id = 'lvbar'; bar.hidden = true;
  bar.innerHTML = '<b class="nm"></b><div class="tr"><i></i></div><canvas></canvas>';
  { const c = bar.querySelector('canvas'); c.width = 12; c.height = 12; c.getContext('2d').drawImage(FLAG, 0, 0); c.style.cssText = 'height:calc(var(--s)*7px);width:auto;image-rendering:pixelated'; }
  $('wrap').appendChild(bar);

  /* ---------- écran de fin de niveau ---------- */
  const end = document.createElement('div'); end.id = 'lvend'; end.className = 'screen'; end.hidden = true;
  end.innerHTML = '<div class="panel"><h2></h2><div class="bigst"></div><div class="gls"></div><p class="line pr"></p><p class="rw"></p>'
    + '<div class="row"><button class="btn alt lvmap" type="button"></button><button class="btn alt lvre" type="button"></button><button class="btn lvnx" type="button"></button></div></div>';
  ui.over.after(end);
  end.addEventListener('pointerdown', e => e.stopPropagation());
  end.querySelector('.lvmap').addEventListener('click', e => { e.stopPropagation(); hideEnd(); goHome(); open(); });
  end.querySelector('.lvre').addEventListener('click', e => { e.stopPropagation(); play(S.i); });
  end.querySelector('.lvnx').addEventListener('click', e => { e.stopPropagation(); if (S.won && S.i + 1 < LEVELS.length) play(S.i + 1); else play(S.i); });
  addEventListener('keydown', e => { if (end.hidden || (e.code !== 'Space' && e.code !== 'Enter')) return; e.preventDefault(); e.stopPropagation();
    (S.won && S.i + 1 < LEVELS.length ? end.querySelector('.lvnx') : end.querySelector('.lvre')).click(); }, true);
  function hideEnd(){ end.hidden = true; }
  function showEnd(){
    S.shown = true; const L = S.cur, got = S.got, m = stars[S.i];
    end.classList.toggle('won', S.won);
    end.querySelector('h2').textContent = S.won ? txt('lv.win') : deathMsg(deathKind);
    end.querySelector('.bigst').innerHTML = [1, 2, 4].map(k => star(got & k)).join('');
    end.querySelectorAll('.bigst .lvs.on').forEach((s, k) => { s.style.animationDelay = (.25 + k*.22) + 's'; });
    const okv = [S.won, S.won && discCount >= L.disc, S.won && g3Val() >= L.g3[1]];
    end.querySelector('.gls').innerHTML = [txt('lv.g1'), txt('lv.g2', { n: L.disc }) + ' (' + discCount + ')', g3Txt(L) + ' (' + g3Val() + ')']
      .map((s, k) => '<div class="gl' + (okv[k] ? '' : ' ko') + '">' + star(m & (1 << k)) + '<span></span></div>').join('');
    [txt('lv.g1'), txt('lv.g2', { n: L.disc }) + ' (' + discCount + ')', g3Txt(L) + ' (' + g3Val() + ')'].forEach((s, k) => { end.querySelectorAll('.gls span')[k].textContent = s; });
    const pr = end.querySelector('.pr'); pr.hidden = S.won; pr.textContent = txt('lv.prog', { n: Math.floor(prog()*100) });
    const rw = end.querySelector('.rw'); rw.hidden = !S.rew; rw.textContent = txt('lv.reward', { n: S.rew });
    end.querySelector('.lvmap').textContent = txt('lv.title'); end.querySelector('.lvre').textContent = txt('lv.retry');
    const nx = end.querySelector('.lvnx'); nx.hidden = !(S.won && S.i + 1 < LEVELS.length); nx.textContent = txt('lv.next') + ' ▶';
    end.querySelector('.lvre').className = 'btn ' + (nx.hidden ? '' : 'alt ') + 'lvre';
    bar.hidden = true; end.hidden = false;
    if (S.won && S.got) setTimeout(() => sfx.mile(), 250);
  }
  /* étoiles gagnées : enregistrées, 100 disques par nouvelle étoile */
  function score3(){
    const L = S.cur; let got = 0;
    if (S.won){ got = 1; if (discCount >= L.disc) got |= 2; if (g3Val() >= L.g3[1]) got |= 4; }
    const fresh = got & ~stars[S.i]; S.got = got; S.rew = nStars(fresh) * STAR_REW;
    if (fresh){ stars[S.i] |= got; save(); TR.d.coins += S.rew; TR.save(); }
  }

  /* ---------- lancement d'un niveau ---------- */
  function play(i){
    if (!unlocked(i)) return;
    hideEnd(); close(); page.hidden = true; isOpen = false;
    S.on = true; S.i = i; S.cur = LEVELS[i]; S.rnd = rngOf(S.cur.seed * 7919); S.won = false; S.endT = 0; S.shown = false; S.smash = 0; S.got = 0; S.rew = 0;
    startGame();
    if (state !== 'play'){ S.on = false; return; }
    const L = S.cur;
    theme = prevTheme = L.th; transT = 0; rbAt = -1;
    sockIn = L.it.includes('s') ? 4 + S.rnd()*4 : 1e9;
    fireIn = L.it.includes('f') ? 2 + S.rnd()*3 : 1e9;
    slowIn = L.it.includes('c') ? 10 + S.rnd()*6 : 1e9;
    flyIn = L.birds ? 4 + S.rnd()*2 : 1e9;
    bar.querySelector('.nm').textContent = txt('lv.n', { n: i + 1 }); bar.hidden = false; ui.hi.style.visibility = 'hidden';   /* le record du mode infini n'a pas de sens ici */
    toast(txt('lv.n', { n: i + 1 }), true);
  }
  function win(){
    state = 'over'; S.won = true; S.endT = 0; overT = 0; deathKind = 'hit';
    $('pausebtn').hidden = true; fireT = 0; graceT = 0; MUSIC.stop(); MUSIC.fire = false; sfx.world();
    P.vy = -340; P.ground = false; P.buf = 0; P.newBest = false; P.sockT = 0;
    addConfetti(90, false, P.x + 30, H*.3); flash = .15;
    TR.end(); LB.sendStats(); SYNC.now(); score3();
  }

  /* ---------- branchements sur le jeu ---------- */
  { const u0 = update; update = function(dt){
      if (S.on && state === 'over') overT = 0;   /* l'écran de fin classique reste caché : celui du niveau prend la place */
      u0(dt);
      if (!S.on) return;
      if (state === 'play'){
        const left = S.cur.len - dist;
        if (left < W + 120){ nextObs = Math.max(nextObs, 1e9); flyIn = 1e9; birdWait = false; sockIn = fireIn = slowIn = 1e9; }
        if (left <= 0) win();
        bar.querySelector('.tr i').style.width = (prog()*100).toFixed(1) + '%';
      }
      if (state === 'over'){ S.endT += dt;
        if (S.won && Math.random() < dt*10) addConfetti(1, true);
        if (!S.shown && S.endT > (S.won ? 1.1 : .7)) showEnd(); }
    }; }
  { const d0 = draw; draw = function(){ d0();
      if (!S.on || state === 'title') return;
      const fx = Math.round(P.x + (S.cur.len - dist)); if (fx < -20 || fx > W + 20) return;
      /* ligne d'arrivée : deux poteaux et une banderole à damier, bande blanche au sol */
      const top = GY - 64;
      ctx.fillStyle = C.plum; ctx.fillRect(fx - 2, top - 1, 4, GY - top + 1); ctx.fillRect(fx + 34, top - 1, 4, GY - top + 1);
      ctx.fillStyle = C.white; ctx.fillRect(fx - 1, top, 2, GY - top); ctx.fillRect(fx + 35, top, 2, GY - top);
      ctx.fillStyle = C.plum; ctx.fillRect(fx - 2, top - 1, 40, 10);
      for (let r = 0; r < 2; r++) for (let k = 0; k < 9; k++){ ctx.fillStyle = (r + k) % 2 ? C.plum : C.white; ctx.fillRect(fx - 1 + k*4, top + r*4, 4, 4); }
      ctx.globalAlpha = .55; ctx.fillStyle = C.white; ctx.fillRect(fx, GY, 36, 3); ctx.globalAlpha = 1;
    }; }
  { const d0 = die; die = function(kind){
      if (!S.on || state !== 'play') return d0.apply(this, arguments);
      const b = best; best = 1e15; d0.apply(this, arguments); best = b; P.newBest = false; P.prevBest = b;   /* un niveau ne touche pas au record du mode infini */
      if (state === 'over'){ S.won = false; S.endT = 0; S.shown = false; S.got = 0; S.rew = 0; }
    }; }
  { const q0 = quitToHome; quitToHome = function(){ if (!S.on) return q0.apply(this, arguments); const b = best; best = 1e15; q0.apply(this, arguments); best = b; }; }
  { const g0 = goHome; goHome = function(){ S.on = false; bar.hidden = true; ui.hi.style.visibility = ''; hideEnd(); return g0.apply(this, arguments); }; }
  { const s0 = startGame; startGame = function(){ hideEnd(); if (!S.on){ bar.hidden = true; ui.hi.style.visibility = ''; } return s0.apply(this, arguments); }; }

  return { on: () => S.on, won: () => S.on && S.won, speed: () => mix(S.cur.sp), diff: () => mix(S.cur.d), theme: () => S.cur.th,
    play, open, isOpen: () => isOpen, LEVELS, stars, S };
})();
