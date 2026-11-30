const word = 'GAMESQUARE', delay = 500, hold = 6.6, drop = 0.35, beat = 0.2595, rollStart = 0.4505, slam = 4.3, chime = 4.38, reveal = 4.65, core = 1.5;
const vec = (x, y, z) => new THREE.Vector3(x, y, z), up = vec(0, 1, 0), lerp = THREE.MathUtils.lerp, rad = THREE.MathUtils.degToRad;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), span = (t, a, b) => clamp((t - a) / (b - a));
const easeOut = f => 1 - (1 - f) ** 3, easeInOut = f => (1 - Math.cos(Math.PI * f)) / 2, bump = f => Math.sin(Math.PI * f);
const key = (t, k) => { for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return lerp(k[i - 1][1], k[i][1], span(t, k[i - 1][0], k[i][0])); return k[k.length - 1][1]; };

const path = [[2, -2], [1, -2], [0, -2], [-1, -2], [-2, -2], [-2, -1], [-2, 0], [-2, 1], [-2, 2], [-1, 2], [0, 2], [1, 2], [2, 2], [2, 1]].map(([x, z]) => vec(x, 0, z));
const last = path.length - 1, rest = i => path[i].clone().add(up), rollEnd = rollStart + last * beat, spin = vec(1, 0, 1).normalize();
const landTime = i => (i ? rollStart + i * beat : drop);

const renderer = new THREE.WebGLRenderer({ antialias: true }), scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
document.body.prepend(renderer.domElement);
const add = (geometry, material, order = 1) => { const m = new THREE.Mesh(geometry, material); m.renderOrder = order; scene.add(m); return m; };
const flat = (shape, y) => new THREE.ShapeGeometry(shape, 8).rotateX(-Math.PI / 2).translate(0, y, 0);
const shader = (uniforms, frag) => new THREE.ShaderMaterial({ uniforms,
  vertexShader: 'varying vec3 w, n; void main() { w = (modelMatrix * vec4(position, 1.)).xyz; n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }',
  fragmentShader: 'varying vec3 w, n; ' + frag });

const logoMaterial = (base, grid) => shader({ metal: { value: 0 }, gaps: { value: 1 }, grid: { value: grid }, base: { value: new THREE.Color(base) } }, `uniform float metal, gaps, grid; uniform vec3 base; void main() {
  float h = clamp((w.x + w.z) / 9. + .5, 0., 1.), d = min(.5 - abs(fract(w.x - .5) - .5), .5 - abs(fract(w.z - .5) - .5));
  vec3 c = mix(base, mix(mix(vec3(.98, .97, 1.), vec3(.77, .75, .93), smoothstep(0., .45, h)), vec3(.59, .54, .82), smoothstep(.45, 1., h)), metal);
  gl_FragColor = vec4(mix(c, vec3(.016, .008, .08), (1. - smoothstep(.022, .045, d)) * gaps * grid), 1.); }`);
const cubeMaterial = shader({}, `void main() { vec3 k = normalize(n);
  float e = smoothstep(-.75, .95, dot(k, normalize(vec3(-.3, .9, .35)))) + .1 * sin(k.x * 6. + 1.1) * sin(k.y * 5. - .4) + .06 * sin((k.x - k.y) * 11.);
  gl_FragColor = vec4(clamp(mix(vec3(.12, .08, .24), vec3(.37, .31, .75), clamp(e, 0., 1.)) * 2., 0., 1.), 1.); }`);

const radius = 0.12, edge = 0.5 - radius, tileShape = new THREE.Shape().moveTo(-edge, -0.5).lineTo(edge, -0.5).quadraticCurveTo(0.5, -0.5, 0.5, -edge).lineTo(0.5, edge)
  .quadraticCurveTo(0.5, 0.5, edge, 0.5).lineTo(-edge, 0.5).quadraticCurveTo(-0.5, 0.5, -0.5, edge).lineTo(-0.5, -edge).quadraticCurveTo(-0.5, -0.5, -edge, -0.5);
const tileMaterial = new THREE.MeshBasicMaterial({ color: 0x6856c4 }), tiles = path.map(() => add(flat(tileShape, 0), tileMaterial));
const ringPoints = [[-2.5, -2.5], [2.5, -2.5], [2.5, -1.5], [-1.5, -1.5], [-1.5, 1.5], [1.5, 1.5], [1.5, 0.5], [2.5, 0.5], [2.5, 2.5], [-2.5, 2.5]];
const ring = add(flat(new THREE.Shape(ringPoints.map(([x, z]) => new THREE.Vector2(x, -z))), 0.5), logoMaterial(0x6856c4, 1));
const middle = add(new THREE.PlaneGeometry(core, core).rotateX(-Math.PI / 2).translate(0, 0.5, 0), logoMaterial(0xbca6ff, 0));

