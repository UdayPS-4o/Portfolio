import p from "./posters.module.css";

/** Without the engine (no JavaScript, or a file that never came): the posters one below another, nothing that needs a hand. */
export const FLAT = [
  "[data-track],[data-camera],[data-grid],[data-ground],[data-nav],[data-sheet],[data-more]{display:none!important}",
  "[data-stage]{position:static!important;height:auto!important;overflow:visible!important}",
  "[data-live]{position:static!important}",
  "[data-poster]{position:relative!important;height:calc(100svh - 48px)!important;opacity:1!important;pointer-events:auto!important}",
  `[data-poster] .${p.detail}{display:block!important}`,
].join("");
