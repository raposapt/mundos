/* tempo-arte.js — a aguarela do farol, trazida do widget «Weather» do Ark: a luz segue a hora de cada cidade e o céu o tempo que lá faz.
   Só desenha. O que o widget pedia ao Android (ruído, sombreado, camadas) está feito aqui por cima do canvas. */
(() => {
const M = window.M;
const NAVY = [20,44,74],PAPER = [255,252,245],SLATE = [84,104,152];
// sky from top to horizon, sea from far to near, tint and its strength, glow, orb, ink
const PHASE = {
  dawn: { sky: [[176,200,236],[240,214,222],[255,216,172]],sea: [[250,218,200],[168,194,224]],
    tint: [206,150,170],dim: .14,glow: [255,226,168],orb: [[255,214,120],[252,150,104]],ink: NAVY },
  day: { sky: [[138,194,232],[198,225,241],[254,228,208]],sea: [[208,230,236],[140,194,220]],
    tint: [120,150,200],dim: 0,glow: [255,236,182],orb: [[255,222,104],[250,160,84]],ink: NAVY },
  dusk: { sky: [[166,176,226],[238,184,198],[255,190,138]],sea: [[248,194,174],[160,170,216]],
    tint: [130,90,150],dim: .22,glow: [255,206,140],orb: [[255,190,100],[244,112,92]],ink: NAVY },
  night: { sky: [[24,40,86],[46,72,128],[126,130,178]],sea: [[78,98,150],[26,46,94]],
    tint: [30,46,98],dim: .5,glow: [128,146,196],orb: [[255,246,214],[246,218,160]],ink: [252,248,238] }
};
// veil over the sky, its strength, color of clouds, depth of dark blooms
const KIND = {
  clear: [PAPER,0,PAPER,0],partly: [PAPER,0,PAPER,0],cloudy: [[192,204,220],.62,[243,243,246],.3],
  rain: [[166,184,206],.72,[200,210,224],.42],storm: [[148,162,194],.86,[158,168,198],.55],
  snow: [[206,214,230],.74,[246,247,252],.24],fog: [[224,228,232],.84,[250,248,244],.08]
};

let R; // the next random number
const mix = (a,b,t) => a.map((v,i) => v + (b[i] - v)*t);
const ink = (k,a = 1) => Array.isArray(k) ? `rgba(${k.map(v => Math.round(v))},${+a.toFixed(2)})` : k;
const ease = (a,b,v) => { v = Math.max(0,Math.min(1,(v - a)/(b - a))); return v*v*(3 - 2*v); };

function air(d) {
  const p = PHASE[d.phase] || PHASE.day,kind = KIND[d.kind] ? d.kind : "cloudy",[g,a,cl,heavy] = KIND[kind];
  const night = p === PHASE.night,low = !night && p !== PHASE.day,veil = mix(g,p.tint,night ? .74 : p.dim),v = low ? a*.72 : a;
  const sea = p.sea.map(k => mix(k,veil,v*.7));
  const t = (k,f = 1) => mix(k,p.tint,p.dim*f);
  return { ...p,t,kind,night,heavy,veil,low,open: !a,cloud: t(cl,night ? 1.1 : .8),beam: night || kind === "fog",
    sky: p.sky.map((k,i) => mix(k,veil,i > 1 ? v*.5 : v)),sea,
    ground: "#" + mix(sea[1],sea[0],kind === "fog" ? .5 : .2).map(q => Math.round(q).toString(16).padStart(2,"0")).join(""),
    lamp: night || kind === "fog" || kind === "storm" || p === PHASE.dusk };
}

// The color around the art, "#RRGGBB": that of the near sea, which is close to the top of the sky in each light
const groundOf = d => air(d).ground;

const P = s => new Path2D(s);
function trace(pts,soft,open) {
  const p = P(),n = pts.length,m = i => pts[i % n].map((v,j) => (v + pts[(i + 1) % n][j])/2);
  if (soft) { p.moveTo(...m(0)); for (let i = 1; i <= n; i++) p.quadraticCurveTo(...pts[i % n],...m(i)); }
  else pts.forEach((q,i) => i ? p.lineTo(...q) : p.moveTo(...q));
  if (!open) p.closePath();
  return p;
}
function fill(c,p,k,a) { c.fillStyle = ink(k,a); c.fill(p); }
function line(c,p,k,a,z) { c.strokeStyle = ink(k,a); c.lineWidth = z; c.stroke(p); }
// A wash: a thin glaze off the line, the color, pigment pooled inside the rim, a dark edge
function wash(c,p,k,rim,a = .5) {
  c.globalAlpha = 0.32; at(c,1.3,-1,1,() => fill(c,p,k)); c.globalAlpha = 1;
  fill(c,p,k);
  c.save(); c.clip(p); line(c,p,rim,a*.3,4.2); c.restore();
  line(c,p,rim,a,.7);
}
function at(c,x,y,s,f,sy = s) { c.save(); c.translate(x,y); c.scale(s,sy); f(); c.restore(); }
// A soft spot; with ring it is a bloom with its tide line
function spot(c,x,y,r,k,a,ring,sq = 1) {
  const g = c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,ink(k,a)); g.addColorStop(ring ? .74 : .45,ink(k,a*(ring ? .8 : .5))); g.addColorStop(1,ink(k,0));
  at(c,x,y,1,() => { c.fillStyle = g; c.fillRect(-r,-r,2*r,2*r); },sq);
}
function fade(c,x0,y0,x1,y1,...stops) {
  const g = c.createLinearGradient(x0,y0,x1,y1);
  stops.forEach((s,i) => g.addColorStop(i/(stops.length - 1),ink(s)));
  return g;
}
const blob = (c,x,y,r,seed,amp = .08) => trace(Array.from({ length: 14 },(_,i) => {
  const a = i/14*6.2832,q = r*(1.02 + amp*c.noise(Math.cos(a)*1.3 + seed,Math.sin(a)*1.3));
  return [x + Math.cos(a)*q,y + Math.sin(a)*q];
}),true);
const MOON = "M3.2-9.5A10 10 0 1 1-7 7.1Q7.2 5.6 3.2-9.5Z";

function paintSky(c,w,b,S,L,sun,n) {
  const dark = mix(L.veil,L.night ? [16,26,60] : [86,100,146],.5);
  c.shade(-40,-40,w + 80,b + 42,(x,y) => {
    const u = x/S,v = y/S,n1 = c.noise(u*.011 + 3,v*.017 + 7),n2 = c.noise(u*.034 + n1*1.6,v*.045 + 20);
    const t = y/b + n1*.16,r = Math.hypot(x - sun.x,y - sun.y)/sun.r + n2*.5 + n1*.5;
    let k = mix(mix(L.sky[0],L.sky[1],ease(0,.55,t)),L.sky[2],ease(.5,1,t)*.92);
    k = mix(k,L.cloud,ease(.04,.62,n1*.7 + n2*.45)*(L.night ? .18 : .6));
    k = mix(k,dark,ease(-.05,.5,-n1*.6 - n2*.5)*L.heavy);
    if (L.open) k = mix(k,L.glow,(1 - ease(.7,4.6,r))*.9);
    const tide = (1 - ease(0,.04,Math.abs(n1*.8 + n2*.3 + .19)))*13 + (R() - .5)*6;
    return [(k[0] - tide*1.3)/255,(k[1] - tide*.8)/255,(k[2] - tide*.3)/255];
  },n);
}

function paintOrb(c,L,{ x,y,r }) {
  const [a,z] = L.orb;
  if (L.night) {
    spot(c,x,y,r*2.4,[200,210,240],.35);
    return at(c,x,y,r*.08,() => wash(c,P(MOON),fade(c,-9,-9,9,9,a,z),[214,176,130],.6));
  }
  spot(c,x,y,r*2.3,a,.55);
  wash(c,blob(c,x,y,r,5),fade(c,x - r,y - r,x + r*.6,y + r,a,mix(a,z,.45),z),mix(z,[214,84,50],.5),.6);
  spot(c,x - r*.28,y - r*.3,r*.52,[255,250,212],.8,true);
}

// A cloud: crisp on top, lost beneath
const LOBES = [[-.68,.3,.2],[-.27,.4,.43],[.2,.42,.58],[.64,.34,.3]];
function paintCloud(c,x,y,W,a,seed,L,flip = 1) {
  const top = [],n = 40,k = L.cloud,dark = L.t(mix(k,[112,126,178],L.open ? .42 : .5),.5);
  for (let i = 0; i <= n; i++) {
    const u = i/n*2 - 1,q = Math.max(...LOBES.map(([p,r,z]) => Math.sqrt(Math.max(0,1 - ((u*flip - p)/r) ** 2))*z));
    top.push([x + u*W + c.noise(i*.5,seed)*W*.03,y - q*W + c.noise(i*.4,seed + 11)*W*.05]);
  }
  const under = Array.from({ length: 11 },(_,i) => [x + (1 - i/5)*W,y + (1 - (1 - i/5) ** 2)*W*.2 + c.noise(i*.6,seed + 30)*W*.08]);
  const p = trace([...top,...under]);
  c.save(); fill(c,p,fade(c,0,y - W*.6,0,y + W*.2,ink(k,a),ink(k,a),ink(k,a*.8),ink(k,0)));
  c.clip(p);
  for (const [q,r,z] of LOBES) spot(c,x + (q*flip - .1)*W,y - z*W*.08,r*W*1.05,dark,.62*a,false,.62);
  spot(c,x,y + W*.08,W*.95,dark,.6*a,false,.2);
  if (L.open) spot(c,x + W*.1,y - W*.5,W*.42,L.glow,.6*a);
  spot(c,x + W*.34*flip,y - W*.2,W*.15,k,.7*a,true);
  c.restore();
  for (let i = 3; i < n - 3; i += 3)
    line(c,trace(top.slice(i,i + 4),false,true),mix(dark,SLATE,.5),a*(.14 + .4*Math.max(0,.5 + c.noise(i*.3,seed + 60))),.8);
}

function paintSea(c,w,h,b,S,L,sun,n,free) {
  c.shade(-40,b - 1,w + 80,h - b + 41,(x,y) => {
    const t = (y - b)/(h - b),m = c.noise(x*.012 + 50,y*.06),q = c.noise(x*.03,y*.17 + 9);
    let k = mix(L.sea[0],L.sea[1],ease(0,.9,t + m*.3));
    k = mix(k,L.night ? L.sea[0] : PAPER,ease(.05,.7,m*.6 + q*.55)*.42);
    if (L.open) k = mix(k,L.glow,Math.exp(-(((x - sun.x - q*12)/(sun.r*(.9 + t*.6))) ** 2))*(.85 - t*.5)*(L.night ? .5 : 1));
    return k.map(v => (v + (R() - .5)*6)/255);
  },n);
  const deep = mix(L.sea[1],L.night ? [12,24,60] : [40,84,130],.62);
  c.fillStyle = ink(deep,.4); c.fillRect(-40,b - .4,w + 80,.8);
  // strokes in blue and bare paper, most on the path of the light
  for (let pass = 0; pass < 2; pass++) {
    const p = P();
    for (let i = 0; i < 46; i++) {
      const q = R(),y = b + 3 + q*q*(h - b),l = (4 + R()*15*(.5 + q))*S,z = (.7 + q)*S;
      const x = pass && L.open && i < 22 ? sun.x + (R() - .5)*sun.r*2 : R()*w;
      if (!free(x,y,l)) continue;
      p.moveTo(x - l,y); p.quadraticCurveTo(x - l*.2,y - z,x + l,y + .4); p.quadraticCurveTo(x + l*.1,y + z,x - l,y);
    }
    fill(c,p,pass ? L.night ? [196,210,240] : PAPER : deep,pass ? L.night ? .5 : .82 : .34);
  }
  // storm: swells with torn white caps
  if (L.kind === "storm") for (let i = 0; i < 40; i++) {
    const q = i/39,y = b + 4*S + q*(h - b),s = (.5 + q*.7)*S,x = (i*.382 + .1)%1*(w + 20) - 10;
    if (free(x,y,s*12)) at(c,x,y,s*(1 + R()*.6),() => {
      fill(c,P("M-21 3Q-8 1.4-.6-4.6Q7 1 21 3Q0 5-21 3Z"),fade(c,0,-5,0,5,ink(deep,.85),ink(deep,0)));
      fill(c,P("M-10 .4Q-6-.8-3.6-3L-2.4-2.8L-.4-5.2L1.2-3.8L2.6-4Q5-1.6 10-.2L6.6 0L5 1.2L3-.4L1 .8L-1.4-.8L-3.8 1L-5.6 0Z"),L.t(PAPER,.4));
    },s);
  }
}

// In units of the tower: its foot is 0, the water 22
// isle: the land ends in the sea on both sides, for a wide view
function paintLand(c,L,lit,free,isle) {
  const snow = L.kind === "snow",t = L.t,green = t([150,186,120]),teal = t([70,122,112]),rock = t([204,168,152]),dark = t([92,88,124]);
  fill(c,P(isle ? "M-62 21L-52 26H-56L-44 31H-49L-36 37H112L126 31H120L142 25H136L148 21Z" : "M-62 21L-52 26H-56L-44 31H-49L-36 37H200V21Z"),fade(c,0,20,0,38,ink(teal,.5),ink(teal,0)));
  const land = P((isle ? "M146 23Q140 15 128 13Q120 3 106-3Q94-11 78-10.5Q64-10 52-6" : "M200 23V-12Q150-4 112-10Q80-12 52-6") + "Q30-1 0 0H-16Q-26 1-33 4Q-40 6-44 11Q-52 13-56 19L-63 23Z");
  if (!snow) for (const [x,r] of [[57,5],[64,7],[73,5]]) wash(c,blob(c,x,-9,r,x,.3),mix(teal,green,r/10),teal,.6);
  c.save();
  wash(c,land,fade(c,lit*70,-8,-lit*60,16,mix(green,t([240,226,130]),.5),green,mix(green,teal,.55)),teal,.8);
  c.clip(land);
  for (const [x,y,r,k,a] of [[-22,6,16,teal,.5],[14,8,17,t([220,218,122]),.6],[34,4,15,teal,.5],[64,2,22,t([232,208,120]),.5],[92,6,18,teal,.45]])
    spot(c,x,y,r,k,a,true,.5);
  if (snow) {
    fill(c,land,t([250,251,255],.5),.95);
    for (const [x,y,r] of [[-30,9,18],[6,9,20],[44,5,20],[80,4,22]]) spot(c,x,y,r,t([150,172,218],.6),.6,true,.34);
  } else fill(c,P("M-2 0C4 6-22 5-18 10C-15 14-30 13-33 22H-26C-24 14-10 15-13 10C-14 6 9 7 3 0Z"),t([252,232,200]),.8);
  wash(c,P("M-64 24L-58 17.6-50 12-44 15-37 12.5-31 17-20 16-10 19 4 16.5 16 19 30 15.5 44 18 60 14.5 78 18 96 15 118 18.5 " + (isle ? "131 15.5 140 18 150 24Z" : "140 14 165 18 200 14V24Z")),
    fade(c,0,11,0,24,rock,mix(rock,dark,.6)),dark,.5);
  for (let x = -50; x < 150; x += 17) spot(c,x,16 + R()*6,10,R() < .5 ? t([244,190,158]) : t([126,124,168]),.6,true,.6);
  const f = P(),g = P(),foam = P();
  for (let x = -54; x < (isle ? 138 : 150); x += 4 + R()*12) {
    const y = 15 + R()*4,z = 2 + R()*5;
    f.moveTo(x,y); f.lineTo(x - lit*z*.4,24); f.lineTo(x - lit*z*1.5,24); f.lineTo(x - lit*z*.7,y + 2);
  }
  fill(c,f,dark,.32);
  c.restore();
  // tufts of grass, or a few tips through the snow
  for (let i = 0; i < (snow ? 10 : 34); i++) {
    const x = -40 + R()*(isle ? 146 : 190),y = (x < 0 ? -x*.17 : -Math.min(8,x*.1)) + 2 + R()*10;
    if (snow || x < -34 || x > 6) for (const q of [-1,0,1.2]) { g.moveTo(x + q*.5,y); g.lineTo(x + q*1.1,y - 1.7 + Math.abs(q)*.5); }
  }
  line(c,g,teal,.6,.45);
  // foam, and spray in a storm
  for (let x = -76; x < 150; x += 5 + R()*16) {
    const l = 2 + R()*7,q = 21.4 + R();
    if (free(x,23.4,l)) { foam.moveTo(x - l,23.4); foam.quadraticCurveTo(x,q,x + l,23.6); foam.quadraticCurveTo(x,24.6,x - l,23.4); }
  }
  if (L.kind === "storm") for (let i = 0; i < 46; i++) {
    const a = R()*3.1,q = R()*18,x = -60 + Math.cos(a)*q,y = 22 - Math.sin(a)*q,r = .3 + R()*(1.5 - q/18);
    if (free(x,y,r)) { foam.moveTo(x,y); foam.arc(x,y,r,0,7); }
  }
  fill(c,foam,t(PAPER,.5),.92);
}

function paintTower(c,L,lit) {
  const t = (k,f = .72) => L.t(k,f),white = t(L.kind === "storm" ? [240,242,248] : [255,253,248],.5),shadow = t([132,146,200]),rim = t(SLATE);
  const coral = t([236,111,91],.5),red = t([184,60,62]),snow = L.kind === "snow",pane = L.lamp ? "#FFE28A" : t([96,124,164]);
  const shade = r => fade(c,r,0,-r,0,ink(shadow,0),ink(shadow,0),ink(shadow,.5),ink(shadow,.42));
  wash(c,P("M18 1V-8H38V1Z"),mix(white,shadow,.16),rim);
  wash(c,P("M32-12V-17.4H35.2V-12Z"),t([220,160,144]),rim);
  wash(c,P("M15.8-7.4L20.6-15.2Q28-14.6 35.6-15.4L40.2-7.8Q28-7 15.8-7.4Z"),snow ? white : fade(c,16,0,40,0,t([112,132,174]),t([156,172,204])),rim,.7);
  fill(c,P("M22-5.4H25.2V-2H22ZM31-5.4H34.2V-2H31Z"),pane);
  // the tower, mirrored to the light
  c.scale(lit,1);
  const tower = P("M-11 .6Q-9.4-16-8.4-38L-7-70H7L8.4-38Q9.4-16 11 .6Q0 2.6-11 .6Z");
  c.save(); wash(c,tower,white,rim,.6); c.clip(tower);
  wash(c,P("M-12-29Q0-31.6 12-28.6V-47.4Q0-50.6-12-47.6Z"),fade(c,0,-49,0,-29,mix(coral,white,.2),coral,mix(coral,red,.3)),red,.6);
  c.fillStyle = shade(11); c.fillRect(-12,-72,24,76);
  fill(c,P("M-12 4H-4.4L-4.8-18-3.1-36-3.6-54-2.9-72H-12Z"),shadow,.22);
  c.restore();
  wash(c,P("M-3 1.4V-6A3 3 0 0 1 3-6V1.4Z"),t([104,126,170]),rim,.7);
  fill(c,P("M-.9-18V-21.4A1.4 1.4 0 0 1 1.9-21.4V-18ZM-1.8-58V-61.4A1.4 1.4 0 0 1 1-61.4V-58Z"),pane);
  // lantern room
  if (L.lamp) spot(c,0,-82,24,[255,226,138],.6);
  const glass = t([150,186,214]);
  c.fillStyle = L.lamp ? fade(c,-5,0,5,0,"#FFD36E","#FFFBE2","#FFD36E") : fade(c,-5,0,5,0,glass,t([240,248,250]),glass);
  c.fillRect(-5,-88.5,10,12.5);
  const corbel = P("M-7-69.6L-10.4-73.6H10.4L7-69.6Z"),dome = P("M-7.6-88Q-5.6-96.4 0-97.4Q5.6-96.4 7.6-88Q0-89.4-7.6-88Z");
  wash(c,corbel,white,rim,.6); fill(c,corbel,shade(10));
  fill(c,P("M-11.4-75.6H11.4V-73.4H-11.4Z"),snow ? white : t([92,112,156]));
  line(c,P("M-10.8-75V-81M-7.2-75V-81M-3.6-75V-81M3.6-75V-81M7.2-75V-81M10.8-75V-81M-11-81H11M-5-76V-88.6M-1.7-76V-88.6M1.7-76V-88.6M5-76V-88.6M0-96V-104"),t([66,86,132]),.9,.7);
  wash(c,dome,snow ? white : coral,snow ? rim : red,.7); fill(c,dome,shade(7.6));
  fill(c,P("M-1.5-98.4A1.5 1.5 0 1 1 1.5-98.4A1.5 1.5 0 1 1-1.5-98.4Z"),coral);
}

// The two arms of the light, 1 straight line; the left one fades out at its reach, or is left out
function paintBeam(c,x,y,S,L,reach) {
  c.layer({ filter: `blur(${1.6*S}px)` },() => {
    const k = L.night ? [255,238,176] : [255,222,132];
    for (const [l,dy,all] of [[-reach,.33,165*S],[120*S,-.33,120*S]]) if (Math.abs(l) > 30*S) for (const [f,a] of [[.2,.6],[.09,.8]]) {
      const z = Math.abs(l),g = c.createRadialGradient(x,y,0,x,y,z);
      [1,.42,.14,0].forEach((v,i) => g.addColorStop([0,.3,.6,1][i],ink(k,a*v ** (z/all))));
      fill(c,trace([[x,y - 3*S],[x + l,y + (dy - f)*z],[x + l,y + (dy + f)*z],[x,y + 3*S]]),g);
    }
  });
}

// x tower, b horizon, S scale, up and low the sun's places, calm the boxes of the words, n samples,
// words: they end at this x and y, and the left arm of the beam fades out before them if it does not pass below
function scene(c,w,h,L,{ x,b,S,up,low,calm,n,isle,words: [wx,wy] }) {
  const r = up.r,sun = L.low ? { x: low,y: b - r*.35,r: r*1.1 } : up,lit = sun.x > x ? 1 : -1,snow = L.kind === "snow";
  const free = (px,py,m = 0) => !calm.some(q => px + m > q[0] && px - m < q[2] && py > q[1] && py < q[3]);
  c.seed(54); R = () => c.random();
  paintSky(c,w,b,S,L,sun,n*.74);
  if (L.night && L.open) {
    const p = P();
    for (let i = 0; i < 60; i++) {
      const q = R(),px = R()*w,py = R()*b*.9;
      if (free(px,py,3)) { p.moveTo(px,py); p.arc(px,py,.35 + q*q*.9,0,7); }
    }
    fill(c,p,"#FFFAE8");
  }
  if (L.open) paintOrb(c,L,sun);
  if (L.kind !== "clear" && L.kind !== "fog") {
    if (!L.open || !L.low) paintCloud(c,low - r,b - 9*S,r*2.1,.6,33,L,-1);
    if (!L.open) { paintCloud(c,up.x + r*.9,up.y - r*.1,r*2.5,.85,12,L,-1); paintCloud(c,up.x - r*.6,up.y + r*1.5,r*2.1,.9,21,L); }
    const m = L.night && L.open ? .7 : .2;
    paintCloud(c,up.x + r*m,up.y + r*(.9 + m*.7),r*2,1,5,L);
  }
  if (L.kind === "storm" && free(low + r,b - r,r*.5)) {
    spot(c,low + r,b - r,r*2,[255,240,190],.7);
    at(c,low + r,b - r*1.9,r/52,() => {
      line(c,P("M6 0L-4 24L3 28L-6 55L0 58L-9 100"),"#FFE9A8",1,6);
      line(c,P("M6 0L-4 24L3 28L-6 55L0 58L-9 100M3 28L13 41L12 50L19 60"),"#FFFDF0",1,2.6);
    });
  }
  paintSea(c,w,h,b,S,L,sun,n*.26,free);
  const lamp = b - 90*S;
  if (L.beam) paintBeam(c,x,lamp,S,L,lamp + (x - wx)*.13 - 5*S > wy ? 165*S : Math.min(165*S,x - wx));
  at(c,x,b - 8*S,S,() => { paintLand(c,L,lit,(u,v,m) => free(x + u*S,b + (v - 8)*S,m*S),isle); paintTower(c,L,lit); });
  // rain or snow
  if (snow || L.kind === "rain" || L.kind === "storm") for (const pass of [0,1]) {
    const p = P();
    for (let i = 0; i < 70; i++) {
      const px = R()*(w + 20) - 5,py = R()*h,q = R(),l = (6 + q*9)*S;
      if (!free(px,py,6)) continue;
      p.moveTo(px,py);
      if (snow) p.arc(px,py,(.7 + q*q*1.6)*S,0,7); else p.lineTo(px - l*.3,py + l);
    }
    if (snow) fill(c,p,pass ? PAPER : L.t([226,233,246],.5),.92);
    else line(c,p,L.night ? [170,190,230] : pass ? PAPER : [72,104,152],.55,.9);
  }
  // fog over horizon, headland and foot of the tower
  if (L.kind === "fog") for (const [px,py,q,a] of [[.1,0,.62,.9],[.62,-16,.4,.75],[.95,6,.5,.85],[.5,12,.55,.7]])
    spot(c,px*w,b + py*S,q*w,L.night ? [120,136,178] : [247,246,244],a,false,.14/q*S);
  for (const k of [PAPER,SLATE]) {
    const p = P();
    for (let i = 0; i < w*h/170; i++) p.rect(Math.round(R()*w*5)/5,Math.round(R()*h*5)/5,.8,.7);
    fill(c,p,k,k === PAPER ? L.night ? .14 : .5 : .2);
  }
  // the edges run out into the ground
  if (!isle) c.layer({ filter: "blur(9px)" },() => { c.strokeStyle = L.ground; c.lineWidth = 80; c.strokeRect(-62,-62,w + 124,h + 124); });
}

// A sign of the weather, 20 units wide
function sign(c,x,y,s,kind,moon,L) {
  const part = kind === "partly",k = { rain: [176,190,214],storm: [146,156,190],cloudy: [226,230,240] }[kind] || PAPER;
  const drop = L.night ? [156,200,244] : [44,104,170];
  at(c,x,y,s,() => {
    c.lineCap = "round";
    if (part || kind === "clear") at(c,part ? 3.4 : 0,part ? -3.6 : 0,part ? .64 : .8,() =>
      wash(c,moon ? P(MOON) : blob(c,0,0,10,3),fade(c,-9,-9,9,9,moon ? "#FFF3C8" : "#FFD967",moon ? "#F6CE86" : "#F79A50"),moon ? [176,128,84] : [214,106,50],.75));
    if (kind === "fog") line(c,P("M-7-5Q-2-7.6 1-5T6-5M-9.5 0Q-4-2.6 0 0T9.5 0M-5 5Q-1 2.4 2 5T8 5"),L.night ? [214,222,240] : [92,116,156],1,1.9);
    else if (kind !== "clear") at(c,part ? -1.4 : 0,part ? 5 : kind === "cloudy" ? 3.6 : 1.4,part ? .82 : 1,() =>
      wash(c,P("M-7.2 0C-12-1-10-6.6-5.4-5.2C-4-11.2 3.6-11.4 4.4-5.6C10.6-6.6 11.4 0 6.8 0Z"),fade(c,0,-10,0,0,mix(k,PAPER,.6),k),[70,92,142],.8));
    if (kind === "rain") line(c,P("M-4.2 4.6L-5.8 9M.4 4.6L-1.2 9M5 4.6L3.4 9"),drop,1,1.9);
    if (kind === "snow") for (const [q,v] of [[-5,6],[0,9],[5,6]]) at(c,q,v,1,() => line(c,P("M0-2V2M-1.7-1L1.7 1M-1.7 1L1.7-1"),drop,1,.9));
    if (kind === "storm") wash(c,P("M1.4-1L-3.6 5.4L-.4 5L-2 10.6L4.2 3.2L.8 3.4L3.4-1Z"),"#FFC44E",[206,96,50],.8);
  });
}

/* ---------- o que falta ao canvas do browser ---------- */
const GR = Array.from({length: 256}, (_, i) => { const a = i * 2.39996; return [Math.cos(a), Math.sin(a)]; });
const HX = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) & 255; };
function ruido(x, y) {
  const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = t => t*t*t*(t*(t*6 - 15) + 10), g = (i, j) => { const k = GR[HX(a + i, b + j)]; return k[0]*(u - i) + k[1]*(v - j); };
  const p = s(u), q = s(v), m = g(0, 0) + (g(1, 0) - g(0, 0))*p, n = g(0, 1) + (g(1, 1) - g(0, 1))*p;
  return (m + (n - m)*q)*1.5;
}
function prepara(tela, w, h) {
  const e = Math.min(window.devicePixelRatio || 1, 2), c = tela.getContext('2d'); let z = 1;
  tela.width = Math.round(w*e); tela.height = Math.round(h*e); c.scale(e, e);
  c.noise = ruido; c.seed = n => { z = n; };
  c.random = () => { z = z + 0x6D2B79F5 | 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; };
  c.shade = (x, y, l, a, f, n) => {
    const nx = Math.max(2, Math.round(Math.sqrt(n*l/a))), ny = Math.max(2, Math.round(n/nx)), t = document.createElement('canvas'), k = t.getContext('2d'), d = k.createImageData(t.width = nx, t.height = ny);
    for (let j = 0, i = 0; j < ny; j++) for (let q = 0; q < nx; q++) { const r = f(x + (q + .5)*l/nx, y + (j + .5)*a/ny); d.data[i++] = r[0]*255; d.data[i++] = r[1]*255; d.data[i++] = r[2]*255; d.data[i++] = 255; }
    k.putImageData(d, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(t, x, y, l, a);
  };
  c.layer = (o, f) => { c.save(); c.filter = (o.filter || 'none').replace(/[\d.]+(?=px)/, v => v*e); f(); c.restore(); };
  return c;
}
M.arteTempo = {
  /* a cor que continua a aguarela para fora dela */
  chao: groundOf,
  /* a paisagem do cartão inteiro: x é o farol, b a linha do mar, alt a altura do farol; nas caixas de calma não há estrelas nem chuva, por causa das palavras */
  cena(tela, w, h, d, {x, b, alt, sol, calma, fim}) {
    const S = alt/113;
    scene(prepara(tela, w, h), w, h, air(d), { x, b, S, up: { x: sol, y: 26, r: 12 }, low: x - 46*S, calm: calma, n: Math.min(16000, 5000 + w*h/30), isle: true, words: fim });
  },
  sinal(tela, t, kind, noite) { sign(prepara(tela, t, t), t/2, t/2, t/27, kind, noite, air({ kind, phase: noite ? 'night' : 'day' })); }
};
})();
