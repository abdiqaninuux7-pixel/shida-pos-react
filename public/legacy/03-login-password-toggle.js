/* SHIDA legacy runtime: shida-login-password-toggle (original line 6293). */
document.addEventListener('DOMContentLoaded', function(){
  const toggle=document.getElementById('rg-toggle-password');
  const field=document.getElementById('login-pass');
  if(toggle && field){toggle.addEventListener('click',function(){const show=field.type==='password';field.type=show?'text':'password';toggle.setAttribute('aria-label',show?'Hide password':'Show password');toggle.title=show?'Hide password':'Show password';const icon=toggle.querySelector('i');if(icon)icon.className=show?'fa-regular fa-eye-slash':'fa-regular fa-eye';});}
});
