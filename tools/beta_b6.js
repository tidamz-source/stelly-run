
/* ================= BETA b6 : plateformes et grands trous (mode Niveaux) ================= */
/* Grand trou : on tombe si on le traverse au sol (saut appuyé pour les trous moyens).
   Très grand trou (niveaux 3 à 5) : une plateforme au milieu, on saute dessus puis on repart.
   Plateformes bonus : on peut monter dessus (par le dessus seulement), y courir et retomber au bout ; disques posés dessus.
   Escalier : deux plateformes de plus en plus hautes, les disques sont sur la plus haute. */
const PLAT = (() => {
  /* par niveau : part des grands trous et des plateformes parmi les obstacles */
  const FEAT = [ { pit:0, plat:.16 }, { pit:.14, plat:.1 }, { pit:.18, plat:.12 }, { pit:.22, plat:.14 }, { pit:.24, plat:.16 } ];
  const H1 = 42, H2 = 86;   /* hauteur des plateformes : atteinte d'un saut appuyé (≈ 54 px), puis d'un second saut depuis la première */
  Object.assign(TEXTS, { 'death.pit': { fr:'Tombée dans le trou !', en:'Fell in the pit!', es:'¡Al hoyo!' } });
  let pits = [], plats = [];
  const S = LV.S, on = () => S.on;
  const onPlat = pl => P.x + 5 > pl.x && P.x - 5 < pl.x + pl.w;
  const overPit = () => !!S.fell || pits.some(p => P.x > p.x + 4 && P.x < p.x + p.w - 4);
  const clear = () => { pits = []; plats = []; S.fell = false; };
  /* atterrissage sur une plateforme : seulement en descendant, si les pieds la traversent pendant cette étape */
  function land(py0){
    if (!on() || P.vy < 0 || P.sink) return false;
    for (const pl of plats) if (py0 <= pl.y + .01 && P.y >= pl.y && onPlat(pl)){
      sqLand(P.vy); P.y = pl.y; P.vy = 0; P.ground = true; P.stomps = 0;
      if (state === 'play'){ P.land = .09; dust(P.x, pl.y - 1, 5); }
      return true; }
    return false;
  }
  const gap = () => speed*.64 + 72 + S.rnd()*90;
  function arc(cx, n, sp, peak, base){ const gid = newGroup(n), h = (n - 1)/2;
    for (let i = -h; i <= h; i++) discs.push({ x: cx + i*sp, y: base - peak*(1 - Math.pow(i/(h + .7), 2)), g: gid }); }
  function row(x, n, y, hi){ const gid = newGroup(n); if (hi) groups[gid].hi = 1; for (let i = 0; i < n; i++) discs.push({ x: x + i*24, y, g: gid }); }
  /* tailles proportionnelles à la vitesse : un saut dure toujours le même temps, il couvre plus de terrain quand ça va vite */
  const K = () => Math.max(.92, speed/250);
  function addPit(d){
    const x0 = W + 16, k = K(), big = S.i >= 2 && S.rnd() < .3 + .45*d;
    if (!big){ const w = Math.round((62 + 30*d + S.rnd()*10)*k);
      pits.push({ x:x0, w }); arc(x0 + w/2, 5, Math.round(20*k), 40, GY - 32); nextObs = w + gap() + 40; }
    else { const w = Math.round((180 + 20*d)*k), pw = Math.round(84*k),   /* trop large pour un saut normal, franchissable d'un super saut de la chaussette */ px = x0 + Math.round((w - pw)/2);
      pits.push({ x:x0, w }); plats.push({ x:px, w:pw, y:GY - H1 }); row(px + 18, 3, GY - H1 - 16); nextObs = w + gap() + 60; }
  }
  function addPlat(){
    const x0 = W + 16, k = K(), a = Math.round(70*k), b = Math.round(84*k), o = Math.round(112*k);
    if (S.i >= 1 && S.rnd() < .5){
      plats.push({ x:x0, w:a, y:GY - H1 }, { x:x0 + o, w:b, y:GY - H2 }); row(x0 + o + (b - 48)/2, 3, GY - H2 - 16, true); nextObs = o + b + gap() + 30; }
    else { const c = Math.round(104*k); plats.push({ x:x0, w:c, y:GY - H1 - 4 }); row(x0 + (c - 72)/2, 4, GY - H1 - 20); nextObs = c + gap() + 20; }
  }
  /* les grands trous et plateformes remplacent une partie des obstacles du niveau (même graine : même parcours) */
  { const s0 = spawnObstacle; spawnObstacle = function(){
      if (!on() || t < 3 || S.cur.len - dist < W + 320) return s0.apply(this, arguments);
      const F = FEAT[S.i] || {}, r = S.rnd();
      if (r < (F.pit || 0)) return addPit(lvl());
      if (r < (F.pit || 0) + (F.plat || 0)) return addPlat();
      return s0.apply(this, arguments);
    }; }
  { const u0 = update; update = function(dt){
      u0(dt);
      if (!on() || state === 'title') return;
      const dx = spEff*dt;
      for (const p of pits) p.x -= dx; for (const pl of plats) pl.x -= dx;
      pits = pits.filter(p => p.x + p.w > -40); plats = plats.filter(pl => pl.x + pl.w > -40);
      if (P.sink) return;
      /* au bout d'une plateforme : Stelly retombe */
      if (P.ground && P.y < GY - .5 && !plats.some(pl => Math.abs(pl.y - P.y) < 1 && onPlat(pl))){ P.ground = false; P.vy = 0; }
      /* au sol au-dessus d'un trou : elle tombe dedans */
      if (P.ground && P.y >= GY - .5 && overPit()){ P.ground = false; P.vy = 0; }
      if (state === 'play' && P.y > GY + 12 && overPit()){
        S.fell = true; die('pit');
        if (state === 'over'){ P.vy = 60; P.ground = false; shake = .2; }
        else { S.fell = false; P.y = GY; P.vy = -560; P.ground = false; }   /* bouclier ou ressort : elle rebondit hors du trou */
      }
    }; }
  { const s0 = startGame; startGame = function(){ clear(); return s0.apply(this, arguments); }; }
  { const g0 = goHome; goHome = function(){ clear(); return g0.apply(this, arguments); }; }

  /* dessin (avant Stelly) : trou sombre avec parois, plateformes jaunes rivetées avec leur ombre au sol */
  function draw(){
    if (!pits.length && !plats.length) return;
    for (const p of pits){ const x = Math.round(p.x); if (x > W || x + p.w < 0) continue;
      ctx.fillStyle = '#1B0B1D'; ctx.fillRect(x, GY, p.w, H - GY);
      ctx.fillStyle = '#3B1C3E'; ctx.fillRect(x, GY, 3, H - GY); ctx.fillRect(x + p.w - 3, GY, 3, H - GY);
      ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(x + 3, GY, p.w - 6, 3);
      ctx.fillStyle = C.plum; ctx.fillRect(x - 1, GY, 1, H - GY); ctx.fillRect(x + p.w, GY, 1, H - GY); }
    for (const pl of plats){ const x = Math.round(pl.x), y = Math.round(pl.y), w = pl.w; if (x > W || x + w < 0) continue;
      if (!pits.some(p => x + w/2 > p.x && x + w/2 < p.x + p.w)){ ctx.globalAlpha = .25; ctx.fillStyle = C.plum; ctx.fillRect(x + 4, GY + 1, w - 8, 2); ctx.globalAlpha = 1; }
      ctx.fillStyle = C.plum; ctx.fillRect(x - 1, y - 1, w + 2, 10);
      ctx.fillStyle = C.yellow; ctx.fillRect(x, y, w, 4);
      ctx.fillStyle = C.yellowL; ctx.fillRect(x, y, w, 1);
      ctx.fillStyle = C.orange; ctx.fillRect(x, y + 4, w, 4);
      ctx.fillStyle = C.plum; for (let k = x + 4; k < x + w - 3; k += 10) ctx.fillRect(k, y + 5, 2, 2); }
  }
  return { land, pit: () => on() && overPit(), busy: () => on() && (pits.some(p => p.x + p.w > P.x - 6) || plats.some(pl => pl.x + pl.w > P.x - 6)),
    draw, get pits(){ return pits; }, get plats(){ return plats; } };
})();
