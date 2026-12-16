import { useState } from 'react'
import EarthRecommendationInfo from './EarthRecommendationInfo'

export default function RecommendationTools({ earth, onModeChange, config }) {
  const [infoOpen, setInfoOpen] = useState(false)
  return <>
    <div className="ball-mode-tools">
      <button type="button" className="ball-mode-button" aria-pressed={earth} title={`切換至${earth ? '天球推薦' : '地球推薦'}`} onClick={() => onModeChange(earth ? 'lab' : 'earth')}>{earth ? '地球推薦' : '天球推薦'}</button>
      <button type="button" className="ball-mode-help" style={{ visibility: earth ? 'visible' : 'hidden' }} tabIndex={earth ? 0 : -1} aria-hidden={!earth} aria-label="地球推薦介紹與投稿規則" onClick={() => setInfoOpen(true)}>?</button>
    </div>
    {earth && <div className="ball-submission-entry">{config.submissionFormUrl ? <a className="ball-submission" href={config.submissionFormUrl} target="_blank" rel="noopener noreferrer">投稿</a> : <button type="button" className="ball-submission" disabled title="投稿表單尚未開放">投稿（未開放）</button>}</div>}
    <EarthRecommendationInfo open={infoOpen} onClose={() => setInfoOpen(false)}/>
  </>
}