const cubeGeometry = new THREE.BoxGeometry(1, 1, 1, 24, 24, 24), pos = cubeGeometry.attributes.position, nor = cubeGeometry.attributes.normal, v = vec(), c = vec();
for (let i = 0; i < pos.count; i++) {
  c.copy(v.fromBufferAttribute(pos, i)).clampScalar(-0.39, 0.39);
  v.sub(c).normalize();
  nor.setXYZ(i, v.x, v.y, v.z);
  c.addScaledVector(v, 0.11);
  pos.setXYZ(i, c.x, c.y, c.z);
}
const cube = add(cubeGeometry, cubeMaterial, 5);

function pose(t) {
  const u = (t - rollStart) / beat;
  cube.scale.setScalar(1);
  cube.quaternion.identity();
  if (t < drop) {
    const f = Math.max(0, t) / drop;
    cube.position.copy(rest(0)).addScaledVector(up, 8 * (1 - f * f));
    cube.rotateOnWorldAxis(up, (1 - f) * 2.4);
  } else if (u < 0) cube.position.copy(rest(0)).addScaledVector(up, 0.22 * bump(span(t, drop, rollStart)));
  else if (t < rollEnd) {
    const k = Math.min(last - 1, Math.floor(u)), p = u - k, dir = path[k + 1].clone().sub(path[k]);
    const pivot = path[k].clone().addScaledVector(dir, 0.5).addScaledVector(up, 0.5);
    cube.quaternion.setFromAxisAngle(vec().crossVectors(up, dir), (Math.PI / 2) * (p + 0.3 * Math.sin(2 * Math.PI * p) / (2 * Math.PI)));
    cube.position.copy(rest(k).sub(pivot).applyQuaternion(cube.quaternion).add(pivot));
  } else if (t < slam) {
    const f = span(t, rollEnd, slam), e = easeInOut(f), size = lerp(1, core, e);
    cube.scale.setScalar(size);
    cube.position.copy(path[last]).multiplyScalar(1 - e).setY(0.5 + size / 2 + 1.8 * bump(f));
    cube.quaternion.setFromAxisAngle(spin, Math.PI * e);
  } else {
    cube.scale.set(core, core * (1 - 0.98 * easeInOut(span(t, slam, chime))), core);
    cube.position.set(0, 0.5 + cube.scale.y / 2, 0);
  }
}

function update(t) {
  pose(t);
  cube.visible = t < chime;
  middle.visible = !cube.visible;
  ring.visible = t >= reveal;
  tiles.forEach((m, i) => {
    const age = t - landTime(i);
    m.visible = age >= 0 && t < reveal;
    m.scale.setScalar(0.92 * lerp(0.6, 1, easeOut(clamp(age / 0.12))));
    m.position.copy(path[i]).setY(0.501);
  });
  const fuse = easeInOut(span(t, reveal, reveal + 0.2));
  for (const { uniforms } of [ring.material, middle.material]) uniforms.metal.value = fuse, uniforms.gaps.value = 1 - fuse;
  const turn = easeInOut(span(t, slam, chime + 0.15)), az = lerp(rad(45), 0, turn), el = lerp(Math.atan(Math.SQRT1_2), rad(89.9), turn);
  const size = lerp(4.5, 4.4, turn), half = size * innerHeight / Math.min(innerHeight, innerWidth * 0.75), shift = lerp(-0.5, 0.26 * size, turn), wide = half * innerWidth / innerHeight;
  camera.position.set(30 * Math.cos(el) * Math.sin(az), 30 * Math.sin(el), 30 * Math.cos(el) * Math.cos(az));
  camera.lookAt(0, 0, 0);
  Object.assign(camera, { top: half - shift, bottom: -half - shift, right: wide, left: -wide }).updateProjectionMatrix();
}

