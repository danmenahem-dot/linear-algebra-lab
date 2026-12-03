/* A finite dependency graph for known proof steps; not a checker of arbitrary prose. */
(function(root) {
  'use strict';
  function dependencies(p) {
    if (p.id === 'diff') return [[], [], [], [1,2]];
    return p.dependencies || p.chain.map((_,i)=>i ? [i-1] : []);
  }
  function required(p) { return p.id === 'diff' ? [1,2,3] : p.required || p.chain.map((_,i)=>i); }
  function evaluate(p, done, candidate) {
    if (!Number.isInteger(candidate) || candidate < 0 || candidate >= p.chain.length)
      return { category:'unknown', accepted:false, text:'המערכת אינה יודעת להעריך את הצעד הזה. אפשר לשמור אותו לבדיקת המורה; אין כאן קביעה שהוא שגוי.' };
    if (done.includes(candidate)) return {category:'unnecessary',accepted:false,text:'צעד חוקי שכבר מופיע בטיעון; אין צורך לחזור עליו.'};
    const missing = dependencies(p)[candidate].filter(i=>!done.includes(i));
    if (missing.length && p.id!=='diff' && !p.dependencies) return {category:'unknown',accepted:false,missing,text:'הכרטיס אינו הבא במסלול המודרך הקיים. מסלול חלופי להוכחה זו טרם הוגדר לבדיקה; אין כאן קביעה שהצעד שגוי מתמטית.'};
    if (missing.length) return {category:'unproven',accepted:false,missing,text:'הצעד הזה דורש תוצאות שעדיין לא נוספו לטיעון. אפשר לבסס אותן או לנסח מסלול אחר למורה.'};
    const alternative = p.id==='diff' && candidate===2 && !done.includes(1);
    const unnecessary = p.id==='diff' && candidate===0;
    return {category:alternative?'alternative':unnecessary?'unnecessary':'progress',accepted:true,
      text:alternative?'מסלול חלופי תקין: חיסור שני הנתונים נותן אפס עוד לפני הפעלת חוק הפילוג.':unnecessary?'זו בחירה אסטרטגית חוקית: להסתכל בביטוי שבמטרה. היא מסייעת לתכנון, אך אינה שוויון חדש שצריך להוכיח.':'צעד חוקי שמקדם את הטיעון, ותנאיו כבר מבוססים.'};
  }
  function complete(p, done) { return required(p).every(i=>done.includes(i)); }
  const api = {dependencies,required,evaluate,complete}; root.ProofLogic=api;
  if(typeof module!=='undefined') module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
