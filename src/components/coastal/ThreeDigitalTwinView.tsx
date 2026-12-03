import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { CoastalTelemetry, WallPerimeterSummary } from '../../lib/coastalDefenseEngine';
import type { TelemetrySnapshot } from '../../lib/energyEngine';

interface ThreeDigitalTwinViewProps {
  coastal: CoastalTelemetry;
  energy: TelemetrySnapshot;
  wallPerimeter?: WallPerimeterSummary;
}

interface SelectedObjectInfo {
  id: string;
  name: string;
  category: 'Ocean' | 'Barrier' | 'Camera' | 'Sensor' | 'WEC';
  metrics: Array<{ label: string; value: string }>;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const ThreeDigitalTwinView: React.FC<ThreeDigitalTwinViewProps> = ({
  coastal,
  energy,
  wallPerimeter,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const coastalRef = useRef(coastal);
  const energyRef = useRef(energy);
  const wallRef = useRef(wallPerimeter);
  const weatherOverlayRef = useRef(true);
  const [weatherOverlay, setWeatherOverlay] = useState(true);
  const [showControls, setShowControls] = useState(true);
  const [selectedTarget, setSelectedTarget] = useState<Omit<SelectedObjectInfo, 'metrics'>>({
    id: 'BARRIER-MAIN',
    name: 'Hydraulic Seawall Barrier Array',
    category: 'Barrier',
  });

  const selectedMetrics: Array<{ label: string; value: string }> =
    selectedTarget.category === 'WEC'
      ? [
          { label: 'Wave Height', value: `${coastal.waveHeightM.toFixed(2)} m` },
          { label: 'WEC Array Power', value: `${energy.wave.activePowerKw.toFixed(1)} kW` },
          { label: 'Turbine Status', value: energy.wave.turbineStatus },
        ]
      : selectedTarget.category === 'Barrier'
        ? [
            { label: 'Status', value: coastal.barrierStatus },
            { label: 'Water Level', value: `${coastal.waterLevelM.toFixed(2)} m` },
            { label: 'Closest Human', value: `${wallPerimeter?.closestDistanceM.toFixed(1) ?? '14.6'} m` },
          ]
        : selectedTarget.category === 'Camera'
          ? [
              { label: 'Feed Status', value: 'Online · Recording' },
              {
                label: 'AI Vision',
                value: wallPerimeter && wallPerimeter.breachCount > 0 ? 'Near-Wall Human Breach' : 'Perimeter Clear',
              },
              { label: 'Wind Speed', value: `${coastal.windSpeedMs.toFixed(1)} m/s` },
            ]
          : [
              { label: 'Water Level', value: `${coastal.waterLevelM.toFixed(2)} m` },
              { label: 'Rainfall', value: `${coastal.rainfallMmHr.toFixed(1)} mm/h` },
              { label: 'Pressure', value: `${coastal.pressureHpa} hPa` },
            ];

  useEffect(() => {
    coastalRef.current = coastal;
  }, [coastal]);

  useEffect(() => {
    energyRef.current = energy;
  }, [energy]);

  useEffect(() => {
    wallRef.current = wallPerimeter;
  }, [wallPerimeter]);

  useEffect(() => {
    weatherOverlayRef.current = weatherOverlay;
  }, [weatherOverlay]);

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  const resetCameraPreset = (preset: 'overview' | 'barrier' | 'offshore') => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    if (preset === 'barrier') {
      cam.position.set(14, 9, 16);
      ctrl.target.set(0, 1.5, 0);
    } else if (preset === 'offshore') {
      cam.position.set(-18, 10, 18);
      ctrl.target.set(-7, 0.5, 0);
    } else {
      cam.position.set(22, 16, 24);
      ctrl.target.set(0, 1, 0);
    }
    ctrl.update();
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(320, container.clientWidth);
    const height = Math.max(420, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070b12);
    scene.fog = new THREE.FogExp2(0x070b12, 0.016);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 220);
    camera.position.set(22, 16, 24);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.12;
    controls.minDistance = 8;
    controls.maxDistance = 58;
    controls.target.set(0, 1, 0);
    controls.update();
    controlsRef.current = controls;

    // 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x0f172a, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.8);
    keyLight.position.set(18, 28, 16);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -25;
    keyLight.shadow.camera.right = 25;
    keyLight.shadow.camera.top = 25;
    keyLight.shadow.camera.bottom = -25;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x06b6d4, 0.9);
    rimLight.position.set(-22, 12, -14);
    scene.add(rimLight);

    const disposables: Array<{ dispose: () => void }> = [];
    const clickables: THREE.Object3D[] = [];