const overlay = document.getElementById('overlay'), g = overlay.getContext('2d');
function lettering(t) {
  const s = t - slam, scale = Math.min(overlay.width / 1440, overlay.height / 1080), at = [];
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, overlay.width, overlay.height);
  if (s < 0) return;
  g.setTransform(scale, 0, 0, scale, (overlay.width - 1440 * scale) / 2, (overlay.height - 1080 * scale) / 2);
  const alpha = key(s, [[0, 0], [0.033, 0.18], [0.1, 0.55], [0.2, 1]]), echo = 1 - span(s, 0.17, 0.55);
  const dy = key(s, [[0, -150], [0.033, -108], [0.067, -75], [0.1, -48], [0.133, -33], [0.167, -15], [0.2, -6], [0.27, 12], [0.37, 15], [0.5, 6], [0.6, 0], [0.7, -6], [0.83, -6], [0.97, 0]]);
  g.fillStyle = '#fff';
  g.font = '100px GameCube, "Arial Black", sans-serif';
  g.font = `${7600 / g.measureText('E').actualBoundingBoxAscent}px GameCube, "Arial Black", sans-serif`;
  let x = 0;
  [...word].forEach((ch, i) => { at.push(x); x += g.measureText(ch).width + 6 + (ch === 'Q' && word[i + 1] === 'U' ? 16 : 0); });
  const natural = x - 6, width = Math.min(natural, 820);
  g.translate(720 - width / 2, 926 + dy);
  g.scale(width / natural, 1);
  for (const [off, a] of [[0, 1], [-16, 0.34 * echo], [-32, 0.17 * echo]]) { g.globalAlpha = alpha * a; [...word].forEach((ch, i) => g.fillText(ch, at[i], off)); }
}

let now = 0, started = false;
const draw = () => { update(now); renderer.render(scene, camera); lettering(now); };
const resize = () => { const r = Math.min(devicePixelRatio, 2); renderer.setSize(innerWidth, innerHeight); overlay.width = Math.round(innerWidth * r); overlay.height = Math.round(innerHeight * r); draw(); };
addEventListener('resize', resize);
document.fonts.load('80px GameCube').then(draw, () => {});
resize();

const systems = [['MAME', 'mame'], ['NES', 'nes', '.nes'], ['SNES', 'snes', '.sfc,.smc'], ['N64', 'n64', '.n64,.z64,.v64'], ['GAMECUBE', 'gc', '.iso,.gcm,.rvz,.ciso,.gcz,.wbfs'], ['GAMEBOY', 'gb', '.gb,.gbc'],
  ['GAMEBOY ADVANCE', 'gba', '.gba'], ['GENESIS', 'segaMD', '.md,.gen,.smd,.bin'], ['DREAMCAST', 'flycast', '.cdi,.gdi,.chd,.cue,.bin,.raw,.iso,.elf'], ['SWITCH', , , 'Coming 2027']], menuAt = 9.24, ejsData = 'https://cdn.emulatorjs.org/4.2.3/data/';
