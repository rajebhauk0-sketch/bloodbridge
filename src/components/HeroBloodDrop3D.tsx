import { useEffect, useRef, useState } from 'react';
import { Droplets, HeartPulse } from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface HeroBloodDrop3DProps {
  pulseKey?: number;
  accentHex?: string;
  onDropPulse?: () => void;
}

const _rayPointer = new THREE.Vector2();
const _baseCoreColor = new THREE.Color('#E63946');
const _flashCoreColor = new THREE.Color('#FF6B6B');
const _workingColor = new THREE.Color();

export function HeroBloodDrop3D({
  pulseKey = 0,
  accentHex = '#E63946',
  onDropPulse,
}: HeroBloodDrop3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const manualPulseRef = useRef<number>(0);
  const onDropPulseRef = useRef(onDropPulse);
  const accentColorRef = useRef<string>(accentHex);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    onDropPulseRef.current = onDropPulse;
  }, [onDropPulse]);

  useEffect(() => {
    accentColorRef.current = accentHex;
  }, [accentHex]);

  useEffect(() => {
    if (pulseKey > 0) {
      manualPulseRef.current = 1;
    }
  }, [pulseKey]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const probeSupport = (): { supported: boolean; isSoftwareGl: boolean } => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return { supported: false, isSoftwareGl: true };
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) ?? '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        const isSoftware = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        return { supported: true, isSoftwareGl: isSoftware };
      } catch {
        return { supported: false, isSoftwareGl: true };
      }
    };

    const { supported, isSoftwareGl } = probeSupport();
    if (!supported) {
      setWebglFailed(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(container.clientWidth, 260);
    const height = Math.max(container.clientHeight, 260);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0.42, 5.15);
    camera.lookAt(0, 0.05, 0);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';

    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Studio 3-point lighting with warm key + cool fill + crimson rim
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.35);
    keyLight.position.set(4, 6, 4.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -2.5;
    keyLight.shadow.camera.right = 2.5;
    keyLight.shadow.camera.top = 2.5;
    keyLight.shadow.camera.bottom = -2.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xff4d5a, 1.65);
    rimLight.position.set(-4, 2.5, -3.5);
    scene.add(rimLight);

    // OrbitControls for full 360-degree mouse & touch drag
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.enableRotate = true;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.85;
    controls.minPolarAngle = Math.PI * 0.2;
    controls.maxPolarAngle = Math.PI * 0.8;
    controls.target.set(0, 0.05, 0);
    controls.update();

    // Composite 3D Hero Group
    const heroGroup = new THREE.Group();
    scene.add(heroGroup);

    // 1. Sculpted LatheGeometry Blood Drop Shell
    const dropPoints: THREE.Vector2[] = [];
    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const angle = t * Math.PI;
      const r =
        t < 0.02 || t > 0.99
          ? 0.001
          : Math.sin(angle) * Math.pow(1 - t * 0.58, 0.68) * 1.16;
      const y = (t - 0.36) * 2.5;
      dropPoints.push(new THREE.Vector2(Math.max(0, r), y));
    }

    const dropGeo = new THREE.LatheGeometry(dropPoints, 56);
    dropGeo.computeVertexNormals();

    const dropMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#DC2626'),
      roughness: 0.1,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      ior: 1.48,
      reflectivity: 0.92,
      sheen: 0.3,
      sheenColor: new THREE.Color('#FCA5A5'),
      transparent: true,
      opacity: 0.94,
    });

    const dropMesh = new THREE.Mesh(dropGeo, dropMat);
    dropMesh.castShadow = !isSoftwareGl;
    dropMesh.receiveShadow = true;
    heroGroup.add(dropMesh);

    // 2. Inner Arterial Core (beats with lub-dub rhythm)
    const coreGeo = new THREE.SphereGeometry(0.45, 32, 32);
    const coreMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#991B1B'),
      emissive: new THREE.Color('#E63946'),
      emissiveIntensity: 0.5,
      roughness: 0.35,
      metalness: 0.12,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.set(0, -0.24, 0);
    heroGroup.add(coreMesh);

    // 3. Medical Cross Accent Emblem embedded cleanly on front surface
    const crossGroup = new THREE.Group();
    const crossMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#FFFFFF'),
      emissive: new THREE.Color('#FEE2E2'),
      emissiveIntensity: 0.2,
      roughness: 0.25,
      metalness: 0.2,
    });
    const crossVGeo = new THREE.BoxGeometry(0.11, 0.34, 0.06);
    const crossHGeo = new THREE.BoxGeometry(0.34, 0.11, 0.06);
    const crossV = new THREE.Mesh(crossVGeo, crossMat);
    const crossH = new THREE.Mesh(crossHGeo, crossMat);
    crossGroup.add(crossV, crossH);
    crossGroup.position.set(0, -0.22, 0.96);
    dropMesh.add(crossGroup);

    // 4. Calibrated Titanium Telemetry Ring
    const ringGeo1 = new THREE.TorusGeometry(1.48, 0.025, 20, 88);
    const ringMat1 = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#CBD5E1'),
      metalness: 0.88,
      roughness: 0.2,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.set(Math.PI * 0.36, Math.PI * 0.12, 0);
    heroGroup.add(ring1);

    // 5. Secondary Crimson-Slate Precision Ring
    const ringGeo2 = new THREE.TorusGeometry(1.72, 0.018, 16, 88);
    const ringMat2 = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#475569'),
      metalness: 0.68,
      roughness: 0.32,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.set(-Math.PI * 0.32, Math.PI * 0.24, 0);
    heroGroup.add(ring2);

    // 6. Orbiting Oxygen & Platelet Micro-Nodes (5 nodes)
    const nodeGeo = new THREE.SphereGeometry(0.075, 18, 18);
    const nodeMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#FFFFFF'),
      emissive: new THREE.Color('#E63946'),
      emissiveIntensity: 0.32,
      roughness: 0.18,
      metalness: 0.15,
      clearcoat: 0.9,
    });
    const nodes: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) {
      const node = new THREE.Mesh(nodeGeo, nodeMat);
      nodes.push(node);
      heroGroup.add(node);
    }

    // 7. Expanding Arterial Ripple Ring on the base plane
    const pulseRingGeo = new THREE.RingGeometry(0.75, 0.84, 64);
    const pulseRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#E63946'),
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const pulseRing = new THREE.Mesh(pulseRingGeo, pulseRingMat);
    pulseRing.rotation.x = -Math.PI / 2;
    pulseRing.position.y = -1.52;
    scene.add(pulseRing);

    // Soft radial contact shadow beneath drop
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(128, 128, 10, 128, 128, 120);
      grad.addColorStop(0, 'rgba(0, 0, 0, 0.35)');
      grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.12)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 256, 256);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    shadowTex.colorSpace = THREE.SRGBColorSpace;
    const shadowGeo = new THREE.PlaneGeometry(2.65, 2.65);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.55;
    scene.add(shadowPlane);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Click/Tap Raycaster to trigger heartbeat pulse without interfering with drag
    const raycaster = new THREE.Raycaster();
    let pointerDownPos = { x: 0, y: 0, time: 0 };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY, time: performance.now() };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      const dt = performance.now() - pointerDownPos.time;
      // Treat as tap/click only if pointer barely moved
      if (Math.hypot(dx, dy) < 10 && dt < 400) {
        const rect = renderer.domElement.getBoundingClientRect();
        _rayPointer.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        _rayPointer.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
        raycaster.setFromCamera(_rayPointer, camera);
        const hits = raycaster.intersectObject(dropMesh, true);
        if (hits.length > 0) {
          manualPulseRef.current = 1;
          onDropPulseRef.current?.();
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // ResizeObserver keeps canvas aspect & resolution locked to container
    const updateSize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 240);
      const h = Math.max(container.clientHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let pulseBurst = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      if (manualPulseRef.current > 0) {
        pulseBurst = 1;
        manualPulseRef.current = 0;
      }
      pulseBurst = Math.max(0, pulseBurst - delta * 1.45);

      // Update drop tint smoothly when user switches blood group
      _workingColor.set(accentColorRef.current || '#DC2626');
      dropMat.color.lerp(_workingColor, Math.min(1, delta * 5));

      if (!prefersReducedMotion) {
        // Lub-dub physiological heartbeat curve (~68 BPM)
        const beatPhase = (elapsed * 1.13) % 1;
        const lub = Math.exp(-Math.pow((beatPhase - 0.14) / 0.055, 2));
        const dub = Math.exp(-Math.pow((beatPhase - 0.3) / 0.045, 2)) * 0.6;
        const beatStrength = Math.max(lub, dub, pulseBurst);

        const dropScale = 1 + beatStrength * 0.065;
        dropMesh.scale.set(dropScale, dropScale, dropScale);
        dropMesh.rotation.y = elapsed * (0.45 + pulseBurst * 1.8);

        coreMat.emissive.copy(_baseCoreColor).lerp(_flashCoreColor, beatStrength);
        coreMat.emissiveIntensity = 0.45 + beatStrength * 1.1;

        heroGroup.position.y = Math.sin(elapsed * 1.45) * 0.09;

        ring1.rotation.z = elapsed * (0.32 + pulseBurst * 0.9);
        ring2.rotation.z = -elapsed * (0.24 + pulseBurst * 0.7);

        // Expanding ripple ring synced with heartbeat
        const rippleProgress = (beatPhase + 0.85) % 1;
        const rippleScale = 0.85 + rippleProgress * 1.35 + pulseBurst * 0.25;
        pulseRing.scale.set(rippleScale, rippleScale, 1);
        pulseRingMat.opacity = (1 - rippleProgress) * (0.35 + pulseBurst * 0.3);

        nodes.forEach((node, idx) => {
          const speed = 0.85 + pulseBurst * 1.4;
          const angle = elapsed * speed + (idx * Math.PI * 2) / nodes.length;
          const radius = idx % 2 === 0 ? 1.48 : 1.72;
          node.position.set(
            Math.cos(angle) * radius,
            Math.sin(angle * 1.25 + idx) * 0.55,
            Math.sin(angle) * radius
          );
        });
      } else {
        nodes.forEach((node, idx) => {
          const angle = (idx * Math.PI * 2) / nodes.length;
          node.position.set(Math.cos(angle) * 1.48, 0.2, Math.sin(angle) * 1.48);
        });
      }

      controls.update();
      renderer.render(scene, camera);

      if (prefersReducedMotion) return;
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      controls.dispose();

      dropGeo.dispose();
      dropMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      crossVGeo.dispose();
      crossHGeo.dispose();
      crossMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      pulseRingGeo.dispose();
      pulseRingMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        onClick={() => onDropPulseRef.current?.()}
        className="w-full h-full min-h-[260px] flex flex-col items-center justify-center p-6 cursor-pointer select-none"
      >
        <div className="relative w-28 h-28 rounded-full bg-gradient-to-br from-[#FF6B6B]/25 via-[#E63946]/20 to-slate-900 border border-[#E63946]/50 flex items-center justify-center shadow-lg">
          <Droplets className="w-14 h-14 text-[#E63946]" />
          <HeartPulse className="w-5 h-5 text-white absolute bottom-3 right-3" />
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-label="Interactive 3D blood drop visualization"
      className="w-full h-full min-h-[260px] cursor-grab active:cursor-grabbing select-none"
    />
  );
}
