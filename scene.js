/* =========================================================
   LUXSYR SPA — procedural 3D still life
   • every mesh is generated in code (no model or image files)
   • GPU instancing for lotus petals, leaves, pearls, knurling, dust
   • raymarched volumetric light shafts + slope shading + contact AO
   • shader-driven GPU particles + procedural falling leaves
   • PMREM studio environment for image-based lighting
   • real-time PCF soft shadow map from a warm key light
   ========================================================= */
(function(){
  'use strict';

  const canvas = document.getElementById('gl');
  const stage = document.getElementById('stage');
  const loadingEl = document.getElementById('stageLoading');
  const fallbackEl = document.getElementById('stageFallback');
  if (!canvas || !stage) return;

  function showFallback(message){
    if (loadingEl) loadingEl.style.display = 'none';
    if (fallbackEl){
      fallbackEl.hidden = false;
      if (message) fallbackEl.querySelector('p').textContent = message;
    }
    canvas.style.display = 'none';
  }

  if (typeof THREE === 'undefined'){
    showFallback('The 3D library did not load. The full ritual menu is below.');
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance'});
  } catch (err) {
    showFallback('The 3D still life needs WebGL. The full ritual menu is below.');
    return;
  }

  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSmallScreen = window.innerWidth < 720;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmallScreen ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4);

  /* deterministic random so the composition is the same on every visit */
  let seed = 20261231;
  function rnd(){
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function rr(a, b){ return a + (b - a) * rnd(); }
  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }
  function srgb(hex){ return new THREE.Color(hex).convertSRGBToLinear(); }

  if (THREE.ColorManagement && 'legacyMode' in THREE.ColorManagement) {
    // r128 keeps colours in the classic workflow; convertSRGBToLinear above is explicit.
  }

  /* =======================================================
     LIGHTS + PMREM IMAGE-BASED LIGHTING
     ======================================================= */
  const keyLight = new THREE.DirectionalLight(0xffe3ca, 1.72);
  keyLight.position.set(-4.2, 6.4, 4.2);
  keyLight.target.position.set(0.1, 1.05, 0);
  keyLight.castShadow = true;
  const shadowSize = window.innerWidth < 720 ? 1024 : 2048;
  keyLight.shadow.mapSize.set(shadowSize, shadowSize);
  keyLight.shadow.camera.left = -3.5;
  keyLight.shadow.camera.right = 3.5;
  keyLight.shadow.camera.top = 3.7;
  keyLight.shadow.camera.bottom = -3.1;
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 18;
  keyLight.shadow.bias = -0.00035;
  keyLight.shadow.normalBias = 0.024;
  scene.add(keyLight, keyLight.target);

  const fillLight = new THREE.DirectionalLight(0xff8eb5, 0.46);
  fillLight.position.set(4.6, 2.4, 3.4);
  fillLight.target.position.set(0.2, 1.2, 0);
  scene.add(fillLight, fillLight.target);

  const rimLight = new THREE.DirectionalLight(0xffd2a0, 0.95);
  rimLight.position.set(-1.2, 3.8, -5.2);
  rimLight.target.position.set(0.2, 1.4, 0);
  scene.add(rimLight, rimLight.target);

  const roseGlow = new THREE.PointLight(0xff4f8e, 0.62, 8, 2);
  roseGlow.position.set(2.3, 1.6, 1.2);
  scene.add(roseGlow);

  scene.add(new THREE.HemisphereLight(0xffe6d4, 0x2a0a1c, 0.16));

  /* Build a tiny studio in a separate scene and bake it into a PMREM env map.
     Softboxes use HDR-ish colour values so glossy glass and gold get crisp highlights. */
  function buildStudioEnvironment(){
    const env = new THREE.Scene();

    // gradient dome: deep wine below, warm blush above
    const domeGeo = new THREE.SphereGeometry(28, 40, 28);
    const pos = domeGeo.attributes.position;
    const colors = [];
    const cBot = srgb('#0d0308');
    const cMid = srgb('#4b1a31');
    const cTop = srgb('#e9c8a8');
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++){
      const t = clamp((pos.getY(i) / 28 + 1) / 2, 0, 1); // 0 bottom → 1 top
      if (t < 0.52) tmp.copy(cBot).lerp(cMid, t / 0.52);
      else tmp.copy(cMid).lerp(cTop, (t - 0.52) / 0.48);
      colors.push(tmp.r, tmp.g, tmp.b);
    }
    domeGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const dome = new THREE.Mesh(domeGeo, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.BackSide}));
    env.add(dome);

    function softbox(w, h, x, y, z, r, g, b, tx, ty, tz){
      const mat = new THREE.MeshBasicMaterial({side: THREE.DoubleSide});
      mat.color.setRGB(r, g, b);
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.position.set(x, y, z);
      mesh.lookAt(tx, ty, tz);
      env.add(mesh);
    }
    // warm overhead key
    softbox(7.5, 5.2, -0.5, 7.5, 2.2, 2.55, 2.26, 1.94, 0.4, 0.8, 0);
    // tall champagne strip on the left
    softbox(1.15, 7.4, -6.4, 2.6, 3.4, 2.35, 1.75, 1.12, 0, 1.3, 0);
    // crisp narrow highlight for glass
    softbox(0.42, 5.6, -2.8, 3.4, 5.4, 4.1, 3.75, 3.2, 0.3, 1.3, 0.2);
    // rose-gold wall on the right
    softbox(2.4, 6.4, 6.5, 2.2, 1.8, 2.25, 0.62, 0.98, 0, 1.2, 0);
    // warm rim from behind
    softbox(6.4, 1.5, 0.2, 3.7, -7.5, 2.6, 2.02, 1.3, 0.2, 1.5, 0);
    // low blush bounce in front
    softbox(4.6, 1.1, 0.5, 0.5, 7.4, 0.66, 0.4, 0.44, 0.2, 1.2, 0);
    // tiny gold accent high right
    softbox(1.1, 2.2, 4.2, 5.2, 4.2, 2.4, 1.6, 0.85, 0.4, 1.4, 0);

    const pmrem = new THREE.PMREMGenerator(renderer);
    if (pmrem.compileCubemapShader) pmrem.compileCubemapShader();
    const target = pmrem.fromScene(env, 0.035, 0.1, 100);
    scene.environment = target.texture;
    pmrem.dispose();
    env.traverse(function(o){
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    return target;
  }
  buildStudioEnvironment();

  /* =======================================================
     PROCEDURAL TEXTURES (canvas generated, no external images)
     ======================================================= */
  function makeMarbleTexture(){
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = 512;
    const x = cv.getContext('2d');
    const g = x.createLinearGradient(0, 0, 1024, 512);
    g.addColorStop(0, '#f0e4d4');
    g.addColorStop(0.36, '#e8d8c4');
    g.addColorStop(0.68, '#f4eadd');
    g.addColorStop(1, '#e6d5c2');
    x.fillStyle = g; x.fillRect(0, 0, 1024, 512);

    // soft cloudy mineral tones
    for (let i = 0; i < 28; i++){
      const cx = rr(0, 1024), cy = rr(0, 512), r = rr(70, 230);
      const rg = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      const col = rnd() > 0.5 ? '126,95,86' : '255,250,242';
      rg.addColorStop(0, 'rgba(' + col + ',' + rr(0.05, 0.13).toFixed(2) + ')');
      rg.addColorStop(1, 'rgba(' + col + ',0)');
      x.fillStyle = rg; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
    }
    // flowing veins
    function vein(colour, width, alpha, count, wobble){
      for (let i = 0; i < count; i++){
        x.strokeStyle = 'rgba(' + colour + ',' + (alpha * rr(0.5, 1)).toFixed(3) + ')';
        x.lineWidth = width * rr(0.45, 1.4);
        x.lineCap = 'round';
        let px = rr(-80, 1024), py = rr(0, 512);
        x.beginPath(); x.moveTo(px, py);
        for (let s = 0; s < 4; s++){
          const nx = px + rr(160, 300), ny = py + rr(-wobble, wobble);
          x.bezierCurveTo(px + rr(50, 120), py + rr(-wobble, wobble), nx - rr(40, 110), ny + rr(-wobble, wobble), nx, ny);
          px = nx; py = ny;
        }
        x.stroke();
      }
    }
    vein('128,96,90', 2.2, 0.20, 9, 155);
    vein('163,124,96', 1.3, 0.2, 8, 120);
    vein('255,250,243', 2.6, 0.3, 6, 180);
    vein('95,60,72', 0.9, 0.13, 5, 140);

    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(2, 1);
    tex.anisotropy = maxAniso;
    return tex;
  }

  function spacedText(ctx, text, cx, y, spacing){
    const chars = Array.from(text);
    let total = 0;
    const widths = chars.map(function(ch){
      const w = ctx.measureText(ch).width;
      total += w + spacing;
      return w;
    });
    total -= spacing;
    let x = cx - total / 2;
    ctx.textAlign = 'left';
    chars.forEach(function(ch, i){
      ctx.fillText(ch, x, y);
      x += widths[i] + spacing;
    });
  }

  function makeLabelTexture(){
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = 864;
    const x = cv.getContext('2d');

    const bg = x.createLinearGradient(0, 0, 1024, 864);
    bg.addColorStop(0, '#f8f0e4');
    bg.addColorStop(0.5, '#f2e7d8');
    bg.addColorStop(1, '#ebdcca');
    x.fillStyle = bg; x.fillRect(0, 0, 1024, 864);

    // faint grain on the paper label
    for (let i = 0; i < 900; i++){
      x.fillStyle = 'rgba(' + (rnd() > 0.5 ? '255,252,246' : '130,100,80') + ',' + rr(0.02, 0.08).toFixed(2) + ')';
      x.fillRect(rr(0, 1024), rr(0, 864), rr(1, 3), rr(1, 2));
    }

    // double gold frame
    x.strokeStyle = 'rgba(160,122,72,.8)'; x.lineWidth = 3;
    x.strokeRect(38, 38, 948, 788);
    x.strokeStyle = 'rgba(160,122,72,.36)'; x.lineWidth = 1.5;
    x.strokeRect(52, 52, 920, 760);

    // corner diamonds
    [[38, 38], [986, 38], [38, 826], [986, 826]].forEach(function(p){
      x.save(); x.translate(p[0], p[1]); x.rotate(Math.PI / 4);
      x.fillStyle = '#b18a55'; x.fillRect(-7, -7, 14, 14);
      x.strokeStyle = 'rgba(160,122,72,.7)'; x.lineWidth = 2; x.strokeRect(-13, -13, 26, 26);
      x.restore();
    });

    x.textBaseline = 'middle';
    x.fillStyle = '#93703f';
    x.font = '500 24px Jost, "Century Gothic", Arial, sans-serif';
    spacedText(x, 'JOHOR BAHRU  ·  EST. SERENITY', 512, 148, 7);

    // wordmark
    x.fillStyle = '#46102b';
    x.font = '500 190px "Cormorant Garamond", Georgia, serif';
    spacedText(x, 'LUXSYR', 512, 366, 10);

    // rose flourish under the wordmark
    x.strokeStyle = 'rgba(160,122,72,.62)'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(352, 486); x.lineTo(472, 486); x.stroke();
    x.beginPath(); x.moveTo(552, 486); x.lineTo(672, 486); x.stroke();
    x.save(); x.translate(512, 486); x.rotate(Math.PI / 4);
    x.fillStyle = '#b8487a'; x.fillRect(-8, -8, 16, 16);
    x.strokeStyle = 'rgba(160,122,72,.7)'; x.strokeRect(-14, -14, 28, 28);
    x.restore();

    x.fillStyle = '#9a7847';
    x.font = 'italic 400 46px "Cormorant Garamond", Georgia, serif';
    x.textAlign = 'center';
    x.fillText('N° 01', 512, 566);

    x.fillStyle = '#4c0d2c';
    x.font = '600 36px Jost, "Century Gothic", Arial, sans-serif';
    spacedText(x, 'SIGNATURE ELIXIR', 512, 654, 10);

    x.fillStyle = '#8b6a3d';
    x.font = '400 22px Jost, "Century Gothic", Arial, sans-serif';
    spacedText(x, 'FACIAL  ·  BODY  ·  RITUAL', 512, 742, 7);

    const tex = new THREE.CanvasTexture(cv);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = maxAniso;
    return tex;
  }

  /* =======================================================
     SHARED MATERIALS
     ======================================================= */
  const marbleTex = makeMarbleTexture();
  const goldMat = new THREE.MeshStandardMaterial({color: srgb('#d2a765'), metalness: 1.0, roughness: 0.2, envMapIntensity: 1.4});
  const goldSoftMat = new THREE.MeshStandardMaterial({color: srgb('#b98c4f'), metalness: 1.0, roughness: 0.32, envMapIntensity: 1.2});
  const roseGoldMat = new THREE.MeshStandardMaterial({color: srgb('#dfa094'), metalness: 1.0, roughness: 0.24, envMapIntensity: 1.3});
  const marbleMat = new THREE.MeshPhysicalMaterial({map: marbleTex, color: 0xffffff, roughness: 0.36, metalness: 0.0, clearcoat: 0.6, clearcoatRoughness: 0.26, envMapIntensity: 0.5});
  const marbleTopMat = marbleMat.clone();
  marbleTopMat.roughness = 0.28;
  marbleTopMat.clearcoat = 0.9;
  marbleTopMat.clearcoatRoughness = 0.15;
  marbleTopMat.envMapIntensity = 0.6;
  const poolMat = new THREE.MeshPhysicalMaterial({color: srgb('#1a0712'), roughness: 0.13, metalness: 0.62, clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 0.9});

  // Slope shading: surfaces are shaded by how steeply they face upward.
  // Upward faces read lighter; vertical walls and steep edges fall into shade.
  function applySlopeShading(mat, dark, light){
    mat.onBeforeCompile = function(shader){
      shader.uniforms.uSlopeDark = {value: dark};
      shader.uniforms.uSlopeLight = {value: light};
      shader.fragmentShader = 'uniform float uSlopeDark;\nuniform float uSlopeLight;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\n' +
        'vec3 slopeUp = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);\n' +
        'float slopeK = smoothstep(0.05, 0.92, clamp(dot(normal, slopeUp), 0.0, 1.0));\n' +
        'diffuseColor.rgb *= mix(uSlopeDark, uSlopeLight, slopeK);'
      );
    };
    mat.customProgramCacheKey = function(){ return 'slope-' + dark.toFixed(2) + '-' + light.toFixed(2); };
    mat.needsUpdate = true;
  }
  applySlopeShading(marbleMat, 0.74, 1.06);
  applySlopeShading(marbleTopMat, 0.78, 1.05);
  applySlopeShading(poolMat, 0.68, 1.12);
  applySlopeShading(goldSoftMat, 0.78, 1.08);

  /* =======================================================
     GEOMETRY HELPERS
     ======================================================= */
  // A parametric blade: flat base, pointed tip, cupped sides and a curling tip.
  // Built along local +Z, base at the origin, length 1.0.
  function makeBladeGeometry(halfWidth, length, curl, cup, droop){
    const segU = 18, segV = 10;
    const positions = [], indices = [], uvs = [];
    for (let i = 0; i <= segU; i++){
      const u = i / segU;
      const shape = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 0.82) * (1 - 0.1 * u);
      const width = halfWidth * shape;
      for (let j = 0; j <= segV; j++){
        const v = (j / segV) * 2 - 1;
        const x = width * v;
        const z = length * u;
        let y = curl * Math.pow(u, 2.1) + cup * v * v * Math.sin(Math.PI * u);
        y += (droop || 0) * Math.pow(u, 2.5);
        positions.push(x, y, z);
        uvs.push((v + 1) / 2, u);
      }
    }
    for (let i = 0; i < segU; i++){
      for (let j = 0; j < segV; j++){
        const a = i * (segV + 1) + j;
        const b = (i + 1) * (segV + 1) + j;
        const c = i * (segV + 1) + j + 1;
        const d = (i + 1) * (segV + 1) + j + 1;
        indices.push(a, b, c, c, b, d);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  /* =======================================================
     STAGE: pool, marble plinth, gold trims, instanced studs
     ======================================================= */
  const root = new THREE.Group();
  scene.add(root);

  const PLINTH_TOP = 0.42;

  // glossy dark pool base
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(2.36, 2.46, 0.14, 96), poolMat);
  pool.position.y = -0.07;
  pool.receiveShadow = true;
  root.add(pool);

  // thin inlaid rings on the pool surface
  const ringMat = new THREE.MeshStandardMaterial({color: srgb('#d2a765'), metalness: 1.0, roughness: 0.26, envMapIntensity: 1.25});
  [2.17, 2.29].forEach(function(radius, i){
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, i === 0 ? 0.007 : 0.004, 8, 160), i === 0 ? ringMat : roseGoldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.003;
    root.add(ring);
  });

  // stepped gold base
  const step = new THREE.Mesh(new THREE.CylinderGeometry(1.98, 2.03, 0.065, 96), goldSoftMat);
  step.position.y = 0.0325;
  step.castShadow = true; step.receiveShadow = true;
  root.add(step);

  // cream marble drum
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.80, 1.85, 0.36, 96, 1, false), [marbleMat, marbleTopMat, marbleMat]);
  plinth.position.y = 0.24;
  plinth.castShadow = true; plinth.receiveShadow = true;
  root.add(plinth);

  // gold rim trims
  const topTrim = new THREE.Mesh(new THREE.TorusGeometry(1.805, 0.014, 12, 160), goldMat);
  topTrim.rotation.x = Math.PI / 2;
  topTrim.position.y = PLINTH_TOP - 0.004;
  topTrim.castShadow = true;
  root.add(topTrim);
  const lowTrim = new THREE.Mesh(new THREE.TorusGeometry(1.846, 0.011, 10, 160), goldMat);
  lowTrim.rotation.x = Math.PI / 2;
  lowTrim.position.y = 0.072;
  root.add(lowTrim);

  // GPU instancing: gold studs around the plinth's gold step
  (function addPlinthStuds(){
    const count = 96;
    const geo = new THREE.SphereGeometry(0.016, 10, 8);
    const mesh = new THREE.InstancedMesh(geo, goldMat, count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++){
      const a = (i / count) * Math.PI * 2;
      dummy.position.set(Math.sin(a) * 2.035, 0.044, Math.cos(a) * 2.035);
      dummy.scale.set(1, 0.6, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    root.add(mesh);
  })();

  /* =======================================================
     HERO BOTTLE — lathed liquid + outer glass + paper label + gold cap
     ======================================================= */
  const bottleGroup = new THREE.Group();
  bottleGroup.position.set(-0.34, PLINTH_TOP, 0.22);
  bottleGroup.scale.setScalar(0.86);
  root.add(bottleGroup);

  const liquidMat = new THREE.MeshPhysicalMaterial({
    color: srgb('#73153e'), emissive: srgb('#2e0517'), emissiveIntensity: 0.5, roughness: 0.16, metalness: 0.06,
    clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.05
  });
  const liquidProfile = [
    new THREE.Vector2(0.001, 0.035), new THREE.Vector2(0.365, 0.035), new THREE.Vector2(0.44, 0.085),
    new THREE.Vector2(0.452, 0.17), new THREE.Vector2(0.452, 1.01), new THREE.Vector2(0.425, 1.11),
    new THREE.Vector2(0.33, 1.22), new THREE.Vector2(0.20, 1.29), new THREE.Vector2(0.001, 1.30)
  ];
  const liquid = new THREE.Mesh(new THREE.LatheGeometry(liquidProfile, 72), liquidMat);
  liquid.castShadow = true;
  bottleGroup.add(liquid);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: srgb('#ffd9e4'), roughness: 0.035, metalness: 0.0, clearcoat: 1.0, clearcoatRoughness: 0.025,
    envMapIntensity: 2.5, transparent: true, opacity: 0.22, depthWrite: false
  });
  const glassProfile = [
    new THREE.Vector2(0.001, 0.0), new THREE.Vector2(0.40, 0.0), new THREE.Vector2(0.475, 0.035),
    new THREE.Vector2(0.505, 0.105), new THREE.Vector2(0.505, 1.055), new THREE.Vector2(0.485, 1.165),
    new THREE.Vector2(0.405, 1.305), new THREE.Vector2(0.285, 1.405), new THREE.Vector2(0.185, 1.475),
    new THREE.Vector2(0.158, 1.56), new THREE.Vector2(0.158, 1.84)
  ];
  const glass = new THREE.Mesh(new THREE.LatheGeometry(glassProfile, 72), glassMat);
  glass.renderOrder = 3;
  bottleGroup.add(glass);

  // glass base ring + label
  const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.503, 0.012, 10, 100), goldMat);
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.075;
  bottleGroup.add(baseRing);

  const labelTex = makeLabelTexture();
  const labelMat = new THREE.MeshStandardMaterial({map: labelTex, color: 0xffffff, roughness: 0.68, metalness: 0.0, envMapIntensity: 0.38});
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.531, 0.531, 0.58, 40, 1, true, -0.66, 1.32), labelMat);
  label.position.y = 0.70;
  label.castShadow = false; label.receiveShadow = false;
  label.renderOrder = 2;
  bottleGroup.add(label);

  // neck collar
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.196, 0.19, 0.11, 40), goldMat);
  collar.position.y = 1.87;
  collar.castShadow = true;
  bottleGroup.add(collar);

  // sculpted gold cap
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.222, 0.228, 0.25, 48), goldSoftMat);
  cap.position.y = 2.045;
  cap.castShadow = true;
  bottleGroup.add(cap);
  const capRim = new THREE.Mesh(new THREE.TorusGeometry(0.214, 0.022, 14, 64), goldMat);
  capRim.rotation.x = Math.PI / 2;
  capRim.position.y = 2.172;
  capRim.castShadow = true;
  bottleGroup.add(capRim);
  const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.204, 40, 20), goldMat);
  capDome.scale.set(1, 0.3, 1);
  capDome.position.y = 2.19;
  capDome.castShadow = true;
  bottleGroup.add(capDome);

  // GPU instancing: fine knurling around the cap
  (function addCapKnurling(){
    const count = 36;
    const geo = new THREE.BoxGeometry(0.014, 0.185, 0.016);
    const mat = new THREE.MeshStandardMaterial({color: srgb('#d9b273'), metalness: 1.0, roughness: 0.24, envMapIntensity: 1.35});
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++){
      const a = (i / count) * Math.PI * 2;
      dummy.position.set(Math.sin(a) * 0.228, 2.045, Math.cos(a) * 0.228);
      dummy.rotation.set(0, a, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = false;
    mesh.frustumCulled = false;
    bottleGroup.add(mesh);
  })();

  /* =======================================================
     HALO — two slim brushed gold rings behind the bottle
     ======================================================= */
  const haloGroup = new THREE.Group();
  haloGroup.position.set(0.16, 1.67, -0.74);
  haloGroup.rotation.y = -0.16;
  root.add(haloGroup);
  const haloBaseY = haloGroup.position.y;

  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.021, 18, 180), goldMat);
  halo.castShadow = true;
  haloGroup.add(halo);
  const haloThin = new THREE.Mesh(new THREE.TorusGeometry(1.295, 0.006, 10, 180), roseGoldMat);
  haloGroup.add(haloThin);

  /* =======================================================
     PROCEDURAL LOTUS — GPU-instanced petals, leaves + pearls
     ======================================================= */
  const flowerGroup = new THREE.Group();
  const flowerBasePos = new THREE.Vector3(0.69, PLINTH_TOP + 0.006, -0.10);
  flowerGroup.position.copy(flowerBasePos);
  flowerGroup.scale.setScalar(0.86);
  flowerGroup.rotation.set(0.10, -0.52, -0.10, 'YXZ');
  const flowerBaseRotZ = flowerGroup.rotation.z;
  root.add(flowerGroup);

  const petalGeo = makeBladeGeometry(0.36, 1.0, 0.25, 0.13, 0.02);
  const petalMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.36, metalness: 0.0, clearcoat: 0.78, clearcoatRoughness: 0.2,
    envMapIntensity: 0.72, side: THREE.DoubleSide
  });

  const PETAL_RINGS = [
    {count: 11, elev: 0.24, len: 1.32, wid: 1.06, r0: 0.07, y0: 0.015, tone: ['#f6e8d9', '#eed9ce', '#ebcfc8', '#f2dfd2']},
    {count: 10, elev: 0.53, len: 1.12, wid: 1.00, r0: 0.055, y0: 0.035, tone: ['#efc7ce', '#e7b1c0', '#f2d3d7', '#de9cb1']},
    {count: 8,  elev: 0.82, len: 0.93, wid: 0.92, r0: 0.04, y0: 0.055, tone: ['#d9809f', '#c9668b', '#df93ac', '#b8517a']},
    {count: 6,  elev: 1.08, len: 0.73, wid: 0.82, r0: 0.03, y0: 0.075, tone: ['#a8315f', '#8a204d', '#b74874', '#7a1942']},
    {count: 5,  elev: 1.30, len: 0.55, wid: 0.72, r0: 0.02, y0: 0.09, tone: ['#6d133a', '#530d2b', '#7f1d49', '#5e0f31']}
  ];
  const totalPetals = PETAL_RINGS.reduce(function(s, r){ return s + r.count; }, 0);
  const petals = new THREE.InstancedMesh(petalGeo, petalMat, totalPetals);
  const dummy = new THREE.Object3D();
  const petalPalette = [];
  let pi = 0;
  PETAL_RINGS.forEach(function(ring, ri){
    const twist = ri * 0.37 + rr(-0.1, 0.1);
    for (let i = 0; i < ring.count; i++){
      const angle = (i / ring.count) * Math.PI * 2 + twist + rr(-0.055, 0.055);
      const elev = ring.elev + rr(-0.055, 0.07);
      const len = ring.len * rr(0.95, 1.06);
      const wid = ring.wid * rr(0.93, 1.07);
      dummy.position.set(Math.sin(angle) * ring.r0, ring.y0 + rr(-0.012, 0.012), Math.cos(angle) * ring.r0);
      dummy.rotation.order = 'YXZ';
      dummy.rotation.set(-elev, angle, rr(-0.08, 0.08));
      dummy.scale.set(wid, 1, len);
      dummy.updateMatrix();
      petals.setMatrixAt(pi, dummy.matrix);
      const hex = ring.tone[Math.floor(rr(0, ring.tone.length - 0.001))];
      const col = srgb(hex);
      petals.setColorAt(pi, col);
      petalPalette.push(hex);
      pi++;
    }
  });
  petals.instanceMatrix.needsUpdate = true;
  if (petals.instanceColor) petals.instanceColor.needsUpdate = true;
  petals.castShadow = true;
  petals.receiveShadow = true;
  petals.frustumCulled = false;
  flowerGroup.add(petals);

  // golden seed-pearl cluster in the heart of the lotus (instanced spheres)
  (function addLotusHeart(){
    const count = 26;
    const geo = new THREE.SphereGeometry(0.032, 12, 10);
    const mat = new THREE.MeshStandardMaterial({color: srgb('#d9ad68'), metalness: 1.0, roughness: 0.2, envMapIntensity: 1.45, emissive: srgb('#3a2208'), emissiveIntensity: 0.3});
    const beads = new THREE.InstancedMesh(geo, mat, count);
    const d = new THREE.Object3D();
    for (let i = 0; i < count; i++){
      const f = i / (count - 1);
      const a = i * 2.39996;
      const r = 0.045 + 0.155 * Math.sqrt(f);
      d.position.set(Math.cos(a) * r, 0.135 + 0.16 * (1 - f) + rr(-0.015, 0.015), Math.sin(a) * r);
      const sc = rr(0.72, 1.35) * (1 - 0.25 * f);
      d.scale.setScalar(sc);
      d.rotation.set(rr(0, 3), rr(0, 3), 0);
      d.updateMatrix();
      beads.setMatrixAt(i, d.matrix);
      const c = srgb('#e0b878').lerp(srgb('#a97a3c'), rr(0, 0.45));
      beads.setColorAt(i, c);
    }
    beads.instanceMatrix.needsUpdate = true;
    if (beads.instanceColor) beads.instanceColor.needsUpdate = true;
    beads.frustumCulled = false;
    flowerGroup.add(beads);
  })();

  // long dark-emerald leaves behind the bloom (instanced blades)
  (function addLeaves(){
    const specs = [
      {angle: -2.42, elev: 0.30, len: 1.62, wid: 0.96, tone: '#0e3a2d'},
      {angle: -2.02, elev: 0.40, len: 1.36, wid: 0.86, tone: '#17493a'},
      {angle: -1.64, elev: 0.34, len: 1.14, wid: 0.78, tone: '#1d5443'},
      {angle: 1.62,  elev: 0.32, len: 1.18, wid: 0.80, tone: '#144435'},
      {angle: 2.04,  elev: 0.38, len: 1.42, wid: 0.90, tone: '#0f3c2f'},
      {angle: 2.46,  elev: 0.27, len: 1.58, wid: 0.94, tone: '#1a4e3d'}
    ];
    const leafGeo = makeBladeGeometry(0.30, 1.45, 0.16, 0.17, -0.15);
    const leafMat = new THREE.MeshPhysicalMaterial({color: 0xffffff, roughness: 0.42, metalness: 0.05, clearcoat: 0.55, clearcoatRoughness: 0.3, envMapIntensity: 0.6, side: THREE.DoubleSide});
    const leaves = new THREE.InstancedMesh(leafGeo, leafMat, specs.length);
    const d = new THREE.Object3D();
    specs.forEach(function(s, i){
      d.position.set(Math.sin(s.angle) * 0.06, 0.02, Math.cos(s.angle) * 0.06);
      d.rotation.order = 'YXZ';
      d.rotation.set(-s.elev, s.angle, rr(-0.16, 0.16));
      d.scale.set(s.wid, 1, s.len / 1.45);
      d.updateMatrix();
      leaves.setMatrixAt(i, d.matrix);
      leaves.setColorAt(i, srgb(s.tone));
    });
    leaves.instanceMatrix.needsUpdate = true;
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
    leaves.castShadow = true;
    leaves.receiveShadow = true;
    leaves.frustumCulled = false;
    flowerGroup.add(leaves);
  })();

  // dew / pearls scattered on the marble (instanced spheres)
  (function addDew(){
    const count = 52;
    const geo = new THREE.SphereGeometry(0.021, 12, 10);
    const mat = new THREE.MeshPhysicalMaterial({color: srgb('#f4e2dc'), roughness: 0.05, metalness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.35});
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const d = new THREE.Object3D();
    for (let i = 0; i < count; i++){
      const a = rr(-1.35, 2.25);
      const r = rr(0.55, 1.45);
      const x = clamp(0.72 + Math.cos(a) * r, -1.6, 1.64);
      const z = clamp(-0.1 + Math.sin(a) * r * 0.82, -1.36, 1.36);
      const s = rr(0.55, 1.75);
      d.position.set(x, PLINTH_TOP + 0.019 * s, z);
      d.scale.set(s, s * 0.72, s);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = false;
    mesh.frustumCulled = false;
    root.add(mesh);
  })();

  /* =======================================================
     FLOATING PETALS + GOLD DUST (both GPU-instanced + animated)
     ======================================================= */
  const floatCount = 26;
  const floatMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.36, metalness: 0.0, clearcoat: 0.7, clearcoatRoughness: 0.24,
    envMapIntensity: 0.7, side: THREE.DoubleSide
  });
  const floatPetals = new THREE.InstancedMesh(petalGeo, floatMat, floatCount);
  const floatData = [];
  const floatTones = ['#f3e4d5', '#eccbd1', '#dd97b0', '#f0d7cf', '#c9648c', '#b24a75'];
  for (let i = 0; i < floatCount; i++){
    floatData.push({
      angle: rr(0, Math.PI * 2),
      radius: rr(1.42, 2.28),
      y: rr(0.82, 3.12),
      speed: rr(0.14, 0.34) * (rnd() > 0.5 ? 1 : -1),
      phase: rr(0, Math.PI * 2),
      bob: rr(0.08, 0.22),
      scale: rr(0.2, 0.42),
      spinX: rr(0.16, 0.5) * (rnd() > 0.5 ? 1 : -1),
      spinZ: rr(0.16, 0.46) * (rnd() > 0.5 ? 1 : -1),
      flatten: rr(0.72, 1.1)
    });
    floatPetals.setColorAt(i, srgb(floatTones[Math.floor(rr(0, floatTones.length - 0.001))]));
  }
  if (floatPetals.instanceColor) floatPetals.instanceColor.needsUpdate = true;
  floatPetals.castShadow = false;
  floatPetals.frustumCulled = false;
  floatPetals.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(floatPetals);

  const dustCount = 104;
  const dustGeo = new THREE.SphereGeometry(0.014, 8, 6);
  const dustMat = new THREE.MeshStandardMaterial({color: srgb('#e0b878'), metalness: 1.0, roughness: 0.2, envMapIntensity: 1.45, emissive: srgb('#5a3810'), emissiveIntensity: 0.45});
  const dust = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
  const dustGroup = new THREE.Group();
  dustGroup.position.set(0.10, 0.0, 0.0);
  root.add(dustGroup);
  (function buildDust(){
    const d = new THREE.Object3D();
    for (let i = 0; i < dustCount; i++){
      const u = i / dustCount;
      const ribbon = i % 3;
      const angle = u * Math.PI * 2 * (2.1 + ribbon * 0.3) + ribbon * 2.1 + rr(-0.12, 0.12);
      const radius = (1.28 + ribbon * 0.16) + 0.16 * Math.sin(u * 12.5 + ribbon) + rr(-0.05, 0.05);
      const y = 0.66 + u * 2.6 + rr(-0.08, 0.08);
      d.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius * 0.86);
      d.scale.setScalar(rr(0.5, 1.5));
      d.rotation.set(rr(0, 3), rr(0, 3), 0);
      d.updateMatrix();
      dust.setMatrixAt(i, d.matrix);
    }
    dust.instanceMatrix.needsUpdate = true;
    dust.castShadow = false;
    dust.frustumCulled = false;
    dustGroup.add(dust);
  })();

  /* =======================================================
     CAMERA + INTERACTION
     ======================================================= */
  const HOME = {theta: 0.14, phi: 1.335, radius: 9.0, target: new THREE.Vector3(0, 1.42, 0)};
  const orbit = {theta: HOME.theta, phi: HOME.phi, radius: HOME.radius, target: HOME.target.clone()};
  let aspect = 1, fit = 1;
  let autoRotate = !reduceMotion;
  let dragging = false;
  let viewTween = null;
  let introT = reduceMotion ? 1 : 0;
  let firstFrame = false;
  let inView = true;
  let vtime = 0;
  let userAdjusted = false;

  const btnRotate = document.getElementById('btnRotate');
  const btnReset = document.getElementById('btnReset');

  function syncRotateButton(){
    if (!btnRotate) return;
    btnRotate.classList.toggle('is-on', autoRotate);
    btnRotate.setAttribute('aria-pressed', String(autoRotate));
  }
  syncRotateButton();
  if (btnRotate){
    btnRotate.addEventListener('click', function(){
      autoRotate = !autoRotate;
      syncRotateButton();
    });
  }
  if (btnReset){
    btnReset.addEventListener('click', function(){
      let th = HOME.theta;
      while (th - orbit.theta > Math.PI) th -= Math.PI * 2;
      while (th - orbit.theta < -Math.PI) th += Math.PI * 2;
      userAdjusted = false;
      viewTween = {
        t: 0, dur: 0.85,
        from: {theta: orbit.theta, phi: orbit.phi, radius: orbit.radius, target: orbit.target.clone()},
        to: {theta: th, phi: HOME.phi, radius: HOME.radius, target: HOME.target.clone()}
      };
    });
  }

  const pointers = new Map();
  let lastX = 0, lastY = 0, pinchDist = 0;

  canvas.addEventListener('pointerdown', function(e){
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    pointers.set(e.pointerId, {x: e.clientX, y: e.clientY});
    viewTween = null;
    userAdjusted = true;
    if (pointers.size === 1){
      dragging = true;
      lastX = e.clientX; lastY = e.clientY;
    } else if (pointers.size === 2){
      dragging = true;
      const arr = Array.from(pointers.values());
      pinchDist = Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y);
    }
  });
  canvas.addEventListener('pointermove', function(e){
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, {x: e.clientX, y: e.clientY});
    const arr = Array.from(pointers.values());
    if (arr.length === 2){
      const dist = Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y);
      if (pinchDist > 0) orbit.radius = clamp(orbit.radius * pinchDist / dist, 6.5, 12.5);
      pinchDist = dist;
      return;
    }
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    orbit.theta -= dx * 0.0062;
    orbit.phi = clamp(orbit.phi - dy * 0.0048, 0.96, 1.53);
    lastX = e.clientX; lastY = e.clientY;
  });
  function endPointer(e){
    pointers.delete(e.pointerId);
    if (pointers.size === 0) dragging = false;
    else if (pointers.size === 1){
      const p = Array.from(pointers.values())[0];
      lastX = p.x; lastY = p.y;
    }
  }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('wheel', function(e){
    e.preventDefault();
    viewTween = null;
    userAdjusted = true;
    orbit.radius = clamp(orbit.radius * Math.exp(e.deltaY * 0.0009), 6.5, 12.5);
  }, {passive: false});
  canvas.addEventListener('contextmenu', function(e){ e.preventDefault(); });
  canvas.addEventListener('dblclick', function(){ if (btnReset) btnReset.click(); });
  if (window.matchMedia && window.matchMedia('(hover: hover)').matches){
    canvas.style.cursor = 'grab';
  }

  function resize(){
    const rect = stage.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    const nextAspect = w / h;
    const prevFit = fit;
    aspect = nextAspect;
    fit = aspect < 0.96 ? Math.min(1.34, 0.96 / aspect) : 1;
    if (w > 2 && h > 2){
      renderer.setSize(w, h, false);
    }
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    if (prevFit > 0 && Math.abs(prevFit - fit) > 0.001){
      orbit.radius = clamp(orbit.radius * prevFit / fit, 6.5, 12.5);
    }
  }
  if (window.ResizeObserver) new ResizeObserver(resize).observe(stage);
  window.addEventListener('resize', resize);

  if ('IntersectionObserver' in window){
    new IntersectionObserver(function(entries){
      entries.forEach(function(entry){ inView = entry.isIntersecting; });
    }, {threshold: 0.01}).observe(stage);
  }

  const tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  const tmpQuat = new THREE.Quaternion();
  const tmpVec = new THREE.Vector3();

  function updateAnimation(t){
    // gentle breathing of the bloom and halo
    flowerGroup.rotation.z = flowerBaseRotZ + Math.sin(t * 0.55) * 0.018;
    flowerGroup.position.y = flowerBasePos.y + Math.sin(t * 0.72) * 0.008;
    haloGroup.rotation.z = Math.sin(t * 0.26) * 0.055;
    haloGroup.position.y = haloBaseY + Math.sin(t * 0.5) * 0.022;
    haloThin.rotation.z = t * 0.05;
    dustGroup.rotation.y = t * 0.085;
    dustGroup.position.y = Math.sin(t * 0.4) * 0.03;
    roseGlow.intensity = 0.82 + Math.sin(t * 0.9) * 0.1;

    // floating petals (instanced, per-frame matrices)
    for (let i = 0; i < floatCount; i++){
      const p = floatData[i];
      const a = p.angle + t * p.speed * 0.16;
      const r = p.radius + Math.sin(t * p.speed * 0.9 + p.phase) * 0.09;
      dummy.position.set(
        Math.cos(a) * r,
        p.y + Math.sin(t * p.speed * 1.7 + p.phase) * p.bob,
        Math.sin(a) * r * 0.74 - 0.12
      );
      tmpEuler.set(t * p.spinX + p.phase, t * p.spinZ + p.phase * 0.7, Math.sin(t * 0.5 + p.phase) * 0.55, 'YXZ');
      tmpQuat.setFromEuler(tmpEuler);
      dummy.quaternion.copy(tmpQuat);
      dummy.scale.set(p.scale * p.flatten, 1, p.scale);
      dummy.updateMatrix();
      floatPetals.setMatrixAt(i, dummy.matrix);
    }
    floatPetals.instanceMatrix.needsUpdate = true;
  }

  function applyCamera(){
    const introK = 1 + 0.17 * Math.pow(1 - introT, 3);
    const rad = orbit.radius * fit * introK;
    const sp = Math.sin(orbit.phi), cp = Math.cos(orbit.phi);
    camera.position.set(
      orbit.target.x + rad * sp * Math.sin(orbit.theta),
      orbit.target.y + rad * cp,
      orbit.target.z + rad * sp * Math.cos(orbit.theta)
    );
    camera.lookAt(orbit.target);
  }

  let lastNow = 0;
  function animate(now){
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;
    if (!inView || document.hidden) return;

    vtime += dt;
    if (introT < 1) introT = Math.min(1, introT + dt / 2.3);

    if (viewTween){
      viewTween.t = Math.min(1, viewTween.t + dt / viewTween.dur);
      const e = viewTween.t < 0.5 ? 4 * viewTween.t * viewTween.t * viewTween.t : 1 - Math.pow(-2 * viewTween.t + 2, 3) / 2;
      orbit.theta = viewTween.from.theta + (viewTween.to.theta - viewTween.from.theta) * e;
      orbit.phi = viewTween.from.phi + (viewTween.to.phi - viewTween.from.phi) * e;
      orbit.radius = viewTween.from.radius + (viewTween.to.radius - viewTween.from.radius) * e;
      orbit.target.lerpVectors(viewTween.from.target, viewTween.to.target, e);
      if (viewTween.t >= 1) viewTween = null;
    } else if (autoRotate && !dragging){
      if (!userAdjusted) orbit.theta = HOME.theta + Math.sin(vtime * 0.24) * 0.36;
      else orbit.theta += dt * 0.1;
    }

    updateAnimation(vtime);
    applyCamera();
    renderer.render(scene, camera);

    if (!firstFrame){
      firstFrame = true;
      stage.classList.add('is-ready');
      setTimeout(function(){ if (loadingEl) loadingEl.style.display = 'none'; }, 900);
    }
  }

  canvas.addEventListener('webglcontextlost', function(e){
    e.preventDefault();
    showFallback('The 3D view lost its graphics context. Reload the page to bring it back.');
  });

  resize();
  applyCamera();
  requestAnimationFrame(function(now){ lastNow = now; animate(now); });

})();
