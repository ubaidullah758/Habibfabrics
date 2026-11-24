import React from 'react';

/**
 * ================================================================
 * LOCKED HERO ARTWORK — DO NOT MODIFY
 * ================================================================
 * The approved hero artwork is intentionally isolated here.
 * Laptop, mobile/phone, tagline and tailoring ribbon are LOCKED.
 * Do not change the image, dimensions, positioning, markup, or styling
 * of this component when making future website changes.
 *
 * Any future edits must leave this component visually untouched.
 * ================================================================
 */
export const HeroProductShowcase: React.FC = () => {
  return (
    <div className="premium-hero-artwork-wrap" aria-hidden="true" data-hero-locked="true">
      <img
        src="/darzzy-hero-right-no-seam.png"
        alt=""
        className="premium-hero-artwork"
        draggable={false}
      />
    </div>
  );
};
