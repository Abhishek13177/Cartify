import React from 'react';
import './Skeleton.css';

const OrdersSkeleton = ({ rows = 5 }) => {
  return (
    <div aria-busy="true" aria-label="Loading orders">
      {/* Desktop table skeleton */}
      <div className="order-table-responsive desktop-only-table">
        <table className="order-history-table">
          <thead>
            <tr>
              <th>Id</th>
              <th>Product Name</th>
              <th>Payment</th>
              <th>Status</th>
              <th>Total</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, i) => (
              <tr key={i}>
                <td className="skeleton-row-cell">
                  <div className="skeleton-shimmer" style={{ width: '38px', height: '14px' }} />
                </td>
                <td className="skeleton-row-cell">
                  <div className="skeleton-product-group">
                    <div
                      className="skeleton-shimmer"
                      style={{ width: '44px', height: '44px', borderRadius: '10px', flexShrink: 0 }}
                    />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', flex: 1 }}>
                      <div className="skeleton-shimmer" style={{ width: '65%', height: '14px' }} />
                      <div className="skeleton-shimmer" style={{ width: '38%', height: '10px' }} />
                    </div>
                  </div>
                </td>
                <td className="skeleton-row-cell">
                  <div className="skeleton-shimmer" style={{ width: '58px', height: '14px' }} />
                </td>
                <td className="skeleton-row-cell">
                  <div className="skeleton-shimmer" style={{ width: '48px', height: '14px' }} />
                </td>
                <td className="skeleton-row-cell">
                  <div className="skeleton-shimmer" style={{ width: '74px', height: '14px' }} />
                </td>
                <td className="skeleton-row-cell">
                  <div className="skeleton-actions-group">
                    <div className="skeleton-shimmer" style={{ width: '110px', height: '12px' }} />
                    <div className="skeleton-shimmer" style={{ width: '76px', height: '12px' }} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile card skeleton */}
      <div className="mobile-only-cards">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="skeleton-mobile-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div className="skeleton-shimmer" style={{ width: '56px', height: '14px' }} />
              <div className="skeleton-shimmer" style={{ width: '48px', height: '14px' }} />
            </div>
            <div className="skeleton-product-group">
              <div
                className="skeleton-shimmer"
                style={{ width: '48px', height: '48px', borderRadius: '10px', flexShrink: 0 }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', flex: 1 }}>
                <div className="skeleton-shimmer" style={{ width: '72%', height: '14px' }} />
                <div className="skeleton-shimmer" style={{ width: '44%', height: '12px' }} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default OrdersSkeleton;
