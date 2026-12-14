/**
 * Hand-drawn SVG artwork — the same palette as the rest of the app, no image
 * files, no network requests, sharp at every zoom level.
 *
 * `HeroArt` sits on the sign-in / sign-up panel; the three small scenes fill
 * empty cards in the library, schedule and certificates screens.
 */

const C = {
  paper: '#ffffff',
  paperDeep: '#e7f0e3',
  line: '#d6e4d1',
  lineSoft: '#e3eee0',
  fern100: '#e7f3ea',
  fern200: '#c8e4cf',
  fern300: '#94c9a5',
  fern400: '#4f9b6b',
  fern500: '#2e7d4f',
  fern600: '#236440',
  amber: '#a87613',
  amberSoft: '#fdf3d9',
  sky: '#1f6e99',
  skySoft: '#e6f0f6',
  brick: '#a83c2c',
  brickSoft: '#fbe9e5',
  ink: '#12241a',
};

const shadow = { filter: 'drop-shadow(0 10px 18px rgba(18, 52, 33, 0.10))' };

/* -------------------------------------------------------------------------- */
/* Sign-in / sign-up hero: a shelf of books with floating document cards.     */
/* -------------------------------------------------------------------------- */
export function HeroArt({ className = '' }) {
  return (
    <svg
      viewBox="0 0 420 280"
      role="img"
      aria-label="Illustration of a shelf with books, a plant and floating document cards"
      className={className}
    >
      {/* floating cards */}
      <g style={shadow}>
        {/* PDF card */}
        <g>
          <rect x="34" y="52" width="122" height="98" rx="15" fill={C.paper} stroke={C.line} strokeWidth="2" />
          <rect x="50" y="68" width="46" height="20" rx="7" fill={C.brickSoft} />
          <text x="73" y="82" textAnchor="middle" fontSize="11" fontWeight="800" fill={C.brick} letterSpacing="0.5">
            PDF
          </text>
          <rect x="50" y="100" width="90" height="7" rx="3.5" fill={C.paperDeep} />
          <rect x="50" y="114" width="66" height="7" rx="3.5" fill={C.paperDeep} />
          <rect x="50" y="128" width="78" height="7" rx="3.5" fill={C.lineSoft} />
        </g>

        {/* chart card */}
        <g>
          <rect x="172" y="24" width="132" height="108" rx="15" fill={C.paper} stroke={C.line} strokeWidth="2" />
          <rect x="188" y="40" width="58" height="7" rx="3.5" fill={C.paperDeep} />
          <rect x="188" y="88" width="16" height="26" rx="5" fill={C.fern200} />
          <rect x="210" y="76" width="16" height="38" rx="5" fill={C.fern300} />
          <rect x="232" y="60" width="16" height="54" rx="5" fill={C.fern500} />
          <rect x="254" y="72" width="16" height="42" rx="5" fill={C.amberSoft} stroke={C.amber} strokeWidth="1.5" />
          <rect x="188" y="112" width="82" height="4" rx="2" fill={C.lineSoft} />
        </g>

        {/* notebook chip */}
        <g>
          <rect x="318" y="98" width="82" height="66" rx="13" fill={C.paper} stroke={C.line} strokeWidth="2" />
          <rect x="318" y="98" width="82" height="18" rx="13" fill={C.skySoft} />
          <rect x="318" y="108" width="82" height="8" fill={C.skySoft} />
          <circle cx="330" cy="107" r="2.6" fill={C.sky} />
          <circle cx="339" cy="107" r="2.6" fill={C.fern300} />
          <rect x="330" y="126" width="52" height="6" rx="3" fill={C.paperDeep} />
          <rect x="330" y="138" width="38" height="6" rx="3" fill={C.lineSoft} />
        </g>
      </g>

      {/* shelf */}
      <rect x="26" y="212" width="368" height="11" rx="5.5" fill={C.fern200} />
      <rect x="26" y="223" width="368" height="5" rx="2.5" fill={C.line} />
      <path d="M58 228v14M362 228v14" stroke={C.fern200} strokeWidth="4" strokeLinecap="round" />

      {/* standing books */}
      <g style={shadow}>
        <rect x="56" y="160" width="20" height="52" rx="5" fill={C.fern600} />
        <rect x="56" y="176" width="20" height="4" fill={C.fern400} opacity="0.7" />
        <rect x="82" y="174" width="15" height="38" rx="5" fill={C.fern300} />
        <rect x="102" y="148" width="22" height="64" rx="5" fill={C.amberSoft} stroke={C.amber} strokeWidth="1.5" />
        <rect x="107" y="156" width="12" height="4" rx="2" fill={C.amber} opacity="0.55" />
        <rect x="107" y="166" width="12" height="4" rx="2" fill={C.amber} opacity="0.35" />
        {/* leaning book */}
        <g transform="rotate(-14 148 212)">
          <rect x="134" y="166" width="18" height="46" rx="5" fill={C.skySoft} stroke={C.sky} strokeWidth="1.5" />
        </g>
        {/* flat stack */}
        <rect x="168" y="196" width="62" height="8" rx="4" fill={C.paper} stroke={C.line} strokeWidth="1.5" />
        <rect x="174" y="204" width="52" height="8" rx="4" fill={C.skySoft} stroke={C.line} strokeWidth="1.5" />
      </g>

      {/* mug */}
      <g style={shadow}>
        <rect x="244" y="184" width="30" height="28" rx="6" fill={C.paper} stroke={C.line} strokeWidth="2" />
        <path d="M274 192h6a7 7 0 0 1 0 14h-6" fill="none" stroke={C.line} strokeWidth="2.5" />
        <rect x="248" y="188" width="22" height="6" rx="3" fill={C.amberSoft} />
        <path
          d="M256 176c4-5-3-8 1-13M266 176c4-5-3-8 1-13"
          fill="none"
          stroke={C.fern300}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </g>

      {/* plant */}
      <g style={shadow}>
        <path d="M318 212h34l-4-26h-26z" fill={C.fern100} stroke={C.line} strokeWidth="2" strokeLinejoin="round" />
        <path
          d="M335 186c-2-16 6-26 16-30-2 12-7 22-16 30zM335 186c0-14-8-22-18-24 3 11 9 19 18 24z"
          fill={C.fern400}
        />
      </g>

      {/* sparkles */}
      <g stroke={C.fern300} strokeWidth="2.5" strokeLinecap="round">
        <path d="M18 118h10M23 113v10" />
        <path d="M396 60h8M400 56v8" />
      </g>
      <circle cx="14" cy="60" r="3.5" fill={C.fern200} />
      <circle cx="404" cy="196" r="3" fill={C.amberSoft} stroke={C.amber} strokeWidth="1.5" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Empty states                                                               */
/* -------------------------------------------------------------------------- */
export function LibraryEmptyArt({ className = '' }) {
  return (
    <svg viewBox="0 0 200 140" role="img" aria-label="An empty folder waiting for files" className={className}>
      <ellipse cx="100" cy="122" rx="62" ry="8" fill={C.paperDeep} />
      {/* sheets behind */}
      <g transform="rotate(-9 100 70)">
        <rect x="58" y="36" width="62" height="76" rx="8" fill={C.paper} stroke={C.line} strokeWidth="2" />
      </g>
      <g transform="rotate(7 100 70)">
        <rect x="82" y="32" width="62" height="76" rx="8" fill={C.paper} stroke={C.line} strokeWidth="2" />
        <rect x="94" y="48" width="38" height="6" rx="3" fill={C.paperDeep} />
        <rect x="94" y="60" width="26" height="6" rx="3" fill={C.lineSoft} />
      </g>
      {/* folder front */}
      <path
        d="M44 88h112a8 8 0 0 1 8 8v18a8 8 0 0 1-8 8H44a8 8 0 0 1-8-8V74a8 8 0 0 1 8-8h30l10 12h48"
        fill={C.fern100}
        stroke={C.fern300}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M36 96h128" stroke={C.fern300} strokeWidth="2.5" opacity="0.5" />
      {/* plus bubble */}
      <g>
        <circle cx="152" cy="42" r="18" fill={C.fern500} />
        <path d="M152 33v18M143 42h18" stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" />
      </g>
      <circle cx="52" cy="30" r="3.5" fill={C.amberSoft} stroke={C.amber} strokeWidth="1.5" />
    </svg>
  );
}

export function ScheduleEmptyArt({ className = '' }) {
  return (
    <svg viewBox="0 0 200 140" role="img" aria-label="A calendar with a clock" className={className}>
      <ellipse cx="100" cy="124" rx="60" ry="7" fill={C.paperDeep} />
      <rect x="34" y="30" width="112" height="88" rx="12" fill={C.paper} stroke={C.line} strokeWidth="2.5" />
      <path d="M34 46h112" stroke={C.line} strokeWidth="2.5" />
      <rect x="34" y="30" width="112" height="20" rx="12" fill={C.fern100} />
      <rect x="34" y="40" width="112" height="10" fill={C.fern100} />
      <path d="M58 22v14M122 22v14" stroke={C.fern400} strokeWidth="4" strokeLinecap="round" />
      <g fill={C.lineSoft}>
        <rect x="50" y="58" width="14" height="12" rx="3" />
        <rect x="72" y="58" width="14" height="12" rx="3" />
        <rect x="94" y="58" width="14" height="12" rx="3" />
        <rect x="50" y="78" width="14" height="12" rx="3" />
        <rect x="94" y="78" width="14" height="12" rx="3" />
        <rect x="50" y="98" width="14" height="12" rx="3" />
      </g>
      <rect x="72" y="78" width="14" height="12" rx="3" fill={C.fern300} />
      <rect x="94" y="98" width="14" height="12" rx="3" fill={C.fern200} />
      {/* clock */}
      <g>
        <circle cx="146" cy="94" r="30" fill={C.paper} stroke={C.amber} strokeWidth="2.5" />
        <circle cx="146" cy="94" r="23" fill={C.amberSoft} />
        <path d="M146 80v15l10 6" stroke={C.amber} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <circle cx="146" cy="94" r="3" fill={C.amber} />
      </g>
      <circle cx="26" cy="58" r="3.5" fill={C.fern200} />
    </svg>
  );
}

export function CertificatesEmptyArt({ className = '' }) {
  return (
    <svg viewBox="0 0 200 140" role="img" aria-label="A certificate medal with ribbons" className={className}>
      <ellipse cx="100" cy="126" rx="52" ry="7" fill={C.paperDeep} />
      {/* ribbons */}
      <path d="M86 92l-14 30 18-8 8 16 10-32z" fill={C.brickSoft} stroke={C.brick} strokeWidth="2" strokeLinejoin="round" />
      <path d="M114 92l14 30-18-8-8 16-10-32z" fill={C.brickSoft} stroke={C.brick} strokeWidth="2" strokeLinejoin="round" opacity="0.75" />
      {/* medal */}
      <circle cx="100" cy="62" r="38" fill={C.amberSoft} stroke={C.amber} strokeWidth="3" />
      <circle cx="100" cy="62" r="28" fill={C.paper} stroke={C.amber} strokeWidth="1.5" opacity="0.9" />
      <path
        d="M100 44l5.6 11.4 12.6 1.8-9.1 8.9 2.2 12.5L100 72.8l-11.3 5.9 2.2-12.5-9.1-8.9 12.6-1.8z"
        fill={C.amber}
        opacity="0.9"
      />
      <g stroke={C.fern300} strokeWidth="2.5" strokeLinecap="round">
        <path d="M150 34h10M155 29v10" />
        <path d="M40 42h8M44 38v8" />
      </g>
      <circle cx="158" cy="86" r="3.5" fill={C.fern200} />
    </svg>
  );
}
