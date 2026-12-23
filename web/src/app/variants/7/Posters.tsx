import type { CSSProperties, ReactNode } from "react";
import {
  ABOUT,
  CAPABILITIES,
  EDUCATION,
  HEADLINE_METRICS,
  PERSON,
  SKILLS,
  project,
  role,
  type Project,
  type Role,
} from "../_shared/content";
import p from "./posters.module.css";

const cx = (...a: (string | false | undefined)[]) => a.filter(Boolean).join(" ");
const Flow = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cx(p.flow, className)} data-scroll="">
    {children}
  </div>
);
const v = (o: Record<string, string | number>) => o as CSSProperties;

function Poster({ id, className, children }: { id: string; className: string; children: ReactNode }) {
  return (
    <section id={id} data-poster={id} className={cx(p.poster, className)}>
      {children}
    </section>
  );
}

/** A solid box in CSS 3D. Six flat inks, turned by hand. */
function Box({ faces, className }: { faces: ReactNode[]; className?: string }) {
  const names = [p.fF, p.fB, p.fR, p.fL, p.fT, p.fD];
  return (
    <div className={cx(p.box, className)} data-solid-body="">
      <i className={p.plate} />
      {names.map((n, i) => (
        <div key={n} className={cx(p.bf, n)}>
          {faces[i]}
        </div>
      ))}
    </div>
  );
}

const Points = ({ items }: { items: string[] }) => (
  <ul className={p.points}>
    {items.map((t) => (
      <li key={t}>{t}</li>
    ))}
  </ul>
);
const Stack = ({ items }: { items: string[] }) => (
  <ul className={p.stack} aria-label="Built with">
    {items.map((t) => (
      <li key={t}>{t}</li>
    ))}
  </ul>
);
const More = () => (
  <button type="button" className={p.more} data-more="" aria-expanded="false">
    <span data-more-label="">Read the details</span>
  </button>
);

function RoleHead({ r }: { r: Role }) {
  return (
    <header className={p.roleHead}>
      <h2 className={p.company}>{r.company}</h2>
      <p className={p.jobTitle}>{r.title}</p>
      <p className={p.when}>
        <span>
          {r.start} – {r.end}
        </span>{" "}
        <span>
          {r.place}, {r.mode.toLowerCase()}
        </span>
      </p>
    </header>
  );
}
function ProjectCopy({ x, children }: { x: Project; children?: ReactNode }) {
  return (
    <div className={p.copy} data-scroll="">
      <h2 className={p.title}>{x.title}</h2>
      <p className={p.meta}>
        {x.client}
        {x.year ? `, ${x.year}` : ""}. {x.role}.
      </p>
      <p className={p.tagline}>{x.tagline}</p>
      <p className={p.summary}>{x.summary}</p>
      {children}
      <div className={p.detail}>
        <Points items={x.points} />
        <Stack items={x.stack} />
      </div>
      <More />
    </div>
  );
}

