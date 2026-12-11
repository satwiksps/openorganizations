import {useSyncExternalStore} from 'react'
import {EMPTY_WORKSPACE,STORAGE_KEY,normalizeWorkspace,updateWorkspace} from '../lib/journey.mjs'
const empty={data:EMPTY_WORKSPACE,ready:false,warning:''}
let snapshot=empty, initialized=false
const listeners=new Set()
function publish(next){snapshot=next;listeners.forEach(fn=>fn())}
function read(){
  try {const raw=window.localStorage.getItem(STORAGE_KEY);publish({data:raw?normalizeWorkspace(JSON.parse(raw)):EMPTY_WORKSPACE,ready:true,warning:''})}
  catch {publish({data:snapshot.data,ready:true,warning:'Saved data could not be read. Your changes will stay in this tab until you explicitly enable saving or export a backup.'})}
}
function subscribe(fn){
  listeners.add(fn)
  if(!initialized && typeof window!=='undefined') {initialized=true;read();window.addEventListener('storage',e=>{if(e.key===STORAGE_KEY||e.key===null)read()})}
  return ()=>listeners.delete(fn)
}
export function dispatchWorkspace(action){
  try {
    const data=updateWorkspace(snapshot.data,action)
    let warning=snapshot.warning
    if(!warning || action.type==='replace') {
      try {window.localStorage.setItem(STORAGE_KEY,JSON.stringify(data));warning=''}
      catch {warning='Browser storage is unavailable or full. Changes are only kept in this tab; export a backup before leaving.'}
    }
    publish({data,ready:true,warning});return {ok:true,warning,data}
  } catch(error){return {ok:false,error:error.message}}
}
export default function useWorkspace(){return {...useSyncExternalStore(subscribe,()=>snapshot,()=>empty),dispatch:dispatchWorkspace}}