    // 1. Coastal Land Mass (Right Side x >= 1)
    const landGeo = new THREE.BoxGeometry(24, 2.4, 34);
    const landMat = new THREE.MeshStandardMaterial({ color: 0x162032, roughness: 0.85, metalness: 0.1 });
    const landMesh = new THREE.Mesh(landGeo, landMat);
    landMesh.position.set(13, -0.2, 0);
    landMesh.receiveShadow = true;
    scene.add(landMesh);
    disposables.push(landGeo, landMat);

    // 2. Dynamic Ocean Surface (Left Side x < 2)
    const oceanGeo = new THREE.PlaneGeometry(32, 34, 24, 24);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanBaseY = new Float32Array(oceanGeo.attributes.position.count);
    for (let i = 0; i < oceanBaseY.length; i++) {
      oceanBaseY[i] = oceanGeo.attributes.position.getY(i);
    }
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x083b5c,
      roughness: 0.22,
      metalness: 0.55,
      transparent: true,
      opacity: 0.92,
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.set(-14, 0, 0);
    oceanMesh.userData = { twinId: 'OCEAN-ZONE', twinName: 'Offshore Wave Field', twinCategory: 'Ocean' };
    scene.add(oceanMesh);
    clickables.push(oceanMesh);
    disposables.push(oceanGeo, oceanMat);

