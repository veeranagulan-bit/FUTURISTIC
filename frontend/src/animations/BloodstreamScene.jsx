import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  createBloodstreamSettings,
  PRIMARY_CELL_COUNT,
  SMALL_CELL_COUNT,
  seededRandom,
} from './bloodstreamConfig';
import {
  createBloodCellGeometry,
  createBloodCellMaterial,
  createMembraneTexture,
} from './BloodCell';
import { createBloodParticles } from './BloodParticles';
import {
  appearanceScale,
  BloodstreamPhysics,
  createLane,
  initRapier,
  VisionHUD,
} from './BloodstreamPhysics';

const GRADE_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uVignette: { value: 0.36 },
    uGrain: { value: 0.025 },
    uSaturation: { value: 1.08 },
    uChromatic: { value: 0.0006 },
    uTime: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uVignette, uGrain, uSaturation, uChromatic, uTime;
    varying vec2 vUv;
    void main() {
      vec2 uv = vUv;
      vec2 offset = (uv - 0.5) * uChromatic;
      vec3 color = texture2D(tDiffuse, uv).rgb;
      color.r = texture2D(tDiffuse, uv + offset).r;
      color.b = texture2D(tDiffuse, uv - offset).b;
      float luminance = dot(color, vec3(0.2126, 0.7152, 0.0722));
      color = mix(vec3(luminance), color, uSaturation);
      float vignette = smoothstep(0.18, 0.73, length((uv - 0.5) * vec2(1.05, 1.0)));
      color *= 1.0 - vignette * uVignette;
      float noise = fract(sin(dot(gl_FragCoord.xy + mod(uTime, 127.0), vec2(12.9898, 78.233))) * 43758.5453);
      color += (noise - 0.5) * uGrain * 0.25;
      gl_FragColor = vec4(max(color, vec3(0.0)), 1.0);
    }
  `,
};

const HERO_PRESET_POSITIONS = [
  [-5.2, 1.35, -1.3, 1.07, 0.65, -0.35, -0.45],
  [3.8, 1.55, -1.7, 1.12, -0.2, 0.5, 0.45],
  [7.6, 2.7, -7, 1.22, 0.4, 0.75, -0.4],
  [1.5, -4.3, -1.5, 1.05, 1, -0.2, 0.2],
  [-7.8, -4.9, 7.6, 1.32, 0.4, 1.1, -0.4],
  [6.7, -4.3, 5, 1.16, 0.6, 0.3, 0.1],
  [-0.5, 4.6, -12, 0.9, 1.3, -0.5, 0.6],
  [-3.5, -3, -11, 1, 0.7, 0.4, 0.6],
  [3, -0.6, -17, 1.05, 0.8, -0.5, 0.3],
  [0.5, 0.2, -23, 0.7, -0.8, 0.5, 1],
  [-1.3, -0.6, -2.8, 0.64, 0.65, -0.4, 0.3],
  [0.1, 0.8, -6.5, 0.78, -0.5, 0.6, -0.2],
  [-1.8, -0.2, -10.5, 0.85, 0.4, -0.7, 0.4],
];

function computeScrollPresentation(progress) {
  const p = Math.max(0, Math.min(1, progress));
  const smooth = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  return {
    progress: p,
    centering: smooth(0.1, 0.38, p),
    retreat: smooth(0.4, 0.72, p) * 2.8,
    framing: smooth(0.74, 1, p),
    onScreen: true,
  };
}

/**
 * BloodstreamScene — Full Three.js + Rapier3D + Postprocessing bloodstream engine
 * Recreated directly from blood-lab.html with responsive mobile optimization.
 */
export default function BloodstreamScene({
  className = '',
  showVisionHud = true,
  scrollResponsive = true,
  compact = false,
  onLoadProgress,
  onReady,
}) {
  const containerRef = useRef(null);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let renderer;
    let composer;
    let physics;
    let vision;
    let particles;
    let environmentTarget;
    let backgroundTexture;
    let membraneTexture;
    let geometry;
    let heroGeometry;
    let smallGeometry;
    let material;
    let smallMaterial;
    let occlusionMaterial;
    let cellsMesh;
    let smallCellsMesh;
    let bokehPass;
    let bloomPass;
    let gradePass;
    let outputPass;

    const isMobile =
      window.matchMedia('(max-width: 767px), (pointer: coarse) and (max-height: 480px)').matches;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const settings = createBloodstreamSettings(
      compact || isMobile
        ? {
            flow: { count: compact ? 36 : 48 },
            particles: { count: compact ? 500 : 650, smallCount: compact ? 45 : 55 },
            vision: { enabled: showVisionHud && !compact },
            effects: { quality: isMobile ? 1.25 : 1.35 },
          }
        : {
            vision: { enabled: showVisionHud },
          }
    );

    const primaryTotal = PRIMARY_CELL_COUNT;
    const smallTotal = SMALL_CELL_COUNT;
    const pointer = new THREE.Vector2();
    const pointerSmooth = new THREE.Vector2();
    const matrixDummy = new THREE.Object3D();
    const colorDummy = new THREE.Color();
    let time = 0;
    let lastTime = performance.now();
    let presentation = computeScrollPresentation(0);

    const onPointerMove = (e) => {
      if (e.pointerType === 'touch') return;
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        ((e.clientY - rect.top) / rect.height) * 2 - 1
      );
    };
    const onPointerLeave = () => pointer.set(0, 0);
    const onVisibility = () => {
      lastTime = performance.now();
    };
    const onScroll = () => {
      if (!scrollResponsive) return;
      const rect = container.getBoundingClientRect();
      const onScreen = rect.bottom > 0 && rect.top < window.innerHeight;
      const total = Math.max(1, rect.height);
      const progress = Math.max(0, Math.min(1, -rect.top / total));
      presentation = { ...computeScrollPresentation(progress), onScreen };
    };

    const resize = () => {
      if (!container || !renderer || !composer || !physics) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      physics.setAspect(w / h);
      const pr = Math.min(window.devicePixelRatio || 1, settings.effects.quality, isMobile ? 1.35 : Infinity);
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h);
      composer.setPixelRatio(pr);
      composer.setSize(w, h);
      camera.aspect = w / h;
      camera.zoom = settings.camera.zoom * (isMobile ? Math.min(1, w / h / 0.78) : 1);
      if (isMobile) {
        camera.setViewOffset(w, h, 0, -h * 0.12, w, h);
      } else {
        camera.clearViewOffset();
      }
      camera.updateProjectionMatrix();
      if (particles) {
        particles.dustMaterial.uniforms.uResolution.value = h * pr;
      }
    };

    let camera;

    async function init() {
      try {
        onLoadProgress?.(15);
        await initRapier();
        if (disposed) return;
        onLoadProgress?.(45);

        const scene = new THREE.Scene();
        scene.fog = new THREE.FogExp2(settings.effects.fogColor, settings.effects.fog);

        camera = new THREE.PerspectiveCamera(settings.camera.fov, 1, 0.1, 90);
        camera.position.set(0, 0, 16);

        renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
        renderer.setClearColor('#11151d');
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = settings.effects.exposure;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        renderer.domElement.style.display = 'block';
        renderer.domElement.setAttribute('aria-label', 'Live 3D bloodstream animation');

        container.appendChild(renderer.domElement);

        // Studio environment map (PMREMGenerator)
        const envScene = new THREE.Scene();
        envScene.background = new THREE.Color('#10151b');
        const planeGeo = new THREE.PlaneGeometry(1, 1);
        for (const panel of [
          { color: '#d6f1fa', power: 3, pos: [7, 9, 4], size: [9, 5] },
          { color: '#ec2942', power: 2, pos: [-7, -3, 3], size: [7, 8] },
          { color: '#9edfea', power: 2.5, pos: [5, 4, -8], size: [5, 9] },
        ]) {
          const m = new THREE.Mesh(
            planeGeo,
            new THREE.MeshBasicMaterial({
              color: new THREE.Color(panel.color).multiplyScalar(panel.power),
              side: THREE.DoubleSide,
            })
          );
          m.position.fromArray(panel.pos);
          m.scale.set(...panel.size, 1);
          m.lookAt(0, 0, 0);
          envScene.add(m);
        }
        const pmrem = new THREE.PMREMGenerator(renderer);
        environmentTarget = pmrem.fromScene(envScene, 0.035);
        scene.environment = environmentTarget.texture;
        planeGeo.dispose();
        envScene.children.forEach((c) => c.material.dispose());
        pmrem.dispose();

        // 3-point + hemisphere lights
        const keyLight = new THREE.DirectionalLight(settings.light.keyColor, settings.light.key);
        keyLight.position.set(settings.light.keyX, settings.light.keyY, settings.light.keyZ);
        const fillLight = new THREE.DirectionalLight(settings.light.fillColor, settings.light.fill);
        fillLight.position.set(settings.light.fillX, settings.light.fillY, settings.light.fillZ);
        const rimLight = new THREE.DirectionalLight(settings.light.rimColor, settings.light.rim);
        rimLight.position.set(settings.light.rimX, settings.light.rimY, settings.light.rimZ);
        const ambientLight = new THREE.HemisphereLight('#b4d5e6', '#370511', settings.light.ambient);
        scene.add(keyLight, fillLight, rimLight, ambientLight);

        // Background radial gradient texture
        const bgCanvas = document.createElement('canvas');
        bgCanvas.width = 1536;
        bgCanvas.height = 864;
        const bgCtx = bgCanvas.getContext('2d');
        bgCtx.fillStyle = settings.effects.background;
        bgCtx.fillRect(0, 0, bgCanvas.width, bgCanvas.height);
        const addGlow = (gx, gy, gr, hex, alpha) => {
          const grad = bgCtx.createRadialGradient(gx, gy, 0, gx, gy, gr);
          const col = new THREE.Color(hex).clone().convertLinearToSRGB();
          const rgb = `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`;
          grad.addColorStop(0, `rgba(${rgb},${Math.min(alpha, 1)})`);
          grad.addColorStop(0.45, `rgba(${rgb},${Math.min(alpha * 0.4, 1)})`);
          grad.addColorStop(1, `rgba(${rgb},0)`);
          bgCtx.fillStyle = grad;
          bgCtx.fillRect(0, 0, bgCanvas.width, bgCanvas.height);
        };
        addGlow(1450, -80, 1250, settings.light.rimColor, settings.light.glow * 0.95);
        addGlow(1630, 100, 620, settings.light.keyColor, settings.light.glow * 0.85);
        addGlow(90, 690, 820, settings.light.fillColor, 0.26 + settings.light.fill * 0.035);
        addGlow(730, 770, 550, '#0b0d15', 0.6);
        backgroundTexture = new THREE.CanvasTexture(bgCanvas);
        backgroundTexture.colorSpace = THREE.SRGBColorSpace;
        scene.background = backgroundTexture;

        onLoadProgress?.(65);

        // Cells & materials
        membraneTexture = createMembraneTexture();
        material = createBloodCellMaterial(settings, membraneTexture);
        geometry = createBloodCellGeometry(settings.cell);
        heroGeometry = createBloodCellGeometry(settings.cell, 144, 80);
        const heroMesh = new THREE.Mesh(heroGeometry, material);
        scene.add(heroMesh);

        cellsMesh = new THREE.InstancedMesh(geometry, material, primaryTotal);
        cellsMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        cellsMesh.frustumCulled = false;
        cellsMesh.count = settings.flow.count;
        scene.add(cellsMesh);

        const rand = seededRandom(821);
        const cellData = Array.from({ length: primaryTotal }, (_, idx) => {
          const preset = HERO_PRESET_POSITIONS[idx];
          return {
            x: preset?.[0] ?? (rand() - 0.5) * 25,
            y: preset?.[1] ?? (rand() - 0.5) * 16,
            z: preset?.[2] ?? -9 - rand() * 28,
            scale: preset?.[3] ?? 0.35 + rand() * 0.7,
            rx: preset?.[4] ?? rand() * Math.PI,
            ry: preset?.[5] ?? (rand() - 0.5) * 2.4,
            rz: preset?.[6] ?? rand() * Math.PI * 2,
            phase: rand() * Math.PI * 2,
            pace: 0.65 + rand() * 0.65,
            tint: rand(),
            spin: rand() - 0.5,
            lane: createLane(idx),
          };
        });

        for (let i = 0; i < primaryTotal; i++) {
          const shade = 1 - cellData[i].tint * settings.cell.variation;
          cellsMesh.setColorAt(i, colorDummy.setRGB(shade, shade, shade));
        }
        if (cellsMesh.instanceColor) cellsMesh.instanceColor.needsUpdate = true;

        smallMaterial = material.clone();
        smallMaterial.color.set(settings.particles.smallColor);
        smallMaterial.onBeforeCompile = material.onBeforeCompile;
        smallMaterial.customProgramCacheKey = material.customProgramCacheKey;
        smallMaterial.userData.uniforms = material.userData.uniforms;

        smallGeometry = createBloodCellGeometry(settings.cell, 24, 14);
        smallCellsMesh = new THREE.InstancedMesh(smallGeometry, smallMaterial, smallTotal);
        smallCellsMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        smallCellsMesh.frustumCulled = false;
        smallCellsMesh.count = settings.particles.smallCount;
        scene.add(smallCellsMesh);

        const smallData = Array.from({ length: smallTotal }, () => ({
          x: (rand() - 0.5) * 25,
          y: (rand() - 0.5) * 16,
          z: -30 + rand() * 41,
          scale: 0.55 + rand() * 0.95,
          phase: rand() * Math.PI * 2,
          pace: 0.7 + rand() * 0.8,
        }));

        physics = new BloodstreamPhysics(
          settings,
          cellData,
          smallData,
          Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight)
        );
        physics.distribute();

        vision = new VisionHUD(settings);
        particles = createBloodParticles(settings);
        scene.add(particles.dust);

        onLoadProgress?.(85);

        // Post-processing pipeline
        occlusionMaterial = new THREE.MeshDepthMaterial({ colorWrite: false });
        composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));

        bokehPass = new BokehPass(scene, camera, {
          focus: settings.camera.focus,
          aperture: settings.camera.aperture,
          maxblur: settings.camera.blur,
        });
        bokehPass.enabled = settings.camera.dof && !compact;
        const origBokehRender = bokehPass.render.bind(bokehPass);
        bokehPass.render = (...args) => {
          const prevBg = scene.background;
          const prevDust = particles.dust.visible;
          scene.background = null;
          particles.dust.visible = false;
          try {
            origBokehRender(...args);
          } finally {
            scene.background = prevBg;
            particles.dust.visible = prevDust;
          }
        };
        composer.addPass(bokehPass);

        bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), settings.effects.bloom, 0.65, 0.85);
        composer.addPass(bloomPass);

        gradePass = new ShaderPass(GRADE_SHADER);
        gradePass.uniforms.uVignette.value = settings.effects.vignette;
        gradePass.uniforms.uGrain.value = settings.effects.grain;
        gradePass.uniforms.uSaturation.value = settings.effects.saturation;
        gradePass.uniforms.uChromatic.value = settings.effects.chromatic;
        composer.addPass(gradePass);

        outputPass = new OutputPass();
        composer.addPass(outputPass);

        window.addEventListener('resize', resize);
        window.addEventListener('pointermove', onPointerMove, { passive: true });
        document.addEventListener('pointerleave', onPointerLeave);
        document.addEventListener('visibilitychange', onVisibility);
        if (scrollResponsive) window.addEventListener('scroll', onScroll, { passive: true });

        renderer.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          setWebglError(true);
        });

        resize();
        onScroll();
        onLoadProgress?.(100);
        onReady?.();

        const renderFrame = (now, force = false) => {
          const dt = Math.min((now - lastTime) / 1000, 0.05);
          lastTime = now;
          if (!force && (document.hidden || !presentation.onScreen)) return;

          const activeDt = prefersReducedMotion ? 0 : dt;
          time += activeDt;

          physics.step(activeDt);
          heroMesh.position.copy(physics.hero.rendered.position);
          heroMesh.quaternion.copy(physics.hero.rendered.rotation);
          heroMesh.scale.setScalar(settings.flow.heroScale);

          for (let i = 0; i < cellsMesh.count; i++) {
            const rec = physics.cells[i];
            matrixDummy.position.copy(rec.rendered.position);
            matrixDummy.quaternion.copy(rec.rendered.rotation);
            const app = appearanceScale(matrixDummy.position.z, settings.physics.appearance);
            matrixDummy.scale.setScalar(Math.max(1e-5, rec.scale * app));
            matrixDummy.updateMatrix();
            cellsMesh.setMatrixAt(i, matrixDummy.matrix);
          }
          cellsMesh.instanceMatrix.needsUpdate = true;

          for (let i = 0; i < smallCellsMesh.count; i++) {
            const rec = physics.smallCells[i];
            matrixDummy.position.copy(rec.rendered.position);
            matrixDummy.quaternion.copy(rec.rendered.rotation);
            const app = appearanceScale(matrixDummy.position.z, settings.physics.appearance);
            matrixDummy.scale.setScalar(Math.max(1e-5, rec.scale * app));
            matrixDummy.updateMatrix();
            smallCellsMesh.setMatrixAt(i, matrixDummy.matrix);
          }
          smallCellsMesh.instanceMatrix.needsUpdate = true;

          particles.update(activeDt, time, settings.particles, settings.flow.direction);

          const smoothTime = settings.camera.parallaxSmoothing;
          const lerpAlpha = smoothTime > 0 ? 1 - Math.exp(-dt / smoothTime) : 1;
          pointerSmooth.lerp(pointer, lerpAlpha);
          const parallaxAmt = settings.camera.parallax * (1 - presentation.centering);
          camera.position.x = pointerSmooth.x * parallaxAmt;
          camera.position.y = -pointerSmooth.y * parallaxAmt * 0.6;
          camera.position.z = 16 + presentation.retreat;
          const anchor = physics.heroAnchor;
          camera.lookAt(anchor.x, anchor.y, anchor.z);

          bokehPass.uniforms.focus.value = settings.camera.focus + presentation.retreat;
          particles.dustMaterial.uniforms.uFocus.value = settings.camera.focus + presentation.retreat;
          gradePass.uniforms.uTime.value = time;

          composer.render(dt);

          if (vision.root.visible) {
            vision.update(heroMesh, camera, time, physics.impactPulse);
            const prevAuto = renderer.autoClear;
            const prevBg = scene.background;
            const prevOverride = scene.overrideMaterial;
            const prevDust = particles.dust.visible;
            renderer.autoClear = false;
            scene.background = null;
            scene.overrideMaterial = occlusionMaterial;
            particles.dust.visible = false;
            try {
              renderer.setRenderTarget(null);
              renderer.clearDepth();
              renderer.render(scene, camera);
            } finally {
              renderer.autoClear = prevAuto;
              scene.background = prevBg;
              scene.overrideMaterial = prevOverride;
              particles.dust.visible = prevDust;
            }
            vision.render(renderer, camera);
          }
        };

        renderFrame(performance.now(), true);
        renderer.setAnimationLoop((now) => renderFrame(now));
      } catch (err) {
        console.error('BloodstreamScene initialization error:', err);
        setWebglError(true);
        onReady?.();
      }
    }

    init();

    return () => {
      disposed = true;
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      if (scrollResponsive) window.removeEventListener('scroll', onScroll);

      if (renderer) {
        renderer.setAnimationLoop(null);
        renderer.dispose();
        renderer.domElement?.remove();
      }
      physics?.dispose();
      vision?.dispose();
      particles?.dispose();
      [geometry, heroGeometry, smallGeometry].forEach((g) => g?.dispose());
      [material, smallMaterial, occlusionMaterial].forEach((m) => m?.dispose());
      [cellsMesh, smallCellsMesh].forEach((m) => m?.dispose());
      [bokehPass, bloomPass, gradePass, outputPass].forEach((p) => p?.dispose());
      composer?.dispose();
      environmentTarget?.dispose();
      membraneTexture?.dispose();
      backgroundTexture?.dispose();
    };
  }, [showVisionHud, scrollResponsive, compact]);

  if (webglError) {
    return (
      <div
        className={`absolute inset-0 bg-blood-hero ${className}`}
        aria-label="Bloodstream visual backdrop"
      />
    );
  }

  return <div ref={containerRef} className={`absolute inset-0 overflow-hidden ${className}`} />;
}
