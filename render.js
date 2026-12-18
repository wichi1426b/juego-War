/* Guerra de Reinos — gráficos 3D (three.js r128) */
(function () {
var T = THREE, D = window.D, N = D.N, U = D.U;
var R3 = window.R3 = {};
var renderer, scene, camera, world, dummy = new T.Object3D(), md = new T.Object3D(), tmpC = new T.Color(), mobile = false;
var matV, matA, matGhost, groundY = 0;
R3.uTime = { value: 0 };
R3.cam = { tx: 64, tz: 64, d: 26 };

/* ---------------- primitivas y fusión de geometrías ---------------- */
var PR = {};
function prim(k) {
  if (PR[k]) return PR[k];
  var g;
  if (k === 'box') g = new T.BoxGeometry(1, 1, 1);
  else if (k === 'cyl') g = new T.CylinderGeometry(0.5, 0.5, 1, 8);
  else if (k === 'cyl10') g = new T.CylinderGeometry(0.5, 0.5, 1, 10);
  else if (k === 'sph') g = new T.SphereGeometry(0.5, 8, 6);
  else if (k === 'cone') g = new T.ConeGeometry(0.5, 1, 8);
  else if (k === 'cone4') g = new T.ConeGeometry(0.5, 1, 4);
  else if (k === 'cone10') g = new T.ConeGeometry(0.5, 1, 10);
  else if (k === 'prism') { g = new T.CylinderGeometry(0.5, 0.5, 1, 3); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); }
  else if (k === 'taper') g = new T.CylinderGeometry(0.35, 0.5, 1, 8);
  else if (k === 'hemi') g = new T.SphereGeometry(0.5, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  else if (k === 'sphhi') g = new T.SphereGeometry(0.5, 8, 6);
  else if (k === 'sphlo') g = new T.SphereGeometry(0.5, 6, 4);
  else if (k === 'sphxs') g = new T.SphereGeometry(0.5, 5, 3);
  else if (k === 'oct') g = new T.OctahedronGeometry(0.5, 0);
  else if (k === 'wedge') { g = new T.CylinderGeometry(0.5, 0.5, 1, 3); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); g.translate(0, -0.125, 0); g.scale(1, 1 / 0.75, 1 / 0.866); }
  else if (k === 'rbox1' || k === 'rbox2') g = roundedBox(k === 'rbox1' ? 0.1 : 0.24);
  else {
    var m;
    if ((m = k.match(/^cap_([\d.]+)_([\d.]+)$/))) g = capsule(+m[1], +m[2]);
    else if ((m = k.match(/^chest_([\d.]+)$/))) g = chestGeo(+m[1]);
    else if ((m = k.match(/^cyl_(\d+)_([\d.]+)$/))) g = new T.CylinderGeometry(0.5 * +m[2], 0.5, 1, +m[1]);
    else if ((m = k.match(/^cone_(\d+)$/))) g = new T.ConeGeometry(0.5, 1, +m[1]);
    else if ((m = k.match(/^tor_([\d.]+)$/))) { g = new T.CylinderGeometry(0.5 * +m[1], 0.5, 1, 4); g.rotateY(Math.PI / 4); g.scale(Math.SQRT2, 1, Math.SQRT2); }
    else if ((m = k.match(/^ring_([\d.]+)(?:_(\d))?$/))) g = m[2] === '1' ? new T.TorusGeometry(0.5, 0.5 * +m[1], 3, 8) : m[2] === '2' ? new T.TorusGeometry(0.5, 0.5 * +m[1], 4, 11) : new T.TorusGeometry(0.5, 0.5 * +m[1], 5, 14);
    else g = new T.BoxGeometry(1, 1, 1);
  }
  return (PR[k] = g.index ? g.toNonIndexed() : g);
}
// caja con esquinas redondeadas y normales suaves
function roundedBox(r) {
  var g = new T.BoxGeometry(1, 1, 1, 2, 2, 2), p = g.attributes.position, n = g.attributes.normal, v = new T.Vector3(), inner = new T.Vector3(), d = new T.Vector3(), h = 0.5 - r;
  for (var i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); inner.set(Math.max(-h, Math.min(h, v.x)), Math.max(-h, Math.min(h, v.y)), Math.max(-h, Math.min(h, v.z)));
    d.subVectors(v, inner); var l = d.length(); if (l < 1e-6) continue; d.multiplyScalar(1 / l);
    p.setXYZ(i, inner.x + d.x * r, inner.y + d.y * r, inner.z + d.z * r); n.setXYZ(i, d.x, d.y, d.z);
  }
  return g;
}
// cápsula: radio abajo 0.5, radio arriba 0.5*ratio, largo total = aspect (en unidades de diámetro)
function capsule(ratio, aspect) {
  var rb = 0.5, rt = 0.5 * ratio, H = Math.max(aspect, rb + rt + 0.01), pts = [], i, a;
  for (i = 0; i <= 2; i++) { a = -Math.PI / 2 + i / 2 * Math.PI / 2; pts.push(new T.Vector2(Math.max(0.001, Math.cos(a) * rb), rb + Math.sin(a) * rb)); }
  for (i = 0; i <= 2; i++) { a = i / 2 * Math.PI / 2; pts.push(new T.Vector2(Math.max(0.001, Math.cos(a) * rt), H - rt + Math.sin(a) * rt)); }
  var g = new T.LatheGeometry(pts, 6); g.translate(0, -H / 2, 0); g.computeVertexNormals(); return g;
}
// torso abombado: cintura, pecho y hombros
function chestGeo(sh) {
  var prof = [[0.001, 0], [0.36, 0.02], [0.4, 0.25], [0.5, 0.6], [0.5 * sh + 0.02, 0.85], [0.42 * sh, 0.97], [0.001, 1.0]];
  var g = new T.LatheGeometry(prof.map(function (q) { return new T.Vector2(q[0], q[1]); }), 10); g.translate(0, -0.5, 0); g.computeVertexNormals(); return g;
}
var ROUND = 'rbox2';
function pt(k, col, x, y, z, sx, sy, sz, rx, ry, rz) {
  md.position.set(x, y, z); md.rotation.set(rx || 0, ry || 0, rz || 0); md.scale.set(sx, sy, sz); md.updateMatrix();
  return { k: k, col: col, m: md.matrix.clone(), b: 0, pv: null };
}
function box(c, w, h, d, x, y, z, rx, ry, rz) { return pt('box', c, x, y, z, w, h, d, rx, ry, rz); }
function cyl(c, r, h, x, y, z, rx, rz) { return pt('cyl', c, x, y, z, r * 2, h, r * 2, rx, 0, rz); }
function sph(c, r, x, y, z, sx, sy, sz) { return pt('sph', c, x, y, z, r * 2 * (sx || 1), r * 2 * (sy || 1), r * 2 * (sz || 1)); }
function cone(c, r, h, x, y, z, k, rx, ry) { return pt(k || 'cone', c, x, y, z, r * 2, h, r * 2, rx, ry, 0); }
function q20(v) { return Math.max(0.05, Math.round(v * 20) / 20); }
var LIB = {
  box: function (c, w, h, d, x, y, z, rx, ry, rz) { return pt(ROUND, c, x, y, z, w, h, d, rx, ry, rz); },
  sharp: function (c, w, h, d, x, y, z, rx, ry, rz) { return pt('box', c, x, y, z, w, h, d, rx, ry, rz); },
  cap: function (c, rt, rb, len, x, y, z, rx, ry, rz) { var b = Math.max(rb, 0.005); return pt('cap_' + q20(rt / b) + '_' + (Math.round(len / (2 * b) * 4) / 4), c, x, y, z, b * 2, b * 2, b * 2, rx, ry, rz); },
  chest: function (c, w, h, d, x, y, z, rx, ry, rz, sh) { return pt('chest_' + q20(sh || 1), c, x, y, z, w, h, d, rx, ry, rz); },
  round: function (lvl) { ROUND = lvl === 0 ? 'box' : lvl === 1 ? 'rbox1' : 'rbox2'; },
  bone: function (id, pv, parts, pv2) { (function walk(a) { a.forEach(function (q) { if (Array.isArray(q)) walk(q); else if (q) { q.b = id; q.pv = pv; q.pv2 = pv2 || null; } }); })(parts); return parts; },
  pat: function (pat, parts) { (function walk(a) { a.forEach(function (q) { if (Array.isArray(q)) walk(q); else if (q) q.pat = pat; }); })(parts); return parts; },
  cyl: function (c, rt, rb, h, x, y, z, seg, rx, ry, rz) { var b = Math.max(rb, 0.001); return pt('cyl_' + (seg || 8) + '_' + q20(rt / b), c, x, y, z, b * 2, h, b * 2, rx, ry, rz); },
  sph: function (c, r, x, y, z, sx, sy, sz, rx, ry, rz) { var big = r * Math.max(sx || 1, sy || 1, sz || 1); return pt(big < 0.045 ? 'sphxs' : big < 0.085 ? 'sphlo' : 'sphhi', c, x, y, z, r * 2 * (sx || 1), r * 2 * (sy || 1), r * 2 * (sz || 1), rx, ry, rz); },
  sphl: function (c, r, x, y, z, sx, sy, sz, rx, ry, rz) { return pt('sphlo', c, x, y, z, r * 2 * (sx || 1), r * 2 * (sy || 1), r * 2 * (sz || 1), rx, ry, rz); },
  hemi: function (c, r, x, y, z, sx, sy, sz, rx, ry, rz) { return pt('hemi', c, x, y, z, r * 2 * (sx || 1), r * 2 * (sy || 1), r * 2 * (sz || 1), rx, ry, rz); },
  cone: function (c, r, h, x, y, z, seg, rx, ry, rz) { return pt('cone_' + (seg || 8), c, x, y, z, r * 2, h, r * 2, rx, ry, rz); },
  torso: function (c, wt, wb, h, d, x, y, z, rx, ry, rz) { return pt('tor_' + q20(wt / wb), c, x, y, z, wb, h, d, rx, ry, rz); },
  ring: function (c, r, tube, x, y, z, rx, ry, rz) { return pt('ring_' + q20(tube / r) + '_' + (r < 0.1 ? 1 : r < 0.25 ? 2 : 3), c, x, y, z, r * 2, r * 2, r * 2, rx, ry, rz); },
  wedge: function (c, w, h, d, x, y, z, rx, ry, rz) { return pt('wedge', c, x, y, z, w, h, d, rx, ry, rz); },
  oct: function (c, s, x, y, z, sx, sy, sz, rx, ry, rz) { return pt('oct', c, x, y, z, s * (sx || 1), s * (sy || 1), s * (sz || 1), rx, ry, rz); }
};
function merge(parts, team) {
  var pos = [], nor = [], col = [], pats = [], bones = [], pivs = [], pivs2 = [], tc = new T.Color(team), td = new T.Color(team).multiplyScalar(0.62), c = new T.Color(), gs = [], minY = 1e9, maxY = -1e9, PM = window.MODEL_PAT || {};
  parts.forEach(function (p) {
    var g = prim(p.k).clone(); g.applyMatrix4(p.m); gs.push(g);
    var pa = g.attributes.position.array; for (var i = 1; i < pa.length; i += 3) { if (pa[i] < minY) minY = pa[i]; if (pa[i] > maxY) maxY = pa[i]; }
  });
  var span = Math.max(0.3, maxY - minY);
  parts.forEach(function (p, idx) {
    var g = gs[idx], pa = g.attributes.position.array, na = g.attributes.normal.array, team = p.col === 'T' || p.col === 'D' || p.col === 'R';
    if (p.col === 'T' || p.col === 'R') c.copy(tc); else if (p.col === 'D') c.copy(td); else c.set(p.col);
    var pat = p.pat != null ? p.pat : p.col === 'R' ? 3 : team ? 5 : (PM[p.col] != null ? PM[p.col] : 5), pv = p.pv || [0, 0, 0], pv2 = p.pv2 || pv, nv = pa.length / 3;
    for (var j = 0; j < nv; j++) { pats.push(pat); bones.push(p.b || 0); pivs.push(pv[0], pv[1], pv[2]); pivs2.push(pv2[0], pv2[1], pv2[2]); }
    var jit = team ? 1 : 1 + (((idx * 37) % 11) - 5) * 0.012;
    for (var i = 0; i < pa.length; i++) { pos.push(pa[i]); nor.push(na[i]); }
    for (i = 0; i < pa.length / 3; i++) { var t = Math.min(1, (pa[i * 3 + 1] - minY) / span * 1.7), ao = (team ? 0.82 + 0.18 * t : 0.66 + 0.34 * t) * jit; col.push(Math.min(1, c.r * ao), Math.min(1, c.g * ao), Math.min(1, c.b * ao)); }
  });
  var out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  out.setAttribute('aPat', new T.Float32BufferAttribute(pats, 1));
  out.setAttribute('aBone', new T.Float32BufferAttribute(bones, 1));
  out.setAttribute('aPivot', new T.Float32BufferAttribute(pivs, 3));
  out.setAttribute('aPivP', new T.Float32BufferAttribute(pivs2, 3));
  out.computeBoundingSphere();
  return out;
}

