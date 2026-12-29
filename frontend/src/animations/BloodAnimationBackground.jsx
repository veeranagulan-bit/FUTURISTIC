import React from 'react';
import BloodstreamScene from './BloodstreamScene';

/**
 * Reusable ambient 3D bloodstream background for selected sections & auth pages.
 */
export default function BloodAnimationBackground({
  children,
  className = '',
  compact = true,
  showVisionHud = false,
  overlayClassName = 'bg-gradient-to-b from-[#11151d]/70 via-[#11151d]/55 to-[#11151d]/85',
}) {
  return (
    <div className={`relative overflow-hidden bg-[#11151d] ${className}`}>
      <BloodstreamScene
        compact={compact}
        showVisionHud={showVisionHud}
        scrollResponsive={false}
      />
      <div className={`absolute inset-0 pointer-events-none ${overlayClassName}`} />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
