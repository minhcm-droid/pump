"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  CameraPreset,
  PUMP_DATA,
  PumpType,
} from "@/data/pumpData";

interface PumpCanvas3DProps {
  pumpType: PumpType;
  modeId: string;
  speed: number;
  isPlaying: boolean;
  isFixing: boolean;
  cameraPreset: CameraPreset;
  cameraTrigger: number;
}

interface ProjectedCallout {
  id: string;
  label: string;
  sublabel: string;
  x: number;
  y: number;
  visible: boolean;
}

interface FlowParticle {
  mesh: THREE.Mesh;
  progress: number;
  lane: number;
  speedFactor: number;
  isReverse?: boolean;
  isLeak?: boolean;
}

interface PumpSceneRefs {
  pumpGroup: THREE.Group;
  particles: FlowParticle[];
  impellerGroup?: THREE.Group;
  sealRingMat?: THREE.MeshStandardMaterial;
  sealFlushMat?: THREE.MeshStandardMaterial;
  cavitationBubbles?: THREE.Mesh[];
  aoddRodGroup?: THREE.Group;
  diaphragmLeft?: THREE.Mesh;
  diaphragmLeftMat?: THREE.MeshStandardMaterial;
  diaphragmRight?: THREE.Mesh;
  checkBalls?: {
    bottomLeft: THREE.Mesh;
    bottomLeftMat: THREE.MeshStandardMaterial;
    topLeft: THREE.Mesh;
    bottomRight: THREE.Mesh;
    topRight: THREE.Mesh;
    debrisMesh: THREE.Mesh;
  };
  topGear?: THREE.Group;
  bottomGear?: THREE.Group;
  gearHighlightMats?: THREE.MeshStandardMaterial[];
  heaterJacketMat?: THREE.MeshStandardMaterial;
  crankGroup?: THREE.Group;
  conRodMesh?: THREE.Mesh;
  pistonGroup?: THREE.Group;
  suctionValveMesh?: THREE.Mesh;
  dischargeValveMesh?: THREE.Mesh;
  dampenerBladder?: THREE.Mesh;
  dampenerBladderMat?: THREE.MeshStandardMaterial;
  dischargePipeGroup?: THREE.Group;
  shockwaveRing?: THREE.Mesh;
  packingMat?: THREE.MeshStandardMaterial;
}

function createGearGeometry(
  teeth: number,
  pitchRadius: number,
  thickness: number
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const addendum = pitchRadius * 0.14;
  const dedendum = pitchRadius * 0.16;
  const outerR = pitchRadius + addendum;
  const rootR = pitchRadius - dedendum;
  const step = (Math.PI * 2) / teeth;

  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.62;
    const a4 = a0 + step * 0.74;

    const p0x = Math.cos(a0) * rootR;
    const p0y = Math.sin(a0) * rootR;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);

    shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
    shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
  }
  shape.closePath();

  const bore = new THREE.Path();
  bore.absarc(0, 0, pitchRadius * 0.28, 0, Math.PI * 2, false);
  shape.holes.push(bore);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  geom.translate(0, 0, -thickness / 2);
  return geom;
}