export default function Posters() {
  const akin = role("akin"),
    tradyon = role("tradyon"),
    delivo = role("delivo");
  const field = project("fieldops"),
    ehr = project("ehr"),
    shop = project("ecommerce"),
    tick = project("ticketing"),
    copy = project("copytrading");
  const bars = [0.34, 0.52, 0.44, 0.7, 0.6, 0.86, 1];
  return (
    <>
      <Poster id="name" className={p.name}>
        <div className={p.nameTilt}>
          <h1 className={p.h1} aria-label={PERSON.name}>
            <span className={p.uday} data-type="" data-fit="">
              <span>{PERSON.first.slice(0, 2)}</span>
              <span>{PERSON.first.slice(2)}</span>
            </span>{" "}
            <span className={p.rest} data-type="">
              Pratap Singh Parihar
            </span>
          </h1>
        </div>
        <Flow className={p.nameFlow}>
          <div className={p.nameCopy}>
            <p className={p.headline}>{PERSON.headline}</p>
            <p>{PERSON.summary}</p>
          </div>
          <div className={p.nameSide}>
            <p>
              {PERSON.location}. {PERSON.availability}
            </p>
            <p className={p.cue}>
              <b>Scroll to turn the board.</b>{" "}
              <span data-mouse="">Drag it sideways, or run your cursor across the slats.</span>
              <span data-touch="">Or swipe it sideways, and tap a slat.</span>
            </p>
          </div>
        </Flow>
      </Poster>

      <Poster id="about" className={p.about}>
        <div
          className={p.triWrap}
          data-solid=""
          data-rx="-13"
          data-ry="-43"
          data-snap="120"
          data-graphic=""
          data-cull=""
          role="button"
          tabIndex={0}
          aria-label={`Three-sided prism: ${HEADLINE_METRICS.slice(0, 3)
            .map((m) => `${m.value} ${m.label}`)
            .join("; ")}. Drag, tap or use the arrow keys to turn it.`}
        >
          <div className={p.tri} data-solid-body="">
            <i className={p.plate} />
            <i className={p.triTop} />
            {HEADLINE_METRICS.slice(0, 3).map((m, i) => (
              <div key={m.label} className={p.triFace} style={v({ "--f": i })}>
                <b style={v({ "--len": m.value.length })}>{m.value}</b>
                <span>{m.label}</span>
              </div>
            ))}
          </div>
        </div>
        <Flow className={p.aboutFlow}>
          <h2 className={p.aboutTitle}>{ABOUT[0]}</h2>
          <div className={p.aboutText}>
            <p>{ABOUT[1]}</p>
            <p>{ABOUT[2]}</p>
            <p>
              <b>{EDUCATION.degree}</b>
              <br />
              {EDUCATION.school}, {EDUCATION.place}
              <br />
              {EDUCATION.years}
            </p>
          </div>
          <ul className={cx(p.caps, p.detail)}>
            {CAPABILITIES.map((c) => (
              <li key={c.id} data-cap="">
                <h3 className={p.capTitle}>{c.title}</h3>
                <p>{c.body}</p>
              </li>
            ))}
          </ul>
          <More />
        </Flow>
      </Poster>

      <Poster id="akin" className={p.akin}>
        <div className={p.akinNum} data-type="" data-fith="0.985">
          <span>{akin.metrics[0].value}</span>
        </div>
        <Flow>
          <RoleHead r={akin} />
          <p className={p.numLabel}>{akin.metrics[0].label}</p>
          <ul className={p.akinMetrics}>
            {akin.metrics.slice(1).map((m) => (
              <li key={m.label}>
                <b>{m.value}</b> {m.label}
              </li>
            ))}
          </ul>
          <div className={p.detail}>
            <Points items={akin.points} />
            <Stack items={akin.stack} />
          </div>
          <More />
        </Flow>
        <div
          className={p.cityWrap}
          data-solid=""
          data-rx="-14"
          data-ry="-28"
          data-snap="90"
          data-graphic=""
          data-cull=""
          role="button"
          tabIndex={0}
          aria-label={`Four-sided column: ${akin.cities!.join(", ")}. Drag, tap or use the arrow keys to turn it.`}
        >
          <Box
            className={p.cityBox}
            faces={[
              <b key="0">{akin.cities![0]}</b>,
              <b key="1">{akin.cities![2]}</b>,
              <b key="2">{akin.cities![1]}</b>,
              <b key="3">{akin.cities![3]}</b>,
              null,
              null,
            ]}
          />
        </div>
      </Poster>

      <Poster id="tradyon" className={p.tradyon}>
        <div className={p.live} data-type="" data-fit="">
          {tradyon.metrics[0].value}
        </div>
        <Flow>
          <div className={p.lead}>
            <RoleHead r={tradyon} />
            <ul className={p.tradMetrics}>
              {tradyon.metrics.map((m, i) => (
                <li key={m.label}>
                  {i ? (
                    <>
                      <b>{m.value}</b>{" "}
                    </>
                  ) : null}
                  {m.label}
                </li>
              ))}
            </ul>
          </div>
          <div className={p.detail}>
            <Points items={tradyon.points} />
            <Stack items={tradyon.stack} />
          </div>
          <More />
        </Flow>
        <div
          className={p.chartWrap}
          data-solid=""
          data-rx="-24"
          data-ry="-34"
          data-graphic=""
          data-cull=""
          data-bars=""
          role="button"
          tabIndex={0}
          aria-label="A bar chart built from solid blocks. Drag, tap or use the arrow keys to turn it, hover to raise a bar."
        >
          <div className={p.chart} data-solid-body="">
            <div className={p.floor} />
            {bars.map((h, i) => (
              <div
                key={i}
                className={p.bar3}
                data-bar={h}
                style={v({ "--i": i, transform: `translate3d(${(i - 3) * 118}%, 0, 0) scaleY(${h})` })}
              >
                <i className={p.b3f} />
                <i className={p.b3k} />
                <i className={p.b3r} />
                <i className={p.b3l} />
                <i className={p.b3t} />
              </div>
            ))}
          </div>
        </div>
      </Poster>

      <Poster id="delivo" className={p.delivo}>
        <div className={p.k100} data-type="" data-fit="">
          {delivo.metrics[1].value}
        </div>
        <div className={p.k9} data-type="">
          {delivo.metrics[0].value}
        </div>
        <p className={p.k100l}>{delivo.metrics[1].label}</p>
        <p className={p.k9l}>{delivo.metrics[0].label}</p>
        <Flow>
          <RoleHead r={delivo} />
          <div className={p.detail}>
            <Points items={delivo.points} />
            <Stack items={delivo.stack} />
          </div>
          <More />
        </Flow>
        <div
          className={p.parcelWrap}
          data-solid=""
          data-rx="-26"
          data-ry="38"
          data-graphic=""
          data-throw=""
          data-cull=""
          role="button"
          tabIndex={0}
          aria-label="A parcel. Drag, tap or use the arrow keys to turn it."
        >
          <Box
            className={p.parcel}
            faces={[
              <ParcelArrow key="a" />,
              <ParcelArrow key="b" />,
              <em key="c" />,
              <em key="d" />,
              <s key="e" />,
              <s key="f" />,
            ]}
          />
        </div>
      </Poster>

      <Poster id="fieldops" className={p.fieldops}>
        <svg
          className={p.gridArt}
          viewBox="0 0 600 600"
          data-graphic=""
          data-art="feed"
          data-tilt=""
          role="img"
          aria-label="An old square grid feeding a new round one, cell by cell. Move across it."
        >
          <g data-cast="" fill="#00713a">
            {Array.from({ length: 24 }, (_, k) => (
              <rect
                key={k}
                data-old-cast=""
                x={(k % 4) * 62 + 4}
                y={Math.floor(k / 4) * 100 + 26}
                width="48"
                height="48"
              />
            ))}
            {Array.from({ length: 24 }, (_, k) => (
              <circle
                key={k}
                data-new-cast=""
                cx={(k % 4) * 62 + 384}
                cy={Math.floor(k / 4) * 100 + 50}
                r="26"
              />
            ))}
          </g>
          {Array.from({ length: 6 }, (_, r) =>
            Array.from({ length: 4 }, (_, c) => (
              <rect
                key={`${r}-${c}`}
                data-old={r * 4 + c}
                x={c * 62 + 4}
                y={r * 100 + 26}
                width="48"
                height="48"
                fill="#000"
              />
            )),
          )}
          {Array.from({ length: 6 }, (_, r) => (
            <g key={r} data-row={r}>
              <path d={`M252 ${r * 100 + 50}H342`} stroke="#fff" strokeWidth="10" />
              <path d={`M326 ${r * 100 + 32}l20 18-20 18`} fill="none" stroke="#fff" strokeWidth="10" />
            </g>
          ))}
          {Array.from({ length: 6 }, (_, r) =>
            Array.from({ length: 4 }, (_, c) => (
              <circle
                key={`${r}-${c}`}
                data-new={r * 4 + c}
                cx={c * 62 + 384}
                cy={r * 100 + 50}
                r="26"
                fill="#fff"
              />
            )),
          )}
        </svg>
        <div className={p.fieldZero}>
          <b data-type="">{field.metric.value}</b>
          <span>{field.metric.label}</span>
        </div>
        <ProjectCopy x={field} />
      </Poster>

      <Poster id="ehr" className={p.ehr}>
        <svg
          className={p.ring}
          viewBox="-300 -300 600 600"
          data-graphic=""
          data-art="ring"
          data-tilt=""
          role="img"
          aria-label="A closed circle, opened by one line. Pull the line."
        >
          <g data-cast="" transform="translate(14 18)">
            <circle
              data-ring=""
              r="222"
              fill="none"
              stroke="#d6d2ca"
              strokeWidth="92"
              pathLength="360"
              strokeDasharray="332 28"
              transform="rotate(-31)"
            />
            <g data-line="" transform="rotate(-45)">
              <path d="M40 0H420" stroke="#d6d2ca" strokeWidth="30" />
              <circle cx="40" r="34" fill="#d6d2ca" />
            </g>
          </g>
          <circle
            data-ring=""
            r="222"
            fill="none"
            stroke="#000"
            strokeWidth="92"
            pathLength="360"
            strokeDasharray="332 28"
            transform="rotate(-31)"
          />
          <g data-line="" transform="rotate(-45)">
            <path d="M40 0H420" stroke="#0033a0" strokeWidth="30" />
            <circle cx="40" r="34" fill="#0033a0" />
          </g>
        </svg>
        <div className={p.ehrMetric}>
          <b data-type="">{ehr.metric.value}</b>
          <span>{ehr.metric.label}</span>
        </div>
        <ProjectCopy x={ehr} />
      </Poster>

      <Poster id="ecommerce" className={p.shop}>
        <div className={p.arcWrap} data-graphic="" data-art="arc" role="button" tabIndex={0}>
          <svg viewBox="-300 -300 600 600" aria-hidden="true" data-tilt="">
            <g data-cast="" transform="translate(14 18)">
              <circle
                data-arc=""
                r="205"
                fill="none"
                stroke="#b0030d"
                strokeWidth="96"
                pathLength="360"
                strokeDasharray="290 360"
                transform="rotate(-90)"
              />
              <g data-hand="" transform="rotate(290)">
                <path d="M0 40V-262" stroke="#b0030d" strokeWidth="14" />
              </g>
            </g>
            {Array.from({ length: 60 }, (_, i) => (
              <path
                key={i}
                d="M0 -290V-268"
                transform={`rotate(${i * 6})`}
                stroke="#fff"
                strokeWidth={i % 5 ? 3 : 9}
              />
            ))}
            <circle
              data-arc=""
              r="205"
              fill="none"
              stroke="#fff"
              strokeWidth="96"
              pathLength="360"
              strokeDasharray="290 360"
              transform="rotate(-90)"
            />
            <g data-hand="" transform="rotate(290)">
              <path d="M0 40V-262" stroke="#000" strokeWidth="14" />
              <circle r="26" fill="#000" />
            </g>
          </svg>
          <span className={p.arcHint} data-arc-label="">
            Press to place an order
          </span>
        </div>
        <div className={p.twoS}>
          <b data-type="">{shop.metric.value}</b>
          <span>{shop.metric.label}</span>
        </div>
        <ProjectCopy x={shop} />
      </Poster>

      <Poster id="ticketing" className={p.tick}>
        <svg
          className={p.fifty}
          viewBox="0 0 1000 600"
          preserveAspectRatio="none"
          data-graphic=""
          data-art="fifty"
          role="img"
          aria-label="Fifty parallel bars converging into one. Move sideways to steer them."
        >
          {Array.from({ length: 50 }, (_, i) => {
            const x = 10 + i * 20;
            return (
              <path
                key={i}
                data-lane={i}
                d={`M${x - 5} 0H${x + 5}V170C${x + 5} 400 ${704 + i * 0.6} 330 ${704 + i * 0.6} 600H${703 + i * 0.6}C${703 + i * 0.6} 330 ${x - 5} 400 ${x - 5} 170Z`}
                fill={i === 24 ? "#ffd500" : "#fff"}
              />
            );
          })}
        </svg>
        <div className={p.n50}>
          <b data-type="">{tick.metric.value}</b>
          <span>{tick.metric.label}</span>
        </div>
        <ProjectCopy x={tick} />
      </Poster>

      <Poster id="copytrading" className={p.copyt}>
        <div className={p.pair} data-graphic="" data-cull="" data-mirror="">
          <div
            className={p.cubeWrap}
            data-solid="lead"
            data-rx="-24"
            data-ry="-32"
            role="button"
            tabIndex={0}
            aria-label="The target trade. Turn it, and the copy follows a beat later."
          >
            <Box
              className={cx(p.cube, p.cubeA)}
              faces={[<u key="a" />, <u key="b" />, null, null, null, null]}
            />
            <span>Target wallet</span>
          </div>
          <div
            className={p.cubeWrap}
            data-solid="follow"
            data-rx="-24"
            data-ry="32"
            role="button"
            tabIndex={0}
            aria-label="The mirrored trade."
          >
            <Box
              className={cx(p.cube, p.cubeB)}
              faces={[<u key="a" />, <u key="b" />, null, null, null, null]}
            />
            <span>Copier wallet</span>
          </div>
        </div>
        <div className={p.plus1}>
          <b data-type="">{copy.metric.value}</b>
          <span>{copy.metric.label}</span>
        </div>
        <ProjectCopy x={copy} />
      </Poster>

      <Poster id="skills" className={p.skills}>
        <h2 className={p.skillsTitle} data-type="">
          Skills
        </h2>
        <div className={p.big} data-big="" aria-hidden="true">
          <div className={p.bigBody} data-big-body="">
            <span>{SKILLS[0].items[0]}</span>
            <span data-live-only="" />
            <span data-live-only="" />
          </div>
        </div>
        <div className={p.table} data-scroll="">
          {SKILLS.map((g) => (
            <section key={g.id} className={p.row}>
              <h3 className={p.rowTitle}>{g.title}</h3>
              <ul>
                {g.items.map((t) => (
                  <li key={t}>
                    <button type="button" className={p.skill} data-skill={t}>
                      {t}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <p className={p.skillHint}>
          <span data-mouse="">Point at a skill to set it full size.</span>
          <span data-touch="">Tap a skill to set it full size.</span>
        </p>
      </Poster>

      <Poster id="contact" className={p.contact}>
        <h2 className={p.contactName}>{PERSON.name}</h2>
        <p className={p.contactLine}>
          {PERSON.availability} {PERSON.location}.
        </p>
        <a className={p.email} data-type="" data-fit="" href={PERSON.emailHref} aria-label={PERSON.email}>
          {[
            PERSON.email.slice(0, PERSON.email.indexOf("@") + 1),
            PERSON.email.slice(PERSON.email.indexOf("@") + 1),
          ].map((part) => (
            <span key={part} className={p.emailPart}>
              {[...part].map((ch, i) => (
                <span key={i} className={p.ltr} data-ltr="">
                  <i>{ch}</i>
                  <i data-c={ch} data-live-only="" />
                  <i data-c={ch} data-live-only="" />
                </span>
              ))}
            </span>
          ))}
        </a>
        <div className={p.contactRow}>
          <button type="button" data-copy={PERSON.email} className={p.copyBtn}>
            Copy email
          </button>
          <a className={p.link} href={PERSON.phoneHref}>
            {PERSON.phone}
          </a>
          <a className={p.link} href={PERSON.github} target="_blank" rel="noreferrer">
            {PERSON.githubLabel}
          </a>
          <a className={p.link} href={PERSON.linkedin} target="_blank" rel="noreferrer">
            {PERSON.linkedinLabel}
          </a>
          <a className={p.link} href={PERSON.resume} target="_blank" rel="noreferrer">
            Resume (PDF)
          </a>
        </div>
      </Poster>
    </>
  );
}

function ParcelArrow() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path d="M50 14 80 46H61V72H39V46H20Z M20 80H80V88H20Z" fill="#fff" />
    </svg>
  );
}
