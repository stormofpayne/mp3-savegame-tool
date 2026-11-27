import React from 'react';
import GlitchText from './GlitchText.jsx';

// Layout of the share and load sections: the tools in a sidebar, the save sheet beside them.
export default function ToolScreen({ toolsTitle, tools, sheet }) {
  return (
    <div className="tool-screen">
      <aside className="panel tool-screen__sidebar">
        <div className="panel-strip"><GlitchText>{toolsTitle}</GlitchText></div>
        <div className="tool-screen__tools">{tools}</div>
      </aside>
      <section className="panel tool-screen__sheet">{sheet}</section>
    </div>
  );
}
