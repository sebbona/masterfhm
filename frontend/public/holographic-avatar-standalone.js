/**
 * Holographic Avatar — Standalone Integration for ARIA v6
 * 
 * USAGE:
 * 1. Load Three.js (CDN or local)
 * 2. Load this script after Three.js
 * 3. Call: const holo = initHolographicAvatar(containerElement, options)
 * 4. Control: holo.setState('speaking'), holo.setColor('#00e5ff'), etc.
 * 
 * The holographic sphere replaces any existing content in the container.
 */

(function (global) {
  'use strict';

  // ============================================================
  // GLSL: Simplex 3D Noise (Ashima)
  // ============================================================
  const NOISE_GLSL = `
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;
  vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(
    i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
  vec4 x4=x_*ns.x+ns.yyyy;vec4 y4=y_*ns.x+ns.yyyy;
  vec4 h=1.-abs(x4)-abs(y4);
  vec4 b0=vec4(x4.xy,y4.xy);vec4 b1=vec4(x4.zw,y4.zw);
  vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;
  vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);
  m=m*m;return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

  // ============================================================
  // Shaders
  // ============================================================
  const SPHERE_VERT = `
${NOISE_GLSL}
uniform float uTime;
uniform float uDisplacementScale;
varying vec3 vNormal;
varying vec3 vWorldPosition;
varying float vDisplacement;
void main(){
  vNormal=normalize(normalMatrix*normal);
  float n=snoise(position*1.5+uTime*0.15);
  float disp=n*uDisplacementScale;
  vDisplacement=disp;
  vec3 newPos=position+normal*disp;
  vec4 worldPos=modelMatrix*vec4(newPos,1.);
  vWorldPosition=worldPos.xyz;
  gl_Position=projectionMatrix*viewMatrix*worldPos;
}`;

  const WIRE_FRAG = `
uniform float uTime;
uniform vec3 uColor;
uniform float uGlowIntensity;
varying float vDisplacement;
void main(){
  float pulse=sin(uTime*1.5)*.15+.85;
  vec3 col=uColor*pulse*uGlowIntensity;
  col+=uColor*abs(vDisplacement)*2.5;
  gl_FragColor=vec4(col,.85);
}`;

  const GLOW_FRAG = `
uniform float uTime;
uniform vec3 uColor;
uniform float uGlowIntensity;
varying vec3 vNormal;
varying vec3 vWorldPosition;
void main(){
  vec3 viewDir=normalize(cameraPosition-vWorldPosition);
  float fresnel=pow(1.-abs(dot(viewDir,vNormal)),3.);
  float pulse=sin(uTime*1.5)*.2+.8;
  vec3 col=uColor*fresnel*uGlowIntensity*pulse*.6;
  float alpha=fresnel*.4;
  gl_FragColor=vec4(col,alpha);
}`;

  const PARTICLE_VERT = `
uniform float uTime;
attribute float aSpeed;
attribute float aScale;
varying float vAlpha;
void main(){
  float angle=uTime*aSpeed*.25;
  float c=cos(angle);float s=sin(angle);
  vec3 pos=position;
  pos.x=position.x*c-position.z*s;
  pos.z=position.x*s+position.z*c;
  pos.y+=sin(uTime*aSpeed+position.x*4.)*.12;
  vec4 mvPos=modelViewMatrix*vec4(pos,1.);
  gl_PointSize=aScale*2.5*(250./-mvPos.z);
  gl_Position=projectionMatrix*mvPos;
  vAlpha=.35+sin(uTime*aSpeed*2.+position.y*6.)*.3;
}`;

  const PARTICLE_FRAG = `
uniform vec3 uColor;
varying float vAlpha;
void main(){
  float dist=length(gl_PointCoord-vec2(.5));
  if(dist>.5)discard;
  float glow=pow(1.-dist*2.,2.);
  gl_FragColor=vec4(uColor,glow*vAlpha);
}`;

  // ============================================================
  // State Presets (maps ARIA states to avatar behavior)
  // ============================================================
  const STATE_PRESETS = {
    idle:     { rotSpeed: 0.2,  glow: 1.2, disp: 0.1,  colorShift: null },
    thinking: { rotSpeed: 0.1,  glow: 2.0, disp: 0.25, colorShift: '#b000ff' },
    speaking: { rotSpeed: 0.5,  glow: 2.5, disp: 0.3,  colorShift: null },
    buy:      { rotSpeed: 0.4,  glow: 2.0, disp: 0.2,  colorShift: '#00ff88' },
    sell:     { rotSpeed: 0.4,  glow: 2.0, disp: 0.2,  colorShift: '#ff2060' },
  };

  // ============================================================
  // Main Init Function
  // ============================================================
  function initHolographicAvatar(container, options) {
    if (!container) { console.error('[HoloAvatar] No container provided'); return null; }
    if (typeof THREE === 'undefined') { console.error('[HoloAvatar] Three.js not loaded'); return null; }

    const opts = Object.assign({
      size: 1.5,
      color: '#00e5ff',
      particleCount: 300,
      rotationSpeed: 0.25,
      glowIntensity: 1.4,
      displacementScale: 0.12,
      wireframe: true,
      background: null,  // null = transparent, or hex color
      maxParticles: 800,
      cameraZ: 4.2,
      fov: 55,
    }, options || {});

    // Clear container
    container.innerHTML = '';

    const startTime = performance.now();

    // Current mutable state
    const state = {
      color: opts.color,
      rotationSpeed: opts.rotationSpeed,
      glowIntensity: opts.glowIntensity,
      displacementScale: opts.displacementScale,
      wireframe: opts.wireframe,
      particleCount: opts.particleCount,
      audioData: null,  // { amplitude, bass, mid, treble, isActive }
      currentState: 'idle',
      targetGlow: opts.glowIntensity,
      targetDisp: opts.displacementScale,
      targetRot: opts.rotationSpeed,
    };

    // --- Renderer ---
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: !opts.background });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    if (opts.background) renderer.setClearColor(new THREE.Color(opts.background), 1);
    container.appendChild(renderer.domElement);
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    // --- Scene & Camera ---
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      opts.fov,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1, 1000
    );
    camera.position.z = opts.cameraZ;

    // --- Ambient ---
    scene.add(new THREE.AmbientLight(0xffffff, 0.05));

    // --- Sphere Group ---
    const sphereGroup = new THREE.Group();
    scene.add(sphereGroup);

    // Wireframe sphere
    const icoGeo = new THREE.IcosahedronGeometry(opts.size, 3);
    const wireframeMat = new THREE.ShaderMaterial({
      vertexShader: SPHERE_VERT,
      fragmentShader: WIRE_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(opts.color) },
        uGlowIntensity: { value: opts.glowIntensity },
        uDisplacementScale: { value: opts.displacementScale },
      },
      wireframe: opts.wireframe,
      transparent: true,
      depthWrite: false,
    });
    sphereGroup.add(new THREE.Mesh(icoGeo, wireframeMat));

    // Glow envelope
    const glowGeo = new THREE.IcosahedronGeometry(opts.size * 1.02, 3);
    const glowMat = new THREE.ShaderMaterial({
      vertexShader: SPHERE_VERT,
      fragmentShader: GLOW_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(opts.color) },
        uGlowIntensity: { value: opts.glowIntensity },
        uDisplacementScale: { value: opts.displacementScale },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
    });
    sphereGroup.add(new THREE.Mesh(glowGeo, glowMat));

    // Core glow
    const coreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(opts.color),
      transparent: true, opacity: 0.45,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const coreMesh = new THREE.Mesh(new THREE.SphereGeometry(opts.size * 0.22, 16, 16), coreMat);
    sphereGroup.add(coreMesh);

    // Outer glow
    const outerGlowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(opts.color),
      transparent: true, opacity: 0.08,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    sphereGroup.add(new THREE.Mesh(new THREE.SphereGeometry(opts.size * 0.5, 16, 16), outerGlowMat));

    // --- Particles ---
    const particleGeo = createParticleGeo(opts.maxParticles, opts.size);
    particleGeo.setDrawRange(0, opts.particleCount);
    const particleMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(opts.color) },
      },
      transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    scene.add(new THREE.Points(particleGeo, particleMat));

    // --- Floating Fragments ---
    const fragments = createFragments(opts.size, opts.color);
    scene.add(fragments.group);

    // --- Resize ---
    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);
    window.addEventListener('resize', onResize);

    // --- Smooth lerp ---
    function lerp(a, b, t) { return a + (b - a) * t; }

    // --- Animation ---
    let animId;
    let lastColor = opts.color;
    let smoothGlow = opts.glowIntensity;
    let smoothDisp = opts.displacementScale;
    let smoothRot = opts.rotationSpeed;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = (performance.now() - startTime) / 1000;

      // Smooth transitions
      smoothGlow = lerp(smoothGlow, state.targetGlow, 0.04);
      smoothDisp = lerp(smoothDisp, state.targetDisp, 0.04);
      smoothRot = lerp(smoothRot, state.targetRot, 0.04);

      // Time
      wireframeMat.uniforms.uTime.value = t;
      glowMat.uniforms.uTime.value = t;
      particleMat.uniforms.uTime.value = t;

      // Color
      if (state.color !== lastColor) {
        const c = new THREE.Color(state.color);
        wireframeMat.uniforms.uColor.value.copy(c);
        glowMat.uniforms.uColor.value.copy(c);
        particleMat.uniforms.uColor.value.copy(c);
        coreMat.color.copy(c);
        outerGlowMat.color.copy(c);
        fragments.group.children.forEach(ch => ch.material.color.copy(c));
        lastColor = state.color;
      }

      // Wireframe
      wireframeMat.wireframe = state.wireframe;

      // Audio modulation
      const audio = state.audioData;
      const hasAudio = audio && audio.isActive;

      let dispVal = smoothDisp + (hasAudio ? audio.bass * 0.4 : 0);
      let glowVal = smoothGlow + (hasAudio ? audio.mid * 2.5 : 0);
      let rotVal = smoothRot + (hasAudio ? audio.amplitude * 1.0 : 0);
      let coreExtra = hasAudio ? audio.amplitude * 0.6 : 0;
      let particleBoost = hasAudio ? Math.floor(audio.treble * 400) : 0;

      wireframeMat.uniforms.uDisplacementScale.value = dispVal;
      glowMat.uniforms.uDisplacementScale.value = dispVal;
      wireframeMat.uniforms.uGlowIntensity.value = glowVal;
      glowMat.uniforms.uGlowIntensity.value = glowVal;

      particleGeo.setDrawRange(0, Math.min(state.particleCount + particleBoost, opts.maxParticles));

      sphereGroup.rotation.y = t * rotVal;
      sphereGroup.rotation.x = Math.sin(t * 0.2) * 0.12;

      const coreScale = 1 + Math.sin(t * 2) * 0.08 + coreExtra;
      coreMesh.scale.setScalar(coreScale);

      // Fragments
      const fg = fragments;
      for (let i = 0; i < fg.group.children.length; i++) {
        const child = fg.group.children[i];
        const d = fg.data[i];
        const drift = Math.sin(t * d.driftSpeed + d.phase) * d.driftAmount;
        const dir = d.basePos.clone().normalize();
        child.position.copy(d.basePos).addScaledVector(dir, drift);
        child.position.applyAxisAngle(d.orbitAxis, t * d.rotSpeed * 0.15);
        child.rotation.x += 0.008 * d.rotSpeed;
        child.rotation.z += 0.006 * d.rotSpeed;
        child.material.opacity = 0.25 + Math.sin(t * d.driftSpeed * 2 + d.phase) * 0.2;
      }

      renderer.render(scene, camera);
    };
    animate();

    // --- Controller API ---
    const controller = {
      /** Set ARIA state: 'idle' | 'thinking' | 'speaking' | 'buy' | 'sell' */
      setState(stateName) {
        const preset = STATE_PRESETS[stateName] || STATE_PRESETS.idle;
        state.currentState = stateName;
        state.targetRot = preset.rotSpeed;
        state.targetGlow = preset.glow;
        state.targetDisp = preset.disp;
        if (preset.colorShift) {
          state.color = preset.colorShift;
        } else {
          state.color = opts.color; // Reset to base color
        }
      },

      /** Set primary color */
      setColor(hex) {
        opts.color = hex;
        state.color = hex;
      },

      /** Set audio data ref (object with { amplitude, bass, mid, treble, isActive }) */
      setAudioData(data) {
        state.audioData = data;
      },

      /** Set rotation speed */
      setRotationSpeed(v) { state.targetRot = v; },

      /** Set glow intensity */
      setGlowIntensity(v) { state.targetGlow = v; },

      /** Set displacement */
      setDisplacementScale(v) { state.targetDisp = v; },

      /** Set particle count */
      setParticleCount(v) { state.particleCount = Math.min(v, opts.maxParticles); },

      /** Set wireframe mode */
      setWireframe(v) { state.wireframe = v; },

      /** Get current state */
      getState() { return { ...state }; },

      /** Dispose everything */
      dispose() {
        cancelAnimationFrame(animId);
        resizeObs.disconnect();
        window.removeEventListener('resize', onResize);
        renderer.dispose();
        icoGeo.dispose();
        glowGeo.dispose();
        particleGeo.dispose();
        wireframeMat.dispose();
        glowMat.dispose();
        coreMat.dispose();
        outerGlowMat.dispose();
        particleMat.dispose();
        fragments.group.children.forEach(ch => ch.material.dispose());
        if (container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
      },
    };

    return controller;
  }

  // ============================================================
  // Helpers
  // ============================================================
  function createParticleGeo(count, size) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const spd = new Float32Array(count);
    const scl = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const r = size * 1.3 + Math.random() * size * 1.8;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      pos[i*3]   = r * Math.sin(ph) * Math.cos(th);
      pos[i*3+1] = r * Math.sin(ph) * Math.sin(th);
      pos[i*3+2] = r * Math.cos(ph);
      spd[i] = 0.15 + Math.random() * 0.85;
      scl[i] = 0.4 + Math.random() * 1.2;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(spd, 1));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scl, 1));
    return geo;
  }

  function createFragments(size, color) {
    const group = new THREE.Group();
    const data = [];
    const count = 18;
    const triGeo = new THREE.BufferGeometry();
    const v = new Float32Array([0,.577,0, -.5,-.289,0, .5,-.289,0]);
    triGeo.setAttribute('position', new THREE.BufferAttribute(v, 3));
    triGeo.computeVertexNormals();

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(color),
        transparent: true, opacity: 0.4,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(triGeo, mat);
      mesh.scale.setScalar(0.02 + Math.random() * 0.055);
      group.add(mesh);

      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      const br = size * 1.15 + Math.random() * size * 0.7;
      data.push({
        basePos: new THREE.Vector3(
          br*Math.sin(ph)*Math.cos(th),
          br*Math.sin(ph)*Math.sin(th),
          br*Math.cos(ph)
        ),
        orbitAxis: new THREE.Vector3(Math.random()-.5, Math.random()-.5, Math.random()-.5).normalize(),
        rotSpeed: 0.3 + Math.random() * 1.2,
        driftSpeed: 0.2 + Math.random() * 0.6,
        driftAmount: 0.15 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
      });
    }
    return { group, data };
  }

  // ============================================================
  // Audio Analyzer (optional, standalone)
  // ============================================================
  function createAudioAnalyzer() {
    let ctx, analyser, sourceNode, stream, audioEl, dataArr, animId;
    let sensitivity = 1.5;
    const audioData = { amplitude: 0, bass: 0, mid: 0, treble: 0, isActive: false };

    function getCtx() {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }

    function makeAnalyser(c) {
      analyser = c.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
      dataArr = new Uint8Array(analyser.frequencyBinCount);
      return analyser;
    }

    function runLoop() {
      const loop = () => {
        if (!analyser || !dataArr) return;
        analyser.getByteFrequencyData(dataArr);
        const len = dataArr.length;
        const be = Math.floor(len * 0.15);
        const me = Math.floor(len * 0.5);
        let b=0,m=0,tr=0,tot=0;
        for (let i=0;i<len;i++){
          tot+=dataArr[i];
          if(i<be)b+=dataArr[i];
          else if(i<me)m+=dataArr[i];
          else tr+=dataArr[i];
        }
        const s = sensitivity;
        audioData.amplitude = Math.min((tot/len/255)*s,1);
        audioData.bass = Math.min((b/Math.max(be,1)/255)*s,1);
        audioData.mid = Math.min((m/Math.max(me-be,1)/255)*s,1);
        audioData.treble = Math.min((tr/Math.max(len-me,1)/255)*s,1);
        audioData.isActive = true;
        animId = requestAnimationFrame(loop);
      };
      loop();
    }

    function stopAll() {
      if (animId) cancelAnimationFrame(animId);
      if (sourceNode) { try{sourceNode.disconnect();}catch(e){} sourceNode=null; }
      if (stream) { stream.getTracks().forEach(t=>t.stop()); stream=null; }
      if (audioEl) { audioEl.pause(); audioEl.src=''; audioEl=null; }
      audioData.amplitude=0; audioData.bass=0; audioData.mid=0; audioData.treble=0; audioData.isActive=false;
    }

    return {
      audioData,
      setSensitivity(v) { sensitivity = v; },
      async startMic() {
        stopAll();
        const c = getCtx();
        const a = makeAnalyser(c);
        stream = await navigator.mediaDevices.getUserMedia({audio:true});
        sourceNode = c.createMediaStreamSource(stream);
        sourceNode.connect(a);
        runLoop();
      },
      startFile(file) {
        stopAll();
        const c = getCtx();
        const a = makeAnalyser(c);
        audioEl = new Audio();
        audioEl.crossOrigin = 'anonymous';
        audioEl.src = URL.createObjectURL(file);
        sourceNode = c.createMediaElementSource(audioEl);
        sourceNode.connect(a);
        a.connect(c.destination);
        audioEl.play();
        runLoop();
        audioEl.onended = () => stopAll();
      },
      stop: stopAll,
      dispose() {
        stopAll();
        if (ctx) ctx.close().catch(()=>{});
      },
    };
  }

  // ============================================================
  // Export
  // ============================================================
  global.initHolographicAvatar = initHolographicAvatar;
  global.createHoloAudioAnalyzer = createAudioAnalyzer;

})(typeof window !== 'undefined' ? window : this);
