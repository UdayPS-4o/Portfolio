import * as THREE from "three";
import { rng, smooth } from "../../../_shared/kit";
import { ITEM } from "../crowd";
import { C, place, type Build } from "../kit";
import { formation, paint } from "../shapes";

const COUNT = 500,
  LANES = 20,
  RUN = 1.8;
/** Five hundred runners. The shutter goes up, and every one of them is through before two seconds are over. */
export const checkout: Build = (kit, root) => {
  const az = -0.42,
    r = rng(91),
    crowd = formation(COUNT);
  root.add(kit.flat(kit.rrect(74, 25, 3, 0, 0), C.tomato));
  for (let i = 1; i < 10; i++) root.add(kit.flat(kit.rrect(72, 0.22, 0.1, 0, -11.5 + i * 2.3), "#ff9d8c"));
  /* start: a shutter with the stock sign on top */
  const frame = (x: number, color: string, h: number) => {
    for (const z of [-13, 13]) {
      const p = kit.block(1.8, h, 1.8, color, 0.25);
      p.position.set(x, h / 2, z);
      root.add(p);
    }
    const beam = kit.block(1.8, 3.8, 28, color, 0.3);
    beam.position.set(x, h + 1.6, 0);
    root.add(beam);
    return beam;
  };
  frame(-9, C.ink, 7.4);
  const shutter = kit.block(0.7, 7, 24, C.white, 0.15);
  root.add(shutter);
  const stock = kit.canvas(900, 128, () => {});
  const drawStock = (open: boolean) =>
    stock.redraw((g) => {
      g.fillStyle = open ? "#17a05a" : C.ink;
      g.fillRect(0, 0, 900, 128);
      kit.type(g, 96);
      g.fillStyle = C.white;
      g.fillText(open ? "In stock" : "Sold out", 450, 68);
    });
  drawStock(false);
  const facePlane = (tex: THREE.Texture, w: number, h: number) =>
    new THREE.Mesh(
      kit.keep(new THREE.PlaneGeometry(w, h)),
      kit.keep(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })),
    );
  /* the shopping bag they run into the finish beside */
  const bag = new THREE.Group();
  const paper = kit.block(15, 15.5, 8, C.cobalt, 0.35);
  bag.add(paper);
  for (const z of [-2.6, 2.6]) {
    const handle = kit.shadowed(
      new THREE.Mesh(
        kit.keep(new THREE.TorusGeometry(3.3, 0.36, 10, 28, Math.PI)),
        kit.mat(C.white),
      ),
    );
    handle.position.set(0, 15.2, z);
    bag.add(handle);
  }
  const sale = kit.word("Checkout", 3, C.white, true);
  sale.position.set(0, 9.4, 4.06);
  const price = kit.word("500+", 4.6, C.butter, true);
  price.position.set(0, 5, 4.06);
  bag.add(sale, price);
  root.add(place(bag, 27, 0, -21, az * 0.5));
  /* the boards */
  const over = facePlane(stock.t, 21, 3);
  const stockBoard = new THREE.Group();
  const back = kit.block(22, 4, 1, C.ink, 0.25);
  back.position.y = 0;
  over.position.z = 0.53;
  stockBoard.add(back, over);
  root.add(place(stockBoard, -9.5, 13.6, 0, az * 0.8));
  frame(14, C.leaf, 6.4);
  let shownTime = "";
  const clockArt = kit.canvas(700, 200, () => {});
  const drawClock = (s: string) => {
    if (s === shownTime) return;
    shownTime = s;
    clockArt.redraw((g) => {
      g.fillStyle = C.leaf;
      g.fillRect(0, 0, 700, 200);
      kit.type(g, 116);
      g.fillStyle = C.white;
      g.fillText(s, 350, 106);
    });
  };
  drawClock("Ordered");
  const clock = new THREE.Group(),
    cb = kit.block(17, 5.2, 1, C.leaf, 0.25),
    cf = facePlane(clockArt.t, 16, 4.5);
  cb.position.y = 0;
  cf.position.z = 0.53;
  clock.add(cb, cf);
  root.add(place(clock, 14, 12.2, 11, az * 0.8));

  const lead = Float32Array.from({ length: COUNT }, () => r());
  for (let k = 0; k < COUNT; k++) {
    crowd.r[k] = Math.PI / 2;
    paint(crowd, k, [C.white, C.butter, C.sky, C.pink, C.cream][Math.floor(r() * 5)]);
  }
  let from = 0,
    time = 0,
    open = false;
  const WAIT = 2.2,
    HOLD = 3.8,
    startX = (k: number) => -11.6 - Math.floor(k / LANES) * 0.96,
    endX = (k: number) => 36 - Math.floor(k / LANES) * 0.8,
    laneZ = (k: number) => ((k % LANES) - (LANES - 1) / 2) * 1.16;
  return {
    crowd,
    cam: { at: [3, 4.8, -1.5], az, el: 0.56, w: 68, h: 51 },
    rogue: { reach: 40, z: 19 },
    update({ t }) {
      time = t;
      let a = t - from - WAIT;
      if (a > RUN + HOLD) {
        from = t;
        a = -WAIT;
        crowd.jump.fill(1);
      }
      const now = a >= 0;
      if (now !== open) drawStock((open = now));
      shutter.position.set(-9, 3.6 + (now ? Math.min(1, a * 6) * 7.2 : 0), 0);
      shutter.visible = !now || a < 0.2;
      drawClock(a < 0 ? "Ready" : a < RUN ? `${a.toFixed(1)} s` : "Under 2 s");
      for (let k = 0; k < COUNT; k++) {
        const u = smooth((a - lead[k] * 0.35 - Math.floor(k / LANES) * 0.008) / (RUN - 0.6));
        crowd.x[k] = startX(k) + (endX(k) - startX(k)) * u;
        crowd.z[k] = laneZ(k) + (u > 0 && u < 1 ? Math.sin(u * 6 + k) * 0.2 : 0);
        crowd.item[k] = u > 0.72 && k % 3 === 0 ? ITEM.parcel : 0;
        crowd.arm[k] = u > 0.72 ? 1 : 0;
        crowd.y[k] = a > RUN && a < RUN + 1.4 ? Math.abs(Math.sin(t * 8 + k)) * 0.4 : 0;
      }
    },
    act() {
      const running = time - from - WAIT;
      if (running <= 0 || running >= RUN) {
        from = time - WAIT + 0.35;
        crowd.jump.fill(1);
      }
      return "Back in stock. 500 orders go in at once.";
    },
    who: (k) => `Order ${k + 1} of 500, all placed at once.`,
  };
};
