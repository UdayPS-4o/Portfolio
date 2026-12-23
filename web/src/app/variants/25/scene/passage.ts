import * as THREE from "three";
import { smooth, span } from "../../_shared/kit";
import { LINE, STOPS } from "../stops";
import type { Kit } from "./kit";

/**
 * What the visitor sees between two stops: the train doors slide shut, the tunnel streaks past the windows, the doors
 * open on the next station. Between Experience and Projects a floor slab passes instead, as on an escalator.
 * Drawn over the stations with its own flat camera.
 */
export function createPassage(kit: Kit) {
  const scene = new THREE.Scene(),
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
  const basic = (map: THREE.Texture | null, transparent = false) =>
    new THREE.MeshBasicMaterial({ map, transparent, depthTest: false, depthWrite: false, toneMapped: false });
  const quad = new THREE.PlaneGeometry(1, 1);
  const add = (m: THREE.Material, order: number) => {
    const o = new THREE.Mesh(quad, m);
    o.renderOrder = order;
    scene.add(o);
    return o;
  };
  const streaks = kit.canvasTexture(1024, 256, (g) => {
    g.fillStyle = "#8c8c8c";
    g.fillRect(0, 0, 1024, 256);
    g.fillStyle = "#a9a9a9";
    g.fillRect(0, 60, 1024, 120);
    for (const [y, h, c] of [
      [30, 9, "#ffffff"],
      [58, 3, "#d9d9d9"],
      [186, 5, "#e8e8e8"],
      [226, 12, "#6c6c6c"],
    ] as const) {
      g.fillStyle = c;
      g.fillRect(0, y, 1024, h);
    }
    for (let i = 0; i < 26; i++) {
      const x = (i * 397) % 1024,
        y = 66 + ((i * 53) % 108),
        l = 160 + ((i * 91) % 300),
        s = g.createLinearGradient(x, 0, x + l, 0);
      s.addColorStop(0, "rgba(255,255,255,0)");
      s.addColorStop(0.5, `rgba(255,255,255,${0.25 + (i % 4) * 0.15})`);
      s.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = s;
      g.fillRect(x, y, l, 2 + (i % 3) * 2);
    }
  });
  streaks.wrapS = THREE.RepeatWrapping;
  const tunnel = add(basic(streaks), 1),
    mouth = add(basic(null), 2),
    mouthB = add(basic(null), 2);
  // the station name on the tunnel wall
  const nameTex = kit.canvasTexture(1400, 220, () => {}),
    name = add(basic(nameTex), 3);
  let named = -1;
  const writeName = (i: number) => {
    if (named === i) return;
    named = i;
    const g = (nameTex.image as HTMLCanvasElement).getContext("2d")!,
      l = LINE[STOPS[i].chapter];
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 1400, 220);
    g.fillStyle = l.color;
    g.fillRect(0, 170, 1400, 50);
    g.fillStyle = "#14203a";
    g.font = `800 128px ${kit.font}, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(STOPS[i].title, 700, 96);
    nameTex.needsUpdate = true;
  };
  const doorMat = basic(null, true),
    left = add(doorMat, 5),
    right = add(doorMat, 5);
  const slabTex = kit.canvasTexture(64, 512, (g) => {
    g.fillStyle = "#f4f1ea";
    g.fillRect(0, 0, 64, 512);
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, 64, 46);
    g.fillStyle = LINE.projects.color;
    g.fillRect(0, 46, 64, 60);
    g.fillStyle = "#d9d5ca";
    for (let i = 0; i < 6; i++) g.fillRect(0, 150 + i * 44, 64, 8);
    g.fillStyle = LINE.experience.color;
    g.fillRect(0, 430, 64, 60);
  });
  const slab = add(basic(slabTex), 6);
  let aspect = 1;
  const paintDoors = () => {
    const H = 900,
      W = Math.max(64, Math.round((H * aspect) / 2));
    doorMat.map?.dispose();
    doorMat.map = kit.canvasTexture(W, H, (g) => {
      const s = g.createLinearGradient(0, 0, W, 0);
      s.addColorStop(0, "#e4e4e4");
      s.addColorStop(0.2, "#ffffff");
      s.addColorStop(0.8, "#f1f1f1");
      s.addColorStop(1, "#cfcfcf");
      g.fillStyle = s;
      g.fillRect(0, 0, W, H);
      const m = W * 0.13,
        top = 150,
        bottom = 560,
        rad = Math.min(70, W * 0.16);
      g.fillStyle = "#1c2230";
      g.beginPath();
      g.roundRect(m - 14, top - 14, W - 2 * m + 28, bottom - top + 28, rad + 12);
      g.fill();
      g.globalCompositeOperation = "destination-out";
      g.beginPath();
      g.roundRect(m, top, W - 2 * m, bottom - top, rad);
      g.fill();
      g.globalCompositeOperation = "source-over";
      g.fillStyle = "rgba(255,255,255,.16)";
      g.beginPath();
      g.moveTo(m + W * 0.2, top);
      g.lineTo(m + W * 0.38, top);
      g.lineTo(m + W * 0.12, bottom);
      g.lineTo(m, bottom);
      g.lineTo(m, bottom - 90);
      g.fill();
      g.fillStyle = "rgba(0,0,0,.12)";
      g.fillRect(0, 640, W, 5);
      g.fillStyle = "rgba(255,255,255,.5)";
      g.fillRect(0, 645, W, 4);
      g.fillStyle = "#1c2230";
      g.fillRect(0, 0, 9, H);
      g.fillRect(W - 9, 0, 9, H);
    });
    doorMat.needsUpdate = true;
  };
  return {
    resize(w: number, h: number) {
      if (Math.abs(w / h - aspect) < 0.002 && doorMat.map) return;
      aspect = w / h;
      cam.left = -aspect;
      cam.right = aspect;
      cam.updateProjectionMatrix();
      paintDoors();
    },
    /** e runs 0..1 from stop `from` to stop `to`. Returns true while there is something to draw. */
    set(from: number, to: number, e: number, up: boolean) {
      const active = e > 0.02 && e < 0.98;
      if (!active) return false;
      const a = aspect,
        next = STOPS[to];
      for (const o of [tunnel, mouth, mouthB, name, left, right]) o.visible = !up;
      slab.visible = up;
      if (up) {
        const y = 3.6 - 7.2 * smooth(span(e, 0.24, 0.76));
        slab.scale.set(a * 2, 4.6, 1);
        slab.position.set(0, y, 0);
        return true;
      }
      writeName(to);
      const color = e < 0.5 ? LINE[STOPS[from].chapter].color : LINE[next.chapter].color;
      (tunnel.material as THREE.MeshBasicMaterial).color.set(LINE[next.chapter].color);
      const inn = smooth(span(e, 0.16, 0.42)),
        out = smooth(span(e, 0.58, 0.84));
      const x0 = a - inn * 2 * a,
        x1 = a - out * 2 * a;
      tunnel.scale.set(Math.max(0.001, x1 - x0), 2, 1);
      tunnel.position.set((x0 + x1) / 2, 0, 0);
      streaks.repeat.set((x1 - x0) / 4, 1);
      streaks.offset.x = e * 9 + x0 / 4;
      for (const [m, x] of [
        [mouth, x0],
        [mouthB, x1],
      ] as const) {
        m.scale.set(0.05, 2, 1);
        m.position.set(x, 0, 0);
        (m.material as THREE.MeshBasicMaterial).color.set("#ffffff");
        m.visible = x > -a - 0.05 && x < a + 0.05;
      }
      const w = Math.min(a * 1.1, 1.3);
      name.scale.set(w, (w * 220) / 1400, 1);
      name.position.set((1 - 2 * smooth(span(e, 0.36, 0.7))) * (a + w / 2), 0.18, 0);
      name.visible = e > 0.36 && e < 0.7;
      const shut = smooth(span(e, 0.05, 0.36)) * (1 - smooth(span(e, 0.64, 0.95)));
      doorMat.color.set(color);
      for (const [m, s] of [
        [left, -1],
        [right, 1],
      ] as const) {
        m.scale.set(s * a, 2, 1);
        m.position.set(s * (a / 2 + (1 - shut) * a * 1.02), 0, 0);
      }
      (left.material as THREE.MeshBasicMaterial).side = THREE.DoubleSide;
      return true;
    },
    render(r: THREE.WebGLRenderer) {
      r.autoClear = false;
      r.render(scene, cam);
      r.autoClear = true;
    },
    scene,
    cam,
    dispose() {
      doorMat.map?.dispose();
      nameTex.dispose();
      streaks.dispose();
      slabTex.dispose();
    },
  };
}
