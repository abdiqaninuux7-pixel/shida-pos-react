/* SHIDA legacy runtime: shida-cart-quantity-controls (original line 6637). */
(function(){
 const money=n=>'$'+(Number(n)||0).toFixed(2);
  function persist(){window.saveShidaCartToSupabase?.();}
 window.updateCartItemQty=function(index,value){
   const item=(window.cart||[])[Number(index)]; if(!item)return;
   let qty=Math.floor(Number(value));
   if(!Number.isFinite(qty)||qty<1)qty=1;
   const stock=Number(item.stock);
   if(Number.isFinite(stock)&&stock>0&&qty>stock){qty=stock;if(window.showToast)showToast('Maximum available stock is '+stock,'error');}
   item.qty=qty;persist();window.renderCart();
 };
 window.changeCartItemQty=function(index,delta){
   const item=(window.cart||[])[Number(index)];if(!item)return;
   window.updateCartItemQty(index,Number(item.qty||1)+Number(delta||0));
 };
 window.renderCart=function(){
   const container=document.getElementById('cart-items-container');if(!container)return;
   let subtotal=0;
   container.innerHTML=(window.cart||[]).map((item,idx)=>{
     const qty=Math.max(1,Number(item.qty)||1),price=Number(item.price)||0;
     subtotal+=price*qty;
     const option=item.variantName||item.variant_name?`<div class="text-[10px] text-amber-200 font-semibold">Option: ${window.escapeShidaHTML(item.variantName||item.variant_name)}</div>`:'';
     const priceMeta=item.discountIsActive&&Number(item.regularPrice)>price
       ?`<span class="line-through text-slate-400 mr-1">${money(item.regularPrice)}</span><span class="text-amber-200 font-black">${money(price)}</span><span class="glass-chip ml-1">${window.getProductDiscountLabel(item.discountType,item.discountValue)}</span>`
       :`<span class="text-amber-200 font-black">${money(price)}</span>`;
     return `<div class="cart-line-item flex flex-col gap-2 text-xs rounded-2xl border border-white/10 animate-fade">
       <div class="flex justify-between items-start gap-2"><div class="min-w-0"><div class="font-extrabold text-slate-50 break-words">${window.escapeShidaHTML(item.name)}</div>${option}</div><button type="button" onclick="removeFromCart(${idx})" aria-label="Remove item" class="shrink-0 text-rose-300 hover:text-rose-200 p-1"><i class="fa-solid fa-trash-can"></i></button></div>
       <div class="flex justify-between items-center gap-2 flex-wrap cart-price-row">
         <div class="flex flex-col gap-1"><span class="text-[10px] text-slate-300 font-bold">QUANTITY</span><div class="cart-qty-control"><button type="button" onclick="changeCartItemQty(${idx},-1)" aria-label="Decrease quantity">−</button><input type="number" min="1" step="1" max="${Number(item.stock)||''}" value="${qty}" onchange="updateCartItemQty(${idx},this.value)" aria-label="Item quantity"><button type="button" onclick="changeCartItemQty(${idx},1)" aria-label="Increase quantity">+</button></div></div>
         <div class="flex flex-col items-end gap-1"><span class="text-[10px] text-slate-300">UNIT PRICE</span><input type="number" step="any" min="0" value="${price}" oninput="updateCartItemPrice(${idx},this.value)" class="w-24 bg-slate-950/80 border border-white/20 rounded-lg px-2 py-1.5 text-amber-200 font-bold text-right font-mono text-xs"></div>
       </div>
       <div class="flex justify-between items-center text-[10px] border-t border-white/10 pt-2"><span class="text-slate-300">Applied unit price: ${priceMeta}</span><span class="text-amber-200 font-black font-mono text-sm">${money(price*qty)}</span></div>
     </div>`;
   }).join('');
   const discount=Math.max(0,Number(document.getElementById('cart-discount')?.value||0));
   const total=Math.max(0,subtotal-discount);
   const sub=document.getElementById('cart-subtotal');if(sub)sub.textContent=money(subtotal);
   const grand=document.getElementById('cart-grand-total');if(grand){grand.textContent=money(total);grand.classList.remove('cart-total-pulse');void grand.offsetWidth;grand.classList.add('cart-total-pulse');}
   const count=document.getElementById('cart-item-count');if(count)count.textContent=`${(window.cart||[]).reduce((n,x)=>n+(Number(x.qty)||0),0)} items`;
 };
 document.addEventListener('DOMContentLoaded',()=>{if(typeof window.renderCart==='function')window.renderCart();});
})();
