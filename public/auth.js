/* Browser-only prototype. Not server-side authentication. */
window.SKY31 = (() => {
  const accountKey='conv-v3-accounts', sessionKey='conv-v3-auth';
  const accounts=()=>{try {const raw=localStorage.getItem(accountKey); if(raw===null)return [];const a=JSON.parse(raw);if(!Array.isArray(a))throw Error();return a;}catch{throw Error('계정 저장소를 읽을 수 없습니다. 브라우저 설정 또는 기존 데이터를 확인하세요.');}};
  const current=()=>{try{const id=sessionStorage.getItem(sessionKey);return accounts().find(a=>a.id===id&&a.approved!==false)||null;}catch{return null;}};
  const save=a=>localStorage.setItem(accountKey,JSON.stringify(a));
  const login=(id,pw)=>{const a=accounts().find(x=>x.id===id&&x.pw===pw);if(!a)throw Error('아이디 또는 비밀번호가 올바르지 않습니다.');if(a.approved===false)throw Error('관리자 승인 대기 중입니다.');sessionStorage.setItem(sessionKey,a.id);};
  const logout=()=>{sessionStorage.removeItem(sessionKey);location.replace('./index.html');};
  const guard=()=>{const check=()=>{if(!current()){document.documentElement.style.visibility='hidden';location.replace('./index.html');return false;}return true;}; if(!check())return false;addEventListener('pageshow',check);addEventListener('storage',e=>{if(e.key===accountKey||e.key===null)check();});return true;};
  return {accounts,current,save,login,logout,guard};
})();
