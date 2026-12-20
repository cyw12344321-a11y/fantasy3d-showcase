// Load furnishings only after entering one of the corresponding rooms.
(() => {
 if (window.PotalaDecorationLoader) return;
 const names = ['palace-furnishings','palace-statues','palace-iconography','palace-miniatures',
  'palace-niches','palace-brocade','palace-mantles','palace-sculpture','potala-sculpture'];
 const rooms = new Set([5,7,8,9,10,11,12,15,16,17,18,19,20,21,22,23,24,25,26,27,28,36,37,39]);
 const loaded = new Map();
 function js(name) {
  if (!loaded.has(name)) loaded.set(name, new Promise((resolve,reject) => {
   const tag = document.createElement('script');
   tag.async = false;
   tag.src = name + '.js' + (name === 'palace-sculpture' ? '?v=a9aa0991882a2f2486bf' : '');
   tag.onload = resolve;
   tag.onerror = () => {loaded.delete(name);reject(Error('Room decoration missing · '+name))};
   document.head.appendChild(tag);
  }));
  return loaded.get(name);
 }
 window.PotalaDecorationLoader = Object.freeze({async load(room, valid=()=>true) {
  if (!valid() || !rooms.has(room)) return;
  if (!window.PotalaSculpture) await Promise.all(names.map(js));
  if (valid()) return window.PotalaSculpture;
 }});
})();