export default function PumpCanvas3D({
  pumpType,
  modeId,
  speed,
  isPlaying,
  isFixing,
  cameraPreset,
  cameraTrigger,
}: PumpCanvas3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [callouts, setCallouts] = useState<ProjectedCallout[]>([]);

  const pumpTypeRef = useRef<PumpType>(pumpType);
  const modeIdRef = useRef<string>(modeId);
  const speedRef = useRef<number>(speed);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const isFixingRef = useRef<boolean>(isFixing);

  pumpTypeRef.current = pumpType;
  modeIdRef.current = modeId;
  speedRef.current = speed;
  isPlayingRef.current = isPlaying;
  isFixingRef.current = isFixing;

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const pumpPartsRef = useRef<PumpSceneRefs | null>(null);
  const targetCamPosRef = useRef<THREE.Vector3 | null>(null);
  const targetLookAtRef = useRef<THREE.Vector3 | null>(null);

  useEffect(() => {
    const presets: Record<
      CameraPreset,
      { pos: [number, number, number]; target: [number, number, number] }
    > = {
      overview: { pos: [3.6, 2.7, 4.4], target: [0, 1.4, 0] },
      cutaway: { pos: [0.2, 1.65, 3.3], target: [0.1, 1.5, 0] },
      seal_valve: { pos: [-1.45, 1.9, 2.25], target: [-0.65, 1.5, 0] },
    };

    const chosen = presets[cameraPreset];
    targetCamPosRef.current = new THREE.Vector3(...chosen.pos);
    targetLookAtRef.current = new THREE.Vector3(...chosen.target);
  }, [cameraPreset, cameraTrigger, pumpType]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060b14);
    scene.fog = new THREE.FogExp2(0x060b14, 0.045);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.1,
      100
    );
    camera.position.set(3.6, 2.7, 4.4);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.8;
    controls.maxDistance = 11;
    controls.target.set(0, 1.4, 0);
    controlsRef.current = controls;

    const handleControlStart = () => {
      targetCamPosRef.current = null;
      targetLookAtRef.current = null;
    };
    controls.addEventListener("start", handleControlStart);

    const ambientLight = new THREE.AmbientLight(0x94a3b8, 0.9);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(5, 8, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rimLight.position.set(-6, 4, -5);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(0x0ea5e9, 0.65, 12);
    fillLight.position.set(0, 3.2, 2.8);
    scene.add(fillLight);

    const grid = new THREE.GridHelper(16, 32, 0x1e293b, 0x0f172a);
    scene.add(grid);

    const skidGeo = new THREE.BoxGeometry(4.4, 0.18, 2.1);
    const skidMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.7,
      roughness: 0.35,
    });
    const skidMesh = new THREE.Mesh(skidGeo, skidMat);
    skidMesh.position.set(0, 0.09, 0);
    skidMesh.receiveShadow = true;
    scene.add(skidMesh);

    const skidBorderGeo = new THREE.EdgesGeometry(skidGeo);
    const skidBorderMat = new THREE.LineBasicMaterial({ color: 0x334155 });
    skidMesh.add(new THREE.LineSegments(skidBorderGeo, skidBorderMat));

    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth;
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    let animationFrameId = 0;
    let simTime = 0;
    let lastTimestamp = performance.now();
    let frameCount = 0;

    const animate = (now: number) => {
      animationFrameId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;

      if (targetCamPosRef.current && targetLookAtRef.current) {
        camera.position.lerp(targetCamPosRef.current, 0.08);
        controls.target.lerp(targetLookAtRef.current, 0.08);
        if (camera.position.distanceTo(targetCamPosRef.current) < 0.03) {
          targetCamPosRef.current = null;
          targetLookAtRef.current = null;
        }
      }
      controls.update();

      const activeSpeed = isPlayingRef.current ? speedRef.current : 0;
      simTime += dt * activeSpeed;

      const currentType = pumpTypeRef.current;
      const currentMode = modeIdRef.current;
      const fixing = isFixingRef.current;
      const parts = pumpPartsRef.current;

      if (parts) {
        const isHighVib =
          !fixing &&
          ((currentType === "centrifugal" && currentMode === "cavitation") ||
            (currentType === "piston" && currentMode === "water_hammer") ||
            (currentType === "gear" && currentMode === "viscosity_overload"));

        if (isHighVib && activeSpeed > 0) {
          const amp = currentMode === "water_hammer" ? 0.045 : 0.028;
          parts.pumpGroup.position.set(
            (Math.random() - 0.5) * amp,
            (Math.random() - 0.5) * amp,
            (Math.random() - 0.5) * amp
          );
        } else {
          parts.pumpGroup.position.lerp(new THREE.Vector3(0, 0, 0), 0.2);
        }

        if (currentType === "centrifugal") {
          if (parts.impellerGroup) {
            parts.impellerGroup.rotation.z -= dt * activeSpeed * 6.5;
          }

          const isCav = currentMode === "cavitation" && !fixing;
          const isSealLeak = currentMode === "seal_leak" && !fixing;

          if (parts.sealRingMat) {
            parts.sealRingMat.emissive.setHex(isSealLeak ? 0xff4500 : 0x000000);
            parts.sealRingMat.emissiveIntensity = isSealLeak
              ? 1.4 + Math.sin(simTime * 10) * 0.4
              : 0;
          }
          if (parts.sealFlushMat) {
            parts.sealFlushMat.emissive.setHex(
              isSealLeak ? 0x000000 : fixing ? 0x10b981 : 0x0284c7
            );
            parts.sealFlushMat.emissiveIntensity = isSealLeak ? 0 : 0.6;
          }

          if (parts.cavitationBubbles) {
            parts.cavitationBubbles.forEach((b, idx) => {
              b.visible = isCav;
              if (isCav) {
                const phase = (simTime * 5 + idx * 0.7) % 1;
                const angle = idx * 1.1 + simTime * 4;
                const radius = 0.14 + phase * 0.38;
                b.position.set(
                  0.1 + Math.cos(angle) * radius,
                  1.45 + Math.sin(angle) * radius,
                  0.12 - phase * 0.15
                );
                const s = Math.sin(phase * Math.PI) * 1.3;
                b.scale.setScalar(Math.max(s, 0.01));
              }
            });
          }

          parts.particles.forEach((p) => {
            const mat = p.mesh.material as THREE.MeshStandardMaterial;
            if (p.isLeak) {
              p.mesh.visible = isSealLeak;
              if (isSealLeak) {
                p.progress = (p.progress + dt * activeSpeed * 0.85) % 1;
                p.mesh.position.set(
                  -0.95 + (p.lane - 0.5) * 0.12,
                  1.32 - p.progress * 1.05,
                  0.08 * Math.sin(p.progress * 6)
                );
                mat.color.setHex(0xf97316);
                mat.emissive.setHex(0xea580c);
              }
              return;
            }

            p.progress = (p.progress + dt * activeSpeed * 0.65 * p.speedFactor) % 1;
            const t = p.progress;
            if (t < 0.35) {
              const k = t / 0.35;
              p.mesh.position.set(
                0.1 + (p.lane - 0.5) * 0.18,
                1.45 + (p.lane - 0.5) * 0.14,
                1.45 - k * 1.45
              );
              mat.color.setHex(0x38bdf8);
              mat.emissive.setHex(0x0284c7);
            } else if (t < 0.7) {
              const k = (t - 0.35) / 0.35;
              const angle = -Math.PI * 0.5 + k * Math.PI * 1.5;
              const r = 0.32 + k * 0.42;
              p.mesh.position.set(
                0.1 + Math.cos(angle) * r,
                1.45 + Math.sin(angle) * r,
                (p.lane - 0.5) * 0.18
              );
              if (isCav && k < 0.55) {
                mat.color.setHex(0xef4444);
                mat.emissive.setHex(0xdc2626);
              } else {
                mat.color.setHex(0x38bdf8);
                mat.emissive.setHex(0x0284c7);
              }
            } else {
              const k = (t - 0.7) / 0.3;
              p.mesh.position.set(
                0.85 + (p.lane - 0.5) * 0.16,
                1.55 + k * 1.35,
                (p.lane - 0.5) * 0.12
              );
              mat.color.setHex(isCav ? 0xf59e0b : 0x38bdf8);
              mat.emissive.setHex(isCav ? 0xd97706 : 0x0284c7);
            }
          });
        }

        if (currentType === "aodd") {
          const isTorn = currentMode === "torn_diaphragm" && !fixing;
          const isJammed = currentMode === "jammed_ball" && !fixing;

          const cycleSpeed = isTorn ? 5.5 : 2.6;
          const stroke = Math.sin(simTime * cycleSpeed);
          const disp = stroke * 0.22;

          if (parts.aoddRodGroup) {
            parts.aoddRodGroup.position.x = disp;
          }
          if (parts.diaphragmLeft) {
            parts.diaphragmLeft.position.x = -0.82 + disp;
            parts.diaphragmLeft.scale.set(1, 1, 1 + stroke * 0.18);
          }
          if (parts.diaphragmRight) {
            parts.diaphragmRight.position.x = 0.82 + disp;
            parts.diaphragmRight.scale.set(1, 1, 1 - stroke * 0.18);
          }
          if (parts.diaphragmLeftMat) {
            parts.diaphragmLeftMat.color.setHex(isTorn ? 0xef4444 : 0xe2e8f0);
            parts.diaphragmLeftMat.emissive.setHex(isTorn ? 0xdc2626 : 0x000000);
            parts.diaphragmLeftMat.emissiveIntensity = isTorn ? 1.2 : 0;
          }

          if (parts.checkBalls) {
            const leftPumping = Math.cos(simTime * cycleSpeed) > 0;
            if (isJammed) {
              parts.checkBalls.bottomLeft.position.y = 0.86;
              parts.checkBalls.bottomLeftMat.color.setHex(0xef4444);
              parts.checkBalls.bottomLeftMat.emissive.setHex(0xdc2626);
              parts.checkBalls.debrisMesh.visible = true;
            } else {
              parts.checkBalls.bottomLeft.position.y = leftPumping ? 0.68 : 0.86;
              parts.checkBalls.bottomLeftMat.color.setHex(0xf8fafc);
              parts.checkBalls.bottomLeftMat.emissive.setHex(0x000000);
              parts.checkBalls.debrisMesh.visible = false;
            }
            parts.checkBalls.topLeft.position.y = leftPumping ? 2.34 : 2.16;
            parts.checkBalls.bottomRight.position.y = !leftPumping ? 0.68 : 0.86;
            parts.checkBalls.topRight.position.y = !leftPumping ? 2.34 : 2.16;
          }

          parts.particles.forEach((p) => {
            const mat = p.mesh.material as THREE.MeshStandardMaterial;
            if (p.isLeak) {
              p.mesh.visible = isTorn;
              if (isTorn) {
                p.progress = (p.progress + dt * activeSpeed * 0.9) % 1;
                p.mesh.position.set(
                  -0.75 + p.progress * 0.75,
                  1.5 + p.progress * 1.15,
                  (p.lane - 0.5) * 0.2
                );
                mat.color.setHex(0xef4444);
                mat.emissive.setHex(0xb91c1c);
              }
              return;
            }

            p.progress = (p.progress + dt * activeSpeed * 0.6 * p.speedFactor) % 1;
            const t = p.progress;
            const isLeftSide = p.lane < 0.5;
            const sideX = isLeftSide ? -1.12 : 1.12;

            if (isLeftSide && isJammed && t > 0.35 && t < 0.75) {
              const rev = Math.sin(simTime * 5 + p.progress * 6) * 0.25;
              p.mesh.position.set(sideX, 1.35 + rev, (p.lane - 0.25) * 0.25);
              mat.color.setHex(0xf59e0b);
              mat.emissive.setHex(0xd97706);
              return;
            }

            if (t < 0.25) {
              const k = t / 0.25;
              p.mesh.position.set(
                (isLeftSide ? -1 : 1) * k * 1.12,
                0.42,
                (p.lane - 0.5) * 0.15
              );
            } else if (t < 0.75) {
              const k = (t - 0.25) / 0.5;
              p.mesh.position.set(
                sideX + (isLeftSide ? -0.15 : 0.15) * Math.sin(k * Math.PI),
                0.45 + k * 2.1,
                (p.lane - 0.5) * 0.22
              );
            } else {
              const k = (t - 0.75) / 0.25;
              p.mesh.position.set(
                sideX * (1 - k),
                2.58 + k * 0.35,
                (p.lane - 0.5) * 0.15
              );
            }
            mat.color.setHex(isTorn && isLeftSide ? 0xef4444 : 0x38bdf8);
            mat.emissive.setHex(isTorn && isLeftSide ? 0xdc2626 : 0x0284c7);
          });
        }

        if (currentType === "gear") {
          const isSlip = currentMode === "internal_slip" && !fixing;
          const isOverload = currentMode === "viscosity_overload" && !fixing;
          const gearFactor = isOverload ? 0.28 : 1.0;

          if (parts.topGear && parts.bottomGear) {
            parts.topGear.rotation.z -= dt * activeSpeed * 3.2 * gearFactor;
            parts.bottomGear.rotation.z += dt * activeSpeed * 3.2 * gearFactor;
          }

          if (parts.gearHighlightMats) {
            parts.gearHighlightMats.forEach((m) => {
              if (isSlip) {
                m.emissive.setHex(0xef4444);
                m.emissiveIntensity = 0.9 + Math.sin(simTime * 8) * 0.3;
              } else if (isOverload) {
                m.emissive.setHex(0xf97316);
                m.emissiveIntensity = 1.1;
              } else {
                m.emissive.setHex(0x000000);
                m.emissiveIntensity = 0;
              }
            });
          }

          if (parts.heaterJacketMat) {
            parts.heaterJacketMat.emissive.setHex(
              isOverload ? 0x000000 : fixing ? 0xf97316 : 0x0ea5e9
            );
            parts.heaterJacketMat.emissiveIntensity = isOverload ? 0 : 0.7;
          }

          parts.particles.forEach((p) => {
            const mat = p.mesh.material as THREE.MeshStandardMaterial;
            if (p.isReverse) {
              p.mesh.visible = isSlip;
              if (isSlip) {
                p.progress = (p.progress + dt * activeSpeed * 0.95) % 1;
                p.mesh.position.set(
                  0.65 - p.progress * 1.3,
                  1.5 + (p.lane - 0.5) * 0.14,
                  (p.lane - 0.5) * 0.28
                );
                mat.color.setHex(0xef4444);
                mat.emissive.setHex(0xdc2626);
              }
              return;
            }

            p.progress =
              (p.progress + dt * activeSpeed * 0.55 * p.speedFactor * gearFactor) % 1;
            const t = p.progress;
            const isTopPath = p.lane >= 0.5;

            if (t < 0.25) {
              const k = t / 0.25;
              p.mesh.position.set(-1.55 + k * 0.85, 1.5, (p.lane - 0.5) * 0.3);
            } else if (t < 0.75) {
              const k = (t - 0.25) / 0.5;
              if (isTopPath) {
                const ang = Math.PI - k * Math.PI;
                p.mesh.position.set(
                  Math.cos(ang) * 0.66,
                  1.94 + Math.sin(ang) * 0.66,
                  (p.lane - 0.75) * 0.35
                );
              } else {
                const ang = Math.PI + k * Math.PI;
                p.mesh.position.set(
                  Math.cos(ang) * 0.66,
                  1.06 + Math.sin(ang) * 0.66,
                  (p.lane - 0.25) * 0.35
                );
              }
            } else {
              const k = (t - 0.75) / 0.25;
              p.mesh.position.set(0.7 + k * 0.95, 1.5, (p.lane - 0.5) * 0.3);
            }

            mat.color.setHex(isOverload ? 0xf97316 : 0xf59e0b);
            mat.emissive.setHex(isOverload ? 0xc2410c : 0xb45309);
          });
        }

        if (currentType === "piston") {
          const isHammer = currentMode === "water_hammer" && !fixing;
          const isPackLeak = currentMode === "packing_leak" && !fixing;

          const crankAngle = simTime * 4.2;
          const crankR = 0.26;
          const crankCenterX = -1.65;
          const crankCenterY = 1.5;

          const pinX = crankCenterX + Math.cos(crankAngle) * crankR;
          const pinY = crankCenterY + Math.sin(crankAngle) * crankR;
          const pistonX = 0.1 + Math.cos(crankAngle) * crankR;

          if (parts.crankGroup) {
            parts.crankGroup.rotation.z = crankAngle;
          }
          if (parts.pistonGroup) {
            parts.pistonGroup.position.x = pistonX;
          }
          if (parts.conRodMesh) {
            const midX = (pinX + (pistonX - 0.55)) / 2;
            const midY = (pinY + crankCenterY) / 2;
            parts.conRodMesh.position.set(midX, midY, 0);
            parts.conRodMesh.rotation.z = Math.atan2(
              crankCenterY - pinY,
              pistonX - 0.55 - pinX
            );
          }

          const velocityX = -Math.sin(crankAngle);
          if (parts.suctionValveMesh && parts.dischargeValveMesh) {
            parts.suctionValveMesh.position.y = velocityX < 0 ? 0.92 : 1.02;
            parts.dischargeValveMesh.position.y = velocityX > 0 ? 2.12 : 2.02;
          }

          if (parts.dampenerBladder && parts.dampenerBladderMat) {
            if (isHammer) {
              parts.dampenerBladder.scale.set(0.35, 0.45, 0.35);
              parts.dampenerBladderMat.color.setHex(0xef4444);
              parts.dampenerBladderMat.emissive.setHex(0xdc2626);
              parts.dampenerBladderMat.emissiveIntensity = 1.1;
            } else {
              const flex = 1 + Math.max(0, velocityX) * 0.16;
              parts.dampenerBladder.scale.set(flex, 1 / Math.sqrt(flex), flex);
              parts.dampenerBladderMat.color.setHex(0x10b981);
              parts.dampenerBladderMat.emissive.setHex(0x059669);
              parts.dampenerBladderMat.emissiveIntensity = 0.45;
            }
          }

          if (parts.shockwaveRing) {
            parts.shockwaveRing.visible = isHammer;
            if (isHammer) {
              const waveT = (simTime * 2.8) % 1;
              parts.shockwaveRing.position.set(1.25 + waveT * 0.9, 2.18, 0);
              const s = 0.7 + waveT * 1.4;
              parts.shockwaveRing.scale.set(1, s, s);
            }
          }

          if (parts.dischargePipeGroup) {
            parts.dischargePipeGroup.position.y = isHammer
              ? Math.sin(simTime * 38) * 0.045
              : 0;
          }

          if (parts.packingMat) {
            parts.packingMat.emissive.setHex(isPackLeak ? 0xf97316 : 0x000000);
            parts.packingMat.emissiveIntensity = isPackLeak ? 0.9 : 0;
          }

          parts.particles.forEach((p) => {
            const mat = p.mesh.material as THREE.MeshStandardMaterial;
            if (p.isLeak) {
              p.mesh.visible = isPackLeak;
              if (isPackLeak) {
                p.progress = (p.progress + dt * activeSpeed * 0.95) % 1;
                p.mesh.position.set(
                  -0.42 + (p.lane - 0.5) * 0.1,
                  1.34 - p.progress * 1.1,
                  (p.lane - 0.5) * 0.1
                );
                mat.color.setHex(0xf97316);
                mat.emissive.setHex(0xea580c);
              }
              return;
            }

            const pulseBoost = isHammer ? Math.max(0.15, velocityX + 0.6) : 1.0;
            p.progress =
              (p.progress + dt * activeSpeed * 0.62 * p.speedFactor * pulseBoost) % 1;
            const t = p.progress;

            if (t < 0.3) {
              const k = t / 0.3;
              p.mesh.position.set(1.0, 0.35 + k * 0.85, (p.lane - 0.5) * 0.15);
            } else if (t < 0.6) {
              const k = (t - 0.3) / 0.3;
              p.mesh.position.set(
                0.55 + k * 0.5,
                1.5 + (p.lane - 0.5) * 0.25,
                (p.lane - 0.5) * 0.22
              );
            } else {
              const k = (t - 0.6) / 0.4;
              p.mesh.position.set(
                1.05 + k * 1.15,
                2.18 + (p.lane - 0.5) * 0.12,
                (p.lane - 0.5) * 0.12
              );
            }
            mat.color.setHex(isHammer && t > 0.6 ? 0xef4444 : 0x38bdf8);
            mat.emissive.setHex(isHammer && t > 0.6 ? 0xdc2626 : 0x0284c7);
          });
        }
      }

      renderer.render(scene, camera);

      frameCount++;
      if (frameCount % 3 === 0 && container) {
        const defs = PUMP_DATA[pumpTypeRef.current].callouts;
        const w = container.clientWidth;
        const h = container.clientHeight;
        const projected: ProjectedCallout[] = defs.map((c) => {
          const vec = new THREE.Vector3(...c.position);
          vec.project(camera);
          const x = (vec.x * 0.5 + 0.5) * w;
          const y = (-vec.y * 0.5 + 0.5) * h;
          const visible = vec.z < 1 && x > 20 && x < w - 20 && y > 20 && y < h - 20;
          return {
            id: c.id,
            label: c.label,
            sublabel: c.sublabel,
            x,
            y,
            visible,
          };
        });
        setCallouts(projected);
      }
    };

    animationFrameId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      controls.removeEventListener("start", handleControlStart);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (pumpPartsRef.current?.pumpGroup) {
      scene.remove(pumpPartsRef.current.pumpGroup);
    }

    const pumpGroup = new THREE.Group();
    scene.add(pumpGroup);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.24,
      roughness: 0.15,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.8,
      roughness: 0.25,
    });

    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.75,
      roughness: 0.35,
    });

    const motorMat = new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      metalness: 0.5,
      roughness: 0.4,
    });

    const particles: FlowParticle[] = [];
    const particleGeo = new THREE.SphereGeometry(0.042, 10, 10);

    const spawnParticles = (
      count: number,
      opts?: { isReverse?: boolean; isLeak?: boolean }
    ) => {
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.7,
        });
        const mesh = new THREE.Mesh(particleGeo, mat);
        pumpGroup.add(mesh);
        particles.push({
          mesh,
          progress: i / count,
          lane: (i * 0.37) % 1,
          speedFactor: 0.88 + (i % 5) * 0.06,
          isReverse: opts?.isReverse,
          isLeak: opts?.isLeak,
        });
      }
    };

    const parts: PumpSceneRefs = {
      pumpGroup,
      particles,
    };

    if (pumpType === "centrifugal") {
      const motorBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.55, 0.55, 1.25, 24),
        motorMat
      );
      motorBody.rotation.z = Math.PI / 2;
      motorBody.position.set(-2.05, 1.45, 0);
      pumpGroup.add(motorBody);

      const pedestal = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 1.05, 0.75),
        darkMetalMat
      );
      pedestal.position.set(-1.6, 0.68, 0);
      pumpGroup.add(pedestal);

      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 1.6, 16),
        steelMat
      );
      shaft.rotation.z = Math.PI / 2;
      shaft.position.set(-0.75, 1.45, 0);
      pumpGroup.add(shaft);

      const sealBox = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.26, 0.45, 20),
        glassMat
      );
      sealBox.rotation.z = Math.PI / 2;
      sealBox.position.set(-0.95, 1.45, 0);
      pumpGroup.add(sealBox);

      const sealRingMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.9,
        roughness: 0.15,
      });
      const sealRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.04, 12, 24),
        sealRingMat
      );
      sealRing.rotation.y = Math.PI / 2;
      sealRing.position.set(-0.95, 1.45, 0);
      pumpGroup.add(sealRing);
      parts.sealRingMat = sealRingMat;

      const sealFlushMat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        metalness: 0.4,
        roughness: 0.3,
      });
      const flushPipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 0.55, 10),
        sealFlushMat
      );
      flushPipe.position.set(-0.95, 1.92, 0);
      pumpGroup.add(flushPipe);
      parts.sealFlushMat = sealFlushMat;

      const volute = new THREE.Mesh(
        new THREE.CylinderGeometry(0.92, 0.92, 0.46, 32),
        glassMat
      );
      volute.rotation.x = Math.PI / 2;
      volute.position.set(0.1, 1.45, 0);
      pumpGroup.add(volute);

      const voluteSupport = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.65, 0.42),
        darkMetalMat
      );
      voluteSupport.position.set(0.1, 0.48, 0);
      pumpGroup.add(voluteSupport);

      const impellerGroup = new THREE.Group();
      impellerGroup.position.set(0.1, 1.45, 0);
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.32, 20),
        steelMat
      );
      hub.rotation.x = Math.PI / 2;
      impellerGroup.add(hub);

      const vaneMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        metalness: 0.75,
        roughness: 0.25,
      });
      for (let i = 0; i < 6; i++) {
        const vane = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.05, 0.24),
          vaneMat
        );
        const angle = (i * Math.PI * 2) / 6;
        vane.position.set(Math.cos(angle) * 0.38, Math.sin(angle) * 0.38, 0);
        vane.rotation.z = angle + 0.45;
        impellerGroup.add(vane);
      }
      pumpGroup.add(impellerGroup);
      parts.impellerGroup = impellerGroup;

      const suctionPipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 1.25, 24),
        glassMat
      );
      suctionPipe.rotation.x = Math.PI / 2;
      suctionPipe.position.set(0.1, 1.45, 0.85);
      pumpGroup.add(suctionPipe);

      const dischargePipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 1.45, 24),
        glassMat
      );
      dischargePipe.position.set(0.85, 2.2, 0);
      pumpGroup.add(dischargePipe);

      const bubbles: THREE.Mesh[] = [];
      const bubbleGeo = new THREE.SphereGeometry(0.055, 10, 10);
      const bubbleMat = new THREE.MeshStandardMaterial({
        color: 0xff3b30,
        emissive: 0xff2d55,
        emissiveIntensity: 1.5,
      });
      for (let i = 0; i < 14; i++) {
        const b = new THREE.Mesh(bubbleGeo, bubbleMat);
        b.visible = false;
        pumpGroup.add(b);
        bubbles.push(b);
      }
      parts.cavitationBubbles = bubbles;

      spawnParticles(36);
      spawnParticles(10, { isLeak: true });
    }

    if (pumpType === "aodd") {
      const airBlockMat = new THREE.MeshStandardMaterial({
        color: 0xd97706,
        metalness: 0.6,
        roughness: 0.3,
      });
      const centerBlock = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 1.05, 0.72),
        airBlockMat
      );
      centerBlock.position.set(0, 1.5, 0);
      pumpGroup.add(centerBlock);

      const muffler = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.16, 0.45, 16),
        darkMetalMat
      );
      muffler.position.set(0, 2.25, 0);
      pumpGroup.add(muffler);

      const aoddRodGroup = new THREE.Group();
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 1.85, 14),
        steelMat
      );
      rod.rotation.z = Math.PI / 2;
      rod.position.set(0, 1.5, 0);
      aoddRodGroup.add(rod);
      pumpGroup.add(aoddRodGroup);
      parts.aoddRodGroup = aoddRodGroup;

      const leftChamber = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 24, 20),
        glassMat
      );
      leftChamber.scale.set(0.65, 1.05, 1.05);
      leftChamber.position.set(-1.05, 1.5, 0);
      pumpGroup.add(leftChamber);

      const rightChamber = new THREE.Mesh(
        new THREE.SphereGeometry(0.68, 24, 20),
        glassMat
      );
      rightChamber.scale.set(0.65, 1.05, 1.05);
      rightChamber.position.set(1.05, 1.5, 0);
      pumpGroup.add(rightChamber);

      const diaphragmLeftMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.4,
      });
      const diaphragmLeft = new THREE.Mesh(
        new THREE.SphereGeometry(0.56, 20, 16),
        diaphragmLeftMat
      );
      diaphragmLeft.scale.set(0.28, 0.95, 0.95);
      diaphragmLeft.position.set(-0.82, 1.5, 0);
      pumpGroup.add(diaphragmLeft);
      parts.diaphragmLeft = diaphragmLeft;
      parts.diaphragmLeftMat = diaphragmLeftMat;

      const diaphragmRight = new THREE.Mesh(
        new THREE.SphereGeometry(0.56, 20, 16),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 })
      );
      diaphragmRight.scale.set(0.28, 0.95, 0.95);
      diaphragmRight.position.set(0.82, 1.5, 0);
      pumpGroup.add(diaphragmRight);
      parts.diaphragmRight = diaphragmRight;

      const bottomManifold = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 2.5, 16),
        glassMat
      );
      bottomManifold.rotation.z = Math.PI / 2;
      bottomManifold.position.set(0, 0.42, 0);
      pumpGroup.add(bottomManifold);

      const topManifold = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 2.5, 16),
        glassMat
      );
      topManifold.rotation.z = Math.PI / 2;
      topManifold.position.set(0, 2.58, 0);
      pumpGroup.add(topManifold);

      const ballGeo = new THREE.SphereGeometry(0.1, 16, 16);
      const bottomLeftMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc });
      const stdBallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc });

      const bottomLeft = new THREE.Mesh(ballGeo, bottomLeftMat);
      bottomLeft.position.set(-1.12, 0.75, 0);
      pumpGroup.add(bottomLeft);

      const topLeft = new THREE.Mesh(ballGeo, stdBallMat);
      topLeft.position.set(-1.12, 2.25, 0);
      pumpGroup.add(topLeft);

      const bottomRight = new THREE.Mesh(ballGeo, stdBallMat);
      bottomRight.position.set(1.12, 0.75, 0);
      pumpGroup.add(bottomRight);

      const topRight = new THREE.Mesh(ballGeo, stdBallMat);
      topRight.position.set(1.12, 2.25, 0);
      pumpGroup.add(topRight);

      const debrisMesh = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.065),
        new THREE.MeshStandardMaterial({
          color: 0xef4444,
          emissive: 0xdc2626,
          emissiveIntensity: 1.2,
        })
      );
      debrisMesh.position.set(-1.12, 0.72, 0.04);
      debrisMesh.visible = false;
      pumpGroup.add(debrisMesh);

      parts.checkBalls = {
        bottomLeft,
        bottomLeftMat,
        topLeft,
        bottomRight,
        topRight,
        debrisMesh,
      };

      spawnParticles(34);
      spawnParticles(10, { isLeak: true });
    }

    if (pumpType === "gear") {
      const topHousing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.76, 0.76, 0.56, 28),
        glassMat
      );
      topHousing.rotation.x = Math.PI / 2;
      topHousing.position.set(0, 1.94, 0);
      pumpGroup.add(topHousing);

      const bottomHousing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.76, 0.76, 0.56, 28),
        glassMat
      );
      bottomHousing.rotation.x = Math.PI / 2;
      bottomHousing.position.set(0, 1.06, 0);
      pumpGroup.add(bottomHousing);

      const sucPipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 1.1, 20),
        glassMat
      );
      sucPipe.rotation.z = Math.PI / 2;
      sucPipe.position.set(-1.15, 1.5, 0);
      pumpGroup.add(sucPipe);

      const disPipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 1.1, 20),
        glassMat
      );
      disPipe.rotation.z = Math.PI / 2;
      disPipe.position.set(1.15, 1.5, 0);
      pumpGroup.add(disPipe);

      const heaterJacketMat = new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        metalness: 0.6,
        roughness: 0.3,
      });
      const bottomHeater = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 1.4, 14),
        heaterJacketMat
      );
      bottomHeater.rotation.z = Math.PI / 2;
      bottomHeater.position.set(0, 0.32, 0);
      pumpGroup.add(bottomHeater);
      parts.heaterJacketMat = heaterJacketMat;

      const gearGeo = createGearGeometry(12, 0.44, 0.44);
      const topGearMat = new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        metalness: 0.85,
        roughness: 0.2,
      });
      const bottomGearMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        metalness: 0.85,
        roughness: 0.2,
      });

      const topGear = new THREE.Group();
      topGear.add(new THREE.Mesh(gearGeo, topGearMat));
      topGear.position.set(0, 1.94, 0);
      pumpGroup.add(topGear);

      const bottomGear = new THREE.Group();
      bottomGear.add(new THREE.Mesh(gearGeo, bottomGearMat));
      bottomGear.position.set(0, 1.06, 0);
      bottomGear.rotation.z = Math.PI / 12;
      pumpGroup.add(bottomGear);

      parts.topGear = topGear;
      parts.bottomGear = bottomGear;
      parts.gearHighlightMats = [topGearMat, bottomGearMat];

      spawnParticles(36);
      spawnParticles(12, { isReverse: true });
    }

    if (pumpType === "piston") {
      const crankGroup = new THREE.Group();
      crankGroup.position.set(-1.65, 1.5, 0);
      const crankDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.38, 0.14, 24),
        darkMetalMat
      );
      crankDisc.rotation.x = Math.PI / 2;
      crankGroup.add(crankDisc);

      const crankPin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.24, 14),
        steelMat
      );
      crankPin.rotation.x = Math.PI / 2;
      crankPin.position.set(0.26, 0, 0);
      crankGroup.add(crankPin);
      pumpGroup.add(crankGroup);
      parts.crankGroup = crankGroup;

      const conRodMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.25, 0.09, 0.08),
        steelMat
      );
      pumpGroup.add(conRodMesh);
      parts.conRodMesh = conRodMesh;

      const pistonGroup = new THREE.Group();
      const pistonRod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.9, 14),
        steelMat
      );
      pistonRod.rotation.z = Math.PI / 2;
      pistonRod.position.set(-0.25, 1.5, 0);
      pistonGroup.add(pistonRod);

      const pistonHead = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.26, 22),
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          metalness: 0.8,
          roughness: 0.2,
        })
      );
      pistonHead.rotation.z = Math.PI / 2;
      pistonHead.position.set(0.22, 1.5, 0);
      pistonGroup.add(pistonHead);
      pumpGroup.add(pistonGroup);
      parts.pistonGroup = pistonGroup;

      const packingMat = new THREE.MeshStandardMaterial({
        color: 0x475569,
        metalness: 0.6,
        roughness: 0.4,
      });
      const stuffingBox = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.28, 20),
        packingMat
      );
      stuffingBox.rotation.z = Math.PI / 2;
      stuffingBox.position.set(-0.42, 1.5, 0);
      pumpGroup.add(stuffingBox);
      parts.packingMat = packingMat;

      const cylinder = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.32, 1.35, 24),
        glassMat
      );
      cylinder.rotation.z = Math.PI / 2;
      cylinder.position.set(0.32, 1.5, 0);
      pumpGroup.add(cylinder);

      const valveMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        metalness: 0.7,
        roughness: 0.2,
      });
      const suctionValveMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.08, 16),
        valveMat
      );
      suctionValveMesh.position.set(1.0, 0.95, 0);
      pumpGroup.add(suctionValveMesh);
      parts.suctionValveMesh = suctionValveMesh;

      const dischargeValveMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.08, 16),
        valveMat
      );
      dischargeValveMesh.position.set(1.0, 2.05, 0);
      pumpGroup.add(dischargeValveMesh);
      parts.dischargeValveMesh = dischargeValveMesh;

      const dischargePipeGroup = new THREE.Group();
      const disVertical = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 1.9, 18),
        glassMat
      );
      disVertical.position.set(1.0, 1.25, 0);
      dischargePipeGroup.add(disVertical);

      const disHorizontal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 1.3, 18),
        glassMat
      );
      disHorizontal.rotation.z = Math.PI / 2;
      disHorizontal.position.set(1.6, 2.18, 0);
      dischargePipeGroup.add(disHorizontal);

      const dampenerShell = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 22, 20),
        glassMat
      );
      dampenerShell.scale.set(0.85, 1.25, 0.85);
      dampenerShell.position.set(1.3, 2.75, 0);
      dischargePipeGroup.add(dampenerShell);

      const dampenerBladderMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.45,
      });
      const dampenerBladder = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 18, 16),
        dampenerBladderMat
      );
      dampenerBladder.scale.set(0.85, 1.15, 0.85);
      dampenerBladder.position.set(1.3, 2.82, 0);
      dischargePipeGroup.add(dampenerBladder);
      parts.dampenerBladder = dampenerBladder;
      parts.dampenerBladderMat = dampenerBladderMat;

      const shockwaveRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.2, 0.035, 10, 24),
        new THREE.MeshStandardMaterial({
          color: 0xef4444,
          emissive: 0xdc2626,
          emissiveIntensity: 1.5,
        })
      );
      shockwaveRing.rotation.y = Math.PI / 2;
      shockwaveRing.visible = false;
      dischargePipeGroup.add(shockwaveRing);
      parts.shockwaveRing = shockwaveRing;

      pumpGroup.add(dischargePipeGroup);
      parts.dischargePipeGroup = dischargePipeGroup;

      spawnParticles(32);
      spawnParticles(10, { isLeak: true });
    }

    pumpPartsRef.current = parts;
  }, [pumpType]);

  return (
    <div className="relative w-full h-full select-none overflow-hidden bg-slate-950">
      <div ref={containerRef} className="w-full h-full" />

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {callouts.map(
          (item) =>
            item.visible && (
              <div
                key={item.id}
                style={{
                  transform: `translate3d(${item.x}px, ${item.y}px, 0)`,
                }}
                className="absolute -translate-x-1/2 -translate-y-full transition-transform duration-75"
              >
                <div className="rounded border border-cyan-500/40 bg-slate-900/85 px-2.5 py-1 shadow-lg backdrop-blur-sm">
                  <div className="text-[11px] font-semibold text-cyan-300 leading-tight">
                    {item.label}
                  </div>
                  <div className="text-[10px] text-slate-400 leading-tight">
                    {item.sublabel}
                  </div>
                </div>
                <div className="mx-auto h-2.5 w-px bg-cyan-400/70" />
              </div>
            )
        )}
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur-sm">
        <span className="font-semibold text-cyan-400">Điều khiển 3D:</span>{" "}
        Chuột trái: Xoay • Cuộn: Phóng to/thu nhỏ • Chuột phải: Di chuyển
      </div>

      <div className="pointer-events-none absolute bottom-3 right-3 flex flex-wrap items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur-sm">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
          <span>Lưu chất chuẩn</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
          <span>Dầu nhớt / Khí nén</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-500 shadow-[0_0_8px_#ef4444]" />
          <span>Xâm thực / Rò rỉ / Xung áp</span>
        </div>
      </div>
    </div>
  );
}
