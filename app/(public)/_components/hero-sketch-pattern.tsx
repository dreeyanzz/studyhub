/**
 * Subtle repeating monochrome architectural & study line-art background pattern
 * for the landing hero (STORY-17). Strictly decorative (`aria-hidden`, zero
 * pointer events) with soft center masking so headline contrast stays crisp.
 */
export function HeroSketchPattern() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden [mask-image:radial-gradient(ellipse_85%_80%_at_50%_45%,rgba(0,0,0,0.34)_0%,rgba(0,0,0,0.96)_76%,rgba(0,0,0,1)_100%)]"
    >
      <div className="aurora-sketch-drift absolute -inset-[280px]">
        <svg
          className="h-full w-full text-[#151a17] opacity-[0.13]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern
              id="worq-bw-sketch-pattern"
              width="280"
              height="280"
              patternUnits="userSpaceOnUse"
            >
              {/* 1. Desk Lamp Sketch */}
              <g
                transform="translate(26, 26)"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 8 L34 8 L40 24 L12 24 Z" />
                <line x1="26" y1="24" x2="26" y2="52" />
                <path d="M15 52 L37 52" />
                <path d="M18 30 L14 35 M34 30 L38 35" strokeDasharray="2 3" />
              </g>

              {/* 2. Open Notebook & Pen */}
              <g
                transform="translate(152, 32)"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 10 C18 6, 26 8, 30 12 C34 8, 42 6, 54 10 L54 44 C42 40, 34 42, 30 46 C26 42, 18 40, 6 44 Z" />
                <line x1="30" y1="12" x2="30" y2="46" />
                <line x1="12" y1="19" x2="24" y2="18" />
                <line x1="12" y1="27" x2="24" y2="26" />
                <line x1="36" y1="18" x2="48" y2="19" />
                <line x1="36" y1="26" x2="46" y2="27" />
                <path d="M58 6 L66 14 L52 28 L46 29 L47 23 Z" />
              </g>

              {/* 3. Coffee Cup & Steam */}
              <g
                transform="translate(204, 152)"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.35"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M8 20 L38 20 L35 42 C34 47, 29 50, 23 50 C17 50, 12 47, 11 42 Z" />
                <path d="M37 24 C45 24, 46 35, 36 37" />
                <path d="M4 53 L42 53" />
                <path d="M16 12 C14 7, 19 5, 17 0" />
                <path d="M26 13 C24 8, 29 6, 27 1" />
              </g>

              {/* 4. Snap-Grid Floor Plan Corner */}
              <g
                transform="translate(36, 156)"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="4" y="4" width="20" height="20" rx="4" />
                <rect x="28" y="4" width="20" height="20" rx="4" />
                <rect x="4" y="28" width="44" height="20" rx="4" />
                <circle cx="14" cy="14" r="3" />
                <path d="M34 14 L42 14 M38 10 L38 18" />
              </g>

              {/* 5. Botanical Leaf & Compass Accent */}
              <g
                transform="translate(120, 128)"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 34 C8 16, 22 6, 36 6 C36 20, 26 32, 6 34 Z" />
                <path d="M6 34 L28 13" />
                <path d="M16 24 L15 16 M22 19 L28 20" />
              </g>

              {/* 6. Subtle Map Pin Sketch */}
              <g
                transform="translate(124, 214)"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 4 C25.7 4, 32 10.3, 32 18 C32 28.5, 18 40, 18 40 C18 40, 4 28.5, 4 18 C4 10.3, 10.3 4, 18 4 Z" />
                <circle cx="18" cy="18" r="5" />
              </g>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#worq-bw-sketch-pattern)" />
        </svg>
      </div>
    </div>
  )
}
