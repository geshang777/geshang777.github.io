import React, { useState } from 'react';

interface PortraitFrameProps {
  src?: string;
  alt?: string;
}

/**
 * Clean 1:1 square editorial portrait frame placed in Biography.
 */
export const PortraitFrame: React.FC<PortraitFrameProps> = ({
  src = './avatar.jpg',
  alt = 'Zuyao You',
}) => {
  const [imgAvailable, setImgAvailable] = useState(true);

  return (
    <div className="relative group w-[220px] sm:w-[250px] lg:w-[275px] aspect-square shrink-0">
      <div className="relative h-full w-full overflow-hidden rounded-[22px] bg-[var(--card)] shadow-[0_24px_60px_rgba(0,0,0,0.22)]">
        {imgAvailable ? (
          <img
            src={src}
            alt={alt}
            onError={() => setImgAvailable(false)}
            className="h-full w-full object-cover object-[42%_26%] scale-[1.02] transition-transform duration-500 group-hover:scale-[1.05]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-mono text-xs text-[var(--muted-foreground)]">
            public/avatar.jpg
          </div>
        )}
      </div>
    </div>
  );
};
