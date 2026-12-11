import {useEffect,useRef,useState} from 'react'
export default function useGitHub(key){
 const [state,setState]=useState({status:'idle'}),controller=useRef(null),serial=useRef(0)
 useEffect(()=>{serial.current++;controller.current?.abort();setState({status:'idle'});return()=>{serial.current++;controller.current?.abort()}},[key])
 async function run(task){controller.current?.abort();const c=new AbortController();controller.current=c;const id=++serial.current;setState({status:'loading'});try{const data=await task(c.signal);if(id===serial.current&&!c.signal.aborted)setState({status:'ready',data})}catch(e){if(id===serial.current&&!c.signal.aborted)setState({status:'error',message:e.message})}}
 return {state,run}
}