/* ---------------- modelos ---------------- */
var SK = 0xf0c8a0, ST = 0xb8c2cc, DST = 0x6b7480, LE = 0x7a5030, WO = 0x8a6038, GO = 0xe0b040, OS = 0x5f8a3a, BO = 0xe8dcc0, ME = 0x5a5a60, STONE = 0xd9d2c0;
function legs(c, w, h, sp) { return [box(c, w, h, w, -sp, h / 2, 0), box(c, w, h, w, sp, h / 2, 0)]; }
function quad(c, w, h, x, z, y) { return [box(c, w, h, w, -x, y + h / 2, -z), box(c, w, h, w, x, y + h / 2, -z), box(c, w, h, w, -x, y + h / 2, z), box(c, w, h, w, x, y + h / 2, z)]; }
var MODELS = {};
if (window.makeModels) { var NEWM = window.makeModels(LIB); window.MODEL_PAT = NEWM.__pat || {}; delete NEWM.__pat; Object.keys(NEWM).forEach(function (k) { MODELS[k] = NEWM[k]; }); }
var GEO = {};
R3.geoFor = function (k, o) { return geoFor(k, o); };
function geoFor(k, owner) { var key = k + '_' + owner; if (GEO[key]) return GEO[key]; var col = owner < 8 ? D.COLORS[owner] : owner === 9 ? 0x9a5a34 : 0x888888; return (GEO[key] = merge(MODELS[k](), col)); }

