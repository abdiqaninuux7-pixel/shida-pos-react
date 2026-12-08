// EN/SO switch ported from the original system: translates rendered text nodes (and keeps translating as React updates them).
const translations = {
  'Dashboard':'Dashboard','POS / Sales':'Iibka','Inventory':'Kaydka Alaabta','Sales History':'Taariikhda Iibka','Customers':'Macaamiisha','Debts':'Daymaha','Expenses':'Kharashaadka','Reports':'Warbixinnada','Administration':'Maamulka','Workspace':'Shaqada','Super Admin':'Maamulaha Guud','Add New':'Ku dar Cusub','Add Expense':'Ku dar Kharash','Edit':'Wax ka beddel','Delete / Archive':'Tirtir / Kaydi','Edit Image':'Beddel Sawirka','Edit Image Only':'Beddel Sawirka Kaliya','No items found.':'Wax alaab ah lama helin.','No products found in inventory. Click "Add New" to add items.':'Kaydka wax alaab ah lagama helin. Guji "Ku dar Cusub" si aad alaab u geliso.','Stock':'Kayd','Size':'Cabbir','Add to Cart':'Ku dar Dambiisha','OUT':'DHAMMAAD','No Image':'Sawir Ma Jiro','Add Image':'Ku dar Sawir','Calc':'Xisaabi','Refresh':'Cusboonaysii','Backup':'Kaydso','Logout':'Ka bax','Fashion • Beauty • Lifestyle':'Fashion • Beauty • Lifestyle','Search':'Raadi','Cancel':'Jooji','Save':'Kaydi','Close':'Xidh','Confirm':'Xaqiiji','Cashier':'Qasnajiga','Admin':'Maamule','Super Admin':'Maamulaha Guud'
 }

const originals = new WeakMap();
let lang = 'en';
let observer = null;
const keys = Object.keys(translations).sort((a, b) => b.length - a.length);
const translate = (v) => keys.reduce((s, k) => s.split(k).join(translations[k]), v);
const skip = (n) => n.parentElement && /^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(n.parentElement.tagName);

function apply(node) {
  if (skip(node) || !node.nodeValue.trim()) return;
  const current = node.nodeValue;
  const known = originals.get(node);
  // React may have written a new value since we translated: treat it as the new original.
  if (known === undefined || (current !== known.original && current !== known.shown)) originals.set(node, { original: current, shown: current });
  const rec = originals.get(node);
  const next = lang === 'so' ? translate(rec.original) : rec.original;
  rec.shown = next;
  if (node.nodeValue !== next) node.nodeValue = next;
}
function walk(root) {
  if (root.nodeType === Node.TEXT_NODE) { apply(root); return; }
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) apply(n);
}

export function setLanguage(next) {
  lang = next === 'so' ? 'so' : 'en';
  document.documentElement.lang = lang;
  if (!observer) {
    observer = new MutationObserver((records) => {
      if (lang !== 'so') return;
      observer.disconnect();
      records.forEach((r) => { if (r.type === 'characterData') apply(r.target); else r.addedNodes.forEach(walk); });
      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    });
  }
  observer.disconnect();
  walk(document.body);
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
}
export const getLanguage = () => lang;
