// A change of view creates a fresh card, even if the player later comes
// back to the same position. Old taps must never reappear on that return.
export function selectedWord(selection,card,words) {
  if (!card.visible || selection?.card !== card || selection.method === 'dismissed') return null;
  return words.find(word => word.start === selection.word) ?? null;
}

// A card-specific, single selection. A stale leave/blur must not dismiss a
// newer word, and emulated mouse events must not undo a finger tap.
export function focusChange(current,method,word) {
  switch (method) {
    case 'enter':
      if (current?.word === word && (current.method === 'enter' || current.method === 'dismissed')) return current;
      return {method,word};
    case 'escape':
      // Remember the mouse's location, but show the resting picture. A
      // fresh card, a different word or a real leave ends the suppression.
      return current?.method === 'enter' ? {...current,method:'dismissed'} : null;
    case 'focus': return {method,word};
    case 'leave': case 'blur': {
      if (!current || current.word !== word) return current;
      const mouse = current.method === 'enter' || current.method === 'dismissed';
      return (method === 'leave' ? mouse : current.method === 'focus') ? null : current;
    }
    case 'tap': case 'press':
      return current?.word === word && current.method !== 'dismissed' ? null : {method:method === 'press' ? 'focus' : 'tap',word};
    case 'clear': return null;
    default: throw Error('Unknown word interaction');
  }
}

// Do not capture the pointer or prevent default. Native pan/zoom wins, even
// if a finger returns to its starting point before lifting.
export function touchStart(e) {
  return {id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
}
export function touchMoved(start,e) {
  return !start || start.moved || e.pointerId !== start.id || Math.hypot(e.clientX-start.x,e.clientY-start.y) > 5;
}

export function wordAnnouncement(word,picture) {
  if (!word) return '';
  const label = picture.marks.find(m=>m.focus==='piece')?.label;
  if (word.kind === 'piece') {
    const meaning = label === 'pinned piece' ? 'pinned' : label === 'selected piece' ? '' : label;
    return `${word.text} on the board${meaning ? ': '+meaning : ''}`;
  }
  if (word.tone === 'good') return picture.arrows.some(a=>a.focus!=='faint' && a.tone==='danger') ? 'Better move and the danger it avoids' : 'Better move on the board';
  return `On the board: ${word.text}`;
}
