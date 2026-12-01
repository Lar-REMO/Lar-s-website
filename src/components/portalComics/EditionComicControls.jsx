export default function EditionComicControls({ title, startLabel, onBack, onStart }) {
  return <div className="edition-comic-controls" onClick={event => event.stopPropagation()}>
    <button type="button" onClick={onBack}>↙︎ 回研究室</button>
    {title}
    {onStart
      ? <button type="button" onClick={onStart}>{startLabel} ↗︎</button>
      : <span className="edition-comic-controls-spacer" aria-hidden="true"/>}
  </div>
}
