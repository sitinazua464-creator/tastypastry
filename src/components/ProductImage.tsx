import React, { useState } from 'react';
import { Croissant } from 'lucide-react';
import { MenuArtwork } from './MenuArtwork.tsx';

interface ProductImageProps {
  src: string;
  alt: string;
  focus?: string;
  className?: string;
}

export const ProductImage: React.FC<ProductImageProps> = ({
  src,
  alt,
  focus = 'center',
  className = 'w-full h-full object-cover',
}) => {
  const [failed, setFailed] = useState(false);

  if (src && src.startsWith('art:')) {
    return <MenuArtwork artworkKey={src} label={alt} />;
  }

  const objectPositionClass =
    focus === 'left'
      ? 'object-left'
      : focus === 'right'
        ? 'object-right'
        : 'object-center';

  if (!src || failed) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#EDE0D4] via-[#E5D3C2] to-[#DDB892]/60 text-[#785D47] p-4 text-center">
        <Croissant className="w-8 h-8 mb-2 opacity-70" strokeWidth={1.5} />
        <span className="text-xs font-medium line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} ${objectPositionClass}`}
    />
  );
};
