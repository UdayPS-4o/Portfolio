import { PERSON } from "../../../_shared/content";
import { smooth } from "../../../_shared/kit";
import { C, type Build } from "../kit";
import { formation, paint, stamp, type Spot } from "../shapes";

const MAIL = 2800,
  TIME = 620;
/** An envelope of 2,800 people, and under it the time in Indore, told by people who move when the minute does. */
export const contact: Build = (kit, root) => {
  const envelope = stamp(
      42,
      28,
      (g) => {
        g.fillStyle = C.white;
        g.beginPath();
        g.roundRect(-20, -13, 40, 26, 2.4);
        g.fill();
        g.strokeStyle = C.cobalt;
        g.lineWidth = 2.1;
        g.lineJoin = "round";
        g.beginPath();
        g.moveTo(-19, -11.6);
        g.lineTo(0, 2.4);
        g.lineTo(19, -11.6);
        g.stroke();
        g.fillStyle = C.butter;
        g.beginPath();
        g.arc(0, 2.6, 3.6, 0, 7);
        g.fill();
      },
      { count: MAIL, seed: 151 },
    ),
    plane = stamp(
      46,
      34,
      (g) => {
        const tri = (c: string, ...p: number[]) => {
          g.fillStyle = c;
          g.beginPath();
          g.moveTo(p[0], p[1]);
          g.lineTo(p[2], p[3]);
          g.lineTo(p[4], p[5]);
          g.fill();
        };
        tri(C.white, 21, -14, -21, 0, -7, 5);
        tri(C.butter, 21, -14, -7, 5, -5, 15);
        tri(C.white, 21, -14, -2, 7, 8, 14);
        tri(C.cobalt, 21, -13.4, -7, 5, -3.6, 6.4);
      },
      { count: MAIL, seed: 152 },
    );
  const crowd = formation(MAIL + TIME),
    clockAt = kit.portrait ? 22 : 21.5;
  const wear = (list: Spot[]) => list.forEach((p, k) => paint(crowd, k, p.c!));
  wear(envelope);
  crowd.s.fill(1.12);
  root.add(kit.flat(kit.rrect(49, 34, 4, 0, 2), "#ff8064"));
  const name = kit.word("Time in Indore", kit.portrait ? 3.4 : 2.7, C.ink);
  name.position.set(0, 0.06, clockAt + 7.4);
  root.add(name);
  const format = new Intl.DateTimeFormat("en-GB", { timeZone: PERSON.timeZone, hour: "2-digit", minute: "2-digit", hour12: false });
  let shown = "",
    checked = -9;
  const tell = () => {
    const now = format.format(new Date());
    if (now === shown) return;
    shown = now;
    const size = 11.4;
    stamp(
      42,
      13,
      (g) => {
        kit.type(g, size * 1.16, 800);
        g.fillStyle = "#fff";
        g.fillText(now, 0, 0.6);
      },
      { count: TIME, seed: 153 },
    )
      .sort((a, b) => a.x - b.x)
      .forEach((p, q) => {
        crowd.x[MAIL + q] = p.x;
        crowd.z[MAIL + q] = p.z + clockAt;
        paint(crowd, MAIL + q, q % 9 ? C.ink : C.navy);
      });
  };
  tell();
  let sent = -20,
    time = 0,
    flying = false;
  return {
    crowd,
    ground: C.coral,
    cam: { at: [0, 0, 6.6], az: 0.12, el: 0.98, w: 54, h: 46 },
    rogue: { reach: 34, z: -18 },
    update({ t }) {
      time = t;
      if (t - checked > 1) {
        checked = t;
        tell();
      }
      const a = t - sent,
        fly = a < 5.4;
      if (fly !== flying) {
        flying = fly;
        wear(fly ? plane : envelope);
      }
      const list = fly ? plane : envelope,
        go = fly ? smooth((a - 2.1) / 1.6) : 0;
      list.forEach((p, k) => {
        crowd.x[k] = p.x + go * 60;
        crowd.z[k] = p.z - 2 - go * 26;
        crowd.s[k] = 1.12 * (1 - smooth((go - 0.7) / 0.3));
        crowd.y[k] = 0;
        crowd.arm[k] = !fly && Math.sin(t * 1.6 - p.x * 0.16) > 0.94 ? 1 : 0;
      });
    },
    act() {
      if (time - sent > 5.4) sent = time;
    },
    who: (k) => (k < MAIL ? `Write to ${PERSON.email}.` : `Keeping time in Indore: ${shown}.`),
  };
};
