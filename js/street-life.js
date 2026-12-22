/* Leben auf der Corneliusstraße: gehende Menschen, fahrende und parkende Autos, Straßenbahn.
   Modelle: assets/3d/movers.glb (Blender). Koordinaten in Metern: [Ost, Nord] ab dem Nullpunkt des Viertels.
   KTStreetLife({ gltf, tex, shade, touch }) -> { group, update(sekunden, kamera) } */
window.KTStreetLife = ({ gltf, tex, shade, touch }) => {
  // Gehwege: Zimmerstraße -> Vorplatz -> Corneliusstraße (Westseite) und Ostseite
  const WALK = [
    [[-49.98, 56.92], [-46.4, 44.22], [-43.61, 31.5], [-41.37, 23.56], [-36.03, 5.71], [-33.3, -5.01], [-30.2, -14.92], [-27.29, -24.03], [-25.1, -30.21], [-18.99, -33.87], [-7.86, -31.21], [4.05, -28.21], [6.75, -24.4], [6.85, -17], [6.95, -5], [7.2, 3], [7.95, 11.5], [8.35, 23.06], [8.5, 44.68], [8.1, 60.27], [8.35, 80.29], [8.61, 101.91]],
    [[58, -12.5], [48, -15.6], [38.6, -16.6], [35.6, -14.4], [34.1, -10], [33.6, -3], [33.7, 5.02], [34.0, 24.24], [34.18, 45.05], [34.49, 61.07], [34.66, 81.08], [34.84, 102.7]],
  ];
  // [Modell, Ost, Nord, Richtung in Grad, Farbe]
  const PARK = [
    ["van", 10.03, -17.7, 180.5, "#f4f4f1"], ["hatch", 10.19, 0.5, 180.5, "#5f86a6"], ["sedan", 10.31, 12.89, 180.5, "#b9bdc1"],
    ["van", 1.2, -9.82, -81.5, "#f4f4f1"], ["hatch", 0.15, -14.61, 100.5, "#e9e9e6"],
    ["hatch", -1.03, -32.29, 66.3, "#d9d3c2"], ["sedan", -2.93, -35.62, 116.3, "#7f878e"], ["hatch", -15.3, -36.72, 168.3, "#30353b"],
    ["hatch", 10.43, 28.33, 182.3, "#23272d"], ["sedan", 9.92, 39.92, 182.3, "#2b3f66"], ["hatch", 9.97, 51.52, 182.3, "#c9cccf"],
    ["hatch", -37.11, -3.6, 98.3, "#e6e6e3"], ["sedan", -33.85, -13.43, 101.3, "#7c1f24"], ["hatch", 46.98, -18.35, 143.3, "#c4c8cb"],
  ];
  const STAND = [["a", 5.62, -1.75, 60], ["b", 5.75, -0.75, 200], ["a", 2.58, -12.14, 78], ["d", 3.88, -12.05, 198]];
  const SOUTH = [[15, 209], [14, 174], [13, 147], [13, 82], [15, 61], [14.3, 0], [14.3, -12], [13.9, -20], [12.2, -28], [10.8, -32], [8.4, -41], [7, -47], [6, -53], [6, -66], [9, -95], [12, -130], [13, -190]];
  const NORTH = [[13, -190], [18, -130], [26, -90], [28.5, -70], [29, -46], [29, -27], [27.9, 7], [28.8, 107], [29.5, 150], [30, 205]];
  // Gleise je Richtung; abwechselnd kommt alle 10 Sekunden eine Bahn am Haus vorbei
  const RAILS = [
    [[20, 225], [20, 182], [20, 152], [20, 120], [20, 87], [18.1, -53], [18, -63], [17, -67.5], [13, -79], [9, -85], [-12, -121], [-32, -161], [-56, -212]],
    [[-53, -213], [-29, -162.5], [-9, -122.5], [12, -87], [16, -80.5], [20, -69], [20.9, -63], [21.2, -45], [23, 88], [23, 124], [23, 193], [23, 225]],
  ];
  const EVERY = 10, SPEED = 12.5, HOME = [20.5, -6];             // Abstand (s), m/s, Punkt vor dem Haus
  // Straßenbäume, die im Fahrtwind Blätter verlieren: [Ost, Nord, Höhe, Kronenradius]
  const TREES = [[8.0, -17.8, 11.5, 2.3], [8.2, -0.3, 11.8, 2.4], [8.9, 12.2, 8.5, 1.7], [9.2, 21, 9.5, 2.1], [9.5, 29.5, 10, 2.2], [9.9, 38, 10.5, 2.3], [10.2, 47, 10, 2.2]]
    .map(([x, y, h, r]) => [x * 0.99954 - y * -0.03019, x * -0.03019 + y * 0.99954, h, r]);
  // [Modell, Strecke, seitlicher Versatz, m/s, Startanteil, Farbe]
  const DRIVE = [["sedan", SOUTH, 1.35, 7.6, 0.44, "#aeb3b6"], ["hatch", SOUTH, -1.4, 8.6, 0.12, "#a5242a"], ["hatch", NORTH, 0.9, 8.4, 0.5, "#eceae4"], ["van", NORTH, -1.9, 7.4, 0.86, "#f4f4f1"]];

  const TOP = ["#2d3a4f", "#7b2f35", "#3f4a3c", "#c9b893", "#20242a", "#8a9aa8", "#b56a3e", "#e4e1da", "#4a6a86", "#5b4a63", "#94836a", "#d2a24a"];
  const LEG = ["#22262e", "#2f3f5c", "#4a4d52", "#6f6352", "#1b1d21", "#3c5273"];
  const HAIR = ["#1c1613", "#3b281c", "#6b4a2e", "#a8875a", "#8d8a86", "#120f0e"];
  const SKIN = ["#e6b796", "#c98f6b", "#9a6644", "#f0c8aa", "#6e4630"];
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pick = (a) => a[Math.floor(rnd() * a.length)];

  const SUN = new THREE.Vector3(Math.sin(2.13) * Math.cos(0.7), Math.sin(0.7), -Math.cos(2.13) * Math.cos(0.7));
  const shared = { uCam: { value: new THREE.Vector3() }, uSun: { value: SUN }, uShade: { value: shade } };

  /* ---------- Shader ---------- */
  // Sonne/Schatten am Standort aus der vorberechneten Bodenhelligkeit (120 × 120 m)
  const LIT = `uniform sampler2D uShade;
    float litAt(vec2 xz) { vec2 u = xz / 120.0 + 0.5; if (any(lessThan(u, vec2(0.0))) || any(greaterThan(u, vec2(1.0)))) return 0.8;
      return smoothstep(0.3, 0.8, texture2D(uShade, u).r); }`;
  const WHEEL = `if (aData.x > 0.5) { vec3 c = vec3(0.0, 0.328, -aData.y); float s = sin(aMove.x), k = cos(aMove.x);
      p -= c; p.yz = mat2(k, s, -s, k) * p.yz; p += c; n.yz = mat2(k, s, -s, k) * n.yz; }`;
  // Gehbewegung: aLimb = (Glied, unteres Segment); 1/2 Beine, 3/4 Arme
  const STEP = `vec2 rot(vec2 v, float a) { float s = sin(a), c = cos(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }`;
  const WALKER = `float f = aMove.x, amp = aMove.y, limb = floor(aLimb.x + 0.5), wt = aLimb.y, knLow = clamp(aPart.y, 0.0, 1.0), anLow = clamp(aPart.y - 1.0, 0.0, 1.0);
    if (limb > 0.5) {
      bool leg = limb < 2.5; float side = (limb == 1.0 || limb == 4.0) ? 1.0 : -1.0;
      float sw = sin(f) * side, fw = max(0.0, cos(f) * side);
      float hip = leg ? 0.46 * sw * amp : 0.42 * sw * amp;
      float knee = leg ? -(0.10 + 0.95 * fw * fw) * amp : (0.12 + 0.34 * amp);
      float y0 = leg ? 0.92 : 1.41, y1 = leg ? 0.49 : 1.13;
      hip *= wt; knee *= knLow;
      if (leg) { float an = 0.42 * fw * amp * anLow; vec2 q = vec2(p.y - 0.085, p.z); p.yz = rot(q, an) + vec2(0.085, 0.0); n.yz = rot(n.yz, an); }
      vec2 q = vec2(p.y - y1, p.z); p.yz = rot(q, knee) + vec2(y1, 0.0); n.yz = rot(n.yz, knee);
      p.yz = rot(vec2(p.y - y0, p.z), hip) + vec2(y0, 0.0); n.yz = rot(n.yz, hip);
    }
    { float tw = -0.07 * sin(f) * amp * smoothstep(0.9, 1.4, position.y); p.xz = rot(p.xz, tw); n.xz = rot(n.xz, tw);   // Schultern drehen gegen die Hüfte
      p.x += 0.012 * sin(f) * amp * smoothstep(0.0, 0.9, p.y); }
    p.y += (0.022 * abs(cos(f)) - 0.02) * amp;`;
  const FADE = `float kt = smoothstep(95.0, 232.0, length(vP.xz));`;
  const ENC = `vec3 enc(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(0.41667)) - 0.055, step(0.0031308, c)); }`;
  const LIGHT = `vec3 lit(vec3 base, vec3 n) { return base * (mix(vec3(0.30, 0.285, 0.27), vec3(0.60, 0.66, 0.76), n.y * 0.5 + 0.5) * (0.62 + 0.38 * vLit)
      + vec3(1.0, 0.93, 0.82) * max(dot(n, uSun), 0.0) * 0.95 * vLit); }`;

  const carVert = (shadow) => `attribute vec2 aData; attribute vec2 aMove; attribute vec3 aCol; uniform vec3 uSun;
    varying vec2 vUv; varying vec3 vN, vP, vC; varying float vLit; ${LIT}
    void main() { vec3 p = position, n = normal; ${WHEEL}
      vec4 w = instanceMatrix * vec4(p, 1.0); vLit = litAt(instanceMatrix[3].xz);
      ${shadow ? "w.xz -= uSun.xz / uSun.y * w.y; w.y = 0.05;" : ""}
      vUv = uv; vC = aCol; vN = mat3(instanceMatrix) * n; vP = w.xyz; gl_Position = projectionMatrix * w; }`;
  const carFrag = `uniform sampler2D map; uniform vec3 uCam, uSun; varying vec2 vUv; varying vec3 vN, vP, vC; varying float vLit;
    ${ENC} ${LIGHT}
    void main() { vec4 t = texture2D(map, vUv); float paint = clamp(t.a * 2.0 - 1.0, 0.0, 1.0);
      vec3 n = normalize(vN), v = normalize(uCam - vP); if (dot(n, v) < 0.0) n = -n;
      vec3 c = lit(mix(t.rgb, t.rgb * t.rgb * vC * 1.18, paint), n);
      float dark = 1.0 - smoothstep(0.004, 0.05, dot(t.rgb, vec3(0.333))); float gloss = max(paint, dark * step(0.55, vP.y));
      vec3 r = reflect(-v, n);                                            // Himmel und Häuserzeile spiegeln sich
      vec3 sky = mix(vec3(0.17, 0.16, 0.15), mix(vec3(0.30, 0.30, 0.31), mix(vec3(0.86, 0.90, 0.95), vec3(0.34, 0.50, 0.76), clamp(r.y * 1.3 - 0.3, 0.0, 1.0)), smoothstep(0.22, 0.40, r.y)), smoothstep(-0.06, 0.03, r.y));
      float fr = mix(0.045, 0.16, dark) + 0.75 * pow(1.0 - max(dot(n, v), 0.0), 4.0);
      c = mix(c, sky * (0.55 + 0.45 * vLit), clamp(fr, 0.0, 0.85) * gloss);
      c += vec3(1.0, 0.95, 0.85) * pow(max(dot(r, uSun), 0.0), 160.0) * 1.3 * vLit * gloss;
      c = mix(t.rgb * 1.1, c, smoothstep(0.30, 0.44, t.a));                // Anzeigen und Scheinwerfer leuchten
      ${FADE} gl_FragColor = vec4(enc(mix(c, vec3(0.0037), kt)), 1.0); }`;
  const manVert = (shadow) => `attribute vec2 aLimb; attribute vec2 aPart; attribute vec2 aMove; attribute vec3 aTop, aLeg, aHair, aSkin; ${shadow ? "" : "attribute vec3 aAo; varying vec3 vL; varying float vK, vA;"} uniform vec3 uSun;
    varying vec3 vN, vP, vC; varying float vLit; ${LIT} ${STEP}
    void main() { vec3 p = position, n = normal; ${WALKER}
      vec4 w = instanceMatrix * vec4(p, 1.0); vLit = litAt(instanceMatrix[3].xz);
      ${shadow ? "w.xz -= uSun.xz / uSun.y * w.y; w.y = 0.05;" : ""}
      float k = floor(aPart.x + 0.5); vC = k < 0.5 ? aSkin : k < 1.5 ? aHair : k < 2.5 ? aTop : k < 3.5 ? aLeg : k < 4.5 ? mix(vec3(0.02), vec3(0.42), step(0.55, aHair.g * 9.0)) : k < 5.5 ? vec3(0.045, 0.026, 0.017) + aTop.brg * 0.12
        : k < 6.5 ? vec3(0.62, 0.61, 0.57) : k < 7.5 ? vec3(0.55) : vec3(0.02, 0.014, 0.011);
      ${shadow ? "" : "vL = position; vK = k; vA = aAo.r;"}
      vN = mat3(instanceMatrix) * n; vP = w.xyz; gl_Position = projectionMatrix * w; }`;
  const manFrag = `uniform vec3 uCam, uSun; varying vec3 vN, vP, vC; varying float vLit; varying vec3 vL; varying float vK, vA; ${ENC} ${LIGHT}
    void main() { vec3 n = normalize(vN), v = normalize(uCam - vP), b = vC; float k = floor(vK + 0.5);
      if (k == 3.0) b *= (0.86 + 0.28 * smoothstep(0.04, 0.0, abs(abs(vL.x) - 0.09)) * step(0.02, b.b - b.r)) * (0.96 + 0.08 * sin(vL.y * 700.0) * step(length(uCam - vP), 14.0));   // Jeans vorn heller
      if (k == 0.0) b = mix(b, b * vec3(1.12, 0.78, 0.74), smoothstep(0.012, 0.0, abs(vL.y - 1.555)) * smoothstep(0.03, 0.0, abs(vL.x)) * step(vL.z, -0.05));                       // Lippen
      vec3 c = lit(b, n) * mix(0.42, 1.0, smoothstep(0.15, 0.95, vA));
      if (k == 0.0) c += b * vec3(0.10, 0.03, 0.02) * (1.0 - abs(dot(n, uSun))) * vLit;
      c += vec3(0.10, 0.12, 0.15) * pow(1.0 - max(dot(n, v), 0.0), 3.0);
      c *= mix(0.72, 1.0, smoothstep(0.0, 0.9, vP.y));
      ${FADE} gl_FragColor = vec4(enc(mix(c, vec3(0.0037), kt)), 1.0); }`;
  const shadowFrag = `varying vec3 vP; varying float vLit;
    void main() { ${FADE} float a = 0.46 * vLit * (1.0 - kt); if (a < 0.02) discard; gl_FragColor = vec4(0.02, 0.025, 0.04, a); }`;
  // weicher Kontaktschatten direkt unter Fahrzeug/Person
  const blobVert = `varying vec2 vB; varying vec3 vP; void main() { vec4 w = instanceMatrix * vec4(position, 1.0); vB = position.xz * 2.0; vP = w.xyz; gl_Position = projectionMatrix * w; }`;
  const blobFrag = `varying vec2 vB; varying vec3 vP; void main() { ${FADE} vec2 q = max(abs(vB) - vec2(0.55), 0.0) / 0.45; float a = 0.55 * (1.0 - smoothstep(0.0, 1.0, length(q))) * (1.0 - kt); gl_FragColor = vec4(0.015, 0.018, 0.025, a); }`;

  const solid = (vs, fs, map) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...shared, map: { value: map || null } }, side: THREE.DoubleSide });
  const flat = (vs, fs) => new THREE.ShaderMaterial({
    vertexShader: vs, fragmentShader: fs, uniforms: { ...shared }, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8,
    stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 0, stencilZPass: THREE.IncrementStencilOp,   // Überlappung nicht doppelt abdunkeln
  });

  /* ---------- Instanzen ---------- */
  const group = new THREE.Group(), geo = {};
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => { if (o.isMesh) geo[o.name || o.parent.name] = o.geometry; });
  const col = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b].map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); };
  const makeSet = (name, count, attrs, mats) => {
    const man = name.startsWith("person"), g = new THREE.BufferGeometry(), src = geo[name];
    g.setIndex(src.index); g.setAttribute("position", src.attributes.position); g.setAttribute("normal", src.attributes.normal);
    if (man) { g.setAttribute("aLimb", src.attributes.uv); g.setAttribute("aPart", src.attributes.uv2); if (src.attributes.color) g.setAttribute("aAo", src.attributes.color); }
    else { g.setAttribute("uv", src.attributes.uv); g.setAttribute("aData", src.attributes.uv2); }
    const move = new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2); move.setUsage(THREE.DynamicDrawUsage); g.setAttribute("aMove", move);
    Object.entries(attrs).forEach(([k, v]) => g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(v.flat()), 3)));
    let low = g;
    if (man) {
      low = new THREE.BufferGeometry(); const l = geo[name + "l"].attributes;
      low.setIndex(geo[name + "l"].index); [["position", l.position], ["normal", l.normal], ["aLimb", l.uv], ["aPart", l.uv2]].forEach(([k, a]) => low.setAttribute(k, a));
      Object.keys(attrs).concat("aMove").forEach((k) => low.setAttribute(k, g.attributes[k]));
    }
    const set = { move, meshes: mats.map((m, i) => { const im = new THREE.InstancedMesh(i ? low : g, m, count); im.frustumCulled = false; im.renderOrder = i ? 2 : 0; group.add(im); return im; }) };
    set.meshes.slice(1).forEach((m) => { m.instanceMatrix = set.meshes[0].instanceMatrix; });
    set.meshes[0].instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    return set;
  };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), SC = new THREE.Vector3();
  const place = (set, i, east, north, heading, scale, a, b) => {
    Q.setFromAxisAngle(UP, -heading); M.compose(P.set(east, 0.02, -north), Q, SC.setScalar(scale));
    set.meshes[0].setMatrixAt(i, M); set.move.setXY(i, a, b);
  };
  // Strecke mit gleichmäßiger Geschwindigkeit
  const track = (pts) => {
    const c = new THREE.CatmullRomCurve3(pts.map(([e, n]) => new THREE.Vector3(e, 0, n)), false, "centripetal"); c.arcLengthDivisions = 400;
    const len = c.getLength(), N = Math.ceil(len), tab = c.getSpacedPoints(N);
    return { len, at(d, off) {                                   // off > 0 = rechts der Laufrichtung
      const x = Math.min(Math.max(d / len, 0), 0.9999) * N, i = Math.floor(x), f = x - i, a = tab[i], b = tab[i + 1], a2 = tab[Math.max(i - 1, 0)], b2 = tab[Math.min(i + 2, N)];
      const h0 = Math.atan2(b.x - a2.x, b.z - a2.z), h1 = Math.atan2(b2.x - a.x, b2.z - a.z), h = h0 + Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0)) * f;
      return [a.x + (b.x - a.x) * f + Math.cos(h) * off, a.z + (b.z - a.z) * f - Math.sin(h) * off, h];
    } };
  };

  // Menschen
  const people = [], walks = WALK.map(track), crowd = touch ? [20, 5] : [30, 8];
  walks.forEach((w, wi) => {
    for (let i = 0; i < crowd[wi]; i++) {
      const dir = i % 2 ? 1 : -1, d = ((i + 0.15 + rnd() * 0.7) / crowd[wi]) * w.len, base = { w, dir, d, off: 0.32 + rnd() * 0.22, v: dir > 0 ? 1.28 : 1.2, ph: rnd() * 6.28, size: 0.95 + rnd() * 0.1 };
      people.push({ ...base, kind: pick(["a", "b", "d", "c"]) });
      if (i % 7 === 3) people.push({ ...base, kind: base.v > 1.25 ? "b" : "d", off: base.off - 0.58, ph: rnd() * 6.28, size: 0.94 });      // zu zweit unterwegs
    }
  });
  STAND.forEach(([kind, e, n, h]) => people.push({ kind, still: [e, n, (h * Math.PI) / 180], ph: rnd() * 6.28, size: 0.97 + rnd() * 0.06 }));
  const manMats = [solid(manVert(false), manFrag), flat(manVert(true), shadowFrag)];
  const sets = {};
  ["a", "b", "c", "d"].forEach((k) => {
    const list = people.filter((p) => p.kind === k); if (!list.length) return;
    list.forEach((p, i) => { p.i = i; });
    sets[k] = makeSet("person_" + k, list.length, { aTop: list.map(() => col(pick(TOP))), aLeg: list.map(() => col(pick(LEG))), aHair: list.map(() => col(pick(HAIR))), aSkin: list.map(() => col(pick(SKIN))) }, manMats);
    list.forEach((p) => { p.set = sets[k]; });
  });

  // Autos
  const roads = new Map(), road = (r) => { if (!roads.has(r)) roads.set(r, track(r)); return roads.get(r); };
  const cars = [...PARK.map(([kind, e, n, h, c]) => ({ kind, c, still: [e, n, (h * Math.PI) / 180] })), ...DRIVE.map(([kind, r, off, v, s, c]) => ({ kind, c, w: road(r), off, v, d: s * road(r).len }))];
  ["hatch", "sedan", "van"].forEach((k) => {
    const list = cars.filter((c) => c.kind === k), set = makeSet("car_" + k, list.length, { aCol: list.map((c) => col(c.c)) }, [solid(carVert(false), carFrag, tex["car-" + k]), flat(carVert(true), shadowFrag)]);
    list.forEach((c, i) => { c.i = i; c.set = set; });
  });
  // Straßenbahn: Kopf, Mitte, Kopf (rückwärts); je Gleis fahren höchstens zwei Bahnen gleichzeitig
  const tMats = [solid(carVert(false), carFrag, tex["car-tram"]), flat(carVert(true), shadowFrag)], ones = (n) => Array.from({ length: n }, () => [1, 1, 1]);
  const tA = makeSet("tram_a", 8, { aCol: ones(8) }, tMats), tB = makeSet("tram_b", 4, { aCol: ones(4) }, tMats);
  const nearest = (tr, e, n) => { let best = 0, bd = 1e9; for (let d = 0; d < tr.len; d++) { const [x, y] = tr.at(d, 0), q = (x - e) ** 2 + (y - n) ** 2; if (q < bd) { bd = q; best = d; } } return best; };
  const lines = RAILS.map((r, i) => { const tr = track(r); return { tr, dir: i ? 1 : -1, home: nearest(tr, ...HOME), t0: i * EVERY }; });
  const headAt = (l, t, k) => l.home + 14.5 + SPEED * (t - l.t0 - k * 2 * EVERY);       // Zugmitte ist bei t0 + 20·k vor dem Haus

  /* ---------- Fahrtwind + fallende Blätter ---------- */
  // uTram: (Ost, Nord der Zugspitze, Richtung, aktiv)
  const wind = { uTram: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 1, 0)) }, uT: { value: 0 } };
  const GUST = `uniform vec4 uTram[4]; uniform float uT;
    float gust(vec2 en) { float g = 0.0; for (int i = 0; i < 4; i++) { vec4 q = uTram[i]; float a = (q.y - en.y) * q.z;
      g += q.w * smoothstep(-7.0, 9.0, a) * (1.0 - smoothstep(24.0, 82.0, a)) * (1.0 - smoothstep(13.0, 34.0, abs(en.x - q.x))) * q.z; } return g; }`;
  const sway = (sh) => {                                         // wird in das Material der Baumkronen eingesetzt
    Object.assign(sh.uniforms, wind, { uCam: shared.uCam });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vKw; ${GUST}`).replace("#include <project_vertex>", `
      vec4 kw = modelMatrix * vec4(transformed, 1.0); vec2 en = vec2(kw.x, -kw.z); float g = gust(en), a = abs(g), up = smoothstep(1.2, 9.5, kw.y);
      float ph = dot(en, vec2(0.07, 0.23)), big = sin(uT * 1.15 + ph) * 0.05, sh1 = sin(uT * 3.6 + ph + kw.y * 0.35), fl = sin(uT * 11.0 + dot(kw.xyz, vec3(1.3, 0.9, 1.1))), f2 = cos(uT * 9.0 + dot(kw.xyz, vec3(0.9, 1.4, 0.8)));
      kw.z -= up * (g * (0.74 + 0.34 * sh1) + big); kw.x += up * (-a * (0.20 + 0.16 * sh1) + big * 0.7);
      kw.xyz += vec3(fl, 0.7 * f2, f2) * (0.018 + 0.13 * a) * min(1.0, kw.y);
      vKw = kw.xyz; vec4 mvPosition = viewMatrix * kw; gl_Position = projectionMatrix * mvPosition;`);
    // Blattkarten, die man genau von der Kante sieht, weglassen (sonst wirken sie langgezogen)
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vKw; uniform vec3 uCam;")
      .replace("#include <map_fragment>", "if (abs(dot(normalize(cross(dFdx(vKw), dFdy(vKw))), normalize(uCam - vKw))) < 0.24) discard;\n#include <map_fragment>");
  };
  const LEAVES = touch ? 180 : 360, lg = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1, 2, 1);
  { const q = pl.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.abs(q.getX(i)) * 0.35); }              // leicht geknickt
  lg.setIndex(pl.index); lg.setAttribute("position", pl.attributes.position); lg.setAttribute("uv", pl.attributes.uv); lg.instanceCount = LEAVES;
  { const from = [], rn = [], when = [];
    for (let i = 0; i < LEAVES; i++) {
      const [e, n, h, r] = TREES[i % 9 < 7 ? i % 7 : i % 3], l = lines[(i >> 3) % 2], a = rnd() * 6.283, q = Math.sqrt(rnd()) * r * 0.95;
      const y = 4.6 + rnd() * (h - 5.6), tree = nearest(l.tr, 20, n);
      from.push(e + Math.cos(a) * q, y, n + Math.sin(a) * q); rn.push(rnd(), rnd(), rnd(), rnd());
      when.push(l.t0 + (tree - l.home - 14.5) / SPEED + 0.5 + rnd() ** 1.5 * 4.2, l.dir);
    }
    [["aFrom", from, 3], ["aRnd", rn, 4], ["aWhen", when, 2]].forEach(([k, v, n]) => lg.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(v), n))); }
  const leaves = new THREE.Mesh(lg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...shared, ...wind },
    vertexShader: `attribute vec3 aFrom; attribute vec4 aRnd; attribute vec2 aWhen; uniform float uT; uniform vec3 uSun; varying vec2 vB; varying vec3 vC, vP; varying float vLit; ${LIT}
      mat3 turn(vec3 a) { vec3 s = sin(a), c = cos(a); return mat3(c.z, s.z, 0., -s.z, c.z, 0., 0., 0., 1.) * mat3(1., 0., 0., 0., c.x, s.x, 0., -s.x, c.x) * mat3(c.y, 0., -s.y, 0., 1., 0., s.y, 0., c.y); }
      void main() { float t = mod(uT - aWhen.x, 20.0), v = 0.95 + 0.55 * aRnd.x, fall = (aFrom.y - 0.05) / v, k = min(t, fall), rest = step(fall, t);
        float push = 1.0 - exp(-k * 0.55);                                              // erst mitgerissen, dann trudelnd
        vec3 c = vec3(aFrom.x + push * (0.5 - 1.9 * aRnd.y) + sin(k * (2.0 + aRnd.z) + aRnd.w * 6.3) * 0.45, aFrom.y - k * v + 0.22 * sin(k * 3.1 + aRnd.y * 6.3) * (1.0 - rest), aFrom.z + aWhen.y * push * (1.2 + 2.6 * aRnd.z) + cos(k * 1.7 + aRnd.x * 6.3) * 0.4);
        c.y = mix(max(c.y, 0.05), 0.05, rest);
        vec3 spin = aRnd.xyz * 6.3 + k * vec3(2.3, 3.4, 1.7) * (0.6 + aRnd.wxy); spin.xy = mix(spin.xy, vec2(-1.45, 0.0), smoothstep(fall - 0.5, fall, t));
        float s = (0.20 + 0.14 * aRnd.w) * smoothstep(0.0, 0.25, t) * (1.0 - smoothstep(17.0, 19.6, t));
        vec3 p = turn(spin) * (position * vec3(0.72, 1.0, 1.0) * s); vec4 w = vec4(c.x + p.x, c.y + p.y, -c.z + p.z, 1.0);
        vec3 n = turn(spin) * vec3(0.0, 0.0, 1.0); vLit = 0.55 + 0.6 * abs(dot(n, uSun));
        vC = aRnd.y < 0.45 ? mix(vec3(0.16, 0.24, 0.03), vec3(0.34, 0.36, 0.05), aRnd.z) : aRnd.y < 0.8 ? mix(vec3(0.62, 0.42, 0.05), vec3(0.72, 0.30, 0.04), aRnd.z) : vec3(0.36, 0.13, 0.04);
        vB = uv * 2.0 - 1.0; vP = w.xyz; gl_Position = projectionMatrix * w; }`,
    fragmentShader: `varying vec2 vB; varying vec3 vC, vP; varying float vLit; ${ENC}
      void main() { float w = 0.95 * (1.0 - vB.y * vB.y) * (0.82 - 0.25 * vB.y); if (abs(vB.x) > w && !(abs(vB.x) < 0.07 && vB.y < 0.0)) discard;
        vec3 c = vC * vLit * (abs(vB.x) < 0.06 ? 0.7 : 1.0); ${FADE} gl_FragColor = vec4(enc(mix(c, vec3(0.0037), kt)), 1.0); }` }));
  leaves.frustumCulled = false; group.add(leaves);

  const bg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), blobs = new THREE.InstancedMesh(bg, flat(blobVert, blobFrag), cars.length + people.length);
  blobs.material.stencilWrite = false; blobs.frustumCulled = false; blobs.renderOrder = 1; group.add(blobs);
  const LEN = { hatch: 4.2, sedan: 4.65, van: 4.45 };
  const blob = (i, e, n, h, w, l) => { Q.setFromAxisAngle(UP, -h); M.compose(P.set(e, 0.045, -n), Q, SC.set(w, 1, l)); blobs.setMatrixAt(i, M); };

  const edge = (d, len) => Math.min(1, d / 2.5, (len - d) / 2.5);           // an den Enden sanft ein-/ausblenden
  const mod = (a, b) => ((a % b) + b) % b;
  const update = (t, cam) => {
    shared.uCam.value.copy(cam);
    people.forEach((p, i) => {
      let e, n, h, s = p.size, f = p.ph, amp = 1;
      if (p.still) { [e, n, h] = p.still; amp = 0.05; f = p.ph + t * 0.9; }
      else {
        const run = p.v * t, d = mod(p.d + p.dir * run, p.w.len);
        [e, n, h] = p.w.at(d, p.off * p.dir); if (p.dir < 0) h += Math.PI;
        s *= Math.max(0.001, edge(d, p.w.len)); f = p.ph + (run / 1.42) * Math.PI * 2;
      }
      place(p.set, p.i, e, n, h, s, f, amp); blob(cars.length + i, e, n, h, 0.62 * s, 0.7 * s);
    });
    cars.forEach((c, i) => {
      let e, n, h, spin = 0;
      if (c.still) [e, n, h] = c.still;
      else { const d = mod(c.d + c.v * t, c.w.len); [e, n, h] = c.w.at(d, c.off); spin = -mod((c.v * t) / 0.328, Math.PI * 2); }
      place(c.set, c.i, e, n, h, 1, spin, 0); blob(i, e, n, h, 2.15, LEN[c.kind] + 0.35);
    });
    wind.uT.value = t % 3600;
    let slot = 0;
    lines.forEach((l) => {
      const now = (t - l.t0) / (2 * EVERY), k0 = Math.round(now);
      const run = [k0 - 1, k0, k0 + 1].map((k) => headAt(l, t, k)).filter((d) => d > -5 && d < l.tr.len + 35).slice(0, 2);
      for (let q = 0; q < 2; q++, slot++) {
        const d0 = run[q], live = d0 !== undefined;
        [[tA, slot * 2, 4.7, 0], [tB, slot, 14.55, 0], [tA, slot * 2 + 1, 24.4, Math.PI]].forEach(([set, i, back, turn]) => {
          const d = live ? d0 - back : -1, on = d > 1 && d < l.tr.len - 1, [e, n, h] = l.tr.at(d, 0);
          place(set, i, e, n, h + turn, on ? 1 : 0.001, 0, 0);
        });
        const [e, n] = l.tr.at(live ? d0 : 0, 0); wind.uTram.value[slot].set(e, n, l.dir, live ? 1 : 0);
      }
    });
    [...Object.values(sets), ...new Set(cars.map((c) => c.set)), tA, tB].forEach((s) => { s.meshes[0].instanceMatrix.needsUpdate = true; s.move.needsUpdate = true; });
    blobs.instanceMatrix.needsUpdate = true;
  };
  return { group, update, sway };
};