/* ---------------- instancias ---------------- */
var IM = {}, IMlist = [];
function inst(key, geo, mat, anim) {
  var o = IM[key];
  if (!o) { o = IM[key] = { key: key, geo: geo, mat: mat || matV, cap: 0, n: 0, mesh: null, anim: !!anim, aa: null }; IMlist.push(o); }
  return o;
}
function push(o) {
  if (o.n >= o.cap) {
    var cap = Math.max(16, o.cap * 2), m = new T.InstancedMesh(o.geo, o.mat, cap);
    m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    if (o.mesh) {
      m.instanceMatrix.array.set(o.mesh.instanceMatrix.array.subarray(0, o.n * 16));
      if (o.mesh.instanceColor) { m.setColorAt(0, tmpC.set(0)); m.instanceColor.array.set(o.mesh.instanceColor.array.subarray(0, o.n * 3)); }
      world.remove(o.mesh); o.mesh.dispose();
    }
    o.mesh = m; o.cap = cap; world.add(m);
    if (o.anim) { var arr = new Float32Array(cap * 4); if (o.aa) arr.set(o.aa.array.subarray(0, o.n * 4)); o.aa = new T.InstancedBufferAttribute(arr, 4); o.aa.setUsage(T.DynamicDrawUsage); o.geo.setAttribute('aAnim', o.aa); }
  }
  dummy.updateMatrix(); o.mesh.setMatrixAt(o.n, dummy.matrix);
  return o.n++;
}
function pushColor(o, c) { var i = push(o); tmpC.set(c); o.mesh.setColorAt(i, tmpC); return i; }
function pushRGB(o, r, g, b) { var i = push(o); tmpC.setRGB(r, g, b); o.mesh.setColorAt(i, tmpC); return i; }
function beginInst() { IMlist.forEach(function (o) { o.n = 0; }); }
function setAnim(o, i, st, t, sd, sty) { if (!o.aa) return; var a = o.aa.array; a[i * 4] = st; a[i * 4 + 1] = t; a[i * 4 + 2] = sd; a[i * 4 + 3] = sty || 0; }
function endInst() { IMlist.forEach(function (o) { if (!o.mesh) return; o.mesh.count = o.n; o.mesh.instanceMatrix.needsUpdate = true; if (o.mesh.instanceColor) o.mesh.instanceColor.needsUpdate = true; if (o.aa) o.aa.needsUpdate = true; }); }

