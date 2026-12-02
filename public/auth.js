window.SKY31=(()=>{
 const cfg=window.SKY31_CONFIG||{};let db=null,member=null,guardPromise=null;
 try {if(/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(cfg.url)&&!cfg.url.includes('YOUR-PROJECT')&&typeof cfg.key==='string'&&cfg.key.startsWith('sb_publishable_'))db=window.supabase.createClient(cfg.url,cfg.key,{auth:{storageKey:'sky31-cloud-auth-v1'}});}catch(e){console.error(e);}
 function client(){if(!db)throw Error('공용 DB 연결이 필요합니다. config.js의 Project URL과 Publishable key를 설정하세요.');return db;}
 async function unwrap(p){const {data,error}=await p;if(error)throw Error(error.message);return data;}
 async function profile(){const c=client();const {data,error}=await c.auth.getSession();if(error)throw Error(error.message);if(!data.session){member=null;return null;}const u=await unwrap(c.auth.getUser());member=await unwrap(c.from('sky_profiles').select('*').eq('id',u.user.id).maybeSingle());return member;}
 function current(){return member;}
 async function login(email,password){await unwrap(client().auth.signInWithPassword({email,password}));const a=await profile();if(!a||a.status!=='approved'){await client().auth.signOut();member=null;throw Error(a?.status==='disabled'?'사용이 중지된 계정입니다.':'관리자 승인 대기 중입니다.');}return a;}
 async function signup(email,password,name){const r=await unwrap(client().auth.signUp({email,password,options:{data:{name},emailRedirectTo:new URL('./index.html',location.href).href}}));if(r.session)await client().auth.signOut();return r;}
 async function logout(){try{await unwrap(client().auth.signOut());member=null;location.replace('./index.html');}catch(e){alert('로그아웃 실패: '+e.message);}}
 function guard(){if(guardPromise)return guardPromise;document.documentElement.style.visibility='hidden';guardPromise=(async()=>{try{const a=await profile();if(!a||a.status!=='approved'){location.replace('./index.html');return null;}document.documentElement.style.visibility='';return a;}catch(e){console.error(e);location.replace('./index.html?connection=1');return null;}})();return guardPromise;}
 async function check(){const a=await profile();if(!a||a.status!=='approved'){location.replace('./index.html');throw Error('접근 권한이 없습니다.');}return a;}
 async function all(table,columns){const out=[];for(let from=0;;from+=200){const batch=await unwrap(client().from(table).select(columns).order('id').range(from,from+199));out.push(...batch);if(batch.length<200)return out;}}
 async function records(){await check();const [p,l]=await Promise.all([all('sky_projects','id,payload,revision,updated_at'),all('sky_locations','id,name')]);return {projects:p.map(x=>({...x.payload,id:x.id,revision:x.revision,updated_at:x.updated_at})),locations:l};}
 async function rpc(name,args){return unwrap(client().rpc(name,args));}
 async function download(project,f){const data=f.data||(await unwrap(client().from('sky_files').select('data').eq('project_id',project.id).eq('id',f.id).single())).data;const base=data.slice(data.indexOf(',')+1);const bytes=Uint8Array.from(atob(base),x=>x.charCodeAt(0));const url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));const a=document.createElement('a');a.href=url;a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
 return {client,unwrap,profile,current,login,signup,logout,guard,check,records,rpc,all,download};
})();
