import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Crosshair, RotateCcw, ShieldAlert, Wrench, ChevronDown, ChevronUp } from 'lucide-react';
import {
  diagnosePowerSupplyNodes,
  type PowerDiagStatus,
  type PowerFaultScenario,
  type PowerStationDiag,
  type PowerStationId,
} from '../../lib/coastalDefenseEngine';
import type { TelemetrySnapshot } from '../../lib/energyEngine';
import { useI18n } from '../../lib/i18n';

interface ThreePowerSupplyViewProps {
  energy: TelemetrySnapshot;
  faultScenario: PowerFaultScenario;
  onChangeFaultScenario: (fault: PowerFaultScenario) => void;
  isolatedStations: PowerStationId[];
  onToggleIsolateStation: (id: PowerStationId) => void;
  onClearAllFaults: () => void;
}

const _vec3 = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _camOffset = new THREE.Vector3();

interface StationSceneHandle {
  id: PowerStationId;
  group: THREE.Group;
  beaconMat: THREE.MeshStandardMaterial;
  haloMesh: THREE.Mesh;
  hitBox: THREE.Mesh;
}

interface BusLinkHandle {
  from: PowerStationId;
  to: PowerStationId;
  curve: THREE.CatmullRomCurve3;
  tubeMat: THREE.MeshStandardMaterial;
  pulses: Array<{ mesh: THREE.Mesh; tOffset: number }>;
}

const STATUS_COLORS: Record<PowerDiagStatus, number> = {
  Nominal: 0x10b981,
  Warning: 0xf59e0b,
  Fault: 0xf43f5e,
  Isolated: 0x64748b,
};

