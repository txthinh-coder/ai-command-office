import React from 'react';

interface PixelSpriteProps {
  hairColor: string;
  suitColor: string;
  visorColor: string;
  accentColor?: string;
  size?: number;
  isActive?: boolean;
}

export const PixelSprite: React.FC<PixelSpriteProps> = ({
  hairColor,
  suitColor,
  visorColor,
  accentColor = '#FFC62F',
  size = 38,
  isActive = false,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    style={{ imageRendering: 'pixelated' }}
    shapeRendering="crispEdges"
    className={isActive ? 'drop-shadow-[0_0_6px_rgba(56,189,248,0.85)]' : ''}
  >
    <rect x="5" y="1" width="6" height="1" fill={hairColor} />
    <rect x="4" y="2" width="8" height="2" fill={hairColor} />
    <rect x="4" y="3" width="8" height="5" fill="#FDE6C4" />
    <rect x="3" y="3" width="1" height="4" fill={hairColor} />
    <rect x="12" y="3" width="1" height="4" fill={hairColor} />
    <rect x="5" y="4" width="6" height="2" fill="#0F172A" />
    <rect x="5" y="4" width="2" height="2" fill={visorColor} />
    <rect x="9" y="4" width="2" height="2" fill={visorColor} />
    <rect x="7" y="7" width="2" height="1" fill="#B45309" opacity="0.55" />
    <rect x="4" y="8" width="8" height="5" fill={suitColor} />
    <rect x="7" y="8" width="2" height="4" fill={accentColor} />
    <rect x="2" y="9" width="2" height="3" fill={suitColor} />
    <rect x="12" y="9" width="2" height="3" fill={suitColor} />
    <rect x="2" y="12" width="2" height="1" fill="#FDE6C4" />
    <rect x="12" y="12" width="2" height="1" fill="#FDE6C4" />
    <rect x="4" y="13" width="3" height="2" fill="#1E293B" />
    <rect x="9" y="13" width="3" height="2" fill="#1E293B" />
    <rect x="4" y="15" width="3" height="1" fill="#0F172A" />
    <rect x="9" y="15" width="3" height="1" fill="#0F172A" />
  </svg>
);
