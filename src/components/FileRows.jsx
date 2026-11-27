import React from 'react';

const PILL_FOR_STATUS = { ready: 'wait', working: 'wait', done: 'ok', error: 'err' };

// rows: [{ name, status: 'ready' | 'working' | 'done' | 'error', note }]
export default function FileRows({ rows }) {
  return (
    <div className="file-rows">
      {rows.map(({ name, status, note }) => (
        <div className="file-row" key={name}>
          <span className="name">{name}</span>
          <span className={`pill ${PILL_FOR_STATUS[status]}`}>{note}</span>
        </div>
      ))}
    </div>
  );
}
