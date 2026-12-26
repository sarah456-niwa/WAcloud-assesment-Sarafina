import React from 'react';

function Loading({ message = 'Loading WACLOUD workspace...', fullScreen = false }) {
  return (
    <div className={`loading-screen ${fullScreen ? 'loading-screen-full' : ''}`}>
      <div className="spinner" aria-hidden="true" />
      <p>{message}</p>
    </div>
  );
}

export default Loading;
