(()=>{
'use strict';
/* ================= EDIT THESE ================= */
const SUPABASE_URL='YOUR_SUPABASE_URL';            // like https://abcdxyz.supabase.co
const SUPABASE_ANON_KEY='YOUR_SUPABASE_ANON_KEY';  // the public "anon" key (safe to put here)
// true = needs login, false = free for everyone
const LOCK={layers:true,removeBg:true,pdf:true};
/* ============================================== */

const NAMES={layers:'more than one photo layer',removeBg:'background removal',pdf:'PDF download'};
const $=id=>document.getElementById(id);
const enabled=!/^YOUR_/.test(SUPABASE_URL)&&!/^YOUR_/.test(SUPABASE_ANON_KEY)&&!!window.supabase;
let ready=false;
const Auth=window.Auth={enabled,user:null,locked:f=>enabled&&ready&&!Auth.user&&!!LOCK[f],open(){}};
if(!enabled){if(!/^YOUR_/.test(SUPABASE_URL)&&!window.supabase)console.warn('Login is off: the Supabase script did not load.');return}

const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
const dlg=$('authdlg'),form=$('authform'),msg=$('amsg');
let mode='in';
const T={in:['Log in','Log in'],up:['Create account','Sign up'],forgot:['Reset password','Send reset link'],newpass:['Choose a new password','Save password']};
const SW={in:'Create an account',up:'I already have an account',forgot:'Back to log in'};
const note=t=>msg.textContent=t;

function setMode(m,why){
  mode=m;$('authtitle').textContent=T[m][0];$('asubmit').textContent=T[m][1];
  $('aemail').hidden=m==='newpass';$('apass').hidden=m==='forgot';
  $('aemail').required=m!=='newpass';$('apass').required=m!=='forgot';
  $('apass').minLength=m==='up'||m==='newpass'?6:0;
  $('apass').autocomplete=m==='in'?'current-password':'new-password';
  $('apass').placeholder=m==='in'?'Password':'Password (6+ characters)';
  const social=m==='in'||m==='up';$('google').hidden=!social;$('aor').hidden=!social;
  $('aswitch').hidden=m==='newpass';$('aswitch').textContent=SW[m]||'';
  $('aforgot').hidden=m!=='in';
  $('authwhy').textContent=why||'';note('');
}
function open(f){
  setMode('in',f&&NAMES[f]?`Log in or create a free account to use ${NAMES[f]}.`:'');
  if(!dlg.open)dlg.showModal();
}
Auth.open=open;

function busy(b){for(const id of ['asubmit','google','aswitch','aforgot'])$(id).disabled=b}
form.onsubmit=async e=>{
  e.preventDefault();const email=$('aemail').value.trim(),pw=$('apass').value;busy(true);note('');
  try{
    if(mode==='in'){const{error}=await sb.auth.signInWithPassword({email,password:pw});if(error)throw error;dlg.close()}
    else if(mode==='up'){
      const{data,error}=await sb.auth.signUp({email,password:pw,options:{emailRedirectTo:location.origin}});if(error)throw error;
      if(data.user&&data.user.identities&&!data.user.identities.length)throw new Error('This email already has an account. Try logging in.');
      if(data.session)dlg.close();else note('Account created. Check your email and click the confirmation link, then log in.');
    }
    else if(mode==='forgot'){const{error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin});if(error)throw error;note('If that email has an account, a reset link is on its way.')}
    else{const{error}=await sb.auth.updateUser({password:pw});if(error)throw error;dlg.close()}
  }catch(err){note(err&&err.message?err.message:'Something went wrong. Please try again.')}
  finally{busy(false)}
};
$('google').onclick=async()=>{
  busy(true);note('');
  const{error}=await sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin}});
  if(error){note(error.message);busy(false)}
};
$('aswitch').onclick=()=>setMode(mode==='in'?'up':'in',$('authwhy').textContent);
$('aforgot').onclick=()=>setMode('forgot',$('authwhy').textContent);
$('aclose').onclick=()=>dlg.close();
$('login').onclick=()=>open();
$('logout').onclick=()=>sb.auth.signOut();

function set(session){
  Auth.user=session&&session.user||null;const u=Auth.user;
  $('acct').hidden=false;$('login').hidden=!!u;$('logout').hidden=!u;$('who').hidden=!u;$('who').textContent=u?(u.email||'Signed in'):'';
  document.body.classList.toggle('guest',!u);
}
sb.auth.onAuthStateChange((ev,session)=>{
  ready=true;set(session);
  if(ev==='PASSWORD_RECOVERY'){setMode('newpass','');if(!dlg.open)dlg.showModal()}
});
sb.auth.getSession().then(({data})=>{ready=true;set(data.session)}).catch(()=>{ready=true;set(null)});
})();
