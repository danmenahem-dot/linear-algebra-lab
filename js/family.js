(function() {
  'use strict';
  const {h,rich,M}=UI;
  UI.familyView = function() {
    const cases = [
      {d:0, rows:[[1,0,0,1],[0,1,0,2],[0,0,1,3]], text:'נקודה: כל שלושת המשתנים נקבעים. אין פרמטר חופשי; הפתרון הוא (1,2,3).'},
      {d:1, rows:[[1,0,0,1],[0,1,0,2]], text:'ישר: x₃ חופשי. בוחרים t ממשי ומקבלים (1,2,t), כלומר כיוון חופשי אחד.'},
      {d:2, rows:[[1,0,0,1]], text:'מישור: x₂ ו־x₃ חופשיים. מקבלים (1,s,t); שני פרמטרים בלתי תלויים נדרשים לתיאור כל המישור.'},
    ];
    const root=h('section',{class:'card','aria-label':'אפס, אחת ושתי דרגות חופש'}),out=h('div',{}),viz=Viz.planes3d();
    const buttons=[];
    function show(c) {
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===c.d)));
      const rows=c.rows.map(r=>r.map(LA.Q.of)),st=LA.makeState(rows),res=LA.run(st,{jordan:true}),sol=LA.solution(res.final);
      out.replaceChildren(M(UI.matrixTex(st)),h('p',{},c.text),M(`DF(A)=3-\\operatorname{Rank}(A)=${c.d}`),M(UI.solutionTex(sol)+(c.d?`,\\quad ${UI.freeRange(sol)}`:'')));
      viz.update(rows,{sol});
    }
    root.append(h('h3',{},'כמה כיוונים צריך?'),h('p',{html:rich('בהנחה שהמערכת עקבית, \\(d=n-\\operatorname{Rank}(A)=DF(A)\\). בכתיב הכללי: \\[x=x_p+\\sum_{i=1}^{d}t_i v_i,\\qquad t_i\\in\\mathbb{R}.\\] הכיוונים בלתי תלויים ופורשים את פתרונות ההומוגנית. כשאין פתרון, לא מתארים קבוצת פתרונות כמשפחה כזו.')}));
    cases.forEach(c=>buttons.push(h('button',{class:'btn',type:'button',onclick(){show(c);}},`${c.d} דרגות חופש`)));
    root.append(h('div',{class:'row'},buttons),h('div',{class:'split'},out,viz.el)); show(cases[0]); return root;
  };
})();
