import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// ============================================================
// GLSL: Ashima Simplex 3D Noise
// ============================================================
const simplexNoise = `
vec3 mod289(vec3 x){ return x - floor(x*(1.0/289.0))*289.0; }
vec4 mod289(vec4 x){ return x - floor(x*(1.0/289.0))*289.0; }
vec4 permute(vec4 x){ return mod289(((x*34.0)+1.0)*x); }
vec4 taylorInvSqrt(vec4 r){ return 1.79284291400159 - 0.85373472095314*r; }

float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
    i.z + vec4(0.0, i1.z, i2.z, 1.0))
    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
    + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x4 = x_ * ns.x + ns.yyyy;
  vec4 y4 = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x4) - abs(y4);
  vec4 b0 = vec4(x4.xy, y4.xy);
  vec4 b1 = vec4(x4.zw, y4.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
`;

// ============================================================
// Sphere Vertex Shader
// ============================================================
const sphereVertexShader = `
${simplexNoise}
uniform float uTime;
uniform float uDisplacementScale;
varying vec3 vNormal;
varying vec3 vWorldPosition;
varying float vDisplacement;

void main() {
  vNormal = normalize(normalMatrix * normal);
  float n = snoise(position * 1.5 + uTime * 0.15);
  float disp = n * uDisplacementScale;
  vDisplacement = disp;
  vec3 newPos = position + normal * disp;
  vec4 worldPos = modelMatrix * vec4(newPos, 1.0);
  vWorldPosition = worldPos.xyz;
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

// ============================================================
// Wireframe Fragment Shader
// ============================================================
const wireframeFragmentShader = `
uniform float uTime;
uniform vec3 uColor;
uniform float uGlowIntensity;
varying float vDisplacement;

void main() {
  float pulse = sin(uTime * 1.5) * 0.15 + 0.85;
  vec3 col = uColor * pulse * uGlowIntensity;
  col += uColor * abs(vDisplacement) * 2.5;
  gl_FragColor = vec4(col, 0.85);
}
`;

// ============================================================
// Glow Envelope Fragment Shader (Fresnel)
// ============================================================
const glowFragmentShader = `
uniform float uTime;
uniform vec3 uColor;
uniform float uGlowIntensity;
varying vec3 vNormal;
varying vec3 vWorldPosition;

void main() {
  vec3 viewDir = normalize(cameraPosition - vWorldPosition);
  float fresnel = pow(1.0 - abs(dot(viewDir, vNormal)), 3.0);
  float pulse = sin(uTime * 1.5) * 0.2 + 0.8;
  vec3 col = uColor * fresnel * uGlowIntensity * pulse * 0.6;
  float alpha = fresnel * 0.4;
  gl_FragColor = vec4(col, alpha);
}
`;

// ============================================================
// Particle Vertex Shader
// ============================================================
const particleVertexShader = `
uniform float uTime;
attribute float aSpeed;
attribute float aScale;
varying float vAlpha;

void main() {
  float angle = uTime * aSpeed * 0.25;
  float c = cos(angle);
  float s = sin(angle);
  vec3 pos = position;
  pos.x = position.x * c - position.z * s;
  pos.z = position.x * s + position.z * c;
  pos.y += sin(uTime * aSpeed + position.x * 4.0) * 0.12;

  vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
  gl_PointSize = aScale * 2.5 * (250.0 / -mvPos.z);
  gl_Position = projectionMatrix * mvPos;
  vAlpha = 0.35 + sin(uTime * aSpeed * 2.0 + position.y * 6.0) * 0.3;
}
`;

// ============================================================
// Particle Fragment Shader
// ============================================================
const particleFragmentShader = `
uniform vec3 uColor;
varying float vAlpha;

