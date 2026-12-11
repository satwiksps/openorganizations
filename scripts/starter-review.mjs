import {createHash} from 'node:crypto'
export function kitContentHash(project){
 const {review,sources,codeAreasCheckedAt,...content}=project
 return createHash('sha256').update(JSON.stringify(content)).digest('hex')
}
export function validateReview(project){
 const r=project.review
 if(r.status==='editorial')return
 if(r.status!=='maintainer-reviewed'||!r.reviewer||!r.verifiedBy||!/^\d{4}-\d{2}-\d{2}$/.test(r.reviewedAt))throw new Error(`${project.id}: incomplete review identity/date`)
 for(const url of [r.identityEvidence,r.approvalUrl,r.verificationUrl]){let u;try{u=new URL(url)}catch{}if(!u||u.protocol!=='https:'||u.username||u.password)throw new Error(`${project.id}: review requires public identity, approval, and verification evidence`)}
 if(r.contentHash!==kitContentHash(project))throw new Error(`${project.id}: kit changed after review; obtain a new review or reset status to editorial`)
}
