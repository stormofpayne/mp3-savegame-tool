import React from 'react';

// Text that splits into red and cyan copies while the page changes section (see _glitch.scss).
// It wraps only the text, so the copies line up even inside padded buttons.
export default function GlitchText({ children }) {
  return <span className="glitch" data-text={children}>{children}</span>;
}
