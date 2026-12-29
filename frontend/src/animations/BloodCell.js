import * as THREE from 'three';
import { seededRandom } from './bloodstreamConfig';

/**
 * Generates realistic biconcave red blood cell BufferGeometry
 * Preserved directly from blood-lab.html (function f).
 */
export function createBloodCellGeometry(cellSettings, segU = 88, segV = 48) {
  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];

  for (let vIdx = 0; vIdx <= segV; vIdx++) {
    const phi = (vIdx / segV) * Math.PI;
    const sinPhi = Math.sin(phi);
    const sinPhiSq = sinPhi * sinPhi;
    const profile =
      1 -
      cellSettings.dent +
      cellSettings.dent *
        ((2.2 + cellSettings.rim * 0.9) * sinPhiSq -
          (0.8 + cellSettings.rim * 0.5) * sinPhiSq * sinPhiSq);
    const zBase = cellSettings.thickness * Math.cos(phi) * profile;

    for (let uIdx = 0; uIdx <= segU; uIdx++) {
      const theta = (uIdx / segU) * Math.PI * 2;
      const asym =
        cellSettings.asymmetry *
        (0.46 * Math.sin(theta * 3 + 0.4) +
          0.26 * Math.cos(theta * 5 - phi * 2) +
          0.18 * Math.sin(theta * 9 + phi * 3));
      const r = cellSettings.radius * sinPhi * (1 + asym * sinPhi);
      const z =
        zBase * (1 + asym * 0.6) +
        cellSettings.asymmetry * 0.16 * sinPhiSq * Math.sin(theta * 4 + phi * 2);

      positions.push(r * Math.cos(theta), r * Math.sin(theta), z);
      uvs.push(uIdx / segU, vIdx / segV);

      const shade =
        1 - cellSettings.dent * (0.68 - 0.68 * THREE.MathUtils.smoothstep(sinPhi, 0.12, 0.88));
      colors.push(shade, shade, shade);

      if (vIdx < segV && uIdx < segU) {
        const a = vIdx * (segU + 1) + uIdx;
        const b = a + segU + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const normals = geometry.attributes.normal;
  const seamNormal = new THREE.Vector3();
  for (let vIdx = 1; vIdx < segV; vIdx++) {
    const startIdx = vIdx * (segU + 1);
    const endIdx = startIdx + segU;
    seamNormal
      .fromBufferAttribute(normals, startIdx)
      .add(new THREE.Vector3().fromBufferAttribute(normals, endIdx))
      .normalize();
    normals.setXYZ(startIdx, seamNormal.x, seamNormal.y, seamNormal.z);
    normals.setXYZ(endIdx, seamNormal.x, seamNormal.y, seamNormal.z);
  }
  for (let uIdx = 0; uIdx <= segU; uIdx++) {
    normals.setXYZ(uIdx, 0, 0, 1);
    normals.setXYZ(segV * (segU + 1) + uIdx, 0, 0, -1);
  }
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Generates procedural 512x512 multi-octave membrane DataTexture
 * Preserved directly from blood-lab.html (function m).
 */
export function createMembraneTexture() {
  const rand = seededRandom(91);
  const octaves = [8, 24, 64, 160].map((count) => ({
    count,
    values: Float32Array.from({ length: count * count }, rand),
  }));
  const data = new Uint8Array(512 * 512 * 4);
  const smooth = (t) => t * t * (3 - 2 * t);
  const weights = [0.18, 0.23, 0.3, 0.29];

  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      let val = 0;
      octaves.forEach(({ count, values }, idx) => {
        const fx = (x / 512) * count;
        const fy = (y / 512) * count;
        const ix = Math.floor(fx);
        const iy = Math.floor(fy);
        const tx = smooth(fx - ix);
        const ty = smooth(fy - iy);
        const sample = (dx, dy) => values[((iy + dy) % count) * count + ((ix + dx) % count)];
        const row0 = THREE.MathUtils.lerp(sample(0, 0), sample(1, 0), tx);
        const row1 = THREE.MathUtils.lerp(sample(0, 1), sample(1, 1), tx);
        val += THREE.MathUtils.lerp(row0, row1, ty) * weights[idx];
      });
      const offset = (y * 512 + x) * 4;
      const byte = Math.round(val * 255);
      data[offset] = data[offset + 1] = data[offset + 2] = byte;
      data[offset + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(data, 512, 512);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Custom MeshPhysicalMaterial with triplanar membrane bump & subsurface scatter shader
 * Preserved directly from blood-lab.html (function h).
 */
export function createBloodCellMaterial(settings, membraneTexture) {
  const uniforms = {
    uMembrane: { value: membraneTexture },
    uTextureScale: { value: settings.cell.textureScale },
    uTextureStrength: { value: settings.cell.texture },
    uScatter: { value: settings.cell.scatter },
  };

  const material = new THREE.MeshPhysicalMaterial({
    color: settings.cell.color,
    roughness: settings.cell.roughness,
    metalness: 0,
    clearcoat: settings.cell.clearcoat,
    clearcoatRoughness: 0.3,
    sheen: settings.cell.sheen,
    sheenColor: new THREE.Color('#f76579'),
    sheenRoughness: 0.6,
    envMapIntensity: settings.light.reflection,
    vertexColors: true,
  });

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vMembranePosition;
        varying vec3 vMembraneNormal;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vMembranePosition = position;
        vMembraneNormal = normal;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uMembrane;
        uniform float uTextureScale;
        uniform float uTextureStrength;
        uniform float uScatter;
        varying vec3 vMembranePosition;
        varying vec3 vMembraneNormal;
        float membraneNoise(vec3 p) {
          vec3 weights = pow(abs(normalize(vMembraneNormal)), vec3(4.0));
          weights /= max(dot(weights, vec3(1.0)), 0.0001);
          return texture2D(uMembrane, p.yz).r * weights.x
            + texture2D(uMembrane, p.xz).r * weights.y
            + texture2D(uMembrane, p.xy).r * weights.z;
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float membraneColor = membraneNoise(vMembranePosition * uTextureScale * 0.23);
        diffuseColor.rgb *= mix(1.0, 0.72 + membraneColor * 0.5, min(uTextureStrength * 3.0, 1.0));`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        float height = membraneNoise(vMembranePosition * uTextureScale);
        vec3 surfQ0 = dFdx(-vViewPosition);
        vec3 surfQ1 = dFdy(-vViewPosition);
        vec3 surfR1 = cross(surfQ1, normal);
        vec3 surfR2 = cross(normal, surfQ0);
        float surfDet = dot(surfQ0, surfR1) * faceDirection;
        vec3 surfGradient = sign(surfDet) * (dFdx(height) * surfR1 + dFdy(height) * surfR2);
        normal = normalize(abs(surfDet) * normal - uTextureStrength * surfGradient);`
      )
      .replace(
        '#include <opaque_fragment>',
        `
        float membraneFresnel = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.6);
        float membraneBacklight = pow(saturate(dot(-normal, normalize(vec3(0.6, 0.8, -0.5)))), 2.0);
        outgoingLight += vec3(0.7, 0.018, 0.035) * uScatter
          * (membraneFresnel * 0.4 + membraneBacklight * 0.24);
        #include <opaque_fragment>`
      );
  };

  material.customProgramCacheKey = () => 'blood-membrane-v1';
  material.userData.uniforms = uniforms;
  return material;
}

/**
 * Generates convex hull vertices for Rapier3D physics collisions
 * Preserved directly from blood-lab.html (function C).
 */
export function createHullVertices(cellSettings, scale) {
  const vertices = [];
  for (let vIdx = 0; vIdx <= 8; vIdx++) {
    const phi = (vIdx / 8) * Math.PI;
    const sinPhi = Math.sin(phi);
    const sinPhiSq = sinPhi * sinPhi;
    const profile =
      1 -
      cellSettings.dent +
      cellSettings.dent *
        ((2.2 + cellSettings.rim * 0.9) * sinPhiSq -
          (0.8 + cellSettings.rim * 0.5) * sinPhiSq * sinPhiSq);
    const zBase = cellSettings.thickness * Math.cos(phi) * profile * scale;
    const uCount = vIdx === 0 || vIdx === 8 ? 1 : 16;

    for (let uIdx = 0; uIdx < uCount; uIdx++) {
      const theta = (uIdx / uCount) * Math.PI * 2;
      const asym =
        cellSettings.asymmetry *
        (0.46 * Math.sin(theta * 3 + 0.4) +
          0.26 * Math.cos(theta * 5 - phi * 2) +
          0.18 * Math.sin(theta * 9 + phi * 3));
      const r = cellSettings.radius * sinPhi * (1 + asym * sinPhi) * scale;
      const z =
        zBase * (1 + asym * 0.6) +
        cellSettings.asymmetry * 0.16 * sinPhiSq * Math.sin(theta * 4 + phi * 2) * scale;
      vertices.push(r * Math.cos(theta), r * Math.sin(theta), z);
    }
  }
  return new Float32Array(vertices);
}
