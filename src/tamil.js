/* ---------- English letters to Tamil, by sound ---------- */
const WORDS={vanakkam:'வணக்கம்',nandri:'நன்றி',nanri:'நன்றி',tamil:'தமிழ்',tamizh:'தமிழ்',thamizh:'தமிழ்',thamil:'தமிழ்',tamilnadu:'தமிழ்நாடு',tamizhnadu:'தமிழ்நாடு',nadu:'நாடு',vaazhga:'வாழ்க',vazhga:'வாழ்க',valga:'வாழ்க',vaalga:'வாழ்க',
chola:'சோழ',chozha:'சோழ',cholan:'சோழன்',chozhan:'சோழன்',cholar:'சோழர்',chozhar:'சோழர்',chera:'சேர',cheran:'சேரன்',cheras:'சேரர்',pandya:'பாண்டிய',pandiya:'பாண்டிய',pandian:'பாண்டியன்',pandiyan:'பாண்டியன்',pallava:'பல்லவ',pallavan:'பல்லவன்',
raja:'ராஜா',rajaraja:'ராஜராஜ',rajarajan:'ராஜராஜன்',rajendra:'ராஜேந்திர',rajendran:'ராஜேந்திரன்',kundavai:'குந்தவை',aditha:'ஆதித்த',karikalan:'கரிகாலன்',arulmozhi:'அருள்மொழி',arulmozhivarman:'அருள்மொழிவர்மன்',ponniyin:'பொன்னியின்',selvan:'செல்வன்',
thanjavur:'தஞ்சாவூர்',tanjavur:'தஞ்சாவூர்',tanjore:'தஞ்சாவூர்',thanjai:'தஞ்சை',madurai:'மதுரை',chennai:'சென்னை',kanchipuram:'காஞ்சிபுரம்',kumbakonam:'கும்பகோணம்',trichy:'திருச்சி',tiruchi:'திருச்சி',coimbatore:'கோயம்புத்தூர்',kovai:'கோவை',salem:'சேலம்',tirunelveli:'திருநெல்வேலி',india:'இந்தியா',kaveri:'காவேரி',cauvery:'காவேரி',
kovil:'கோவில்',koil:'கோயில்',koyil:'கோயில்',kalvettu:'கல்வெட்டு',kalvetu:'கல்வெட்டு',peruvudaiyar:'பெருவுடையார்',brihadeeswarar:'பிரகதீஸ்வரர்',shiva:'சிவ',siva:'சிவ',sivan:'சிவன்',shivan:'சிவன்',murugan:'முருகன்',vinayagar:'விநாயகர்',ganesh:'கணேஷ்',om:'ஓம்',namah:'நம',namashivaya:'நமசிவாய',namasivaya:'நமசிவாய',sri:'ஸ்ரீ',shri:'ஸ்ரீ',shree:'ஸ்ரீ',sriram:'ஸ்ரீராம்',srirangam:'ஸ்ரீரங்கம்',srinivasan:'ஸ்ரீநிவாசன்',lakshmi:'லக்ஷ்மி',
amma:'அம்மா',appa:'அப்பா',anna:'அண்ணா',akka:'அக்கா',thambi:'தம்பி',tambi:'தம்பி',thangai:'தங்கை',thatha:'தாத்தா',paatti:'பாட்டி',patti:'பாட்டி',naan:'நான்',nan:'நான்',nee:'நீ',neenga:'நீங்க',enga:'எங்க',en:'என்',un:'உன்',anbu:'அன்பு',kadhal:'காதல்',kaadhal:'காதல்',vetri:'வெற்றி',veeram:'வீரம்',aram:'அறம்',arasan:'அரசன்',mozhi:'மொழி',vaanam:'வானம்',nila:'நிலா',kadal:'கடல்',malai:'மலை',veedu:'வீடு',nanban:'நண்பன்',pongal:'பொங்கல்',deepavali:'தீபாவளி',diwali:'தீபாவளி',nalvazhthukkal:'நல்வாழ்த்துக்கள்',vazhthukkal:'வாழ்த்துக்கள்',vaazhthukkal:'வாழ்த்துக்கள்',iniya:'இனிய',puthandu:'புத்தாண்டு',
thirukkural:'திருக்குறள்',thiruvalluvar:'திருவள்ளுவர்',maha:'மகா',maran:'மாறன்',kumar:'குமார்',ram:'ராம்',rama:'ராமா',raman:'ராமன்',krishna:'கிருஷ்ணா',krishnan:'கிருஷ்ணன்',priya:'பிரியா',divya:'திவ்யா',lakshman:'லக்ஷ்மன்',suresh:'சுரேஷ்',ramesh:'ரமேஷ்',mahesh:'மகேஷ்',karthik:'கார்த்திக்',arun:'அருண்',vijay:'விஜய்',ajith:'அஜித்',surya:'சூர்யா',kavitha:'கவிதா',meena:'மீனா',meenakshi:'மீனாட்சி',saravanan:'சரவணன்',senthil:'செந்தில்',sethuraman:'சேதுராமன்',balaji:'பாலாஜி',ganesan:'கணேசன்',selvi:'செல்வி',devi:'தேவி',anand:'ஆனந்த்',arjun:'அர்ஜுன்'};
const VW={aa:['ஆ','ா'],A:['ஆ','ா'],ai:['ஐ','ை'],au:['ஔ','ௌ'],ae:['ஏ','ே'],ee:['ஈ','ீ'],ii:['ஈ','ீ'],I:['ஈ','ீ'],oo:['ஊ','ூ'],uu:['ஊ','ூ'],U:['ஊ','ூ'],E:['ஏ','ே'],O:['ஓ','ோ'],oa:['ஓ','ோ'],a:['அ',''],i:['இ','ி'],u:['உ','ு'],e:['எ','ெ'],o:['ஒ','ொ']};
const CN={ksh:'க்ஷ',nth:'ந்த',ndh:'ந்த',ndr:'ன்ற',ntr:'ன்ற',ngk:'ங்க',ngg:'ங்க',nch:'ஞ்ச',cch:'ச்ச',tch:'ச்ச',tth:'த்த',ddh:'த்த',ng:'ங்க',nj:'ஞ்ச',ny:'ஞ',nd:'ண்ட',nt:'ண்ட',tr:'ற்ற',rr:'ற்ற',dr:'த்ர',zh:'ழ',sh:'ஷ',th:'த',dh:'த',ch:'ச',kh:'க',gh:'க',bh:'ப',ph:'ஃப',
 k:'க',g:'க',c:'க',q:'க',x:'க்ஸ',j:'ஜ',t:'ட',d:'ட',T:'ட',D:'ட',n:'ன',N:'ண',p:'ப',b:'ப',f:'ஃப',m:'ம',y:'ய',r:'ர',R:'ற',l:'ல',L:'ள',v:'வ',w:'வ',z:'ழ',Z:'ழ',s:'ச',S:'ஸ',h:'ஹ',H:'ஹ',Sh:'ஷ'};
