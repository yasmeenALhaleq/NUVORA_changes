// NUVORA Fold: the chosen brand mark (colours come from the app palette).
export function Logo({ size = 32, tile = true }: { size?: number; tile?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" aria-label="NUVORA" role="img">
      {tile && <rect width="256" height="256" rx="56" fill="#161b26" />}
      <g transform="translate(128 128) scale(.78) translate(-128 -128)">
        <rect x="52" y="48" width="40" height="160" fill="#7a4df2" />
        <rect x="164" y="48" width="40" height="160" fill="#22c58b" />
        <polygon points="52,48 92,48 204,208 164,208" fill="#b8a2ff" />
        <polygon points="52,48 92,48 92,105" fill="#34264f" />
        <polygon points="164,151 204,208 164,208" fill="#12a06b" />
      </g>
    </svg>
  )
}
