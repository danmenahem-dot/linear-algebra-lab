/* Pilot only: the difference-of-solutions proof. Open prose is saved for a
   human teacher, never scored by keywords or by a preferred sentence order. */
(function() {
  'use strict';
  const {h,s,rich,M,tex,store,feedback}=UI;
  const modes={learn:'לימוד הוכחה',guided:'בנייה מודרכת',write:'כתיבה עצמאית',exam:'תרגול מבחן ללא רמזים'};
  const stages=['הצורך והדוגמה','הנתונים והמטרה','גילוי האסטרטגיה','בניית הטיעון','כתיבה והעברה'];
  function view(root,mode='learn') {
    if(!modes[mode]) mode='learn';
    const p=Proofs.PROOFS.find(p=>p.id==='diff'),key=`proofStudio.v1.diff.${mode}`;
    const saved=store.get(key,{});
    const state=Object.assign({stage:0,done:[],draft:'',reason:'',transfer:'',custom:'',hints:0,lastFeedback:'',a:'2',b:'0',givens:[],goal:null,strategy:null,algebra:null,submitted:false,revision:0},saved);
    const body=h('div',{}),fb=feedback(),saveLabel=h('p',{class:'note',role:'status'});
    const persist=()=>{state.revision++;UI.revision=(UI.revision||0)+1;const ok=store.set(key,state);saveLabel.textContent=ok===false?'השמירה לא הצליחה. השאירו את הלשונית פתוחה.':UI.testMode?'מצב בדיקה: הטיוטה אינה נכתבת לנתוני הלמידה.':'הטיוטה נשמרת בדפדפן הזה; אין כאן קביעה על שליטה בהוכחות.';};
    const say=(text,kind='info')=>{state.lastFeedback=text;fb[kind](text);persist();};
    root.append(h('h1',{},'Proof Studio — הפרש של שני פתרונות'),
      h('nav',{class:'modes','aria-label':'מצב הוכחה'},Object.entries(modes).map(([id,label])=>h('a',{href:`#/proofs/diff/${id}`,'aria-current':mode===id?'page':null},label))),
      h('div',{class:'thm',html:rich(`<b>הטענה</b>${p.statement}`)}),
      h('p',{class:'note'},'פיילוט לביקורת פדגוגית. המקור לטענה: יחידת מערכות הומוגניות; הדוגמה והתרגול נכתבו למעבדה.'),saveLabel,body,fb.el);
    const draftBox=(field,label)=>{
      const inp=h('textarea',{class:'inp proof-draft',rows:7,'aria-label':label,spellcheck:false});inp.value=state[field];
      inp.addEventListener('input',()=>{state[field]=inp.value;state.submitted=false;persist();});
      return h('label',{},label,inp);
    };
    function writePanel(exam=false) {
      const el=h('section',{class:'card'},h('h2',{},exam?'הגשת הוכחה ללא סיוע':'ההוכחה במילים ובנוסחאות'),
        h('p',{},exam?'אין במצב זה רמזים, פתרון מלא או בדיקה אוטומטית של ההוכחה. אפשר לכתוב LaTeX או טקסט.':'נסחו את ההוכחה ברצף משלכם. אין בדיקת מילות מפתח ואין ציון אוטומטי לטקסט חופשי.'),
        draftBox('draft','ההוכחה שלי'),draftBox('reason','נימוקי המעברים שלי'),
        h('button',{class:'btn primary',type:'button',onclick(){state.submitted=true;say('הטיוטה נשמרה לבדיקה אנושית. היא לא נבדקה מתמטית ולא קיבלה ציון.');}},'שמירה לבדיקת המורה'),
        h('p',{class:'note'},'המורה יכול לקרוא את הטיוטה דרך WebMCP רק אחרי הפעלת הרשאת שיתוף התשובות בחלונית מורה AI.'));
      if(!exam) el.append(h('details',{},h('summary',{},'תרגיל העברה חדש — נסו לפני קבלת הסבר'),
        h('p',{html:rich('אם \\(Au=Av=b\\), הוכיחו שלכל \\(\\lambda\\in\\mathbb R\\) הווקטור \\(\\lambda u+(1-\\lambda)v\\) פותר את אותה מערכת. האם \\(u+v\\) תמיד פותר אותה? חפשו גם דוגמה נגדית.')}),draftBox('transfer','ניסיון בתרגיל ההעברה')));
      return el;
    }
    function demo() {
      const el=h('section',{class:'card'},h('h2',{},'איך אפשר להעלים את אגף ימין?'),
        h('p',{},'על הישר x+y=2 יש הרבה פתרונות. בחרו שניים, חסרו אותם רכיב־רכיב, ובדקו לאיזה ישר מגיעים. הדוגמה מעלה השערה; היא אינה הוכחה לכל מטריצה.'));
      const graph=s('svg',{viewBox:'0 0 440 400',class:'viz',role:'img','aria-label':'שני פתרונות על x+y=2 והפרשם על x+y=0'}),read=h('div',{'aria-live':'polite'});
      const inputs=[];
      function draw() {
        let a,b;try{a=LA.Q.parse(state.a);b=LA.Q.parse(state.b);}catch{return;}
        const two=LA.Q.of(2),u=[a,two.sub(a)],v=[b,two.sub(b)],d=u.map((x,i)=>x.sub(v[i]));
        const X=x=>220+Number(x)*22,Y=y=>200-Number(y)*22;
        graph.replaceChildren();
        for(let k=-8;k<=8;k++) graph.append(s('line',{x1:X(k),x2:X(k),y1:Y(-8),y2:Y(8),stroke:k?'var(--grid)':'var(--dim)'}),s('line',{x1:X(-8),x2:X(8),y1:Y(k),y2:Y(k),stroke:k?'var(--grid)':'var(--dim)'}));
        graph.append(s('line',{x1:X(-7),y1:Y(9),x2:X(9),y2:Y(-7),stroke:'var(--cst)','stroke-width':3}),s('line',{x1:X(-8),y1:Y(8),x2:X(8),y2:Y(-8),stroke:'var(--free)','stroke-width':3,'stroke-dasharray':'6 4'}));
        graph.append(s('line',{x1:X(0),y1:Y(0),x2:X(d[0].toNumber()),y2:Y(d[1].toNumber()),stroke:'var(--par)','stroke-width':5}));
        [[u,'u','var(--cst)'],[v,'v','var(--piv)'],[d,'u−v','var(--par)']].forEach(([q,label,c])=>graph.append(s('circle',{cx:X(q[0].toNumber()),cy:Y(q[1].toNumber()),r:7,fill:c}),s('text',{x:X(q[0].toNumber())+9,y:Y(q[1].toNumber())-8,fill:c},label)));
        const vec=q=>`\\begin{pmatrix}${q.map(x=>x.tex()).join('\\\\')}\\end{pmatrix}`;
        read.replaceChildren(M(`u=${vec(u)},\\quad v=${vec(v)}`),M(`u-v=${vec(d)},\\quad ${d[0].tex()}+(${d[1].tex()})=0`),
          h('p',{},'כחול: x+y=2. כתום מקווקו: x+y=0. סגול: וקטור ההפרש היוצא מהראשית.'),
          h('p',{},a.eq(b)?'שני הפתרונות שווים: ההפרש הוא וקטור האפס. לכן אין צורך להניח שהפתרונות שונים.':'הפתרונות שונים, אך ההפרש עדיין פותר את ההומוגנית.'),
          h('p',{},'בכל רכיב מחסרים את הערך של v מהערך של u. בסכום, אגפי ימין נותנים 2−2=0.'));
      }
      for(const [field,label] of [['a','רכיב x של הפתרון u'],['b','רכיב x של הפתרון v']]) {
        const slider=h('input',{type:'range',min:-3,max:5,step:'any',value:state[field],'aria-label':label});
        const number=h('input',{class:'inp',type:'number',min:-3,max:5,step:'any',value:state[field],'aria-label':`ערך מספרי: ${label}`});
        const set=(value)=>{if(value===''||!Number.isFinite(Number(value))||Number(value)<-3||Number(value)>5){number.setCustomValidity('הזינו ערך בין ‎−3 ל־5');return;} number.setCustomValidity(''); state[field]=value;slider.value=value;number.value=value;draw();persist();};
        slider.addEventListener('input',()=>set(slider.value));number.addEventListener('input',()=>set(number.value));
        inputs.push(h('label',{class:'slider'},label,slider,number));
      }
      el.append(h('div',{class:'split'},h('div',{},inputs,read),graph));draw();return el;
    }
    function givens() {
      const panel=h('section',{class:'card'},h('h2',{},'מה מותר להניח ומה צריך להראות?'),
        h('p',{html:rich('\\(A\\) מטריצה מסדר \\(m\\times n\\), \\(b\\) וקטור עמודה עם \\(m\\) רכיבים, ו־\\(x_1,x_2\\) הם וקטורי פתרון עם \\(n\\) רכיבים. האינדקס כאן מזהה וקטור שלם, לא רכיב בווקטור. הטענה נכונה לכל בחירת הנתונים האלה כאשר שתי המשוואות מתקיימות.')}));
      p.givens.forEach((g,i)=>{const c=h('input',{type:'checkbox','aria-label':g.t.replace(/\\[()]/g,'')});c.checked=state.givens.includes(i);c.onchange=()=>{state.givens=state.givens.filter(x=>x!==i);if(c.checked)state.givens.push(i);persist();};panel.append(h('label',{class:'row'},c,h('span',{html:rich(g.t)})));});
      panel.append(h('button',{class:'btn',type:'button',onclick(){const wrong=p.givens.findIndex((g,i)=>!!g.ok!==state.givens.includes(i));say(wrong<0?'הנתונים סומנו נכון. אין צורך בריבועיות או בשוני בין הפתרונות.':p.givens[wrong].ok?'חסר נתון בטענה. פרשו את המילה פתרון.':p.givens[wrong].why,wrong<0?'ok':'info');}},'בדיקת הנתונים'),
        h('h3',{},'בחרו את המטרה המדויקת'));
      p.goal.forEach((g,i)=>panel.append(h('button',{class:'btn choice',type:'button',html:rich(g.t),onclick(){state.goal=i;say(g.why,g.ok?'ok':'info');}})));
      return panel;
    }
    function strategy() {
      const panel=h('section',{class:'card'},h('h2',{},'מה פירוש להיות פתרון של ההומוגנית?'),h('p',{},'לפני חישוב: איזו בדיקה על וקטור מועמד תכריע אם הוא פתרון?'));
      [['לחשב A(x₁−x₂)','כדי לבדוק את הגדרת פתרון מציבים את הווקטור במערכת. חוק הפילוג יחבר את הביטוי לשני הנתונים.',true],['לחלק ב־A','לא הונחה הפיכות, וייתכן ש־A אינה ריבועית. חלוקה במטריצה אינה פעולה כללית.',false],['להראות רק דוגמה מספרית','דוגמה עוזרת לגלות רעיון, אבל הטענה עוסקת בכל שתי בחירות של פתרונות.',false]].forEach(([label,why,ok],i)=>panel.append(h('button',{class:'btn choice',type:'button',onclick(){state.strategy=i;say(why,ok?'ok':'info');}},label)));
      panel.append(h('p',{},'אפשר גם להתחיל מחיסור Ax₁=b ו־Ax₂=b, ואז לקשור זאת לביטוי שבמטרה בעזרת פילוג. שני הסדרים תקינים.'));
      return panel;
    }
    function chainPanel() {
      const panel=h('section',{class:'card'},h('h2',{},'בנו טיעון לפי תלויות, לא לפי סדר הכרטיסים')),list=h('ol',{class:'chain'}),pool=h('div',{});
      panel.append(list,pool);
      function redraw() {
        list.replaceChildren(...state.done.map(i=>h('li',{html:rich(p.chain[i])})));
        pool.replaceChildren();
        p.chain.forEach((text,i)=>{if(state.done.includes(i))return;pool.append(h('button',{class:'btn choice',type:'button',html:rich(text),onclick(){const r=ProofLogic.evaluate(p,state.done,i);if(r.accepted)state.done.push(i);say(r.text,r.accepted?'ok':'info');redraw();}}));});
        p.distractors.forEach(d=>pool.append(h('button',{class:'btn choice',type:'button',html:rich(d.t),onclick(){say(`צעד שגוי או חסר הנחה: ${d.why}`,'no');}})));
        if(ProofLogic.complete(p,state.done))pool.append(h('p',{class:'feedback ok'},'הטיעון המוכר הושלם. זו בנייה בעזרת כרטיסים; היכולת לכתוב הוכחה עצמאית עדיין לא נבדקה.'));
      }
      redraw();
      panel.append(h('button',{class:'btn',type:'button',onclick(){if(state.done.length&&!confirm('לאפס רק את סדר הכרטיסים? טיוטת ההוכחה תישמר.'))return;state.done=[];persist();redraw();}},'התחלת בנייה מחדש'),
        draftBox('custom','צעד נוסף או מסלול אחר במילים שלי'),h('button',{class:'btn',type:'button',onclick(){say(ProofLogic.evaluate(p,state.done,null).text);}},'שמירת מסלול שאינו מוכר לבדיקה אנושית'),
        h('details',{},h('summary',{},'השלמה אלגברית נפרדת מהוכחה חופשית'),h('p',{html:rich('לפי הנתונים \\(Ax_1=Ax_2=b\\). מהו אגף ימין של \\(Ax_1-Ax_2=b-b\\)?')}),
          (()=>{const input=h('input',{class:'inp','aria-label':'תוצאת b פחות b'});return h('div',{class:'row'},input,h('button',{class:'btn',type:'button',onclick(){try{if(!input.value.trim()) throw new Error('empty');const x=LA.parseExpr(input.value).value;state.algebra=input.value;say(x.isZero()?'הרכיב האלגברי הזה נכון: וקטור האפס מאותו גודל של b. זו אינה בדיקה של הוכחה חופשית שלמה.':'בדקו את ההפרש בין וקטור לעצמו.',x.isZero()?'ok':'info');}catch{say('לא ניתן לפענח את הביטוי.');}}},'בדיקת הרכיב'));})()));
      return panel;
    }
    const hints=[
      'פתחו את הגדרת פתרון: מה צריך לקרות כשמציבים את וקטור ההפרש במקום הנעלם?',
      'התבוננו ב־A(x₁−x₂). איזה חוק מאפשר להשתמש ב־Ax₁ וב־Ax₂?',
      'חוק הפילוג נותן A(x₁−x₂)=Ax₁−Ax₂. כעת הציבו את שני הנתונים.'
    ];
    function render() {
      body.replaceChildren();
      if(mode==='exam'||mode==='write'){body.append(writePanel(mode==='exam'));return;}
      body.append(h('nav',{class:'tabs','aria-label':'שלבי בניית ההוכחה'},stages.map((title,i)=>h('button',{type:'button','aria-current':state.stage===i?'step':null,onclick(){state.stage=i;persist();render();}},`${i+1}. ${title}`))));
      body.append([demo,givens,strategy,chainPanel,()=>writePanel()][state.stage]());
      const controls=h('div',{class:'row'});
      if(state.stage>0)controls.append(h('button',{class:'btn',type:'button',onclick(){state.stage--;persist();render();}},'השלב הקודם'));
      if(state.stage<4)controls.append(h('button',{class:'btn primary',type:'button',onclick(){state.stage++;persist();render();}},'השלב הבא'));
      controls.append(h('button',{class:'btn',type:'button',onclick(){state.hints=Math.min(hints.length,state.hints+1);say(hints[state.hints-1]);}},'רמז הדרגתי'));
      body.append(controls);
      if(mode==='learn')body.append(h('details',{},h('summary',{},'הוכחה מלאה ונחיצות התנאים — מצב לימוד'),
        h('ol',{class:'chain'},p.chain.map(t=>h('li',{html:rich(t)}))),h('p',{html:rich(p.condition)}),
        h('p',{},'אם אגפי ימין שונים, A(u−v)=b₁−b₂; לא בהכרח אפס. למשל ב־A=(1), הפתרונות u=1 ו־v=2 שייכים לאגפים ימניים שונים, והפרשם אינו פותר Ax=0.')));
    }
    UI.live.proof={root,mode,taskId:`proof:diff:${mode}`,snapshot(personal=false){return {
      id:p.id,statement:p.statement,mode,stage:mode==='exam'||mode==='write'?'writing':{index:state.stage,title:stages[state.stage]},
      assistanceAllowed:mode!=='exam',completedSteps:personal?state.done.map(i=>p.chain[i]):null,
      attempt:personal?{draft:state.draft,reason:state.reason,transfer:state.transfer,custom:state.custom,givens:state.givens,goal:state.goal,strategy:state.strategy,algebra:state.algebra,submitted:state.submitted}:null,
      lastFeedback:personal?state.lastFeedback:null,hints:personal?{shown:state.hints,total:mode==='exam'?0:hints.length}:null,
      note:personal?'טיוטה חופשית דורשת בדיקה אנושית.':'תשובות, ניסיונות ומשוב אישי מוסתרים ללא הרשאת השיתוף.'};},
      hint(level){return mode==='exam'?{blocked:true,note:'במצב מבחן אין רמזים.'}:{for:'proof',level,hint:hints[Math.min(hints.length-1,level-1)]};}};
    render();
    saveLabel.textContent=UI.testMode?'סביבת בדיקה ללא כתיבה לנתוני הלמידה.':'טיוטות נשמרות מקומית בנפרד לכל מצב עבודה.';
  }
  window.ProofStudio={view};
})();
