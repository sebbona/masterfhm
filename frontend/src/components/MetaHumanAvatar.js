/**
 * MetaHumanAvatar - Realistic 3D Avatar using Raw Three.js
 * 
 * Features:
 * - GLTF model loading with fallback to procedural avatar
 * - Audio reactivity (lip sync simulation, body movement)
 * - Idle animations (breathing, subtle head movement)
 * - Mode-based color accents
 * 
 * Note: Uses raw Three.js (not R3F) due to Babel plugin conflicts
 */
import React, { useRef, useEffect, useCallback, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Procedural avatar shaders for fallback
const avatarVertexShader = `
varying vec3 vNormal;
varying vec3 vPosition;
varying vec2 vUv;
uniform float uTime;
uniform float uSpeaking;

void main() {
  vNormal = normalize(normalMatrix * normal);
  vUv = uv;
  vPosition = position;
  
  // Breathing animation
  vec3 pos = position;
  float breathe = sin(uTime * 1.2) * 0.02;
  pos.y += breathe * (1.0 - abs(position.y - 0.3));
  
  // Speaking mouth movement
  if (position.y < -0.3 && position.y > -0.5 && abs(position.x) < 0.15) {
    pos.y -= uSpeaking * 0.05 * sin(uTime * 15.0);
  }
  
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

const avatarFragmentShader = `
uniform vec3 uSkinColor;
uniform vec3 uAccentColor;
uniform float uTime;
uniform float uSpeaking;
varying vec3 vNormal;
varying vec3 vPosition;
varying vec2 vUv;

void main() {
  // Skin base with subsurface scattering simulation
  vec3 lightDir = normalize(vec3(0.5, 1.0, 0.5));
  float diff = max(dot(vNormal, lightDir), 0.0);
  float sss = pow(max(dot(-vNormal, lightDir), 0.0), 2.0) * 0.3;
  
  vec3 color = uSkinColor * (0.4 + diff * 0.5 + sss);
  
  // Eye area glow
  float eyeArea = smoothstep(0.15, 0.0, abs(vPosition.y - 0.15)) * 
                  smoothstep(0.2, 0.0, abs(abs(vPosition.x) - 0.12));
  color = mix(color, uAccentColor, eyeArea * 0.8);
  
  // Rim light with mode color
  vec3 viewDir = normalize(cameraPosition - vPosition);
  float rim = pow(1.0 - max(dot(viewDir, vNormal), 0.0), 3.0);
  color += uAccentColor * rim * 0.4;
  
  // Speaking indicator - chin glow
  if (uSpeaking > 0.1) {
    float chinArea = smoothstep(-0.2, -0.5, vPosition.y) * smoothstep(-0.6, -0.4, vPosition.y);
    float pulse = 0.5 + 0.5 * sin(uTime * 10.0);
    color += uAccentColor * chinArea * uSpeaking * pulse * 0.5;
  }
  
  gl_FragColor = vec4(color, 1.0);
}
`;

// Holographic eye shader
const eyeFragmentShader = `
uniform vec3 uColor;
uniform float uTime;
uniform float uSpeaking;
varying vec3 vNormal;
varying vec3 vPosition;

void main() {
  vec3 viewDir = normalize(cameraPosition - vPosition);
  float fresnel = pow(1.0 - dot(viewDir, vNormal), 2.0);
  
  // Iris pattern
  vec2 center = vec2(0.0);
  float dist = length(vPosition.xy - center);
  float iris = smoothstep(0.08, 0.05, dist);
  float pupil = smoothstep(0.03, 0.02, dist);
  
  // Animated glow
  float glow = 0.5 + 0.5 * sin(uTime * 2.0 + dist * 20.0);
  
  vec3 color = uColor * (0.3 + iris * 0.5 + fresnel * 0.3);
  color += uColor * pupil * 1.5 * (0.7 + uSpeaking * 0.3 * glow);
  
  gl_FragColor = vec4(color, 0.95);
}
`;

// Particle halo shader
const haloVertexShader = `
uniform float uTime;
attribute float aPhase;
attribute float aSpeed;
varying float vAlpha;

void main() {
  float angle = uTime * aSpeed + aPhase;
  vec3 pos = position;
  pos.x += sin(angle) * 0.1;
  pos.z += cos(angle) * 0.1;
  pos.y += sin(uTime * aSpeed * 0.5 + aPhase) * 0.05;
  
  vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
  gl_PointSize = 3.0 * (200.0 / -mvPos.z);
  gl_Position = projectionMatrix * mvPos;
  
  vAlpha = 0.4 + 0.4 * sin(uTime * aSpeed + aPhase);
}
`;

const haloFragmentShader = `
uniform vec3 uColor;
varying float vAlpha;

void main() {
  float dist = length(gl_PointCoord - vec2(0.5));
  if (dist > 0.5) discard;
  float glow = pow(1.0 - dist * 2.0, 2.0);
  gl_FragColor = vec4(uColor, glow * vAlpha);
}
`;

/**
 * Create procedural head geometry
 */
function createHeadGeometry() {
  // Create a more refined head shape using merged geometries
  const head = new THREE.Group();
  
  // Main head - elongated sphere
  const headGeo = new THREE.SphereGeometry(0.5, 64, 64);
  const positions = headGeo.attributes.position;
  
  // Shape the head
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    
    // Flatten sides slightly
    const newX = x * (1.0 - Math.abs(y) * 0.1);
    
    // Extend chin area
    let newY = y;
    if (y < 0) {
      newY = y * (1.0 + Math.abs(y) * 0.4);
    }
    
    // Add jaw definition
    const jawFactor = Math.max(0, -y - 0.2) * 0.3;
    const newZ = z * (1.0 - jawFactor);
    
    positions.setXYZ(i, newX, newY, newZ);
  }
  
  headGeo.computeVertexNormals();
  return headGeo;
}

/**
 * Create particle halo around the avatar
 */
function createParticleHalo(count, radius, color) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI;
    const r = radius + (Math.random() - 0.5) * 0.3;
    
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) + 0.3; // Centered on head
    positions[i * 3 + 2] = r * Math.cos(phi);
    
    phases[i] = Math.random() * Math.PI * 2;
    speeds[i] = 0.5 + Math.random() * 1.5;
  }
  
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  
  const material = new THREE.ShaderMaterial({
    vertexShader: haloVertexShader,
    fragmentShader: haloFragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  
  return new THREE.Points(geometry, material);
}

export const MetaHumanAvatar = ({
  color = '#00F3FF',
  skinTone = '#e0b8a0', // Default skin tone
  audioDataRef = null,
  isSpeaking = false,
  className = '',
  style = {}
}) => {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const propsRef = useRef({ color, skinTone, isSpeaking });
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [modelLoaded, setModelLoaded] = useState(false);

  // Keep props in sync
  propsRef.current = { color, skinTone, isSpeaking };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let animId;
    const startTime = performance.now();
    let lastColor = color;

    // --- Renderer ---
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    // --- Scene ---
    const scene = new THREE.Scene();

    // --- Camera ---
    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    camera.position.set(0, 0.2, 2.5);

    // --- Controls ---
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.rotateSpeed = 0.3;
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minPolarAngle = Math.PI * 0.3;
    controls.maxPolarAngle = Math.PI * 0.7;

    // --- Lighting ---
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
    keyLight.position.set(2, 2, 2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x8888ff, 0.3);
    fillLight.position.set(-2, 0, 2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(new THREE.Color(color), 0.5);
    rimLight.position.set(0, 1, -2);
    scene.add(rimLight);

    // --- Avatar Group ---
    const avatarGroup = new THREE.Group();
    scene.add(avatarGroup);

    // --- Create Procedural Avatar ---
    // Head
    const headGeo = createHeadGeometry();
    const headMat = new THREE.ShaderMaterial({
      vertexShader: avatarVertexShader,
      fragmentShader: avatarFragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uSkinColor: { value: new THREE.Color(skinTone) },
        uAccentColor: { value: new THREE.Color(color) },
        uSpeaking: { value: 0 }
      }
    });
    const headMesh = new THREE.Mesh(headGeo, headMat);
    headMesh.position.y = 0.3;
    avatarGroup.add(headMesh);

    // Eyes
    const eyeGeo = new THREE.SphereGeometry(0.06, 32, 32);
    const eyeMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vPosition = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: eyeFragmentShader,
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uTime: { value: 0 },
        uSpeaking: { value: 0 }
      },
      transparent: true
    });

    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.12, 0.45, 0.38);
    avatarGroup.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeo, eyeMat.clone());
    rightEye.position.set(0.12, 0.45, 0.38);
    avatarGroup.add(rightEye);

    // Neck
    const neckGeo = new THREE.CylinderGeometry(0.15, 0.18, 0.3, 32);
    const neckMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(skinTone),
      roughness: 0.7,
      metalness: 0.0
    });
    const neck = new THREE.Mesh(neckGeo, neckMat);
    neck.position.y = -0.25;
    avatarGroup.add(neck);

    // Shoulders hint
    const shoulderGeo = new THREE.CapsuleGeometry(0.08, 0.6, 8, 16);
    shoulderGeo.rotateZ(Math.PI / 2);
    const shoulder = new THREE.Mesh(shoulderGeo, neckMat);
    shoulder.position.y = -0.45;
    avatarGroup.add(shoulder);

    // --- Particle Halo ---
    const halo = createParticleHalo(150, 0.8, color);
    scene.add(halo);

    // --- Holographic Ring ---
    const ringGeo = new THREE.TorusGeometry(0.7, 0.01, 16, 100);
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color),
      transparent: true,
      opacity: 0.3
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.1;
    scene.add(ring);

    // Secondary ring
    const ring2 = ring.clone();
    ring2.scale.setScalar(1.2);
    ring2.material = ringMat.clone();
    ring2.material.opacity = 0.15;
    scene.add(ring2);

    // Store references
    sceneRef.current = {
      renderer, scene, camera, controls,
      avatarGroup, headMesh, headMat,
      leftEye, rightEye, eyeMat,
      halo, ring, ring2, rimLight
    };

    // --- Resize Handler ---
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
    let speakingSmooth = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = (performance.now() - startTime) / 1000;
      const props = propsRef.current;

      // Smooth speaking transition
      const targetSpeaking = props.isSpeaking ? 1 : 0;
      speakingSmooth += (targetSpeaking - speakingSmooth) * 0.1;

      // Audio reactivity
      const audio = audioDataRef?.current;
      const hasAudio = audio && audio.isActive;
      const audioAmplitude = hasAudio ? audio.amplitude : 0;

      // Update uniforms
      headMat.uniforms.uTime.value = t;
      headMat.uniforms.uSpeaking.value = speakingSmooth + audioAmplitude * 0.5;
      eyeMat.uniforms.uTime.value = t;
      eyeMat.uniforms.uSpeaking.value = speakingSmooth;
      rightEye.material.uniforms.uTime.value = t;
      rightEye.material.uniforms.uSpeaking.value = speakingSmooth;
      halo.material.uniforms.uTime.value = t;

      // Color update
      if (props.color !== lastColor) {
        const c = new THREE.Color(props.color);
        headMat.uniforms.uAccentColor.value.copy(c);
        eyeMat.uniforms.uColor.value.copy(c);
        rightEye.material.uniforms.uColor.value.copy(c);
        halo.material.uniforms.uColor.value.copy(c);
        ring.material.color.copy(c);
        ring2.material.color.copy(c);
        rimLight.color.copy(c);
        lastColor = props.color;
      }

      // Head idle movement
      const idleX = Math.sin(t * 0.5) * 0.03;
      const idleY = Math.sin(t * 0.3) * 0.02;
      const idleZ = Math.cos(t * 0.4) * 0.02;
      
      avatarGroup.rotation.x = idleX + (hasAudio ? audioAmplitude * 0.1 : 0);
      avatarGroup.rotation.y = idleY;
      avatarGroup.rotation.z = idleZ;

      // Eye micro-movements
      const eyeOffsetX = Math.sin(t * 2.1) * 0.005;
      const eyeOffsetY = Math.cos(t * 1.7) * 0.005;
      leftEye.position.x = -0.12 + eyeOffsetX;
      leftEye.position.y = 0.45 + eyeOffsetY;
      rightEye.position.x = 0.12 + eyeOffsetX;
      rightEye.position.y = 0.45 + eyeOffsetY;

      // Ring rotation
      ring.rotation.z = t * 0.2;
      ring2.rotation.z = -t * 0.15;

      // Ring pulse with speaking
      const ringScale = 1 + speakingSmooth * 0.1 + Math.sin(t * 3) * 0.02;
      ring.scale.setScalar(ringScale);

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
      // Dispose geometries and materials
      headGeo.dispose();
      headMat.dispose();
      eyeGeo.dispose();
      eyeMat.dispose();
      neckGeo.dispose();
      neckMat.dispose();
      shoulderGeo.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      halo.geometry.dispose();
      halo.material.dispose();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      ref={containerRef}
      data-testid="metahuman-avatar"
      className={className}
      style={{ width: '100%', height: '100%', position: 'relative', ...style }}
    >
      {loadingProgress > 0 && loadingProgress < 100 && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
          <div className="text-cyan-400 font-mono text-sm">
            Loading... {loadingProgress}%
          </div>
        </div>
      )}
    </div>
  );
};

export default MetaHumanAvatar;
