import{_ as H,u as x,q as u,j as b,x as X,a0 as K,o as i,c as r,k as t,H as A,l as m,a as p,t as s,F as y,C as g,a4 as B,a7 as $,a6 as Z,n as z,e as F,g as ee}from"./framework.DJvU4tJq.js";import{D as ne,P as J,a as ae,R as se}from"./theme.D_ZGld8W.js";const S=[{no:1,z:"一年有几份年报",e:"Count annual filings",hz:"把起始年份从 2012 改到 2013，看看少了几行。",he:"Move the start year from 2012 to 2013. How many rows disappear?",sql:`SELECT code, COUNT(*) AS n,
       MIN(fy) AS first_year, MAX(fy) AS last_year,
       COUNT(DISTINCT accession) AS filings
FROM annual
WHERE fy >= 2012
GROUP BY code
ORDER BY code;`},{no:2,z:"同行的利润率",e:"Compare margins",hz:"把财年改为 2023，比较最高值属于谁。",he:"Change the fiscal year to 2023 and find the leader.",sql:`SELECT code, fy, available,
       ROUND(100.0 * operating_usd /
             NULLIF(revenue_usd, 0), 3) AS margin_pct
FROM annual
WHERE fy = 2024
ORDER BY margin_pct DESC, code;`},{no:3,z:"少了一年怎么办",e:"Mind the missing year",hz:"删去模拟缺年条件，再看 2022 年同比。",he:"Restore the excluded year and inspect 2022 growth.",sql:`WITH seq AS (
  SELECT code, fy, revenue_usd,
         LAG(fy) OVER w AS prev_fy,
         LAG(revenue_usd) OVER w AS prior
  FROM annual
  WHERE code = 'PEP' AND fy <> 2021
  WINDOW w AS (PARTITION BY code ORDER BY fy)
)
SELECT fy, prev_fy,
       CASE WHEN prev_fy = fy - 1
            THEN ROUND(100.0*(revenue_usd-prior)
                       / NULLIF(prior, 0), 3)
       END AS yoy_pct
FROM seq WHERE fy >= 2019
ORDER BY fy;`},{no:4,z:"报价日与代码",e:"Look up a ticker",hz:"改成 2024 年最后一天。BOT 还在哪个市场有效？",he:"Try the last day of 2024. Which venues still use BOT?",sql:`WITH input(d) AS (VALUES ('2025-01-01'))
SELECT i.issuer_id, l.venue, h.listing_id,
       l.instrument_id, h.symbol
FROM symbol_history h
JOIN listing l USING(listing_id)
JOIN instrument i USING(instrument_id)
CROSS JOIN input
WHERE h.symbol='BOT' AND h.valid_from<=d
  AND (h.valid_to IS NULL OR d<h.valid_to)
ORDER BY l.venue, h.listing_id;`},{no:5,z:"一笔收入变三笔",e:"One sale counted three times",hz:"这个查询故意犯错。试着去掉两张维表，改用 EXISTS。",he:"This query contains a mistake. Replace the expanding joins with EXISTS.",sql:`SELECT h.issuer_id, COUNT(*) AS copies,
       SUM(h.amount) AS reported_by_join
FROM history h
JOIN instrument i ON i.issuer_id=h.issuer_id
JOIN listing l ON l.instrument_id=i.instrument_id
WHERE h.issuer_id='LAB' AND h.metric_id='sales'
  AND h.source_id='LAB-24' AND h.end_on='2024-12-31'
GROUP BY h.issuer_id;`},{no:6,z:"只问有没有挂牌",e:"Use a semijoin",hz:"对照上题，检查公司有三个挂牌时收入为何只算一次。",he:"Compare with Q5. Why does income appear once for three listings?",sql:`SELECT h.issuer_id, h.amount, h.currency
FROM history h
WHERE h.issuer_id='LAB' AND h.metric_id='sales'
  AND h.source_id='LAB-24' AND h.end_on='2024-12-31'
  AND EXISTS (
    SELECT 1 FROM instrument i
    JOIN listing l USING(instrument_id)
    WHERE i.issuer_id=h.issuer_id
  );`},{no:7,z:"更正何时可见",e:"When a correction appears",hz:"把观察日改成 3 月 10 日和 14 日，留意两条记录何时一致。",he:"Move the date to March 10 and 14. When do the two views agree?",sql:`WITH modes(mode) AS (VALUES ('public'),('local')),
cut(d) AS (VALUES ('2025-03-12')),
ranked AS (
  SELECT mode, d, source_id, amount, available_on, recorded_on,
         ROW_NUMBER() OVER (
           PARTITION BY mode
           ORDER BY available_on DESC, filed DESC, source_id DESC
         ) AS rn
  FROM history CROSS JOIN modes CROSS JOIN cut
  WHERE issuer_id='LAB' AND metric_id='sales'
    AND start_key='2024-01-01' AND end_on='2024-12-31'
    AND scope='group' AND member='all' AND currency='USD'
    AND map_version='v1' AND available_on<=d
    AND (mode='public' OR recorded_on<=d)
)
SELECT mode, d, source_id, amount, available_on, recorded_on
FROM ranked WHERE rn=1 ORDER BY mode;`},{no:8,z:"更正只改了收入",e:"A partial amendment",hz:"尝试只保留最新一份文件，观察营业利润会怎样。",he:"Keep only the most recent filing and inspect operating income.",sql:`WITH candidates AS (
  SELECT metric_id, amount, source_id,
         ROW_NUMBER() OVER (
           PARTITION BY metric_id
           ORDER BY available_on DESC, filed DESC, source_id DESC
         ) AS rn
  FROM history
  WHERE issuer_id='LAB' AND metric_id IN ('sales','op')
    AND start_key='2024-01-01' AND end_on='2024-12-31'
    AND scope='group' AND member='all' AND currency='USD'
    AND map_version='v1' AND available_on<='2025-03-14'
    AND recorded_on<='2025-03-14'
)
SELECT a.source_id AS sales_src, b.source_id AS op_src,
       a.amount AS sales, b.amount AS op,
       ROUND(100.0*b.amount/NULLIF(a.amount,0),4) AS margin_pct
FROM candidates a LEFT JOIN candidates b
  ON b.metric_id='op' AND b.rn=1
WHERE a.metric_id='sales' AND a.rn=1;`},{no:9,z:"持仓何时公开",e:"Holdings disclosure",hz:"改为 4 月 25 日。如果没有记录，是否一定空仓？",he:"Use April 25. Does an empty result imply an empty portfolio?",sql:`WITH input(d) AS (VALUES ('2025-04-26'))
SELECT doc.issuer_id AS fund_id, h.portfolio_on,
       doc.available_on, h.instrument_id,
       h.quantity, h.weight_ppm/10000.0 AS weight_pct
FROM holding h
JOIN document doc ON h.report_id=doc.source_id
CROSS JOIN input
WHERE doc.issuer_id='FND' AND h.portfolio_on='2025-03-31'
  AND doc.available_on<=d AND doc.recorded_on<=d
ORDER BY h.instrument_id;`},{no:10,z:"价格为何减半",e:"A price cut in half",hz:"对照一股旧股能换到几股新股。跨市场连表为何危险？",he:"Inspect shares received per old share. Why keep one listing throughout?",sql:`SELECT b.listing_id, b.trade_day,
       p.close_cents AS old_px, b.close_cents AS new_px,
       a.shares_new, a.shares_old,
       1.0*b.close_cents/p.close_cents-1 AS raw_return,
       (1.0*b.close_cents*a.shares_new/a.shares_old
        + a.cash_old_cents)/p.close_cents-1 AS adjusted
FROM bar b
JOIN listing l USING(listing_id)
JOIN corporate_action a ON a.instrument_id=l.instrument_id
  AND a.ex_date=b.trade_day AND a.currency=l.quote_ccy
JOIN bar p ON p.listing_id=b.listing_id
  AND p.source=b.source AND p.series=b.series
  AND p.trade_day='2025-04-01'
WHERE b.series='raw' AND b.trade_day='2025-04-02'
  AND b.listing_id='L1';`},{no:11,z:"年报和讨论段落",e:"Match text to a filing",hz:"将 LEFT JOIN 换成 JOIN，看哪些年份消失。",he:"Change LEFT JOIN to JOIN. Which years vanish?",sql:`SELECT a.fy, COUNT(*) AS annual_rows,
       COUNT(m.accession) AS text_rows,
       SUM(m.hits) AS matched_sentences
FROM annual a
LEFT JOIN discussion m ON a.code=m.code
  AND a.fy=m.fy AND a.accession=m.accession
GROUP BY a.fy
ORDER BY a.fy;`},{no:12,z:"一个截面的三列特征",e:"A feature snapshot",hz:"切换到 2023 财年，把判断日改到 2024-06-30。",he:"Try FY2023 and move the decision date to 2024-06-30.",sql:`WITH inputs(fy,d) AS (VALUES (2022,'2023-06-30'))
SELECT a.code, a.fy,
       ROUND(1.0*a.operating_usd/a.revenue_usd,6) AS margin,
       ROUND(1.0*a.revenue_usd/p.revenue_usd-1,6) AS growth,
       ROUND(1.0*m.hits/m.sentences,6) AS pressure
FROM annual a JOIN inputs i ON i.fy=a.fy
JOIN annual p ON p.code=a.code AND p.fy=a.fy-1
JOIN discussion m ON a.code=m.code
  AND m.fy=a.fy AND m.accession=a.accession
WHERE a.available<=i.d AND p.available<=i.d
  AND p.revenue_usd>0 AND a.revenue_usd>0 AND m.sentences>0
ORDER BY a.code;`},{no:13,z:"今天能知道几份答案",e:"How many labels are known?",hz:"把观察日改成 2023-02-15。2021 财年的预测中，有几个已经能评分？",he:"Try February 15, 2023. How many forecasts based on FY2021 can be scored?",sql:`WITH config(d) AS (VALUES ('2023-06-30')),
x AS (
  SELECT a.code, a.fy, d,
         ((a.fy+1)||'-06-30') AS origin
  FROM annual a CROSS JOIN config
  JOIN annual p ON p.code=a.code AND p.fy=a.fy-1
  JOIN discussion m ON m.code=a.code AND m.fy=a.fy
    AND m.accession=a.accession
  WHERE p.available<=((a.fy+1)||'-06-30')
    AND a.available<=((a.fy+1)||'-06-30')
    AND m.sentences>0 AND ((a.fy+1)||'-06-30')<=d
)
SELECT x.fy, COUNT(*) AS eligible,
       COUNT(y.available) AS known_targets
FROM x LEFT JOIN annual y
  ON y.code=x.code AND y.fy=x.fy+1
  AND y.available>x.origin AND y.available<=x.d
GROUP BY x.fy ORDER BY x.fy;`},{no:14,z:"平均利润率该怎么算",e:"Which average margin?",hz:"换一年，对比按公司等权与按收入加权的结果。",he:"Change the year. Compare equal and revenue weights.",sql:`SELECT fy,
       ROUND(AVG(100.0*operating_usd/revenue_usd),4) AS equal_pct,
       ROUND(100.0*SUM(operating_usd)/SUM(revenue_usd),4) AS pooled_pct
FROM annual
WHERE fy=2024 AND revenue_usd>0
GROUP BY fy;`},{no:15,z:"峰值必须在前",e:"The peak must come first",hz:"把最后一行改成 200，再看过去的回撤是否改变。",he:"Change the last mark to 200. Should past drawdowns change?",sql:`WITH path(t,wealth) AS (
  VALUES (0,100.0),(1,125.0),(2,100.0),(3,80.0),(4,105.0)
), high AS (
  SELECT t, wealth, MAX(wealth) OVER (
    ORDER BY t ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  ) AS peak
  FROM path
)
SELECT t, wealth, peak, ROUND(100*(wealth/peak-1),3) AS dd_pct
FROM high ORDER BY t;`}],te=["aria-label"],oe={class:"h"},ie=["value","aria-label"],re=["value"],le={class:"help"},ue={class:"wrap"},de=["rows","wrap"],ce={class:"buttons"},he={"aria-live":"polite",class:"output"},_e={key:0},me={key:1,class:"changed"},Ne={key:2,class:"error",role:"alert"},pe={class:"h"},Ee={key:0,class:"status"},ye=["aria-label"],Se={class:"status"},Ae={__name:"SqlBench",setup(O){const{lang:T}=x(),n=(e,a)=>T.value.startsWith("en")?a:e,c=u(!1),L=u(!1),v=u(null),N=u(1),l=u(null),Y=u(null),w=u(null),f=u(!1),I=u(""),U=u(S.map(e=>e.sql)),R=b(()=>S[N.value-1]),h=b({get:()=>U.value[N.value-1],set:e=>U.value[N.value-1]=e}),V=b(()=>h.value!==R.value.sql);let d,k;const W=b(()=>{var a;const e=(a=l.value)==null?void 0:a.error;return e?{SINGLE_SELECT:n("请从 SELECT 或 WITH 开始，每次写一条查询，分号只能出现在末尾。","Use one statement starting with SELECT or WITH. Only a final semicolon is supported."),COLUMN_LIMIT:n("请将输出缩减到 28 列以内。","Please limit the result to 28 columns."),TIME:n("查询超时，已结束这次运行。缩小连接的范围再试。","Query timed out. Narrow the join and try again."),STOP:n("已停止。","Stopped."),NO_DATABASE:n("无法读取随书数据库。请从本地站点打开本页。","The bundled data could not be read. Use the local site."),ENGINE:n("无法启动本地 SQLite。请确认使用本地网址打开本页，也可在终端运行随书脚本。","Local SQLite could not start. Open the local URL or use the supplied Python script.")}[e]||e:""});function _(e){clearTimeout(k),d==null||d.terminate(),d=void 0,l.value=e,e!=null&&e.names&&requestAnimationFrame(C),f.value=!1}function E(){_(null),I.value=h.value,f.value=!0;try{const e=new Worker(ee("/sql/practice.js"));d=e,e.onmessage=a=>{d===e&&_(a.data)},e.onerror=a=>{a.preventDefault(),d===e&&_({error:"ENGINE"})},k=setTimeout(()=>{d===e&&_({error:"TIME"})},6500),e.postMessage(I.value)}catch{_({error:"ENGINE"})}}function P(){h.value=R.value.sql,E()}function M(e){!Number.isInteger(e)||e<1||e>S.length||(N.value=e,E())}function q(e){var a;M(e.detail),(a=w.value)==null||a.scrollIntoView({block:"start",behavior:"instant"})}function G(e){(e.ctrlKey||e.metaKey)&&e.key==="Enter"&&!e.isComposing&&(e.preventDefault(),E())}function C(){var e,a;L.value=((e=v.value)==null?void 0:e.scrollWidth)>((a=v.value)==null?void 0:a.clientWidth)+2}return X(()=>{c.value=window.innerWidth<720;const e=Number(new URLSearchParams(location.search).get("task"));Number.isInteger(e)&&e>0&&e<=S.length&&(N.value=e),window.addEventListener("book-query",q),window.addEventListener("resize",C),E()}),K(()=>{window.removeEventListener("book-query",q),window.removeEventListener("resize",C),_(null)}),(e,a)=>(i(),r("section",{ref_key:"form",ref:w,class:"lab bench","aria-label":n("交互式 SQL","Interactive SQL")},[t("div",oe,[t("b",null,[A(m(ne),{size:18}),a[4]||(a[4]=p(" SQLite",-1))]),t("span",null,s(n("只读练习库 · 本机运行","Local practice database · read only")),1)]),t("select",{value:N.value,"aria-label":n("选择实验","Choose a query"),onChange:a[0]||(a[0]=o=>M(Number(o.target.value)))},[(i(!0),r(y,null,g(m(S),o=>(i(),r("option",{key:o.no,value:o.no},s(String(o.no).padStart(2,"0"))+"　"+s(n(o.z,o.e)),9,re))),128))],40,ie),t("div",le,s(n(R.value.hz,R.value.he)),1),t("label",ue,[B(t("input",{type:"checkbox","onUpdate:modelValue":a[1]||(a[1]=o=>c.value=o)},null,512),[[$,c.value]]),p(s(n("自动换行","Wrap lines")),1)]),B(t("textarea",{spellcheck:"false",ref_key:"editor",ref:Y,rows:Math.min(13,Math.max(5,h.value.split(`
`).length)),"onUpdate:modelValue":a[2]||(a[2]=o=>h.value=o),onKeydown:G,maxlength:"16001","aria-label":"SQL",autocapitalize:"off",autocomplete:"off",autocorrect:"off",class:z({wrapped:c.value}),wrap:c.value?"soft":"off"},null,42,de),[[Z,h.value]]),t("div",ce,[f.value?(i(),r("button",{key:1,class:"ok",onClick:a[3]||(a[3]=o=>_({error:"STOP"}))},[A(m(ae),{size:15}),p(s(n("停止","Stop")),1)])):(i(),r("button",{key:0,class:"ok",onClick:E},[A(m(J),{size:15}),p(s(n("运行查询","Run SQL")),1)])),t("button",{class:"restore",onClick:P},[A(m(se),{size:15}),p(s(n("还原示例","Reset query")),1)]),t("small",null,s(n("也可按","Or press"))+" Ctrl / ⌘ + Enter",1)]),t("div",he,[f.value?(i(),r("div",_e,s(n("正在本机运行…","Running locally…")),1)):l.value&&I.value!==h.value?(i(),r("div",me,s(n("已修改，请重新运行以查看新结果。","Edited. Run the query again for updated results.")),1)):W.value?(i(),r("div",Ne,s(W.value),1)):l.value?(i(),r(y,{key:3},[t("div",pe,[t("b",null,s(n("查询结果","Query result")),1),t("span",null,s(l.value.rows.length)+s(l.value.cut?"+":"")+" "+s(n("行","rows"))+"　"+s(l.value.names.length)+" "+s(n("列","columns")),1)]),L.value?(i(),r("div",Ee,"↔ "+s(n("左右滑动查看全部列","Scroll sideways for more columns")),1)):F("",!0),t("div",{ref_key:"scrollbox",ref:v,class:"scrollbox",role:"region",tabindex:"0","aria-label":n("查询结果","Query result")},[t("table",null,[t("thead",null,[t("tr",null,[(i(!0),r(y,null,g(l.value.names,o=>(i(),r("th",{key:o},s(o),1))),128))])]),t("tbody",null,[(i(!0),r(y,null,g(l.value.rows,(o,Q)=>(i(),r("tr",{key:Q},[(i(!0),r(y,null,g(o,(D,j)=>(i(),r("td",{key:j,class:z({numeric:typeof D=="number",empty:D==null})},s(D===null?"NULL":D),3))),128))]))),128))])])],8,ye),t("div",Se,s(l.value.cut?n("只显示前 150 行。","First 150 rows only."):l.value.rows.length?V.value?n("已按修改后的语句运行。","Your edited query ran."):n("示例输出。试着改一处再运行。","Try changing one condition and run it again."):n("未找到满足条件的记录。","No rows meet these conditions.")),1)],64)):F("",!0)])],8,te))}},De=H(Ae,[["__scopeId","data-v-683b5662"]]),Oe={class:"open-sql","data-shared":""},ve={__name:"SqlTask",props:{number:String},setup(O){const{lang:T}=x(),n=O;function c(){window.dispatchEvent(new CustomEvent("book-query",{detail:+n.number}))}return(L,v)=>(i(),r("div",Oe,[t("button",{onClick:c},[A(m(J),{size:14}),p(s(m(T).startsWith("en")?"Try query "+O.number+" in the editor":"打开第 "+O.number+" 题的查询窗口"),1)])]))}},be=H(ve,[["__scopeId","data-v-435d286a"]]);export{De as S,be as a};
