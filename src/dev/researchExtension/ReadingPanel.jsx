import {humanSubjects,humanSubjectContent} from '../researchLibrary/subjects'
import NaturalReadingPanel from '../../components/naturalTest/ReadingPanel'
import HumanReadingPanel from '../../components/humanTest/HumanReadingPanel'
import {entryById as humanEntries} from '../../components/humanTest/data'
export default function ReadingPanel(props){
 if(!props.entry)return null
 if(props.entry.world==='human')return <HumanReadingPanel {...props} contentOverride={humanSubjectContent[props.entry.id]} entry={{...props.entry,category:humanEntries[props.entry.id]?.category || 'society'}}>
 {humanSubjects[props.entry.id]?.topics && <nav className="rx-reading-pagination" aria-label="研究主題">{humanSubjects[props.entry.id].topics.map(id=><button key={id} onClick={event=>{const element=event.currentTarget;props.onClose();window.dispatchEvent(new CustomEvent('research-open-topic',{detail:{id,element}}))}}><small>RESEARCH TOPIC ↗</small><span>{humanSubjects[id].chineseName}</span></button>)}</nav>}
 </HumanReadingPanel>
 return <NaturalReadingPanel {...props}/>
}
