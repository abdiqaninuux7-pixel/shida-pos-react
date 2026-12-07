/* SHIDA legacy runtime: shida-cashier-direct-image-upload (original line 11283). */
(function(){
  'use strict';
  const previousEditImageOnly=window.editProductImageOnly;
  let busy=false, picker=null;
  function getPicker(){
    if(picker) return picker;
    picker=document.createElement('input');
    picker.type='file';
    picker.accept='image/jpeg,image/png,image/webp,image/gif';
    picker.style.display='none';
    picker.addEventListener('change',async function(){
      const file=picker.files&&picker.files[0], productId=picker.dataset.productId;
      picker.value='';
      if(!file||!productId||busy) return;
      const user=window.currentUser||{};
      const product=(window.products||[]).find(x=>String(x.id)===String(productId));
      if(!product){window.showToast?.('Product not found in this branch.','error');return;}
      if(user.role!=='Cashier'){window.showToast?.('Quick image upload is for Cashier accounts.','error');return;}
      if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)){window.showToast?.('Choose JPG, PNG, WEBP or GIF.','error');return;}
      if(file.size>5*1024*1024){window.showToast?.('Image must be 5 MB or smaller.','error');return;}
      if(!user.business_id||!user.branch_id||!window.supabaseClient){window.showToast?.('Branch session is missing. Please sign in again.','error');return;}
      busy=true;
      try{
        window.showToast?.('Uploading product image…','success');
        const path=await window.uploadProductImageToStorage(file,product.id,user.business_id,user.branch_id);
        const {error}=await window.supabaseClient.from('products').update({image_path:path})
          .eq('id',product.id).eq('business_id',user.business_id).eq('branch_id',user.branch_id);
        if(error) throw error;
        if(product.imagePath && product.imagePath!==path){
          try{await window.removeStoredProductImage?.(product.imagePath);}catch(e){console.warn('Old image cleanup skipped',e);}
        }
        await window.loadProductsFromSupabase?.({force:true});
        window.renderCatalog?.();
        window.renderInventoryTable?.();
        window.showToast?.('Product image updated successfully.','success');
      }catch(err){
        console.error('Cashier image upload failed:',err);
        window.showToast?.(err?.message||'Image upload failed.','error');
      }finally{busy=false;}
    });
    document.body.appendChild(picker);
    return picker;
  }
  window.editProductImageOnly=function(id){
    const user=window.currentUser||{};
    if(user.role!=='Cashier') return previousEditImageOnly?.call(this,id);
    const product=(window.products||[]).find(x=>String(x.id)===String(id));
    if(!product){window.showToast?.('Product not found in this branch.','error');return;}
    const input=getPicker();
    input.dataset.productId=String(product.id);
    input.click();
  };
})();
