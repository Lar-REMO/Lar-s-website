// Additional subjects reuse the existing atlas cards and article reader.
export const humanSubjects = {
 sociology: {id:'sociology',title:'INTRODUCTION TO SOCIOLOGY',chineseName:'社會學導論',description:'研究筆記整理中',type:'article',content:'sociology'},
 'social-issues': {id:'social-issues',title:'SOCIAL ISSUES',chineseName:'社會議題',description:'SDGs 與永續發展 · 社會議題遊戲',type:'article',content:'social-issues'},
}
export const humanSubjectContent = Object.fromEntries(Object.values(humanSubjects).map(subject=>[subject.id,{
 id:subject.id,chineseName:subject.chineseName,title:subject.title,paragraphs:[subject.id==='social-issues'?'導讀整理中。請回到研究圖，選擇章節閱讀研究對話。':'研究室正在整理這份筆記。'],sections:[],sources:[],
}]))