/* ---------------- sombreadores: texturas pintadas y huesos ---------------- */
var GL_ANIM = [
'attribute float aBone; attribute vec3 aPivot; attribute vec3 aPivP; attribute vec4 aAnim; uniform float uTime;',
'float sm(float a,float b,float x){ return smoothstep(a,b,x); }',
'float rg(float x,float lo,float hi){ return step(lo,x)*step(x,hi); }',
'bool ib(float b,float n){ return abs(b-n)<.5; }',
// curvas de ataque: t = segundos desde que el motor aplica el golpe; el contacto visible es a los 0.12 s
'float cR(float t){ return sm(0.,.07,t)*(1.-sm(.07,.12,t)); }',
'float cF(float t){ return sm(.07,.12,t)*(1.-sm(.2,.45,t)); }',
'float cH(float t){ return sm(0.,.06,t)*(1.-sm(.3,.45,t)); }',
'float parentOf(float b){ if(ib(b,16.))return 4.; if(ib(b,17.))return 3.; if(ib(b,21.))return 14.; if(ib(b,22.))return 15.; if(ib(b,18.))return 2.; if(ib(b,19.))return 1.; return 0.; }',
'bool inTorso(float b){ return ib(b,3.)||ib(b,4.)||ib(b,5.)||ib(b,14.)||ib(b,15.)||ib(b,16.)||ib(b,17.)||ib(b,20.)||ib(b,21.)||ib(b,22.); }',
'float twist(float st,float t,float sd,float sty){',
'  float walk=rg(st,.5,1.5), atk=rg(st,1.5,2.5), wrk=rg(st,2.5,3.5), cst=rg(st,3.5,4.5), car=rg(st,4.5,5.5), ham=rg(st,5.5,6.5), idle=1.-walk-atk-wrk-cst-car-ham;',
'  float wph=uTime*9.+sd*6.2831, y=(walk+car*t)*sin(wph)*.1 + idle*sin(uTime*.4+sd*7.)*.04;',
'  float W=0., Fv=0.;',
'  if(sty<1.5){W=.3;Fv=-.3;} else if(sty<2.5){W=.4;Fv=-.5;} else if(sty<3.5){W=.35;Fv=-.45;} else if(sty<4.5){W=0.;} else if(sty<5.5){W=.5;Fv=-.5;} else if(sty<6.5){W=.15;Fv=-.2;} else if(sty<7.5){W=.4;Fv=-.5;} else if(sty<8.5){W=.5;Fv=-.5;} else if(sty<9.5){W=.3;Fv=-.35;} else if(sty<10.5){W=0.;} else if(sty<11.5){W=.5;Fv=-.55;}',
'  y += atk*(W*cR(t)+Fv*cF(t));',
'  y += cst*.25*(sm(0.,.22,t)*(1.-sm(.28,.34,t)));',
'  float cp=fract(uTime+sd); y += wrk*(.3*sm(0.,.55,cp)*(1.-sm(.55,.65,cp)) - .3*sm(.55,.65,cp)*(1.-sm(.75,1.,cp)));',
'  float hp=fract(uTime*1.8+sd); y += ham*(.15*sm(0.,.6,hp)*(1.-sm(.6,.7,hp)) - .12*sm(.6,.7,hp)*(1.-sm(.8,1.,hp)));',
'  return y; }',
'vec3 boneA(float b,float st,float t,float sd,float sty){',
'  if (b<.5) return vec3(0.);',
'  float walk=rg(st,.5,1.5), atk=rg(st,1.5,2.5), wrk=rg(st,2.5,3.5), cst=rg(st,3.5,4.5), car=rg(st,4.5,5.5), ham=rg(st,5.5,6.5), idle=1.-walk-atk-wrk-cst-car-ham;',
'  float mv=walk+car*t, wph=uTime*9.+sd*6.2831, sw=sin(wph), cw=cos(wph), br=sin(uTime*1.7+sd*5.);',
'  float R=cR(t), F=cF(t), H=cH(t);',
'  if (ib(b,1.)) return vec3(mv*sw*.6,0.,0.);',
'  if (ib(b,2.)) return vec3(-mv*sw*.6 - atk*.25*F*step(sty,5.5),0.,0.);',
'  if (ib(b,18.)) return vec3(.8*max(0.,cw)*mv + atk*.2*R,0.,0.);',
'  if (ib(b,19.)) return vec3(.8*max(0.,-cw)*mv + atk*.2*R,0.,0.);',
'  if (ib(b,5.)) return vec3(0., idle*sin(uTime*.6+sd*9.)*.22 + walk*sin(wph*.5)*.06 + atk*.12*cF(t), 0.);',
'  if (ib(b,23.)) return vec3(atk*step(6.5,sty)*step(sty,7.5)*(.6*F-.2*R) + atk*step(12.5,sty)*(.6*F-.2*R), idle*sin(uTime*.6+sd*9.)*.22 + walk*sin(wph*.5)*.06, 0.);',
'  float fl=sin(uTime*(6.5+walk*3.5+atk*5.)+sd*6.2831)*.5+.1;',
'  if (ib(b,6.)) return vec3(0.,0.,fl);',
'  if (ib(b,7.)) return vec3(0.,0.,-fl);',
'  float gs=sin(uTime*10.5+sd*6.2831)*walk*.6;',
'  float up=atk*step(5.5,sty)*step(sty,6.5)*H, wb=atk*step(6.5,sty)*step(sty,7.5)*H;',
'  if (ib(b,9.)||ib(b,10.)) return vec3((ib(b,9.)?gs:-gs) - up*1.0 - wb*.5,0.,0.);',
'  if (ib(b,11.)||ib(b,12.)) return vec3((ib(b,11.)?-gs:gs) + up*.3,0.,0.);',
'  if (ib(b,13.)) return vec3(0.,sin(uTime*(2.5+walk*7.)+sd*4.)*.4,0.);',
'  if (ib(b,20.)) return vec3(0.);',
'  bool rA=ib(b,4.)||ib(b,14.), lA=ib(b,3.)||ib(b,15.), rF=ib(b,16.)||ib(b,21.), lF=ib(b,17.)||ib(b,22.);',
'  float rgd=(ib(b,14.)||ib(b,15.)||ib(b,21.)||ib(b,22.))?.15:1.;',
'  float Rx=0.,Rz=0.,RF=0.,Lx=0.,Lz=0.,LF=0.;',
'  float cp=fract(uTime+sd), cr=sm(0.,.55,cp)*(1.-sm(.55,.65,cp)), cf=sm(.55,.65,cp)*(1.-sm(.75,1.,cp));',
'  float hp=fract(uTime*1.8+sd), hr=sm(0.,.6,hp)*(1.-sm(.6,.7,hp)), hf=sm(.6,.7,hp)*(1.-sm(.8,1.,hp));',
'  float cu=sm(0.,.22,t)*(1.-sm(.28,.34,t)), cl=sm(.28,.34,t)*(1.-sm(.45,.6,t));',
'  float R2=cR(t-.18), F2=cF(t-.18), rl=sm(.14,.26,t)*(1.-sm(.3,.45,t)), kb=sm(0.,.04,t)*(1.-sm(.05,.2,t));',
'  if (sty<1.5) { Rx=-2.6*R-.4*F; RF=-.7*R-.1*F; Lx=-.5*R+.2*F; }',
'  else if (sty<2.5) { Rx=-2.4*R-.4*F; Rz=.5*R-.6*F; RF=-.5*R-.2*F; Lx=-1.1*H; Lz=-.35*H; LF=-.5*H; }',
'  else if (sty<3.5) { Rx=-3.0*R-.2*F; RF=-.2*R; Lx=-.5*H; }',
'  else if (sty<4.5) { Rx=-.16*kb; Lx=.9*rl; LF=-.3*rl; }',
'  else if (sty<5.5) { Rx=2.3*R-1.5*F; RF=-.4*R-.2*F; Lx=-.8*H; Lz=-.2*H; }',
'  else if (sty<6.5) { Rx=.3*R-.35*F; Lx=-.2*H; }',
'  else if (sty<7.5) { Rx=-2.5*R-.3*F; Rz=.4*R-.5*F; RF=-.4*R; }',
'  else if (sty<8.5) { Rx=1.8*R-1.2*F; RF=-.3*R; }',
'  else if (sty<9.5) { Rx=-2.9*R-.1*F; RF=-.2*R; Lx=-2.7*R-.1*F; Lz=.2*(R+F); }',
'  else if (sty<10.5) { Rx=-1.0*H-.5*F; Lx=-1.4*H; Lz=-.3*H; }',
'  else if (sty<11.5) { Rx=-2.7*R-.3*F; RF=-.3*R; Lx=-2.6*R2-.3*F2; }',
'  else if (sty<12.5) { Rx=-1.0*H-.55*F; Lx=-1.0*H; Lz=-.5*H; }',
'  else if (sty<13.5) { Rx=-2.2*R; Lx=-2.2*R; }',
'  else { Rx=2.0*sm(0.,.1,t)*(1.-sm(.14,.45,t)); }',
'  Rx*=atk; Rz*=atk; RF*=atk; Lx*=atk; Lz*=atk; LF*=atk;',
'  float castR=-2.3*cu-1.5*cl; Rx+=cst*castR; Lx+=cst*castR; Rz+=cst*(.5*cu-.3*cl); Lz-=cst*(.5*cu-.3*cl); RF-=cst*.3*cu; LF-=cst*.3*cu;',
'  Rx+=wrk*(-2.7*cr-.5*cf); RF+=wrk*(-.6*cr); Lx+=wrk*(-.8*cr+.2*cf);',
'  Rx+=ham*(-1.9*hr-.6*hf); RF+=ham*(-.5*hr); Lx+=ham*(-1.0*hr);',
'  Rx+=car*-.42; Lx+=car*-.42; RF+=car*-.8; LF+=car*-.8; Rz-=car*.3; Lz+=car*.3;',
'  float cat=step(13.5,sty); float ws=walk*sw*.45*(1.-cat); br*=1.-cat;',
'  if (rA) return vec3((ws-idle*br*.05)*rgd+Rx, 0., Rz);',
'  if (lA) return vec3((-ws+idle*br*.05)*rgd+Lx, 0., Lz);',
'  if (rF) return vec3(-.3*walk*(.6+.4*sin(wph+1.5))*rgd+RF, 0., 0.);',
'  if (lF) return vec3(-.3*walk*(.6+.4*sin(wph-1.5))*rgd+LF, 0., 0.);',
'  return vec3(0.);',
'}',
'mat3 rotE(vec3 a){ float cx=cos(a.x), sx=sin(a.x), cy=cos(a.y), sy=sin(a.y), cz=cos(a.z), sz=sin(a.z);',
'  mat3 Rx=mat3(1.,0.,0., 0.,cx,sx, 0.,-sx,cx), Ry=mat3(cy,0.,-sy, 0.,1.,0., sy,0.,cy), Rz=mat3(cz,sz,0., -sz,cz,0., 0.,0.,1.);',
'  return Ry*Rx*Rz; }'].join('\n');
var GL_PAT = [
'float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }',
'float vno(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x), mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x), f.y); }',
'vec2 puv(vec3 p, vec3 n){ vec3 a=abs(n); if (a.y>a.x && a.y>a.z) return p.xz; if (a.x>a.z) return p.zy; return p.xy; }',
'float patMul(float pat, vec3 p, vec3 n){',
'  if (pat < 0.5) return 1.;',
'  vec2 uv = puv(p, n); float nz = vno(uv*6.)*0.55 + vno(uv*17.)*0.45;',
'  if (pat < 1.5) { vec2 b = uv*vec2(3.,4.6); b.x += floor(b.y)*0.5; vec2 f = fract(b); float e = min(min(f.x,1.-f.x)*3., min(f.y,1.-f.y)*4.6);',
'    return mix(0.58, 0.84 + h21(floor(b))*0.24, smoothstep(0.,0.1,e)) * (0.9 + nz*0.18); }',
'  if (pat < 2.5) { float pl = fract(uv.x*5.); float ln = smoothstep(0.,0.07,min(pl,1.-pl)); float gr = 0.88 + 0.12*sin(uv.y*24. + vno(uv*vec2(2.,8.))*7.);',
'    return mix(0.62,1.,ln)*gr*(0.94 + nz*0.1); }',
'  if (pat < 3.5) { vec2 t = uv*vec2(5.5,6.5); t.x += floor(t.y)*0.5; vec2 f = fract(t); float ed = smoothstep(0.,0.14,f.y)*smoothstep(0.,0.07,min(f.x,1.-f.x));',
'    return (0.62 + 0.38*ed)*(0.88 + h21(floor(t))*0.2)*(0.78 + 0.22*f.y); }',
'  if (pat < 4.5) return 0.74 + vno(vec2(uv.x*38., uv.y*2.5))*0.32 + nz*0.06;',
'  if (pat < 5.5) return 0.9 + nz*0.17;',
'  if (pat < 6.5) return 0.82 + 0.3*smoothstep(0.35,0.95,fract(dot(p, vec3(0.7,1.6,0.4))*1.4)) + nz*0.05;',
'  return 1.;',
'}'].join('\n');
function patchMat(mat, anim) {
  mat.onBeforeCompile = function (sh) {
    sh.uniforms.uTime = R3.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPat; varying float vPat; varying vec3 vOP; varying vec3 vON;\n' + (anim ? GL_ANIM : ''))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (anim ? 'float hT = step(99.5, aAnim.w), sT = aAnim.w - 100. * hT; float bPar = parentOf(aBone); vec3 bA = boneA(aBone, aAnim.x, aAnim.y, aAnim.z, sT), bAp = bPar > .5 ? boneA(bPar, aAnim.x, aAnim.y, aAnim.z, sT) : vec3(0.); float bTw = (hT > .5 && (inTorso(aBone) || bPar > .5 && inTorso(bPar))) ? twist(aAnim.x, aAnim.y, aAnim.z, sT) : 0.; mat3 bR = rotE(bA), bRp = rotE(bAp), bRt = rotE(vec3(0., bTw, 0.)); objectNormal = bRt * (bRp * (bR * objectNormal));' : ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (anim ? 'transformed = bR * (transformed - aPivot) + aPivot; if (bPar > .5) transformed = bRp * (transformed - aPivP) + aPivP; transformed = bRt * transformed;' : '') + '\nvPat = aPat; vOP = transformed; vON = objectNormal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vPat; varying vec3 vOP; varying vec3 vON;\n' + GL_PAT)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= patMul(vPat, vOP, normalize(vON));');
  };
  mat.customProgramCacheKey = function () { return anim ? 'gdr-anim' : 'gdr-stat'; };
}

