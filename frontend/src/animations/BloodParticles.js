import * as THREE from 'three';
import { PARTICLE_COUNT, seededRandom } from './bloodstreamConfig';

/**
 * Creates the 1,000 atmospheric plasma particles with DOF defocus shader
 * Preserved directly from blood-lab.html (createParticles).
 */
export function createBloodParticles(settings, totalCount = PARTICLE_COUNT) {
  const rand = seededRandom(221);
  const dustData = Array.from({ length: totalCount }, () => ({
    x: (rand() - 0.5) * 31,
    y: (rand() - 0.5) * 21,
    z: -56 + rand() * 69,
    phase: rand() * Math.PI * 2,
    scale: 0.4 + rand() * 1.3,
    pace: 0.5 + rand(),
  }));

  const dustPositions = new Float32Array(totalCount * 3);
  const scales = Float32Array.from(dustData, (d) => d.scale);

  const dustGeometry = new THREE.BufferGeometry();
  dustGeometry.setAttribute(
    'position',
    new THREE.BufferAttribute(dustPositions, 3).setUsage(THREE.DynamicDrawUsage)
  );
  dustGeometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));

  const dustMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(settings.particles.color) },
      uSize: { value: settings.particles.size },
      uOpacity: { value: settings.particles.opacity },
      uResolution: { value: 800 },
      uFocus: { value: settings.camera.focus },
      uBlur: { value: settings.camera.dof ? settings.camera.aperture : 0 },
    },
    vertexShader: `
      attribute float aScale;
      uniform float uSize, uResolution, uFocus, uBlur;
      varying float vDefocus, vDistance, vVisibility;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vDistance = -mv.z;
        vVisibility = smoothstep(-56.0, -32.0, position.z) * (1.0 - smoothstep(10.0, 16.0, position.z));
        vDefocus = min(abs(vDistance - uFocus) * uBlur * 90.0, 5.0);
        gl_PointSize = clamp(uSize * aScale * uResolution / max(vDistance, 1.0) * (1.0 + vDefocus), 1.0, 55.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vDefocus, vDistance, vVisibility;
      void main() {
        float radius = length(gl_PointCoord - 0.5) * 2.0;
        if (radius > 1.0) discard;
        float disk = smoothstep(1.0, 0.25, radius);
        float attenuation = exp(-vDistance * 0.018);
        float alpha = disk * uOpacity * attenuation * vVisibility / (1.0 + vDefocus * 0.35);
        gl_FragColor = vec4(uColor * (1.2 + disk * 0.5), alpha);
      }
    `,
  });

  const dust = new THREE.Points(dustGeometry, dustMaterial);
  dust.frustumCulled = false;

  return {
    dust,
    dustData,
    dustPositions,
    dustGeometry,
    dustMaterial,
    dustRandom: rand,
    update(dt, time, particleSettings, flowDirectionDeg) {
      const dirRad = (flowDirectionDeg * Math.PI) / 180;
      const dx = Math.cos(dirRad) * 0.13;
      const dy = Math.sin(dirRad) * 0.13;
      const activeCount = Math.min(particleSettings.count, totalCount);

      dustGeometry.setDrawRange(0, activeCount);

      for (let i = 0; i < activeCount; i++) {
        const d = dustData[i];
        d.z += dt * particleSettings.speed * d.pace * 3.6;
        d.x += dt * particleSettings.speed * dx;
        d.y += dt * particleSettings.speed * dy;
        if (d.z > 18) {
          d.z = -58 - rand() * 5;
          d.x = (rand() - 0.5) * 31;
          d.y = (rand() - 0.5) * 21;
        }
        dustPositions[i * 3] = d.x + Math.sin(time * 0.25 + d.phase) * particleSettings.turbulence;
        dustPositions[i * 3 + 1] =
          d.y + Math.cos(time * 0.35 + d.phase) * particleSettings.turbulence * 0.6;
        dustPositions[i * 3 + 2] = d.z;
      }
      dustGeometry.attributes.position.needsUpdate = true;
    },
    dispose() {
      dustGeometry.dispose();
      dustMaterial.dispose();
    },
  };
}
