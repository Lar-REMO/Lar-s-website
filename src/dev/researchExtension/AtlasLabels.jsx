import AtlasLabels from '../../edition/AtlasLabels'
// Geometry only. Camera following, selection gates, hover and decoration timing
// are owned by the same production AtlasLabels component.
const naturalPacking={columns:4,minimumSpacingRatio:1}
const humanPacking={columns:4,minimumSpacingRatio:1}
export default function ExtensionLabels(props){
 return <AtlasLabels {...props} packing={props.categories.some(category=>category.id==='ideas')?humanPacking:naturalPacking}/>
}
