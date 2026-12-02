import * as cheerio from 'cheerio';
import {createHash} from 'node:crypto';
const queries=['MICE 산업','마이스 산업','컨벤션센터','국제회의 유치','기업행사','호텔 연회','전시컨벤션','PCO 국제회의','SKY31 컨벤션','스카이31','코엑스 전시','킨텍스 전시','벡스코 컨벤션','송도컨벤시아','수원컨벤션센터','MICE 지원사업','인센티브 관광'];
const clean=x=>cheerio.load(String(x??''),{},false).text().replace(/\s+/g,' ').trim();
const norm=x=>clean(x).normalize('NFKC').replace(/[^\p{L}\p{N}]/gu,'').toLowerCase();
export async function collectNaver(old, now, pagePublished){
 const name='네이버 뉴스', prev=old.sources.find(x=>x.name===name)||{};
 const saved=old.items.filter(x=>x.sourceType===name && now-x.naverTime*1000<=30*86400000);
 const id=process.env.NAVER_CLIENT_ID, secret=process.env.NAVER_CLIENT_SECRET;
 const status=(ok,status,count)=>({name,ok,status,count,lastAttempt:now.toISOString(),lastSuccess:ok?now.toISOString():prev.lastSuccess||'없음'});
 if(!id||!secret)return {rows:[],status:status(false,'인증키 미입력',0)};
 if(process.env.NAVER_PUBLIC_ALLOWED!=='true')return {rows:[],status:status(false,'공개 이용 허용 확인 필요',0)};
 const candidates=new Map();let failures=0,excluded=0;
 for(const query of queries){let success=false;for(let attempt=0;attempt<2&&!success;attempt++){try{
 const u=new URL('https://naverapihub.apigw.ntruss.com/search/v1/news');u.search=new URLSearchParams({query,display:'30',sort:'date',format:'json'});
 const res=await fetch(u,{headers:{'X-NCP-APIGW-API-KEY-ID':id,'X-NCP-APIGW-API-KEY':secret},signal:AbortSignal.timeout(10000),redirect:'error'});if(!res.ok)throw Error('API');const j=await res.json();if(!Array.isArray(j.items))throw Error('API');
 for(const e of j.items){const title=clean(e.title),t=Date.parse(e.pubDate);if(!title||!Number.isFinite(t)||t>+now+3600000||+now-t>30*86400000)continue;if(!/\bMICE\b|마이스|컨벤션|국제회의|기업\s*행사|기업회의|호텔\s*연회|전시회|전시장|박람회|인센티브 관광|SKY31|스카이31|코엑스|킨텍스|벡스코/i.test(title+' '+clean(e.description)))continue;let url;try{url=new URL(e.originallink)}catch{continue}if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.port||url.pathname==='/'||/naver\.com$|google\.com$/.test(url.hostname)||/search|(?:^|\/)list(?:[./]|$)/i.test(url.pathname))continue;url.hash='';for(const k of [...url.searchParams.keys()])if(/^utm_|^fbclid$|^gclid$/i.test(k))url.searchParams.delete(k);candidates.set(url.href,{title,url:url.href,t});}success=true;
 }catch{}}if(!success)failures++;}
 // Public publisher URLs are not fetched by the runner: arbitrary API-provided hosts could expose internal services. Original link is API-supplied, not independently verified.
 const rows=[...candidates.values()].map(({title,url,t})=>({id:parseInt(createHash('sha256').update(url).digest('hex').slice(0,12),16),title,url,source:new URL(url).hostname,sourceType:name,category:'뉴스',subTag:/SKY31|스카이31/i.test(title)?'SKY31':/코엑스|킨텍스|벡스코|컨벤션센터|송도컨벤시아/.test(title)?'경쟁사·베뉴':'산업뉴스',summary:'',keyPoints:[],date:'미확인',dateBasis:'원문 게시일 미확인',timestamp:0,naverTime:t/1000,deadline:null}));
 const merged=[...new Map([...saved,...rows].map(r=>[r.url,r])).values()];return {rows:merged,status:status(!failures,failures?`검색어 ${failures}개 실패 · 이전 자료 유지`:'API 수집 성공',rows.length)};
}