const biosNames = /^(neogeo|pgm|cpzn1|cpzn2|decocass|skns|stvbios|konamigx|playch10|megaplay|nmk004)\.(zip|7z)$/i, $ = id => document.getElementById(id);
const row = $('row'), label = $('label'), title = $('title'), romInput = $('rom'), emu = $('emu'), arrows = [...document.querySelectorAll('.arrow')];
let pick = Math.max(0, (() => { try { return systems.findIndex(x => x[0] === localStorage.getItem('gamesquare-system')); } catch { return 0; } })()), screen = '', face = -1, items = systems.map(s => s[0]), level = null, systemPick = 0, uploadCore, noteTimer;
arrows.forEach((a, side) => a.innerHTML = [1, 2, 3, 4, 3, 2, 1].map((w, y) => [...Array(w)].map((_, i) => `<rect x="${(side ? i : 3 - i) + 0.03}" y="${y + 0.03}" width=".94" height=".94"/>`).join('')).join(''));
const heading = () => (level ? level.heading : 'Emulators');
const open = sub => { if (!level) systemPick = pick; level = sub; setList(sub.labels); };
const back = () => { const home = level?.home; clearInterval(level?.timer); level = null; setList(systems.map(s => s[0]), systemPick); if (home) toCube(); };
const note = text => { title.textContent = text; clearTimeout(noteTimer); noteTimer = setTimeout(() => title.textContent = heading(), Math.max(2500, text.length * 70)); };
const setList = (list, at = 0) => { items = list; pick = at; title.textContent = heading(); show(0); };
function show(dir) {
  label.textContent = items[pick];
  row.style.fontSize = '';
  row.style.fontSize = Math.min(1, innerWidth * 0.9 / row.offsetWidth) + 'em';
  if (!dir) return;
  label.animate([{ transform: `translateX(${dir * 0.3}em)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 160, easing: 'ease-out' });
  arrows[dir > 0 ? 1 : 0].animate([{ transform: `translateX(${dir * 0.107}em)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
}
const homeCube = $('cube'), faceNames = ['Game Play', 'Calendar', 'Memory Card', 'Options'], faceTurns = ['rotateX(-90deg)', 'rotateY(-90deg)', 'rotateX(90deg)', 'rotateY(90deg)'];
function turn(dir) {
  face = face < 0 || dir !== (face + 2) % 4 ? dir : -1;
  homeCube.style.transform = face < 0 ? '' : faceTurns[face];
}
async function enterFace() {
  if (face < 0) return;
  screen = '';
  const panel = face ? await panels[face]() : null;
  homeCube.animate([{ scale: 1, opacity: 1 }, { scale: 2.4, opacity: 0 }], { duration: 400, easing: 'ease-in' });
  setTimeout(() => { if (panel) open(panel); document.body.classList.replace('cube', 'menu'); screen = 'menu'; }, 300);
}
const pref = (key, fallback) => { try { const v = localStorage.getItem('gamesquare-' + key); return v === null ? fallback : v === '1'; } catch { return fallback; } };
const setPref = (key, on) => { try { localStorage.setItem('gamesquare-' + key, on ? '1' : '0'); } catch {} };
const relabel = () => { items = level.make(); pick = Math.min(pick, items.length - 1); title.textContent = heading(); show(0); };
const onOff = on => (on ? 'ON' : 'OFF');
const cacheSize = async () => { let bytes = 0; try { for (const r of await (await caches.open('gamesquare-v1')).matchAll()) bytes += (await r.clone().blob()).size; } catch {} return bytes; };
const panels = {
  1: async () => {
    const make = () => { const d = new Date(); return [d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toUpperCase(), d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase(), String(d.getFullYear())]; };
    const panel = { heading: new Date().toLocaleDateString('en-US', { weekday: 'long' }), home: true, make, labels: make(), enter: () => {} };
    panel.timer = setInterval(() => { if (level === panel) { const now = make(); if (now[pick] !== items[pick]) { items = now; show(0); } } }, 1000);
    return panel;
  },
  2: async () => {
    let bios = !!(await biosStore('readonly')), cache = await cacheSize(), armed = -1;
    const make = () => [bios ? 'DC BIOS SAVED' : 'NO DC BIOS', cache ? 'CACHE ' + Math.max(1, Math.round(cache / 1048576)) + ' MB' : 'CACHE EMPTY'];
    return { heading: 'Memory Card', home: true, make, labels: make(), enter: async i => {
      if (!(i ? cache : bios)) return note(i ? 'Nothing cached' : 'Upload a BIOS from Dreamcast');
      if (armed !== i) { armed = i; return note('Press again to delete'); }
      armed = -1;
      if (i) { await caches.delete('gamesquare-v1').catch(() => {}); cache = 0; } else { await biosStore('readwrite', null); bios = false; }
      relabel(); note('Deleted');
    } };
  },
  3: async () => {
    const opts = [['crt', 'CRT FILTER', false], ['fps', 'SHOW FPS', false], ['keys', 'CONTROLS HELP', true]];
    const make = () => opts.map(([key, name, def]) => name + ' ' + onOff(key === 'crt' ? crt : pref(key, def)));
    return { heading: 'Options', home: true, make, labels: make(), enter: i => {
      const [key, , def] = opts[i];
      if (key === 'crt') { crt = !crt; setPref('crt', crt); } else setPref(key, !pref(key, def));
      relabel();
    } };
  }
};
function toCube() {
  screen = '';
  document.body.classList.replace('menu', 'cube');
  setTimeout(() => screen = 'cube', 400);
}
addEventListener('keydown', e => {
  if (screen === 'cube') {
    const dir = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[e.key];
    if (dir !== undefined) turn(dir);
    else if (e.key === 'Enter') enterFace();
    else if ((e.key === 'Escape' || e.key === 'Backspace') && face >= 0) turn((face + 2) % 4);
    else return;
    return e.preventDefault();
  }
  if (screen !== 'menu' || emu.firstChild) return;
  const dir = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (dir) { pick = (pick + dir + items.length) % items.length; show(dir); if (!level) try { localStorage.setItem('gamesquare-system', items[pick]); } catch {} }
  else if (e.key === 'Enter') level ? level.enter(pick) : choose();
  else if (e.key === 'Escape' || e.key === 'Backspace') level ? back() : toCube();
  else return;
  e.preventDefault();
});
function choose() {
  const [name, core, accept, soon] = systems[pick];
  if (!core) return note(soon || `No ${name} emulator yet`);
  if (core === 'gc' && !(navigator.gpu && crossOriginIsolated)) return note('GameCube needs desktop Chrome');
  uploadCore = core;
  romInput.accept = core === 'mame' ? '' : accept + ',.zip,.7z';
  romInput.value = '';
  romInput.click();
}
romInput.addEventListener('change', () => load([...romInput.files].map(file => ({ file, folder: '' }))));
addEventListener('dragover', e => e.preventDefault());
const readAll = async reader => { const all = []; for (let batch; (batch = await new Promise((ok, fail) => reader.readEntries(ok, fail))).length;) all.push(...batch); return all; };
addEventListener('drop', async e => {
  e.preventDefault();
  const core = systems[level ? systemPick : pick][1];
  if (screen !== 'menu' || emu.firstChild || !core) return;
  const walk = async (entry, folder) => entry.isFile ? [{ file: await new Promise(r => entry.file(r)), folder }]
    : (await readAll(entry.createReader())).reduce(async (all, child) => [...await all, ...await walk(child, entry.name)], []);
  uploadCore = core;
  load((await Promise.all([...e.dataTransfer.items].map(i => walk(i.webkitGetAsEntry(), '')))).flat());
});
async function load(picked) {
  const core = uploadCore, files = picked.filter(p => !p.file.name.startsWith('.'));
  if (!files.length) return;
  if (core === 'gc') {
    const pick = files.find(p => gcDisc.test(p.file.name)) || files.find(p => /\.zip$/i.test(p.file.name));
    if (!pick) return note('No disc found');
    if (!/\.zip$/i.test(pick.file.name)) return run({ core, game: pick.file });
    note('Unzipping...');
    const [game] = await unzip(pick.file, gcDisc).catch(() => [null]);
    return game ? run({ core, game }) : note(game === null ? 'Could not unzip (disk full?)' : 'No disc in zip');
  }
  if (core === 'flycast') {
    let all = files.map(p => p.file);
    if (all.some(f => /\.zip$/i.test(f.name))) { note('Unzipping...'); all = (await Promise.all(all.map(f => /\.zip$/i.test(f.name) ? unzip(f, /\.(cdi|gdi|chd|cue|bin|raw|iso|elf)$/i).catch(() => []) : [f]))).flat(); }
    const bios = all.find(dcBios), discs = all.filter(f => f !== bios && dcFile.test(f.name));
    if (bios) biosStore('readwrite', bios);
    let game = discs.find(f => /\.(gdi|cue)$/i.test(f.name)) || discs.find(f => /\.(cdi|chd|elf)$/i.test(f.name)) || discs[0];
    if (game && /\.cue$/i.test(game.name)) {
      const gdi = cueToGdi(await game.text(), game.name, discs);
      if (gdi.missing) return note('Missing ' + gdi.missing + ' - select the .cue and all its .bin files');
      if (gdi.file) game = gdi.file;
    }
    if (!game && all.some(f => /\.7z$/i.test(f.name))) return run({ core, game: all.find(f => /\.7z$/i.test(f.name)), tracks: [], dcBios: bios || await biosStore('readonly') || null });
    if (!game) return bios ? note('BIOS saved') : note('No disc found');
    return run({ core, game, tracks: discs.filter(f => f !== game), dcBios: bios || await biosStore('readonly') || null });
  }
  if (core !== 'mame') return run({ core, game: files[0].file });
  const sets = await mameSets(files), bios = sets.find(f => biosNames.test(f.name)), found = sets.filter(f => f !== bios);
  if (!found.length) return note('No ROMs found');
  const set = game => ({ core, game, bios, parent: found.find(f => f !== game) });
  if (found.length === 1) return run(set(found[0]));
  open({ heading: 'Choose a game', labels: found.map(f => f.name.replace(/\.(zip|7z)$/i, '').toUpperCase()), enter: i => run(set(found[i])) });
}
const guessName = names => { let p = names[0]; for (const n of names) while (!n.startsWith(p)) p = p.slice(0, -1); return (p.match(/^[a-z0-9]{2,}/i) || ['game'])[0].toLowerCase(); };
async function mameSets(files) {
  const loose = new Map(), out = [];
  for (const { file, folder } of files) {
    if (/\.(zip|7z)$/i.test(file.name)) { out.push(file); continue; }
    loose.set(folder, [...(loose.get(folder) || []), file]);
  }
  for (const [folder, parts] of loose) out.push(new File([await storedZip(parts)], (folder || guessName(parts.map(f => f.name))) + '.zip'));
  return out;
}
async function unzip(zip, wanted) {
  const tail = new DataView(await zip.slice(Math.max(0, zip.size - 65558)).arrayBuffer()), out = [];
  let end = tail.byteLength - 22;
  while (end >= 0 && tail.getUint32(end, true) !== 0x06054b50) end--;
  const dir = new DataView(await zip.slice(tail.getUint32(end + 16, true), tail.getUint32(end + 16, true) + tail.getUint32(end + 12, true)).arrayBuffer());
  for (let at = 0; at < dir.byteLength; at += 46 + dir.getUint16(at + 28, true) + dir.getUint16(at + 30, true) + dir.getUint16(at + 32, true)) {
    const name = new TextDecoder().decode(new Uint8Array(dir.buffer, at + 46, dir.getUint16(at + 28, true)));
    if (!wanted.test(name)) continue;
    const method = dir.getUint16(at + 10, true), size = dir.getUint32(at + 20, true), offset = dir.getUint32(at + 42, true);
    const local = new DataView(await zip.slice(offset, offset + 30).arrayBuffer()), start = offset + 30 + local.getUint16(26, true) + local.getUint16(28, true);
    const data = zip.slice(start, start + size);
    out.push(new File([method ? await new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob() : data], name.split('/').pop()));
  }
  return out;
}
// Flycast's .cue reader crashes in this WASM build, so Redump-style GD-ROM cue sheets are rewritten as an equivalent .gdi
function cueToGdi(text, name, files) {
  const find = ref => files.find(f => f.name === ref) || files.find(f => f.name.toLowerCase() === ref.split(/[\\/]/).pop().toLowerCase());
  const tracks = [];
  let lba = 0, hd = false, file = null, fileStart = 0, type = '', size = 2352;
  for (const line of text.split(/\r?\n/)) {
    const [word, ...rest] = line.trim().split(/\s+/), arg = line.trim().slice(word.length).trim();
    if (word === 'REM' && rest[0] === 'HIGH-DENSITY') { if (file) lba = fileStart + Math.floor(file.size / size); file = null; lba = Math.max(lba, 45000); hd = true; }
    else if (word === 'FILE') {
      if (file) lba = fileStart + Math.floor(file.size / size);
      const ref = arg.startsWith('"') ? arg.slice(1, arg.indexOf('"', 1)) : arg.split(/\s+/)[0];
      file = find(ref);
      if (!file) return { missing: ref };
      fileStart = lba;
    } else if (word === 'TRACK') { type = rest[1] || ''; size = /2048/.test(type) ? 2048 : /2336/.test(type) ? 2336 : 2352; }
    else if (word === 'INDEX' && +rest[0] === 1 && file) {
      const [m, sec, fr] = rest[1].split(':').map(Number), at = (m * 60 + sec) * 75 + fr;
      tracks.push(`${tracks.length + 1} ${fileStart + at} ${type === 'AUDIO' ? 0 : 4} ${size} "${file.name}" ${at * size}`);
    }
  }
  return hd && tracks.length >= 3 ? { file: new File([tracks.length + '\n' + tracks.join('\n') + '\n'], name.replace(/\.cue$/i, '.gdi')) } : {};
}
const gcDisc = /\.(iso|gcm|rvz|ciso|gcz|wbfs)$/i, dcFile = /\.(cdi|gdi|chd|cue|bin|raw|iso|elf)$/i, dcBios = f => /^dc_boot\.bin$|bios.*\.bin$/i.test(f.name) && f.size === 2097152;
const biosStore = (mode, value) => new Promise(done => { try { const req = indexedDB.open('gamesquare', 1); req.onupgradeneeded = () => req.result.createObjectStore('files'); req.onsuccess = () => { const tx = req.result.transaction('files', mode), q = mode === 'readonly' ? tx.objectStore('files').get('dcBios') : tx.objectStore('files').put(value, 'dcBios'); q.onsuccess = () => done(q.result); q.onerror = () => done(null); }; req.onerror = () => done(null); } catch { done(null); } });
const crcTable = [...Array(256)].map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc32 = data => { let c = -1; for (const b of data) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
async function storedZip(files) {
  const parts = [], central = [], header = (size, sig) => { const v = new DataView(new ArrayBuffer(size)); v.setUint32(0, sig, true); return v; };
  let offset = 0;
  for (const f of files) {
    const data = new Uint8Array(await f.arrayBuffer()), name = new TextEncoder().encode(f.name), crc = crc32(data), local = header(30, 0x04034b50), entry = header(46, 0x02014b50);
    [[local, 4, 14], [entry, 6, 16]].forEach(([v, at, crcAt]) => { v.setUint16(at, 20, true); v.setUint32(crcAt, crc, true); v.setUint32(crcAt + 4, data.length, true); v.setUint32(crcAt + 8, data.length, true); v.setUint16(crcAt + 12, name.length, true); });
    entry.setUint16(4, 20, true);
    entry.setUint32(42, offset, true);
    parts.push(local, name, data);
    central.push(entry, name);
    offset += 30 + name.length + data.length;
  }
  const end = header(22, 0x06054b50), size = central.reduce((s, p) => s + p.byteLength, 0);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, end]);
}
const emuPage = `<!doctype html><style>html,body{margin:0;height:100%;background:#000;overflow:hidden}#game{width:100%;height:100%}</style><div id="game"></div><script>
addEventListener('keydown', e => { const msg = { Escape: 'gamesquare-exit', c: 'gamesquare-crt', C: 'gamesquare-crt' }[e.key]; if (msg && !e.repeat) parent.postMessage(msg, '*'); }, true);
addEventListener('message', ({ data }) => {
  Object.assign(window, { EJS_player: '#game', EJS_core: data.core, EJS_gameUrl: data.game, EJS_gameName: data.game.name.replace(/\\.[^.]+$/, ''), EJS_pathtodata: '${ejsData}',
    EJS_startOnLoaded: true, EJS_disableDatabases: true, EJS_color: '#ff9a03', EJS_backgroundColor: '#000', EJS_onGameStart: () => parent.postMessage({ gs: 'start' }, '*') },
    data.parent ? { EJS_gameParentUrl: data.parent } : {}, data.bios ? { EJS_biosUrl: data.bios } : {},
    data.core === 'flycast' ? { EJS_disableCue: true, EJS_defaultOptions: { webgl2Enabled: 'enabled' }, EJS_paths: Object.fromEntries(['flycast-wasm.data', 'flycast-legacy-wasm.data'].map(n => [n, data.flycastCore])) } : {});
  if (data.core === 'flycast') Promise.all([data.dcBios, ...data.tracks].filter(Boolean).map(async f => [f.name, new Uint8Array(await f.arrayBuffer())])).then(([...files]) => {
    const bios = data.dcBios ? files.shift()[1] : null, opts = Object.entries({ reicast_hle_bios: bios ? 'disabled' : 'enabled', reicast_threaded_rendering: 'disabled', reicast_internal_resolution: '640x480', reicast_alpha_sorting: 'per-strip (fast, least accurate)', reicast_enable_rttb: 'disabled' }).map(([k, v]) => k + ' = "' + v + '"').join('\\n') + '\\n';
    const hook = setInterval(() => {
      if (!window.EJS_emulator) return;
      clearInterval(hook);
      EJS_emulator.on('saveDatabaseLoaded', FS => {
        const put = (path, bytes, own) => { path.split('/').slice(1, -1).reduce((a, b) => { a += '/' + b; try { FS.mkdir(a); } catch {} return a; }, ''); FS.writeFile(path, bytes, { canOwn: !!own }); };
        put('/home/web_user/retroarch/userdata/config/Flycast/Flycast.opt', opts);
        if (bios) put('/system/dc/dc_boot.bin', bios);
        files.forEach(([name, bytes]) => put('/' + name, bytes, true));
        const cfg = '/home/web_user/.config/retroarch/retroarch.cfg';
        put(cfg, FS.readFile(cfg, { encoding: 'utf8' }) + 'system_directory = "/system"\\n');
      });
    }, 20);
  });
  document.body.append(Object.assign(document.createElement('script'), { src: '${ejsData}loader.js' }));
  const watch = setInterval(() => {
    const E = window.EJS_emulator;
    if (!E) return;
    if (E.started) { parent.postMessage({ gs: 'start' }, '*'); return clearInterval(watch); }
    if (E.textElem) parent.postMessage({ gs: 'text', text: E.textElem.innerText, failed: !!E.failedToStart }, '*');
    if (E.failedToStart) clearInterval(watch);
  }, 150);
}, { once: true });
</script>`;
let gcQuery = 'jitwarmup=700&oc=1&queue=2';
const loading = $('loading'), bar = $('bar'), info = $('info'), loadWord = $('loadWord'), loadName = $('loadName');
bar.innerHTML = '<i></i>'.repeat(12);
const setBar = pct => [...bar.children].forEach((c, i) => c.classList.toggle('lit', i < Math.round(pct * 0.12)));
let current, crt = false, toastTimer;
function toast(text) { $('toast').textContent = text; $('toast').classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), 1200); }
const fallback = { mame: 'arcade', n64: 'parallel_n64' };
try { crt = localStorage.getItem('gamesquare-crt') === '1'; } catch {}
const shade = () => { try { emu.firstChild.contentWindow.EJS_emulator.changeSettingOption('shader', crt ? 'crt-geom.glslp' : 'disabled'); } catch {} };
function toggleCrt() {
  crt = !crt;
  try { localStorage.setItem('gamesquare-crt', crt ? '1' : '0'); } catch {}
  shade();
  toast(crt ? 'CRT ON' : 'CRT OFF');
}
const keyHelp = {
  gc: 'WASD STICK · X A · Z B · V X · B Y · ENTER START · Q E L R · C Z · IJKL C-STICK',
  flycast: 'ARROWS MOVE · Z A · X B · A X · S Y · ENTER START · Q E TRIGGERS',
  mame: 'ARROWS MOVE · Z X A S BUTTONS · V COIN · ENTER START'
};
function started2() {
  try { if (pref('fps', false)) emu.firstChild.contentWindow.EJS_emulator?.changeSettingOption('fps', 'show'); } catch {}
  if (!pref('keys', true)) return;
  const keys = $('keys');
  keys.textContent = (keyHelp[current.core] || 'ARROWS MOVE · Z A · X B · A X · S Y · ENTER START · V SELECT · Q E L R') + (current.core === 'gc' ? '' : ' · C CRT') + ' · ESC EXIT';
  keys.classList.add('on');
  clearTimeout(keys.timer);
  keys.timer = setTimeout(() => keys.classList.remove('on'), 6000);
}
let startedAt = 0;
function run(game) {
  current = game;
  startedAt = performance.now();
  loadName.textContent = game.game.name.replace(/\.[^.]+$/, '');
  loadWord.textContent = 'LOADING';
  info.textContent = '';
  setBar(0);
  loading.classList.add('on');
  const frame = Object.assign(document.createElement('iframe'), { allow: 'fullscreen *; gamepad *; autoplay *; cross-origin-isolated *' }, game.core === 'gc' ? { src: 'gc/index.html?' + gcQuery } : { srcdoc: emuPage });
  frame.onload = () => { if (game.core !== 'gc') frame.contentWindow.postMessage({ ...game, flycastCore: new URL('emulators/flycast/flycast-wasm.data', location.href).href }, '*'); frame.focus(); };
  emu.replaceChildren(frame);
}
addEventListener('message', ({ data }) => {
  if (data === 'gamesquare-exit') { emu.replaceChildren(); loading.classList.remove('on'); $('keys').classList.remove('on'); focus(); }
  else if (data === 'gamesquare-crt' && !loading.classList.contains('on')) toggleCrt();
  else if (data?.gs === 'ready' && current?.core === 'gc') { emu.firstChild.contentWindow.postMessage({ gsFile: current.game }, '*'); emu.firstChild.focus(); }
  else if (data?.gs === 'start') { loading.classList.remove('on'); shade(); started2(); }
  else if (data?.gs === 'text' && data.failed && fallback[current.core]) run({ ...current, core: fallback[current.core] });
  else if (data?.gs === 'text' && data.failed) { loadWord.textContent = 'ERROR'; info.textContent = `${data.text} · press Esc`; }
  else if (data?.gs === 'text') { info.textContent = `${data.text} · ${Math.round((performance.now() - startedAt) / 1000)}s`; const pct = data.text.match(/(\d+)%/); if (pct) setBar(+pct[1]); }
});
['keydown', 'keyup'].forEach(type => addEventListener(type, e => {
  if (current?.core !== 'gc' || !emu.firstChild || e.repeat) return;
  e.preventDefault();
  emu.firstChild.contentWindow.postMessage({ gsKey: e.code, key: e.key, type }, '*');
}));
const padKeys = [[12, 'ArrowUp'], [13, 'ArrowDown'], [14, 'ArrowLeft'], [15, 'ArrowRight'], [0, 'Enter'], [9, 'Enter'], [1, 'Escape']], padHeld = {};
(function pollPads() {
  requestAnimationFrame(pollPads);
  if (!screen || emu.firstChild || !navigator.getGamepads) return;
  const pad = [...navigator.getGamepads()].find(Boolean);
  if (!pad) return;
  const [x = 0, y = 0] = pad.axes, now = performance.now();
  const down = { ArrowUp: y < -0.6, ArrowDown: y > 0.6, ArrowLeft: x < -0.6, ArrowRight: x > 0.6, Enter: false, Escape: false };
  padKeys.forEach(([i, key]) => { if (pad.buttons[i]?.pressed) down[key] = true; });
  for (const key in down) {
    if (!down[key]) { delete padHeld[key]; continue; }
    if (padHeld[key] && now < padHeld[key]) continue;
    padHeld[key] = now + (padHeld[key] ? 160 : 400) * (key.startsWith('Arrow') ? 1 : 1e9);
    dispatchEvent(new KeyboardEvent('keydown', { key }));
  }
})();
addEventListener('resize', () => show(0));
document.fonts.load('80px Menu').then(() => show(0));

const audio = new Audio('assets/Intro.mp3');
function play() {
  if (started) return;
  started = true;
  const startTime = performance.now();
  (function tick() {
    const elapsed = (performance.now() - startTime) / 1000;
    if (now < hold) { now = Math.min(hold, Math.max(now, audio.currentTime || elapsed)); draw(); }
    if (elapsed < menuAt) return requestAnimationFrame(tick);
    document.body.classList.add('cube');
    screen = 'cube';
  })();
}
const begin = () => started || audio.play().then(play, () => {});
['pointerdown', 'keydown', 'touchstart'].forEach(e => addEventListener(e, () => setTimeout(begin, Math.max(0, delay - performance.now())), { once: true }));
setTimeout(begin, delay);
