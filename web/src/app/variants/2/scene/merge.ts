import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Lit = THREE.MeshStandardMaterial | THREE.MeshLambertMaterial;
type Bin = { mat: THREE.Material; cast: boolean; geos: THREE.BufferGeometry[] };

/**
 * Bakes plain meshes that sit in one rigid group into as few draw calls as possible: flat colours become vertex colours on
 * a shared material, painted faces of multi-material boxes are split out per painting, and `chunk` cuts long roads into lengths.
 * Clickable meshes (userData.act) stay in the tree as invisible hit shapes, because the raycaster ignores visibility.
 */
export function mergeStatic(root: THREE.Object3D, moving: Set<THREE.Object3D>, chunk = 0, rigid = false) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(),
    bins = new Map<string, Bin>(),
    gone: THREE.Mesh[] = [],
    v = new THREE.Vector3();
  const bake = (src: THREE.Material): Lit | null =>
    (src instanceof THREE.MeshStandardMaterial || src instanceof THREE.MeshLambertMaterial) &&
    !src.map &&
    (!src.transparent || src.userData.fade) &&
    !src.vertexColors
      ? src
      : null;
  const put = (g: THREE.BufferGeometry, src: THREE.Material, cast: boolean, z: number) => {
    const flat = bake(src),
      std = flat instanceof THREE.MeshStandardMaterial ? flat : null,
      metal = !!std && std.metalness > 0.5,
      gloss = !!std && std.roughness < 0.15;
    const key = `${flat ? `${flat.type}${metal}${gloss}${flat.side}${flat.onBeforeCompile.toString().length}` : src.uuid}|${cast}|${chunk ? Math.floor(z / chunk) : 0}`;
    let b = bins.get(key);
    if (!b) {
      let mat = src;
      if (flat) {
        mat = std
          ? new THREE.MeshStandardMaterial({
              vertexColors: true,
              side: src.side,
              roughness: metal ? 0.18 : gloss ? 0.08 : 0.55,
              metalness: metal ? 1 : gloss ? 0.3 : 0,
            })
          : new THREE.MeshLambertMaterial({ vertexColors: true, side: src.side });
        if (!std) {
          mat.onBeforeCompile = src.onBeforeCompile;
          mat.transparent = src.transparent;
        }
      }
      bins.set(key, (b = { mat, cast, geos: [] }));
    }
    if (flat) {
      const n = g.attributes.position.count,
        c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) flat.color.toArray(c, i * 3);
      g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    }
    b.geos.push(g);
  };
  const walk = (o: THREE.Object3D) => {
    if (o !== root && moving.has(o)) return;
    const m = o as THREE.Mesh,
      list = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    if (
      m.isMesh &&
      !(o instanceof THREE.InstancedMesh) &&
      !list.some((x) => x instanceof THREE.ShaderMaterial) &&
      m.geometry.attributes.uv &&
      !m.geometry.attributes.color &&
      !m.children.length
    ) {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(),
        groups = [...m.geometry.groups];
      g.clearGroups();
      g.applyMatrix4(m.matrixWorld).applyMatrix4(inv);
      for (const k of Object.keys(g.attributes))
        if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
      const z = v.setFromMatrixPosition(m.matrixWorld).z,
        cast = rigid || m.castShadow;
      if (list.length === 1) put(g, list[0], cast, z);
      else {
        for (const r of groups) {
          const part = new THREE.BufferGeometry();
          for (const k of ["position", "normal", "uv"]) {
            const a = g.attributes[k] as THREE.BufferAttribute;
            part.setAttribute(
              k,
              new THREE.BufferAttribute(
                (a.array as Float32Array).slice(r.start * a.itemSize, (r.start + r.count) * a.itemSize),
                a.itemSize,
              ),
            );
          }
          put(part, list[r.materialIndex ?? 0], cast, z);
        }
        g.dispose();
      }
      gone.push(m);
    }
    for (const c of [...o.children]) walk(c);
  };
  walk(root);
  for (const m of gone)
    if (m.userData.act) m.visible = false;
    else {
      m.removeFromParent();
      m.geometry.dispose();
    }
  for (const b of bins.values()) {
    const g = mergeGeometries(b.geos);
    b.geos.forEach((x) => x.dispose());
    if (!g) continue;
    const m = new THREE.Mesh(g, b.mat);
    m.castShadow = b.cast;
    m.receiveShadow = b.cast;
    if (b.mat.userData.fade || (b.mat as THREE.Material).transparent) m.renderOrder = -1;
    root.add(m);
  }
}