/* ---------------- inicio ---------------- */
var THEMES = {
  forest: { sky: 0x9cc4e4, g1: 0x4f7a32, g2: 0x5e8a3a, dirt: 0x7a6040, water: 0x2a6a9a, rock: 0x7a7a78, fog: 0x9cc4e4 },
  snow:   { sky: 0xc8d8e8, g1: 0xe2e9ee, g2: 0xf2f6f8, dirt: 0xb8b0a8, water: 0x9ad0e8, rock: 0x8a9aa8, fog: 0xd0dde8 },
  desert: { sky: 0xe8c898, g1: 0xd8a868, g2: 0xe2b878, dirt: 0xb07a48, water: 0x2a8aa8, rock: 0xb06a40, fog: 0xe8cca0 }
};
R3.init = function (canvas, isMobile) {
  mobile = isMobile;
  renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !isMobile, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(45, 1, 0.5, 260);
  matV = new T.MeshLambertMaterial({ vertexColors: true }); patchMat(matV, false);
  matA = new T.MeshLambertMaterial({ vertexColors: true }); patchMat(matA, true);
  R3.renderer = renderer; R3.camera = camera; R3.mats = { V: matV, A: matA };
};
R3.resize = function (w, h) { renderer.setSize(w, h, false); camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); };

var M_trees = [], gBase = null, waterMesh = null, rockMesh = null, rockList = null, treeMesh = null, treeAlive = null, treeMat = [], FX = {}, ringMesh, shadowO, selO, ghost, rallyFlag;
R3.buildMap = function (M) {
  if (world) { scene.remove(world); world.traverse(function (o) { if (o.geometry && o.geometry.dispose && !o.isInstancedMesh) o.geometry.dispose(); }); }
  IM = {}; IMlist = []; GEO = {};
  while (scene.children.length) scene.remove(scene.children[0]);
  world = new T.Group(); scene.add(world);
  var th = THEMES[M.theme]; R3.theme = th;
  scene.background = new T.Color(th.sky); scene.fog = new T.Fog(th.fog, 55, 120);
  scene.add(new T.HemisphereLight(0xffffff, 0x445533, 0.75));
  var sun = new T.DirectionalLight(0xfff4e0, 0.75); sun.position.set(-40, 80, 30); scene.add(sun);
  var rng = SIM.RNG(M.def.seed + 5), g = M.g;
  // suelo
  var geo = new T.PlaneGeometry(N, N, N, N); geo.rotateX(-Math.PI / 2); geo.translate(N / 2, 0, N / 2);
  var pa = geo.attributes.position.array, cols = new Float32Array(pa.length), c1 = new T.Color(th.g1), c2 = new T.Color(th.g2), cd = new T.Color(th.dirt), cw = new T.Color(th.water), c = new T.Color();
  function cell(x, z) { if (x < 0 || z < 0 || x >= N || z >= N) return 2; return g[z * N + x]; }
  for (var i = 0; i < pa.length / 3; i++) {
    var vx = Math.round(pa[i * 3]), vz = Math.round(pa[i * 3 + 2]), wn = 0, tn = 0, rk = 0;
    [[-1, -1], [0, -1], [-1, 0], [0, 0]].forEach(function (o) { var v = cell(vx + o[0], vz + o[1]); if (v === 1) wn++; if (v === 3) tn++; if (v === 2) rk++; });
    c.copy(c1).lerp(c2, rng());
    var dmin = 1e9; M.starts.forEach(function (s) { var d = Math.hypot(s.x - vx, s.z - vz); if (d < dmin) dmin = d; });
    if (dmin < 8) c.lerp(cd, Math.min(0.55, (8 - dmin) / 8));
    if (tn) c.multiplyScalar(0.82);
    if (rk) c.lerp(new T.Color(th.rock), 0.35);
    if (wn >= 2) { pa[i * 3 + 1] = -0.7; c.lerp(cw, 0.5).multiplyScalar(0.8); } else if (wn === 1) { pa[i * 3 + 1] = -0.2; }
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new T.BufferAttribute(cols, 3)); geo.computeVertexNormals(); gBase = cols.slice();
  var ground = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true })); world.add(ground); R3.ground = ground;
  var under = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshBasicMaterial({ color: new T.Color(th.sky).multiplyScalar(0.55) })); under.rotation.x = -Math.PI / 2; under.position.set(N / 2, -1.2, N / 2); world.add(under);
  var wgeo = new T.PlaneGeometry(N, N, N, N); wgeo.rotateX(-Math.PI / 2); wgeo.translate(N / 2, 0, N / 2); wgeo.setAttribute('color', new T.BufferAttribute(new Float32Array(wgeo.attributes.position.count * 3).fill(1), 3));
  var water = new T.Mesh(wgeo, new T.MeshLambertMaterial({ color: th.water, vertexColors: true, transparent: true, opacity: M.theme === 'snow' ? 0.95 : 0.8 })); water.position.set(0, -0.28, 0); world.add(water); waterMesh = water;
  // rocas
  var rocks = []; for (var z = 0; z < N; z++) for (var x = 0; x < N; x++) if (g[z * N + x] === 2) rocks.push([x, z]);
  var rg = new T.DodecahedronGeometry(0.62, 0), rm = new T.InstancedMesh(rg, new T.MeshLambertMaterial({ color: th.rock, flatShading: true }), Math.max(1, rocks.length));
  rocks.forEach(function (r, k) { dummy.position.set(r[0] + 0.5, 0.25, r[1] + 0.5); dummy.rotation.set(rng() * 3, rng() * 3, 0, 'XYZ'); var s = 0.8 + rng() * 0.6; dummy.scale.set(s, s * (0.7 + rng() * 0.6), s); dummy.updateMatrix(); rm.setMatrixAt(k, dummy.matrix); });
  rm.count = rocks.length; rm.frustumCulled = false; world.add(rm); rockMesh = rm; rockList = rocks;
  // árboles
  var tp;
  if (M.theme === 'desert') { tp = [cyl(0x9a7a50, .1, 1.7, 0, .85, 0)]; for (var l = 0; l < 6; l++) { var a = l / 6 * Math.PI * 2; tp.push(box(0x5a8a30, .9, .05, .24, Math.sin(a) * .42, 1.62, Math.cos(a) * .42, 0, a + Math.PI / 2, 0.35)); } tp.push(sph(0x6a4a20, .1, .08, 1.55, 0)); }
  else if (M.theme === 'snow') tp = [cyl(0x5a4030, .12, .6, 0, .3, 0), cone(0x2a5a40, .62, 1.3, 0, 1.05, 0), cone(0x356a48, .46, .9, 0, 1.6, 0), cone(0xf4f8fa, .32, .45, 0, 2.0, 0), cone(0xf4f8fa, .5, .2, 0, 1.35, 0)];
  else tp = [cyl(0x6a4a2a, .12, .6, 0, .3, 0), cone(0x2f6a30, .62, 1.3, 0, 1.05, 0), cone(0x3a7a3a, .46, .9, 0, 1.6, 0)];
  M_trees = M.trees; var tg = merge(tp, 0); treeMesh = new T.InstancedMesh(tg, matV, M.trees.length); treeMesh.frustumCulled = false;
  treeMat = [];
  M.trees.forEach(function (tr, k) { dummy.position.set(tr.x + (rng() - .5) * .3, 0, tr.z + (rng() - .5) * .3); dummy.rotation.set(0, rng() * 6.28, 0); var s = 0.85 + rng() * 0.4; dummy.scale.set(s, s * (0.9 + rng() * 0.3), s); dummy.updateMatrix(); treeMat.push(dummy.matrix.clone()); treeMesh.setMatrixAt(k, dummy.matrix); });
  world.add(treeMesh); treeAlive = new Uint8Array(M.trees.length).fill(1);
  // efectos, anillos, sombras
  var addMat = function () { return new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: T.AdditiveBlending, depthWrite: false }); };
  var rgeo = new T.RingGeometry(0.85, 1, 28); rgeo.rotateX(-Math.PI / 2);
  selO = inst('sel', rgeo, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
  var sgeo = new T.CircleGeometry(1, 14); sgeo.rotateX(-Math.PI / 2);
  shadowO = inst('shadow', sgeo, new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }));
  FX.glow = inst('fxglow', new T.SphereGeometry(0.5, 6, 4), addMat());
  FX.ring = inst('fxring', rgeo, addMat());
  FX.bolt = inst('fxbolt', new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0xffffff }));
  FX.zap = inst('fxzap', new T.BoxGeometry(1, 1, 1), addMat());
  ghost = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0x40ff60, transparent: true, opacity: 0.35, depthWrite: false })); ghost.visible = false; world.add(ghost);
  rallyFlag = new T.Group(); var pole = new T.Mesh(new T.CylinderGeometry(.04, .04, 1.4, 6), new T.MeshLambertMaterial({ color: 0x8a6038 })); pole.position.y = .7; rallyFlag.add(pole);
  var fl = new T.Mesh(new T.BoxGeometry(.04, .35, .5), new T.MeshBasicMaterial({ color: 0xffffff })); fl.position.set(0, 1.2, .25); rallyFlag.add(fl); rallyFlag.flag = fl; rallyFlag.visible = false; world.add(rallyFlag);
  particles = []; projs = []; zaps = []; dying = [];
};
/* niebla de guerra: vis/exp son mapas N*N (1 = visible / explorado). null = sin niebla */
R3.setFog = function (vis, exp) {
  if (!R3.ground || !gBase) return;
  function lv(x, z) { if (x < 0 || z < 0 || x >= N || z >= N) return 0; var c = z * N + x; return vis[c] ? 1 : exp[c] ? 0.45 : 0.04; }
  var gc = R3.ground.geometry.attributes.color, wc = waterMesh.geometry.attributes.color, n = N + 1;
  for (var vz = 0; vz < n; vz++) for (var vx = 0; vx < n; vx++) {
    var f = vis ? Math.max(lv(vx - 1, vz - 1), lv(vx, vz - 1), lv(vx - 1, vz), lv(vx, vz)) : 1, i = (vz * n + vx) * 3;
    gc.array[i] = gBase[i] * f; gc.array[i + 1] = gBase[i + 1] * f; gc.array[i + 2] = gBase[i + 2] * f; wc.array[i] = wc.array[i + 1] = wc.array[i + 2] = f;
  }
  gc.needsUpdate = true; wc.needsUpdate = true;
  if (treeMesh) { M_trees.forEach(function (tr, k) { tmpC.setScalar(vis ? lv(Math.floor(tr.x), Math.floor(tr.z)) : 1); treeMesh.setColorAt(k, tmpC); }); if (treeMesh.instanceColor) treeMesh.instanceColor.needsUpdate = true; }
  if (rockMesh) { rockList.forEach(function (q, k) { tmpC.setScalar(vis ? lv(q[0], q[1]) : 1); rockMesh.setColorAt(k, tmpC); }); if (rockMesh.instanceColor) rockMesh.instanceColor.needsUpdate = true; }
};
R3.setTrees = function (bits) {
  if (!treeMesh || !bits) return;
  var changed = false, zero = new T.Matrix4().makeScale(0, 0, 0);
  for (var i = 0; i < treeAlive.length; i++) {
    var a = (bits[i >> 3] >> (i & 7)) & 1;
    if (a !== treeAlive[i]) { treeAlive[i] = a; treeMesh.setMatrixAt(i, a ? treeMat[i] : zero); changed = true; if (!a) R3.burst(treeMat[i].elements[12], 0.6, treeMat[i].elements[14], 0x8a6a3a, 5, 0.6); }
  }
  if (changed) treeMesh.instanceMatrix.needsUpdate = true;
};
R3.treeAlive = function (i) { return treeAlive && treeAlive[i] === 1; };

