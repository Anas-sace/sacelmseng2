import React from 'react';

export const SACE_WORDMARK_SRC = '/assets/aistudio/SACE_College_New_Logo__Purple__1644b6b5.png';
export const SACE_EMBLEM_SRC = '/assets/aistudio/SACE_Cricos_Emblem__Purple__9e29ad1c.png';

export const SaceCricosEmblem: React.FC<{ className?: string; alt?: string }> = ({
  className = 'h-16 w-auto object-contain',
  alt = 'South Australian College of English — Est. 1987, CRICOS 00094M',
}) => (
  <img src={SACE_EMBLEM_SRC} alt={alt} className={`${className} select-none`} />
);

export const BrandMark: React.FC<{
  onClick?: () => void;
  compact?: boolean;
  variant?: 'wordmark' | 'emblem';
  imgClassName?: string;
}> = ({ onClick, compact = false, variant, imgClassName }) => {
  const mode = variant ?? (compact ? 'emblem' : 'wordmark');
  const src = mode === 'emblem' ? SACE_EMBLEM_SRC : SACE_WORDMARK_SRC;
  const alt =
    mode === 'emblem'
      ? 'SACE Est. 1987 CRICOS 00094M'
      : 'South Australian College of English';
  const defaultSize =
    mode === 'emblem' ? 'h-10 w-auto object-contain' : 'h-8 sm:h-10 w-auto object-contain';

  if (!onClick) {
    return <img src={src} alt={alt} className={`${imgClassName || defaultSize} select-none`} />;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center text-left whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#520380] rounded-md py-0.5"
      aria-label="South Australian College of English Home"
    >
      <img src={src} alt={alt} className={`${imgClassName || defaultSize} select-none`} />
    </button>
  );
};
