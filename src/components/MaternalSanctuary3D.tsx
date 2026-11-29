import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import { Patient, VoiceLangCode } from '../types';
import { UI_STRINGS } from '../utils/i18n';

interface MaternalSanctuary3DProps {
  patient: Patient;
  voiceLang: VoiceLangCode;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onChangePresentation?: (presentation: Patient['presentation']) => void;
}

type CameraPreset = 'hero' | 'closeup' | 'top';

function detectSoftwareGl(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /llvmpipe|swiftshader|software|mesa|angle.*swiftshader|microsoft basic/i.test(
      rendererStr
    );
  } catch {
    return false;
  }
}

function createGamosaRibbonTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Ivory Muga weave base
    ctx.fillStyle = '#f8f2e4';
    ctx.fillRect(0, 0, 512, 128);

    // Subtle linen weave lines
    ctx.strokeStyle = 'rgba(182, 132, 44, 0.14)';
    ctx.lineWidth = 1;
    for (let y = 0; y < 128; y += 6) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Crimson Phulam Gamosa border bands
    ctx.fillStyle = '#a82436';
    ctx.fillRect(0, 12, 512, 10);
    ctx.fillRect(0, 106, 512, 10);

    // Gold accent threads
    ctx.fillStyle = '#c29236';
    ctx.fillRect(0, 26, 512, 3);
    ctx.fillRect(0, 99, 512, 3);

    // Traditional diamond Mirijim motifs
    for (let x = 16; x < 512; x += 32) {
      ctx.fillStyle = '#a82436';
      ctx.beginPath();
      ctx.moveTo(x, 42);
      ctx.lineTo(x + 12, 64);
      ctx.lineTo(x, 86);
      ctx.lineTo(x - 12, 64);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#f8f2e4';
      ctx.beginPath();
      ctx.moveTo(x, 53);
      ctx.lineTo(x + 5, 64);
      ctx.lineTo(x, 75);
      ctx.lineTo(x - 5, 64);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#c29236';
      ctx.beginPath();
      ctx.arc(x + 16, 64, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
    grad.addColorStop(0, 'rgba(32, 22, 14, 0.38)');
    grad.addColorStop(0.55, 'rgba(32, 22, 14, 0.14)');
    grad.addColorStop(1, 'rgba(32, 22, 14, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export const MaternalSanctuary3D: React.FC<MaternalSanctuary3DProps> = ({
  patient,
  voiceLang,
  isFullscreen,
  onToggleFullscreen,
  onChangePresentation,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('hero');
  const [previewPresentation, setPreviewPresentation] = useState<Patient['presentation']>(
    patient.presentation
  );

  // Refs synced to live React props so rAF loop reads current data without rebuilding WebGL
  const presentationRef = useRef<Patient['presentation']>(patient.presentation);
  const placentaRef = useRef<Patient['placenta']>(patient.placenta);
  const heartRateRef = useRef<number>(patient.heart);
  const presetRef = useRef<CameraPreset>('hero');
  const resetTriggerRef = useRef<number>(0);

  useEffect(() => {
    setPreviewPresentation(patient.presentation);
    presentationRef.current = patient.presentation;
  }, [patient.presentation]);

  useEffect(() => {
    placentaRef.current = patient.placenta;
  }, [patient.placenta]);

  useEffect(() => {
    heartRateRef.current = patient.heart;
  }, [patient.heart]);

  useEffect(() => {
    presetRef.current = cameraPreset;
  }, [cameraPreset]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(280, container.clientWidth);
    const height = Math.max(280, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#f5ede0');
    scene.fog = new THREE.FogExp2('#f5ede0', 0.045);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(0.2, 2.35, 5.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    const isSoftwareGl = detectSoftwareGl(renderer);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Environment reflections (kept on every device including software GL)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    // Warm Brahmaputra golden-hour three-point lighting
    const hemiLight = new THREE.HemisphereLight('#fff8ec', '#766148', 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff1d4', 1.85);
    keyLight.position.set(4.5, 6.8, 4.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 18;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#bfe9e2', 0.9);
    rimLight.position.set(-4.5, 3.2, -3.5);
    scene.add(rimLight);

    const warmInnerLight = new THREE.PointLight('#ffcf87', 1.4, 7.5, 1.8);
    warmInnerLight.position.set(0, 2.05, 0.2);
    scene.add(warmInnerLight);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 3.1;
    controls.maxDistance = 8.4;
    controls.minPolarAngle = 0.28;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.set(0, 1.85, 0);

    // Ground plane & soft radial contact shadow
    const floorGeo = new THREE.CircleGeometry(14, 48);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#efe5d3',
      roughness: 0.92,
      metalness: 0.02,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = !isSoftwareGl;
    scene.add(floor);

    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(3.2, 3.2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.005;
    scene.add(contactShadow);

    // === 1. Composite Assamese Brass Xorai & Phulam Gamosa Pedestal Group ===
    const xoraiGroup = new THREE.Group();
    const brassMat = new THREE.MeshStandardMaterial({
      color: '#c79942',
      metalness: 0.82,
      roughness: 0.26,
    });
    const darkBrassMat = new THREE.MeshStandardMaterial({
      color: '#8e6625',
      metalness: 0.72,
      roughness: 0.42,
    });
    const gamosaTex = createGamosaRibbonTexture(renderer.capabilities.getMaxAnisotropy());
    const gamosaMat = new THREE.MeshStandardMaterial({
      map: gamosaTex,
      roughness: 0.78,
      metalness: 0.04,
    });

    // Fluted Xorai profile using LatheGeometry
    const xoraiPoints = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(1.08, 0.0),
      new THREE.Vector2(1.02, 0.12),
      new THREE.Vector2(0.68, 0.26),
      new THREE.Vector2(0.36, 0.46),
      new THREE.Vector2(0.28, 0.68),
      new THREE.Vector2(0.42, 0.82),
      new THREE.Vector2(1.18, 0.95),
      new THREE.Vector2(1.26, 1.05),
      new THREE.Vector2(1.12, 1.08),
      new THREE.Vector2(0.75, 0.92),
      new THREE.Vector2(0.0, 0.86),
    ];
    const xoraiGeo = new THREE.LatheGeometry(xoraiPoints, 48);
    const xoraiMesh = new THREE.Mesh(xoraiGeo, brassMat);
    xoraiMesh.castShadow = !isSoftwareGl;
    xoraiMesh.receiveShadow = !isSoftwareGl;
    xoraiGroup.add(xoraiMesh);

    // Engraved waist ring collar
    const collarGeo = new THREE.TorusGeometry(0.37, 0.055, 14, 36);
    const collarMesh = new THREE.Mesh(collarGeo, darkBrassMat);
    collarMesh.rotation.x = Math.PI / 2;
    collarMesh.position.y = 0.56;
    xoraiGroup.add(collarMesh);

    // Phulam Gamosa textile drape band encircling the Xorai tray edge
    const gamosaBandGeo = new THREE.CylinderGeometry(1.27, 1.21, 0.17, 48, 1, true);
    const gamosaBand = new THREE.Mesh(gamosaBandGeo, gamosaMat);
    gamosaBand.position.y = 0.99;
    xoraiGroup.add(gamosaBand);

    // Instanced brass beads around the Xorai rim
    const beadCount = 28;
    const beadGeo = new THREE.SphereGeometry(0.036, 10, 10);
    const beadInst = new THREE.InstancedMesh(beadGeo, darkBrassMat, beadCount);
    const tmpObj = new THREE.Object3D();
    for (let i = 0; i < beadCount; i++) {
      const a = (i / beadCount) * Math.PI * 2;
      tmpObj.position.set(Math.cos(a) * 1.18, 1.09, Math.sin(a) * 1.18);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.updateMatrix();
      beadInst.setMatrixAt(i, tmpObj.matrix);
    }
    beadInst.instanceMatrix.needsUpdate = true;
    beadInst.computeBoundingSphere();
    xoraiGroup.add(beadInst);

    // 12 sculpted white-and-blush Kopou lotus petals cradling the sanctuary orb
    const petalShape = new THREE.Shape();
    petalShape.moveTo(0, 0);
    petalShape.quadraticCurveTo(0.24, 0.25, 0.14, 0.62);
    petalShape.quadraticCurveTo(0, 0.78, -0.14, 0.62);
    petalShape.quadraticCurveTo(-0.24, 0.25, 0, 0);
    const petalGeo = new THREE.ExtrudeGeometry(petalShape, {
      depth: 0.035,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    });
    const petalMat = new THREE.MeshStandardMaterial({
      color: '#fff8f2',
      roughness: 0.45,
      metalness: 0.04,
      emissive: '#f5d5cf',
      emissiveIntensity: 0.12,
    });
    const petalCount = 12;
    for (let i = 0; i < petalCount; i++) {
      const angle = (i / petalCount) * Math.PI * 2;
      const petalPivot = new THREE.Group();
      petalPivot.rotation.y = angle;
      const petalMesh = new THREE.Mesh(petalGeo, petalMat);
      petalMesh.position.set(0, 0.94, 0.72);
      petalMesh.rotation.x = 0.78;
      petalPivot.add(petalMesh);
      xoraiGroup.add(petalPivot);
    }

    scene.add(xoraiGroup);

    // === 2. Translucent Amniotic Sanctuary Dome & Heartbeat Harmonic Rings ===
    const sanctuaryGroup = new THREE.Group();
    sanctuaryGroup.position.set(0, 2.08, 0);
    scene.add(sanctuaryGroup);

    const domeGeo = new THREE.SphereGeometry(1.02, 42, 32);
    const domeMat = isSoftwareGl
      ? new THREE.MeshPhysicalMaterial({
          color: '#fff6e8',
          roughness: 0.16,
          metalness: 0.05,
          transparent: true,
          opacity: 0.24,
          clearcoat: 0.6,
          depthWrite: false,
        })
      : new THREE.MeshPhysicalMaterial({
          color: '#fff8ec',
          roughness: 0.12,
          metalness: 0.02,
          transmission: 0.56,
          thickness: 0.4,
          ior: 1.32,
          transparent: true,
          opacity: 0.42,
          clearcoat: 0.75,
          depthWrite: false,
        });
    const domeMesh = new THREE.Mesh(domeGeo, domeMat);
    sanctuaryGroup.add(domeMesh);

    // Inner warm glow halo ring & outer teal pulse ring (driven by live FHR bpm)
    const ringGeo1 = new THREE.TorusGeometry(1.24, 0.018, 12, 64);
    const ringMat1 = new THREE.MeshStandardMaterial({
      color: '#0f6b63',
      emissive: '#0f6b63',
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.4,
    });
    const pulseRing1 = new THREE.Mesh(ringGeo1, ringMat1);
    pulseRing1.rotation.x = Math.PI / 2.25;
    sanctuaryGroup.add(pulseRing1);

    const ringGeo2 = new THREE.TorusGeometry(1.38, 0.012, 12, 64);
    const ringMat2 = new THREE.MeshStandardMaterial({
      color: '#c29236',
      emissive: '#b6842c',
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.7,
    });
    const pulseRing2 = new THREE.Mesh(ringGeo2, ringMat2);
    pulseRing2.rotation.x = Math.PI / 1.85;
    pulseRing2.rotation.y = 0.4;
    sanctuaryGroup.add(pulseRing2);

    // Soft Placenta Crescent Cushion (moves dynamically for Anterior / Posterior / Low-lying)
    const placentaGeo = new THREE.SphereGeometry(0.42, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.48);
    const placentaMat = new THREE.MeshStandardMaterial({
      color: '#c95c66',
      roughness: 0.62,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    const placentaPivot = new THREE.Group();
    const placentaMesh = new THREE.Mesh(placentaGeo, placentaMat);
    placentaMesh.scale.set(1.1, 0.45, 1.1);
    placentaMesh.position.set(0, 0.84, 0);
    placentaPivot.add(placentaMesh);
    sanctuaryGroup.add(placentaPivot);

    // === 3. Composite Artistic Sculptural Fetal Form (10 parts) ===
    const fetalPivot = new THREE.Group();
    sanctuaryGroup.add(fetalPivot);

    const fetalMat = new THREE.MeshStandardMaterial({
      color: '#f5dcc5',
      roughness: 0.38,
      metalness: 0.04,
      emissive: '#d89b72',
      emissiveIntensity: 0.12,
    });
    const fetalWarmMat = new THREE.MeshStandardMaterial({
      color: '#ecc7aa',
      roughness: 0.42,
      metalness: 0.03,
    });

    // Head (positioned at bottom for Cephalic default: y = -0.34)
    const headGeo = new THREE.SphereGeometry(0.24, 24, 20);
    const headMesh = new THREE.Mesh(headGeo, fetalMat);
    headMesh.position.set(0.05, -0.34, 0.04);
    headMesh.scale.set(0.95, 1.08, 0.96);
    fetalPivot.add(headMesh);

    // Subtle neck connector
    const neckGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.14, 16);
    const neckMesh = new THREE.Mesh(neckGeo, fetalWarmMat);
    neckMesh.position.set(0.02, -0.13, 0.0);
    neckMesh.rotation.z = -0.18;
    fetalPivot.add(neckMesh);

    // Curved torso
    const torsoGeo = new THREE.CapsuleGeometry(0.21, 0.36, 12, 20);
    const torsoMesh = new THREE.Mesh(torsoGeo, fetalMat);
    torsoMesh.position.set(-0.08, 0.14, -0.04);
    torsoMesh.rotation.z = -0.25;
    fetalPivot.add(torsoMesh);

    // Sculptural curved dorsal spine arc
    const spineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, -0.22, -0.06),
      new THREE.Vector3(-0.22, 0.05, -0.09),
      new THREE.Vector3(-0.18, 0.34, -0.06),
      new THREE.Vector3(0.05, 0.44, 0.02),
    ]);
    const spineGeo = new THREE.TubeGeometry(spineCurve, 24, 0.075, 12, false);
    const spineMesh = new THREE.Mesh(spineGeo, fetalWarmMat);
    fetalPivot.add(spineMesh);

    // Tucked arms (left & right)
    const armGeo = new THREE.CapsuleGeometry(0.058, 0.22, 8, 12);
    const leftArm = new THREE.Mesh(armGeo, fetalWarmMat);
    leftArm.position.set(0.14, -0.02, 0.14);
    leftArm.rotation.set(0.4, 0.2, 0.85);
    fetalPivot.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, fetalWarmMat);
    rightArm.position.set(0.14, -0.02, -0.12);
    rightArm.rotation.set(-0.4, -0.2, 0.85);
    fetalPivot.add(rightArm);

    // Tucked thighs & calves
    const legGeo = new THREE.CapsuleGeometry(0.068, 0.24, 8, 12);
    const leftLeg = new THREE.Mesh(legGeo, fetalWarmMat);
    leftLeg.position.set(0.16, 0.3, 0.12);
    leftLeg.rotation.set(0.3, 0.1, -0.95);
    fetalPivot.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeo, fetalWarmMat);
    rightLeg.position.set(0.16, 0.3, -0.12);
    rightLeg.rotation.set(-0.3, -0.1, -0.95);
    fetalPivot.add(rightLeg);

    // Glowing gentle heartbeat core inside chest
    const heartCoreGeo = new THREE.SphereGeometry(0.075, 16, 16);
    const heartCoreMat = new THREE.MeshStandardMaterial({
      color: '#a82436',
      emissive: '#e03e52',
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });
    const heartCore = new THREE.Mesh(heartCoreGeo, heartCoreMat);
    heartCore.position.set(0.04, 0.04, 0.09);
    fetalPivot.add(heartCore);

    // Flowing umbilical ribbon
    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08, 0.14, 0.12),
      new THREE.Vector3(0.34, 0.26, 0.24),
      new THREE.Vector3(0.28, 0.56, 0.06),
      new THREE.Vector3(0.02, 0.72, -0.04),
    ]);
    const cordGeo = new THREE.TubeGeometry(cordCurve, 28, 0.026, 10, false);
    const cordMat = new THREE.MeshStandardMaterial({
      color: '#d87a7a',
      roughness: 0.45,
      metalness: 0.08,
    });
    const cordMesh = new THREE.Mesh(cordGeo, cordMat);
    fetalPivot.add(cordMesh);

    // === 4. Floating Golden Muga & Kopou Motes (InstancedMesh) ===
    const moteCount = 44;
    const moteGeo = new THREE.SphereGeometry(0.026, 8, 8);
    const moteMat = new THREE.MeshStandardMaterial({
      color: '#f5d28c',
      emissive: '#e4b252',
      emissiveIntensity: 0.65,
      roughness: 0.2,
    });
    const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    const moteSeeds: { r: number; y: number; speed: number; phase: number; s: number }[] = [];
    for (let i = 0; i < moteCount; i++) {
      moteSeeds.push({
        r: 1.55 + (i % 7) * 0.26,
        y: 0.55 + ((i * 37) % 100) * 0.026,
        speed: 0.14 + (i % 5) * 0.045,
        phase: (i / moteCount) * Math.PI * 2,
        s: 0.55 + (i % 4) * 0.22,
      });
    }
    scene.add(motes);

    // Pre-allocated scratch vectors/matrices outside rAF
    const dummy = new THREE.Object3D();
    const desiredCamPos = new THREE.Vector3(0.2, 2.35, 5.4);
    const desiredTarget = new THREE.Vector3(0, 1.85, 0);
    let lastPreset: CameraPreset = 'hero';
    let lastResetCount = resetTriggerRef.current;
    let cameraLerping = false;

    const clock = new THREE.Clock();
    let rafId = 0;
    let disposed = false;

    const afterDraw = (fn: () => void) => {
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(fn);
        return;
      }
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          gl.flush();
          const poll = () => {
            if (disposed) {
              gl.deleteSync(sync);
              return;
            }
            const status = gl.clientWaitSync(sync, 0, 0);
            if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED) {
              gl.deleteSync(sync);
              rafId = requestAnimationFrame(fn);
            } else {
              window.setTimeout(poll, 16);
            }
          };
          window.setTimeout(poll, 16);
          return;
        }
      }
      window.setTimeout(() => {
        if (!disposed) rafId = requestAnimationFrame(fn);
      }, 32);
    };

    const animate = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;

      // Smoothly orient fetal form to match Cephalic / Breech / Transverse
      const pres = presentationRef.current;
      const targetRotZ = pres === 'Breech' ? Math.PI : pres === 'Transverse' ? Math.PI * 0.5 : 0;
      fetalPivot.rotation.z = THREE.MathUtils.damp(fetalPivot.rotation.z, targetRotZ, 4.5, dt);
      fetalPivot.rotation.y = Math.sin(t * 0.45) * 0.24;
      fetalPivot.position.y = Math.sin(t * 1.15) * 0.045;

      // Orient placenta cushion based on Anterior / Posterior / Low-lying
      const plac = placentaRef.current;
      const targetPlacX = plac === 'Anterior' ? 0.95 : plac === 'Posterior' ? -0.95 : Math.PI * 0.85;
      placentaPivot.rotation.x = THREE.MathUtils.damp(placentaPivot.rotation.x, targetPlacX, 4.0, dt);

      // Heartbeat pulse synced to live fetal heart rate (bpm)
      const bpm = Math.max(70, Math.min(200, heartRateRef.current || 140));
      const beatFreq = (bpm / 60) * Math.PI * 2;
      const beatWave = Math.pow(Math.max(0, Math.sin(t * beatFreq * 0.5)), 6);
      const heartScale = 1 + beatWave * 0.26;
      heartCore.scale.setScalar(heartScale);
      heartCoreMat.emissiveIntensity = 0.65 + beatWave * 1.1;

      const ringScale = 1 + beatWave * 0.032;
      pulseRing1.scale.setScalar(ringScale);
      pulseRing1.rotation.z = t * 0.22;
      pulseRing2.rotation.z = -t * 0.16;

      // Update floating golden motes
      for (let i = 0; i < moteCount; i++) {
        const s = moteSeeds[i];
        const a = s.phase + t * s.speed;
        dummy.position.set(
          Math.cos(a) * s.r,
          s.y + Math.sin(t * 0.9 + s.phase) * 0.14,
          Math.sin(a) * s.r
        );
        dummy.scale.setScalar(s.s * (0.85 + Math.sin(t * 2 + s.phase) * 0.15));
        dummy.updateMatrix();
        motes.setMatrixAt(i, dummy.matrix);
      }
      motes.instanceMatrix.needsUpdate = true;
      motes.computeBoundingSphere();

      // Camera preset transitions
      if (presetRef.current !== lastPreset || resetTriggerRef.current !== lastResetCount) {
        lastPreset = presetRef.current;
        lastResetCount = resetTriggerRef.current;
        cameraLerping = true;
        if (lastPreset === 'closeup') {
          desiredCamPos.set(0.15, 2.2, 3.65);
          desiredTarget.set(0, 2.05, 0);
        } else if (lastPreset === 'top') {
          desiredCamPos.set(0, 5.2, 2.35);
          desiredTarget.set(0, 1.85, 0);
        } else {
          desiredCamPos.set(0.2, 2.35, 5.4);
          desiredTarget.set(0, 1.85, 0);
        }
      }

      if (cameraLerping) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, 5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, 5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, 5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTarget.x, 5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTarget.y, 5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTarget.z, 5, dt);
        if (camera.position.distanceTo(desiredCamPos) < 0.04) {
          cameraLerping = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);
      afterDraw(animate);
    };

    const onPointerDown = () => {
      cameraLerping = false;
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const resizeObserver = new ResizeObserver(() => {
      if (!container || disposed) return;
      const w = Math.max(240, container.clientWidth);
      const h = Math.max(240, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      controls.dispose();
      pmrem.dispose();
      envTex.dispose();
      gamosaTex.dispose();
      shadowTex.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      renderer.dispose();
    };
  }, [isFullscreen]);

  const strings = UI_STRINGS[voiceLang];

  const handleSelectPresentation = (pres: Patient['presentation']) => {
    setPreviewPresentation(pres);
    presentationRef.current = pres;
    onChangePresentation?.(pres);
  };

  const handleResetView = () => {
    setCameraPreset('hero');
    presetRef.current = 'hero';
    resetTriggerRef.current += 1;
  };

  const wrapperClass = isFullscreen
    ? 'fixed inset-0 z-50 w-screen h-screen bg-[#f5ede0] overflow-hidden'
    : 'relative w-full h-[380px] sm:h-[430px] rounded-2xl overflow-hidden border border-[#e5dccd] bg-[#f5ede0]';

  return (
    <div className={wrapperClass}>
      {/* Full-bleed WebGL Canvas Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top minimal title & expand button (solid-translucent rgba, no backdrop-filter over WebGL) */}
      <div className="absolute top-3.5 left-3.5 right-3.5 flex items-start justify-between gap-3 pointer-events-none">
        <div
          className="pointer-events-auto rounded-xl px-3.5 py-2.5 text-[#faf6ee] max-w-md"
          style={{ backgroundColor: 'rgba(23, 42, 40, 0.88)' }}
        >
          <div className="text-[11px] uppercase tracking-[0.14em] text-[#e7c582] font-semibold">
            {patient.name} • {patient.weeks}w • {patient.heart} bpm
          </div>
          <div className="font-serif-display text-[15px] sm:text-[17px] font-semibold leading-snug mt-0.5">
            {strings.sanctuaryTitle}
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleFullscreen}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12px] font-semibold text-[#faf6ee] cursor-pointer transition hover:opacity-95"
          style={{ backgroundColor: 'rgba(23, 42, 40, 0.88)' }}
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="w-4 h-4 text-[#e7c582]" />
              {strings.sanctuaryCollapse}
            </>
          ) : (
            <>
              <Maximize2 className="w-4 h-4 text-[#e7c582]" />
              {strings.sanctuaryExpand}
            </>
          )}
        </button>
      </div>

      {/* Compact Collapsible Bottom Control Dock (<= 15% height, solid rgba, no backdrop-filter) */}
      <div className="absolute bottom-3 left-3 right-3 flex flex-col items-center pointer-events-none">
        <div
          className="pointer-events-auto w-full max-w-2xl rounded-xl text-[#faf6ee] overflow-hidden"
          style={{ backgroundColor: 'rgba(23, 42, 40, 0.9)' }}
        >
          <div className="flex items-center justify-between px-3.5 py-2 border-b border-[rgba(255,255,255,0.1)]">
            <div className="text-[12px] font-semibold text-[#e7c582]">
              {previewPresentation} • Placenta: {patient.placenta} • Fluid: {patient.fluid}
            </div>
            <button
              type="button"
              onClick={() => setDockOpen((prev) => !prev)}
              className="inline-flex items-center gap-1 text-[11px] text-[#d6e2df] hover:text-white cursor-pointer"
            >
              {dockOpen ? (
                <>
                  Hide <ChevronDown className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  Controls <ChevronUp className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>

          {dockOpen && (
            <div className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
              {/* Presentation Toggle */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['Cephalic', 'Breech', 'Transverse'] as const).map((pres) => (
                  <button
                    key={pres}
                    type="button"
                    onClick={() => handleSelectPresentation(pres)}
                    className={`px-2.5 py-1.5 rounded-lg text-[12px] font-semibold cursor-pointer transition ${
                      previewPresentation === pres
                        ? 'bg-[#a82436] text-white'
                        : 'bg-[rgba(255,255,255,0.1)] text-[#e5efe9] hover:bg-[rgba(255,255,255,0.18)]'
                    }`}
                  >
                    {pres}
                  </button>
                ))}
              </div>

              {/* Camera Angle Presets & Reset */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['hero', 'closeup', 'top'] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCameraPreset(preset)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold capitalize cursor-pointer transition ${
                      cameraPreset === preset
                        ? 'bg-[#b6842c] text-[#172a28]'
                        : 'bg-[rgba(255,255,255,0.1)] text-[#e5efe9] hover:bg-[rgba(255,255,255,0.18)]'
                    }`}
                  >
                    {preset === 'closeup' ? 'Close-Up' : preset}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleResetView}
                  title="Reset camera view"
                  className="p-1.5 rounded-lg bg-[rgba(255,255,255,0.1)] hover:bg-[rgba(255,255,255,0.2)] text-[#faf6ee] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
