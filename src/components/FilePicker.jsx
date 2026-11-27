import React, { useRef } from 'react';

// A button that opens the file picker and hands over the chosen files as an array.
// With `folder`, it picks a whole folder instead.
export default function FilePicker({ className, folder = false, accept, onPick, children }) {
  const input = useRef(null);
  const folderAttributes = folder ? { webkitdirectory: '', directory: '' } : {};

  function handleChange(event) {
    const files = [...event.target.files];
    event.target.value = '';   // so picking the same files again still counts as a change
    onPick(files);
  }

  return (
    <>
      <button type="button" className={className} onClick={() => input.current.click()}>{children}</button>
      <input ref={input} type="file" multiple hidden accept={accept} {...folderAttributes} onChange={handleChange} />
    </>
  );
}
