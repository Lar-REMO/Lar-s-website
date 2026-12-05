// Additional subjects reuse the existing atlas cards and article reader.
export const humanSubjects = {
 sociology: {id:'sociology',title:'SOCIOLOGY',chineseName:'社會學',description:'社會議題',type:'article',content:'sociology'},
 'social-issues': {id:'social-issues',title:'SOCIAL ISSUES',chineseName:'社會議題',description:'SDGs 與永續發展 · 社會議題遊戲',type:'article',content:'social-issues'},
}
export const humanSubjectContent = Object.fromEntries(Object.values(humanSubjects).map(subject=>[subject.id,{
 id:subject.id,chineseName:subject.chineseName,title:subject.title,paragraphs:[],sections:[],sources:[],
}]))
