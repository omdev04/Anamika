/**
 * Custom 3D-styled SVG icons with layered gradients, highlights, and depth shadows
 * for the storefront trust & quality strip.
 */

export function Shield3DIcon({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="shield-body" x1="8" y1="4" x2="40" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9B2B57" />
          <stop offset="55%" stopColor="#6B122D" />
          <stop offset="100%" stopColor="#42081B" />
        </linearGradient>
        <linearGradient id="shield-rim" x1="10" y1="6" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      {/* Soft ground shadow */}
      <ellipse cx="24" cy="44" rx="12" ry="2.5" fill="#6B122D" fillOpacity="0.16" />
      {/* 3D extruded shield */}
      <path
        d="M24 5L9 11.5V22.5C9 31.8 15.4 39.8 24 42.5C32.6 39.8 39 31.8 39 22.5V11.5L24 5Z"
        fill="url(#shield-body)"
        stroke="url(#shield-rim)"
        strokeWidth="1.6"
      />
      {/* Top glossy highlight */}
      <path
        d="M24 7.2L11.5 12.6V22C11.5 23.4 11.7 24.8 12.1 26.1C15.5 20.5 23 16.5 36.5 15.2V12.6L24 7.2Z"
        fill="white"
        fillOpacity="0.14"
      />
      {/* Checkmark */}
      <path
        d="M17.5 23.5L22 28L31 19"
        stroke="#FDE68A"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Truck3DIcon({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="truck-box" x1="4" y1="10" x2="32" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9B2B57" />
          <stop offset="100%" stopColor="#5E1031" />
        </linearGradient>
        <linearGradient id="truck-cab" x1="30" y1="16" x2="44" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="40" rx="18" ry="2.5" fill="#6B122D" fillOpacity="0.16" />
      {/* Cargo box */}
      <rect x="4" y="12" width="26" height="20" rx="4" fill="url(#truck-box)" />
      {/* Top glossy highlight */}
      <path d="M8 13.5H26C27.5 13.5 28.5 14.5 28.5 16V18.5H5.5V16C5.5 14.5 6.5 13.5 8 13.5Z" fill="white" fillOpacity="0.18" />
      {/* Cab */}
      <path d="M30 18H38.5L43.5 24V32H30V18Z" fill="url(#truck-cab)" />
      <path d="M32.5 20.5H37.8L41 24.5H32.5V20.5Z" fill="#FEF3C7" fillOpacity="0.9" />
      {/* Wheels with 3D hub */}
      <circle cx="13" cy="34" r="4.5" fill="#1F2937" />
      <circle cx="13" cy="34" r="1.8" fill="#E5E7EB" />
      <circle cx="36" cy="34" r="4.5" fill="#1F2937" />
      <circle cx="36" cy="34" r="1.8" fill="#E5E7EB" />
    </svg>
  );
}

export function Award3DIcon({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="medal-gold" x1="12" y1="6" x2="36" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="ribbon-maroon" x1="16" y1="26" x2="32" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9B2B57" />
          <stop offset="100%" stopColor="#42081B" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="44" rx="11" ry="2.2" fill="#6B122D" fillOpacity="0.16" />
      {/* Ribbons */}
      <path d="M17 26L14 42L21 38.5L24 42V26H17Z" fill="url(#ribbon-maroon)" />
      <path d="M31 26L34 42L27 38.5L24 42V26H31Z" fill="url(#ribbon-maroon)" />
      {/* Medal disc */}
      <circle cx="24" cy="19" r="13" fill="url(#medal-gold)" stroke="#FEF3C7" strokeWidth="1.5" />
      <circle cx="24" cy="19" r="9.2" fill="#B45309" fillOpacity="0.22" />
      {/* Star */}
      <path
        d="M24 12.2L26.1 16.5L30.8 17.2L27.4 20.5L28.2 25.2L24 23L19.8 25.2L20.6 20.5L17.2 17.2L21.9 16.5L24 12.2Z"
        fill="#FFFBEB"
      />
    </svg>
  );
}

export function Invoice3DIcon({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="doc-card" x1="10" y1="5" x2="36" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F3E8EC" />
        </linearGradient>
        <linearGradient id="doc-badge" x1="26" y1="24" x2="42" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
      </defs>
      <ellipse cx="22" cy="43" rx="13" ry="2.2" fill="#6B122D" fillOpacity="0.15" />
      {/* Document body */}
      <rect x="9" y="6" width="26" height="34" rx="4.5" fill="url(#doc-card)" stroke="#9B2B57" strokeWidth="1.6" />
      {/* Header bar */}
      <rect x="14" y="12" width="16" height="3.5" rx="1.75" fill="#6B122D" />
      <rect x="14" y="19" width="14" height="2.6" rx="1.3" fill="#9B2B57" fillOpacity="0.45" />
      <rect x="14" y="24.5" width="10" height="2.6" rx="1.3" fill="#9B2B57" fillOpacity="0.35" />
      <rect x="14" y="30" width="8" height="2.6" rx="1.3" fill="#9B2B57" fillOpacity="0.25" />
      {/* 3D Verified seal */}
      <circle cx="34" cy="32" r="8.5" fill="url(#doc-badge)" stroke="#FFFFFF" strokeWidth="2" />
      <path d="M30.5 32L32.8 34.3L37.5 29.6" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Doctor3DIcon({ className = "h-11 w-11" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="steth-tube" x1="10" y1="8" x2="36" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9B2B57" />
          <stop offset="100%" stopColor="#42081B" />
        </linearGradient>
        <linearGradient id="steth-head" x1="30" y1="24" x2="42" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="43" rx="14" ry="2.2" fill="#6B122D" fillOpacity="0.14" />
      <path
        d="M14 9V20C14 25.5 18.5 30 24 30C29.5 30 34 25.5 34 20V9"
        stroke="url(#steth-tube)"
        strokeWidth="3.6"
        strokeLinecap="round"
      />
      <circle cx="14" cy="8.5" r="2.5" fill="#F59E0B" />
      <circle cx="34" cy="8.5" r="2.5" fill="#F59E0B" />
      <path d="M24 30V35C24 38.5 27 41 31 41C34.5 41 37 38.5 37 35V31" stroke="url(#steth-tube)" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="37" cy="29" r="5.5" fill="url(#steth-head)" stroke="#FFFFFF" strokeWidth="1.4" />
      <circle cx="37" cy="29" r="2.2" fill="#FFFBEB" />
    </svg>
  );
}

export function Nursing3DIcon({ className = "h-11 w-11" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="heart-3d" x1="10" y1="8" x2="38" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E11D48" />
          <stop offset="55%" stopColor="#9B2B57" />
          <stop offset="100%" stopColor="#4C0519" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="42" rx="12" ry="2.2" fill="#6B122D" fillOpacity="0.15" />
      <path
        d="M24 39.5C24 39.5 7.5 29.5 7.5 17.5C7.5 11.8 11.8 7.5 17.2 7.5C20.4 7.5 22.8 9 24 11.2C25.2 9 27.6 7.5 30.8 7.5C36.2 7.5 40.5 11.8 40.5 17.5C40.5 29.5 24 39.5 24 39.5Z"
        fill="url(#heart-3d)"
      />
      <path
        d="M12.5 14C13.5 11.5 16 10.5 18.5 11"
        stroke="white"
        strokeOpacity="0.35"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M13 23H18.5L21 18L24.5 28L27.5 21.5L29.5 23H35"
        stroke="#FDE68A"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Paramedical3DIcon({ className = "h-11 w-11" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="kit-box" x1="6" y1="12" x2="42" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0F766E" />
          <stop offset="100%" stopColor="#0B3B38" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="43" rx="16" ry="2.2" fill="#0F766E" fillOpacity="0.16" />
      <path d="M17 14V10C17 8.9 17.9 8 19 8H29C30.1 8 31 8.9 31 10V14" stroke="#5E1031" strokeWidth="3" />
      <rect x="6" y="13" width="36" height="26" rx="5.5" fill="url(#kit-box)" />
      <path d="M10 15H38C39.5 15 40.5 16 40.5 17.5V20H7.5V17.5C7.5 16 8.5 15 10 15Z" fill="white" fillOpacity="0.14" />
      <rect x="21.5" y="19" width="5" height="14" rx="1.5" fill="#FEF3C7" />
      <rect x="17" y="23.5" width="14" height="5" rx="1.5" fill="#FEF3C7" />
    </svg>
  );
}

export function Dental3DIcon({ className = "h-11 w-11" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="tooth-3d" x1="12" y1="7" x2="36" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#F5EBE0" />
          <stop offset="100%" stopColor="#DFC7B8" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="43" rx="11" ry="2.2" fill="#6B122D" fillOpacity="0.14" />
      <path
        d="M17 8C12 8 9 12 9.5 17.5C10 23 12.5 27 13.5 34.5C14.1 39 16.5 41 18.8 40.5C20.5 40 21.5 34 24 34C26.5 34 27.5 40 29.2 40.5C31.5 41 33.9 39 34.5 34.5C35.5 27 38 23 38.5 17.5C39 12 36 8 31 8C28 8 25.8 9.6 24 9.6C22.2 9.6 20 8 17 8Z"
        fill="url(#tooth-3d)"
        stroke="#9B2B57"
        strokeWidth="1.6"
      />
      <path d="M14 14.5C14.5 12.5 16.2 11.5 18 11.8" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="35" cy="11" r="3" fill="#F59E0B" />
    </svg>
  );
}

export function Student3DIcon({ className = "h-11 w-11" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cap-top" x1="6" y1="12" x2="42" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9B2B57" />
          <stop offset="100%" stopColor="#42081B" />
        </linearGradient>
        <linearGradient id="cap-base" x1="14" y1="22" x2="34" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6B122D" />
          <stop offset="100%" stopColor="#320514" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="40" rx="14" ry="2.2" fill="#6B122D" fillOpacity="0.15" />
      <path d="M13 22V31.5C13 34.5 17.9 37 24 37C30.1 37 35 34.5 35 31.5V22H13Z" fill="url(#cap-base)" />
      <path d="M24 9L5 18.5L24 28L43 18.5L24 9Z" fill="url(#cap-top)" stroke="#FDE68A" strokeWidth="1.2" />
      <path d="M39 20.5V31" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="39" cy="32.5" r="2.5" fill="#FDE68A" />
    </svg>
  );
}

export function Industrial3DIcon({ className = "h-11 w-11" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="bldg-main" x1="10" y1="8" x2="30" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9B2B57" />
          <stop offset="100%" stopColor="#42081B" />
        </linearGradient>
        <linearGradient id="bldg-side" x1="28" y1="16" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="43" rx="16" ry="2.2" fill="#6B122D" fillOpacity="0.15" />
      <rect x="9" y="9" width="20" height="31" rx="3" fill="url(#bldg-main)" />
      <path d="M29 17H36C37.7 17 39 18.3 39 20V40H29V17Z" fill="url(#bldg-side)" />
      <rect x="13" y="14" width="4" height="4" rx="1" fill="#FEF3C7" />
      <rect x="21" y="14" width="4" height="4" rx="1" fill="#FEF3C7" />
      <rect x="13" y="21" width="4" height="4" rx="1" fill="#FEF3C7" />
      <rect x="21" y="21" width="4" height="4" rx="1" fill="#FEF3C7" />
      <rect x="16.5" y="31" width="5" height="9" rx="1" fill="#FDE68A" />
      <rect x="32" y="22" width="3.5" height="4" rx="0.8" fill="#FFFBEB" />
      <rect x="32" y="29" width="3.5" height="4" rx="0.8" fill="#FFFBEB" />
    </svg>
  );
}

export function Manufacturer3DIcon({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="spool-gold" x1="12" y1="10" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="spool-thread" x1="14" y1="14" x2="34" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9B2B57" />
          <stop offset="100%" stopColor="#42081B" />
        </linearGradient>
      </defs>
      <ellipse cx="24" cy="43" rx="13" ry="2.2" fill="#6B122D" fillOpacity="0.16" />
      {/* Top & bottom wooden/gold spool rims */}
      <rect x="11" y="8" width="26" height="5.5" rx="2.75" fill="url(#spool-gold)" />
      <rect x="11" y="34.5" width="26" height="5.5" rx="2.75" fill="url(#spool-gold)" />
      {/* Wrapped maroon thread cylinder */}
      <rect x="14.5" y="13.5" width="19" height="21" rx="2" fill="url(#spool-thread)" />
      {/* Thread sheen lines */}
      <path d="M15 18.5H33M15 24H33M15 29.5H33" stroke="white" strokeOpacity="0.22" strokeWidth="1.4" />
      {/* 3D Needle */}
      <path d="M36 9L41 14L27 28L22 23L36 9Z" fill="#F8FAFC" stroke="#6B122D" strokeWidth="1.3" />
      <circle cx="37.5" cy="12.5" r="1.3" fill="#6B122D" />
    </svg>
  );
}