/* ---------------- partículas y efectos ---------------- */
var particles = [], projs = [], zaps = [], dying = [];
R3.burst = function (x, y, z, color, n, life, up, spread) {
  for (var i = 0; i < n; i++) particles.push({ x: x, y: y, z: z, vx: (Math.random() - .5) * (spread || 2), vy: (up || 1.5) * (0.4 + Math.random()), vz: (Math.random() - .5) * (spread || 2), t: 0, life: life * (0.6 + Math.random() * 0.6), c: color, s: 0.25 + Math.random() * 0.2 });
};
R3.ring = function (x, z, color, maxR, life, shrink) { particles.push({ ring: 1, sh: shrink ? 1 : 0, x: x, y: 0.08, z: z, t: 0, life: life || 0.6, c: color, s: maxR || 2 }); };
R3.proj = function (x0, y0, z0, x1, y1, z1, kind, dur) { projs.push({ x0: x0, y0: y0, z0: z0, x1: x1, y1: y1, z1: z1, k: kind, t: 0, d: dur }); };
R3.zap = function (x0, y0, z0, x1, y1, z1, color) { zaps.push({ a: [x0, y0, z0], b: [x1, y1, z1], t: 0, c: color }); };
R3.die = function (ve) { dying.push({ k: ve.k, o: ve.o, x: ve.rx, z: ve.rz, y: ve.ry || 0, f: ve.rf, t: 0, air: !!U[ve.k].air, mnt: !!MOUNT[ve.k], dir: (ve.id * 7 + 3) % 3, sgn: ve.id % 2 ? 1 : -1, bld: U[ve.k].k === 'bld' || U[ve.k].k === 'mine', sz: U[ve.k].sz || 1 }); if (U[ve.k].k === 'bld') R3.burst(ve.rx, 0.8, ve.rz, 0x9a8a70, 18, 1.4, 2, 4); };
var PCOL = { rock: 0x8a8478, bolt: 0x6a4a2a, spear: 0x7a5a3a, axe: 0x9a9aa0, hammer: 0xe0b040, magic: 0xc080ff, water: 0x60b0ff };

