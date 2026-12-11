import payzenLogoImg from '../assets/images/payzen_logo_cap_z_1795841967056.jpg';

interface PayzenLogoProps {
  variant?: 'light' | 'dark';
  className?: string;
}

/**
 * Renders the PayZen brand lockup cropped tightly to remove the square image's
 * outer white padding so it aligns proportionately inside both the light header
 * and dark footer.
 */
export function PayzenLogo({ variant = 'light', className = '' }: PayzenLogoProps) {
  const logoFrame = (
    <span
      className={`relative block overflow-hidden shrink-0 ${
        variant === 'light'
          ? 'h-11 sm:h-12 w-[176px] sm:w-[192px]'
          : 'h-10 w-[160px]'
      }`}
    >
      <img
        src={payzenLogoImg}
        alt="PayZen — North American Payment Solutions"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-center scale-[1.12] mix-blend-multiply select-none pointer-events-none"
      />
    </span>
  );

  if (variant === 'dark') {
    return (
      <span
        className={`inline-flex items-center bg-white rounded-xl px-3.5 py-2 shadow-sm ${className}`}
      >
        {logoFrame}
      </span>
    );
  }

  return <span className={`inline-flex items-center ${className}`}>{logoFrame}</span>;
}
