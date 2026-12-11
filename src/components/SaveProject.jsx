import React,{useState} from 'react'
import {Link} from 'gatsby'
import useWorkspace from '../hooks/useWorkspace'
export default function SaveProject({id,name}){
 const {data,ready,warning,dispatch}=useWorkspace(),[error,setError]=useState('')
 const saved=Object.hasOwn(data.projects,id)
 return <div className="save-project">{saved?<Link className="journey-button secondary" to="/workspace/">Saved · Open workspace →</Link>:<button className="journey-button secondary" type="button" disabled={!ready} onClick={()=>{const result=dispatch({type:'save',id,name});setError(result.error||'')}}>Save project</button>}{(error||warning)&&<small role="status">{error||warning}</small>}</div>
}
