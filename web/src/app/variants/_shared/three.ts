/* Helpers for the variants that draw with three.js. Kept apart from kit.ts so that pages without 3D never load it. */
import * as THREE from "three";

/**
 * A reflection map that survives a lost graphics context. Phones throw the context away for tabs left in the
 * background; three.js then rebuilds its own buffers, but not pictures it rendered itself, so metal and glass would
 * come back black. This draws them again, along with shadows that are not redrawn every frame.
 * `draw` renders the map. `scenes` lists the scenes whose materials may use it.
 */
export function createReflections(
  renderer: THREE.WebGLRenderer,
  draw: (pmrem: THREE.PMREMGenerator) => THREE.WebGLRenderTarget,
  scenes: () => THREE.Scene[],
) {
  const make = () => {
    const p = new THREE.PMREMGenerator(renderer),
      t = draw(p);
    p.dispose();
    return t;
  };
  let target = make();
  const redraw = () => {
    const old = target.texture;
    target = make();
    for (const scene of scenes()) {
      if (scene.environment === old) scene.environment = target.texture;
      scene.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        for (const x of (Array.isArray(m) ? m : m ? [m] : []) as THREE.MeshStandardMaterial[])
          if (x.envMap === old) x.envMap = target.texture;
        const light = o as THREE.DirectionalLight;
        if (light.isLight && light.shadow) light.shadow.needsUpdate = true;
      });
    }
    renderer.shadowMap.needsUpdate = true;
  };
  renderer.domElement.addEventListener("webglcontextrestored", redraw);
  return {
    get texture() {
      return target.texture;
    },
    dispose() {
      renderer.domElement.removeEventListener("webglcontextrestored", redraw);
      target.dispose();
    },
  };
}

/**
 * Compiles every shader in the scene without freezing the page, including objects that only appear later on, so
 * nothing stutters when they do. Await it before the first frame. Resolves when all are ready, or after `limit` ms,
 * so a slow driver can never keep the scene hidden.
 */
export function warmUp(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  limit = 6000,
): Promise<void> {
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production"; // each check waits for the graphics card
  return new Promise((done) => {
    const t = setTimeout(done, limit);
    renderer
      .compileAsync(scene, camera)
      .catch(() => {})
      .then(() => {
        clearTimeout(t);
        done();
      });
  });
}
