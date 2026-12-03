/* Da Vinci Golden-Ratio / Vitruvian construction grid inspired by REA capture of Shopify Winter '26 */
export function VitruvianGrid({ opacity = 1 }: { opacity?: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      style={{ opacity }}
      className="pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-500"
    >
      <g fill="none" stroke="rgba(245, 243, 239, 0.18)" strokeWidth="0.95">
        {/* Diagonal Vitruvian perspective axes */}
        <line x1="0" y1="0" x2="1440" y2="900" />
        <line x1="1440" y1="0" x2="0" y2="900" />
        <line x1="720" y1="0" x2="720" y2="900" strokeDasharray="3 6" />
        <line x1="0" y1="450" x2="1440" y2="450" strokeDasharray="3 6" />

        {/* Classical Golden-Ratio concentric construction arcs */}
        <circle cx="720" cy="450" r="340" />
        <circle cx="720" cy="110" r="340" strokeOpacity="0.65" />
        <circle cx="720" cy="790" r="340" strokeOpacity="0.65" />

        {/* Upper-left Fibonacci subdivision squares */}
        <rect x="330" y="190" width="160" height="160" strokeOpacity="0.7" />
        <rect x="330" y="190" width="99" height="99" strokeOpacity="0.55" />
        <rect x="429" y="190" width="61" height="61" strokeOpacity="0.55" />
        <rect x="429" y="251" width="38" height="38" strokeOpacity="0.45" />

        {/* Lower-right Fibonacci subdivision squares */}
        <rect x="950" y="550" width="160" height="160" strokeOpacity="0.7" />
        <rect x="1011" y="611" width="99" height="99" strokeOpacity="0.55" />
        <rect x="950" y="649" width="61" height="61" strokeOpacity="0.55" />
        <rect x="973" y="611" width="38" height="38" strokeOpacity="0.45" />

        {/* Outer architectural framing rails */}
        <line x1="330" y1="0" x2="330" y2="900" strokeOpacity="0.45" />
        <line x1="1110" y1="0" x2="1110" y2="900" strokeOpacity="0.45" />
      </g>
    </svg>
  )
}
