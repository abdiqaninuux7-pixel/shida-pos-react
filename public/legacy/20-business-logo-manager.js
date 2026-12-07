/* SHIDA legacy runtime: shida-business-logo-manager (original line 10626). */
(function(){
  'use strict';
  const BUCKET = 'brand-assets';
  const CACHE_PREFIX = 'shida_brand_logo_v1:';
  const LAST_BUSINESS_KEY = 'shida_brand_last_business_v1';
  let uploadBusy = false;

  function toast(message, type='info'){
    if (typeof window.showToast === 'function') window.showToast(message, type);
    else if (typeof window.notify === 'function') window.notify(message, type);
    else console.log('[SHIDA logo]', message);
  }
  const client = () => window.supabaseClient || (typeof supabaseClient !== 'undefined' ? supabaseClient : null);
  function businessId(){
    return window.currentUser?.business_id || window.currentUser?.businessId || null;
  }
  function role(){
    return String(window.currentUser?.role || '').toLowerCase();
  }
  function canManageLogo(){
    return ['superadmin','admin'].includes(role()) || window.currentUser?.is_platform_admin === true;
  }
  function publicUrl(path){
    if(!path || !client()) return '';
    const {data} = client().storage.from(BUCKET).getPublicUrl(path);
    return data?.publicUrl || '';
  }
  function applyLogo(path){
    const url = publicUrl(path);
    document.querySelectorAll('[data-shida-logo]').forEach(img=>{
      const fallback = img.parentElement?.querySelector('[data-shida-logo-fallback]');
      if(url){
        if(img.getAttribute('src') !== url) img.src = url;
        img.classList.remove('hidden');
        if(fallback) fallback.classList.add('hidden');
      }else{
        img.removeAttribute('src');
        img.classList.add('hidden');
        if(fallback) fallback.classList.remove('hidden');
      }
    });
    window.shidaCurrentLogoPath = path || null;
  }
  function cacheLogo(bid, path){
    try{
      if(path) localStorage.setItem(CACHE_PREFIX+bid, JSON.stringify({path, cachedAt:Date.now()}));
      else localStorage.removeItem(CACHE_PREFIX+bid);
      localStorage.setItem(LAST_BUSINESS_KEY,bid);
    }catch(_){}
  }
  function readCachedLogo(bid){
    try{
      const value=JSON.parse(localStorage.getItem(CACHE_PREFIX+bid)||'null');
      return value?.path || null;
    }catch(_){return null;}
  }
  // Paint a previously cached URL immediately on this device; refresh the tiny metadata row after login.
  try{
    const lastBid=localStorage.getItem(LAST_BUSINESS_KEY);
    const cached=lastBid && readCachedLogo(lastBid);
    if(cached) applyLogo(cached);
  }catch(_){}

  window.loadShidaBusinessLogo = async function(){
    const bid=businessId();
    if(!bid || !client()) return;
    const cached=readCachedLogo(bid);
    if(cached) applyLogo(cached);
    try{
      const {data,error}=await client()
        .from('business_branding')
        .select('logo_path')
        .eq('business_id',bid)
        .maybeSingle();
      if(error) throw error;
      const path=data?.logo_path || null;
      cacheLogo(bid,path);
      applyLogo(path);
    }catch(err){
      console.warn('SHIDA brand logo metadata could not be refreshed:',err?.message||err);
      if(!cached) applyLogo(null);
    }
  };

  function canvasBlob(canvas,quality){
    return new Promise((resolve,reject)=>{
      canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Image compression failed.')), 'image/webp', quality);
    });
  }
  async function compressLogo(file){
    if(!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Dooro sawir PNG, JPG ama WEBP ah.');
    if(file.size>8*1024*1024) throw new Error('Sawirka logo-gu waa inuu ka yaraadaa 8 MB.');
    const bitmap=await createImageBitmap(file);
    try{
      for(const edge of [512,384,320]){
        const scale=Math.min(1,edge/Math.max(bitmap.width,bitmap.height));
        const width=Math.max(1,Math.round(bitmap.width*scale));
        const height=Math.max(1,Math.round(bitmap.height*scale));
        const canvas=document.createElement('canvas');
        canvas.width=width; canvas.height=height;
        const ctx=canvas.getContext('2d',{alpha:true});
        ctx.clearRect(0,0,width,height);
        ctx.drawImage(bitmap,0,0,width,height);
        for(const quality of [0.82,0.74,0.66,0.58]){
          const blob=await canvasBlob(canvas,quality);
          if(blob.size<=245760) return blob;
        }
      }
    }finally{bitmap.close?.();}
    throw new Error('Logo-ga lama yareyn karin 240 KB. Isku day sawir kale.');
  }

  window.openShidaLogoPicker=function(){
    if(!window.currentUser?.id) return toast('Marka hore login samee, kadib logo-ga beddel.','warning');
    if(!canManageLogo()) return toast('Admin ama Super Admin keliya ayaa beddeli kara logo-ga.','warning');
    document.getElementById('shida-brand-logo-input')?.click();
  };

  async function uploadLogo(file){
    if(uploadBusy) return;
    const bid=businessId();
    if(!bid || !window.currentUser?.id) throw new Error('Business/login information is missing.');
    if(!canManageLogo()) throw new Error('Admin ama Super Admin keliya ayaa beddeli kara logo-ga.');
    uploadBusy=true;
    try{
      toast('Logo-ga waa la yareynayaa…','info');
      const blob=await compressLogo(file);
      const path=`${bid}/logo-${Date.now()}-${Math.random().toString(36).slice(2,8)}.webp`;
      const {error:uploadError}=await client().storage.from(BUCKET).upload(path,blob,{
        cacheControl:'31536000', contentType:'image/webp', upsert:false
      });
      if(uploadError) throw uploadError;
      const {error:saveError}=await client().from('business_branding').upsert({
        business_id:bid, logo_path:path, logo_updated_at:new Date().toISOString(),
        updated_by:window.currentUser.id, updated_at:new Date().toISOString()
      },{onConflict:'business_id'});
      if(saveError){
        await client().storage.from(BUCKET).remove([path]).catch(()=>{});
        throw saveError;
      }
      const oldPath=window.shidaCurrentLogoPath;
      cacheLogo(bid,path);
      applyLogo(path);
      toast('Logo-ga SHIDA si guul leh ayaa loo beddelay.','success');
      // Remove the previous version only after the new logo is saved successfully.
      if(oldPath && oldPath!==path && oldPath.startsWith(bid+'/')){
        client().storage.from(BUCKET).remove([oldPath]).then(({error})=>{
          if(error) console.warn('Old SHIDA logo cleanup skipped:',error.message);
        });
      }
    }finally{uploadBusy=false;}
  }

  document.addEventListener('click',function(event){
    const trigger=event.target.closest('[data-shida-logo-trigger]');
    if(!trigger) return;
    event.preventDefault();
    event.stopPropagation();
    window.openShidaLogoPicker();
  },true);
  document.addEventListener('keydown',function(event){
    if((event.key==='Enter'||event.key===' ') && event.target.closest?.('[data-shida-logo-trigger]')){
      event.preventDefault();
      window.openShidaLogoPicker();
    }
  });
  const input=document.getElementById('shida-brand-logo-input');
  if(input) input.addEventListener('change',async function(){
    const file=input.files?.[0];
    input.value='';
    if(!file) return;
    try{await uploadLogo(file);}
    catch(err){console.error('SHIDA logo upload failed:',err);toast('Logo-ga lama kaydin: '+(err?.message||'Unknown error'),'error');}
  });

  // Load once per app initialization: one tiny metadata row, then the image is served from browser/CDN cache.
  const baseInit=window.initPosData;
  if(typeof baseInit==='function' && !baseInit.__shidaLogoWrapped){
    const wrappedInit=async function(){
      try{await window.loadShidaBusinessLogo();}
      catch(err){console.warn('Logo init skipped:',err?.message||err);}
      return await baseInit.apply(this,arguments);
    };
    wrappedInit.__shidaLogoWrapped=true;
    window.initPosData=wrappedInit;
  }
})();
