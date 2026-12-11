import {readFile,writeFile} from 'node:fs/promises'
const file='data/starter-kits.json',data=JSON.parse(await readFile(file,'utf8'))
const links={
 networkx:['https://networkx.org/documentation/stable/developer/contribute.html','https://networkx.org/documentation/stable/developer/contribute.html#testing'],
 sympy:['https://docs.sympy.org/latest/contributing/new-contributors-guide/dev-setup.html','https://docs.sympy.org/latest/modules/testing/index.html'],
 matplotlib:['https://matplotlib.org/stable/devel/development_setup.html','https://matplotlib.org/stable/devel/testing.html'],
 pandas:['https://pandas.pydata.org/docs/development/contributing_environment.html','https://pandas.pydata.org/docs/development/contributing.html'],
 jupyterhub:['https://jupyterhub.readthedocs.io/en/stable/contributing/setup.html','https://jupyterhub.readthedocs.io/en/stable/contributing/tests.html'],
 bokeh:['https://docs.bokeh.org/en/latest/docs/dev_guide/setup.html','https://docs.bokeh.org/en/latest/docs/dev_guide.html'],
 'scikit-learn':['https://scikit-learn.org/stable/developers/development_setup.html','https://scikit-learn.org/stable/developers/contributing.html'],
}
for(const p of data.projects){
 if(p.id==='godot'){p.guide='https://contributing.godotengine.org/en/latest/';p.setup.forEach(s=>s.url=p.guide)}
 if(p.id==='etcd'){p.platforms=['Linux'];p.platformNote='The current contributor guide supports linux-amd64 for its development environment, with manual or devcontainer setup. Other environments are not claimed as supported here.'}
 if(p.id==='jupyterlab'){p.platforms=['Linux','macOS','Windows / WSL'];p.platformNote='The local development guide assumes GNU/Linux, macOS, or Windows Subsystem for Linux. It also provides separate Windows advice; check the current guide before choosing native Windows.'}
 for(const [i,url] of (links[p.id]||[]).entries()){
  const r=await fetch(url,{signal:AbortSignal.timeout(15000)});if(!r.ok)throw new Error(`${p.id}: ${url} ${r.status}`)
  p.setup[i===0?1:2].url=url;p.sources.push({label:i===0?'Development environment':'Testing / workflow',url,checkedAt:new Date().toISOString().slice(0,10)})
 }
 try{
  const r=await fetch(`https://api.github.com/repos/${p.repository}/git/trees/HEAD?recursive=1`,{signal:AbortSignal.timeout(20000)})
  if(!r.ok)throw new Error(`HTTP ${r.status}`);const tree=await r.json();if(tree.truncated)throw new Error('Incomplete tree')
  const paths=new Set(tree.tree.map(t=>t.path));p.codeAreas=p.codeAreas.filter(a=>paths.has(a.path));p.codeAreasCheckedAt=new Date().toISOString().slice(0,10)
  console.log(`${p.id}: ${p.codeAreas.length} code areas checked`)
 }catch(e){console.warn(`${p.id}: tree check unavailable: ${e.message}`)}
}
await writeFile(file,JSON.stringify(data,null,2)+'\n')