export function toTamil(raw){const key=raw.toLowerCase();if(Object.hasOwn(WORDS,key))return WORDS[key];
 let w=raw;if(w.length>1&&w===w.toUpperCase())w=key;else if(/^[A-Z][a-z]/.test(w)&&!/^[NLRS]/.test(w)||/^[A-Z][a-z]+$/.test(w))w=w[0].toLowerCase()+w.slice(1);
 let o='',i=0,bare=false,lastV='';const has=(m,n)=>{const s=w.substr(i,n);return s.length===n&&Object.hasOwn(m,s)?s:0};
 while(i<w.length){const v=has(VW,2)||has(VW,1);
  if(v){if(bare)o+=VW[v][1];else o+=lastV?(/[uUoO]/.test(lastV)?'வ':'ய')+VW[v][1]:VW[v][0];bare=false;lastV=v;i+=v.length;continue}
  let c=has(CN,3)||has(CN,2)||has(CN,1);if(!c){o+=w[i++];continue}
  if(i===0&&c==='tr')c='t';if(i===0&&c==='dr')c='d';
  const nx=w[i+c.length]||'',vow=/[aeiouAEIOU]/.test(nx);let t=CN[c];
  if(c==='n'&&i===0)t='ந';
  if(c==='s'&&!(vow&&(i===0||lastV&&!bare)))t='ஸ';
  if(c==='ng'&&!nx)t='ங';
  if(bare)o+='\u0bcd';o+=t;bare=true;i+=c.length}
 return bare?o+'\u0bcd':o}
export const allToTamil = s=>s.replace(/[A-Za-z]+/g, toTamil);