    // 3. Composite Coastal Barrier Array (4-part assemblies along x = 1.2)
    const barrierGates: THREE.Mesh[] = [];
    const baseWallGeo = new THREE.BoxGeometry(1.4, 1.8, 32);
    const baseWallMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78, metalness: 0.25 });
    const baseWall = new THREE.Mesh(baseWallGeo, baseWallMat);
    baseWall.position.set(1.2, 0.9, 0);
    baseWall.castShadow = true;
    baseWall.receiveShadow = true;
    scene.add(baseWall);
    disposables.push(baseWallGeo, baseWallMat);

    const pillarGeo = new THREE.BoxGeometry(1.8, 4.4, 1.1);
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6, metalness: 0.45 });
    const gateGeo = new THREE.BoxGeometry(0.65, 3.2, 5.2);
    const gateMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      roughness: 0.28,
      metalness: 0.8,
      emissive: 0x083344,
      emissiveIntensity: 0.35,
    });
    const capGeo = new THREE.BoxGeometry(0.7, 0.25, 5.2);
    const capMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.5 });
    disposables.push(pillarGeo, pillarMat, gateGeo, gateMat, capGeo, capMat);

    for (let i = -2; i <= 2; i++) {
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.set(1.2, 2.2, i * 6.2);
      pillar.castShadow = true;
      scene.add(pillar);

      if (i < 2) {
        const gateGroup = new THREE.Group();
        const gateMesh = new THREE.Mesh(gateGeo, gateMat);
        const capMesh = new THREE.Mesh(capGeo, capMat);
        capMesh.position.y = 1.7;
        gateGroup.add(gateMesh, capMesh);
        gateGroup.position.set(1.2, 1.5, i * 6.2 + 3.1);
        gateMesh.userData = {
          twinId: `BARRIER-GATE-${i + 3}`,
          twinName: `Hydraulic Barrier Gate ${i + 3}`,
          twinCategory: 'Barrier',
        };
        clickables.push(gateMesh);
        barrierGates.push(gateMesh);
        scene.add(gateGroup);
      }
    }

    // 4. Composite Wave Energy Converter Buoys (3-part assemblies)
    const wecGroups: THREE.Group[] = [];
    const hullGeo = new THREE.CylinderGeometry(0.95, 1.15, 0.9, 16);
    const mastGeo = new THREE.CylinderGeometry(0.18, 0.24, 1.4, 12);
    const beaconGeo = new THREE.SphereGeometry(0.22, 12, 12);
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, roughness: 0.3, metalness: 0.65 });
    const mastMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.7 });
    const beaconMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.8 });
    disposables.push(hullGeo, mastGeo, beaconGeo, hullMat, mastMat, beaconMat);

    [
      [-8, -9],
      [-11, -3],
      [-9, 3],
      [-12, 9],
    ].forEach(([wx, wz], idx) => {
      const wec = new THREE.Group();
      const hull = new THREE.Mesh(hullGeo, hullMat);
      hull.position.y = 0.25;
      const mast = new THREE.Mesh(mastGeo, mastMat);
      mast.position.y = 1.1;
      const beacon = new THREE.Mesh(beaconGeo, beaconMat);
      beacon.position.y = 1.85;
      hull.userData = {
        twinId: `WEC-0${idx + 1}`,
        twinName: `Wave Energy Buoy WEC-0${idx + 1}`,
        twinCategory: 'WEC',
      };
      clickables.push(hull);
      wec.add(hull, mast, beacon);
      wec.position.set(wx, 0, wz);
      wecGroups.push(wec);
      scene.add(wec);
    });

    // 5. Composite CCTV Towers & Coastal Sensor Masts
    const poleGeo = new THREE.CylinderGeometry(0.14, 0.22, 4.2, 10);
    const camHeadGeo = new THREE.BoxGeometry(0.6, 0.4, 0.8);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.75 });
    const camMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.25, metalness: 0.6 });
    disposables.push(poleGeo, camHeadGeo, poleMat, camMat);

    [
      { x: 4.5, z: -10, id: 'CAM-01', name: 'Optical-Thermal Tower North', cat: 'Camera' },
      { x: 4.5, z: 10, id: 'CAM-02', name: 'Optical-Thermal Tower South', cat: 'Camera' },
      { x: 3.5, z: 0, id: 'SEN-WL-01', name: 'Hydrostatic Water & Weather Mast', cat: 'Sensor' },
    ].forEach((tower) => {
      const grp = new THREE.Group();
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.y = 2.1;
      const head = new THREE.Mesh(camHeadGeo, camMat);
      head.position.set(-0.2, 4.3, 0);
      head.userData = { twinId: tower.id, twinName: tower.name, twinCategory: tower.cat };
      clickables.push(head);
      grp.add(pole, head);
      grp.position.set(tower.x, 1, tower.z);
      scene.add(grp);
    });

    // 6. Weather Rain Particle Overlay
    const rainCount = 260;
    const rainGeo = new THREE.BufferGeometry();
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 38;
      rainPos[i * 3 + 1] = Math.random() * 16 + 1;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 32;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.PointsMaterial({ color: 0x7dd3fc, size: 0.16, transparent: true, opacity: 0.6 });
    const rainPoints = new THREE.Points(rainGeo, rainMat);
    scene.add(rainPoints);
    disposables.push(rainGeo, rainMat);

    // 7. Human Wall Proximity Markers (Max 4 tracked targets on seawall apron)
    const humanBodyGeo = new THREE.CapsuleGeometry(0.28, 0.9, 6, 10);
    const humanRingGeo = new THREE.RingGeometry(0.45, 0.72, 20);
    const humanMarkers = [0, 1, 2, 3].map((idx) => {
      const grp = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 0.85,
        roughness: 0.35,
      });
      const body = new THREE.Mesh(humanBodyGeo, mat);
      body.position.y = 0.75;
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(humanRingGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.05;
      grp.add(body, ring);
      grp.position.set(5, 1, -8 + idx * 5.2);
      grp.visible = false;
      scene.add(grp);
      disposables.push(mat, ringMat);
      return { grp, mat, ringMat };
    });
    disposables.push(humanBodyGeo, humanRingGeo);

    // Raycaster Object Selection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const handlePointerDown = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickables, false);
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        const { twinId, twinName, twinCategory } = hitObj.userData as {
          twinId?: string;
          twinName?: string;
          twinCategory?: SelectedObjectInfo['category'];
        };
        if (twinId && twinName && twinCategory) {
          setSelectedTarget({
            id: twinId,
            name: twinName,
            category: twinCategory,
          });
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

    const handleResize = () => {
      if (!container) return;
      const nw = Math.max(320, container.clientWidth);
      const nh = Math.max(420, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', handleResize);

    // Loop with Software-WebGL afterDraw pacing
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 85);
        }
      };
      frameId = window.setTimeout(poll, 8);
    }

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.1, clock.getDelta());
      const elapsed = clock.elapsedTime;
      const c = coastalRef.current;

      // Displace ocean vertices
      const posAttr = oceanGeo.attributes.position as THREE.BufferAttribute;
      const amp = Math.min(0.85, c.waveHeightM * 0.16);
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vz = posAttr.getZ(i);
        const waveY = Math.sin(vx * 0.45 + elapsed * 1.8) * amp + Math.cos(vz * 0.3 + elapsed * 1.1) * (amp * 0.35);
        posAttr.setY(i, oceanBaseY[i] + waveY);
      }
      posAttr.needsUpdate = true;

      // Bob WEC buoys
      wecGroups.forEach((grp, idx) => {
        grp.position.y = Math.sin(elapsed * 1.9 + idx * 1.2) * amp * 0.9;
        grp.rotation.z = Math.cos(elapsed * 1.4 + idx) * 0.08;
      });

      // Animate Barrier gate elevation smoothly
      const targetGateY = c.barrierStatus === 'Raised' ? 1.85 : c.barrierStatus === 'Raising' ? 1.1 : 0.2;
      barrierGates.forEach((gate) => {
        const parent = gate.parent;
        if (parent) {
          parent.position.y = THREE.MathUtils.damp(parent.position.y, targetGateY, 4.5, dt);
        }
      });
      gateMat.color.setHex(c.barrierStatus === 'Raised' ? 0xf43f5e : 0x06b6d4);

      // Update Human Wall Proximity Markers
      const contacts = wallRef.current?.contacts ?? [];
      humanMarkers.forEach((hm, idx) => {
        const ct = contacts[idx];
        if (!ct) {
          hm.grp.visible = false;
          return;
        }
        hm.grp.visible = true;
        hm.grp.position.x = 1.9 + Math.min(18, ct.distanceToWallM) * 0.45;
        hm.grp.position.z = -7.5 + idx * 5.2;
        const col = ct.status === 'Breach' ? 0xf43f5e : ct.status === 'Caution' ? 0xf59e0b : 0x10b981;
        hm.mat.color.setHex(col);
        hm.mat.emissive.setHex(col);
        hm.ringMat.color.setHex(col);
      });

      // Weather rain overlay
      rainPoints.visible = weatherOverlayRef.current && (c.rainfallMmHr > 0.5 || c.windSpeedMs > 12);
      if (rainPoints.visible) {
        const rp = rainGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < rainCount; i++) {
          let ry = rp.getY(i) - dt * 14;
          if (ry < 0) ry = 16;
          rp.setY(i, ry);
        }
        rp.needsUpdate = true;
      }

      if (!isSoftwareGl) controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      controls.dispose();
      envTexture.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">
            Three.js 3D Coastal Defense Digital Twin
          </h2>
          <p className="text-xs text-slate-400">
            Drag to Orbit · Scroll to Zoom · Click Ocean, Barrier Gates, WEC Buoys, Cameras, or Sensors to Inspect
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
          <span>Selected: <strong className="text-cyan-400">{selectedTarget.id}</strong></span>
        </div>
      </div>

      {/* Dedicated WebGL Viewport with Collapsible Bottom Dock */}
      <div className="relative w-full h-[540px] rounded-lg border border-slate-800 bg-[#070B12] overflow-hidden">
        <div ref={mountRef} data-testid="threejs-digital-twin" className="w-full h-full" />

        {/* Realtime Data Overlay for Selected Object (Solid/RGBA, no backdrop-blur over WebGL) */}
        <div className="absolute top-4 left-4 bg-[#0A101B]/95 border border-slate-800 rounded-lg p-3.5 max-w-xs pointer-events-none">
          <div className="flex items-center justify-between gap-3 mb-2">
            <span className="text-xs font-semibold text-slate-100">{selectedTarget.name}</span>
            <span className="text-[10px] font-mono text-cyan-400">{selectedTarget.category}</span>
          </div>
          <div className="grid grid-cols-1 gap-1 text-xs font-mono tabular-nums">
            {selectedMetrics.map((m) => (
              <div key={m.label} className="flex items-center justify-between gap-4">
                <span className="text-slate-400">{m.label}</span>
                <span className="text-slate-100">{m.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Collapsible Bottom Control Dock */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 max-w-[94%]">
          <button
            type="button"
            onClick={() => setShowControls((v) => !v)}
            className="px-3 py-1 text-[11px] font-mono rounded bg-[#0A101B]/95 border border-slate-700 text-slate-300 hover:text-white"
          >
            {showControls ? 'Hide Controls' : 'Show Controls'}
          </button>

          {showControls && (
            <div className="bg-[#0A101B]/95 border border-slate-800 rounded-lg px-3 py-2 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => resetCameraPreset('overview')}
                className="px-3 py-1.5 text-xs font-medium rounded border border-slate-700 text-slate-200 hover:border-cyan-500 whitespace-nowrap"
              >
                Overview Camera
              </button>
              <button
                type="button"
                onClick={() => resetCameraPreset('barrier')}
                className="px-3 py-1.5 text-xs font-medium rounded border border-slate-700 text-slate-200 hover:border-cyan-500 whitespace-nowrap"
              >
                Focus Barrier
              </button>
              <button
                type="button"
                onClick={() => resetCameraPreset('offshore')}
                className="px-3 py-1.5 text-xs font-medium rounded border border-slate-700 text-slate-200 hover:border-cyan-500 whitespace-nowrap"
              >
                Focus WEC Ocean
              </button>
              <button
                type="button"
                onClick={() => setWeatherOverlay((v) => !v)}
                className={`px-3 py-1.5 text-xs font-medium rounded border whitespace-nowrap ${
                  weatherOverlay
                    ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-300'
                    : 'border-slate-700 text-slate-400'
                }`}
              >
                Weather Overlay: {weatherOverlay ? 'On' : 'Off'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
