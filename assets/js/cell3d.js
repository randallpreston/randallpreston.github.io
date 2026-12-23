/* Interactive 3D dual cell on projects/me3-lab.html.
   The part names and descriptions live in the page's HTML (.cell3d-parts); this file only reads them.
   three.js and the model load when the figure is about to scroll into view. If anything fails, the still
   picture and the written part list stay as they are. */
(() => {
  'use strict';
  const root = document.querySelector('[data-cell3d]');
  if (!root || !('IntersectionObserver' in window)) return;

  // Which pieces of the model belong to each entry in the part list
  const PARTS = {
    specimen: ['specimen'],
    gaskets: ['charge_gasket', 'detect_gasket'],
    'charge-chamber': ['charge_chamber'],
    'detect-chamber': ['detect_chamber'],
    'charge-solution': ['charge_solution'],
    'detect-solution': ['detect_solution'],
    'charge-counter': ['charge_counter'],
    'detect-counter': ['detect_counter'],
    reference: ['reference', 'reference_head'],
    purger: ['purger'],
    plates: ['charge_plate', 'detect_plate'],
    screws: ['charge_screw', 'detect_screw', 'charge_nut', 'detect_nut'],
    caps: ['charge_cap', 'detect_cap'],
    septa: ['charge_septum', 'detect_septum'],
    plugs: ['charge_plug', 'detect_plug'],
    stoppers: ['charge_stop_front', 'charge_stop_rear', 'detect_stop_front', 'detect_stop_back', 'reference_stop']
  };
  const GLASS = /_chamber$/;
  const LIQUID = /_solution$/;
  // color, metalness, roughness, opacity
  const LOOKS = [
    [GLASS, '#d8ecf6', 0, 0.06, 0.13],
    [/^charge_solution$/, '#38b6f0', 0, 0.2, 0.38],
    [/^detect_solution$/, '#4fd6a8', 0, 0.2, 0.34],
    [/^purger$/, '#dcf1fa', 0, 0.08, 0.5],
    [/^reference$/, '#f2dcae', 0, 0.2, 0.82],
    [/^reference_head$/, '#2a2e36', 0, 0.45, 1],
    [/^specimen$/, '#ffb547', 0.55, 0.38, 1],
    [/_counter$/, '#cdd5dc', 0.85, 0.32, 1],
    [/_(screw|nut)$/, '#c6ccd1', 0.9, 0.35, 1],
    [/_(gasket|septum)$/, '#d8432b', 0, 0.65, 1],
    [/_cap$/, '#2450e6', 0, 0.45, 1],
    [/_(plate|plug)$/, '#f3f3ef', 0, 0.55, 1],
    [/_stop/, '#e9eef0', 0, 0.5, 0.72]
  ];
  // How far each piece moves when the cell is taken apart, in mm: x along the cell, y up, z toward the viewer.
  // x is mirrored for the charging side.
  const S = 0.766, C = 0.643; // the side ports rise at 40 degrees
  const apart = (name) => {
    const side = name === 'specimen' ? 0 : name === 'purger' ? -1 : name.startsWith('charge') ? -1 : 1;
    const out = 62; // each jar slides away from the specimen
    const front = side > 0 ? 1 : -1; // the detection half is the charging half turned round
    if (name === 'specimen') return [0, 0, 0];
    if (name.endsWith('gasket')) return [side * 22, 0, 0];
    if (name.endsWith('plate')) return [side * 40, -62, 0];
    if (name.endsWith('screw')) return [side * 18, -62, -front * 34];
    if (name.endsWith('nut')) return [side * 34, -62, -front * 34 * -1];
    if (name.endsWith('cap')) return [side * out, 26, 0];
    if (name.endsWith('septum')) return [side * out, 52, 0];
    if (name.endsWith('plug')) return [side * out, 72, 0];
    if (name.endsWith('counter')) return [side * out, 98, 0];
    if (name === 'purger') return [-out - 52 * S, 52 * C, 0];
    if (name === 'reference' || name === 'reference_head') return [out, 70 * C, 70 * S];
    if (name === 'reference_stop') return [out, 26 * C, 26 * S];
    if (name === 'charge_stop_front' || name === 'charge_stop_rear') {
      return [-out, 26 * C, (name.endsWith('front') ? 1 : -1) * 26 * S];
    }
    if (name === 'detect_stop_front') return [out, 26 * C, -26 * S];
    if (name === 'detect_stop_back') return [out + 26 * S, 26 * C, 0];
    return [side * out, 0, 0];
  };

  const start = async () => {
    const T = await import('./vendor/three-cell.min.js');
    const stage = root.querySelector('.cell3d-stage');
    const tip = root.querySelector('.cell3d-tip');
    const card = root.querySelector('.cell3d-card');
    const buttons = [...root.querySelectorAll('.cell3d-parts button')];
    const calm = matchMedia('(prefers-reduced-motion: reduce)');

    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    const gltf = await new T.GLTFLoader().loadAsync(root.dataset.model);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.toneMapping = T.NeutralToneMapping;
    const canvas = renderer.domElement;

    const scene = new T.Scene();
    const pmrem = new T.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new T.RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.55;
    pmrem.dispose();
    const key = new T.DirectionalLight('#ffffff', 1.5);
    key.position.set(120, 260, 200);
    scene.add(key);

    /* ---- Model ---- */
    const pieces = new Map();
    const owner = new Map();
    Object.entries(PARTS).forEach(([id, names]) => names.forEach((n) => owner.set(n, id)));
    gltf.scene.updateMatrixWorld(true);
    [...gltf.scene.children].forEach((mesh) => {
      const [, color, metalness, roughness, opacity] = LOOKS.find(([test]) => test.test(mesh.name));
      const clear = opacity < 1;
      const material = new T.MeshStandardMaterial({ color, metalness, roughness, opacity, transparent: clear, depthWrite: !clear });
      if (GLASS.test(mesh.name) || mesh.name === 'purger') {
        // Glass is nearly clear face-on and brightens at its edges, which is what makes it readable
        material.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',
            'diffuseColor.a = mix(diffuseColor.a, 0.85, pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.6));\n#include <opaque_fragment>');
        };
      }
      mesh.material = material;
      mesh.renderOrder = GLASS.test(mesh.name) ? 3 : LIQUID.test(mesh.name) ? 2 : clear ? 4 : 0;
      pieces.set(mesh.name, { mesh, material, opacity, color: material.color.clone(), home: mesh.position.clone(), away: new T.Vector3(...apart(mesh.name)) });
    });
    scene.add(gltf.scene);

    /* ---- Camera ---- */
    const camera = new T.PerspectiveCamera(28, 1.6, 10, 4000);
    const controls = new T.OrbitControls(camera, canvas);
    controls.enablePan = false;
    controls.enableDamping = !calm.matches;
    controls.dampingFactor = 0.12;
    controls.maxPolarAngle = Math.PI * 0.62;
    canvas.style.touchAction = 'pan-y'; // a vertical swipe still scrolls the page
    const VIEW = new T.Vector3(-0.42, 0.42, 1).normalize();
    let spread = 0; // 0 together, 1 apart
    const fit = (k) => {
      // Distance that shows the whole cell at this shape of stage
      const half = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
      const wide = 158 + 88 * k;
      const tall = 88 + 62 * k;
      return Math.max(wide / (half * camera.aspect), tall / half) + 40;
    };
    const aim = (k) => new T.Vector3(-14 - 12 * k, 56 + 14 * k, 0);
    const limits = () => {
      controls.minDistance = 160;
      controls.maxDistance = fit(1) * 1.25;
    };
    const home = () => {
      controls.target.copy(aim(spread));
      camera.position.copy(controls.target).addScaledVector(VIEW, fit(spread));
      controls.update();
    };

    /* ---- Drawing: only when something changed ---- */
    let queued = false;
    let move = null;
    const pose = () => pieces.forEach((p) => p.mesh.position.copy(p.home).addScaledVector(p.away, spread));
    const draw = (now) => {
      queued = false;
      let more = false;
      if (move) {
        const t = Math.min(1, (now - move.t0) / move.ms);
        const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        const before = fit(spread);
        spread = move.from + (move.to - move.from) * e;
        pose();
        // Keep the reader's angle and zoom, and make room as the pieces spread
        const dir = camera.position.clone().sub(controls.target);
        controls.target.copy(aim(spread));
        camera.position.copy(controls.target).add(dir.multiplyScalar(fit(spread) / before));
        more = t < 1;
        if (!more) move = null;
      }
      if (controls.update()) more = true;
      renderer.render(scene, camera);
      if (more) wake();
    };
    const wake = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
    controls.addEventListener('change', wake);
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = stage;
      if (!w || !h) return;
      const before = fit(spread);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      limits();
      const dir = camera.position.clone().sub(controls.target);
      camera.position.copy(controls.target).add(dir.multiplyScalar(fit(spread) / before));
      wake();
    };

    /* ---- Highlight and part card ---- */
    let picked = null;
    let hovered = null;
    let lit;
    const text = new Map(buttons.map((b) => [b.dataset.part, { name: b.textContent.trim(), about: b.nextElementSibling.innerHTML }]));
    const fill = (el, id) => { el.innerHTML = '<strong></strong><p></p>'; el.firstChild.textContent = text.get(id).name; el.lastChild.innerHTML = text.get(id).about; };
    const intro = card.innerHTML;
    const ACCENT = new T.Color('#13b5ea');
    const light = () => {
      const id = hovered || picked;
      if (id === lit) return;
      lit = id;
      const on = new Set(id ? PARTS[id] : []);
      pieces.forEach((p, name) => {
        const hot = on.has(name);
        p.material.color.copy(p.color);
        if (hot) p.material.color.lerp(ACCENT, 0.75);
        p.material.emissive.set(hot ? '#13b5ea' : '#000000');
        p.material.emissiveIntensity = 0.45;
        p.material.opacity = hot && p.opacity < 1 ? Math.min(1, p.opacity + 0.25) : p.opacity;
      });
      wake();
    };
    const pick = (id) => {
      picked = id && id !== picked ? id : null;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.part === picked)));
      if (picked) fill(card, picked); else card.innerHTML = intro;
      light();
    };

    const ray = new T.Raycaster();
    const at = new T.Vector2();
    const meshes = [...pieces.values()].map((p) => p.mesh);
    // Thin and small parts also answer to a pointer a few pixels away, unless another solid part hides them
    const slim = meshes.filter((m) => /^specimen$|_(gasket|counter|plug)$/.test(m.name));
    const solid = meshes.filter((m) => !GLASS.test(m.name) && !LIQUID.test(m.name) && !/_stop/.test(m.name));
    const cast = (event, dx, dy) => {
      const box = canvas.getBoundingClientRect();
      at.set(((event.clientX + dx - box.left) / box.width) * 2 - 1, 1 - ((event.clientY + dy - box.top) / box.height) * 2);
      ray.setFromCamera(at, camera);
    };
    const near = (event) => {
      const reach = event.pointerType === 'mouse' ? 5 : 11;
      for (const [x, y] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) {
        cast(event, x * reach, y * reach);
        if (!ray.intersectObjects(slim, false).length) continue;
        const name = ray.intersectObjects(solid, false)[0].object.name;
        if (slim.some((m) => m.name === name)) return owner.get(name);
      }
      return null;
    };
    const partAt = (event) => {
      const small = near(event);
      if (small) return small;
      cast(event, 0, 0);
      const hits = ray.intersectObjects(meshes, false).map((h) => h.object.name);
      if (!hits.length) return null;
      const first = hits[0];
      if (!GLASS.test(first) && !LIQUID.test(first)) return owner.get(first);
      // Through the glass: an electrode or purger inside this jar wins, then its solution, then the glass itself
      const jar = first.startsWith('charge') ? 'charge' : 'detect';
      const inside = jar === 'charge' ? ['charge_counter', 'purger'] : ['detect_counter', 'reference', 'reference_head'];
      const found = hits.find((n) => inside.includes(n)) || hits.find((n) => n === `${jar}_solution`);
      return owner.get(found || first);
    };
    // The note sits along the top of the stage, clear of the cell, and drops to the bottom when the pointer is up there
    const placeTip = (event) => {
      const y = event.clientY - stage.getBoundingClientRect().top;
      tip.classList.toggle('is-low', y < tip.offsetHeight + 24);
    };
    const leave = () => {
      hovered = null;
      tip.hidden = true;
      canvas.classList.remove('is-over-part');
      light();
    };
    let down = null;
    canvas.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse') return;
      if (event.buttons) { tip.hidden = true; return; }
      const id = partAt(event);
      if (!id) { leave(); return; }
      if (id !== hovered || tip.hidden) fill(tip, id);
      hovered = id;
      tip.hidden = false;
      canvas.classList.add('is-over-part');
      placeTip(event);
      light();
    });
    canvas.addEventListener('pointerleave', leave);
    canvas.addEventListener('pointerdown', (event) => { down = event.isPrimary ? [event.clientX, event.clientY] : null; });
    canvas.addEventListener('pointerup', (event) => {
      if (!down || Math.hypot(event.clientX - down[0], event.clientY - down[1]) > 6) return;
      const id = partAt(event);
      if (id !== picked) pick(id);
    });
    buttons.forEach((b) => {
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => pick(b.dataset.part));
      b.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') { hovered = b.dataset.part; light(); } });
      b.addEventListener('pointerleave', () => { hovered = null; light(); });
    });

    /* ---- Tools ---- */
    const zoom = (by) => {
      const dir = camera.position.clone().sub(controls.target);
      const d = T.MathUtils.clamp(dir.length() * by, controls.minDistance, controls.maxDistance);
      camera.position.copy(controls.target).add(dir.setLength(d));
      wake();
    };
    const turn = (theta, phi) => {
      const s = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      s.theta += theta;
      s.phi = T.MathUtils.clamp(s.phi + phi, 0.05, controls.maxPolarAngle);
      camera.position.copy(controls.target).add(new T.Vector3().setFromSpherical(s));
      wake();
    };
    const tool = (name) => root.querySelector(`[data-tool="${name}"]`);
    tool('apart').addEventListener('click', (event) => {
      const to = event.currentTarget.getAttribute('aria-pressed') === 'true' ? 0 : 1;
      event.currentTarget.setAttribute('aria-pressed', String(to === 1));
      move = { from: spread, to, t0: performance.now(), ms: calm.matches ? 1 : 900 };
      wake();
    });
    tool('in').addEventListener('click', () => zoom(0.8));
    tool('out').addEventListener('click', () => zoom(1.25));
    tool('reset').addEventListener('click', () => {
      move = null;
      spread = 0;
      tool('apart').setAttribute('aria-pressed', 'false');
      pose();
      home();
      pick(null);
      wake();
    });
    canvas.addEventListener('keydown', (event) => {
      const keys = {
        ArrowLeft: () => turn(-0.18, 0), ArrowRight: () => turn(0.18, 0),
        ArrowUp: () => turn(0, -0.12), ArrowDown: () => turn(0, 0.12),
        '+': () => zoom(0.85), '=': () => zoom(0.85), '-': () => zoom(1.18)
      };
      if (!keys[event.key] || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      keys[event.key]();
    });
    // The wheel scrolls the page. Ctrl or Cmd + wheel, and a trackpad pinch, zoom the model.
    stage.addEventListener('wheel', (event) => {
      if (!event.ctrlKey && !event.metaKey) event.stopImmediatePropagation();
    }, { capture: true });

    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', '3D model of the dual cell. Arrow keys turn it, plus and minus zoom. Each part is described in the list that follows.');
    stage.prepend(canvas);
    root.classList.add('is-live');
    resize();
    home();
    new ResizeObserver(resize).observe(stage);
    canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); });
    canvas.addEventListener('webglcontextrestored', wake);
  };

  const watch = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    watch.disconnect();
    start().catch((error) => { console.warn('3D cell unavailable, showing the still picture.', error); });
  }, { rootMargin: '600px 0px' });
  watch.observe(root);
})();
