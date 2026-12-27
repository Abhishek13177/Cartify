import React from 'react';
import './Loader.css';

const LETTERS = ['L', 'o', 'a', 'd', 'i', 'n', 'g', '.', '.', '.'];

const Loader = ({ fullScreen = false }) => {
  return (
    <div className={`loader-container ${fullScreen ? 'fullscreen' : ''}`}>
      <div className="loader-wrapper">
        {LETTERS.map((letter, index) => (
          <span key={index} className="loader-letter">
            {letter}
          </span>
        ))}
        <div className="loader" />
      </div>
    </div>
  );
};

export default Loader;