void main() {
  float dist = length(gl_PointCoord - vec2(0.5));
  if(dist > 0.5) discard;
  float glow = pow(1.0 - dist * 2.0, 2.0);
  gl_FragColor = vec4(uColor, glow * vAlpha);
}
`;

// ============================================================
// Helper: Create particle geometry
// ============================================================
function createParticleGeometry(maxCount, size) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(maxCount * 3);
  const speeds = new Float32Array(maxCount);
  const scales = new Float32Array(maxCount);

  for (let i = 0; i < maxCount; i++) {
    const radius = size * 1.3 + Math.random() * size * 1.8;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = radius * Math.cos(phi);
    speeds[i] = 0.15 + Math.random() * 0.85;
    scales[i] = 0.4 + Math.random() * 1.2;
  }

  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
  return geo;
}

// ============================================================
// Helper: Create floating triangle fragments
// ============================================================
function createFloatingFragments(size, color) {
  const group = new THREE.Group();
  const fragmentData = [];
  const count = 18;

  const triGeo = new THREE.BufferGeometry();
  const verts = new Float32Array([0, 0.577, 0, -0.5, -0.289, 0, 0.5, -0.289, 0]);
  triGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  triGeo.computeVertexNormals();

  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color),
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(triGeo, mat);
    mesh.scale.setScalar(0.02 + Math.random() * 0.055);
    group.add(mesh);

    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const baseRadius = size * 1.15 + Math.random() * size * 0.7;

    fragmentData.push({
      basePos: new THREE.Vector3(
        baseRadius * Math.sin(phi) * Math.cos(theta),
        baseRadius * Math.sin(phi) * Math.sin(theta),
        baseRadius * Math.cos(phi)
      ),
      orbitAxis: new THREE.Vector3(
        Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5
      ).normalize(),
      rotSpeed: 0.3 + Math.random() * 1.2,
      driftSpeed: 0.2 + Math.random() * 0.6,
      driftAmount: 0.15 + Math.random() * 0.35,
      phase: Math.random() * Math.PI * 2,
    });
  }

  return { group, fragmentData };
}

// ============================================================
// HolographicAvatar: Main exported component (raw Three.js)
// ============================================================
/**
 * HolographicAvatar - Reusable 3D holographic sphere component
 *
 * @param {number}  size              - Sphere radius (default: 1.5)
 * @param {string}  color             - Primary color hex (default: '#00F3FF')
 * @param {number}  particleCount     - Visible particles (default: 300, max: 800)
 * @param {number}  rotationSpeed     - Auto-rotation speed (default: 0.3)
 * @param {number}  glowIntensity     - Glow brightness (default: 1.5)
 * @param {number}  displacementScale - Vertex displacement (default: 0.15)
 * @param {boolean} wireframe         - Wireframe mode (default: true)
 * @param {object}  audioDataRef      - Ref with { amplitude, bass, mid, treble, isActive }
 * @param {string}  className         - Additional CSS classes
 * @param {object}  style             - Additional inline styles
 */
export const HolographicAvatar = ({
  size = 1.5,
  color = '#00F3FF',
  particleCount = 300,
  rotationSpeed = 0.3,
  glowIntensity = 1.5,
  displacementScale = 0.15,
  wireframe = true,
  audioDataRef = null,
  className = '',
  style = {},
}) => {
  const containerRef = useRef(null);
  const propsRef = useRef({ color, particleCount, rotationSpeed, glowIntensity, displacementScale, wireframe, audioDataRef });
  const sceneRef = useRef(null);

  // Keep propsRef in sync
  propsRef.current = { color, particleCount, rotationSpeed, glowIntensity, displacementScale, wireframe, audioDataRef };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let animId;
    const startTime = performance.now();
    let lastColor = color;
    let lastWireframe = wireframe;

    // --- Renderer ---
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    // --- Scene & Camera ---
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      55, container.clientWidth / container.clientHeight, 0.1, 1000
    );
    camera.position.z = 4.2;

    // --- Controls ---
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.rotateSpeed = 0.4;
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    // --- Ambient light ---
    scene.add(new THREE.AmbientLight(0xffffff, 0.05));

    // --- Sphere Group ---
    const sphereGroup = new THREE.Group();
    scene.add(sphereGroup);

    // Wireframe sphere
    const icoGeo = new THREE.IcosahedronGeometry(size, 3);
    const wireframeMat = new THREE.ShaderMaterial({
      vertexShader: sphereVertexShader,
      fragmentShader: wireframeFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(color) },
        uGlowIntensity: { value: glowIntensity },
        uDisplacementScale: { value: displacementScale },
      },
      wireframe: wireframe,
      transparent: true,
      depthWrite: false,
    });
    sphereGroup.add(new THREE.Mesh(icoGeo, wireframeMat));

    // Glow envelope
    const glowGeo = new THREE.IcosahedronGeometry(size * 1.02, 3);
    const glowMat = new THREE.ShaderMaterial({
      vertexShader: sphereVertexShader,
      fragmentShader: glowFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(color) },
        uGlowIntensity: { value: glowIntensity },
        uDisplacementScale: { value: displacementScale },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
    });
    sphereGroup.add(new THREE.Mesh(glowGeo, glowMat));

    // Inner core
    const coreGeo = new THREE.SphereGeometry(size * 0.22, 16, 16);
    const coreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color),
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    sphereGroup.add(coreMesh);

    // Outer glow layer
    const outerGlowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color),
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    sphereGroup.add(new THREE.Mesh(new THREE.SphereGeometry(size * 0.5, 16, 16), outerGlowMat));

    // --- Particles ---
    const maxParticles = 800;
    const particleGeo = createParticleGeometry(maxParticles, size);
    particleGeo.setDrawRange(0, particleCount);
    const particleMat = new THREE.ShaderMaterial({
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(color) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    scene.add(new THREE.Points(particleGeo, particleMat));

    // --- Floating Fragments ---
    const fragments = createFloatingFragments(size, color);
    scene.add(fragments.group);

    sceneRef.current = {
      renderer, scene, camera, controls,
      sphereGroup, wireframeMat, glowMat, coreMesh, coreMat, outerGlowMat,
      particleMat, particleGeo, fragments,
    };

    // --- Resize ---
    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // --- Animation Loop ---
    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = (performance.now() - startTime) / 1000;
      const props = propsRef.current;

      // Update time uniforms
      wireframeMat.uniforms.uTime.value = t;
      glowMat.uniforms.uTime.value = t;
      particleMat.uniforms.uTime.value = t;

      // Color update (only when changed)
      if (props.color !== lastColor) {
        const c = new THREE.Color(props.color);
        wireframeMat.uniforms.uColor.value.copy(c);
        glowMat.uniforms.uColor.value.copy(c);
        particleMat.uniforms.uColor.value.copy(c);
        coreMat.color.copy(c);
        outerGlowMat.color.copy(c);
        fragments.group.children.forEach(ch => ch.material.color.copy(c));
        lastColor = props.color;
      }

      // Wireframe toggle
      if (props.wireframe !== lastWireframe) {
        wireframeMat.wireframe = props.wireframe;
        lastWireframe = props.wireframe;
      }

      // --- Audio Reactivity ---
      const audio = props.audioDataRef?.current;
      const hasAudio = audio && audio.isActive;

      const dispVal = props.displacementScale + (hasAudio ? audio.bass * 0.4 : 0);
      const glowVal = props.glowIntensity + (hasAudio ? audio.mid * 2.5 : 0);
      const rotVal = props.rotationSpeed + (hasAudio ? audio.amplitude * 1.0 : 0);
      const coreExtra = hasAudio ? audio.amplitude * 0.6 : 0;
      const particleBoost = hasAudio ? Math.floor(audio.treble * 400) : 0;

      wireframeMat.uniforms.uDisplacementScale.value = dispVal;
      glowMat.uniforms.uDisplacementScale.value = dispVal;
      wireframeMat.uniforms.uGlowIntensity.value = glowVal;
      glowMat.uniforms.uGlowIntensity.value = glowVal;

      // Particle count with audio boost
      particleGeo.setDrawRange(0, Math.min(props.particleCount + particleBoost, 800));

      // Sphere rotation with audio modulation
      sphereGroup.rotation.y = t * rotVal;
      sphereGroup.rotation.x = Math.sin(t * 0.2) * 0.12;

      // Core pulse with audio amplitude
      const coreScale = 1 + Math.sin(t * 2) * 0.08 + coreExtra;
      coreMesh.scale.setScalar(coreScale);

      // Fragment animation
      const { group, fragmentData } = fragments;
      for (let i = 0; i < group.children.length; i++) {
        const child = group.children[i];
        const d = fragmentData[i];
        const drift = Math.sin(t * d.driftSpeed + d.phase) * d.driftAmount;
        const dir = d.basePos.clone().normalize();
        child.position.copy(d.basePos).addScaledVector(dir, drift);
        child.position.applyAxisAngle(d.orbitAxis, t * d.rotSpeed * 0.15);
        child.rotation.x += 0.008 * d.rotSpeed;
        child.rotation.z += 0.006 * d.rotSpeed;
        child.material.opacity = 0.25 + Math.sin(t * d.driftSpeed * 2 + d.phase) * 0.2;
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // --- Cleanup ---
    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      // Dispose geometries
      icoGeo.dispose();
      glowGeo.dispose();
      coreGeo.dispose();
      particleGeo.dispose();
      // Dispose materials
      wireframeMat.dispose();
      glowMat.dispose();
      coreMat.dispose();
      outerGlowMat.dispose();
      particleMat.dispose();
      fragments.group.children.forEach(ch => ch.material.dispose());
    };
  }, [size]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      ref={containerRef}
      data-testid="holographic-avatar"
      className={className}
      style={{ width: '100%', height: '100%', ...style }}
    />
  );
};

export default HolographicAvatar;
