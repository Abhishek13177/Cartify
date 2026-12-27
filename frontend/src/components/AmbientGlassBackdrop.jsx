import React from 'react';
import './AmbientGlassBackdrop.css';

const AmbientGlassBackdrop = () => {
  return (
    <div className="ambient-glass-stage" aria-hidden="true">
      <div className="ambient-glass-layer ambient-glass-left">
        <img src="/ambient-glass-tube.jpg" alt="" className="ambient-glass-img" draggable={false} />
      </div>

      <div className="ambient-glass-layer ambient-glass-right">
        <img
          src="/ambient-glass-tube.jpg"
          alt=""
          className="ambient-glass-img ambient-glass-img-flip"
          draggable={false}
        />
      </div>
    </div>
  );
};

export default AmbientGlassBackdrop;
