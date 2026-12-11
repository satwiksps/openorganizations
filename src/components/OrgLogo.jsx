import React, { useEffect, useRef, useState } from 'react'
import { usableLogo, wordmark } from '../lib/logo.mjs'
export default function OrgLogo({organization,detail=false}) {
  const src=usableLogo(organization)
  const [loaded,setLoaded]=useState(false),[failed,setFailed]=useState(false)
  const imageRef=useRef(null)
  useEffect(()=>{
    const image=imageRef.current
    // A local image can finish before React hydrates, so its load event may be missed.
    setLoaded(Boolean(image?.complete && image.naturalWidth>0))
    setFailed(Boolean(src && image?.complete && !image.naturalWidth))
  },[src])
  const fallback=wordmark(organization.name)
  return <span className={`org-logo ${detail?'org-logo-detail':''} ${organization.logoKind==='Website icon'?'org-logo-icon':''}`}>
    {(!loaded||failed||!src)&&<span className="logo-fallback" style={{color:fallback.color,fontSize:`${fallback.fontSize}px`}} aria-label={`${organization.name} wordmark`}>{fallback.word}</span>}
    {src&&!failed&&<img ref={imageRef} key={src} src={src} alt="" width={detail?100:160} height={detail?100:72} loading={detail?'eager':'lazy'} decoding="async" style={{opacity:loaded?1:0}} onLoad={()=>setLoaded(true)} onError={()=>setFailed(true)}/>}
  </span>
}