/* ---------------- cámara ---------------- */
function placeCam() {
  var c = R3.cam; c.tx = Math.max(2, Math.min(N - 2, c.tx)); c.tz = Math.max(4, Math.min(N + 2, c.tz)); c.d = Math.max(12, Math.min(48, c.d));
  camera.position.set(c.tx, c.d * 0.82, c.tz + c.d * 0.58); camera.lookAt(c.tx, 0, c.tz);
}
var ray = new T.Raycaster(), v2 = new T.Vector2(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3(), pv = new T.Vector3();
R3.screenToGround = function (x, y, w, h) {
  v2.set(x / w * 2 - 1, -(y / h) * 2 + 1); ray.setFromCamera(v2, camera);
  return ray.ray.intersectPlane(plane, hit) ? { x: hit.x, z: hit.z } : null;
};
R3.project = function (x, y, z, w, h) { pv.set(x, y, z).project(camera); return { x: (pv.x + 1) / 2 * w, y: (1 - pv.y) / 2 * h, ok: pv.z < 1 && pv.z > -1 }; };
R3.placeCam = placeCam;

/* ---------------- dibujo por cuadro ---------------- */
// estilo de ataque por tipo (4º valor de aAnim); +100 = el modelo tiene hueso de torso (giro de cintura)
var STY = { nbd: 4, nsp: 6, nog: 3, ngo: 3, hca: 14, oca: 14, hpe: 1, ope: 1, hft: 2, ogr: 3, hcb: 4, osp: 5, hkn: 6, owr: 7, hea: 8, ovr: 8, hpa: 9, hso: 10, obm: 11, osh: 12, swe: 13, swo: 13, hpr: 10, hmg: 10, hrg: 4, opr: 12, obr: 12, obk: 11 };
var NOTW = { nsp: 1, ngo: 1, swe: 1, swo: 1, hca: 1, oca: 1 };
function styOf(k) { return (STY[k] || 0) + (NOTW[k] || !STY[k] ? 0 : 100); }
var MOUNT = { hkn: 1, owr: 1 };
function entY(d) { return d.air ? 3.4 : 0; }
R3.entHeight = function (k) { var d = U[k]; if (d.k === 'bld') return d.sz >= 4 ? 3.2 : d.sz * 0.9; if (d.k === 'mine') return 1.6; return (d.air ? 3.6 : 0) + (d.k === 'hero' ? 1.5 : 1.25); };
R3.frame = function (V, now, dt, ui) {
  placeCam(); R3.uTime.value = (now / 1000) % 10000;
  beginInst();
  var sel = ui.selSet, ts = now / 1000, ut = R3.uTime.value, cons = [];
  V.list.forEach(function (e) { if (!e.hidden && (e.cons || (e.hp < e.mhp && U[e.k].k === 'bld' && ui.ally(e.o)))) cons.push(e); });
  V.list.forEach(function (e) {
    if (e.hidden || e.fg) return;
    var d = U[e.k];
    var isU = d.k !== 'bld' && d.k !== 'mine';
    var mk = e.k, st = e.anim || 0, ham = false;
    if (d.main && e.lv > 1) mk = e.k + '_' + e.lv;
    if (isU && (e.k === 'hpe' || e.k === 'ope')) {
      if (st === 3) { for (var ci = 0; ci < cons.length; ci++) { var cb = cons[ci], cdx = cb.rx - e.rx, cdz = cb.rz - e.rz, cr2 = (U[cb.k].sz || 3) * 0.5 + 3; if (cdx * cdx + cdz * cdz < cr2 * cr2) { ham = true; break; } } st = ham ? 6 : 3; }
      else if ((e.cg || e.cw) && st < 2) { mk = e.k + (e.cg ? '_g' : '_w'); st = 5; }
    }
    var o = inst(mk + '_' + e.o, geoFor(mk, e.o), isU ? matA : matV, isU);
    var y = entY(d) + (e.air ? Math.sin(ts * 2 + e.id) * 0.15 : 0), sy = 1, rx = 0, rz = 0, sc = d.k === 'hero' ? 1.18 : 1, sd = (e.id * 0.6180339) % 1, at = 0;
    if (e.cons) sy = 0.25 + 0.75 * e.prog;
    else if (d.k === "bld" && e.hp < e.mhp * 0.55 && !e.dim && Math.abs(e.rx - R3.cam.tx) < 34 && Math.abs(e.rz - R3.cam.tz) < 34) {
      e.smk = (e.smk || 0) + dt; var hf = e.hp / e.mhp;
      if (e.smk > (hf < 0.28 ? 0.12 : 0.3)) { e.smk = 0; var sx = e.rx + (Math.random() - .5) * d.sz * .6, sz = e.rz + (Math.random() - .5) * d.sz * .6, sh = d.sz * 0.55 + 0.5;
        R3.burst(sx, sh, sz, 0x4a4644, 1, 1.4, 1.1, 0.3); if (hf < 0.28) R3.burst(sx, sh - 0.1, sz, Math.random() < .5 ? 0xff7a20 : 0xffc040, 1, 0.5, 1.8, 0.4); }
    }
    if (isU) {
      if (st === 5) { var mvg = e.anim === 1; if (mvg) y += Math.abs(Math.sin(ts * 9 + sd * 6.2831)) * 0.04; rx = -0.05; }
      else if (e.anim === 1) { y += Math.abs(Math.sin(ts * 9 + sd * 6.2831)) * 0.05; rx = 0.07; }
      else if (e.anim === 2) { var cyc = Math.max(0.55, d.cd || 1); at = e.atk ? ((now - e.atk) / 1000) % cyc : 0.2; var pp = Math.min(1, at / 0.45); rx = pp < 0.32 ? -0.06 * pp / 0.32 : 0.12 * Math.sin(Math.min(1, (pp - 0.32) / 0.4) * Math.PI); }
      else if (e.anim === 3) { rx = 0.1; var fp = st === 6 ? ut * 1.8 + sd : ut + sd, fi = Math.floor(fp); if (fp - fi >= 0.6 && e.fxc !== fi) { e.fxc = fi; var fx = e.rx + Math.sin(e.rf) * 0.8, fz = e.rz + Math.cos(e.rf) * 0.8; if (st === 6) { R3.burst(fx, 0.55, fz, 0xffd060, 5, 0.35, 1.6, 1.2); R3.burst(fx, 0.4, fz, 0xb0a080, 2, 0.5, 0.6, 1); } else R3.burst(fx, 0.6, fz, 0xd0a870, 5, 0.5, 1.4, 1); } }
      else if (e.anim === 4) { y += 0.08; }
      if (e.air) rz = Math.sin(ts * 3 + e.id) * 0.12;
    }
    dummy.position.set(e.rx, y, e.rz); dummy.rotation.set(rx, d.k === 'bld' || d.k === 'mine' ? 0 : e.rf, rz, 'YXZ'); dummy.scale.set(sc, sc * sy, sc);
    var fl = e.flash ? Math.max(0, 1 - (now - e.flash) / 170) : 0, dm = e.dim ? 0.42 : 1;
    var ii = pushRGB(o, (1 + 1.3 * fl) * dm, (1 + 0.45 * fl) * dm, (1 + 0.45 * fl) * dm * (e.dim ? 1.1 : 1)); if (isU) setAnim(o, ii, st, st === 5 ? (e.anim === 1 ? 1 : 0) : at, sd, styOf(e.k));
    if (d.k !== 'bld' && d.k !== 'mine') { dummy.position.set(e.rx, 0.03, e.rz); dummy.rotation.set(0, 0, 0); var r = d.r * (e.air ? 1.3 : 1.15); dummy.scale.set(r, 1, r); push(shadowO); }
    if (sel[e.id]) {
      var rr = (d.k === 'bld' || d.k === 'mine') ? d.sz * 0.72 : d.r * 1.35 * sc;
      dummy.position.set(e.rx, 0.05, e.rz); dummy.rotation.set(0, 0, 0); dummy.scale.set(rr, 1, rr);
      pushColor(selO, e.o === ui.me ? 0x40ff60 : e.o >= 8 ? 0xffe060 : (ui.ally(e.o) ? 0x40c0ff : 0xff4040));
    }
    if (e.shield) { dummy.position.set(e.rx, entY(d) + 0.7, e.rz); dummy.rotation.set(0, 0, 0); dummy.scale.set(1.6, 1.9, 1.6); pushColor(FX.glow, 0x806020); }
  });
  // muertes
  for (var i = dying.length - 1; i >= 0; i--) {
    var m = dying[i]; m.t += dt; var dur = m.bld ? 1.6 : 1.4; if (m.t > dur) { dying.splice(i, 1); continue; }
    var k = m.t / dur, mu = !m.bld, ob = inst(m.k + '_' + m.o, geoFor(m.k, m.o), mu ? matA : matV, mu);
    if (m.bld) { dummy.position.set(m.x, -k * 2.5, m.z); dummy.rotation.set(Math.sin(m.t * 30) * 0.02, 0, 0); dummy.scale.set(1, 1 - k * 0.5, 1); }
    else if (m.air || m.y > 0) { dummy.position.set(m.x + Math.sin(m.f) * k * 0.6, Math.max(0, 3.4 - k * k * 6), m.z + Math.cos(m.f) * k * 0.6); dummy.rotation.set(k * 1.3, m.f, k * 7 * m.sgn, 'YXZ'); dummy.scale.set(1, 1, 1); }
    else {
      var fk = Math.min(1, k * 2.6), ez = 1 - (1 - fk) * (1 - fk), ax = 0, az = 0;
      if (m.mnt) az = m.sgn * 1.45 * ez; else if (m.dir === 0) ax = -1.45 * ez; else if (m.dir === 1) az = m.sgn * 1.45 * ez; else ax = 1.45 * ez;
      var kb = m.dir === 0 && !m.mnt ? -ez * 0.35 : 0;
      dummy.position.set(m.x + Math.sin(m.f) * kb, -Math.max(0, k - 0.5) * 1.2, m.z + Math.cos(m.f) * kb); dummy.rotation.set(ax, m.f, az, 'YXZ'); dummy.scale.set(1, 1, 1);
    }
    var di = push(ob); if (mu) setAnim(ob, di, 0, 0, 0, styOf(m.k));
  }
  // proyectiles
  for (i = projs.length - 1; i >= 0; i--) {
    var p = projs[i]; p.t += dt; var q = p.t / p.d; if (q >= 1) { projs.splice(i, 1); if (p.k === 'magic' || p.k === 'water') R3.burst(p.x1, p.y1, p.z1, PCOL[p.k], 4, 0.35, 1, 1.5); else if (p.k === 'rock') { R3.burst(p.x1, 0.3, p.z1, 0x8a7a64, 14, 0.9, 2.6, 3.2); R3.burst(p.x1, 0.5, p.z1, 0x5a544c, 6, 0.7, 3, 1.6); R3.ring(p.x1, p.z1, 0xc0b090, 2.2, 0.4); } continue; }
    var px = p.x0 + (p.x1 - p.x0) * q, pz = p.z0 + (p.z1 - p.z0) * q, py = p.y0 + (p.y1 - p.y0) * q + Math.sin(q * Math.PI) * (p.k === 'rock' ? Math.min(5.5, Math.hypot(p.x1 - p.x0, p.z1 - p.z0) * 0.42) : Math.min(2, Math.hypot(p.x1 - p.x0, p.z1 - p.z0) * 0.12));
    var ang = Math.atan2(p.x1 - p.x0, p.z1 - p.z0);
    dummy.position.set(px, py, pz);
    if (p.k === 'magic' || p.k === 'water') { dummy.rotation.set(0, 0, 0); dummy.scale.set(.3, .3, .3); pushColor(FX.glow, PCOL[p.k]); }
    else if (p.k === 'rock') { dummy.rotation.set(ts * 6, ts * 4, 0); dummy.scale.set(.42, .42, .42); pushColor(FX.bolt, PCOL.rock); }
    else { dummy.rotation.set(p.k === 'axe' || p.k === 'hammer' ? ts * 20 : -0.3 + q * 0.6, ang, 0, 'YXZ'); dummy.scale.set(p.k === 'axe' || p.k === 'hammer' ? .22 : .06, p.k === 'axe' || p.k === 'hammer' ? .22 : .06, p.k === 'spear' ? .8 : p.k === 'bolt' ? .45 : .22); pushColor(FX.bolt, PCOL[p.k]); }
  }
  // rayos
  for (i = zaps.length - 1; i >= 0; i--) {
    var zp = zaps[i]; zp.t += dt; if (zp.t > 0.35) { zaps.splice(i, 1); continue; }
    var f = 1 - zp.t / 0.35, a = zp.a, b = zp.b, segs = 4, last = a;
    for (var s = 1; s <= segs; s++) {
      var nx = a[0] + (b[0] - a[0]) * s / segs + (s < segs ? (Math.random() - .5) * .6 : 0), ny = a[1] + (b[1] - a[1]) * s / segs + (s < segs ? (Math.random() - .5) * .6 : 0), nz = a[2] + (b[2] - a[2]) * s / segs + (s < segs ? (Math.random() - .5) * .6 : 0);
      var dx = nx - last[0], dy = ny - last[1], dz = nz - last[2], len = Math.sqrt(dx * dx + dy * dy + dz * dz);
      dummy.position.set((nx + last[0]) / 2, (ny + last[1]) / 2, (nz + last[2]) / 2); dummy.lookAt(nx, ny, nz); dummy.scale.set(.09, .09, len);
      // lookAt sobre dummy sin padre: orienta +z hacia el punto
      tmpC.set(zp.c).multiplyScalar(f); var ix = push(FX.zap); FX.zap.mesh.setColorAt(ix, tmpC);
      last = [nx, ny, nz];
    }
  }
  // partículas
  for (i = particles.length - 1; i >= 0; i--) {
    var pa = particles[i]; pa.t += dt; if (pa.t >= pa.life) { particles.splice(i, 1); continue; }
    var fk = 1 - pa.t / pa.life;
    if (pa.ring) { var rs = pa.sh ? pa.s * (1 - 0.72 * (pa.t / pa.life)) : pa.s * (0.2 + 0.8 * (pa.t / pa.life)); dummy.position.set(pa.x, pa.y, pa.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(rs, 1, rs); tmpC.set(pa.c).multiplyScalar(fk); var ri = push(FX.ring); FX.ring.mesh.setColorAt(ri, tmpC); continue; }
    pa.vy -= dt * 1.2; pa.x += pa.vx * dt; pa.y += pa.vy * dt; pa.z += pa.vz * dt; if (pa.y < 0.05) { pa.y = 0.05; pa.vy = 0; }
    dummy.position.set(pa.x, pa.y, pa.z); dummy.rotation.set(0, 0, 0); var ss = pa.s * (0.5 + 0.5 * fk); dummy.scale.set(ss, ss, ss);
    tmpC.set(pa.c).multiplyScalar(fk); var pi = push(FX.glow); FX.glow.mesh.setColorAt(pi, tmpC);
  }
  endInst();
  // fantasma de construcción y bandera de reunión
  if (ui.ghost) { var gg = ui.ghost; ghost.visible = true; ghost.position.set(gg.gx + gg.sz / 2, 0.6, gg.gz + gg.sz / 2); ghost.scale.set(gg.sz, 1.2, gg.sz); ghost.material.color.set(gg.ok ? 0x40ff60 : 0xff4040); }
  else ghost.visible = false;
  if (ui.rally) { rallyFlag.visible = true; rallyFlag.position.set(ui.rally[0], 0, ui.rally[1]); rallyFlag.flag.material.color.set(D.COLORS[ui.me] || 0xffffff); } else rallyFlag.visible = false;
  renderer.render(scene, camera);
};
R3.clearFx = function () { particles = []; projs = []; zaps = []; dying = []; };
})();
