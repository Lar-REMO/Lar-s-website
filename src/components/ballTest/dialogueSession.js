export function createDialogueSession() {
  return {kind:'opening',workId:null,line:0,revision:0,done:false,chatIndex:null,nextChatIndex:0}
}
export function dialogueSessionReducer(state,event) {
  if(event.type==='work')return {kind:'work',workId:event.workId,line:0,revision:state.revision+1,done:false,chatIndex:null,nextChatIndex:state.nextChatIndex}
  if(event.type==='chat') {
    if(!event.length)return state
    const chatIndex=state.nextChatIndex%event.length
    return {kind:'chat',workId:null,line:0,revision:state.revision+1,done:false,chatIndex,nextChatIndex:(chatIndex+1)%event.length}
  }
  if(event.type==='clear')return {kind:null,workId:null,line:0,revision:state.revision+1,done:true,chatIndex:null,nextChatIndex:state.nextChatIndex}
  if(event.type==='advance') {
    if(state.done)return state
    if(state.line+1<event.length)return {...state,line:state.line+1}
    return {...state,done:true,revision:state.revision+1}
  }
  throw new Error(`Unknown dialogue action: ${event.type}`)
}
export function sessionDialogue(session,opening,works,chats=[]) {
  if(session.kind==='opening')return opening
  if(session.kind==='work')return works[session.workId]?.dialogue??[]
  if(session.kind==='chat')return chats[session.chatIndex]??[]
  return []
}
