/* מעבדת הוכחות: נתונים → מטרה → שיטה → כלי → שרשרת צעדים שהמשתמש בונה בעצמו, עם משוב מנומק בכל בחירה. */
(function () {
  'use strict';
  const { h, rich, feedback, logAttempt, logMistake, store } = window.UI;

  const STRAT = {
    direct: 'הוכחה ישירה: מתחילים מהנתונים ומגיעים למטרה',
    contra: 'הוכחה בשלילה: מניחים שהמטרה לא מתקיימת ומגיעים לסתירה',
    incl: 'שוויון קבוצות: שתי הכלות, \\(\\subseteq\\) ו־\\(\\supseteq\\)',
    counter: 'דוגמה נגדית',
    example: 'בדיקה בדוגמה מספרית',
  };
  const STRAT_WHY = {
    counter: 'דוגמה נגדית מפריכה טענה כללית. כאן צריך להוכיח טענה, לא להפריך.',
    example: 'דוגמה מספרית עוזרת לאינטואיציה, אבל אינה הוכחה של טענה לכל המערכות.',
  };

  const PROOFS = [
    {
      id: 'rowop', unit: 'gauss', title: 'פעולת שורה שומרת על קבוצת הפתרונות',
      statement: 'תהי מערכת ליניארית, ותהי מערכת חדשה שמתקבלת ממנה בפעולה \\(R_i \\leftarrow R_i + cR_j\\), עם \\(i \\neq j\\) וסקלר \\(c\\). הוכיחו שלשתי המערכות אותה קבוצת פתרונות.',
      givens: [
        { t: 'המערכת החדשה זהה למקורית פרט למשוואה \\(i\\), שהוחלפה ב־\\(E_i + cE_j\\)', ok: true },
        { t: '\\(i \\neq j\\), ולכן משוואה \\(j\\) לא השתנתה', ok: true },
        { t: '\\(c \\neq 0\\)', ok: false, why: 'לא נתון, וגם לא נחוץ: בהוספת כפולה מותר גם \\(c = 0\\). התנאי \\(c\\neq0\\) שייך לכפל שורה בקבוע.' },
        { t: 'למערכת יש פתרון יחיד', ok: false, why: 'לא נתון. הטענה צריכה להתקיים לכל מערכת, גם בלי פתרון או עם אינסוף פתרונות.' },
      ],
      goal: [
        { t: '\\(\\operatorname{Sol}(\\text{מקורית}) = \\operatorname{Sol}(\\text{חדשה})\\)', ok: true, why: 'נכון: שוויון של שתי קבוצות.' },
        { t: 'למערכת החדשה יש פתרון', why: 'לא בהכרח: אם למקורית אין פתרון, גם לחדשה אין. המטרה היא שוויון קבוצות.' },
        { t: 'המטריצות שוות', why: 'המטריצות שונות. מה שנשמר הוא קבוצת הפתרונות.' },
      ],
      strategy: 'incl', strategyWhy: 'שוויון קבוצות מוכיחים בשתי הכלות: כל פתרון של המקורית פותר את החדשה, ולהפך.',
      tool: [
        { t: 'הגדרת פתרון: וקטור שמקיים את כל המשוואות', ok: true, why: 'מזה מתחילים. בודקים שכל משוואה מתקיימת.' },
        { t: 'משפט הדרגות: \\(\\operatorname{rank}(A)=\\operatorname{rank}(A^*)\\)', why: 'דרגות שוות לא אומרות שקבוצות הפתרונות שוות. שתי מערכות שונות לגמרי יכולות להיות בעלות אותן דרגות.' },
        { t: 'כלל קרמר', why: 'קרמר דורש מטריצה ריבועית הפיכה, והטענה כללית.' },
      ],
      chain: [
        'יהי \\(s\\) פתרון של המערכת המקורית. אז \\(s\\) מקיים כל משוואה בה, ובפרט \\(E_i(s)\\) ו־\\(E_j(s)\\).',
        'כל המשוואות פרט למשוואה \\(i\\) לא השתנו, ולכן \\(s\\) מקיים אותן גם במערכת החדשה.',
        'במשוואה \\(i\\) החדשה, אגף שמאל ב־\\(s\\) הוא \\(a_i\\cdot s + c\\,(a_j\\cdot s) = b_i + c\\,b_j\\), וזה בדיוק אגף ימין החדש. לכן \\(\\operatorname{Sol}(\\text{מקורית}) \\subseteq \\operatorname{Sol}(\\text{חדשה})\\).',
        'הכיוון ההפוך: המערכת המקורית מתקבלת מהחדשה בפעולה \\(R_i \\leftarrow R_i - cR_j\\). זו פעולה מאותו סוג, כי שורה \\(j\\) לא השתנתה.',
        'לפי אותו טיעון \\(\\operatorname{Sol}(\\text{חדשה}) \\subseteq \\operatorname{Sol}(\\text{מקורית})\\). משתי ההכלות מתקבל שוויון.',
      ],
      distractors: [
        { t: 'נבדוק מערכת \\(2\\times2\\) לדוגמה ונראה שהפתרון לא השתנה.', why: 'דוגמה אחת לא מוכיחה טענה על כל המערכות.' },
        { t: 'מכיוון ש־\\(c\\neq0\\), אפשר לחלק ב־\\(c\\) ולחזור למערכת המקורית.', why: 'לא מחלקים ב־\\(c\\). הפעולה ההפוכה היא הוספת \\(-c\\) פעמים \\(R_j\\), וזה עובד גם כש־\\(c=0\\).' },
        { t: 'המטריצות שקולות שורה, ולכן הדרגות שוות ומכאן הפתרונות שווים.', why: 'זה מעגלי: "שקולות שורה" מוגדר דרך הפעולות שאנחנו מוכיחים עליהן. בנוסף, דרגות שוות אינן מבטיחות פתרונות שווים.' },
      ],
      condition: 'למה דרוש \\(i \\neq j\\)? בפעולה \\(R_i \\leftarrow R_i + cR_i\\) השורה מוכפלת ב־\\((1+c)\\). כש־\\(c=-1\\) היא מתאפסת, והמשוואה אובדת. מה שמאפשר לחזור אחורה הוא שהשורה \\(R_j\\) נשארת זמינה.',
    },
    {
      id: 'diff', unit: 'homog', title: 'הפרש של שני פתרונות פותר את ההומוגנית',
      statement: 'יהיו \\(x_1, x_2\\) פתרונות של \\(Ax=b\\). הוכיחו ש־\\(x_1 - x_2\\) פתרון של \\(Ax = 0\\).',
      givens: [
        { t: '\\(Ax_1 = b\\)', ok: true }, { t: '\\(Ax_2 = b\\)', ok: true },
        { t: '\\(x_1 \\neq x_2\\)', ok: false, why: 'לא נתון ולא נחוץ. אם הם שווים, ההפרש הוא 0, וזה פתרון של ההומוגנית.' },
        { t: '\\(A\\) ריבועית', ok: false, why: 'לא נתון. הטענה נכונה לכל מטריצה \\(m\\times n\\).' },
      ],
      goal: [
        { t: '\\(A(x_1-x_2) = 0\\)', ok: true, why: 'נכון. "פותר את ההומוגנית" פירושו בדיוק זה.' },
        { t: '\\(x_1 - x_2 = 0\\)', why: 'זו טענה אחרת, והיא לא נכונה בהכרח: לשני פתרונות שונים יש הפרש שונה מאפס.' },
        { t: '\\(A x_1 = A x_2\\)', why: 'זה נובע ישירות מהנתון, ואינו המטרה.' },
      ],
      strategy: 'direct', strategyWhy: 'מחשבים ישירות את \\(A(x_1-x_2)\\) בעזרת הנתונים.',
      tool: [
        { t: 'חוק הפילוג: \\(A(u - v) = Au - Av\\)', ok: true, why: 'זה הכלי: כפל מטריצה מתפלג על חיבור וחיסור.' },
        { t: 'חלוקה ב־\\(A\\)', why: 'לא מחלקים במטריצה. גם הפיכה לא נתונה.' },
        { t: 'קומוטטיביות: \\(AB = BA\\)', why: 'לא נכון באופן כללי, ולא נחוץ כאן.' },
      ],
      chain: [
        'מחשבים את \\(A(x_1 - x_2)\\).',
        'לפי חוק הפילוג: \\(A(x_1 - x_2) = Ax_1 - Ax_2\\).',
        'לפי הנתונים \\(Ax_1 = b\\) ו־\\(Ax_2 = b\\), ולכן \\(Ax_1 - Ax_2 = b - b = 0\\).',
        'לכן \\(x_1 - x_2\\) פתרון של \\(Ax=0\\).',
      ],
      distractors: [
        { t: 'מאחר שלשניהם אותו \\(b\\), מתקבל \\(x_1 = x_2\\).', why: 'שגוי: למערכת יכולים להיות פתרונות שונים עם אותו אגף ימין.' },
        { t: 'מכפילים את שני האגפים ב־\\(A^{-1}\\).', why: 'לא ידוע ש־\\(A\\) הפיכה, ואפילו לא שהיא ריבועית.' },
      ],
      condition: 'הטענה לא דורשת שום תנאי על \\(A\\). זה מה שמסביר את מבנה הפתרון הכללי: כל שני פתרונות נבדלים בפתרון של ההומוגנית.',
    },
    {
      id: 'scaled', unit: 'homog', title: 'פתרון לא טריוויאלי ← אינסוף פתרונות',
      statement: 'מעל \\(\\mathbb{R}\\): אם למערכת \\(Ax = 0\\) יש פתרון \\(u \\neq 0\\), אז יש לה אינסוף פתרונות.',
      givens: [
        { t: '\\(Au = 0\\)', ok: true }, { t: '\\(u \\neq 0\\)', ok: true }, { t: 'השדה הוא \\(\\mathbb{R}\\), ויש בו אינסוף סקלרים', ok: true },
        { t: '\\(\\operatorname{rank}(A) = n\\)', ok: false, why: 'הפוך: אם \\(\\operatorname{rank}(A)=n\\), הפתרון היחיד הוא \\(0\\). זה לא נתון, ולמעשה זה סותר את הנתון.' },
      ],
      goal: [
        { t: 'קיימים אינסוף וקטורים שונים \\(x\\) עם \\(Ax=0\\)', ok: true, why: 'נכון: צריך גם שיהיו פתרונות וגם שיהיו שונים זה מזה.' },
        { t: 'קיים פתרון נוסף', why: 'פתרון נוסף אחד לא מספיק. צריך אינסוף.' },
      ],
      strategy: 'direct', strategyWhy: 'בונים במפורש משפחה אינסופית של פתרונות שונים.',
      tool: [
        { t: 'כפל בסקלר: \\(A(tu) = t(Au)\\)', ok: true, why: 'זה הכלי: הוא מראה ש־\\(tu\\) פתרון לכל \\(t\\).' },
        { t: 'דטרמיננטה', why: 'לא נחוצה, ו־\\(A\\) אינה בהכרח ריבועית.' },
      ],
      chain: [
        'לכל \\(t\\in\\mathbb{R}\\) נתבונן בווקטור \\(tu\\).',
        '\\(A(tu) = t(Au) = t\\cdot 0 = 0\\), ולכן \\(tu\\) פתרון לכל \\(t\\).',
        'אם \\(t \\neq s\\), אז \\(tu - su = (t-s)u \\neq 0\\), כי \\(t - s \\neq 0\\) ו־\\(u \\neq 0\\). לכן \\(tu \\neq su\\).',
        'יש אינסוף ערכים של \\(t\\), ולכן אינסוף פתרונות שונים.',
      ],
      distractors: [
        { t: '\\(u\\) ו־\\(2u\\) הם שני פתרונות, ולכן יש אינסוף.', why: 'שניים אינם אינסוף. צריך משפחה אינסופית ולהראות שהאיברים בה שונים.' },
        { t: 'כיוון ש־\\(u \\neq 0\\) מתקבל \\(\\operatorname{rank}(A) = n\\).', why: 'הפוך: פתרון לא טריוויאלי מראה ש־\\(\\operatorname{rank}(A) < n\\).' },
      ],
      condition: 'איפה השתמשנו ב־\\(u\\neq0\\)? רק בהוכחה שהפתרונות שונים. ואיפה השתמשנו ב־\\(\\mathbb{R}\\)? בכך שיש אינסוף ערכי \\(t\\). מעל שדה סופי הטענה אינה נכונה.',
    },
    {
      id: 'two', unit: 'systems', title: 'שני פתרונות ← אינסוף פתרונות',
      statement: 'מעל \\(\\mathbb{R}\\): אם ל־\\(Ax=b\\) יש שני פתרונות שונים \\(x_1 \\neq x_2\\), אז יש לה אינסוף פתרונות.',
      givens: [
        { t: '\\(Ax_1 = b,\\ Ax_2 = b\\)', ok: true }, { t: '\\(x_1 \\neq x_2\\)', ok: true },
        { t: '\\(b = 0\\)', ok: false, why: 'לא נתון. המערכת אינה בהכרח הומוגנית.' },
      ],
      goal: [
        { t: 'קיימים אינסוף פתרונות שונים של \\(Ax=b\\)', ok: true, why: 'נכון.' },
        { t: '\\(Ax = 0\\) עקבית', why: 'מערכת הומוגנית עקבית תמיד, וזו אינה המטרה.' },
      ],
      strategy: 'direct', strategyWhy: 'בונים את הישר \\(x_1 + t(x_2 - x_1)\\), שעובר דרך שני הפתרונות.',
      tool: [
        { t: 'הפרש פתרונות פותר את ההומוגנית, ובנוסף ליניאריות', ok: true, why: 'בדיוק: \\(d = x_2 - x_1\\) מקיים \\(Ad=0\\), ואז \\(A(x_1 + td) = b\\).' },
        { t: 'כלל קרמר', why: 'קרמר חל רק כשיש פתרון יחיד, וכאן המצב ההפוך.' },
      ],
      chain: [
        'נסמן \\(d = x_2 - x_1\\). מאחר ש־\\(x_1 \\neq x_2\\), מתקבל \\(d \\neq 0\\).',
        '\\(Ad = Ax_2 - Ax_1 = b - b = 0\\).',
        'לכל \\(t\\in\\mathbb{R}\\): \\(A(x_1 + td) = Ax_1 + tAd = b + 0 = b\\). לכן \\(x_1 + td\\) פתרון.',
        'עבור \\(t \\neq s\\): \\((x_1+td) - (x_1+sd) = (t-s)d \\neq 0\\). לכן הפתרונות שונים, ויש אינסוף כאלה.',
      ],
      distractors: [
        { t: '\\(x_1 + x_2\\) הוא פתרון שלישי.', why: '\\(A(x_1+x_2) = 2b\\), ולא \\(b\\) כש־\\(b \\neq 0\\). צירוף שסכום מקדמיו 1 נשאר פתרון, וזה המבנה \\(x_1 + t(x_2-x_1)\\).' },
        { t: 'לכן \\(\\operatorname{rank}(A) = \\operatorname{rank}(A^*) = n\\).', why: 'הפוך: אינסוף פתרונות פירושו \\(\\operatorname{rank}(A) < n\\).' },
      ],
      condition: 'מכאן נובע שלמערכת ליניארית ממשית יש 0, 1 או אינסוף פתרונות, ואף פעם לא בדיוק 2.',
    },
    {
      id: 'morevars', unit: 'homog', title: 'יותר נעלמים ממשוואות בהומוגנית',
      statement: 'תהי \\(A\\) מטריצה \\(m\\times n\\) עם \\(n > m\\). הוכיחו שלמערכת \\(Ax=0\\) יש פתרון \\(x \\neq 0\\).',
      givens: [
        { t: '\\(A\\) מגודל \\(m \\times n\\)', ok: true }, { t: '\\(n > m\\)', ok: true }, { t: 'המערכת הומוגנית', ok: true },
        { t: 'השורות בלתי תלויות', ok: false, why: 'לא נתון ולא נחוץ. הטענה נכונה לכל \\(A\\) כזו.' },
      ],
      goal: [
        { t: 'קיים \\(x\\neq 0\\) עם \\(Ax = 0\\)', ok: true, why: 'נכון.' },
        { t: 'קיים פתרון', why: '\\(x=0\\) תמיד קיים. המטרה היא פתרון שונה מאפס.' },
      ],
      strategy: 'direct', strategyWhy: 'משתמשים בחסם על הדרגה כדי להראות שיש משתנה חופשי, ובונים ממנו פתרון.',
      tool: [
        { t: '\\(\\operatorname{rank}(A)\\le m\\) ומספר המשתנים החופשיים \\(= n - \\operatorname{rank}(A)\\)', ok: true, why: 'זה הכלי: בכל שורה מדורגת יש לכל היותר ציר אחד.' },
        { t: '\\(\\det A = 0\\)', why: '\\(A\\) אינה ריבועית, ולכן אין לה דטרמיננטה.' },
      ],
      chain: [
        'מערכת הומוגנית עקבית תמיד, ולכן \\(\\operatorname{rank}(A) = \\operatorname{rank}(A^*)\\).',
        'במטריצה מדורגת יש לכל היותר ציר אחד בכל שורה, ולכן \\(\\operatorname{rank}(A) \\le m\\).',
        'מספר המשתנים החופשיים הוא \\(n - \\operatorname{rank}(A) \\ge n - m \\ge 1\\).',
        'קובעים משתנה חופשי אחד ל־1 ואת שאר החופשיים ל־0, ומחשבים את המובילים. בפתרון שמתקבל רכיב אחד הוא 1, ולכן \\(x \\neq 0\\).',
      ],
      distractors: [
        { t: 'יש יותר נעלמים ממשוואות, ולכן אין פתרון.', why: 'שגוי: למערכת הומוגנית תמיד יש פתרון. מספר הנעלמים משפיע על מספר הפתרונות, לא על הקיום.' },
        { t: '\\(x = 0\\) פתרון, ולכן סיימנו.', why: 'צריך פתרון לא טריוויאלי.' },
      ],
      condition: 'התנאי \\(n>m\\) מספיק לקיום פתרון לא טריוויאלי, אבל לא הכרחי. גם כש־\\(n\\le m\\) ייתכן פתרון כזה, אם \\(\\operatorname{rank}(A) < n\\).',
    },
    {
      id: 'contra', unit: 'rank', title: 'דרגה של המורחבת גדולה יותר ← אין פתרון',
      statement: 'הוכיחו: אם \\(\\operatorname{rank}(A) < \\operatorname{rank}(A^*)\\), אז למערכת \\(Ax=b\\) אין פתרון.',
      givens: [
        { t: '\\(\\operatorname{rank}(A) < \\operatorname{rank}(A^*)\\)', ok: true },
        { t: 'פעולות שורה שומרות על קבוצת הפתרונות', ok: true },
        { t: '\\(m = n\\)', ok: false, why: 'לא נתון. הטענה נכונה לכל גודל.' },
      ],
      goal: [
        { t: 'אין וקטור \\(x\\) עם \\(Ax=b\\)', ok: true, why: 'נכון: זו טענת אי־קיום.' },
        { t: 'יש משתנים חופשיים', why: 'משתנים חופשיים רלוונטיים רק כשיש פתרון.' },
      ],
      strategy: 'contra', strategyWhy: 'טענת אי־קיום נוח להוכיח בשלילה: מניחים שיש פתרון ומגיעים לסתירה.',
      tool: [
        { t: 'צורה מדורגת: שורה \\((0\\ \\cdots\\ 0\\ |\\ c)\\) עם \\(c\\neq0\\)', ok: true, why: 'זה מה שההפרש בדרגות אומר במטריצה המדורגת.' },
        { t: 'כלל קרמר', why: 'לא רלוונטי כאן.' },
      ],
      chain: [
        'מדרגים את \\(A^*\\). פעולות שורה לא משנות את קבוצת הפתרונות.',
        'במדורגת של \\(A^*\\) יש ציר אחד יותר מאשר במדורגת של \\(A\\). הציר הנוסף נמצא בעמודת אגף ימין, ולכן זו שורה \\((0\\ \\cdots\\ 0\\ |\\ c)\\) עם \\(c\\neq0\\).',
        'נניח בשלילה ש־\\(s\\) פתרון. הצבה בשורה הזו נותנת \\(0\\cdot s_1+\\cdots+0\\cdot s_n = 0\\), ולכן \\(0 = c\\).',
        'זו סתירה ל־\\(c \\neq 0\\). לכן למערכת המדורגת אין פתרון, וגם למקורית, כי הקבוצות שוות.',
      ],
      distractors: [
        { t: '\\(\\operatorname{rank}(A)<\\operatorname{rank}(A^*)\\), ולכן יש משתנים חופשיים ואינסוף פתרונות.', why: 'משתנים חופשיים נובעים מ־\\(\\operatorname{rank}(A) < n\\), ורק כשהמערכת עקבית.' },
        { t: 'מציבים \\(x = 0\\) ומקבלים סתירה.', why: 'הצבת וקטור אחד מראה רק שהוא לא פתרון. צריך להראות שאף וקטור אינו פתרון.' },
      ],
      condition: 'הכיוון ההפוך נכון גם הוא: אם \\(\\operatorname{rank}(A)=\\operatorname{rank}(A^*)\\), יש פתרון. יחד מתקבל תנאי הכרחי ומספיק לעקביות.',
    },
    {
      id: 'structure', unit: 'homog', title: 'מבנה הפתרון הכללי: פרטי ועוד הומוגני',
      statement: 'יהי \\(x_p\\) פתרון של \\(Ax=b\\). הוכיחו: \\(\\{x : Ax = b\\} = \\{x_p + x_h : Ax_h = 0\\}\\).',
      givens: [
        { t: '\\(Ax_p = b\\)', ok: true },
        { t: 'למערכת ההומוגנית יש רק הפתרון הטריוויאלי', ok: false, why: 'לא נתון. הטענה נכונה בלי שום הנחה על ההומוגנית.' },
      ],
      goal: [
        { t: 'שוויון של שתי קבוצות', ok: true, why: 'נכון, ולכן צריך שתי הכלות.' },
        { t: 'ש־\\(x_p + x_h\\) פתרון', why: 'זה רק כיוון אחד (\\(\\supseteq\\)). צריך גם להראות שכל פתרון מתקבל כך.' },
      ],
      strategy: 'incl', strategyWhy: 'כל שוויון קבוצות מוכיחים בשתי הכלות.',
      tool: [
        { t: 'ליניאריות: \\(A(u \\pm v) = Au \\pm Av\\)', ok: true, why: 'זה הכלי בשני הכיוונים.' },
        { t: 'הפיכות של \\(A\\)', why: 'לא נתונה ולא נחוצה.' },
      ],
      chain: [
        '(\\(\\subseteq\\)) יהי \\(x\\) פתרון של \\(Ax=b\\). נגדיר \\(x_h = x - x_p\\).',
        '\\(Ax_h = Ax - Ax_p = b - b = 0\\), ולכן \\(x = x_p + x_h\\) עם \\(Ax_h = 0\\).',
        '(\\(\\supseteq\\)) יהי \\(x_h\\) עם \\(Ax_h=0\\). אז \\(A(x_p + x_h) = b + 0 = b\\).',
        'משתי ההכלות הקבוצות שוות.',
      ],
      distractors: [
        { t: 'מספיק להראות ש־\\(x_p + x_h\\) פתרון.', why: 'זו רק הכלה אחת. בלי הכיוון השני ייתכנו פתרונות שלא נתפסו.' },
        { t: 'נגדיר \\(x_h = x + x_p\\).', why: 'אז \\(Ax_h = 2b\\). ההגדרה הנכונה היא ההפרש.' },
      ],
      condition: 'בהנחה שהמערכת עקבית, כל הפתרונות הם פתרון פרטי ועוד כל פתרונות ההומוגנית, עם d=n−Rank(A) פרמטרים עצמאיים. במקרה של דרגת חופש אחת בלבד זו ההצדקה לכתיב \\(x = t\\,v + x_p\\): החלק \\(t\\,v\\) הוא הפתרון הכללי של ההומוגנית, ו־\\(x_p\\) הוא הווקטור הקבוע.',
    },
    {
      id: 'unique-hom', unit: 'rank', title: 'יחידות ב־\\(Ax=b\\) ← רק הטריוויאלי ב־\\(Ax=0\\)',
      statement: 'הוכיחו: אם ל־\\(Ax=b\\) יש פתרון יחיד, אז הפתרון היחיד של \\(Ax=0\\) הוא \\(x=0\\).',
      givens: [
        { t: 'ל־\\(Ax=b\\) יש פתרון \\(x_0\\)', ok: true }, { t: 'הפתרון \\(x_0\\) יחיד', ok: true },
        { t: '\\(A\\) ריבועית והפיכה', ok: false, why: 'לא נתון. הטענה נכונה גם למטריצה מלבנית.' },
      ],
      goal: [
        { t: 'אם \\(Au = 0\\) אז \\(u = 0\\)', ok: true, why: 'נכון: זה הניסוח של "רק הפתרון הטריוויאלי".' },
        { t: '\\(\\operatorname{rank}(A^*) = n + 1\\)', why: 'לא קשור, ואף לא אפשרי כשיש פתרון.' },
      ],
      strategy: 'contra', strategyWhy: 'מניחים שיש פתרון הומוגני \\(u\\neq0\\), ובונים ממנו פתרון שני ל־\\(Ax=b\\). זו סתירה ליחידות.',
      tool: [
        { t: 'פרטי ועוד הומוגני הוא פתרון', ok: true, why: 'בדיוק: \\(A(x_0+u)=b\\).' },
        { t: 'דטרמיננטה שונה מאפס', why: '\\(A\\) אינה בהכרח ריבועית.' },
      ],
      chain: [
        'יהי \\(x_0\\) הפתרון היחיד של \\(Ax=b\\).',
        'נניח בשלילה שיש \\(u\\neq0\\) עם \\(Au=0\\).',
        '\\(A(x_0 + u) = Ax_0 + Au = b + 0 = b\\), ולכן \\(x_0+u\\) פתרון של \\(Ax=b\\).',
        '\\(x_0 + u \\neq x_0\\) כי \\(u \\neq 0\\). קיבלנו שני פתרונות שונים, בסתירה ליחידות.',
        'לכן הפתרון היחיד של \\(Ax=0\\) הוא \\(x=0\\).',
      ],
      distractors: [
        { t: 'מכפילים ב־\\(A^{-1}\\) ומקבלים \\(u=0\\).', why: 'לא נתון ש־\\(A\\) הפיכה, וייתכן שאינה ריבועית.' },
        { t: 'כיוון ש־\\(x_0\\) יחיד, \\(x_0 = 0\\).', why: 'לא נכון: הפתרון היחיד של \\(Ax=b\\) יכול להיות כל וקטור.' },
      ],
      condition: 'הכיוון ההפוך לא נכון בלי תוספת: אם ל־\\(Ax=0\\) יש רק הפתרון הטריוויאלי, ייתכן של־\\(Ax=b\\) אין פתרון בכלל, למשל כשיש יותר משוואות מנעלמים. רק בתוספת קיום פתרון מקבלים יחידות.',
    },
  ];

  const shuffle = (arr, seed) => { const a = arr.slice(); let x = seed || 7; for (let i = a.length - 1; i > 0; i--) { x = (x * 1103515245 + 12345) & 0x7fffffff; const j = x % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function proofView(p, root) {
    const fb = feedback();
    const steps = h('div', {});
    let stage = 0, built = [];
    root.append(h('h1', { html: rich(p.title) }), h('div', { class: 'card', html: rich(`<b>הטענה:</b> ${p.statement}`) }), steps, fb.el);
    const stageCard = (title, ...kids) => h('div', { class: 'card' }, h('h3', { style: { marginTop: 0 } }, title), kids);
    function next() { stage++; fb.clear(); renderStage(); }
    function renderStage() {
      if (stage === 0) {
        const checks = p.givens.map(g => ({ g, el: h('input', { type: 'checkbox' }) }));
        steps.append(stageCard('1. מה נתון? סמנו את כל הנתונים, ורק אותם',
          checks.map(c => h('label', { class: 'row' }, c.el, h('span', { html: rich(c.g.t) }))),
          h('button', { class: 'btn primary', type: 'button', onclick() {
            const wrong = checks.filter(c => c.el.checked !== !!c.g.ok);
            if (!wrong.length) { fb.ok('נכון. אלה הנתונים, ושום הנחה נוספת לא נכנסה.'); checks.forEach(c => { c.el.disabled = true; }); this.disabled = true; setTimeout(next, 300); logAttempt({ kind: 'proof-stage', id: p.id, stage: 0, ok: true }); return; }
            const w = wrong[0];
            fb.no(w.g.ok ? 'חסר נתון שמופיע בטענה. קראו אותה שוב.' : `"${w.g.t}": ${w.g.why}`);
            logAttempt({ kind: 'proof-stage', id: p.id, stage: 0, ok: false });
          } }, 'בדיקה')));
      } else if (stage === 1 || stage === 3) {
        const list = stage === 1 ? p.goal : p.tool;
        const card = stageCard(stage === 1 ? '2. מה צריך להוכיח בדיוק?' : '4. איזה כלי או הגדרה יקדמו אותנו?');
        list.forEach(o => card.append(h('button', { class: 'btn choice', type: 'button', html: rich(o.t), onclick(e) {
          if (o.ok) { e.currentTarget.classList.add('right'); fb.ok(o.why || 'נכון.'); card.querySelectorAll('button').forEach(b => { b.disabled = true; }); setTimeout(next, 300); }
          else { e.currentTarget.classList.add('wrong'); fb.no(o.why); logMistake({ unit: p.unit, kind: 'concept', text: `הוכחה: ${p.title}`, why: o.why }); }
          logAttempt({ kind: 'proof-stage', id: p.id, stage, ok: !!o.ok });
        } })));
        steps.append(card);
      } else if (stage === 2) {
        const card = stageCard('3. איזו שיטת הוכחה מתאימה?');
        Object.entries(STRAT).forEach(([k, t]) => card.append(h('button', { class: 'btn choice', type: 'button', html: rich(t), onclick(e) {
          if (k === p.strategy) { e.currentTarget.classList.add('right'); fb.ok(p.strategyWhy); card.querySelectorAll('button').forEach(b => { b.disabled = true; }); setTimeout(next, 300); }
          else { e.currentTarget.classList.add('wrong'); fb.no(STRAT_WHY[k] || `השיטה הזו אפשרית לפעמים, אבל כאן היא לא הטבעית: ${p.strategyWhy}`); }
        } })));
        steps.append(card);
      } else if (stage === 4) {
        const pool = shuffle(p.chain.map((t, i) => ({ t, i })).concat(p.distractors.map(d => ({ t: d.t, bad: d.why }))), p.id.length * 31 + 5);
        const chainEl = h('ol', { class: 'chain' });
        const poolEl = h('div', {});
        const card = stageCard('5. בנו את שרשרת ההוכחה: בחרו בכל פעם את הצעד הבא', chainEl, h('p', { class: 'note' }, 'צעדים אפשריים, חלקם מטעים:'), poolEl);
        const drawPool = () => {
          poolEl.innerHTML = '';
          pool.filter(o => !o.used).forEach(o => poolEl.append(h('button', { class: 'btn choice', type: 'button', html: rich(o.t), onclick(e) {
            if (o.bad) { e.currentTarget.classList.add('wrong'); fb.no(`צעד שגוי: ${o.bad}`); logMistake({ unit: p.unit, kind: 'concept', text: `הוכחה: ${p.title}`, why: o.bad }); return; }
            const evaluation = ProofLogic.evaluate(p, built, o.i);
            if (!evaluation.accepted) { fb.info(evaluation.text); return; }
            o.used = true; built.push(o.i); chainEl.append(h('li', { html: rich(o.t) })); fb.ok(evaluation.text);
            if (ProofLogic.complete(p, built)) { poolEl.innerHTML = ''; setTimeout(next, 300); } else drawPool();
          } })));
        };
        drawPool();
        steps.append(card);
      } else {
        steps.append(writeup(p, true));
        store.set(`proof.${p.id}`, true);
        logAttempt({ kind: 'proof-done', id: p.id });
      }
    }
    root.append(h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onclick(e) { e.currentTarget.disabled = true; root.append(writeup(p, false)); } }, 'הצג את ההוכחה המלאה (מדלג על הבנייה)')));
    renderStage();
  }
  function writeup(p, earned) {
    const result = h('div', { class: 'card' },
      h('h3', { style: { marginTop: 0 } }, earned ? 'ההוכחה שבניתם, בנוסח מבחן' : 'ההוכחה המלאה, בנוסח מבחן'),
      h('ol', { class: 'chain' }, p.chain.map(t => h('li', { html: rich(t) }))),
      h('p', { html: rich('∎') }),
      h('div', { class: 'intu', html: rich(`<b>הכרחי ומספיק / למה התנאים חשובים</b>${p.condition}`) }));
    if(p.id==='structure' && UI.familyView) result.append(UI.familyView());
    return result;
  }

  function proofsHome(root, unitFilter) {
    root.append(h('h1', {}, 'מעבדת הוכחות'),
      h('div', { class: 'card', html: rich('כל הוכחה נבנית בחמישה שלבים: <b>נתונים</b> (מה מותר להניח), <b>מטרה</b> (מה בדיוק להראות), <b>שיטה</b> (ישירה, בשלילה או שתי הכלות), <b>כלי</b> (הגדרה או משפט), ו<b>שרשרת</b>. בשרשרת כל צעד נובע מהקודמים. דוגמה מספרית עוזרת לאינטואיציה, אבל אינה הוכחה.') }));
    const list = PROOFS.filter(p => !unitFilter || p.unit === unitFilter);
    root.append(h('div', { class: 'grid-units' }, list.map(p => h('a', { class: 'ucard', href: `#/proofs/${p.id}` }, h('div', { class: 'tag' }, store.get(`proof.${p.id}`, false) ? 'נבנתה בדפדפן הזה' : 'הוכחה מודרכת'), h('h3', { html: rich(p.title) }), h('p', { class: 'note', html: rich(p.statement) })))));
  }

  window.Proofs = { PROOFS, proofView, proofsHome };
})();
