import test from 'node:test'
import assert from 'node:assert/strict'
import {kitContentHash,validateReview} from './starter-review.mjs'
test('maintainer approval is bound to kit content and requires public evidence',()=>{
 const p={id:'demo',summary:'A project',sources:[],review:{status:'editorial'}}
 assert.doesNotThrow(()=>validateReview(p))
 p.review={status:'maintainer-reviewed',reviewer:'owner',verifiedBy:'directory reviewer',reviewedAt:'2026-11-14',identityEvidence:'https://example.org/team',approvalUrl:'https://example.org/review',verificationUrl:'https://example.org/verification',contentHash:kitContentHash(p)}
 assert.doesNotThrow(()=>validateReview(p));p.summary='Different content';assert.throws(()=>validateReview(p),/changed after review/)
 p.review.contentHash=kitContentHash(p);delete p.review.identityEvidence;assert.throws(()=>validateReview(p),/public identity/)
})
