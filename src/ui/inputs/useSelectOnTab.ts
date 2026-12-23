// A money box drops its commas when it gets focus, and changing the text loses
// the browser's own "select everything" on Tab, so typing would add to the old
// number. This selects it again. A click or tap keeps the cursor where it was put.
import { useLayoutEffect, useRef } from 'react';

/** Props for an input whose text is replaced on focus; `editing` is true from focus to blur. */
export function useSelectOnTab(editing: boolean) {
  const ref = useRef<HTMLInputElement>(null);
  const pointer = useRef(false);
  useLayoutEffect(() => {
    if (editing && !pointer.current) ref.current?.select();
    pointer.current = false;
  }, [editing]);
  return {
    ref,
    onPointerDown: () => {
      pointer.current = document.activeElement !== ref.current;
    },
    // A touch that became a scroll never gives the box focus.
    onPointerCancel: () => {
      pointer.current = false;
    },
  };
}
