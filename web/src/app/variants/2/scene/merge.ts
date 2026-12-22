import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Bakes plain, non-interactive meshes that sit in static groups into one mesh per material (and per chunk of road). */
export function mergeStatic(root: THREE.Object3D, moving: Set<THREE.Object3D>, chunk = 0) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), bins = new Map<string, { mat: THREE.Material; cast: boolean; geos: THREE.BufferGeometry[] }>(), gone: THREE.Mesh[] = [], v = new THREE.Vector3();
  const walk = (o: THREE.Object3D) => {
    if (o !== root && moving.has(o)) return;
    const m = o as THREE.Mesh;
    if (m.isMesh && !(o instanceof THREE.InstancedMesh) && !Array.isArray(m.material) && !(m.material instanceof THREE.ShaderMaterial) && !m.userData.act && m.geometry.attributes.uv && !m.geometry.attributes.color && !m.children.length) {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g.clearGroups(); g.applyMatrix4(m.matrixWorld).applyMatrix4(inv);
      for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
      v.setFromMatrixPosition(m.matrixWorld); const key = `${m.material.uuid}|${m.castShadow}|${chunk ? Math.floor(v.z / chunk) : 0}`;
      let b = bins.get(key); if (!b) bins.set(key, (b = { mat: m.material, cast: m.castShadow, geos: [] })); b.geos.push(g); gone.push(m);
    }
    for (const c of [...o.children]) walk(c);
  };
  walk(root);
  for (const m of gone) { m.removeFromParent(); m.geometry.dispose(); }
  for (const b of bins.values()) { const g = mergeGeometries(b.geos); b.geos.forEach((x) => x.dispose()); if (!g) continue; const m = new THREE.Mesh(g, b.mat); m.castShadow = b.cast; m.receiveShadow = b.cast; root.add(m); }
}