export const ThreePowerSupplyView: React.FC<ThreePowerSupplyViewProps> = ({
  energy,
  faultScenario,
  onChangeFaultScenario,
  isolatedStations,
  onToggleIsolateStation,
  onClearAllFaults,
}) => {
  const { t } = useI18n();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selectedId, setSelectedId] = useState<PowerStationId>('power_converter');
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerWidth < 768,
  );

  const diag = useMemo(
    () =>
      diagnosePowerSupplyNodes({
        energy,
        faultScenario,
        isolatedStations,
      }),
    [energy, faultScenario, isolatedStations],
  );

  // Automatically focus selectedId on newly appearing fault
  useEffect(() => {
    if (diag.activeFaultStationId) {
      setSelectedId(diag.activeFaultStationId);
    }
  }, [diag.activeFaultStationId]);

  const diagRef = useRef(diag);
  diagRef.current = diag;

  const selectedStation: PowerStationDiag =
    diag.stations.find((s) => s.id === selectedId) ?? diag.stations[0];

  const cameraPresetRef = useRef<{
    active: boolean;
    camPos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    camPos: new THREE.Vector3(0, 12.5, 17),
    target: new THREE.Vector3(0, 0.8, 0),
  });

  const focusStation = (id: PowerStationId) => {
    const st = diagRef.current.stations.find((s) => s.id === id);
    if (!st) return;
    setSelectedId(id);
    cameraPresetRef.current.target.set(st.position[0], 1.1, st.position[2]);
    cameraPresetRef.current.camPos.set(st.position[0] + 4.5, 5.2, st.position[2] + 6.5);
    cameraPresetRef.current.active = true;
  };

  const resetCamera = () => {
    cameraPresetRef.current.target.set(0, 0.8, 0);
    cameraPresetRef.current.camPos.set(0, 12.5, 17);
    cameraPresetRef.current.active = true;
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(300, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060b14);
    scene.fog = new THREE.FogExp2(0x060b14, 0.022);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120);
    camera.position.set(0, 12.5, 17);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Warm key + cool hemisphere lighting
    const hemi = new THREE.HemisphereLight(0x7dd3fc, 0x0f172a, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.9);
    keyLight.position.set(12, 18, 10);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -12;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 0.7);
    rimLight.position.set(-14, 8, -10);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 6;
    controls.maxDistance = 32;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.target.set(0, 0.8, 0);
    controls.addEventListener('start', () => {
      cameraPresetRef.current.active = false;
    });

    // Substation Ground Pad & Grid
    const groundGeo = new THREE.PlaneGeometry(42, 28);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x0a111d,
      roughness: 0.85,
      metalness: 0.15,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const grid = new THREE.GridHelper(32, 32, 0x1e3a5f, 0x0f1c2e);
    grid.position.y = 0.02;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.55;
    scene.add(grid);

    // Shared PBR Materials
    const plinthMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78, metalness: 0.2 });
    const cabinetMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.48, metalness: 0.55 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.25, metalness: 0.88 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.9 });
    const solarPanelMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b2545,
      roughness: 0.14,
      metalness: 0.35,
      clearcoat: 0.9,
    });

    const stationHandles: StationSceneHandle[] = [];
    const clickTargets: THREE.Object3D[] = [];

    const createStationRig = (
      id: PowerStationId,
      pos: [number, number, number],
      buildParts: (grp: THREE.Group) => void,
    ) => {
      const grp = new THREE.Group();
      grp.position.set(pos[0], 0, pos[2]);

      // Plinth pad (grounded at y = 0)
      const pad = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.24, 2.4), plinthMat);
      pad.position.y = 0.12;
      pad.castShadow = true;
      pad.receiveShadow = true;
      grp.add(pad);

      buildParts(grp);

      // Status Beacon Ring & Halo
      const beaconMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 1.3,
        roughness: 0.25,
        metalness: 0.4,
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.055, 10, 32), beaconMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.26;
      grp.add(ring);

      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const haloMesh = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.05, 32), haloMat);
      haloMesh.rotation.x = -Math.PI / 2;
      haloMesh.position.y = 0.04;
      grp.add(haloMesh);

      // Invisible raycast proxy box
      const hitBox = new THREE.Mesh(
        new THREE.BoxGeometry(3.0, 3.0, 2.8),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitBox.position.y = 1.5;
      hitBox.userData.stationId = id;
      hitBox.layers.set(1);
      grp.add(hitBox);
      clickTargets.push(hitBox);

      scene.add(grp);
      stationHandles.push({ id, group: grp, beaconMat, haloMesh, hitBox });
    };

    // 1. Wave Generator Array (-9, 0, -4.5)
    createStationRig('wec_gen', [-9, 0, -4.5], (grp) => {
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.7, 20), cabinetMat);
      hull.position.y = 0.6;
      hull.castShadow = true;
      grp.add(hull);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.5, 16), steelMat);
      shaft.position.y = 1.45;
      grp.add(shaft);
      const stator = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.5, 18), copperMat);
      stator.position.y = 1.95;
      grp.add(stator);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.45, 18), steelMat);
      cap.position.y = 2.42;
      grp.add(cap);
    });

    // 2. Solar PV Combiner Bank (-9, 0, 4.5)
    createStationRig('solar_array', [-9, 0, 4.5], (grp) => {
      for (const sx of [-0.7, 0.7]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.1, 10), steelMat);
        leg.position.set(sx, 0.75, 0);
        grp.add(leg);
      }
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 1.6), steelMat);
      frame.position.set(0, 1.38, 0);
      frame.rotation.x = 0.42;
      grp.add(frame);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.08, 1.44), solarPanelMat);
      panel.position.set(0, 1.44, 0);
      panel.rotation.x = 0.42;
      grp.add(panel);
      const combiner = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.65, 0.45), cabinetMat);
      combiner.position.set(0.85, 0.56, 0.65);
      grp.add(combiner);
    });

    // 3. HV Power Converter (-2.8, 0, 0)
    createStationRig('power_converter', [-2.8, 0, 0], (grp) => {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.85, 1.6), cabinetMat);
      body.position.y = 1.16;
      body.castShadow = true;
      grp.add(body);
      for (let i = -2; i <= 2; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.5, 1.75), steelMat);
        fin.position.set(i * 0.36, 1.16, 0);
        grp.add(fin);
      }
      for (const bx of [-0.55, 0, 0.55]) {
        const bushing = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.55, 12), copperMat);
        bushing.position.set(bx, 2.35, 0);
        grp.add(bushing);
      }
    });

    // 4. Battery Storage LFP Bank (2.8, 0, -4.0)
    createStationRig('battery_bank', [2.8, 0, -4.0], (grp) => {
      for (const rx of [-0.72, 0, 0.72]) {
        const rack = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.9, 1.3), cabinetMat);
        rack.position.set(rx, 1.19, 0);
        rack.castShadow = true;
        grp.add(rack);
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.1, 0.06),
          new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 0.9 }),
        );
        strip.position.set(rx, 1.85, 0.66);
        grp.add(strip);
      }
      const manifold = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.1, 12), steelMat);
      manifold.rotation.z = Math.PI / 2;
      manifold.position.set(0, 2.24, -0.3);
      grp.add(manifold);
    });

    // 5. Control Relay Switchgear (2.8, 0, 4.0)
    createStationRig('control_switchgear', [2.8, 0, 4.0], (grp) => {
      const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.55, 1.1), cabinetMat);
      consoleBox.position.y = 1.02;
      consoleBox.castShadow = true;
      grp.add(consoleBox);
      const visor = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.36, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.8 }),
      );
      visor.position.set(0, 1.45, 0.56);
      grp.add(visor);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.1, 10), steelMat);
      mast.position.set(0.65, 2.3, -0.2);
      grp.add(mast);
      const dish = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.2, 16), steelMat);
      dish.position.set(0.65, 2.85, -0.2);
      dish.rotation.x = Math.PI / 4;
      grp.add(dish);
    });

    // 6. Barrier Hydraulic Drive (9, 0, 0)
    createStationRig('barrier_drive', [9, 0, 0], (grp) => {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.65, 18), cabinetMat);
      tank.rotation.z = Math.PI / 2;
      tank.position.set(-0.2, 1.0, 0);
      tank.castShadow = true;
      grp.add(tank);
      for (const mz of [-0.55, 0.55]) {
        const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 14), steelMat);
        motor.rotation.z = Math.PI / 2;
        motor.position.set(0.55, 0.68, mz);
        grp.add(motor);
      }
      const gateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.2, 2.1), steelMat);
      gateFrame.position.set(1.05, 1.32, 0);
      grp.add(gateFrame);
    });

    // Armored Power Busbars + Animated Flow Pulses
    const linkDefs: Array<{ from: PowerStationId; to: PowerStationId }> = [
      { from: 'wec_gen', to: 'power_converter' },
      { from: 'solar_array', to: 'power_converter' },
      { from: 'power_converter', to: 'battery_bank' },
      { from: 'power_converter', to: 'control_switchgear' },
      { from: 'battery_bank', to: 'control_switchgear' },
      { from: 'control_switchgear', to: 'barrier_drive' },
    ];

    const busLinks: BusLinkHandle[] = [];
    const pulseGeo = new THREE.SphereGeometry(0.13, 10, 10);

    for (const def of linkDefs) {
      const sFrom = diagRef.current.stations.find((s) => s.id === def.from)!;
      const sTo = diagRef.current.stations.find((s) => s.id === def.to)!;
      const p1 = new THREE.Vector3(sFrom.position[0], 0.45, sFrom.position[2]);
      const p2 = new THREE.Vector3(sTo.position[0], 0.45, sTo.position[2]);
      const mid = p1.clone().lerp(p2, 0.5);
      mid.y = 0.95;

      const curve = new THREE.CatmullRomCurve3([p1, mid, p2]);
      const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.075, 8, false);
      const tubeMat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.65,
        roughness: 0.35,
        metalness: 0.6,
      });
      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      scene.add(tubeMesh);

      const pulses = [0, 0.33, 0.66].map((tOffset) => {
        const mesh = new THREE.Mesh(
          pulseGeo,
          new THREE.MeshBasicMaterial({ color: 0x67e8f9 }),
        );
        scene.add(mesh);
        return { mesh, tOffset };
      });

      busLinks.push({ from: def.from, to: def.to, curve, tubeMat, pulses });
    }

    // Raycaster Click Handler
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();

    const handlePointerDown = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickTargets, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.stationId as PowerStationId | undefined;
        if (hitId) {
          focusStation(hitId);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(300, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Render / Animation Loop (Software-WebGL paced via afterDraw)
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsedSec = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (sync && state === gl.UNSIGNALED) {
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
      const now = performance.now();
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      elapsedSec += dt;

      // Smooth camera transition damping if preset requested
      if (cameraPresetRef.current.active) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, cameraPresetRef.current.camPos.x, 5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, cameraPresetRef.current.camPos.y, 5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, cameraPresetRef.current.camPos.z, 5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, cameraPresetRef.current.target.x, 6, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, cameraPresetRef.current.target.y, 6, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, cameraPresetRef.current.target.z, 6, dt);

        if (
          _camOffset.copy(camera.position).distanceTo(cameraPresetRef.current.camPos) < 0.08 &&
          _targetPos.copy(controls.target).distanceTo(cameraPresetRef.current.target) < 0.05
        ) {
          cameraPresetRef.current.active = false;
        }
      }

      controls.update();

      // Update station beacons & fault halos from live diagRef
      const currentDiag = diagRef.current;
      for (const stHandle of stationHandles) {
        const stData = currentDiag.stations.find((s) => s.id === stHandle.id);
        const status = stData?.status ?? 'Nominal';
        const colorHex = STATUS_COLORS[status];
        stHandle.beaconMat.color.setHex(colorHex);
        stHandle.beaconMat.emissive.setHex(colorHex);

        const haloMat = stHandle.haloMesh.material as THREE.MeshBasicMaterial;
        if (status === 'Fault' || status === 'Warning') {
          haloMat.color.setHex(colorHex);
          haloMat.opacity = 0.42 + Math.sin(elapsedSec * 5.2) * 0.28;
          const s = 1 + Math.sin(elapsedSec * 4) * 0.08;
          stHandle.haloMesh.scale.set(s, s, 1);
        } else {
          haloMat.opacity = 0;
        }
      }

      // Animate HV busbar pulses & color state
      for (const link of busLinks) {
        const fromSt = currentDiag.stations.find((s) => s.id === link.from);
        const toSt = currentDiag.stations.find((s) => s.id === link.to);
        const isFaulted =
          fromSt?.status === 'Fault' ||
          toSt?.status === 'Fault' ||
          fromSt?.status === 'Warning' ||
          toSt?.status === 'Warning';
        const isOffline = fromSt?.status === 'Isolated' || toSt?.status === 'Isolated';

        if (isOffline) {
          link.tubeMat.color.setHex(0x334155);
          link.tubeMat.emissive.setHex(0x0f172a);
        } else if (isFaulted) {
          link.tubeMat.color.setHex(0xf43f5e);
          link.tubeMat.emissive.setHex(0x9f1239);
        } else {
          link.tubeMat.color.setHex(0x0ea5e9);
          link.tubeMat.emissive.setHex(0x0284c7);
        }

        const speed = isOffline ? 0 : isFaulted ? 0.14 : 0.42;
        for (const p of link.pulses) {
          p.mesh.visible = !isOffline;
          if (!isOffline) {
            const tPos = (p.tOffset + elapsedSec * speed) % 1;
            link.curve.getPointAt(tPos, _vec3);
            p.mesh.position.copy(_vec3);
            (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(
              isFaulted ? 0xfbbf24 : 0x67e8f9,
            );
          }
        }
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const faultButtons: Array<{ id: PowerFaultScenario; label: string }> = [
    { id: 'none', label: t.faultNormal },
    { id: 'converter_overheat', label: t.faultConverter },
    { id: 'wec_winding', label: t.faultWec },
    { id: 'busbar_ground', label: t.faultBusbar },
    { id: 'bess_imbalance', label: t.faultBess },
  ];

  const statusTextClass = (s: PowerDiagStatus) =>
    s === 'Fault'
      ? 'text-rose-400'
      : s === 'Warning'
        ? 'text-amber-400'
        : s === 'Isolated'
          ? 'text-slate-400'
          : 'text-emerald-400';

  return (
    <div className="flex flex-col gap-5 min-w-0">
      {/* Header & Fault Simulation Diagnostic Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-slate-100">{t.power3dTitle}</h2>
          <p className="text-xs text-slate-400">{t.power3dSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0B111C] border border-slate-800 rounded-lg max-w-full">
          {faultButtons.map((fb) => (
            <button
              key={fb.id}
              type="button"
              onClick={() => onChangeFaultScenario(fb.id)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                faultScenario === fb.id
                  ? fb.id === 'none'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {fb.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Three.js 3D Power Supply Viewport */}
      <section
        aria-label="3D Power Supply Interactive Canvas"
        className="relative w-full h-[380px] sm:h-[420px] bg-[#060b14] border border-slate-800 rounded-xl overflow-hidden"
      >
        {/* Dedicated Three.js Canvas Mount */}
        <div ref={mountRef} data-testid="power-3d-canvas" className="w-full h-full" />

        {/* Top-Left Minimal Spec Strip (No Backdrop Blur Over WebGL) */}
        <div className="pointer-events-none absolute top-3 left-3 max-w-[calc(100%-1.5rem)] bg-[#090F1A]/95 border border-slate-800 rounded-lg px-3 py-1.5 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs font-mono">
          <div>
            <span className="text-slate-400">Bus Integrity: </span>
            <span className={diag.busIntegrityPct < 80 ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
              {diag.busIntegrityPct.toFixed(1)}%
            </span>
          </div>
          <div>
            <span className="text-slate-400">Faults: </span>
            <span className={diag.faultCount > 0 ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
              {diag.faultCount}
            </span>
          </div>
          <div>
            <span className="text-slate-400">Active Focus: </span>
            <span className="text-cyan-300">{selectedStation.name}</span>
          </div>
        </div>

        {/* Collapsible Bottom Control Dock */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[94%] sm:w-auto max-w-[94%] flex flex-col items-center z-10">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="px-3 py-1 rounded-t-md bg-[#0B111C]/95 border border-b-0 border-slate-800 text-[11px] font-mono text-slate-300 hover:text-white flex items-center gap-1"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{dockCollapsed ? 'Show Controls' : 'Hide Controls'}</span>
          </button>

          {!dockCollapsed && (
            <div className="w-full sm:w-auto max-w-full overflow-x-auto bg-[#0B111C]/95 border border-slate-800 rounded-lg px-2.5 py-2 flex flex-nowrap sm:flex-wrap items-center sm:justify-center gap-1.5">
              {diag.activeFaultStationId ? (
                <button
                  type="button"
                  onClick={() => focusStation(diag.activeFaultStationId!)}
                  className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-rose-500 text-white hover:bg-rose-400 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  <span>{t.locateFault}</span>
                </button>
              ) : null}

              {diag.stations.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => focusStation(st.id)}
                  className={`px-2 py-1 text-[11px] font-mono rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    selectedId === st.id
                      ? 'border-cyan-500/60 bg-cyan-500/20 text-cyan-200'
                      : st.status === 'Fault'
                        ? 'border-rose-500/60 bg-rose-500/15 text-rose-300'
                        : 'border-slate-800 bg-[#070C16] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {st.name.split(' ')[0]} · {st.status}
                </button>
              ))}

              <button
                type="button"
                onClick={resetCamera}
                className="px-2 py-1 text-[11px] font-mono rounded-md border border-slate-700 text-slate-300 hover:text-white flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t.resetCamera}</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Selected Station Diagnostic Readout & Remediation Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 bg-[#0B111C] border border-slate-800 rounded-lg p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-mono text-slate-400">{t.diagnosticDetail}</span>
              <h3 className="text-base font-semibold text-slate-100 mt-0.5">
                {selectedStation.name}
              </h3>
              <p className="text-xs text-slate-400">{selectedStation.role}</p>
            </div>
            <div className="flex items-center gap-2.5">
              <span className={`text-sm font-mono font-bold ${statusTextClass(selectedStation.status)}`}>
                {selectedStation.status}
              </span>
              {(selectedStation.status === 'Fault' || selectedStation.status === 'Warning' || isolatedStations.includes(selectedStation.id)) && (
                <button
                  type="button"
                  onClick={() => onToggleIsolateStation(selectedStation.id)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-md bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>
                    {isolatedStations.includes(selectedStation.id)
                      ? `Restore ${selectedStation.name.split(' ')[0]}`
                      : t.isolateFix}
                  </span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 border-y border-slate-800 py-3 font-mono tabular-nums text-xs">
            <div>
              <span className="text-slate-400 block">Voltage</span>
              <span className="text-base font-semibold text-slate-100">{selectedStation.voltageV} V</span>
            </div>
            <div>
              <span className="text-slate-400 block">Current</span>
              <span className="text-base font-semibold text-cyan-400">{selectedStation.currentA} A</span>
            </div>
            <div>
              <span className="text-slate-400 block">Power</span>
              <span className="text-base font-semibold text-emerald-400">{selectedStation.powerKw} kW</span>
            </div>
            <div>
              <span className="text-slate-400 block">Temp</span>
              <span className={`text-base font-semibold ${selectedStation.tempC > 70 ? 'text-rose-400' : 'text-slate-100'}`}>
                {selectedStation.tempC.toFixed(1)} °C
              </span>
            </div>
            <div>
              <span className="text-slate-400 block">Impedance</span>
              <span className="text-base font-semibold text-slate-200">{selectedStation.impedanceOhm.toFixed(2)} Ω</span>
            </div>
          </div>

          <div className="flex flex-col gap-2 text-xs">
            <div>
              <span className="font-mono text-slate-400 block">{t.rootCauseLabel}</span>
              <p className="text-slate-200 mt-0.5 leading-relaxed">{selectedStation.rootCause}</p>
            </div>
            <div>
              <span className="font-mono text-slate-400 block">{t.recommendedActionLabel}</span>
              <p className="text-cyan-300 mt-0.5 leading-relaxed">{selectedStation.recommendedAction}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onToggleIsolateStation(selectedStation.id)}
              className="px-3.5 py-2 text-xs font-semibold rounded-md bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors flex items-center gap-1.5"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>
                {isolatedStations.includes(selectedStation.id)
                  ? `Restore ${selectedStation.name}`
                  : t.isolateFix}
              </span>
            </button>
            {(faultScenario !== 'none' || isolatedStations.length > 0) && (
              <button
                type="button"
                onClick={onClearAllFaults}
                className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:border-emerald-500/60 transition-colors"
              >
                Reset All Breakers &amp; Clear Faults
              </button>
            )}
          </div>
        </section>

        {/* Station Matrix Quick Table */}
        <section className="lg:col-span-5 bg-[#0B111C] border border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-cyan-400" />
              <span>Power Chain Health Matrix</span>
            </h3>
            <span className="text-xs font-mono text-slate-400">6 Nodes</span>
          </div>
          <div className="divide-y divide-slate-800/80">
            {diag.stations.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => focusStation(st.id)}
                className={`w-full px-5 py-3 text-left flex items-center justify-between gap-3 text-xs transition-colors ${
                  selectedId === st.id ? 'bg-slate-800/60' : 'hover:bg-slate-800/30'
                }`}
              >
                <div className="min-w-0">
                  <span className="font-medium text-slate-100 block truncate">{st.name}</span>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {st.voltageV}V · {st.powerKw} kW · {st.tempC.toFixed(1)}°C
                  </span>
                </div>
                <span className={`font-mono font-semibold shrink-0 ${statusTextClass(st.status)}`}>
                  {st.status}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
