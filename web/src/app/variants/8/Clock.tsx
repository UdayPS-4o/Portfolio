"use client";
import { useEffect, useState } from "react";
import { PERSON } from "../_shared/content";

/** The time where he lives, in figures. Empty until the page runs, because the server does not know it. */
export function Clock() {
  const [now, setNow] = useState("");
  useEffect(() => {
    const f = new Intl.DateTimeFormat("en-GB", {
        timeZone: PERSON.timeZone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
      tick = () => setNow(f.format(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <>
      Local time <time suppressHydrationWarning>{now || "--:--:--"}</time>
    </>
  );
}
