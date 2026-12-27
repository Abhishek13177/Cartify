import React from 'react';
import './Skeleton.css';

const ProductGridSkeleton = ({ count = 8 }) => {
  return (
    <div className="product-grid-minimal" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="product-card"
          style={{ pointerEvents: 'none' }}
        >
          <div className="product-card-image-wrapper" style={{ position: 'relative' }}>
            <div
              className="skeleton-shimmer"
              style={{ width: '100%', height: '210px', borderRadius: '18px' }}
            />
          </div>
          <div style={{ padding: '0.85rem 0.25rem 0.25rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <div className="skeleton-shimmer" style={{ width: '78%', height: '16px' }} />
            <div className="skeleton-shimmer" style={{ width: '42%', height: '12px' }} />
            <div
              className="skeleton-shimmer"
              style={{ width: '100%', height: '42px', borderRadius: '999px', marginTop: '0.35rem' }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

export default ProductGridSkeleton;
