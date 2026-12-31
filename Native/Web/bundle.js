(()=>{var Ul=Object.defineProperty;var Gl=(e,n,t)=>n in e?Ul(e,n,{enumerable:!0,configurable:!0,writable:!0,value:t}):e[n]=t;var me=(e,n,t)=>Gl(e,typeof n!="symbol"?n+"":n,t);var jn={x:0,y:0,attention:0},ql=.12,aa=.3,jl=1,Hl=160;function sa(e,n,t={x:.5,y:.5}){let o=Math.max(n.width,n.height,Hl)*jl,r=(e.x-(n.left+n.width*t.x))/o,a=(e.y-(n.top+n.height*t.y))/o,s=Math.hypot(r,a);if(!Number.isFinite(s)||s<1e-9)return{x:0,y:0};let i=Math.tanh(s)/s;return{x:r*i,y:a*i}}function ia(e,n,t,o){let r=n?{x:n.x,y:n.y,attention:1}:jn,a=Math.max(0,Math.min(t,.1)),s=u=>o?1:1-Math.exp(-a/u),i=s(n?ql:aa),l={x:e.x+(r.x-e.x)*i,y:e.y+(r.y-e.y)*i,attention:e.attention+(r.attention-e.attention)*s(aa)},c=Math.abs(r.x-l.x)>.002||Math.abs(r.y-l.y)>.002||Math.abs(r.attention-l.attention)>.002;return{state:c?l:r,moving:c}}function la(e){let n=Math.min(1,Math.max(0,e.attention));return n>0?{x:e.x,y:e.y,weight:n*n*(3-2*n)}:void 0}var Wl=Math.PI*2,xe=e=>{let n=Math.round(e*100)/100;return(Object.is(n,-0)?0:n).toString()},ca=e=>`M${xe(e)} 0A${xe(e)} ${xe(e)} 0 1 1 ${xe(-e)} 0A${xe(e)} ${xe(e)} 0 1 1 ${xe(e)} 0Z`,Go=(e,n)=>{let t=e/2,o=n/2-t;return`M${xe(-t)} ${xe(-o)}A${xe(t)} ${xe(t)} 0 0 1 ${xe(t)} ${xe(-o)}L${xe(t)} ${xe(o)}A${xe(t)} ${xe(t)} 0 0 1 ${xe(-t)} ${xe(o)}Z`},ua={id:"bang",parts({unit:e,time:n,still:t}){let o=.21*e,r=.5*e,a=.115*e,s=.1*e,i=r+s+2*a,l=t?1:(n%2.6+2.6)%2.6/2.6,c=l<.3?l/.3:1,u=t?0:Math.sin(Math.PI*c),m=t?0:.2*Math.sin(Wl*3*c)*(1-c),f=-.09*e*u,d=-i/2+r/2,h=i/2-a;return[{shape:"bar",d:Go(o,r),box:{x:-o/2,y:-r/2,w:o,h:r},x:0,y:d+f,turn:m,scale:1,round:!0},{shape:"dot",d:ca(a),box:{x:-a,y:-a,w:2*a,h:2*a},x:0,y:h+f*.45,turn:m,scale:1,round:!0}]}},ma={id:"dots",parts({unit:e,time:n,still:t}){let o=.1*e,r=.31*e;return[0,1,2].map(a=>{let s=t?0:((n-a*.17)%1.25+1.25)%1.25/1.25,i=s<.4?Math.sin(Math.PI*(s/.4)):0;return{shape:"dot3",d:ca(o),box:{x:-o,y:-o,w:2*o,h:2*o},x:(a-1)*r,y:-.16*e*i,turn:0,scale:1+.12*i,round:!0}})}};function fa(e,n,t){let o=(a,s)=>{var i,l;return(l=(i=a.find(c=>c.mark.id===s))==null?void 0:i.weight)!=null?l:0};return[...n,...e.filter(a=>!n.some(s=>s.mark.id===a.mark.id))].map(a=>a.mark).map(a=>({mark:a,weight:t(o(e,a.id),o(n,a.id))})).filter(a=>a.weight>0).sort((a,s)=>a.mark.id<s.mark.id?-1:a.mark.id>s.mark.id?1:0)}function da(e){if(!Array.isArray(e))return[];let n=[];for(let t of e){let o=t==null?void 0:t.mark,r=t==null?void 0:t.weight;typeof(o==null?void 0:o.id)!="string"||typeof o.parts!="function"||typeof r!="number"||!(r>0)||n.some(a=>a.mark.id===o.id)||n.push({mark:o,weight:Math.min(1,r)})}return n.sort((t,o)=>t.mark.id<o.mark.id?-1:t.mark.id>o.mark.id?1:0)}function ha(e){if(!Array.isArray(e))return[];let n=(o,r)=>typeof o=="number"&&Number.isFinite(o)?o:r,t=[];for(let o of e){if(typeof o!="object"||o===null)continue;let{shape:r,d:a,box:s}=o;typeof r!="string"||typeof a!="string"||a===""||typeof s!="object"||s===null||![s.x,s.y,s.w,s.h].every(Number.isFinite)||!(s.w>0&&s.h>0)||t.push({...o,shape:r,d:a,box:s,x:n(o.x,0),y:n(o.y,0),turn:n(o.turn,0),scale:n(o.scale,1)})}return t}function oe(e,n){let t=(e^Math.imul(n|0,2654435761))>>>0;return t=Math.imul(t^t>>>16,2246822507),t=Math.imul(t^t>>>13,3266489909),t^=t>>>16,(t>>>0)/4294967296}function dt(e,n){let r=Math.floor(n/4.2),a=0;for(let s of[r-1,r]){let i=s*4.2+.5+oe(e,s*2)*2.9,l=oe(e,s*2+1)>.8?[i,i+.34]:[i];for(let c of l){let u=(n-c)/.19;u>0&&u<1&&(a=Math.max(a,Math.sin(Math.PI*u)))}}return a}var ye=Math.PI*2,Fe=(e,n,t)=>Math.min(t,Math.max(n,e)),Ho=e=>e-Math.floor(e),N=e=>{let n=Math.round(e*100)/100;return(Object.is(n,-0)?0:n).toString()},Wn=(...e)=>`M${e.map(([n,t])=>`${N(n)} ${N(t)}`).join("L")}Z`,te=(e,n=e,t=0,o=0,r=!1)=>{let a=.5523*e,s=.5523*n,i=(l,c)=>`${N(t+(r?-l:l))} ${N(o+c)}`;return`M${i(0,-n)}C${i(a,-n)} ${i(e,-s)} ${i(e,0)}C${i(e,s)} ${i(a,n)} ${i(0,n)}C${i(-a,n)} ${i(-e,s)} ${i(-e,0)}C${i(-e,-s)} ${i(-a,-n)} ${i(0,-n)}Z`},Gt=(e,n,t,o=0,r=0)=>{let a=e/2,s=n/2,i=(l,c)=>`${N(o+l)} ${N(r+c)}`;return`M${i(-a+t,-s)}L${i(a-t,-s)}Q${i(a,-s)} ${i(a,-s+t)}L${i(a,s-t)}Q${i(a,s)} ${i(a-t,s)}L${i(-a+t,s)}Q${i(-a,s)} ${i(-a,s-t)}L${i(-a,-s+t)}Q${i(-a,-s)} ${i(-a+t,-s)}Z`},se=(e,...n)=>n.slice(1).map((t,o)=>{let r=n[o],a=Math.hypot(t[0]-r[0],t[1]-r[1])||1,s=e/2,i=(t[0]-r[0])/a*s,l=(t[1]-r[1])/a*s,c=(m,f)=>`${N(m)} ${N(f)}`,u=1.32;return`M${c(r[0]+l,r[1]-i)}L${c(t[0]+l,t[1]-i)}C${c(t[0]+l+i*u,t[1]-i+l*u)} ${c(t[0]-l+i*u,t[1]+i+l*u)} ${c(t[0]-l,t[1]+i)}L${c(r[0]-l,r[1]+i)}C${c(r[0]-l-i*u,r[1]+i-l*u)} ${c(r[0]+l-i*u,r[1]-i-l*u)} ${c(r[0]+l,r[1]-i)}Z`}).join(""),vn=(e,n,t,o,r=7,a=0,s=0)=>se(e,...Array.from({length:r+1},(i,l)=>{let c=(t+(o-t)*l/r)*Math.PI/180;return[a+Math.cos(c)*n,s+Math.sin(c)*n]})),pa=(e,n=4,t=.36)=>{let o="";for(let r=0;r<n;r++){let a=ye*r/n-Math.PI/2,s=a+Math.PI/n,i=a+ye/n;r||(o=`M${N(Math.cos(a)*e)} ${N(Math.sin(a)*e)}`),o+=`Q${N(Math.cos(s)*e*t)} ${N(Math.sin(s)*e*t)} ${N(Math.cos(i)*e)} ${N(Math.sin(i)*e)}`}return`${o}Z`},qo=e=>Wn(...Array.from({length:10},(n,t)=>{let o=Math.PI*t/5-Math.PI/2,r=t%2?e*.5:e;return[Math.cos(o)*r,Math.sin(o)*r]})),Zl="M0 5.4C-2.2 3.4 -6 0.8 -6 -2.2C-6 -4.6 -4.4 -5.8 -2.8 -5.8C-1.6 -5.8 -0.6 -5.2 0 -4C0.6 -5.2 1.6 -5.8 2.8 -5.8C4.4 -5.8 6 -4.6 6 -2.2C6 0.8 2.2 3.4 0 5.4Z",xn="M0 -5C1 -2.8 3 -0.6 3 1.6C3 3.6 1.7 4.8 0 4.8C-1.7 4.8 -3 3.6 -3 1.6C-3 -0.6 -1 -2.8 0 -5Z",jo=`${te(3.4,3.2,-2.6,.8)}${te(3.8,3.8,1,-.6)}${te(2.6,2.5,4.4,1.3)}`,ya="M0.6 -7.5C1.6 -4.4 5 -2.4 5 1.8C5 5 2.8 7 0 7C-2.8 7 -5 5 -5 2C-5 0 -4 -1.4 -2.8 -2.6C-2.4 -1.6 -2 -1.2 -1.4 -1C-0.6 -3 -1 -5.4 0.6 -7.5Z",Kl="M0.3 -3.4C1 -1.8 2.5 -0.8 2.5 1.2C2.5 2.8 1.4 3.6 0 3.6C-1.4 3.6 -2.5 2.8 -2.5 1.2C-2.5 -0.6 -0.6 -1.6 0.3 -3.4Z",Ql=`${te(3.1,2.5,-2.4,4.6)}${se(1.5,[0,4.4],[0,-5.6])}M-0.7 -6.3C1.6 -5.6 4.8 -4.4 4.4 0.4C3.4 -1.4 1.6 -2 -0.7 -2.2Z`,ba=`${te(2.8,2.3,-5,4.6)}${te(2.8,2.3,3.6,3.2)}${se(1.4,[-2.9,4.4],[-2.9,-4.4])}${se(1.4,[5.7,3],[5.7,-5.8])}${Wn([-3.6,-5.2],[6.4,-6.8],[6.4,-3.6],[-3.6,-2])}`,xa=se(1.9,[-2.7,-3.1],[2.7,-3.1],[-2.7,3.1],[2.7,3.1]),va="M-1.7 -7.2C-1.7 -9.4 1.7 -9.4 1.7 -7.2L1.1 0.6C1 2 -1 2 -1.1 0.6Z",Jl=`${vn(2.4,3.5,-190,60,8,0,-3.4)}${se(2.4,[1.7,-.4],[0,1.4],[0,2.4])}`,ec="M-7.4 7.4L-6.4 3.4L3.4 -6.4C4 -7 5 -7 5.6 -6.4L6.4 -5.6C7 -5 7 -4 6.4 -3.4L-3.4 6.4Z",tc=`${te(6,6)}${te(4.2,4.2,0,0,!0)}`,nc=`${se(2.4,[0,-2],[0,10])}`,oc="M-7 -3.4C-7 -6 -4.8 -7.4 -3.2 -6.6L-1.6 -4C-1 -3 -1.6 -2.4 -2.4 -1.6C-1.6 0.4 -0.4 1.6 1.6 2.4C2.4 1.6 3 1 4 1.6L6.6 3.2C7.4 4.8 6 7 3.4 7C-2 6.6 -6.6 2 -7 -3.4Z",rc="M-2.4 5.2L-2.4 3.6C-3.6 2.4 -5.2 1 -5.2 -1.8C-5.2 -4.8 -2.8 -7 0 -7C2.8 -7 5.2 -4.8 5.2 -1.8C5.2 1 3.6 2.4 2.4 3.6L2.4 5.2Z",ac=[0,60,120].map(e=>{let n=e*Math.PI/180,t=Math.cos(n),o=Math.sin(n),r=(a,s)=>[a*t-s*o,a*o+s*t];return se(1.3,r(-6,0),r(6,0))+[-1,1].map(a=>se(1.1,r(a*5.4,-2),r(a*3.4,0),r(a*5.4,2))).join("")}).join(""),sc=[0,90,180,270].map(e=>{let n=e*Math.PI/180,t=Math.cos(n),o=Math.sin(n),r=(a,s)=>[a*t-s*o,a*o+s*t];return se(1.9,r(1.5,-5.4),r(1.9,-1.9),r(5.4,-1.5))}).join(""),ic="M0 0C-3 -2.4 -3 -6.4 0 -9C3 -6.4 3 -2.4 0 0Z",ga=se(1.9,[2.2,-4],[-2,0],[2.2,4]),lc="M-3.6 3.4C-3.4 -0.4 -2 -3.8 2.8 -6.4C3.6 -6.8 4.2 -6 3.8 -5.2C2.8 -2.6 3.2 0.4 3.8 3.4Z",cc=`${vn(2,5.2,20,150,6)}${Wn([-7.8,3.4],[-1.9,4.6],[-6,-.6])}`,D={water:"#45b4ff",love:"#ff4f81",gold:"#ffc02e",red:"#ff4238",blush:"#ff7096",ice:"#74d0ff",flame:"#ff7a1a",steel:"#93a1b5",wood:"#bd7f45",green:"#2fc566",violet:"#9d7bff",dream:"#8ea2ff",fog:"#a9b4c4",white:"#ffffff",dark:"#4a5263"},uc=[D.red,D.gold,D.green,D.water,D.violet,D.love],qt=e=>Math.sin(Math.PI*Fe(e,0,1))**.7,Xe=e=>Fe(e/.18,0,1)*Fe((1-e)/.3,0,1);function _e(e,n,t,o){return Array.from({length:n},(r,a)=>o(e.cycle(t,a/n,(a+.6)/n),a))}var q=(e,n)=>({id:e,parts:n}),we=(e,n,t,o)=>q(e,r=>{let[a,s]=r.at(n,t);return o(r).map(i=>{var l;return{...i,x:a+i.x*r.k,y:s+i.y*r.k,scale:((l=i.scale)!=null?l:1)*r.k}})}),wa={code:we("code",-48,7,e=>{let n=e.still||e.cycle(1)<.55?1:.35,t=.7*Math.abs(e.wave(.36));return[{d:ga,x:-6.4-t,y:0,fill:"accent"},{d:ga,x:6.4+t,y:0,turn:Math.PI,fill:"accent"},{d:se(1.9,[1.5,-4.4],[-1.5,4.4]),x:0,y:0,scale:n,fill:"accent"}]}),lens:q("lens",e=>{let[n,t]=e.at(-38+16*e.wave(3.2),5);return[{d:se(2.8,[4.4,4.4],[9.4,9.4]),x:n,y:t,scale:e.k,fill:D.wood},{d:tc,x:n,y:t,scale:e.k,fill:D.steel},{d:vn(1.1,2.6,190,270,4),x:n,y:t,scale:e.k,fill:D.steel}]}),book:we("book",90,-1,e=>{let n=e.cycle(2.6,0,.25),t=Math.cos(Math.PI*Fe((n-.45)/.5,0,1)),o="M0 -4.6C2.6 -6.4 7 -6.4 9.6 -5.2L9.6 4C7 2.8 2.6 2.8 0 4.6Z";return[{d:"M0 -3.4C-3 -5.4 -8 -5.4 -11 -4L-11 6.2C-8 4.8 -3 4.8 0 6.8C3 4.8 8 4.8 11 6.2L11 -4C8 -5.4 3 -5.4 0 -3.4Z",x:0,y:0,fill:"accent"},{d:o,x:0,y:-.6,stretch:-1,fill:"#fffaf0",fixed:!0},{d:o,x:0,y:-.6,fill:"#fffaf0",fixed:!0},{d:o,x:0,y:-.9,stretch:Math.abs(t)<.04?.04:t,fill:"#e4dccb",fixed:!0}]}),pencil:we("pencil",32,6,e=>{let n=e.cycle(1.8,0,.7),t=Fe(n/.8,0,1),o=-7+12*t;return[{d:se(1.6,[0,0],[12,0]),x:-7,y:8.6,stretch:Math.max(.02,t),scale:1,fill:"accent"},{d:ec,x:o+7.4,y:.6+.9*e.wave(.3),fill:D.gold},{d:Wn([-7.4,7.4],[-6.4,3.4],[-3.4,6.4]),x:o+7.4,y:.6+.9*e.wave(.3),fill:D.dark,fixed:!0}]}),ping:q("ping",e=>{let[n,t]=e.at(-46,5),o=r=>`${te(r)}${te(r-1.5,r-1.5,0,0,!0)}`;return[{d:te(2.1),x:n,y:t,scale:e.k,fill:"accent"},...[4.6,7.8].map((r,a)=>({d:o(r),x:n,y:t,scale:e.k*(.86+.14*e.wave(1.2,-a*1.3))*(e.still?1:Fe(1.7*Math.sin(Math.PI*e.cycle(1.2,a*.3)),0,1)),fill:"accent"}))]}),pan:we("pan",20,10,e=>{let n=e.cycle(1.5,0,.42),t=n<.75?4*(n/.75)*(1-n/.75):0,o=.16*e.wave(1.5,.6);return[{d:"M-7 -1.8L7 -1.8C7.2 1.6 5.6 3.2 3 3.2L-3 3.2C-5.6 3.2 -7.2 1.6 -7 -1.8Z",x:0,y:6,turn:o,fill:D.dark},{d:se(2.2,[6,-.8],[13,-2.8]),x:0,y:6,turn:o,fill:D.wood},{d:Gt(9.6,2.6,1.3),x:0,y:3.4-13*t,turn:t?ye*(n/.75):0,fill:D.gold}]}),hammer:we("hammer",4,3,e=>{let n=e.cycle(.9,0,.2),t=n<.55?Math.sin(Math.PI/2*(n/.55)):Math.max(0,1-((n-.55)/.13)**2),o=n>.66?1-(n-.66)/.34:0,r=-1.35+1.15*t;return[{d:nc,x:5,y:4,turn:r,fill:D.wood},{d:`${Gt(12,5,1.4,-.6,-4)}`,x:5,y:4,turn:r,fill:D.steel},...[-150,-90,-30].map(a=>({d:se(1.4,[3,0],[6,0]),x:1,y:10,turn:a*Math.PI/180,scale:o,fill:D.gold}))]}),bug:q("bug",e=>{let n=-62+34*e.wave(4.2),[t,o]=e.at(n,3.4),r=e.at(n+1.5,3.4),a=Math.atan2(r[1]-o,r[0]-t),s=e.still?1:Math.cos(ye*e.time/4.2),i=.22*e.wave(.22);return[{d:[-1,0,1].map(c=>se(1.1,[c*2.6,0],[c*3.6-.6,4.6])).join(""),x:t,y:o,turn:a+i,scale:e.k*.95,fill:D.dark},{d:`${te(5,3.6)}`,x:t,y:o,turn:a,scale:e.k*.95,fill:D.red},{d:te(2.3,2.5,5,.2),x:t,y:o,turn:a,stretch:s>=0?1:-1,scale:e.k*.95,fill:D.dark},{d:`${te(.9,.9,-1.6,-.8)}${te(.9,.9,1.2,.8)}`,x:t,y:o,turn:a,scale:e.k*.95,fill:D.dark,fixed:!0}]}),waves:q("waves",e=>[0,1,2].map(n=>{let[t,o]=e.at(-20,3.4+4*n),r=e.still?1:.86+.18*Math.sin(ye*e.cycle(1.1,n/3));return{d:vn(1.9,5+2.4*n,-38,38,5,-5-2.4*n,0),x:t,y:o,turn:-.35,scale:e.k*r,fill:"accent"}})),bubble:we("bubble",-46,9,e=>[{d:"M-6 -6.4L6 -6.4C9 -6.4 10.4 -4.6 10.4 -2.2L10.4 0.8C10.4 3.4 9 5 6 5L-2 5L-7 9C-7.8 9.6 -8.6 9 -8.4 8.2L-7.4 4.8C-9.4 4.4 -10.4 3 -10.4 0.8L-10.4 -2.2C-10.4 -4.6 -9 -6.4 -6 -6.4Z",x:0,y:0,scale:1+.03*e.wave(.46),fill:"accent"},...[-5,-1.7,1.7,5].map((n,t)=>({d:Gt(1.9,7,.95),x:n,y:-.7,stretch:1/(.35+.5*Math.abs(e.wave(.5+.13*t,t*1.7))+(e.still?.2+.15*(t%3):0)),scale:.35+.5*Math.abs(e.wave(.5+.13*t,t*1.7))+(e.still?.2+.15*(t%3):0),fill:D.white,fixed:!0}))]),phone:we("phone",-40,7,e=>{let n=e.still?0:Fe(Math.sin(ye*e.cycle(1.6))*3,0,1),t=.24*n*Math.sin(ye*e.time*9);return[{d:oc,x:0,y:0,turn:t+.1,scale:1.05,fill:D.green},...[6.4,9.4].map(o=>({d:vn(1.5,o,-72,-18,4),x:-1,y:0,scale:e.still?1:n,fill:D.green}))]}),sync:we("sync",-46,7,e=>{let n=e.still?.5:ye*e.cycle(1.7);return[0,Math.PI].map(t=>({d:cc,x:0,y:0,turn:n+t,fill:"accent"}))}),spinner:q("spinner",e=>Array.from({length:8},(n,t)=>{let[o,r]=e.at(-46,6),a=ye*t/8,s=Ho(e.cycle(1.05,0,0)-t/8);return{d:te(1.75),x:o+Math.cos(a)*6.4*e.k,y:r+Math.sin(a)*6.4*e.k,scale:e.k*(.42+.85*(1-s)**2),fill:"accent"}})),bursts:q("bursts",e=>[-128,-108,-72,-52].map((n,t)=>{let o=e.cycle(.8,t%2?.5:0,.4),[r,a]=e.at(n,3+6*o);return{d:se(2,[-2.4,0],[2.4,0]),x:r,y:a,turn:n*Math.PI/180,scale:e.k*qt(o),fill:D.gold}})),vein:we("vein",-50,3,e=>[{d:sc,x:0,y:0,turn:.12,scale:1+.16*e.wave(.62),fill:D.red}]),grumble:q("grumble",e=>_e(e,2,2.2,(n,t)=>{let[o,r]=e.at(-34-20*t,4+8*n);return{d:jo,x:o,y:r,scale:e.k*.85*qt(n),fill:D.fog}})),steam:q("steam",e=>[-150,-30].flatMap((n,t)=>_e(e,3,.75,(o,r)=>{let[a,s]=e.at(n,1+16*o);return{d:te(3.6),x:a,y:s-3*o+(r-1)*1.5,stretch:t?1:-1,scale:e.k*(.4+.75*o)*Xe(o),fill:D.fog}}))),fire:q("fire",e=>[-112,-90,-68].map((n,t)=>{let[o,r]=e.at(n,1.5),a=1+.14*e.wave(.34,t*2.1);return{d:ya,x:o,y:r-2*a*e.k,turn:.09*e.wave(.5,t),stretch:1/a,scale:e.k*a*(t===1?1.35:.95),fill:t===1?D.red:D.flame,behind:!0}})),sigh:q("sigh",e=>_e(e,1,3,n=>{let t=Fe((n-.45)/.5,0,1),[o,r]=e.at(24,3+9*t);return{d:jo,x:o,y:r,scale:e.k*.9*(e.still?.9:qt(t)),fill:D.fog}})),bangs:we("bangs",-50,8,e=>[-3.4,3.4].map((n,t)=>{let o=Math.abs(e.wave(.42,t*.9));return{d:`${va}${te(1.75,1.75,0,4.6)}`,x:n,y:1.5-2.6*o,turn:t?.2:-.06,fill:D.red}})),bang:we("bang",-62,9,e=>{let n=e.cycle(1.7,0,1),t=n<.25?Math.sin(Math.PI*(n/.25)):0;return[{d:`${va}${te(1.9,1.9,0,5)}`,x:0,y:1-4*t,turn:.12,scale:1.18,fill:D.gold}]}),gasp:q("gasp",e=>[-140,-90,-40].map(n=>{let[t,o]=e.at(n,5+1.4*e.wave(.9));return{d:se(2.1,[-3,0],[3,0]),x:t,y:o,turn:n*Math.PI/180,scale:e.k,fill:"accent"}})),bolt:q("bolt",e=>[-138,-42].map((n,t)=>{let[o,r]=e.at(n,7),a=e.still?1:.72+.28*Math.sign(e.wave(.44,t*Math.PI));return{d:"M1.6 -7.6L-4 1L-0.6 1L-1.8 7.6L4.2 -1.6L0.6 -1.6L3.4 -7.6Z",x:o,y:r,turn:t?.35:-.35,scale:e.k*a,fill:D.gold}})),question:we("question",-56,9,e=>[{d:`${Jl}${te(1.6,1.6,0,6)}`,x:0,y:.8*e.wave(1.9),turn:.24*e.wave(1.9,.6),scale:1.12,fill:"accent"}]),glint:we("glint",-32,3,e=>{let n=e.cycle(2.6,0,.2),t=e.still?1:n<.4?Math.sin(Math.PI*(n/.4)):0;return[{d:pa(6.4),x:0,y:0,turn:.9*(n<.4?n:.4),scale:t,fill:D.gold}]}),medal:we("medal",-44,6,e=>[{d:qo(7),x:0,y:0,turn:.18*e.wave(2.2),scale:1+.06*e.wave(1.1),fill:D.gold}]),hearts:q("hearts",e=>_e(e,3,2.7,(n,t)=>{let[o,r]=e.at([-38,-66,-128][t],3+12*n);return{d:Zl,x:o+1.8*Math.sin(ye*n+t),y:r,turn:.2*Math.sin(ye*n+t*2),scale:e.k*[1.05,.75,.85][t]*Xe(n),fill:D.love}})),blush:q("blush",e=>e.eyes.map(({x:n,y:t,w:o,h:r},a)=>({d:te(1,.56),x:n+(a?.42:-.42)*o,y:t+.62*r,scale:o*.86*(1+.07*e.wave(1.3)),fill:D.blush,on:a}))),tear:q("tear",e=>{let{x:n,y:t,w:o,h:r}=e.eyes[1],a=e.cycle(3.2,0,.4);return[{d:xn,x:n+.3*o,y:t+r*(.28+1.5*a*a),scale:o/5.8*.8*Xe(a),fill:D.water,on:1}]}),tears:q("tears",e=>e.eyes.flatMap(({x:n,y:t,w:o,h:r},a)=>{let s=(a?.45:-.45)*o;return _e(e,3,.95,i=>({d:xn,x:n+s*(1+1.6*i),y:t+r*(.2+1.7*i*i),turn:(a?-.35:.35)*(1-i),scale:o/5.8*.88*Xe(i),fill:D.water,on:a}))})),sweat:q("sweat",e=>_e(e,3,1.15,(n,t)=>{let o=[-150,-42,-20][t],[r,a]=e.at(o,2+8*n);return{d:xn,x:r,y:a+5*n*n,turn:o*Math.PI/180+Math.PI/2,scale:e.k*.82*Xe(n),fill:D.water}})),bead:q("bead",e=>{let n=e.cycle(3.4,0,.35),[t,o]=e.at(-44,2.4);return[{d:xn,x:t,y:o+10*e.k*n*n,scale:e.k*1.25*Xe(n),fill:D.water}]}),phew:q("phew",e=>_e(e,2,3.4,(n,t)=>{let o=Fe((n-.1)/.7,0,1),[r,a]=e.at(28-10*t,3+11*o);return{d:jo,x:r,y:a-3*o,scale:e.k*(.7+.3*o)*qt(o),fill:D.fog}})),zzz:q("zzz",e=>_e(e,3,3.3,n=>{let[t,o]=e.at(-54,3);return{d:xa,x:t+(12*n+1.6*Math.sin(ye*n))*e.k,y:o-17*n*e.k,turn:.2*Math.sin(ye*n),scale:e.k*(.6+.75*n)*Xe(n),fill:D.dream}})),doze:q("doze",e=>_e(e,1,3.6,n=>{let[t,o]=e.at(-50,4+7*n);return{d:xa,x:t,y:o,turn:.15,scale:e.k*1.05*qt(n),fill:D.dream}})),yawn:q("yawn",e=>{let n=e.cycle(4,0,.5),t=Fe((n-.2)/.45,0,1),[o,r]=e.at(-28,4+5*t),a=5.6;return[{d:`${te(a)}${te(a-1.7,a-1.7,0,0,!0)}`,x:o,y:r,scale:e.k*(.3+.9*t)*qt(t),fill:D.dream}]}),dots:we("dots",-50,6,e=>[-5.4,0,5.4].map((n,t)=>({d:te(1.8),x:n,y:0,scale:e.still?1:.5+.5*Fe(3*Math.sin(Math.PI*e.cycle(3))-t*.8,0,1),fill:D.fog}))),lotus:q("lotus",e=>{let[n,t]=e.at(-90,1.5),o=1+.05*e.wave(6);return[[-62,D.love,.85],[62,D.love,.85],[-32,"#ff8fb0",1],[32,"#ff8fb0",1],[0,D.love,1.1]].map(([r,a,s])=>({d:ic,x:n,y:t+1,turn:r*o*Math.PI/180,scale:e.k*1.05*s,fill:a}))}),aura:q("aura",e=>{let{minX:n,maxX:t,maxY:o}=e.bounds,r=(n+t)/2,a=(t-n)/2;return _e(e,3,4.2,s=>{let i=a*(.45+.62*s),l=i-1.6*(1-.5*s);return{d:`${te(i,i*.2)}${te(l,l*.2-.5,0,0,!0)}`,x:r,y:o+5,scale:Xe(s)>.02?1:0,fill:D.violet,behind:!0}})}),notes:q("notes",e=>_e(e,3,2.1,(n,t)=>{let[o,r]=e.at([-36,-140,-64][t],4+10*n);return{d:t===1?ba:Ql,x:o+2*Math.sin(ye*n*1.5),y:r,turn:.28*Math.sin(ye*n*1.5+t),scale:e.k*Xe(n),fill:[D.violet,D.love,D.water][t]}})),note:we("note",-44,7,e=>[{d:ba,x:0,y:-1.4*Math.abs(e.wave(1.9)),turn:.16*e.wave(1.9),scale:1.05,fill:"accent"}]),confetti:q("confetti",e=>{let{minX:n,maxX:t,minY:o,maxY:r}=e.bounds;return _e(e,18,2.3,(a,s)=>{let i=oe(97,s),l=n-6+(t-n+12)*i;return{d:s%3?Gt(5.4,3.4,.7):te(2.2),x:l+2.5*Math.sin(ye*a+s*2),y:o-12+(r-o+10)*a,turn:ye*a*(s%2?1:-1)+s,stretch:s%3?Math.max(.35,Math.abs(Math.cos(ye*a*1.5+s))):1,scale:e.k*Xe(a),fill:uc[s%6],behind:s%2===0||Math.abs(i-.5)<.42}})}),flag:q("flag",e=>{let[n,t]=e.at(-12,5),o=.3+.34*e.wave(.66),r=e.wave(.5);return[{d:`M0 -14C3 ${N(-16-1.4*r)} 7 ${N(-12+1.4*r)} 11 ${N(-14+r)}L11 ${N(-6+r)}C7 ${N(-4+1.4*r)} 3 ${N(-8-1.4*r)} 0 -6Z`,x:n,y:t,turn:o,scale:e.k,fill:D.red},{d:se(1.7,[0,-14],[0,7]),x:n,y:t,turn:o,scale:e.k,fill:D.wood}]}),haha:q("haha",e=>[-158,-186,-22,6].map((n,t)=>{let o=e.cycle(.8,t%2?.5:0,t%2?.3:.45),[r,a]=e.at(n,1+9*o);return{d:xn,x:r,y:a+8*o*o,turn:(t<2?1:-1)*(.9+.5*o),scale:e.k*(t%2?.6:.85)*Xe(o),fill:D.water}})),twink:q("twink",e=>{let n=e.cycle(2.4,0,.3),t=e.still?1:n<.5?Math.sin(Math.PI*(n/.5)):0,[o,r]=e.at(-24,4+3*t);return[{d:qo(5.6),x:o,y:r,turn:.5*n,scale:e.k*t,fill:D.gold}]}),idea:we("idea",-62,9,e=>[{d:rc,x:0,y:0,turn:.1*e.wave(2.4),fill:D.gold},{d:Gt(4.8,2.2,.8,0,6.9),x:0,y:0,turn:.1*e.wave(2.4),fill:D.steel},...[-160,-125,-90,-55,-20].map(n=>({d:se(1.3,[8,0],[10.4,0]),x:0,y:-1.8,turn:n*Math.PI/180,scale:1+.09*e.wave(.8),fill:D.gold}))]),horns:q("horns",e=>[-114,-66].map((n,t)=>{let[o,r]=e.at(n,0,0);return{d:lc,x:o,y:r-1.4*e.k,turn:(t?.12:-.12)+.05*e.wave(1.4),stretch:t?1:-1,scale:e.k*1.25,fill:D.red}})),monocle:q("monocle",e=>{let{x:n,y:t,w:o}=e.eyes[1],r=1.52;return[{d:se(.42,[1.06,1.06],[2.15,2.3]),x:n,y:t,scale:o,fill:D.wood,on:1},{d:`${te(r)}${te(r-.32,r-.32,0,0,!0)}`,x:n,y:t,scale:o,fill:D.gold,on:1}]}),stars:q("stars",e=>{let{minX:n,maxX:t}=e.bounds,[,o]=e.at(-90,3),r=(n+t)/2,a=Fe((t-n)*.42,16,32);return Array.from({length:4},(s,i)=>{let l=ye*e.cycle(1.9,i/4,i/4+.08),c=Math.sin(l);return{d:qo(4.6),x:r+a*Math.cos(l),y:o+4.6*c,turn:l,scale:e.k*(.85+.22*c),fill:D.gold,behind:c<0}})}),pixels:q("pixels",e=>{let n=e.still?3:Math.floor(e.time*9),{minX:t,maxX:o,minY:r,maxY:a}=e.bounds;return Array.from({length:7},(s,i)=>{let l=u=>oe(311+i,n*3+u),c=i%2===0;return{d:Gt(1,1,0),x:c?o-5+11*l(0):t+5-11*l(0),y:r+(a-r)*l(1),stretch:1.4+3*l(2),scale:(l(2)>.35?2.6:.9)*e.k,fill:[D.love,"#25d9e8","accent"][i%3]}})}),snow:q("snow",e=>[[-46,7,1],[-142,5,.68],[-12,5,.6]].map(([n,t,o],r)=>{let[a,s]=e.at(n,t);return{d:ac,x:a,y:s,turn:.35*e.wave(5,r*2),scale:e.k*o*(1+.05*e.wave(1.7,r)),fill:D.ice}})),shades:q("shades",e=>{let[n,t]=e.eyes,o=(t.x-n.x)/2;return[{d:se(1.7,[0,0],[o,0]),x:n.x,y:n.y-.45*n.w,fill:"ink",on:0},{d:se(1.7,[-o,0],[0,0]),x:t.x,y:t.y-.45*t.w,fill:"ink",on:1},{d:se(1.7,[0,0],[-1.75*n.w,-.6]),x:n.x,y:n.y-.45*n.w,fill:"ink",on:0},{d:se(1.7,[0,0],[1.75*t.w,-.6]),x:t.x,y:t.y-.45*t.w,fill:"ink",on:1},...e.eyes.map(({x:r,y:a,w:s},i)=>({d:se(.2,[-.5,.12],[-.12,-.42]),x:r+(.1+.3*e.wave(2.8))*s,y:a,scale:s,fill:D.fog,fixed:!0,on:i}))]}),cape:q("cape",e=>{let{minX:n,maxX:t,minY:o,maxY:r}=e.bounds,a=t-n,s=r-o,i=(n+t)/2,l=3*e.wave(1.5),c=3*e.wave(1.5,1.4),u=-s*.2,m=s*.5+1;return[{d:`M${N(-a*.24)} ${N(u)}L${N(a*.24)} ${N(u)}C${N(a*.5)} ${N(u+s*.2)} ${N(a*.56+6)} ${N(m*.4)} ${N(a*.56+11+l)} ${N(m-3+c*.5)}C${N(a*.3+8)} ${N(m+4+c)} ${N(a*.2)} ${N(m-5-l)} 0 ${N(m+1+l)}C${N(-a*.2)} ${N(m+6+c)} ${N(-a*.36-5)} ${N(m-5+l)} ${N(-a*.52-7+c*.6)} ${N(m-1)}C${N(-a*.56-3)} ${N(m*.4)} ${N(-a*.5)} ${N(u+s*.2)} ${N(-a*.24)} ${N(u)}Z`,x:i,y:(o+r)/2,fill:D.red,behind:!0}]}),thrust:q("thrust",e=>{let{minX:n,maxX:t,maxY:o}=e.bounds,r=(n+t)/2,a=Fe((t-n)/70,.6,1.1),s=1+.16*e.wave(.16)+.08*e.wave(.27,1);return[{d:ya,x:r,y:o+7*s,turn:Math.PI,stretch:1.25/s,scale:2.3*a*s,fill:D.flame,behind:!0},{d:Kl,x:r,y:o+7*s,turn:Math.PI,stretch:1.25/s,scale:2.3*a*s,fill:D.gold,fixed:!0,behind:!0},...[-1,1].flatMap(i=>_e(e,2,.7,(l,c)=>({d:te(3.4),x:r+i*(9+15*l)*a,y:o+7-3*l+c,scale:(.7+.7*l)*a*Xe(l),fill:D.fog})))]}),sparkles:q("sparkles",e=>[[-40,7,1],[-140,6,.75],[-84,5,.55],[18,6,.6],[168,5,.5]].map(([n,t,o],r)=>{let[a,s]=e.at(n,t);return{d:pa(7.4,4,.2),x:a,y:s,turn:.2*e.wave(3,r),scale:e.k*o*(e.still?1:.55+.45*e.wave(1.25,r*2.2)),fill:D.gold}}))},Sa=(e,n)=>e.emote.id<n.emote.id?-1:e.emote.id>n.emote.id?1:0;function ka(e,n,t){let o=(r,a)=>{var s,i;return(i=(s=r.find(l=>l.emote.id===a))==null?void 0:s.weight)!=null?i:0};return[...n,...e.filter(r=>!n.some(a=>a.emote.id===r.emote.id))].map(({emote:r})=>({emote:r,weight:t(o(e,r.id),o(n,r.id))})).filter(r=>r.weight>0).sort(Sa)}function Ea(e){if(!Array.isArray(e))return[];let n=[];for(let t of e){let o=t==null?void 0:t.emote,r=t==null?void 0:t.weight;typeof(o==null?void 0:o.id)!="string"||typeof o.parts!="function"||typeof r!="number"||!(r>0)||n.some(a=>a.emote.id===o.id)||n.push({emote:o,weight:Math.min(1,r)})}return n.sort(Sa)}function mc(e,n,t,o,r){let a=0;for(let s of e)for(let i=0,l=s.length-1;i<s.length;l=i++){let c=s[i][0]-s[l][0],u=s[i][1]-s[l][1],m=o*u-r*c;if(Math.abs(m)<1e-9)continue;let f=s[l][0]-n,d=s[l][1]-t,h=(f*u-d*c)/m,p=(f*r-d*o)/m;h>a&&p>=0&&p<=1&&(a=h)}return a}var Ma=1.5;function Pa(e,n){let{bounds:t,polys:o,still:r}=n,a=(t.minX+t.maxX)/2,s=(t.minY+t.maxY)/2,i=r?0:n.time+oe(n.seed,7)*10,l=1.24*Fe(Math.min(t.maxX-t.minX,t.maxY-t.minY)/66,.84,1.1),c={time:i,still:r,bounds:t,eyes:n.eyes,k:l,at(u,m=0,f=.12){let d=u*Math.PI/180,h=Math.cos(d),p=Math.sin(d),b=Math.max(...[-f,0,f].map(y=>mc(o,a,s,Math.cos(d+y),Math.sin(d+y))));return[a+h*(b+Ma+m*l),s+p*(b+Ma+m*l)]},cycle:(u,m=0,f=.5)=>Ho(r?f:i/u+m),wave:(u,m=0)=>r?0:Math.sin(ye*i/u+m)};return e.flatMap(({emote:u,weight:m})=>u.parts(c).map((f,d)=>{var h;return{...f,id:`${u.id}-${d}`,scale:((h=f.scale)!=null?h:1)*m}}))}var Hn=new Map;function Aa(e,n){var l;if(n)return{x:-13.2,y:-13.2,w:26.4,h:26.4};let t=Hn.get(e);if(t)return t;let o=1/0,r=1/0,a=-1/0,s=-1/0;((l=e.match(/-?\d+(?:\.\d+)?/g))!=null?l:[]).forEach((c,u)=>{let m=Number(c);u%2?(r=Math.min(r,m),s=Math.max(s,m)):(o=Math.min(o,m),a=Math.max(a,m))});let i={x:o,y:r,w:a-o,h:s-r};return Hn.size>=256&&Hn.clear(),Hn.set(e,i),i}var ht=Math.PI*2,gn=(e,n,t)=>Math.min(t,Math.max(n,e)),Re=e=>{let n=gn(e,0,1);return n*n*(3-2*n)},jt=(e,n,t)=>e+(n-e)*t,Wo=e=>e-Math.floor(e),Ra={sx:1,sy:1,size:1,dx:0,dy:0,turn:0,lid:0,tilt:0,cheek:0,closed:0,chevron:0,heart:0,star:0,cross:0,block:0,shade:0},Y=(e,n=e)=>[{...Ra,...e},{...Ra,...n}],Zn={arc:1,slit:0},fc={arc:0,slit:0},X=(...e)=>e.map(n=>({emote:wa[n],weight:1})),ne=(e,n,t=0)=>e.reducedMotion?t:Wo(e.t/n),Be=(e,n,t)=>e<=n||e>=t?0:Math.sin(Math.PI*(e-n)/(t-n))**2,Ne=(e,n,t,o,r)=>Re((e-n)/(t-n))*(1-Re((e-o)/(r-o)));function dc(e,n,t,o,r,a=0){if(e.reducedMotion)return[0,a];let s=Math.floor(e.t/n),i=Re((e.t-s*n)/Math.min(.13,n/2)),l=(c,u)=>oe(e.seed,t+c*3+u)*2-1;return[jt(l(s-1,0),l(s,0),i)*o,a+jt(l(s-1,1),l(s,1),i)*r]}function Kn(e,n,t){let o=4*e*(1-e),r=Re(1-Math.min(e,1-e)/.16);return{lift:-n*o,sy:1-t*r+.035*o,sx:1+.8*t*r-.02*o}}var za={coding:e=>{let n=ne(e,1.7,.4),t=Re(n/.82)*(1-Re((n-.86)/.14));return{pitch:e.base.pitch-.1,roll:.8*e.wave(3.4),lift:-.5*Math.abs(e.wave(.36)),sy:1-.01*Math.abs(e.wave(.36)),gazeX:-.9+1.8*t,gazeY:.45,face:Y({sx:1.3,sy:.66,dy:.06,lid:.12}),emotes:X("code")}},researching:e=>({yaw:e.base.yaw+.16+.12*e.wave(3.2),roll:5+2*e.wave(3.2,.6),pitch:e.base.pitch+.04,sy:1+.01*e.wave(2.6),gazeX:.6+.3*e.wave(3.2),gazeY:-.35+.3*e.wave(3.2,1.5),face:Y({sy:.72,lid:.22},{sx:1.95,sy:.72}),emotes:X("lens")}),reading:e=>{let n=ne(e,2.6,.3),t=Wo(n*3),o=t<.84?t/.84:1-Re((t-.84)/.16);return{pitch:e.base.pitch-.16,roll:-2+.8*e.wave(5.2),sy:1+.01*e.wave(3.6),sx:1-.006*e.wave(3.6),gazeX:-.8+1.6*o,gazeY:.75,face:Y({sx:1.25,sy:.62,dy:.1,lid:.42}),emotes:X("book")}},writing:e=>{let n=ne(e,1.8,.7),t=Re(n/.8)*(1-Re((n-.82)/.18));return{yaw:e.base.yaw+.22,pitch:e.base.pitch-.08,roll:8+1.6*t,shift:.5*e.wave(.3),lift:.4,gazeX:.3+.6*t,gazeY:.8,face:Y({sy:.6,lid:.3,tilt:.22},{sy:.74,lid:.12}),emotes:X("pencil")}},searching:e=>{let n=ne(e,3.4,.62),t=Ne(n,.04,.2,.46,.6)-Ne(Wo(n+.5),.04,.2,.46,.6);return{yaw:e.base.yaw*.4+.5*t,pitch:e.base.pitch+.04,roll:3*t,sy:1.03,sx:.985,lift:-.8*Math.abs(t),gazeX:t,gazeY:-.2,face:Y({sx:1.45,sy:.6}),emotes:X("ping")}},cooking:e=>{let n=ne(e,1.5,.42),t=Be(n,0,.4),o=4*gn(n/.75,0,1)*(1-gn(n/.75,0,1));return{yaw:e.base.yaw+.2,roll:3-5*t,lift:-1.6*t,sy:1+.03*t-.02*Be(n,.7,1),sx:1-.015*t,gazeX:.8,gazeY:.4-1.3*o,face:Y({sx:1.6,sy:.78,cheek:.62}),emotes:X("pan")}},building:e=>{let n=ne(e,.9,.2),t=Math.sin(Math.PI/2*gn(n/.55,0,1))*(1-Re((n-.55)/.13)),o=Be(n,.62,.92);return{yaw:e.base.yaw+.18,roll:-4*t+5*o,lift:-1.2*t,sy:1+.02*t-.06*o,sx:1-.01*t+.045*o,gazeX:.8,gazeY:.5-.6*t,face:Y({sx:1.5,sy:.62,lid:.18+.22*o,tilt:.3}),emotes:X("hammer")}},debugging:e=>{let n=e.wave(4.2);return{yaw:e.base.yaw+.2+.22*n,pitch:e.base.pitch+.1,roll:2+4*n,sy:.985,gazeX:.35+.6*n,gazeY:-.9,face:Y({sx:1.75,sy:.5,lid:.3,tilt:.12,cheek:.3},{sx:1.75,sy:.62,lid:.14,cheek:.24}),emotes:X("bug")}},listening:e=>({yaw:e.base.yaw-.16,roll:11+1.5*e.wave(3.8),pitch:e.base.pitch-.05*Be(ne(e,2.4),.5,.8),sy:1+.01*e.wave(3),gazeX:.75,gazeY:-.1,face:Y({sx:1.12,sy:.9},{sx:1.12,sy:1}),emotes:X("waves")}),speaking:e=>{let n=.5*e.wave(.46)+.32*e.wave(.31,1)+.25*e.wave(1.7);return{yaw:e.base.yaw+.1*e.wave(2.9),roll:2.4*e.wave(1.7),lift:-.9*Math.abs(n),sy:1+.045*n,sx:1-.032*n,gazeX:.25*e.wave(2.9),gazeY:-.1,face:Y({sx:1.18,sy:.84+.1*n,cheek:.08}),emotes:X("bubble")}},calling:e=>{let n=e.reducedMotion?0:gn(3*Math.sin(ht*ne(e,1.6)),0,1);return{yaw:e.base.yaw+.24,roll:-5+2.2*n*e.wave(.11),shift:.7*n*e.wave(.09),lift:-.9*n,gazeX:.9,gazeY:-.6,face:Y({sx:1.42,sy:.74+.1*n}),emotes:X("phone")}},syncing:e=>{let n=ht*e.t/1.7;return{yaw:e.base.yaw+.1*Math.sin(n)*e.live,roll:4.5,lift:-.5-.5*e.wave(1.7,1),gazeX:.9*Math.cos(n)*e.live,gazeY:.55*Math.sin(n)*e.live,face:Y({sx:1.05,sy:.72}),emotes:X("sync")}},loading:e=>{let n=ht*e.t/1.05,t=Math.cos(n)*e.live,o=Math.sin(n)*e.live;return{roll:1.5*Math.sin(n)*e.live,sy:1+.012*e.wave(2.1),gazeX:t,gazeY:o,face:Y({sx:1.1,sy:.4,dx:.16*t,dy:.1*o},{sx:1.1,sy:.4,dx:-.16*t,dy:.1*o}),emotes:X("spinner")}},excited:e=>{let n=ne(e,.56,.5);return{...Kn(n,6,.1),roll:6*e.wave(1.12),yaw:e.base.yaw+.12*e.wave(1.12,.8),gazeY:-.3,face:Y({sx:1.75,sy:.92,cheek:.34}),emotes:X("bursts")}},pissed:e=>{let n=ne(e,4,.4),t=Be(n,.55,.95)*Math.sin(ht*2*(n-.55)/.4);return{yaw:e.base.yaw-.24+.2*t,pitch:e.base.pitch-.02,roll:-3,sy:.985+.008*e.wave(1.9),sx:1.01,gazeX:.95,gazeY:.1,face:Y({sx:1.7,sy:.6,lid:.5,tilt:.14}),emotes:X("grumble")}},angry:e=>({yaw:e.base.yaw*.5,pitch:e.base.pitch-.16,roll:1.4*e.wave(1.24),lift:.4,sy:.965+.022*e.wave(1.24),sx:1.03+.016*e.wave(1.24),gazeY:.25,face:Y({sx:1.75,sy:.72,lid:.3,tilt:.52}),emotes:X("vein")}),furious:e=>({yaw:e.base.yaw*.3,pitch:e.base.pitch-.2,roll:1.8*e.wave(.13),shift:1.1*e.wave(.083),lift:.6*e.wave(.11,1),sy:.95+.012*e.wave(.4),sx:1.045,gazeY:.3,face:Y({sx:2,sy:.68,lid:.36,tilt:.78,dx:.06}),emotes:X("fire","steam")}),annoyed:e=>{let n=ne(e,3.6,.35),t=Re((n-.15)/.45),o=Math.PI*(1+t),r=Ne(n,.05,.15,.62,.78);return{yaw:e.base.yaw+.1*r,pitch:e.base.pitch+.06*r,roll:5-3*r,sy:1-.025*Be(n,.7,1),sx:1+.012*Be(n,.7,1),gazeX:r*Math.cos(o),gazeY:.1+r*1.1*Math.sin(o),face:Y({sx:1.55,sy:.58,lid:.54-.12*r},{sx:1.55,sy:.58,lid:.46-.12*r}),emotes:X("dots")}},urgent:e=>{let n=ne(e,.42,.5);return{...Kn(n,3.2,.07),shift:1.3*e.wave(.84),roll:3.4*e.wave(.84),yaw:e.base.yaw*.6,gazeX:.3*e.wave(.84,1),face:Y({sx:1.5,sy:1.02,lid:.12,tilt:-.16}),emotes:X("bangs")}},alert:e=>{let n=ne(e,1.7,.6),t=Be(n,0,.3);return{yaw:e.base.yaw*.55,pitch:e.base.pitch+.05,lift:-1-2.6*t,sy:1.045+.03*t,sx:.97-.015*t,gazeX:.2,gazeY:-.55,face:Y({sx:1.2,sy:1.06}),emotes:X("bang")}},surprised:e=>{let n=ne(e,2.4,.4),t=Ne(n,.02,.1,.5,.9);return{pitch:e.base.pitch+.12*t,roll:-4*t,lift:-3.4*t,sy:1+.05*t,sx:1-.03*t,gazeY:-.2,face:Y({sx:1.95,sy:.71,size:.9+.12*t}),emotes:X("gasp")}},shocked:e=>({yaw:e.base.yaw*.5,pitch:e.base.pitch+.08,shift:.7*e.wave(.09),lift:-1.4,sy:1.075+.008*e.wave(.13),sx:.94,face:Y({sx:.8,sy:.3,dx:-.24,dy:-.06}),emotes:X("bolt")}),confused:e=>{let n=Math.sin(1.2*e.wave(3.8))/.93;return{yaw:e.base.yaw+.1*n,roll:-9*n-(e.reducedMotion?7:0),lift:-.4,gazeX:.4*n,gazeY:-.5,face:Y({sx:1.7,sy:.64,dy:-.05},{sy:.52,dy:.08,lid:.18}),emotes:X("question")}},skeptical:e=>{let n=ne(e,4.4,.4),t=Ne(n,.05,.25,.7,.95);return{yaw:e.base.yaw-.1+.14*t,pitch:e.base.pitch-.04*t,roll:4+5*t,sy:.99,gazeX:.75,gazeY:0,face:Y({sx:1.6,sy:.56,lid:.56,tilt:.06},{sx:1.3,sy:.98,dy:-.02,lid:.05,tilt:-.12})}},smug:e=>({yaw:e.base.yaw-.12,pitch:e.base.pitch+.15,roll:-7+1.6*e.wave(3.6),lift:-.6,sy:1.015+.008*e.wave(2.8),sx:1.01,gazeX:.9,gazeY:.35,face:Y({sx:1.7,sy:.7,lid:.42,tilt:-.08,cheek:.36}),emotes:X("glint")}),proud:e=>{let n=ne(e,2.6,.4),t=Ne(n,0,.3,.6,1);return{yaw:e.base.yaw*.7,pitch:e.base.pitch+.13,lift:-1-1.2*t,sy:1.03+.02*t,sx:1.03+.03*t,roll:1.2*e.wave(2.6),eyes:Zn,face:Y({dy:-.08,size:1.04}),emotes:X("medal")}},love:e=>{let n=ne(e,.95,.1),t=Be(n,0,.26)+.6*Be(n,.26,.52);return{roll:5*e.wave(2.85),lift:-.8-1*t,sy:1+.02*t,sx:1+.012*t,gazeY:-.2,face:Y({heart:1,size:.98+.13*t,turn:-.1}),emotes:X("hearts")}},blushing:e=>{let n=ne(e,3.6,.6),t=1-Ne(n,.05,.12,.3,.38);return{yaw:e.base.yaw+.2*t,pitch:e.base.pitch-.08*t,roll:5*t+.8*e.wave(1.8),sy:.985+.01*e.wave(1.8),sx:1.008,gazeX:.8*t,gazeY:.7*t,face:Y({sx:1.2,sy:.72,lid:.16,tilt:-.16}),emotes:X("blush")}},sad:e=>({yaw:e.base.yaw-.05,pitch:e.base.pitch-.17,roll:-4+1.4*e.wave(6.2),lift:.9,sy:.95+.012*e.wave(4.4),sx:1.018-.006*e.wave(4.4),gazeX:-.2,gazeY:.9,face:Y({sx:1.45,sy:.7,dy:.05,lid:.32,tilt:-.46}),emotes:X("tear")}),crying:e=>{let n=Math.abs(e.wave(.64));return{pitch:e.base.pitch-.06,roll:2*e.wave(1.28),shift:.35*e.wave(.16),lift:-1.1*n,sy:.955+.035*n,sx:1.025-.02*n,face:Y({closed:1,turn:-.32,dy:-.02}),emotes:X("tears")}},nervous:e=>{let[n,t]=dc(e,.52,4e3,1,.4);return{yaw:e.base.yaw+.08*n,shift:.42*e.wave(.12),roll:.9*e.wave(.17),sy:.965+.006*e.wave(.3),sx:.985,gazeX:n,gazeY:t,face:Y({sx:1.05,sy:.6,dx:.12,lid:.1,tilt:-.3}),emotes:X("sweat")}},worried:e=>({yaw:e.base.yaw+.05,pitch:e.base.pitch-.02,roll:3.4*e.wave(2.3),shift:.7*e.wave(2.3),sy:.975+.008*e.wave(1.15),sx:.995,gazeX:.25*e.wave(4.6),gazeY:-.7,face:Y({sx:1.6,sy:.84,lid:.2,tilt:-.62}),emotes:X("bead")}),relieved:e=>{let n=ne(e,3.4,.45),t=Re(n/.5)*(1-Re((n-.62)/.38));return{pitch:e.base.pitch+.07-.1*t,roll:2.5-1.5*t,lift:-1.6+1.9*t,sy:1.035-.075*t,sx:.985+.045*t,face:Y({closed:1,dy:.05*t,turn:.05}),emotes:X("phew")}},sleeping:e=>{let n=e.wave(4.6);return{pitch:e.base.pitch-.1,roll:9+.8*n,lift:.4,sy:.965+.032*n,sx:1.02-.018*n,face:Y({closed:.8,sx:1.9,sy:.16,dy:.12}),emotes:X("zzz")}},sleepy:e=>{let n=ne(e,3.6,.45),t=Re(n/.72)*(1-Re((n-.76)/.1));return{pitch:e.base.pitch-.22*t,roll:3+7*t,lift:.9*t-1.2*Be(n,.78,.98),sy:1-.025*t,sx:1+.01*t,gazeY:.5*t,face:Y({sx:1.4,sy:.66,dy:.05,lid:.4+.5*t}),emotes:X("doze")}},yawning:e=>{let n=ne(e,4,.42),t=Ne(n,.08,.34,.52,.72);return{pitch:e.base.pitch+.2*t,roll:-5*t+2,lift:-1.4*t,sy:.985+.1*t,sx:1.01-.06*t,face:Y({sx:jt(1.3,1.9,t),sy:jt(.6,.17,t),lid:.42*(1-t),turn:.3*t,dy:-.06*t}),emotes:X("yawn")}},bored:e=>({yaw:e.base.yaw-.06,pitch:e.base.pitch-.05,roll:13+1.2*e.wave(7),lift:.8,sy:.955+.012*e.wave(5),sx:1.025,gazeX:.9*e.wave(6.4),gazeY:.2-.3*e.wave(3.2),face:Y({sx:1.75,sy:.42,lid:.4}),emotes:X("sigh")}),zen:e=>({yaw:e.base.yaw*.35,roll:.5*e.wave(9),sy:1+.016*e.wave(6),sx:1-.01*e.wave(6),pitch:e.base.pitch,face:Y({sx:1.85,sy:.17,dy:.06}),emotes:X("lotus")}),meditating:e=>({yaw:e.base.yaw*.2,pitch:e.base.pitch-.02,lift:-6+1.7*e.wave(4.2),sy:1.01+.008*e.wave(4.2,1),sx:1,face:Y({closed:1,size:.94,dy:.04}),emotes:X("aura")}),dancing:e=>{let n=ne(e,.5,.5),t=e.wave(1);return{...Kn(n,3.4,.08),shift:4*t,roll:11*t,yaw:e.base.yaw*.4+.36*e.wave(2),eyes:Zn,face:Y({turn:.06}),emotes:X("notes")}},vibing:e=>{let n=.5-.5*Math.cos(ht*e.t/.95)*e.live;return{pitch:e.base.pitch-.15*n+.03,roll:5*e.wave(1.9),lift:.9*n-.6,sy:1.005-.03*n,sx:1+.018*n,face:Y({sx:1.7,sy:.6,lid:.5,cheek:.28}),emotes:X("note")}},celebrating:e=>{let n=ne(e,.86,.4);return{...Kn(n,9,.12),roll:8*e.wave(1.72),yaw:e.base.yaw*.3+.3*e.wave(1.72,.5),eyes:Zn,face:Y({size:1.06,dy:-.06}),emotes:X("confetti")}},cheering:e=>{let n=ne(e,.66,.5),t=.5-.5*Math.cos(ht*n);return{lift:-3.4*t,sy:.98+.09*t,sx:1.02-.055*t,roll:5*e.wave(1.32),yaw:e.base.yaw+.14,gazeX:.4,gazeY:-.5,face:Y({sx:1.8,sy:.88,cheek:.72}),emotes:X("flag")}},laughing:e=>{let n=Math.abs(e.wave(.36));return{pitch:e.base.pitch+.12+.04*e.wave(1.7),roll:-4+5*e.wave(1.7),lift:-2.4*n,sy:.965+.06*n,sx:1.03-.035*n,face:Y({chevron:1,size:.95}),emotes:X("haha")}},giggling:e=>{let n=ne(e,1.9,.3),t=Ne(n,0,.08,.5,.66);return{yaw:e.base.yaw+.12,pitch:e.base.pitch-.06,roll:7+1.4*t*e.wave(.17),shift:.7*t*e.wave(.13),lift:-.8*t*Math.abs(e.wave(.17)),sy:.965+.02*t,sx:1.012,eyes:Zn,face:Y({size:.84,turn:-.12,dy:.04}),emotes:X("blush")}},wink:e=>{let n=ne(e,2.4,.3),t=e.reducedMotion?1:Ne(n,.04,.11,.46,.56);return{yaw:e.base.yaw+.14*t,roll:3+6*t,lift:-1*t,sy:1+.012*t,gazeX:.2*t,face:Y({sx:1.3,sy:.86,cheek:.42*t},{sx:jt(1.3,1.85,t),sy:jt(.86,.22,t),turn:-.26*t,cheek:.2*(1-t),dy:.03*t}),emotes:X("twink")}},curious:e=>{let n=ne(e,3.8,.4),t=Ne(n,.05,.25,.6,.85);return{yaw:e.base.yaw+.3*t,pitch:e.base.pitch+.03,roll:-5-8*t,lift:-1*t,sy:1+.045*t,sx:1+.03*t,shift:1.6*t,gazeX:.8*t,gazeY:-.5,face:Y({sx:1.75,sy:.86},{sx:1.9,sy:.96})}},scheming:e=>({yaw:e.base.yaw-.05+.1*e.wave(3.4),pitch:e.base.pitch-.14,roll:2*e.wave(3.4),shift:.5*e.wave(.24),lift:.5,sy:.955,sx:1.025,gazeX:Math.sin(1.4*e.wave(3.4)),gazeY:.05,face:Y({sx:1.9,sy:.56,lid:.26,tilt:.42,cheek:.3}),emotes:X("idea")}),mischievous:e=>({yaw:e.base.yaw+.05,roll:-8+3*e.wave(1.4),lift:-.8*Math.abs(e.wave(.7)),pitch:e.base.pitch-.05,sy:.99,sx:1.01,gazeX:.6,gazeY:.1,face:Y({sx:1.7,sy:.74,lid:.26,tilt:.42,cheek:.62},{sx:1.7,sy:.82,lid:.12,tilt:.3,cheek:.62}),emotes:X("horns")}),detective:e=>{let n=Math.sin(1.3*e.wave(4.8));return{yaw:e.base.yaw+.18+.2*n,pitch:e.base.pitch-.09,roll:6+2*n,shift:1.4*n,sy:.99,sx:1,gazeX:.8*n,gazeY:.35,face:Y({sx:1.5,sy:.44,lid:.35,tilt:.2,dx:-.12},{sx:1.7,sy:.62}),emotes:X("monocle")}},dizzy:e=>{let n=ht*e.t/1.9,t=Math.cos(n)*e.live,o=Math.sin(n)*e.live;return{yaw:e.base.yaw+.16*o,pitch:e.base.pitch+.07*t,roll:8*t+(e.reducedMotion?5:0),shift:2.2*t,sy:.985+.015*o,gazeX:.4*t,gazeY:.4*o,face:Y({cross:1,turn:.35*e.wave(1.27)},{cross:1,turn:.35*e.wave(1.43,1)}),emotes:X("stars")}},glitching:e=>{let n=e.reducedMotion?5:Math.floor(e.t*9),t=r=>oe(e.seed^77,n*5+r),o=e.reducedMotion||t(0)>.45?1:0;return{yaw:e.base.yaw+o*(t(1)-.5)*.3,roll:o*(t(2)-.5)*7,shift:o*(t(3)-.5)*6*e.live,sy:1+o*(t(4)-.5)*.12,sx:1+o*(t(1)-.5)*.12,face:Y({block:1,sx:1,size:.62+.4*t(2),dy:.16*(t(3)-.5)},{block:o,sx:1.9,sy:o?1:.2,size:.62+.4*t(4),dy:.2*(t(1)-.5)}),emotes:X("pixels")}},frozen:e=>({yaw:e.base.yaw*.7,shift:.5*e.wave(.07),roll:-2+.5*e.wave(.09),sy:1.015,sx:.945,gazeX:.12*e.wave(.1),face:Y({sx:1.7,sy:.32,turn:-.12,dx:.1}),emotes:X("snow")}),shy:e=>{let n=ne(e,4.2,.2),t=Ne(n,.45,.6,.78,.9);return{yaw:e.base.yaw-.16+.12*t,pitch:e.base.pitch-.14+.06*t,roll:-8+2*t,lift:.8,sy:.945+.02*t,sx:.98,shift:-1.2+1*t,gazeX:-.8+1.7*t,gazeY:.8-.8*t,face:Y({sx:.95,sy:.44+.12*t,dx:.14}),emotes:X("blush")}},cool:e=>{let n=ne(e,2.8,.3),t=Be(n,.1,.4);return{yaw:e.base.yaw+.06,pitch:e.base.pitch+.12-.12*t,roll:-7+2*e.wave(5.6),lift:.6*t-.4,sy:1+.008*e.wave(2.8),sx:1,face:Y({shade:1}),emotes:X("shades")}},heroic:e=>({yaw:e.base.yaw-.14,pitch:e.base.pitch+.14,roll:-4+.8*e.wave(3),lift:-1.6+.6*e.wave(3),sy:1.05+.008*e.wave(3,1),sx:1.02,gazeX:-.35,gazeY:-.6,face:Y({sx:1.55,sy:.84,lid:.22,tilt:.3}),emotes:X("cape")}),rocket:e=>{let n=.5-.5*Math.cos(ht*e.t/2.8)*e.live;return{yaw:e.base.yaw*.5,pitch:e.base.pitch+.1,shift:.5*e.wave(.08),roll:1.6*e.wave(1.4),lift:-5-6*n,sy:1.05+.03*n,sx:.965-.015*n,gazeY:-1,face:Y({sx:1.5,sy:.78,dy:-.06,lid:.1,tilt:.18}),emotes:X("thrust")}},sparkle:e=>({roll:4*e.wave(2.5),lift:-1.4-1*e.wave(1.25),sy:1.01+.014*e.wave(1.25),sx:1,gazeY:-.2,face:Y({star:1,size:1+.08*e.wave(1.25),turn:.14*e.wave(2.5)},{star:1,size:1-.08*e.wave(1.25),turn:-.14*e.wave(2.5)}),emotes:X("sparkles")})},hc=new Set(["crying","relieved","sleeping","zen","meditating","laughing","shocked","dizzy","glitching","frozen","cool","love","sparkle","sleepy","yawning","wink","proud","dancing","celebrating","giggling"]),Qn=Object.fromEntries(Object.keys(za).map(e=>[e,{id:e,pose(n){var a;let t=za[e](n),o=!n.reducedMotion&&!hc.has(e),r=n.mood==="happy"&&t.face?t.face.map(s=>({...s,cheek:Math.max(s.cheek,.5)})):t.face;return{blink:o?dt(n.seed,n.t):0,eyes:fc,...t,sy:((a=t.sy)!=null?a:1)+.006*n.wave(3.3),face:r}}}]));var Jn={sx:1,sy:1,size:1,dx:0,dy:0,turn:0,lid:0,tilt:0,cheek:0,closed:0,chevron:0,heart:0,star:0,cross:0,block:0,shade:0},$a=Object.keys(Jn),af=Object.keys(Qn),pc=["idle","thinking","working","waiting","blocked","done"],yc=["neutral","happy"];function bc(e){return pc.includes(e)||xc(e)}function xc(e){return typeof e=="string"&&Object.hasOwn(Qn,e)}function vc(e){return yc.includes(e)}function gc(e){return{state:bc(e.state)?e.state:e.motion==="thinking"?"thinking":"idle",mood:vc(e.mood)?e.mood:e.motion==="happy"?"happy":"neutral"}}var Ta=-.3,La=.2,Mc=.32,wc=.18,Sc=.7,Ze=Math.PI*2;function Ht(e){let n=2166136261;for(let t=0;t<e.length;t++)n^=e.charCodeAt(t),n=Math.imul(n,16777619);return n>>>0}var Ve=(e,n,t)=>Math.min(t,Math.max(n,e)),Da=e=>{let n=Ve(e,0,1);return n*n*(3-2*n)},wn=(e,n,t)=>e+(n-e)*t;function kc(e,n){let o=Math.floor(n/1.9),r=l=>oe(e,1e3+l*3)<.4?[0,0]:[(oe(e,1001+l*3)*2-1)*.6,(oe(e,1002+l*3)*2-1)*.35],a=r(o-1),s=r(o),i=Da((n-o*1.9)/.16);return[a[0]+(s[0]-a[0])*i,a[1]+(s[1]-a[1])*i]}function Ec(e,n){let o=Math.floor(n/.62),r=l=>[(oe(e,2001+l*3)*2-1)*.8,.1+oe(e,2002+l*3)*.5],a=r(o-1),s=r(o),i=Da((n-o*.62)/.12);return[wn(a[0],s[0],i),wn(a[1],s[1],i)]}function Pc(e,n,t){var l,c,u,m,f,d,h,p,b,y;let o=Ve(t,0,1),r=(v,M)=>wn(v,M,o),a=e.ribbons>0&&n.ribbons>0?r(e.sweep,n.sweep):e.ribbons>0?e.sweep:n.sweep,s=e.ribbons>0&&n.ribbons>0?r(e.cage,n.cage):e.ribbons>0?e.cage:n.cage,i=v=>{var E,P,k,A;let M=(P=(E=e.face)==null?void 0:E[v])!=null?P:Jn,g=(A=(k=n.face)==null?void 0:k[v])!=null?A:Jn;return Object.fromEntries($a.map(x=>[x,r(M[x],g[x])]))};return{...e.shift||n.shift?{shift:r((l=e.shift)!=null?l:0,(c=n.shift)!=null?c:0)}:{},...e.face&&o<1||n.face&&o>0?{face:[i(0),i(1)]}:{},...e.emotes||n.emotes?{emotes:ka((u=e.emotes)!=null?u:[],(m=n.emotes)!=null?m:[],r)}:{},...(f=e.emotes)!=null&&f.length||(d=n.emotes)!=null&&d.length?o<=0?e.swap&&{swap:e.swap}:o>=1?n.swap&&{swap:n.swap}:{swap:{from:(p=(h=e.swap)!=null?h:e.emotes)!=null?p:[],to:(y=(b=n.swap)!=null?b:n.emotes)!=null?y:[],t:o}}:{},yaw:r(e.yaw,n.yaw),pitch:r(e.pitch,n.pitch),roll:r(e.roll,n.roll),lift:r(e.lift,n.lift),sx:r(e.sx,n.sx),sy:r(e.sy,n.sy),gazeX:r(e.gazeX,n.gazeX),gazeY:r(e.gazeY,n.gazeY),blink:r(e.blink,n.blink),squintL:r(e.squintL,n.squintL),squintR:r(e.squintR,n.squintR),eyes:{arc:r(e.eyes.arc,n.eyes.arc),slit:r(e.eyes.slit,n.eyes.slit)},ribbons:r(e.ribbons,n.ribbons),cage:s,sweep:a,marks:fa(e.marks,n.marks,r)}}function Zo(e){let n=Nc(e),t=e.blend;if(!t||!(t.t<1))return n;let o=typeof t.from=="string"?{motion:t.from}:t.from,r=Sn(Tt(o).state)===Sn(Tt(e).state)?e.stateAge:o.age,a=Zo({...e,state:o.state,mood:o.mood,motion:o.motion,stateAge:r,blend:o.blend});return Pc(a,n,Number.isFinite(t.t)?t.t:1)}var Mn=3.87,Ac=6.2,Ia=9,Rc=.5,zc=1.2,Tc=1.2,Ca=7.5,Lc=1.5,_a=1.5,Cc=6.2;function Fc(e,n){let t=zc+Tc*oe(e,41);if(n<t)return null;let o=Math.floor((n-t)/Ca);for(let r of[o,o-1]){if(r<0)continue;let a=t+r*Ca+(r?Lc*oe(e,60+r):0);if(n>=a&&n<a+_a)return n-a}return null}var $c=e=>e-Ze*Math.round(e/Ze),Dc=3.79,Ic=(Ia*Ze+.5)/2.4625;function Fa(e){let n=Ic;return e<=0?0:e<.24?-.25*(1-Math.cos(Math.PI*e/.24)):e<.54?-.5+n*(e-.24)**2/.6:e<2.54?-.5+n*(e-.39):e<Dc?-.5+n*2.15+1.25*n*(1-(1-(e-2.54)/1.25)**4)/4:Ia*Ze}function _c({seed:e,t:n,reducedMotion:t,sway:o,wave:r,base:a},s){let i={...a};i.yaw+=.07*o*r(6.1*s),i.pitch+=.04*o*r(4.7*s,1),i.roll=1.6*r(5.3*s,2),i.lift=t?0:-.45*(1-Math.cos(Ze*n/(3.4*s)));let l=r(3.4*s,-Math.PI/2);return i.sy=1+.012*l,i.sx=1-.008*l,t||(i.blink=dt(e,n),[i.gazeX,i.gazeY]=kc(e,n)),i}var Yc={idle:{id:"idle",pose(e){if(e.mood!=="happy")return e.rest();let{t:n,reducedMotion:t,live:o,wave:r}=e,a={...e.base},s=.92,i=t?.5:(n%s+s)%s/s,l=4*i*(1-i),c=t?0:Ve(1-Math.min(i,1-i)/.12,0,1);return a.lift=t?0:-3.2*l,a.sy=1-.09*c+.03*l*o,a.sx=1+.07*c-.015*l*o,a.roll=4.5*r(s*2),a.yaw+=.1*r(s*2,.6),a}},thinking:{id:"thinking",pose({seed:e,t:n,reducedMotion:t,live:o,sway:r,wave:a,base:s}){let i={...s};return i.yaw+=.12+.05*r*a(7.3),i.pitch+=.08,i.roll=-5+1.4*a(4.1),i.lift=-.5*(1-Math.cos(Ze*n/5.2))*o,i.gazeX=.55+.3*a(5.6),i.gazeY=-.8,i.squintL=.22,i.squintR=.32+.1*a(3.1),t||(i.blink=dt(e,n*.7)),i.marks=[{mark:ma,weight:1}],i}},working:{id:"working",pose({seed:e,time:n,t,stateAge:o,reducedMotion:r,live:a,sway:s,wave:i,base:l}){let c={...l},u=i(.7);c.yaw+=.08*s*i(2.3,.4),c.pitch-=.05,c.roll=3+.6*u,c.lift=-.3*(.5+.5*u)*a,c.sy=.99-.008*u,c.sx=1.005+.005*u,c.squintL=.25,c.squintR=.25,r?(c.gazeX=.15,c.gazeY=.3):([c.gazeX,c.gazeY]=Ec(e,t),c.blink=dt(e,t*1.3));let m=Number.isFinite(o)?Math.max(0,o):Math.max(0,n),f=r?null:Fc(e,m);if(f!==null){let d=Cc*f,h=Ze*(1-(1+d)*Math.exp(-d)),p=Math.sin(h/2);c.ribbons=Ve(f/.16,0,1)*Ve((_a-f)/.5,0,1),c.sweep=h,c.yaw+=.22*p,c.roll+=3*p,c.lift-=1.2*p,c.gazeX=Ve(c.gazeX*(1-p)-.85*Math.sin(h),-1,1),c.gazeY=c.gazeY*(1-p)-.3*p}return c}},waiting:{id:"waiting",pose({seed:e,t:n,reducedMotion:t,live:o,sway:r,wave:a,base:s}){let i={...s},l=t?0:(n%6.5+6.5)%6.5/6.5,c=Math.sin(Ze*Ve(l/.33,0,1));return i.yaw+=.04*r*a(7.4),i.pitch+=.02+.03*c,i.roll=7+1.2*a(6.4,2),i.lift=-.3*(1-Math.cos(Ze*n/6.5))*o,i.sy=1+.025*c,i.sx=1-.012*c,i.gazeX=.5+.15*a(8.2),i.gazeY=.1,i.eyes={arc:s.eyes.arc,slit:1-s.eyes.arc},t||(i.blink=dt(e,n*.6)),i}},blocked:{id:"blocked",pose:()=>({sy:1.02,sx:.99,marks:[{mark:ua,weight:1}]})},done:{id:"done",startAge:Mn,pose(e){let{seed:n,stateAge:t,reducedMotion:o}=e,r=e.rest(1.25),a=!o&&Number.isFinite(t)?Math.max(0,t):Mn,s=Ac*(1+.15*oe(n,31)),i=Math.floor(a/s),l=a-i*s;if(l<Mn){let c=Math.sin(Math.PI*l/Mn),u=i%2?-1:1,m=Fa(l)*u;r.yaw+=$c(m/3),r.lift-=2.2*c,r.sy+=.04*c,r.ribbons=Ve(l/.1,0,1)*Ve((Mn-l)/Rc,0,1),r.cage=1,r.sweep=u*Math.max(0,Fa(l))}return r}}};function Oc(e){let n=e;return typeof n=="object"&&n!==null&&typeof n.id=="string"&&typeof n.pose=="function"}function Ko(e){var n;return typeof e=="string"?(n=Yc[e])!=null?n:Qn[e]:e}function Sn(e){return typeof e=="string"?e:e.id}function Tt(e){let n=gc(e);return Oc(e.state)?{state:e.state,mood:n.mood}:n}var Xc=["yaw","pitch","roll","lift","sx","sy","gazeX","gazeY","blink","squintL","squintR","ribbons","cage","sweep"];function Bc(e,n){var r,a;let t={...e};if(typeof n!="object"||n===null)return t;let o=(s,i)=>typeof s=="number"&&Number.isFinite(s)?s:i;for(let s of Xc)t[s]=o(n[s],e[s]);if(t.eyes={arc:o((r=n.eyes)==null?void 0:r.arc,e.eyes.arc),slit:o((a=n.eyes)==null?void 0:a.slit,e.eyes.slit)},n.marks!==void 0&&(t.marks=da(n.marks)),o(n.shift,0)&&(t.shift=n.shift),Array.isArray(n.face)){let s=i=>Object.fromEntries($a.map(l=>{var c,u;return[l,o((u=(c=n.face)==null?void 0:c[i])==null?void 0:u[l],Jn[l])]}));t.face=[s(0),s(1)]}return n.emotes!==void 0&&(t.emotes=Ea(n.emotes)),t}function Nc(e){let{seed:n,time:t,gaze:o,reducedMotion:r,view:a}=e,{state:s,mood:i}=Tt(e),l=r?0:t+oe(n,7)*10,c=o&&Number.isFinite(o.x)&&Number.isFinite(o.y)?[Ve(o.x,-1,1),Ve(o.y,-1,1)]:null,u=c?Number.isFinite(o==null?void 0:o.weight)?Ve(o==null?void 0:o.weight,0,1):1:0,m={yaw:Ta,pitch:La,roll:0,lift:0,sx:1,sy:1,gazeX:0,gazeY:0,blink:0,squintL:0,squintR:0,eyes:{arc:i==="happy"?1:0,slit:0},ribbons:0,cage:0,sweep:0,marks:[]},f={seed:n,time:t,t:l,stateAge:e.stateAge,mood:i,reducedMotion:r,live:r?0:1,sway:1-.7*u,wave:(h,p=0)=>r?0:Math.sin(Ze*l/h+p),base:m},d=Bc(m,Ko(s).pose({...f,rest:(h=1)=>_c(f,h)}));if(c&&u>0){let h=r?1:Sc,p=u*(1-d.eyes.arc);d.gazeX=wn(d.gazeX,c[0]*h,p),d.gazeY=wn(d.gazeY,c[1]*h,p),r||(d.yaw+=u*(c[0]*Mc-Ta),d.pitch+=u*(-c[1]*wc-La/2))}return a&&Number.isFinite(a.yaw)&&Number.isFinite(a.pitch)&&(d.yaw+=a.yaw,d.pitch+=a.pitch),d}var Vc=e=>{let n=Math.min(1,Math.max(0,e));return n*n*(3-2*n)};function Qo(e){return Vc(e/520)}function Jo(e,n=1,t=0){let o=e.blend;if(!o)return e;let{blend:r,...a}=e,s=n*(1-o.t);return s<.02||t>=3?a:{...a,blend:{from:typeof o.from=="string"?o.from:Jo(o.from,s,t+1),t:o.t}}}function Ya(){let e=jn,n=null,t=null;return{step({now:o,target:r,hold:a=!1,reducedMotion:s,...i}){let l=n===null?0:(o-n)/1e3;n=o;let c=!1;a||({state:e,moving:c}=ia(e,r,l,s));let{state:u,mood:m}=Tt(i),f=t!==null&&Sn(u)===Sn(t.state);if(t&&f&&(t.state=u),t&&(!f||m!==t.mood)){let b={state:t.state,mood:t.mood,age:(o-t.began)/1e3,blend:t.blend&&{from:t.blend.from,t:Qo(o-t.since)}};t={state:u,mood:m,blend:s?void 0:{from:Jo(b),t:0},since:o,began:f?t.began:o}}let d=Ko(u).startAge;t!=null||(t={state:u,mood:m,since:o,began:o-(Number.isFinite(d)?Math.max(0,d):0)*1e3});let h=s?1:Qo(o-t.since),p;return t.blend&&h<1?p={from:t.blend.from,t:h}:t.blend=void 0,{gaze:la(e),motionBlend:p,stateAge:(o-t.began)/1e3,moving:c||p!==void 0}},reset(){e=jn,n=null,t=null}}}function Qe(e){if(typeof e!="string")return null;let n=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(e.trim());if(!n)return null;let t=n[1];return t.length===3&&(t=t[0]+t[0]+t[1]+t[1]+t[2]+t[2]),[parseInt(t.slice(0,2),16),parseInt(t.slice(2,4),16),parseInt(t.slice(4,6),16)]}function Ke([e,n,t]){let o=r=>Math.round(Math.min(255,Math.max(0,r))).toString(16).padStart(2,"0");return`#${o(e)}${o(n)}${o(t)}`}function eo(e,n,t){return[e[0]+(n[0]-e[0])*t,e[1]+(n[1]-e[1])*t,e[2]+(n[2]-e[2])*t]}var Uc=e=>{let n=e/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4},Gc=e=>255*(e<=.0031308?12.92*e:1.055*e**(1/2.4)-.055);function pt(e){let[n,t,o]=e.map(Uc),r=Math.cbrt(.4122214708*n+.5363325363*t+.0514459929*o),a=Math.cbrt(.2119034982*n+.6806995451*t+.1073969566*o),s=Math.cbrt(.0883024619*n+.2817188376*t+.6299787005*o),i=.2104542553*r+.793617785*a-.0040720468*s,l=1.9779984951*r-2.428592205*a+.4505937099*s,c=.0259040371*r+.7827717662*a-.808675766*s,u=Math.atan2(c,l)*180/Math.PI;return[i,Math.hypot(l,c),u<0?u+360:u]}function Oa(e,n,t){let o=n*Math.cos(t*Math.PI/180),r=n*Math.sin(t*Math.PI/180),a=(e+.3963377774*o+.2158037573*r)**3,s=(e-.1055613458*o-.0638541728*r)**3,i=(e-.0894841775*o-1.291485548*r)**3;return[4.0767416621*a-3.3077115913*s+.2309699292*i,-1.2684380046*a+2.6097574011*s-.3413193965*i,-.0041960863*a-.7034186147*s+1.707614701*i]}function it(e,n,t){let o=s=>Oa(e,s,t).every(i=>i>=-1e-4&&i<=1.0001),r=0,a=n;if(!o(a)){for(let s=0;s<20;s++){let i=(r+a)/2;o(i)?r=i:a=i}a=r}return Oa(e,a,t).map(Gc)}function Xa(e){var r;let[n,t,o]=pt((r=Qe(e))!=null?r:[255,106,26]);return t<.04?Ke(it(n>.7?.6:.72,t,o)):n>.7&&o>45&&o<115?Ke(it(.7,.19,o-24)):Ke(it(n>.68?.56:.71,Math.max(.13,t*.9),o))}function Ba(e,n,t){let o=Qe(e),r=Qe(n);if(!o||!r)return e;let[a,s,i]=pt(o),[l,c,u]=pt(r),m=(i-u)*Math.PI/180;return Math.hypot(a-l,s*Math.cos(m)-c,s*Math.sin(m))>t?e:i>60&&i<115&&s>.1?Ke(it(l>.86?.72:.91,s*.85,l>.86?i-24:i+12)):Ke(it(l>.8?l-.18:l+.16,s*.8,i))}var Lt=(e,n,t)=>Math.min(t,Math.max(n,e)),ar=e=>{let n=Lt(e,0,1);return n*n*(3-2*n)},Na=e=>{let n=Math.round(e*100)/100;return(Object.is(n,-0)?0:n).toString()},qc=228.541,jc=80,tr=jc/qc,nr=2,or=38.8*(116/114.2705),Va=180,ze=180;function Hc(e,n,t){let o=0;for(let m of e)for(let f of m)o+=f.length;let r=new Float64Array(4*o),a=new Int32Array(o),s=new Int32Array(o),i=new Int32Array(ze+1),l=0;for(let m of e)for(let f of m)for(let d=0;d<f.length;d++,l++){let h=f[d],p=f[(d+1)%f.length];r[4*l]=h[0],r[4*l+1]=h[1],r[4*l+2]=p[0]-h[0],r[4*l+3]=p[1]-h[1];let b=h[0]-n,y=h[1]-t,v=p[0]-n,M=p[1]-t,g=Math.atan2(y,b),E=Math.atan2(b*M-y*v,b*v+y*M),P=b*b+y*y<1e-6||v*v+M*M<1e-6||Math.abs(E)>Math.PI-.1,k=Math.floor(Math.min(g,g+E)/Math.PI*ze)-1,A=Math.floor(Math.max(g,g+E)/Math.PI*ze)+1;a[l]=P?0:(k%ze+ze)%ze,s[l]=P||!(A-k<ze)?ze-1:A-k;for(let x=0;x<=s[l];x++)i[(a[l]+x)%ze+1]++}for(let m=0;m<ze;m++)i[m+1]+=i[m];let c=new Int32Array(i[ze]),u=i.slice(0,ze);for(l=0;l<o;l++)for(let m=0;m<=s[l];m++)c[u[(a[l]+m)%ze]++]=4*l;return m=>{let f=Math.cos(m),d=Math.sin(m),h=Math.atan2(d,f)/Math.PI,p=Math.floor((h-Math.floor(h))*ze),b=p>=0&&p<ze,y=0;for(let v=b?i[p]:0,M=b?i[p+1]:o;v<M;v++){let g=b?c[v]:4*v,E=r[g],P=r[g+1],k=r[g+2],A=r[g+3],x=f*A-d*k;if(Math.abs(x)<1e-12)continue;let w=((E-n)*A-(P-t)*k)/x,S=((E-n)*d-(P-t)*f)/x;S>=0&&S<=1&&(y=Math.max(y,Math.abs(w)))}return y}}function Wc(e){return Array.from({length:no},(n,t)=>Kc+t*Math.PI/no+(oe(e,450+t)-.5)*Qc)}function sr(e,n,t){let o=Hc(e,n,t),r=Array.from({length:Va},(a,s)=>o(s*Math.PI/Va));return{cx:n,cy:t,at:o,max:Math.max(...r)*1.02}}var Zc=.386,Kc=.157,Qc=.24,Jc=.08,ja=38,e0=[2.2,3.4],t0=[.74,.94],n0=[.5,1.1],Ha=2.5,o0=.18,Wa=[8,10.5],r0=[6.6,8.6],Za=[5.6,7.4],a0=[3,5],s0=e=>e<=3?Wa:e===4?r0:Za,Ka=1.7*1.98,Ua=.72,i0=.34,l0=[.055,.105],c0=[6.3,15],u0=4,er=3,no=3,Ga=24,to=Array.from({length:Ga+1},(e,n)=>n/Ga),m0=6,f0=.02,qa=7,lt=(e,n)=>e[0]+(e[1]-e[0])*n;function Qa(e){let n=Wa[1]*Ka*tr;return{radius:(e===void 0?or:e+nr)+(ja+Ha*u0)*tr,width:n,band:n/2}}function Ja(e,n,t,o,r=0,a=0,s,i=!0){let l=Lt(n,0,1),c=a>=.5?1:0;if(l<=.01)return[];let u=s?s.cx:(e.minX+e.maxX)/2,m=s?s.cy:(e.minY+e.maxY)/2,f=Wc(t),d=M=>f[M],h=c&&s?Math.max(...f.map(M=>s.at(M)))+nr:or,p=tr,b=r<0?-1:1,y=Math.abs(r)/lt(c0,c),v=[];for(let M=0;M<(c?no:1);M++){let g=d(M),E=Zc+(oe(t,460+M)-.5)*Jc,P=c?h:s?s.at(g)+nr:or,k=M||c>0?er:Math.round(lt(a0,oe(t,47)));for(let A=0;A<k;A++){let x=I=>oe(t,500+(M*er+A)*11+I),S=(c>0?A*no+M:A)*lt(l0,x(7)),R=y-S;if(R<=0)continue;let z=y>0?Math.abs(r)*(S/y):0,C=g,T=E,F=Math.sin(T),L=Math.cos(T),$=Math.cos(C),O=Math.sin(C),j=P+A*ja*p/(k-1)+lt([0,Ha],x(2))*p*R,V=(Math.abs(r)-z)*lt(t0,x(3))+lt(n0,x(4))*R,U=b*(z+V-o0*x(5)),_=1-Lt(l*1.25,0,1),W=Math.min(lt(e0,x(6)),V)*(1-_*_*(3-2*_));if(W<=.02)continue;let ce=lt(s0(k),x(8))*(1-c)+lt(Za,x(8))*c,ee=Lt(Math.cos(U)*L,0,1),ie=ce*Ka*p*(Ua+(1-Ua)*ee)*ar(R/i0)*(1-.72*_*_),ae=I=>U-b*W*(1-I),le=I=>1-(U-I)/(b*W),ue=f0/W,Q=to,Se=Math.min(U,U-b*W),Z=Math.max(U,U-b*W);for(let I=Math.ceil((Se-Math.PI/2)/Math.PI);Math.PI/2+I*Math.PI<Z;I++){let K=le(Math.PI/2+I*Math.PI);Q===to&&(Q=to.slice());for(let J of[-ue,0,ue])K+J>0&&K+J<1&&Q.push(K+J)}Q!==to&&Q.sort((I,K)=>I-K);let B=Q.map(I=>Math.cos(ae(I)+b*1e-6)>0),G=[],he=[],Me=[],Ee=[];for(let I of Q){let K=ae(I),J=Math.sin(K),Oe=Math.cos(K),Ae=J*F,ge=-Oe,Ce=Math.hypot(Ae,ge)||1,at=Ae/Ce,st=ge/Ce,We=ge*F;G.push([u+j*(J*$-We*O),m+j*(J*O+We*$)]),Me.push([at*$-st*O,at*O+st*$]),he.push(.5+.5*I),Ee.push(j*(Oe*Oe+F*F*J*J)**1.5/F)}let Pe=Q.length-1,Pt=0;for(let I=1;I<=Pe;I++)Pt+=Math.hypot(G[I][0]-G[I-1][0],G[I][1]-G[I-1][1]);ie=Math.min(ie,.34*Pt);for(let I=0;I<=Pe;I++)he[I]=Math.min(he[I]*(ie/2),.9*Ee[I]);let qn=(I,K)=>[G[I][0]+K*Me[I][0]*he[I],G[I][1]+K*Me[I][1]*he[I]],Ut=(I,K)=>{let J=K?G[I-1]:G[I+1],Oe=K?G[I][0]-J[0]:J[0]-G[I][0],Ae=K?G[I][1]-J[1]:J[1]-G[I][1],ge=Math.hypot(Oe,Ae)||1;Oe/=ge,Ae/=ge;let[Ce,at]=Me[I],st=he[I],We=[];for(let At=1;At<qa;At++){let pe=Math.PI*At/qa,Rt=K?Math.cos(pe):-Math.cos(pe),zt=K?Math.sin(pe):-Math.sin(pe);We.push([G[I][0]+(Ce*Rt+Oe*zt)*st,G[I][1]+(at*Rt+Ae*zt)*st])}return We},Ie=0;for(let I=1;I<=Pe;I++){let K=I<Pe&&B[I]!==B[Ie];if(I<Pe&&!K&&I-Ie<m0)continue;let J=I,Oe=!B[Ie],Ae=J<Pe&&(!K||Oe)?J+1:J,ge=Ie>0&&Oe&&B[Ie-1]?Ie-1:Ie,Ce=[];for(let pe=ge;pe<=Ae;pe++)Ce.push(qn(pe,1));Ae===Pe&&Ce.push(...Ut(Pe,!0));for(let pe=Ae;pe>=ge;pe--)Ce.push(qn(pe,-1));ge===0&&Ce.push(...Ut(0,!1));let at=1/0,st=-1/0,We=1/0,At=-1/0;for(let pe=0;pe<Ce.length;pe++){let Rt=Ce[pe][0],zt=Ce[pe][1];Rt<at&&(at=Rt),Rt>st&&(st=Rt),zt<We&&(We=zt),zt>At&&(At=zt)}v.push({d:i?`M${Ce.map(pe=>`${Na(pe[0])} ${Na(pe[1])}`).join("L")}Z`:"",points:Ce,front:B[Ie],box:{x:at,y:We,w:st-at,h:At-We},ribbon:M*er+A,along:[Q[Ie],Q[J]],from:G[Ie],to:G[J]}),Ie=I}}}return v}var rr=.45,es=e=>ar((Lt(e,0,1)-rr)/(1-rr));function d0(e){return Lt(Math.min(e.maxX-e.minX,e.maxY-e.minY),34,78)}var ir="between";function h0(e,n,t){if(!e.length||!n.length||![...e,...n].every(a=>a.round))return null;let o=Math.max(e.length,n.length),r=(a,s)=>a+(s-a)*t;return Array.from({length:o},(a,s)=>{let i=e[Math.floor(s*e.length/o)],l=n[Math.floor(s*n.length/o)],c=r(i.box.w*i.scale,l.box.w*l.scale),u=r(i.box.h*i.scale,l.box.h*l.scale);return{shape:`${ir}${s}`,d:Go(c,u),box:{x:-c/2,y:-u/2,w:c,h:u},x:r(i.x,l.x),y:r(i.y,l.y),turn:r(i.turn,l.turn),scale:1,round:!0}})}function lr(e,n,t,o,r){let a={unit:d0(e),time:r?0:o+oe(t,9)*10,still:r},s=n.map(({mark:m,weight:f})=>({parts:ha(m.parts(a)),weight:f}));if(s.length!==2)return s;let[i,l]=s,c=i.weight+l.weight,u=h0(i.parts,l.parts,l.weight/c);return u?[{parts:u,weight:c}]:s}function ts(e,n,t,o,r){let a=(e.minX+e.maxX)/2,s=(e.minY+e.maxY)/2;return lr(e,n,t,o,r).flatMap(({parts:i,weight:l})=>{let c=es(l);return c>0?i.map(u=>({...u,x:a+u.x*c,y:s+u.y*c,scale:u.scale*c})):[]})}function ns(e){let n=o=>1-ar(Lt(o,0,1)/.55),t=n(e.reduce((o,r)=>o+r.weight,0));return e.some(o=>es(o.weight)>0)?t:Math.max(t,n(rr))}var yt={maxChars:6e3,maxSegments:400,maxSubpaths:16,coordMin:-20,coordMax:120},p0={M:2,L:2,H:1,V:1,C:6,S:4,Q:4,T:2,A:7,Z:0},be=class extends Error{};function y0(e){if(/[^MmLlHhVvCcSsQqTtAaZz0-9.,eE+\-\s]/.test(e)){let r=e.match(/[^MmLlHhVvCcSsQqTtAaZz0-9.,eE+\-\s]/)[0];throw new be(`unsupported character ${JSON.stringify(r)} (allowed commands: M L H V C S Q T A Z)`)}let n=[],t=/([MmLlHhVvCcSsQqTtAaZz])|([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)|([\s,]+)/y,o=0;for(;o<e.length;){t.lastIndex=o;let r=t.exec(e);if(!r)throw new be(`cannot parse path near ${JSON.stringify(e.slice(o,o+12))}`);r[1]?n.push(r[1]):r[2]&&n.push(Number(r[2])),o=t.lastIndex}return n}function Ct(e,n=!0){if(typeof e!="string"||e.trim()==="")throw new be("path is empty");if(e.length>yt.maxChars)throw new be(`path longer than ${yt.maxChars} characters`);let t=y0(e),o=[],r=0,a=0,s=0,i=0,l=0,c=null,u=null,m="",f=0,d=!1;for(;r<t.length;){let h=t[r];if(typeof h=="string"){if(m=h,r++,m==="Z"||m==="z"){if(!d)throw new be("Z without an open subpath");o.push({c:"Z"}),a=i,s=l,c=u=null,d=!1;continue}}else if(m){if(m==="Z"||m==="z")throw new be("numbers after Z")}else throw new be("path must start with M");let p=m.toUpperCase(),b=m!==p;if(o.length===0&&p!=="M")throw new be("path must start with M");let y=p0[p],v=[];for(let k=0;k<y;k++){let A=t[r+k];if(typeof A!="number")throw new be(`command ${m} expects ${y} numbers`);if(!Number.isFinite(A))throw new be("non-finite number");v.push(A)}r+=y;let M=b?a:0,g=b?s:0,E=null,P=null;switch(p){case"M":{d&&o.push({c:"Z"}),a=v[0]+M,s=v[1]+g,i=a,l=s,o.push({c:"M",x:a,y:s}),f++,d=!0,m=b?"l":"L";break}case"L":a=v[0]+M,s=v[1]+g,o.push({c:"L",x:a,y:s});break;case"H":a=v[0]+M,o.push({c:"L",x:a,y:s});break;case"V":s=v[0]+g,o.push({c:"L",x:a,y:s});break;case"C":{let k={c:"C",x1:v[0]+M,y1:v[1]+g,x2:v[2]+M,y2:v[3]+g,x:v[4]+M,y:v[5]+g};o.push(k),E=[k.x2,k.y2],a=k.x,s=k.y;break}case"S":{let k=c?2*a-c[0]:a,A=c?2*s-c[1]:s,x={c:"C",x1:k,y1:A,x2:v[0]+M,y2:v[1]+g,x:v[2]+M,y:v[3]+g};o.push(x),E=[x.x2,x.y2],a=x.x,s=x.y;break}case"Q":{let k={c:"Q",x1:v[0]+M,y1:v[1]+g,x:v[2]+M,y:v[3]+g};o.push(k),P=[k.x1,k.y1],a=k.x,s=k.y;break}case"T":{let k=u?2*a-u[0]:a,A=u?2*s-u[1]:s,x={c:"Q",x1:k,y1:A,x:v[0]+M,y:v[1]+g};o.push(x),P=[k,A],a=x.x,s=x.y;break}case"A":{let[k,A,x,w,S]=v;if(k<0||A<0)throw new be("arc radii must be non-negative");if(w!==0&&w!==1||S!==0&&S!==1)throw new be("arc flags must be 0 or 1, written as separate numbers");a=v[5]+M,s=v[6]+g,o.push({c:"A",rx:k,ry:A,rot:x,large:w,sweep:S,x:a,y:s});break}default:throw new be(`unsupported command ${m}`)}if(c=E,u=P,o.length>yt.maxSegments)throw new be(`more than ${yt.maxSegments} segments`)}if(d&&o.push({c:"Z"}),f>yt.maxSubpaths)throw new be(`more than ${yt.maxSubpaths} subpaths`);for(let h of n?o:[])for(let[p,b]of Object.entries(h))if(!(p==="c"||typeof b!="number")&&!(p==="rot"||p==="large"||p==="sweep")&&(b<yt.coordMin||b>yt.coordMax))throw new be(`coordinate ${b} far outside the 0..100 viewBox`);return o}function ve(e){let n=Math.round(e*100)/100;return(Object.is(n,-0)?0:n).toString()}function kn(e){let n=[];for(let t of e)switch(t.c){case"M":n.push(`M${ve(t.x)} ${ve(t.y)}`);break;case"L":n.push(`L${ve(t.x)} ${ve(t.y)}`);break;case"C":n.push(`C${ve(t.x1)} ${ve(t.y1)} ${ve(t.x2)} ${ve(t.y2)} ${ve(t.x)} ${ve(t.y)}`);break;case"Q":n.push(`Q${ve(t.x1)} ${ve(t.y1)} ${ve(t.x)} ${ve(t.y)}`);break;case"A":n.push(`A${ve(t.rx)} ${ve(t.ry)} ${ve(t.rot)} ${t.large} ${t.sweep} ${ve(t.x)} ${ve(t.y)}`);break;case"Z":n.push("Z");break}return n.join("")}function b0(e,n,t,o){let{rx:r,ry:a}=t,{x:s,y:i}=t;if(r===0||a===0||e===s&&n===i){o.push([s,i]);return}let l=t.rot*Math.PI/180,c=Math.cos(l),u=Math.sin(l),m=(e-s)/2,f=(n-i)/2,d=c*m+u*f,h=-u*m+c*f;r=Math.abs(r),a=Math.abs(a);let p=d*d/(r*r)+h*h/(a*a);if(p>1){let R=Math.sqrt(p);r*=R,a*=R}let b=r*r*a*a-r*r*h*h-a*a*d*d,y=r*r*h*h+a*a*d*d,v=Math.sqrt(Math.max(0,b/y));t.large===t.sweep&&(v=-v);let M=v*r*h/a,g=-v*a*d/r,E=c*M-u*g+(e+s)/2,P=u*M+c*g+(n+i)/2,k=(R,z,C,T)=>Math.atan2(R*T-z*C,R*C+z*T),A=k(1,0,(d-M)/r,(h-g)/a),x=k((d-M)/r,(h-g)/a,(-d-M)/r,(-h-g)/a);!t.sweep&&x>0&&(x-=2*Math.PI),t.sweep&&x<0&&(x+=2*Math.PI);let w=2*Math.acos(Math.max(-1,1-cr/Math.max(r,a))),S=Math.min(256,Math.max(4,Math.ceil(Math.abs(x)/w)));for(let R=1;R<=S;R++){let z=A+x*R/S,C=r*Math.cos(z),T=a*Math.sin(z);o.push([c*C-u*T+E,u*C+c*T+P])}}var cr=.02;function Ft(e){let n=[],t=[],o=0,r=0;for(let a of e)switch(a.c){case"M":t.length&&n.push(t),t=[[a.x,a.y]],o=a.x,r=a.y;break;case"L":t.push([a.x,a.y]),o=a.x,r=a.y;break;case"C":{let s=Math.max(Math.hypot(o-2*a.x1+a.x2,r-2*a.y1+a.y2),Math.hypot(a.x1-2*a.x2+a.x,a.y1-2*a.y2+a.y)),i=Math.min(128,Math.max(2,Math.ceil(Math.sqrt(.75*s/cr))));for(let l=1;l<=i;l++){let c=l/i,u=1-c;t.push([u*u*u*o+3*u*u*c*a.x1+3*u*c*c*a.x2+c*c*c*a.x,u*u*u*r+3*u*u*c*a.y1+3*u*c*c*a.y2+c*c*c*a.y])}o=a.x,r=a.y;break}case"Q":{let s=Math.min(128,Math.max(2,Math.ceil(Math.sqrt(.25*Math.hypot(o-2*a.x1+a.x,r-2*a.y1+a.y)/cr))));for(let i=1;i<=s;i++){let l=i/s,c=1-l;t.push([c*c*o+2*c*l*a.x1+l*l*a.x,c*c*r+2*c*l*a.y1+l*l*a.y])}o=a.x,r=a.y;break}case"A":b0(o,r,a,t),o=a.x,r=a.y;break;case"Z":t.length&&(n.push(t),o=t[0][0],r=t[0][1]),t=[];break}return t.length&&n.push(t),n.filter(a=>a.length>=3)}function x0(e,n,t){let o=0;for(let r of e)for(let a=0,s=r.length-1;a<r.length;s=a++){let[i,l]=r[a],[c,u]=r[s];u<=t?l>t&&(i-c)*(t-u)-(n-c)*(l-u)>0&&o++:l<=t&&(i-c)*(t-u)-(n-c)*(l-u)<0&&o--}return o}function rs(e,n,t){return x0(e,n,t)!==0}function as(e,n,t,o){let r=[];for(let i of e)for(let l=0,c=i.length-1;l<i.length;c=l++){let[u,m]=i[c],[f,d]=i[l];m<=n&&d>n?r.push([u+(n-m)*(f-u)/(d-m),1]):d<=n&&m>n&&r.push([u+(n-m)*(f-u)/(d-m),-1])}r.sort((i,l)=>i[0]-l[0]);let a=0,s=0;for(let i=0;i<t.length;i++){for(;s<r.length&&r[s][0]<t[i];)a+=r[s++][1];o[i]=a!==0?1:0}}var ur=class{constructor(n){me(this,"e");me(this,"start");me(this,"items");me(this,"y0");me(this,"inv");me(this,"n");me(this,"hitX",new Float64Array(16));me(this,"hitDir",new Int8Array(16));let t=0;for(let d of n)t+=d.length;let o=this.e=new Float64Array(4*t),r=0,a=1/0,s=-1/0,i=0;for(let d of n)for(let h=0,p=d.length-1;h<d.length;p=h++){let b=d[p][1],y=d[h][1];o[r]=d[p][0],o[r+1]=b,o[r+2]=d[h][0],o[r+3]=y,r+=4,b<a&&(a=b),b>s&&(s=b),i+=Math.abs(y-b)}let l=i>0?Math.floor(3*t*(s-a)/i):1/0,c=this.n=Math.max(1,Math.min(512,Math.ceil(t/4),l));this.y0=t?a:0,this.inv=s>a?c/(s-a):0;let u=this.start=new Int32Array(c+1);for(r=0;r<o.length;r+=4){let d=this.band(Math.min(o[r+1],o[r+3])),h=this.band(Math.max(o[r+1],o[r+3]));for(let p=d;p<=h;p++)u[p+1]++}for(let d=0;d<c;d++)u[d+1]+=u[d];let m=this.items=new Int32Array(u[c]),f=u.slice(0,c);for(r=0;r<o.length;r+=4){let d=this.band(Math.min(o[r+1],o[r+3])),h=this.band(Math.max(o[r+1],o[r+3]));for(let p=d;p<=h;p++)m[f[p]++]=r}}band(n){let t=Math.floor((n-this.y0)*this.inv);return t>=this.n?this.n-1:t>0?t:0}winding(n,t){let{e:o,items:r}=this,a=this.band(t),s=0;for(let i=this.start[a],l=this.start[a+1];i<l;i++){let c=r[i],u=o[c],m=o[c+1],f=o[c+2],d=o[c+3];m<=t?d>t&&(f-u)*(t-m)-(n-u)*(d-m)>0&&s++:d<=t&&(f-u)*(t-m)-(n-u)*(d-m)<0&&s--}return s}crossings(n){let{e:t,items:o}=this,r=this.band(n),a=this.start[r+1];a-this.start[r]>this.hitX.length&&(this.hitX=new Float64Array(2*(a-this.start[r])),this.hitDir=new Int8Array(this.hitX.length));let s=this.hitX,i=this.hitDir,l=0;for(let c=this.start[r];c<a;c++){let u=o[c],m=t[u],f=t[u+1],d=t[u+2],h=t[u+3],p=0;if(f<=n&&h>n)p=1;else if(h<=n&&f>n)p=-1;else continue;let b=m+(n-f)*(d-m)/(h-f),y=l++;for(;y>0&&s[y-1]>b;y--)s[y]=s[y-1],i[y]=i[y-1];s[y]=b,i[y]=p}return l}insideRow(n,t,o){let r=this.crossings(n),a=this.hitX,s=this.hitDir,i=0,l=0;for(let c=0;c<t.length;c++){for(;l<r&&a[l]<t[c];)i+=s[l++];o[c]=i!==0?1:0}}insideRowAt(n,t){let o=this.crossings(t),r=0;for(let a=0;a<o&&this.hitX[a]<n;a++)r+=this.hitDir[a];return r!==0}},os=new WeakMap;function Te(e){let n=os.get(e);return n||os.set(e,n=new ur(e)),n}function Ue(e){let n={minX:1/0,minY:1/0,maxX:-1/0,maxY:-1/0};for(let t of e)for(let o=0;o<t.length;o++){let r=t[o][0],a=t[o][1];r<n.minX&&(n.minX=r),a<n.minY&&(n.minY=a),r>n.maxX&&(n.maxX=r),a>n.maxY&&(n.maxY=a)}return n}function oo(e,n=Ue(e)){let t=0,o=[];for(let s=Math.floor(n.minX)+.5;s<n.maxX;s+=1)o.push(s);let r=new Uint8Array(o.length),a=Te(e);for(let s=Math.floor(n.minY)+.5;s<n.maxY;s+=1){a.insideRow(s,o,r);for(let i of r)t+=i}return t}function ss(e){var t;let n=[];for(let o of e)o.c==="M"&&n.push([]),(t=n[n.length-1])==null||t.push(o);return n}var ut=4,bt=11,is=6,ls=94,cs=1.2,$t=1.5,Dt=1.1,de={halfWidth:.72,base:.1,peak:.42,stroke:.6},v0=1.5,us=["version","id","name","body","eyes"],mr=["x","y","spacing","scale"];function fr(e){return typeof e=="object"&&e!==null&&!Array.isArray(e)}function g0(e){return typeof e=="number"&&Number.isFinite(e)}function ms(e,n,t,o){let r=ut*t/2+o,a=bt*t/2+o,s=[],i=a-r;for(let l=0;l<16;l++){let c=l/16*Math.PI*2,u=Math.cos(c)*r,m=Math.sin(c)*r+Math.sign(Math.sin(c))*Math.max(0,i);s.push([e+u,n+m])}for(let l of[-.5,0,.5])s.push([e-r,n+l*i],[e+r,n+l*i]);return s.push([e,n]),s}function M0(e,n,t,o){let r=ms(e,n,t,o),a=ut*t,s=bt*t,i=e-de.halfWidth*a,l=e+de.halfWidth*a,c=n+de.base*s,u=n-de.peak*s,m=de.stroke*a/2+o;for(let f=0;f<=8;f++){let d=f/8,h=1-d,p=h*h*i+2*h*d*e+d*d*l,b=(h*h+d*d)*c+2*h*d*u;for(let y=0;y<8;y++){let v=y/8*Math.PI*2;r.push([p+Math.cos(v)*m,b+Math.sin(v)*m])}}return r}function Wt(e){return[[e.x-e.spacing/2,e.y],[e.x+e.spacing/2,e.y]]}function w0(e,n,t,o,r){let a=Te(e);for(let[s,i]of Wt(n))for(let[l,c]of ms(s+t,i+o,n.scale,r))if(a.winding(l,c)===0)return[l,c];return null}function dr(e,n,t,o,r){let a=Te(e);for(let[s,i]of Wt(n))for(let[l,c]of M0(s+t,i+o,n.scale,r))if(a.winding(l,c)===0)return[l,c];return null}function hr(e,n){let t=(o,r)=>{for(let a of[1,.8,.6,.4,.2])if(!dr(e,n,o*a*$t*n.scale,r*a*Dt*n.scale,v0))return a;return 0};return{left:t(-1,0),right:t(1,0),up:t(0,-1),down:t(0,1)}}function It(e,n=!0){let t=Ct(e,n),o=Ft(t),r=Ue(o),a=Te(o),s=[],i=[];for(let l of ss(t)){let c=Ft(l);if(!c.length)continue;let u=Ue(c),m=0,f=0,d=null,h=null,p=(u.maxX-u.minX)*(u.maxY-u.minY)<900?.5:1,b=c.length===o.length,y=[];for(let k=Math.floor(u.minX)+p/2;k<u.maxX;k+=p)y.push(k);let v=new Uint8Array(y.length),M=new Uint8Array(y.length),g=Te(c);for(let k=Math.floor(u.minY)+p/2;k<u.maxY;k+=p){g.insideRow(k,y,v),b||a.insideRow(k,y,M);for(let A=0;A<y.length;A++)v[A]&&(m++,d!=null||(d=[y[A],k]),!b&&!M[A]&&(f++,h!=null||(h=[y[A],k])))}f*=p*p*4,m*=p*p*4;let E=kn(l),P=m>0&&f/m>.6;P&&s.push({d:E,area:Math.round(f/4)}),i.push({d:E,polys:c,hole:P,probe:P?h:d})}return{polys:o,bounds:r,area:oo(o,r),holes:s,subpaths:i}}var ct=e=>Math.round(e*10)/10;function fs(e){let n=[];if(!fr(e))return{ok:!1,errors:["definition must be a JSON object"]};for(let l of Object.keys(e))us.includes(l)||n.push(`unknown field "${l}" (allowed: ${us.join(", ")})`);e.version!==1&&n.push("version must be 1");let t=e.id;(typeof t!="string"||!/^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(t))&&n.push("id must be a lowercase slug of 1-40 chars [a-z0-9-]");let o=typeof e.name=="string"?e.name.trim():"";(!o||o.length>40||/[\u0000-\u001f<>]/.test(o))&&n.push("name must be 1-40 printable characters without < or >");let r=null;if(!fr(e.body))n.push('body must be an object { "path": "..." }');else{for(let l of Object.keys(e.body))l!=="path"&&n.push(`unknown field "body.${l}" (only "path" is allowed)`);typeof e.body.path!="string"?n.push("body.path must be a string"):r=e.body.path}let a=null;if(!fr(e.eyes))n.push("eyes must be an object { x, y, spacing, scale }");else{let l=e.eyes;for(let u of Object.keys(l))mr.includes(u)||n.push(`unknown field "eyes.${u}" (allowed: ${mr.join(", ")})`);let c=mr.filter(u=>!g0(l[u]));if(c.length)n.push(`eyes.${c.join(", eyes.")} must be finite numbers`);else{a={x:l.x,y:l.y,spacing:l.spacing,scale:l.scale},(a.scale<.6||a.scale>1.8)&&n.push(`eyes.scale ${a.scale} out of range 0.6..1.8`);let u=ut*a.scale*1.75;(a.spacing<u||a.spacing>40)&&n.push(`eyes.spacing ${a.spacing} out of range ${ct(u)}..40 for scale ${a.scale}`)}}let s="",i=null;if(r!==null)try{let l=Ct(r);s=kn(l),i=It(s)}catch(l){if(l instanceof be)n.push(`body.path: ${l.message}`);else throw l}if(i){let l=i.bounds,c=[];l.minX<is&&c.push(`left edge x=${ct(l.minX)}`),l.minY<is&&c.push(`top edge y=${ct(l.minY)}`),l.maxX>ls&&c.push(`right edge x=${ct(l.maxX)}`),l.maxY>ls&&c.push(`bottom edge y=${ct(l.maxY)}`),c.length&&n.push(`body.path leaves the safe area (${c.join(", ")}); keep geometry within 8..92`);let u=l.maxX-l.minX,m=l.maxY-l.minY;if((Math.max(u,m)<40||Math.min(u,m)<14)&&n.push(`body is too small (${ct(u)}x${ct(m)}); use at least 40 units on the long side and 14 on the short side`),i.area<600&&n.push(`body fill area ${i.area} is too thin to carry eyes; must be at least 600 units\xB2`),a){let f=w0(i.polys,a,0,0,cs);f&&n.push(`eyes must sit inside the body with ${cs} units margin; point (${ct(f[0])}, ${ct(f[1])}) is outside or in a hole. Move eyes.x/y toward the widest solid area, reduce spacing or scale.`)}}return n.length||!a?{ok:!1,errors:n}:{ok:!0,value:{version:1,id:t,name:o,body:{path:s},eyes:{...a}}}}var ds=40,ro={length:1.9,thick:.5,tip:.2},xt=(e,n,t)=>Math.min(t,Math.max(n,e));function Qt(e,n){let t=e.length,o=[0];for(let i=0;i<t;i++){let l=e[i],c=e[(i+1)%t];o.push(o[i]+Math.hypot(c[0]-l[0],c[1]-l[1]))}let r=o[t],a=[],s=0;for(let i=0;i<n;i++){let l=i/n*r;for(;s<t-1&&o[s+1]<l;)s++;let c=e[s],u=e[(s+1)%t],m=o[s+1]>o[s]?(l-o[s])/(o[s+1]-o[s]):0;a.push([c[0]+(u[0]-c[0])*m,c[1]+(u[1]-c[1])*m])}return a}function Jt(e,n,t,o,r,a){let s=[];for(let i=0;i<=a;i++){let l=o+(r-o)*i/a;s.push([e+Math.cos(l)*t,n+Math.sin(l)*t])}return s}function yr(e,n,t,o){let r=Math.min(t,o)/2,a=t/2-r,s=o/2-r,i=Math.PI/2;return[[e,n-o/2],...Jt(e+a,n-s,r,-i,0,6),...Jt(e+a,n+s,r,0,i,6),...Jt(e-a,n+s,r,i,2*i,6),...Jt(e-a,n-s,r,2*i,3*i,6)]}function pr(e){let n=e.w*de.halfWidth,t=e.y+e.h*de.base,o=e.y-e.h*de.peak,r=e.w*de.stroke/2,a=l=>{let c=1-l,u=e.x+n*(2*l-1),m=(c*c+l*l)*t+2*c*l*o,f=2*n,d=2*(2*l-1)*(t-o),h=Math.hypot(f,d);return{p:[u,m],n:[d/h,-f/h]}},s=(l,c,u)=>{let m=[];for(let f=0;f<=8;f++){let{p:d,n:h}=a(l+(c-l)*f/8);m.push([d[0]+h[0]*r*u,d[1]+h[1]*r*u])}return m},i=l=>{let{p:c,n:u}=a(l),m=Math.atan2(u[1],u[0]);return l===1?Jt(c[0],c[1],r,m,m+Math.PI,8):Jt(c[0],c[1],r,m+Math.PI,m+2*Math.PI,8)};return[...s(.5,1,1),...i(1),...s(1,0,-1),...i(0),...s(0,.5,1)]}function bs(e){let n=e.w*ro.length,t=e.w*ro.thick*xt(e.open/e.h,.3,1),o=Math.cos(ro.tip),r=Math.sin(ro.tip);return yr(0,0,n,t).map(([a,s])=>[e.x+a*o-s*r,e.y+a*r+s*o])}function xs(e){return e.arc>=1?"arc":e.arc<=0&&e.slit<=0?"pill":null}function S0(e,n){let t=xt(e.arc,0,1),o=xt(e.slit,0,1-t),r=[[1-t-o,yr(n.x,n.y+n.shift,n.w,n.open)],[t,pr(n)],[o,bs(n)]],a=Array.from({length:ds},()=>[0,0]);for(let[s,i]of r)s<=0||Qt(i,ds).forEach(([l,c],u)=>{a[u][0]+=l*s,a[u][1]+=c*s});return a}var Zt=e=>{let n=Math.round(e*100)/100;return(Object.is(n,-0)?0:n).toString()};function br(e){let n=e.length,t=a=>{let s=e[a%n],i=e[(a+1)%n];return[(s[0]+i[0])/2,(s[1]+i[1])/2]},o=t(n-1),r=`M${Zt(o[0])} ${Zt(o[1])}`;for(let a=0;a<n;a++){let s=t(a);r+=`Q${Zt(e[a][0])} ${Zt(e[a][1])} ${Zt(s[0])} ${Zt(s[1])}`}return`${r}Z`}function vs(e,n){return br(S0(e,n))}var He=72;function Kt(e,n){let t=Qt(e,He);for(let o=0;o<n;o++)t=t.map(([r,a],s)=>{let i=t[(s+He-1)%He],l=t[(s+1)%He];return[(i[0]+2*r+l[0])/4,(i[1]+2*a+l[1])/4]});return t}var k0=(e,n,t,o=0)=>Array.from({length:2*e},(r,a)=>{let s=Math.PI*a/e-Math.PI/2,i=a%2?t:n;return[Math.cos(s)*i,o+Math.sin(s)*i]});function E0(){let e=[];for(let n=0;n<60;n++){let t=Math.PI*2*n/60;e.push([1.04*Math.sin(t)**3,-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/15-.08])}return e}var Ge=.3,ke=.98,gs={chevron:Kt([[-.55,-1.05],[1,-.18],[1,.18],[-.55,1.05],[-.98,.62],[.1,0],[-.98,-.62]],3),heart:Kt(E0(),1),star:Kt(k0(5,1.2,.56,.06),2),cross:Kt([[0,-Ge*1.4],[ke-Ge,-ke],[ke,-ke+Ge],[Ge*1.4,0],[ke,ke-Ge],[ke-Ge,ke],[0,Ge*1.4],[Ge-ke,ke],[-ke,ke-Ge],[-Ge*1.4,0],[-ke,Ge-ke],[Ge-ke,-ke]],2),block:Kt([[0,-.95],[.95,-.95],[.95,.95],[-.95,.95],[-.95,-.95]],1),shade:Kt([[0,-.78],[1.02,-.78],[1,.1],[.62,.86],[-.5,.86],[-.98,.3],[-1.02,-.78]],3)},hs=Object.keys(gs),ps=1.1,ys=.54;function Ms(e,n,t,o,r){let{w:a,h:s}=t,i={x:0,y:0,w:a,h:s,open:s,shift:0},l=Math.max(0,1-e.arc-e.slit-n.closed-hs.reduce((x,w)=>x+n[w],0)),c=Array.from({length:He},()=>[0,0]),u=(x,w,S=1)=>{x>0&&w().forEach(([R,z],C)=>{c[C][0]+=R*x*S,c[C][1]+=z*x*S})};u(l,()=>Qt(yr(0,0,a*Math.max(.1,n.sx),s*Math.max(.05,n.sy)),He)),u(e.arc,()=>Qt(pr(i),He)),u(e.slit,()=>Qt(bs(i),He).map(([x,w])=>[x*r,w])),u(n.closed,()=>Qt(pr(i).map(([x,w])=>[-x,-w]),He).map((x,w,S)=>S[(w+He/2)%He]));for(let x of hs)u(n[x],()=>gs[x],a);let m=1/0,f=-1/0,d=1e-6;for(let[x,w]of c)w<m&&(m=w),w>f&&(f=w),Math.abs(x)>d&&(d=Math.abs(x));let h=f-m,p=Math.min(h,.42*a),b=m+xt(n.lid,0,1)*h,y=f-xt(n.cheek,0,1)*h*.42,v=(b+y)/2+.1*h,M=Math.max(o,h>0?.42*a/h:1),g=Math.max(0,n.size),E=n.turn,P=Math.cos(E),k=Math.sin(E),A=c.map(([x,w])=>{let S=x,R=w,z=y-xt(n.cheek,0,1)*h*.16*(1-(S/d)**2);R=Math.min(R,z),R=Math.max(R,Math.min(b+n.tilt*S,Math.max(z,f-p)-(z<f-p?p*.5:0))),M<1&&(R=v+(R-v)*M),S*=g,R*=g;let C=S*P-R*k+n.dx*a,T=S*k+R*P+n.dy*s;return[t.x+r*xt(C,-ps*a,ps*a),t.y+xt(T,-ys*s,ys*s)]});return r===1?A:[A[0],...A.slice(1).reverse()]}var lo=e=>Math.ceil((e-1)/8);function co(e,n,t){let o=lo(n),r=new Float64Array(o*t),a=new Float64Array(o*t);for(let l=0;l<t;l++)for(let c=0;c<o;c++){let u=1/0,m=-1/0;for(let f=l*n+c*8,d=l*n+Math.min(n-1,(c+1)*8);f<=d;f++){let h=e[f];h<u&&(u=h),h>m&&(m=h)}r[l*o+c]=u,a[l*o+c]=m}let s=new Float64Array(o*Math.max(0,t-1)),i=new Float64Array(s.length);for(let l=0;l<s.length;l++)s[l]=Math.min(r[l],r[l+o]),i[l]=Math.max(a[l],a[l+o]);return{min:s,max:i}}var xr=new Int32Array(0),ws=new Int32Array(0),_t=new Uint8Array(0),mt=new Int32Array(256),en=new Float64Array(1024),vt=new Int32Array(16);function P0(e,n,t){let{values:o,nx:r,ny:a,x0:s,y0:i,step:l}=e;xr.length<2*r*a&&(xr=new Int32Array(2*r*a).fill(-1),ws=new Int32Array(2*r*a).fill(-1),_t=new Uint8Array(2*r*a));let c=xr,u=ws,m=0,f=(v,M)=>{if(c[v]<0){if(m===mt.length){let g=new Int32Array(2*m);g.set(mt),mt=g}mt[m++]=v,c[v]=M}else u[v]=M},d=(v,M)=>{f(v,M),f(M,v)},h=lo(r);for(let v=0;v<a-1;v++){let M=v*r;for(let g=0;g<h;g++){if(t&&t[v*h+g])continue;let E=g*8,P=Math.min(r-1,E+8),k=o[M+E]-n>=0,A=o[M+r+E]-n>=0;for(;E<P;E++){let x=o[M+E+1]-n>=0,w=o[M+r+E+1]-n>=0;if(k!==x||x!==w||w!==A){let S=2*(M+E),R=2*(M+r+E),z=S+1,C=S+3;if(k===w&&x===A){let T=(o[M+E]-n+(o[M+E+1]-n)+(o[M+r+E+1]-n)+(o[M+r+E]-n))/4>=0;k===T?(d(S,C),d(R,z)):(d(z,S),d(C,R))}else k!==x?d(S,x!==w?C:w!==A?R:z):x!==w?d(C,w!==A?R:z):d(R,z)}k=x,A=w}}}en.length<2*m&&(en=new Float64Array(4*m));let p=en,b=0,y=0;for(let v=0;v<m;v++){if(_t[mt[v]])continue;let M=-1,g=mt[v];for(;!_t[g];){_t[g]=1;let E=g>>1,P=E%r,k=(E-P)/r,A=o[E]-n;if(g&1){let w=A/(A-(o[E+r]-n));p[b++]=s+P*l,p[b++]=i+(k+w)*l}else{let w=A/(A-(o[E+1]-n));p[b++]=s+(P+w)*l,p[b++]=i+k*l}let x=c[g];if((x===M||_t[x])&&(x=u[g],x<0||x===M||_t[x]))break;M=g,g=x}if(y===vt.length){let E=new Int32Array(2*y);E.set(vt),vt=E}vt[y++]=b}for(let v=0;v<m;v++)c[mt[v]]=u[mt[v]]=-1,_t[mt[v]]=0;return y}function so(e,n,t,o){let r=[];for(let a=n;a<t;a+=2)(!o||o[a-n>>1])&&r.push([e[a],e[a+1]]);return r}function Yt(e,n,t,o){let r=[];for(let a=0,s=P0(e,n,o),i=0;a<s;i=vt[a++]){let l=vt[a]-i>>1;if(l<3)continue;if(l<=8){r.push(so(en,i,vt[a]));continue}let c=Ps(en,i,l,t),u=0;for(let m=0;m<l;m++)u+=c[m];u>=3&&r.push(so(en,i,vt[a],c))}return r}var gt=1e-9,vr=new Uint8Array(256),$e=new Int32Array(64);function Ps(e,n,t,o){vr.length<t&&(vr=new Uint8Array(2*t));let r=vr.fill(0,0,t),a=e[n],s=e[n+1],i=0,l=-1,c=-1;for(let m=1;m<t;m++){let f=e[n+2*m]-a,d=e[n+2*m+1]-s,h=f*f+d*d;h>l?(c=l,l=h,i=m):h>c&&(c=h)}if(c>=l*(1-gt)){let m=-1;i=0;for(let f=1;f<t;f++){let d=Math.hypot(e[n+2*f]-a,e[n+2*f+1]-s);d>m&&(m=d,i=f)}}r[0]=r[i]=1;let u=0;for($e[u++]=0,$e[u++]=i,$e[u++]=i,$e[u++]=t;u;){let m=$e[--u],f=$e[--u],d=e[n+2*f],h=e[n+2*f+1],p=e[n+2*(m%t)]-d,b=e[n+2*(m%t)+1]-h,y=-1,v=-1,M=-1;for(let E=f+1;E<m;E++){let P=Math.abs(p*(h-e[n+2*E+1])-b*(d-e[n+2*E]));P>v?(M=v,v=P,y=E):P>M&&(M=P)}let g=o*Math.sqrt(p*p+b*b);if(v<=g*(1-gt)&&g>0)y=-1;else if(!(v>g*(1+gt)&&M<v*(1-gt))){let E=Math.hypot(p,b),P=o;y=-1;for(let k=f+1;k<m;k++){let A=e[n+2*k],x=e[n+2*k+1],w=E===0?Math.hypot(A-d,x-h):Math.abs(p*(h-x)-b*(d-A))/E;w>P&&(P=w,y=k)}}if(y>=0){if(r[y]=1,u+4>$e.length){let E=new Int32Array(2*$e.length);E.set($e),$e=E}$e[u++]=f,$e[u++]=y,$e[u++]=y,$e[u++]=m}}return r}function As(e,n,t){return n<=8?so(e,0,2*n):so(e,0,2*n,Ps(e,0,n,t))}var io=100,Ss=e=>{let n=Math.abs(e),t=Math.floor(n/io),o=n%io,r=o===0?"":o%10===0?`.${o/10}`:o<10?`.0${o}`:`.${o}`;return(e<0?"-":"")+(t||!r?t:"")+r},ao=4096,gr=new Array(2*ao+1),A0=e=>{var n,t;return Number.isInteger(e)&&e>=-ao&&e<=ao?(t=gr[n=e+ao])!=null?t:gr[n]=Ss(e):Ss(e)},wr=.6,ks=.1,R0=Math.tan(wr),Mr=new Float64Array(512),Es=new Uint8Array(256);function tn(e){let n="",t="",o="",r=(a,s,i)=>{a!==t&&(n+=a,t=a,o="");for(let l=0;l<2;l++){let c=A0(l?i:s);o&&c[0]!=="-"&&!(c[0]==="."&&o.includes("."))&&(n+=" "),n+=c,o=c}};for(let a of e){let s=a.length;Mr.length<2*s&&(Mr=new Float64Array(4*s),Es=new Uint8Array(2*s));let i=Mr,l=Es;for(let f=0;f<s;f++){let d=a[f],h=a[(f+s-1)%s],p=a[(f+1)%s];i[2*f]=2*Math.round(d[0]*io/2),i[2*f+1]=2*Math.round(d[1]*io/2);let b=(d[0]-h[0])*(p[1]-d[1])-(d[1]-h[1])*(p[0]-d[0]),y=(d[0]-h[0])*(p[0]-d[0])+(d[1]-h[1])*(p[1]-d[1]),v=Math.abs(b),M=y*R0;if(y>0?v>M*(1+gt)||v>=M*(1-gt)&&Math.abs(Math.atan2(b,y))>wr:Math.abs(Math.atan2(b,y))>wr){l[f]=1;continue}let g=(4*ks)**2*((p[0]-h[0])**2+(p[1]-h[1])**2);l[f]=v*v>g*(1+gt)||v*v>=g*(1-gt)&&v>4*ks*Math.hypot(p[0]-h[0],p[1]-h[1])?1:0}let c=(i[0]+i[2*(1%s)])/2,u=(i[1]+i[2*(1%s)+1])/2;r("M",c,u);let m=!1;for(let f=1;f<=s;f++){let d=2*(f%s),h=2*((f+1)%s),p=i[d],b=i[d+1],y=(p+i[h])/2,v=(b+i[h+1])/2;l[f%s]?(r("l",p-c,b-u),c=p,u=b,f<s&&!l[(f+1)%s]&&(r("l",y-c,v-u),c=y,u=v),m=!1):(m?r("t",y-c,v-u):(r("q",p-c,b-u),r("q",y-c,v-u)),c=y,u=v,m=!0)}n+="Z",t="Z",o=""}return n}var ft=new Int32Array(0),Sr=0,nn=new Int32Array(0),kr=new Float64Array(0),Er=new Float64Array(0),Pr=new Float64Array(0),Je=class{constructor(n,t){me(this,"e");me(this,"start");me(this,"items");me(this,"ox");me(this,"oy");me(this,"span");me(this,"count");me(this,"bx",0);me(this,"by",0);me(this,"x0",0);me(this,"y0",0);me(this,"step",0);me(this,"nx",0);let o=0;for(let c of n)o+=c.length;this.count=o;let r=this.e=new Float64Array(5*o);this.ox=t.minX-4,this.oy=t.minY-4;let a=this.span=Math.ceil((Math.max(t.maxX-t.minX,t.maxY-t.minY)+8)/4)+1,s=this.start=new Int32Array(a*a+1),i=this.items=new Int32Array(0),l=s;for(let c of[!1,!0]){if(c){for(let m=0;m<a*a;m++)s[m+1]+=s[m];i=this.items=new Int32Array(s[a*a]),l=s.slice(0,a*a)}let u=0;for(let m of n)for(let f=0,d=m.length-1;f<m.length;d=f++,u+=5){let h=m[d][0],p=m[d][1],b=m[f][0],y=m[f][1],v=b-h,M=y-p;r[u]=h,r[u+1]=p,r[u+2]=v,r[u+3]=M,r[u+4]=v*v+M*M;let g=this.cy(Math.min(p,y)),E=this.cy(Math.max(p,y));for(let P=g;P<=E;P++){let k=Math.min(h,b),A=Math.max(h,b);if(g<E&&P>0&&P<a-1){let x=Math.min(1,Math.max(0,(this.oy+P*4-1e-6-p)/M)),w=Math.min(1,Math.max(0,(this.oy+(P+1)*4+1e-6-p)/M));k=Math.min(h+x*v,h+w*v)-1e-6,A=Math.max(h+x*v,h+w*v)+1e-6}for(let x=this.cx(k),w=this.cx(A);x<=w;x++)c?i[l[P*a+x]++]=u:s[P*a+x+1]++}}}}ready(){ft.length>=this.count||(ft=new Int32Array(2*this.count),nn=new Int32Array((2+Math.ceil(Math.log2(16)))*ft.length),kr=new Float64Array(ft.length),Er=new Float64Array(ft.length),Pr=new Float64Array(ft.length))}cx(n){return Math.max(0,Math.min(this.span-1,Math.floor((n-this.ox)/4)))}cy(n){return Math.max(0,Math.min(this.span-1,Math.floor((n-this.oy)/4)))}distance(n,t){let{e:o,items:r,start:a,span:s}=this,i=this.cx(n),l=this.cy(t),c=1/0;for(let u=0;u<s;u++){for(let f=l-u;f<=l+u;f++){if(f<0||f>=s)continue;let d=f===l-u||f===l+u;for(let h=i-u;h<=i+u;h+=d?1:2*u||1){if(h<0||h>=s)continue;let p=f*s+h;for(let b=a[p],y=a[p+1];b<y;b++){let v=r[b],M=o[v],g=o[v+1],E=o[v+2],P=o[v+3],k=o[v+4],A=k>0?((n-M)*E+(t-g)*P)/k:0;A=A<0?0:A>1?1:A;let x=M+A*E-n,w=g+A*P-t,S=x*x+w*w;S<c&&(c=S)}}}let m=u*4-1e-6;if(m>0&&c<=m*m)break}return Math.sqrt(c)}distances(n){let t=new Float64Array(n.nx*n.ny);this.ready(),this.x0=n.x0,this.y0=n.y0,this.step=n.step,this.nx=n.nx;for(let o=0;o<n.ny;o+=16)for(let r=0;r<n.nx;r+=16){let a=Math.min(n.nx,r+16)-1,s=Math.min(n.ny,o+16)-1,i=r+a>>1,l=o+s>>1,c=n.x0+i*n.step,u=n.y0+l*n.step;this.fill(t,r,a,o,s,0,this.collect(c,u,this.distance(c,u)+2*uo(n.step,r,a,o,s)+1e-6))}return t}widest(n,t){this.ready(),this.x0=n.x0,this.y0=n.y0,this.step=n.step,this.nx=n.nx;let o=[];for(let s=0;s<n.ny;s+=16)for(let i=0;i<n.nx;i+=16)o.push(i,Math.min(n.nx,i+16)-1,s,Math.min(n.ny,s+16)-1);let r=new Float64Array(o.length/4),a=0;for(let s=0;s<o.length;s+=4){let i=n.x0+(o[s]+o[s+1]>>1)*n.step,l=n.y0+(o[s+2]+o[s+3]>>1)*n.step,c=r[s/4]=this.distance(i,l);c>a&&t.insideRowAt(i,l)&&(a=c)}for(let s=0;s<o.length;s+=4){let i=o[s],l=o[s+1],c=o[s+2],u=o[s+3],m=n.x0+(i+l>>1)*n.step,f=n.y0+(c+u>>1)*n.step,d=r[s/4],h=uo(n.step,i,l,c,u);if(d+h+1e-6<a)continue;let p=d>h+1e-6;p&&!t.insideRowAt(m,f)||(a=this.peak(t,a,p,i,l,c,u,0,this.collect(m,f,d+2*h+1e-6)))}return a}collect(n,t,o){let{items:r,start:a,span:s}=this;Sr>=2147483392&&(ft.fill(0),Sr=0);let i=++Sr,l=0,c=this.cx(n+o),u=this.cy(t+o);for(let m=this.cy(t-o);m<=u;m++)for(let f=this.cx(n-o);f<=c;f++){let d=m*s+f;for(let h=a[d],p=a[d+1];h<p;h++){let b=r[h];ft[b/5]!==i&&(ft[b/5]=i,nn[l++]=b)}}return l}nearest(n,t,o,r){let a=this.e,s=1/0;for(let i=n;i<t;i++){let l=nn[i],c=a[l],u=a[l+1],m=a[l+2],f=a[l+3],d=a[l+4],h=d>0?((o-c)*m+(r-u)*f)/d:0;h=h<0?0:h>1?1:h;let p=c+h*m-o,b=u+h*f-r,y=p*p+b*b;y<s&&(s=y)}return s}survey(n,t,o,r){let a=this.e,s=1/0;for(let i=n;i<t;i++){let l=nn[i],c=a[l],u=a[l+1],m=a[l+2],f=a[l+3],d=a[l+4],h=d>0?((o-c)*m+(r-u)*f)/d:0;h=h<0?0:h>1?1:h;let p=c+h*m-o,b=u+h*f-r,y=p*p+b*b;kr[i-n]=y,Er[i-n]=p,Pr[i-n]=b,y<s&&(s=y,this.bx=p,this.by=b)}return s}narrow(n,t,o,r){let a=o+2*r+1e-6,s=o>0?r*r/(2*o):1/0,i=o>0?this.bx/o:0,l=o>0?this.by/o:0,c=t;for(let u=n;u<t;u++){let m=kr[u-n];if(!(m>a*a)){if(s<2*r){let f=Math.sqrt(m),d=Er[u-n]/f-i,h=Pr[u-n]/f-l;if(f-o>Math.sqrt(d*d+h*h)*r+s+1e-6)continue}nn[c++]=nn[u]}}return c}fill(n,t,o,r,a,s,i){let{x0:l,y0:c,step:u,nx:m}=this;if(o-t<2&&a-r<2||i-s<2){for(let b=r;b<=a;b++)for(let y=t;y<=o;y++)n[b*m+y]=Math.sqrt(this.nearest(s,i,l+y*u,c+b*u));return}let f=t+o>>1,d=r+a>>1,h=n[d*m+f]=Math.sqrt(this.survey(s,i,l+f*u,c+d*u)),p=this.narrow(s,i,h,uo(u,t,o,r,a));this.fill(n,t,f,r,d,i,p),f<o&&this.fill(n,f+1,o,r,d,i,p),d<a&&(this.fill(n,t,f,d+1,a,i,p),f<o&&this.fill(n,f+1,o,d+1,a,i,p))}peak(n,t,o,r,a,s,i,l,c){let{x0:u,y0:m,step:f}=this;if(a-r<2&&i-s<2||c-l<2){for(let g=s;g<=i;g++)for(let E=r;E<=a;E++){let P=u+E*f,k=m+g*f,A=Math.sqrt(this.nearest(l,c,P,k));A>t&&(o||n.insideRowAt(P,k))&&(t=A)}return t}let d=r+a>>1,h=s+i>>1,p=u+d*f,b=m+h*f,y=Math.sqrt(this.survey(l,c,p,b)),v=uo(f,r,a,s,i);if(y+v+1e-6<t)return t;if(!o&&y>v+1e-6){if(!n.insideRowAt(p,b))return t;o=!0}y>t&&(o||n.insideRowAt(p,b))&&(t=y);let M=this.narrow(l,c,y,v);return t=this.peak(n,t,o,r,d,s,h,c,M),d<a&&(t=this.peak(n,t,o,d+1,a,s,h,c,M)),h<i&&(t=this.peak(n,t,o,r,d,h+1,i,c,M),d<a&&(t=this.peak(n,t,o,d+1,a,h+1,i,c,M))),t}};function uo(e,n,t,o,r){let a=n+t>>1,s=o+r>>1;return e*Math.hypot(Math.max(a-n,t-a),Math.max(s-o,r-s))}var zr=(e,n,t)=>Math.min(t,Math.max(n,e)),on=(e,n,t)=>e+(n-e)*t;function Ls(e,n,t,o,r,a){let s=new Je(e,n).distances({x0:t,y0:o,step:r,nx:a,ny:a}),i=Array.from({length:a},(c,u)=>t+u*r),l=new Uint8Array(a);for(let c=0;c<a;c++){as(e,o+c*r,i,l);for(let u=0;u<a;u++)l[u]||(s[c*a+u]*=-1)}return{values:s,nx:a,ny:a,x0:t,y0:o,step:r}}function Ar(e,n,t,o,r,a){let s=n-1.001,i=(r-t)/o,l=(a-t)/o;i=i<0?0:i>s?s:i,l=l<0?0:l>s?s:l;let c=i|0,u=l|0,m=i-c,f=l-u,d=u*n+c,h=e[d],p=e[d+n];return(h+(e[d+1]-h)*m)*(1-f)+(p+(e[d+n+1]-p)*m)*f}function Cs(e,n){let{nx:t,ny:o}=e,r=e.values;for(let a=0;a<2;a++)for(let[s,i,l]of[[1,t,o],[t,1,t]]){let c=s===1?t:o,u=new Float64Array(r.length);for(let m=0;m<l;m++){let f=h=>r[m*i+zr(h,0,c-1)*s],d=0;for(let h=-n;h<=n;h++)d+=f(h);for(let h=0;h<c;h++)u[m*i+h*s]=d/(2*n+1),d+=f(h+n+1)-f(h-n)}r=u}return{...e,values:r}}function Fs(e,n,t){let o=0;for(let r=0;r<e.length;r++){let a=(e[r]-n)/t+.5;o+=a<=0?0:a>=1?1:a}return o}var fo=96,En=new Float64Array(fo+1);function $s(e,n,t){En.fill(0);let o=fo/(2*t),r=0;for(let a=0;a<e.length;a++){let s=(e[a]+t)*o;s>=fo?r++:s>0&&En[s|0]++}for(let a=fo-1;a>=0;a--){if(r+En[a]>=n)return(a+1-zr((n-r)/En[a],0,1))/o-t;r+=En[a]}return-t}function z0(e){let n=0;for(let t=0,o=e.length-1;t<e.length;o=t++)n+=e[o][0]*e[t][1]-e[t][0]*e[o][1];return Math.abs(n)/2}function Ds(e){return e.length<2?e:e.map((n,t)=>{let o=0;for(let i=0,l=n.length-1;i<n.length;l=i++)o+=n[l][0]*n[i][1]-n[i][0]*n[l][1];let[r,a]=n[0],s=!1;return e.forEach((i,l)=>{if(l!==t)for(let c=0,u=i.length-1;c<i.length;u=c++){let[m,f]=i[c],[d,h]=i[u];f>a!=h>a&&r<(d-m)*(a-f)/(h-f)+m&&(s=!s)}}),o>0===s?[...n].reverse():n})}var T0=e=>{let n=Math.min(1,5*e*(1-e));return n*n*(3-2*n)},po=-14,An=2,Rr=65;function Is(e){let n=Ls(e,Ue(e),po,po,An,Rr);return{sharp:n,soft:Cs(n,3),area:Fs(n.values,0,An)*(An/Rn)**2}}var Rn=2.8,yo=-8,Mt=43,Rs={values:new Float64Array(Mt*Mt),nx:Mt,ny:Mt,x0:yo,y0:yo,step:Rn};function L0(e,n,t,o,r){let a=(n*o+t*r-e.x)/e.scale,s=(n*r-t*o-e.y)/e.scale,{box:i}=e;if(e.round){let c=Math.min(i.w,i.h)/2,u=a-(i.x+i.w/2),m=s-(i.y+i.h/2),f=Math.max(0,Math.abs(u)-(i.w/2-c)),d=Math.max(0,Math.abs(m)-(i.h/2-c));return(c-Math.sqrt(f*f+d*d))*e.scale}let l=Os(e.d);return l?Ar(l.shape.field.values,qe,zn,Tn,(a-l.cx)/l.half,(s-l.cy)/l.half)*l.half*e.scale:-1/0}function _s(e,n,t,o){let r=zr(1-o.reduce((P,k)=>P+k.weight,0),0,1),a=r+o.reduce((P,k)=>P+k.weight,0),s=Math.max(r,...o.map(P=>P.weight))/a,i=o.map(P=>({weight:P.weight/a,parts:P.parts.map(k=>({part:k,c:Math.cos(k.turn),s:Math.sin(k.turn)}))})),[l,c,u,m,f,d]=n,{values:h}=Rs,p=Math.min(1,2.4*(1-s)),b=15*p,y=r/a*e.area;for(let P of i)for(let{part:k}of P.parts)y+=P.weight*(k.round?.86:.6)*k.box.w*k.box.h*(k.scale/Rn)**2;for(let P=0,k=0;P<Mt;P++){let A=yo+P*Rn;for(let x=0;x<Mt;x++,k++){let w=yo+x*Rn,S=l*w+u*A+f,R=c*w+m*A+d,z=r>0?r/a*((p<1?(1-p)*Ar(e.sharp.values,Rr,po,An,S,R):0)+p*Ar(e.soft.values,Rr,po,An,S,R)):0;for(let C of i){let T=-1/0;for(let{part:F,c:L,s:$}of C.parts){let O=L0(F,L,$,w-t[0],A-t[1]),j=b>0?Math.max(0,b-Math.abs(T-O))/b:0;T=Math.max(T,O)+j*j*b/4}z+=C.weight*(T===-1/0?-100:T)}h[k]=x===0||P===0||x===Mt-1||P===Mt-1?Math.min(z,-1):z}}let v=Math.min(1,6*(1-s))*$s(h,y,24)+1.4*s**8,M=Yt(Rs,v,.12),g=M.map(z0),E=Math.max(5,.06*Math.max(...g));return tn(Ds(M.filter((P,k)=>g[k]>E)))}var qe=30,zn=-1.32,Tn=2*1.32/(qe-1),Pn=40,C0=256,mo=new Map;function Ys(e){let n={values:e,nx:qe,ny:qe,x0:zn,y0:zn,step:Tn},t,o;return{field:n,get soft(){return t!=null?t:t=Cs(n,3).values},get area(){return o!=null?o:o=Fs(e,0,Tn)}}}function Os(e){let n=mo.get(e);if(n!==void 0)return n;let t=null;try{let o=Ft(Ct(e,!1)).filter(s=>s.length>2),r=Ue(o),a=Math.max(r.maxX-r.minX,r.maxY-r.minY)/2;if(a>0&&Number.isFinite(a)){let s=(r.minX+r.maxX)/2,i=(r.minY+r.maxY)/2,l=Pn/a,c=o.map(f=>f.map(([d,h])=>[(d-s)*l,(h-i)*l])),m=Ls(c,Ue(c),zn*Pn,zn*Pn,Tn*Pn,qe).values.map(f=>f/Pn);Math.max(...m)>.6*Tn&&(t={shape:Ys(m),cx:s,cy:i,half:a})}}catch{}return mo.size>=C0&&mo.clear(),mo.set(e,t),t}var zs=([e,n,t,o,r,a])=>{let s=Math.hypot(e,n)||1e-6,i=Math.atan2(n,e);return{x:r,y:a,turn:i,w:s,h:(e*o-n*t)/s,shear:(e*t+n*o)/s}};function F0(e,n,t){let o=zs(e),r=zs(n),a=r.turn-o.turn;a-=2*Math.PI*Math.round(a/(2*Math.PI));let s=o.turn+a*t,i=Math.cos(s),l=Math.sin(s),c=on(o.w,r.w,t),u=on(o.h,r.h,t),m=on(o.shear,r.shear,t);return[i*c,l*c,i*m-l*u,l*m+i*u,on(o.x,r.x,t),on(o.y,r.y,t)]}function Ts(e){if(e.mixed)return{shape:e.mixed,matrix:e.matrix};let n=Os(e.d);if(!n)return null;let[t,o,r,a,s,i]=e.matrix;return{shape:n.shape,matrix:[t*n.half,o*n.half,r*n.half,a*n.half,t*n.cx+r*n.cy+s,o*n.cx+a*n.cy+i]}}var ho=(e,n)=>{let[t,o,r,a,s,i]=e.matrix;return{...e,matrix:[t*n,o*n,r*n,a*n,s,i]}};function Xs(e,n,t){if(!(t>0))return[...e];if(t>=1)return[...n];let o=new Set(e.filter(l=>l.id&&n.some(c=>c.id===l.id)).map(l=>l.id)),r=e.filter(l=>!o.has(l.id)),a=n.filter(l=>!o.has(l.id)),s=n.filter(l=>o.has(l.id));if(!r.length)return[...s,...a.map(l=>ho(l,t))];if(!a.length)return[...r.map(l=>ho(l,1-t)),...s];let i=Math.max(r.length,a.length);for(let l=0;l<i;l++){let c=r[Math.floor(l*r.length/i)],u=a[Math.floor(l*a.length/i)],m=Ts(c),f=Ts(u);if(!m||!f){s.push(ho(t<.5?c:u,Math.abs(2*t-1)));continue}let d=new Float64Array(qe*qe),h=T0(t),p=m.shape.field.values,b=f.shape.field.values,y=m.shape.soft,v=f.shape.soft,M=(1-t)*(1-h),g=(1-t)*h,E=t*(1-h),P=t*h;for(let z=0;z<d.length;z++)d[z]=M*p[z]+g*y[z]+E*b[z]+P*v[z];let k=h*$s(d,on(m.shape.area,f.shape.area,t),.6);for(let z=0;z<d.length;z++)d[z]-=k;for(let z=0;z<qe;z++)for(let C of[z,z*qe,(z+1)*qe-1,qe*(qe-1)+z])d[C]=Math.min(d[C],-.01);let A=Ys(d),x=Ds(Yt(A.field,0,.006).map(z=>z.map(([C,T])=>[C*10,T*10])));if(!x.length)continue;let w=F0(m.matrix,f.matrix,t),S=Qe(c.fill),R=Qe(u.fill);s.push({id:"",d:tn(x),matrix:w,mixed:A,front:c.front&&u.front,fill:S&&R?Ke(eo(S,R,t)):(t<.5?c:u).fill,ink:c.ink&&u.ink})}return s}var Bs=e=>e.mixed?ho(e,.1).matrix:e.matrix;var $0=30,D0=1.45,I0=3;var _0=40,Y0=4,O0=5,X0=2,B0=.6;function N0(e,n){let t=e.depth/2;if(e.rxy<=0||e.rz<=0||n<=t-e.rz)return 0;if(n>=t)return e.rxy;let o=(n-(t-e.rz))/e.rz;return e.rxy*(1-Math.sqrt(Math.max(0,1-o*o)))}function V0(e,n){let t=e.depth/2;if(e.rxy<=0||n>=e.rxy)return t;let o=1-Math.max(0,n)/e.rxy;return t-e.rz+Math.sqrt(Math.max(0,1-o*o))*e.rz}function U0(e,n,t){let o=Math.max(n.maxX-n.minX,n.maxY-n.minY),r=.8*Math.max(e,Math.min(.4*o,2.4*e));return Math.min($0,Math.max(3,r))*t}function G0(e,n,t){let o=[],r=n?1:0,a=n?0:1;for(let s of e)for(let i=0,l=s.length-1;i<s.length;l=i++){let c=s[l],u=s[i];(c[r]<=t&&u[r]>t||u[r]<=t&&c[r]>t)&&o.push(c[a]+(t-c[r])*(u[a]-c[a])/(u[r]-c[r]))}return o.sort((s,i)=>s-i)}function Vs(e,n,t,o,r){let s=Math.max(2,Math.ceil((o-t)/.2)+1),i=new Float64Array(s),l=0,c=[];for(let m=0;m<s;m++){let f=Math.min(o-.01,Math.max(t+.01,t+m*.2)),d=G0(e,n,f);if(d.length!==0){if(d.length!==2)return null;i[m]=(d[1]-d[0])/2,l=Math.max(l,d[1]-d[0]),c.push((d[0]+d[1])/2)}}let u=Math.max(.8,.04*l);return!c.length||c.some(m=>Math.abs(m-r)>u)?null:{start:t,step:.2,r:i}}function Tr(e,n){let t=(n-e.start)/e.step;if(t<0||t>e.r.length-1)return 0;let o=Math.min(e.r.length-2,Math.floor(t));return e.r[o]+(e.r[o+1]-e.r[o])*(t-o)}function Lr(e,n,t,o){if(e.kind==="inflate")return V0(e.fillet,o);let r=e.profile;return e.kind==="revolve-x"?e.v*Math.sqrt(Math.max(0,Tr(r,n)**2-(t-e.axis)**2)):e.v*Math.sqrt(Math.max(0,Tr(r,t)**2-(n-e.axis)**2))}function q0(e){let n=e.bounds,t=e.subpaths.filter(u=>!u.hole);if(t.length<2||n.maxX-n.minX<1.1*(n.maxY-n.minY))return null;let o=(n.minY+n.maxY)/2;for(let u of t){let m=Ue(u.polys);if(Math.abs((m.minY+m.maxY)/2-o)>1.5)return null}let r=0,a=0,s=[];for(let u=n.minX+.5;u<n.maxX;u+=1)s.push(u);let i=new Uint8Array(s.length),l=new Uint8Array(s.length),c=Te(e.polys);for(let u=n.minY+.5;u<o;u+=1){c.insideRow(u,s,i),c.insideRow(2*o-u,s,l);for(let m=0;m<s.length;m++)(i[m]||l[m])&&r++,i[m]!==l[m]&&a++}return r>0&&a/r<.02?o:null}function j0(e,n,t,o){let a=n.minX-1,s=n.minY-1,i=Math.ceil((n.maxX-n.minX+2*1)/t)+1,l=Math.ceil((n.maxY-n.minY+2*1)/t)+1,c=o.distances({x0:a,y0:s,step:t,nx:i,ny:l}),u=new Uint8Array(i*l),m=Array.from({length:i},(h,p)=>a+p*t),f=new Uint8Array(i),d=Te(e);for(let h=0;h<l;h++){d.insideRow(s+h*t,m,f),u.set(f,h*i);for(let p=0;p<i;p++)f[p]||(c[h*i+p]=-c[h*i+p])}return{x0:a,y0:s,step:t,nx:i,ny:l,sd:c,h:new Float64Array(i*l),inside:u}}function H0(e,n,t,o){let a=Math.ceil((n.maxX-n.minX+2)/t)+1,s=Math.ceil((n.maxY-n.minY+2*1)/t)+1;return 2*o.widest({x0:n.minX-1,y0:n.minY-1,step:t,nx:a,ny:s},Te(e))}function W0(e,n){for(let t=0;t<e.ny;t++){let o=e.y0+t*e.step;for(let r=0;r<e.nx;r++){let a=t*e.nx+r;e.inside[a]&&(e.h[a]=Lr(n,e.x0+r*e.step,o,e.sd[a]))}}}function Us(e){let n=Ue(e);return{x:n.minX,y:n.minY,w:n.maxX-n.minX,h:n.maxY-n.minY}}function Z0(e,n){let t={values:e.sd,nx:e.nx,ny:e.ny,x0:e.x0,y0:e.y0,step:e.step},o=co(e.sd,e.nx,e.ny),r=new Uint8Array(o.min.length);return(a,s)=>{let i=N0(n,a);if(!s){for(let p=0;p<r.length;p++)r[p]=o.min[p]-i>=0||o.max[p]-i<0?1:0;return Yt(t,i,.04,r)}let l=Math.max(0,s.i0-1),c=Math.min(e.nx-1,s.i1+1),u=Math.max(0,s.j0-1),m=Math.min(e.ny-1,s.j1+1),f=c-l+1,d=m-u+1,h=new Float64Array(f*d);for(let p=0;p<d;p++)for(let b=0;b<f;b++){let y=e.sd[(p+u)*e.nx+b+l],v=Math.min(y-i,y);h[p*f+b]=Math.min(v,e.step*Math.min(b+l-s.i0,s.i1-b-l,p+u-s.j0,s.j1-p-u))}return Yt({values:h,nx:f,ny:d,x0:e.x0+l*e.step,y0:e.y0+u*e.step,step:e.step},0,.04)}}function K0(e,n){let{nx:t,ny:o}=e,{v:r,axis:a}=n,s=n.profile,i=n.kind==="revolve-x",l=new Float64Array(t*o),c=new Float64Array(t*o);for(let b=0;b<o;b++){let y=e.y0+b*e.step;for(let v=0;v<t;v++){let M=e.x0+v*e.step,g=Tr(s,i?M:y),E=i?y-a:M-a;l[b*t+v]=g*g-E*E,c[b*t+v]=2*Math.max(g,.5)}}let u=new Float64Array(t*o),m={values:u,nx:t,ny:o,x0:e.x0,y0:e.y0,step:e.step},f=co(l,t,o),d=co(e.sd,t,o),h=lo(t),p=new Uint8Array(f.min.length);return b=>{let y=(b/Math.max(r,1e-6))**2;for(let v=0;v<p.length;v++){let M=f.max[v]-y<0||d.max[v]<0,g=f.min[v]-y>=0&&d.min[v]>=0;if(p[v]=M||g?1:0,p[v])continue;let E=v%h,P=(v-E)/h;for(let k=P*t+E*8,A=P*t+Math.min(t-1,(E+1)*8);k<=A;k++)u[k]=Math.min((l[k]-y)/c[k],e.sd[k]),u[k+t]=Math.min((l[k+t]-y)/c[k+t],e.sd[k+t])}return Yt(m,0,.04,p)}}function Q0(e){let{nx:n,ny:t}=e,o=Math.ceil(O0/e.step),r=new Uint8Array(n*t),a=new Uint8Array(n*t),s=new Int32Array(Math.max(n,t)+1);for(let m=0;m<t;m++){for(let f=0;f<n;f++)s[f+1]=s[f]+(e.sd[m*n+f]>=Y0?1:0);for(let f=0;f<n;f++)r[m*n+f]=s[Math.min(n,f+o+1)]>s[Math.max(0,f-o)]?1:0}for(let m=0;m<n;m++){for(let f=0;f<t;f++)s[f+1]=s[f]+r[f*n+m];for(let f=0;f<t;f++)a[f*n+m]=s[Math.min(t,f+o+1)]>s[Math.max(0,f-o)]?1:0}let i=m=>e.sd[m]>0&&!a[m],l=new Uint8Array(n*t),c=Math.ceil(X0/e.step),u=[];for(let m=0;m<n*t;m++){if(l[m]||!i(m))continue;let f={i0:n,i1:-1,j0:t,j1:-1,top:0},d=0,h=[m];for(l[m]=1;h.length;){let p=h.pop(),b=p%n,y=(p-b)/n;d++,f.top=Math.max(f.top,e.h[p]),f.i0=Math.min(f.i0,b),f.i1=Math.max(f.i1,b),f.j0=Math.min(f.j0,y),f.j1=Math.max(f.j1,y);for(let v of[b>0?p-1:-1,b<n-1?p+1:-1,y>0?p-n:-1,y<t-1?p+n:-1])v>=0&&!l[v]&&i(v)&&(l[v]=1,h.push(v))}d*e.step*e.step<2||u.push({i0:Math.max(0,f.i0-c),i1:Math.min(n-1,f.i1+c),j0:Math.max(0,f.j0-c),j1:Math.min(t-1,f.j1+c),top:f.top})}for(let m=0;m<u.length;m++)for(let f=m+1;f<u.length;f++){let d=u[m],h=u[f];d.i0>h.i1||h.i0>d.i1||d.j0>h.j1||h.j0>d.j1||(u[m]={i0:Math.min(d.i0,h.i0),i1:Math.max(d.i1,h.i1),j0:Math.min(d.j0,h.j0),j1:Math.max(d.j1,h.j1),top:Math.max(d.top,h.top)},u.splice(f,1),f=m)}return u}function J0(e,n,t,o){let r=[],a=new Float64Array(e.ny).fill(-1/0),s=new Float64Array(e.ny);for(let c=0;c<e.ny;c++)for(let u=n;u<=t;u++){let m=c*e.nx+u;e.sd[m]>a[c]&&(a[c]=e.sd[m]),e.sd[m]>0&&e.h[m]>s[c]&&(s[c]=e.h[m])}let i=new Float64Array(4*(e.ny+2)),l=0;for(;l<e.ny;){if(a[l]<=0){l++;continue}let c=l;for(;l<e.ny&&a[l]>0;)l++;let u=l-1,m=0;c>0?m=Gs(e,n,t,o,a,s,c,c-1,i,m):(i[m++]=s[c],i[m++]=e.y0+c*e.step);for(let d=c;d<=u;d++)i[m++]=s[d],i[m++]=e.y0+d*e.step;u<e.ny-1?m=Gs(e,n,t,o,a,s,u,u+1,i,m):(i[m++]=s[u],i[m++]=e.y0+u*e.step);let f=-1/0;for(let d=0;d<m;d+=2)f=Math.max(f,i[d]);if(!(f<.05)){for(let d=m-2,h=m;d>=0;d-=2)i[h++]=-i[d],i[h++]=i[d+1];r.push(As(i,m,.04))}}return r}function Gs(e,n,t,o,r,a,s,i,l,c){let u=e.y0+s*e.step,m=u+(e.y0+i*e.step-u)*r[s]/(r[s]-r[i]),f=0;for(let d=n;d<=t;d++)f=Math.max(f,Lr(o,e.x0+d*e.step,m,0));return l[c]=Math.min(a[s],f),l[c+1]=m,c+2}function qs(e,n,t){let o=[];for(let r=1;r<t;r++)o.push(e+n*Math.sin(r/t*(Math.PI/2)));return o}function bo(e,n=1,t=It(e.body.path)){let o=t.subpaths.filter(y=>!y.hole),r=t.subpaths.filter(y=>y.hole),a=Number.isFinite(n)?Math.max(0,n):1,s=q0(t),i=o.map(y=>{let v=r.filter(_=>_.probe&&rs(y.polys,_.probe[0],_.probe[1])),M=[...y.polys,...v.flatMap(_=>_.polys)],g=Ue(y.polys),E=[(g.minX+g.maxX)/2,(g.minY+g.maxY)/2],P=Math.min(g.maxX-g.minX,g.maxY-g.minY),k=Math.max(.25,Math.min(.45,P/24)),A="inflate",x=null;s!==null?(x=Vs(M,!1,g.minX,g.maxX,s),x&&(A="revolve-x")):o.length>1&&v.length===0&&(x=Vs(M,!0,g.minY,g.maxY,E[0]),x&&(A="revolve-y"));let w=new Je(M,g),S,R,z=0,C=0,T=0;if(A==="inflate"||!x)S=H0(M,g,Math.max(k,.6),w),R=U0(S,g,a),z=Math.min(S/2,R/2)*.9,C=R/2*.85;else{T=A==="revolve-x"?s:E[0];let _=Math.max(...x.r);S=2*_,R=2*_*a}let F={kind:A,fillet:{depth:R,rxy:z,rz:C},profile:x,axis:T,v:a},L=Te(M),$=(_,W)=>L.winding(_,W)!==0?Lr(F,_,W,A==="inflate"?w.distance(_,W):0):0,O={axis:"z",at:0,d:y.d+v.map(_=>_.d).join(""),loops:M,evenOdd:!1,box:{x:g.minX,y:g.minY,w:g.maxX-g.minX,h:g.maxY-g.minY},inset:0},j=[O],V=[],U=R/2;if(U>.05){let _=j0(M,g,k,w);W0(_,F);let W=A==="inflate"?Math.max(4,Math.min(14,Math.round(C/.8))):Math.max(5,Math.min(18,Math.round(U/1.1))),ce=A==="inflate"?[U-C,...qs(U-C,C,W)]:qs(0,U,W),ee=A==="inflate"?Z0(_,F.fillet):K0(_,F),ie=(Z,B)=>{let G=ee(Z,B);if(!G.length)return!1;let he=1/0,Me=0;for(let Pe of G)for(let Pt of Pe)Me++%3===0&&(he=Math.min(he,w.distance(Pt[0],Pt[1])));let Ee={axis:"z",d:tn(G),loops:G,evenOdd:!0,box:Us(G),inset:he};return j.push({...Ee,at:Z},{...Ee,at:-Z}),!0},ae=[0];for(let Z of ce)Z>=.02&&ie(Z)&&ae.push(Z);let le=A==="inflate"?Q0(_):[];for(let Z of le)for(let B=1;B<ae.length&&ae[B-1]<Z.top;B++){let G=ae[B-1],he=ae[B]-G,Me=Math.ceil(he/B0-1e-9);for(let Ee=1;Ee<Me&&G+he*Ee/Me<Z.top;Ee++)ie(G+he*Ee/Me,Z)}j.sort((Z,B)=>Z.at-B.at);let ue=g.maxX-g.minX,Q=Math.max(1,Math.round(Math.max(1.1,ue/_0)/_.step)),Se=Math.floor((Q-1)/2);for(let Z=1;Z<_.nx-1;Z+=Q){let B=J0(_,Math.max(0,Z-Se),Math.min(_.nx-1,Z-Se+Q-1),F);B.length&&V.push({axis:"x",at:_.x0+Z*_.step,d:tn(B),loops:B,evenOdd:!0,box:Us(B),inset:0})}}return{kind:A,d:O.d,polys:M,bounds:g,center:E,thickness:S,depth:R,rxy:z,rz:C,axis:A==="revolve-x"?s:A==="revolve-y"?E[0]:void 0,zSlices:j,xSlices:V,height:$}}),l=eu(t,e.eyes),c=Wt(e.eyes),u=0,m=-1/0;i.forEach((y,v)=>{let M=c.map(([E,P])=>y.height(E,P));if(M.some(E=>E<=0))return;let g=Math.min(...M);g>m&&(m=g,u=v)});let f=i[u],d=ut*l/2+$t*l,h=bt*l/2+Dt*l,p=c.map(([y,v])=>{let M=0;for(let g of[-1,-.5,0,.5,1])for(let E of[-1,-.5,0,.5,1])M=Math.max(M,f?f.height(y+g*d,v+E*h):0);return M}),b=c.map(([y,v])=>{if(!f)return{x:y,y:v,z:0,dzdx:0,dzdy:0};let M=.75,g=(f.height(y+M,v)-f.height(y-M,v))/(2*M),E=(f.height(y,v+M)-f.height(y,v-M))/(2*M);return{x:y,y:v,z:f.height(y,v),dzdx:g,dzdy:E}});return{parts:i,bounds:t.bounds,eyePart:u,eyeZ:p,eyeScale:l,eyePlanes:b}}function eu(e,n){for(let t of[D0,1.38,1.3,1.22,1.15,1.08])if(!dr(e.polys,{...n,scale:n.scale*t},0,0,I0))return n.scale*t;return n.scale}var So="#ff6a1a",ko="#151515",ni=6,tu=14,oi=1.5,Ln=new Map,nu=128,H=e=>{let n=Math.round(e*100)/100;return(Object.is(n,-0)?0:n).toString()},Cn=(e,n,t)=>Math.min(t,Math.max(n,e));function an(e){let n=Cn(Number.isFinite(e.depth)?e.depth:ni,0,tu);return Math.round(n*2)/2}var js=e=>{let n;return()=>n!=null?n:n=e()};function ou(e,n){let[t,o]=St(n),r=(n.minX+n.maxX)/2,a=n.maxY,s=(i,l)=>{let c=[];for(let u of i){let m=u*Math.PI/180,f=Math.cos(m),d=Math.sin(m);for(let h of l)c.push(e.map(p=>p.map(([b,y])=>{let v=r+f*(b-r)-d*(y-a),M=a+d*(b-r)+f*(y-a);return[t+1.01*(v-t),o+h*(M-o)]})))}return c};return{work:sr(s([2.4,4.5,6.6],[.98,1]),t,o),cage:sr(s([-1.7,0,1.7],[.99,1.055]),t,o)}}function ru(e,n,t){let o=(t.minX+t.maxX)/2,r=t.maxY;return{...e,cx:o+n.sx*(e.cx-o),cy:r+n.sy*(e.cy-r)+n.lift}}var Fr=new WeakMap,au="[null,null,null";function sn(e,n){var s;let t=e==null?void 0:e.id,o=e==null?void 0:e.name,r=(s=e==null?void 0:e.body)==null?void 0:s.path,a=e==null?void 0:e.eyes;if(typeof e=="object"&&typeof t=="string"&&typeof o=="string"&&typeof r=="string"&&!("toJSON"in Array.prototype)){let i=JSON.stringify([null,null,null,a,n]),l=Fr.get(e);if(l&&l.id===t&&l.name===o&&l.path===r&&l.tail===i)return l.prepared;let c=`[${JSON.stringify(t)},${JSON.stringify(o)},${JSON.stringify(r)}${i.slice(au.length)}`,u=Hs(e,n,c);return Fr.set(e,{id:t,name:o,path:r,tail:i,prepared:u}),u}return Hs(e,n,JSON.stringify([t,o,r,a,n]))}function Hs(e,n,t){let o=Ln.get(t);if(o)return o;let r=fs(e);if(!r.ok)throw new Error(`Invalid avatar definition: ${r.errors.join("; ")}`);let a=r.value,s=It(a.body.path),i=bo(a,n/ni,s),l=`oba-${Ht(`${a.id}|${a.body.path}|${n}`).toString(36)}`,c=new Map;for(let m of i.parts)for(let f of[...m.zSlices,...m.xSlices])c.has(f.d)||c.set(f.d,`${l}-${c.size}`);let u={def:a,vol:i,range:hr(s.polys,{...a.eyes,scale:i.eyeScale}),seed:Ht(a.id),id:l,ids:c,detail:new Map,rims:js(()=>ou(s.polys,i.bounds)),polys:s.polys,field:js(()=>Is(s.polys))};return Ln.size>=nu&&(Ln.delete(Ln.keys().next().value),Fr=new WeakMap),Ln.set(t,u),u}function ri(e,n){let t=sn(e,an({depth:n}));return{def:t.def,vol:t.vol}}function Eo(e,n){return Zo({seed:e.seed,time:Number.isFinite(n.time)?n.time:0,state:n.state,mood:n.mood,motion:n.motion,stateAge:n.stateAge,gaze:n.gaze,reducedMotion:n.reducedMotion===!0,view:n.view,blend:n.motionBlend})}function $r(e){return e.replace(/[&<>"']/g,n=>`&#${n.charCodeAt(0)};`)}var De=(e,n)=>[e[0]*n[0]+e[2]*n[1],e[1]*n[0]+e[3]*n[1],e[0]*n[2]+e[2]*n[3],e[1]*n[2]+e[3]*n[3],e[0]*n[4]+e[2]*n[5]+e[4],e[1]*n[4]+e[3]*n[5]+e[5]],wo=(e,n)=>[1,0,0,1,e,n],Fn=(e,n,t)=>De(wo(e,n),De(t,wo(-e,-n))),ai=([e,n,t,o,r,a])=>{let s=e*o-n*t;return[o/s,-n/s,-t/s,e/s,(t*a-o*r)/s,(n*r-e*a)/s]},Ot=e=>`matrix(${e.map((n,t)=>t<4?(Math.round(n*1e4)/1e4).toString():H(n)).join(" ")})`;function $n(e,n){let t=Math.cos(e),o=Math.cos(n);return{cY:t,sY:Math.sin(e),cP:o,sP:Math.sin(n),facing:t*o}}function su(e,[n,t,o]){return e.sP*t+e.cP*(-e.sY*n+e.cY*o)}function Dr(e,n){return su(e,[-n.dzdx,-n.dzdy,1])>1e-6}function si(e,{x:n,y:t,z:o,dzdx:r,dzdy:a},s){let i=_r(e,o-n*r-t*a,s);return i[0]+=e.sY*r,i[1]-=e.cY*e.sP*r,i[2]+=e.sY*a,i[3]-=e.cY*e.sP*a,i}function Ir(e){return Math.abs(e.cY)>=Math.abs(e.sY)?"z":"x"}function _r(e,n,t){let[o,r]=t;return[e.cY,e.sY*e.sP,0,e.cP,o-e.cY*o+e.sY*n,r-e.cP*r-e.sY*e.sP*o-e.cY*e.sP*n]}function iu(e,n,t){let[o,r]=t;return[-e.sY,e.cY*e.sP,0,e.cP,o+e.cY*(n-o),r-e.cP*r+e.sY*e.sP*(n-o)]}function Yr(e,n){var s;let t=(n.minX+n.maxX)/2,o=n.maxY,r=e.roll*Math.PI/180,a=[Math.cos(r),Math.sin(r),-Math.sin(r),Math.cos(r),0,0];return De(wo((s=e.shift)!=null?s:0,e.lift),Fn(t,o,De(a,[e.sx,0,0,e.sy,0,0])))}var St=e=>[(e.minX+e.maxX)/2,(e.minY+e.maxY)/2],Ws=4,Zs=.2;function ii(e,n){let t=sn(e,an({depth:n})),{vol:o}=t,r=o.bounds,[a,s]=St(r),i=Math.hypot(r.maxX-r.minX,r.maxY-r.minY,Math.max(...o.parts.map(f=>f.depth))+2*oi)/2,{work:l,cage:c}=t.rims(),u=f=>{let d=Qa(f.max);return Math.hypot(f.cx-a,f.cy-s)+Ws+Zs*Math.abs(r.maxY-f.cy)+d.radius+d.band+1.2},m=Math.max(i+Ws+Zs*(i+r.maxY-s),u(l),u(c));return{x:a-m,y:s-m,size:2*m}}var lu=.55;function cu(e,n,t,o){let{vol:r}=e,a=Ir(n),s=St(r.bounds),i=li(n),l=Si(e,a,t),c=Number.isFinite(t)&&t>0?t:0,u=a==="z"?Math.hypot(n.sY,n.cY*n.sP):0,m=c&&a==="z"?u>1e-4?lu*100/(c*u):1/0:0,f=0;r.parts.forEach((d,h)=>{let p=a==="z"?d.zSlices:d.xSlices,b=-1/0;p.forEach((y,v)=>{if(!(!l[f++]||!i(y))){if(m>0){if(!(y.at===0&&y.inset===0||v===0||v===p.length-1)&&y.at-b<m)return;b=y.at}o(y,a==="z"?_r(n,y.at,s):iu(n,y.at,s),h,v)}})})}function li(e){let n=Math.hypot(e.sY,e.cY*e.sP),t=Math.min(Math.abs(e.cY),Math.abs(e.cP));return o=>o.axis!=="z"||o.inset<=0||Math.abs(o.at)*n>o.inset*t}function Po(e,n){let t=e.vol.eyeScale,o=ut*t,r=bt*t,a=e.range,s=n.gazeX*(n.gazeX>=0?a.right:a.left)*$t*t,i=n.gazeY*(n.gazeY>=0?a.down:a.up)*Dt*t,l=Wt(e.def.eyes),c=n.face?null:xs(n.eyes);return[0,1].map(u=>{let m=u===0?n.squintL:n.squintR,f=Math.max(r*Math.max(.09,(1-n.blink)*(1-m*.4)),o*.55),d=n.face?{shape:n.face[u],side:u===0?1:-1,open:Cn((1-n.blink)*(1-m*.4),0,1)}:null;return{x:l[u][0],y:l[u][1],w:o,h:r,dx:s,dy:i,open:f,shift:(r-f)*.18,look:n.eyes,face:d,plain:c}})}function uu(e,n){return{x:e.x+(n?e.dx:0),y:e.y+(n?e.dy:0),w:e.w,h:e.h,open:e.open,shift:e.shift}}function ci(e,n){let t=uu(e,n);return e.face?br(Ms(e.look,e.face.shape,t,e.face.open,e.face.side)):vs(e.look,t)}function ui(e){let n=e.x+e.dx,t=e.y+e.dy,o=e.w*de.halfWidth,r=t+e.h*de.base;return`M${H(n-o)} ${H(r)}Q${H(n)} ${H(t-e.h*de.peak)} ${H(n+o)} ${H(r)}`}function Or(e){if(e.plain==="arc")return{shape:"arc",d:ui(e),strokeWidth:e.w*de.stroke};if(e.plain===null)return{shape:"path",d:ci(e,!0)};let n=e.x+e.dx,t=e.y+e.dy+e.shift;return{shape:"pill",x:n-e.w/2,y:t-e.open/2,width:e.w,height:e.open,radius:Math.min(e.w,e.open)/2}}var xo=new Map;function Ks(e,n){if(!e)return n;let t=xo.get(e);if(t!==void 0)return t;let o=Qe(e);if(!o)return n;let r=Ke(o);return xo.size>=64&&xo.clear(),xo.set(e,r),r}function Ao(e){return{color:Ks(e.color,So),ink:Ks(e.eyeColor,ko)}}var mi=new WeakMap;function fi(e){return mi.get(e)}function mu(e,n={}){return bi(e,n,void 0)}function di(e,n={}){var m,f;let t=sn(e,an(n)),o=Eo(t,n),{color:r,ink:a}=Ao(n),s=$n(o.yaw,o.pitch),i=Yr(o,t.vol.bounds),l=o.ribbons>.01||o.marks.length>0||((f=(m=o.emotes)==null?void 0:m.length)!=null?f:0)>0,c=Po(t,o),u=c.map(d=>({mark:Or({...d,dx:0,dy:0}),dx:d.dx,dy:d.dy}));return{view:s,root:i,eyes:u,color:r,ink:a,hasOverlay:l,buildFrame:()=>xi(t,o,s,i,c,u,r,a,n,n.size)}}function hi(e,n={}){return bi(e,n,n.size)}var Qs=.09,fu=14,vo=[.36,.9],go=100,Mo=new Map,du=.13,hu=25,Js=5,pu=.04,yu=.025,bu=[[0,1,2],[2,0,3],[1,2,0]];function ei(e,n,t){let o=(n-e+540)%360-180;return(e+Math.sign(o)*Math.min(Math.abs(o),t)+360)%360}function xu(e,n){let t=Cn(n,0,1)*(e.length-1),o=Math.min(Math.floor(t),e.length-2);return Ke(eo(e[o],e[o+1],t-o))}function vu(e,n){var d,h;let t=`${e}|${n}`,o=Mo.get(t);if(o)return o;let[r,a,s]=pt((d=Qe(e))!=null?d:Qe(So)),i=a<pu,l=i?(130+oe(n,500)*310)%360:s,c=i?yu:Math.max(a,.17),u=Math.min(vo[1],Math.max(vo[0],r)),m=[];for(let p=1;m.length<5&&p<10;p++)for(let b of[p,-p]){let y=u+b*Qs;m.length<5&&y>=vo[0]-1e-9&&y<=vo[1]+1e-9&&m.push(b)}for(;m.length<5;)m.push((h=m[m.length-1])!=null?h:1);let f=m.map(p=>{let b=u+p*Qs,y=ei(l,p>0?go:go+180,fu*Math.abs(p)),v=p>0?1:-1,M=Array.from({length:Js},(g,E)=>{let P=E/(Js-1),k=ei(y,v>0?go:go+180,hu*P);return it(Cn(b+v*du*P,.26,.9),c,k)});return{step:p,run:M}});return o=bu.flatMap(p=>p.map(b=>f[b]).sort((b,y)=>y.step-b.step).map(({run:b})=>b)),Mo.size>=64&&Mo.clear(),Mo.set(t,o),o}function gu(e){return/^[A-Za-z][A-Za-z0-9]*$/.test(e)?e:`m-${Ht(String(e)).toString(36)}`}function pi(e,n,t,o=!0){let r=e.vol.bounds,a=Number.isFinite(t.time)?t.time:0,s=t.reducedMotion===!0,[i,l]=St(r);return{body:ns(n.marks),ribbons:s||n.ribbons<=.01?[]:Ja(r,n.ribbons,e.seed,a,n.sweep,n.cage,ru(n.cage>=.5?e.rims().cage:e.rims().work,n,r),o).map(c=>{let u=vu(t.color,e.seed)[c.ribbon],[m,f]=c.along,d=[m,(m+f)/2,f].map(p=>xu(u,p)),h=Math.hypot(c.to[0]-c.from[0],c.to[1]-c.from[1])>.01;return{d:c.d,points:c.points,box:c.box,front:c.front,fill:d[1],gradient:h?{x1:c.from[0],y1:c.from[1],x2:c.to[0],y2:c.to[1],stops:d}:{x1:c.from[0],y1:c.from[1],x2:c.from[0]+.01,y2:c.from[1],stops:[d[1],d[1],d[1]]}}}),marks:ts(r,n.marks,e.seed,a,s).map(c=>{let u=[Math.cos(c.turn),Math.sin(c.turn),-Math.sin(c.turn),Math.cos(c.turn),0,0];return{id:`${e.id}-${gu(c.shape)}`,d:c.d,box:c.box,round:c.round===!0,matrix:De(Fn(i,l,u),De(wo(c.x,c.y),[c.scale,0,0,c.scale,0,0]))}})}}function yi(e,n,t,o,r,a,s){var y,v;let i=ku(e,n,t,o,s,a);if(!((y=n.emotes)!=null&&y.length))return i;let{color:l,ink:c}=Ao(t),u=Number.isFinite(t.time)?t.time:0,m=St(e.vol.bounds),f=({x:M,y:g,turn:E=0,scale:P=1,stretch:k=1})=>{let A=Math.cos(E)*P,x=Math.sin(E)*P;return[A*k,x*k,-x,A,M,g]},d=r.map(M=>({x:M.x+M.dx,y:M.y+M.dy,w:M.w,h:M.h})),h=M=>Pa(M,{bounds:e.vol.bounds,polys:e.polys,eyes:d,seed:e.seed,time:u,still:t.reducedMotion===!0}).map(g=>{var A;let E=f({...g,scale:Math.max((A=g.scale)!=null?A:1,Cr)});if(g.on!==void 0){let x=e.vol.eyePlanes[g.on],w=a<1?De(s,Fn(m[0],m[1],[a,0,0,a,0,0])):s;E=Dr(o,x)?De(w,De(si(o,x,m),E)):[Cr,0,0,Cr,...Su(s,x.x,x.y)]}let P=g.fill==="ink",k=P?c:g.fill==="body"?l:g.fill==="accent"?Xa(l):g.fixed?g.fill:Ba(g.fill,l,g.on===void 0?.06:.12);return{id:g.id,d:g.d,front:!g.behind,fill:k,ink:P,matrix:E}}),p=M=>"from"in M?Xs(p(M.from),p(M.to),M.t):h(M),b=a<1?wu(a):1;return[...i,...p((v=n.swap)!=null?v:n.emotes).flatMap(M=>{let g=Bs(M);b<1&&(g=[g[0]*b,g[1]*b,g[2]*b,g[3]*b,g[4],g[5]]);let E=Aa(M.d,M.mixed);return Math.max(E.w*Math.hypot(g[0],g[1]),E.h*Math.hypot(g[2],g[3]))<Mu?[]:[{d:M.d,box:E,front:M.front,fill:M.fill,ink:M.ink,matrix:g}]})]}var Cr=.001,Mu=2.4,wu=e=>e*e*(3-2*e),Su=(e,n,t)=>[e[0]*n+e[2]*t+e[4],e[1]*n+e[3]*t+e[5]];function ku(e,n,t,o,r,a){if(t.reducedMotion===!0||!n.marks.length||n.marks.reduce((m,f)=>m+f.weight,0)>.9999)return[];let s=St(e.vol.bounds),i=Number.isFinite(t.time)?t.time:0,l=lr(e.vol.bounds,n.marks,e.seed,i,!1),c=Math.max(.62,a),u=_s(e.field(),ai(De(r,De(Fn(s[0],s[1],[c,0,0,c,0,0]),_r(o,0,s)))),s,l);return u?[{key:"melt",d:u,box:{x:-8,y:-8,w:116,h:116},front:!1,fill:Ao(t).color,ink:!1,body:!0,matrix:[1,0,0,1,0,0]}]:[]}function bi(e,n,t){let o=sn(e,an(n)),{color:r,ink:a}=Ao(n),s=Eo(o,n),i=$n(s.yaw,s.pitch),l=Yr(s,o.vol.bounds),c=Po(o,s),u=c.map(m=>({mark:Or({...m,dx:0,dy:0}),dx:m.dx,dy:m.dy}));return xi(o,s,i,l,c,u,r,a,n,t)}function xi(e,n,t,o,r,a,s,i,l,c){let{vol:u}=e,m=u.bounds,f=St(m),d=Ir(t),h=pi(e,n,l,c===void 0),p=h.body>0&&h.body<1?Fn(f[0],f[1],[h.body,0,0,h.body,0,0]):null,b=x=>p?De(p,x):x,y=new Map,v=[];h.body>0&&(cu(e,t,c,(x,w,S,R)=>{let z=y.get(x.d);z||(z={id:e.ids.get(x.d),d:x.d,evenOdd:x.evenOdd,box:{...x.box}},y.set(x.d,z));let C=d==="z"?t.facing*x.at:-t.sY*t.cP*x.at;v.push({depth:C,shape:{kind:"slice",key:`${S}${d}${R}`,path:z.id,matrix:b(w)}})}),r.forEach((x,w)=>{let S=u.eyePlanes[w];if(!Dr(t,S))return;let R=x.w*(x.plain==="pill"?.5:de.halfWidth+.5*de.stroke),z=-t.sY*t.cP,C=S.z+x.dx*S.dzdx+x.dy*S.dzdy,T=d==="z"?t.facing*C+Math.abs(t.facing)*(Math.abs(S.dzdx)*R+Math.abs(S.dzdy)*x.h/2):z*(x.x+x.dx)+Math.abs(z)*R;v.push({depth:T+1e-6,shape:{kind:"eye",key:w===0?"eye-0":"eye-1",matrix:b(si(t,S,f)),mark:Or(x)}})}),v.sort((x,w)=>x.depth-w.depth));let M=yi(e,n,l,t,r,h.body,o),g=h.ribbons.length||h.marks.length||M.length?ai(o):null,E=new Array(v.length+h.ribbons.length+h.marks.length+M.length),P=0;for(let x of M)x.front||P++;for(let x of h.ribbons)x.front||P++;for(let x=0;x<v.length;x++)E[P+x]=v[x].shape;let k=0,A=P+v.length;return h.ribbons.forEach((x,w)=>{let S={kind:"ribbon",key:`ribbon-${w}`,d:x.d,box:x.box,matrix:g,front:x.front,fill:x.fill,gradient:x.gradient};mi.set(S,x.points),E[x.front?A++:k++]=S}),h.marks.forEach((x,w)=>{let S=y.get(x.id),R=S&&S.d!==x.d?`${x.id}-${Ht(x.d).toString(36)}`:x.id;y.has(R)||y.set(R,{id:R,d:x.d,evenOdd:!1,box:x.box,...x.round?{round:!0}:{}}),E[A++]={kind:"slice",key:`mark-${w}`,path:R,matrix:De(g,x.matrix)}}),M.forEach((x,w)=>{var S;E[x.front?A++:k++]={kind:"emote",key:(S=x.key)!=null?S:`emote-${w}`,d:x.d,box:x.box,matrix:De(g,x.matrix),front:x.front,fill:x.fill,ink:x.ink,...x.body?{body:!0}:{}}}),{name:e.def.name,color:s,ink:i,paths:[...y.values()],root:o,shapes:E,surface:{view:t,scale:h.body,eyes:h.body>0?a:[]}}}function Eu(e,n){return e.shape==="path"?`<path d="${e.d}" fill="${n}"/>`:e.shape==="arc"?`<path d="${e.d}" fill="none" stroke="${n}" stroke-width="${H(e.strokeWidth)}" stroke-linecap="round"/>`:`<rect x="${H(e.x)}" y="${H(e.y)}" width="${H(e.width)}" height="${H(e.height)}" rx="${H(e.radius)}" fill="${n}"/>`}function vi(e,n){let t=`oba-g${Ht(`${H(n.x1)},${H(n.y1)},${H(n.x2)},${H(n.y2)},${n.stops.join()}`).toString(36)}`,o=n.stops.map((r,a)=>`<stop offset="${H(a/(n.stops.length-1))}" stop-color="${r}"/>`).join("");return`<linearGradient id="${t}" gradientUnits="userSpaceOnUse" x1="${H(n.x1)}" y1="${H(n.y1)}" x2="${H(n.x2)}" y2="${H(n.y2)}">${o}</linearGradient><path d="${e}" fill="url(#${t})"/>`}function gi(e,n={}){let t=mu(e,n),o=t.paths.map(l=>`<path id="${l.id}" d="${$r(l.d)}"${l.evenOdd?' fill-rule="evenodd"':""}/>`).join(""),r=t.shapes.map(l=>l.kind==="slice"?`<use href="#${l.path}" transform="${Ot(l.matrix)}"/>`:l.kind==="eye"?`<g transform="${Ot(l.matrix)}">${Eu(l.mark,t.ink)}</g>`:l.kind==="emote"?`<path d="${l.d}" transform="${Ot(l.matrix)}" fill="${l.fill}"/>`:`<g transform="${Ot(l.matrix)}">${vi(l.d,l.gradient)}</g>`).join(""),a=Number.isFinite(n.size)&&n.size>0?H(Cn(n.size,8,4096)):null,s=a?` width="${a}" height="${a}"`:"",i=$r(t.name);return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"${s} role="img" aria-label="${i}" overflow="visible"><title>${i}</title><defs>${o}</defs><g transform="${Ot(t.root)}" fill="${t.color}">`+r+"</g></svg>"}var fe=e=>`${H(e)}cqw`,Mi=({z:e,dzdx:n,dzdy:t})=>`translateZ(${fe(e+oi)}) matrix3d(1,0,${wt(n)},0,0,1,${wt(t)},0,0,0,1,0,0,0,0,1)`,rn="position:absolute;left:0;top:0;width:100%;height:100%;";function Pu(e){let t=e.box.x-.3,o=e.box.y-.3,r=e.box.w+2*.3,a=e.box.h+2*.3,s=e.evenOdd?' fill-rule="evenodd"':"",i=e.axis==="z"?`left:${fe(t)};top:${fe(o)};transform:translateZ(${fe(e.at)})`:`left:${fe(e.at+t)};top:${fe(o)};transform-origin:${fe(-t)} 50%;transform:rotateY(90deg)`;return`<svg viewBox="${H(t)} ${H(o)} ${H(r)} ${H(a)}" style="position:absolute;width:${fe(r)};height:${fe(a)};overflow:visible;${i}" aria-hidden="true"><path d="${e.d}"${s} fill="currentColor"/></svg>`}var ti=e=>`<svg data-fx="${e}" viewBox="0 0 100 100" style="${rn}overflow:visible;pointer-events:none" fill="currentColor" aria-hidden="true"></svg>`;function wi(e,n={}){let t=sn(e,an(n)),{vol:o}=t,r=o.bounds,[a,s]=St(r),i=`var(--avatar-ink,${ko})`,l=u=>`<div data-stack="${u}" style="${rn}transform-style:preserve-3d">`+o.parts.map(m=>(u==="z"?m.zSlices:m.xSlices).map(Pu).join("")).join("")+"</div>",c=Po(t,Eo(t,{reducedMotion:!0})).map((u,m)=>{let f=`left:${fe(u.x-u.w/2)};top:${fe(u.y-u.h/2)};width:${fe(u.w)};height:${fe(u.h)}`;return`<div data-eye="${m}" style="position:absolute;${f};backface-visibility:hidden;transform:${Mi(o.eyePlanes[m])}"><i style="position:absolute;inset:0;border-radius:999px;background:${i}"></i><svg viewBox="${H(u.x-u.w/2)} ${H(u.y-u.h/2)} ${H(u.w)} ${H(u.h)}" style="${rn}overflow:visible;display:none" aria-hidden="true"><path d="${ui(u)}" fill="none" stroke="${i}" stroke-width="${H(u.w*de.stroke)}" stroke-linecap="round"/></svg><svg data-morph viewBox="${H(u.x-u.w/2)} ${H(u.y-u.h/2)} ${H(u.w)} ${H(u.h)}" style="${rn}overflow:visible;display:none" aria-hidden="true"><path fill="${i}"/></svg></div>`});return`<div data-avatar-scene="${t.id}" style="position:relative;width:100%;height:100%;container-type:size">`+ti("back")+`<div data-motion style="${rn}will-change:transform;transform-origin:${fe((r.minX+r.maxX)/2)} ${fe(r.maxY)}"><div data-view style="${rn}transform-style:preserve-3d;transform-origin:${fe(a)} ${fe(s)}">`+l("z")+l("x")+c.join("")+"</div></div>"+ti("front")+"</div>"}var wt=e=>Math.round(e*1e4)/1e4,Au=.75;function Si(e,n,t){let o=Number.isFinite(t)&&t>0?Math.round(t):0,r=`${n}${o}`,a=e.detail.get(r);if(a)return a;let s=o?Au*100/o:0;return a=e.vol.parts.flatMap(i=>{let l=n==="z"?i.zSlices:i.xSlices,c=-1/0;return l.map((u,m)=>{let d=u.axis==="z"&&u.at===0&&u.inset===0||m===0||m===l.length-1||u.at-c>=s;return d&&(c=u.at),d})}),e.detail.size>=32&&e.detail.clear(),e.detail.set(r,a),a}function ki(e,n={}){let t=sn(e,an(n)),o=Eo(t,n),r=$n(o.yaw,o.pitch),a=Po(t,o),s=Ir(r),i=li(r),l=Si(t,s,n.size),c=pi(t,o,n),u=Yr(o,t.vol.bounds),m=yi(t,o,n,r,a,c.body,u),f=h=>c.ribbons.filter(p=>p.front===h).map(p=>vi(p.d,p.gradient)).join("")+m.filter(p=>p.front===h).map(p=>`<path d="${p.d}" transform="${Ot(p.matrix)}" fill="${p.body?"currentColor":p.ink?`var(--avatar-ink,${p.fill})`:p.fill}"/>`).join(""),d=0;return{scene:t.id,motion:`translate(${o.shift?fe(o.shift):0},${fe(o.lift)}) rotate(${H(o.roll)}deg) scale(${wt(o.sx)},${wt(o.sy)})`,view:(c.body<1?`scale(${wt(c.body)}) `:"")+`rotateX(${wt(o.pitch)}rad) rotateY(${wt(o.yaw)}rad)`,body:c.body,back:f(!1),front:f(!0)+c.marks.map(h=>`<path d="${$r(h.d)}" transform="${Ot(h.matrix)}"/>`).join(""),stack:s,slices:t.vol.parts.flatMap(h=>(s==="z"?h.zSlices:h.xSlices).map(p=>l[d++]&&i(p))),eyes:a.map((h,p)=>({visible:Dr(r,t.vol.eyePlanes[p]),happy:h.plain==="arc",transform:`${Mi(t.vol.eyePlanes[p])} translate(${fe(h.dx)},${fe(h.dy)})`,pill:`translateY(${fe(h.shift)}) scaleY(${wt(h.open/h.h)})`,d:h.plain===null?ci(h,!1):""}))}}var et=new Set,Ai=new WeakMap,ln=new Set,Xt=[],tt=0,Ei=!1,Ro=new WeakMap,Pi=.0015,Xr=null,Ru=typeof performance!="undefined"?performance.now():0,Dn=0,Ri=!1;function Br(){return typeof document!="undefined"&&document.hidden===!0}function zu(){Br()?(tt&&(cancelAnimationFrame(tt),tt=0),Dn=0):kt()}function Tu(e){var o,r;if(tt=0,Br())return;if(Dn>0){let a=e-Dn;a>1&&a<100&&(Ri=a<9.5)}Dn=e;let n=(e-Ru)/1e3,t=!1;Xt.length=0;for(let a of et){let s=Ro.get(a);s!==void 0&&s-n>Pi?t=!0:Xt.push(a)}for(let a=0;a<Xt.length;a++){let s=Xt[a];et.has(s)&&((o=s.measure)==null||o.call(s))}for(let a=0;a<Xt.length;a++){let s=Xt[a];if(!et.has(s))continue;let i=Ro.get(s),l=s.draw(n,Xr);if(typeof l=="number"){let c=i!==void 0?i+l:n+l;Ro.set(s,c>n+Pi?c:n+l)}else Ro.delete(s),l===!1&&!tt&&((r=Ai.get(s))!=null&&r())&&et.delete(s)&&ln.add(s);t=l!==!1||t}Xt.length=0,t?In():Dn=0}function In(){!tt&&et.size>0&&!Br()&&typeof requestAnimationFrame!="undefined"&&(tt=requestAnimationFrame(Tu))}function Lu(e){if(!Ei&&typeof document!="undefined"&&(Ei=!0,document.addEventListener("visibilitychange",zu),typeof window!="undefined")){let n=window.devicePixelRatio;window.addEventListener("resize",()=>{n!==window.devicePixelRatio&&(n=window.devicePixelRatio,ln.size&&kt())})}return et.add(e),In(),()=>{et.delete(e),ln.delete(e),et.size===0&&(tt&&cancelAnimationFrame(tt),tt=0)}}function zi(e,n){Ai.set(e,n);let t=Lu(e);return{request(){ln.delete(e)&&et.add(e),In()},unsubscribe:t}}function zo(e){Xr=e,In()}function Ti(){return Ri}function Li(){return Xr}function kt(){for(let e of ln)et.add(e);ln.clear(),In()}var Cu={fluffy:"moodbots/materials/fluffy",glass:"moodbots/materials/glass",pixel:"moodbots/materials/pixel",clay:"moodbots/materials/clay",chrome:"moodbots/materials/chrome",hologram:"moodbots/materials/hologram"},Nr=new Set;function _n(e){if(e==null||e==="flat")return null;if(typeof e=="object"&&e!==null&&typeof e.render=="function")return e;let n=typeof e=="string"?JSON.stringify(e):typeof e;if(!Nr.has(n)&&Nr.size<16){Nr.add(n);let t=typeof e=="string"?Cu[e]:void 0;console.warn(`moodbots: material ${n} is not a material, drawing flat. `+(t?`Import { ${e} } from "${t}" and pass it as \`material\`.`:'Pass "flat" or an imported material, such as { fluffy } from "moodbots/materials/fluffy".'))}return null}function Lo(e){var i;if(e.shape==="pill")return{x:e.x,y:e.y,w:e.width,h:e.height};let n=e.shape==="arc"?e.strokeWidth:0,t=((i=e.d.match(/-?\d+(?:\.\d+)?/g))!=null?i:[]).map(Number),o=t.filter((l,c)=>c%2===0),r=t.filter((l,c)=>c%2===1),a=Math.min(...o)-n,s=Math.min(...r)-n;return{x:a,y:s,w:Math.max(...o)+n-a,h:Math.max(...r)+n-s}}var To=new Map,Fu=64;function Ci(e){let n=To.get(e);return n||(To.size>=Fu&&To.clear(),n=new Path2D(e),To.set(e,n)),n}function Co(e,n){if(n.shape==="path"){e.fill(Ci(n.d));return}if(n.shape==="arc"){e.lineWidth=n.strokeWidth,e.stroke(Ci(n.d));return}let{x:t,y:o,width:r,height:a,radius:s}=n;e.beginPath(),typeof e.roundRect=="function"?e.roundRect(t,o,r,a,s):(e.moveTo(t+s,o),e.arcTo(t+r,o,t+r,o+a,s),e.arcTo(t+r,o+a,t,o+a,s),e.arcTo(t,o+a,t,o,s),e.arcTo(t,o,t+r,o,s),e.closePath()),e.fill()}var cn=12,$u=$n(0,0),$i=1.12,Fo=new Map,Fi=new WeakMap,Du=32;function Iu(e,n,t,o,r,a=!1){let s=t.h/t.w,i=a?Math.round(6*s)/6:Math.round(1e3*s)/1e3,l=Fo.get(i);if(!l){let h=cn*i;l={radius:cn,bounds:{minX:-cn,maxX:cn,minY:-h,maxY:h}},Fo.size>=Vr&&Fo.clear(),Fo.set(i,l)}let c=t.w/(2*cn),u=Math.min(8,Math.max(.5,2**Math.ceil(Math.log2($i*o*c)))),m=Di(e,`${i}|${r}|${u}`,l,r,u);if(!m)return!1;let f=m.radius*c,d=a?f*s/i:f;return n.drawImage(m.canvas,-f,-d,2*f,2*d),!0}function Di(e,n,t,o,r){let a=Fi.get(e);a||Fi.set(e,a=new Map);let s=a.get(n);if(s)return s;let i=e.render(t,$u,{color:o,ink:o,eyes:[]},r);if(!i)return null;let l=document.createElement("canvas");l.width=l.height=i.size;let c=l.getContext("2d");return c?(c.drawImage(i.canvas,i.x,i.y,i.size,i.size,0,0,i.size,i.size),s={canvas:l,cx:i.cx,cy:i.cy,radius:i.radius},a.size>=Du&&a.delete(a.keys().next().value),a.set(n,s),s):null}var un=50,_u=84,Yn=new Map,On=new Map,Vr=64;function Yu(e,n){let t=`${e}|${n.x},${n.y},${n.w},${n.h}`,o=Yn.get(t);if(o!==void 0)return o;let r=null;try{let a=Ct(e,!1),s=n.x+n.w/2,i=n.y+n.h/2,l=h=>{let p=y=>un+(y-s)*h,b=y=>un+(y-i)*h;return a.map(y=>y.c==="Z"?y:y.c==="A"?{...y,rx:y.rx*h,ry:y.ry*h,x:p(y.x),y:b(y.y)}:y.c==="C"?{...y,x1:p(y.x1),y1:b(y.y1),x2:p(y.x2),y2:b(y.y2),x:p(y.x),y:b(y.y)}:y.c==="Q"?{...y,x1:p(y.x1),y1:b(y.y1),x:p(y.x),y:b(y.y)}:{...y,x:p(y.x),y:b(y.y)})},c=_u/Math.max(n.w,n.h),u=Ft(l(c)),m=0;for(let h of u)h.forEach(([p,b],y)=>m+=Math.hypot(h[(y+1)%h.length][0]-p,h[(y+1)%h.length][1]-b));let f=2*oo(u)/m,d=c*Math.min(1,2*cn/f);if(f>0&&Number.isFinite(d)){let h=kn(l(d)),p=On.get(h);p||(p=bo({version:1,id:"mark",name:"mark",body:{path:h},eyes:{x:un,y:un,spacing:10,scale:1}},1,It(h,!1)),On.size>=Vr&&On.delete(On.keys().next().value),On.set(h,p)),r={key:h,volume:p,scale:d,cx:s,cy:i}}}catch{r=null}return Yn.size>=Vr&&Yn.delete(Yn.keys().next().value),Yn.set(t,r),r}function Ou(e,n,t,o,r,a){let s=Yu(t,o);if(!s)return!1;let i=Math.min(8,Math.max(.5,2**Math.ceil(Math.log2($i*r/s.scale)))),l=Di(e,`${s.key}|${a}|${i}`,s.volume,a,i);if(!l)return!1;let c=l.radius/s.scale;return n.drawImage(l.canvas,s.cx+(l.cx-un)/s.scale-c,s.cy+(l.cy-un)/s.scale-c,2*c,2*c),!0}function Ii(e,n,t,o,r,a=!1){return t.round?Iu(e,n,t.box,o,r,a):Ou(e,n,t.d,t.box,o,r)}var $o=8,Do=1;function Xu(e,n,t){if(!(n.x0<=n.x1&&n.y0<=n.y1))return e!=null?e:t;if(e&&n.x0-Do>=e.x&&n.y0-Do>=e.y&&n.x1+Do<=e.x+e.size&&n.y1+Do<=e.y+e.size)return e;let o=n.x0-$o,r=n.y0-$o,a=n.x1+$o,s=n.y1+$o;e&&(o=Math.min(o,e.x),r=Math.min(r,e.y),a=Math.max(a,e.x+e.size),s=Math.max(s,e.y+e.size));let i=Math.max(a-o,s-r),l=n.x0>=t.x&&n.y0>=t.y&&n.x1<=t.x+t.size&&n.y1<=t.y+t.size;return i>=t.size&&l?t:{x:(o+a-i)/2,y:(r+s-i)/2,size:i}}var Bu=1024,Xn=new Map,Ur;function jr(){return Ur===void 0&&(Ur=typeof Path2D!="undefined"&&typeof document!="undefined"&&!!document.createElement("canvas").getContext("2d")),Ur}var Nu=[1,0,0,1,0,0];function Vu(e,n){let t=new Map(e.paths.map(f=>[f.id,f.box])),[o,r,a,s,i,l]=n,c={x0:1/0,y0:1/0,x1:-1/0,y1:-1/0},u=(f,d,h)=>{let p=f[0]*d+f[2]*h+f[4],b=f[1]*d+f[3]*h+f[5];p<c.x0&&(c.x0=p),p>c.x1&&(c.x1=p),b<c.y0&&(c.y0=b),b>c.y1&&(c.y1=b)};return{matrices:e.shapes.map(f=>{let[d,h,p,b,y,v]=f.matrix,M=[o*d+a*h,r*d+s*h,o*p+a*b,r*p+s*b,o*y+a*v+i,r*y+s*v+l],g=f.kind==="slice"?t.get(f.path):f.kind==="eye"?Lo(f.mark):f.box;return g&&(u(M,g.x,g.y),u(M,g.x+g.w,g.y),u(M,g.x,g.y+g.h),u(M,g.x+g.w,g.y+g.h)),M}),bounds:c}}var Uu=.6,Gu=2.5,_i=2,Yi=-1,Gr=0,Bt=new Set,nt=new Set,Oo=0;function Hr(){return Oo}function Xo(){Oo++}function Bo(e){Bt.delete(e),nt.delete(e)}function Wr(e){Bo(e),e.painted=null,e.canvas.width=0,e.canvas.height=0}function qu(e,n,t,o,r){let a=t*Math.abs(e.cY-n.cY)+r*Math.abs(e.sY-n.sY),s=o*Math.abs(e.cP-n.cP)+t*Math.abs(e.sY*e.sP-n.sY*n.sP)+r*Math.abs(e.cY*e.sP-n.cY*n.sP);return Math.hypot(a,s)}function ju(e){return e.shape==="pill"?`p:${Math.round(e.width*20)},${Math.round(e.height*20)},${Math.round(e.radius*20)}`:e.shape==="arc"?`a:${Math.round(e.strokeWidth*20)}:${e.d}`:`d:${e.d}`}function Hu(e){let n="";for(let t=0;t<e.length;t++){let o=e[t];t>0&&(n+="|"),n+=`${Math.round(o.dx*20)},${Math.round(o.dy*20)},${ju(o.mark)}`}return n}var Io=e=>Math.round(e*1e4)/1e4,Oi=e=>Math.round(e*100)/100;function qr(e,n){let[t,o,r,a,s,i]=e;if(t===1&&o===0&&r===0&&a===1&&s===0&&i===0)return"";let l=n/100;return`matrix(${Io(t)},${Io(o)},${Io(r)},${Io(a)},${Oi(s*l)},${Oi(i*l)})`}function Yo(e,n){e.transform!==n&&(n&&!e.promoted&&(e.canvas.style.willChange="transform",e.promoted=!0),e.transform=n,e.canvas.style.transform=n)}function Xi(e,n,t,o){let r=ii(t,o),a=document.createElement("div");a.style.cssText="position:relative;width:100%;height:100%;pointer-events:none";let s=document.createElement("canvas");s.setAttribute("aria-hidden","true"),s.style.cssText="position:absolute",a.append(s),e.replaceChildren(a);let i;return{key:n,wrap:a,canvas:s,ctx:s.getContext("2d"),cap:r,fit:null,layout:"",left:0,top:0,transform:"",promoted:!1,volume:o===0?null:()=>i!=null?i:i=ri(t,o).vol,painted:null}}var _o=new Map,Wu=256;function Zu(e){let n=_o.get(e);return n||(_o.size>=Wu&&_o.clear(),_o.set(e,n=new Path2D(e))),n}var Ku=e=>e.key.startsWith("mark-");function Bi(e,n,t,o,r,a,s,i){var A;let{canvas:l,ctx:c}=e;if(!c||t<=0)return;Bo(e);let u=window.devicePixelRatio||1,m=t/100*u,f=`${t}|${u}`,d=_n(a),{view:h,scale:p,eyes:b}=n.surface;s||(e.painted=null,Yo(e,"")),Xn.size>Bu&&Xn.clear();for(let{id:x,d:w,evenOdd:S,box:R,round:z}of n.paths){let C=Xn.get(x);(!C||C.d!==w||C.round!==(z===!0))&&Xn.set(x,{d:w,box:R,path:new Path2D(w),rule:S?"evenodd":"nonzero",round:z===!0})}let y=s?Nu:n.root,{matrices:v,bounds:M}=Vu(n,y),g=d?e.volume:null;if(d){let x=(A=d.margin)!=null?A:0;M.x0-=x,M.y0-=x,M.x1+=x,M.y1+=x}let E=Xu(e.layout===f?e.fit:null,M,e.cap);if(e.layout===f&&E===e.fit)c.setTransform(1,0,0,1,0,0),c.clearRect(0,0,l.width,l.height);else{e.layout=f,e.fit=E,e.left=Math.floor(E.x*m),e.top=Math.floor(E.y*m);let x=Math.ceil(E.size*m)+1;l.width=l.height=x;let w=e.left/u,S=e.top/u;l.style.left=`${w}px`,l.style.top=`${S}px`,l.style.width=l.style.height=`${x/u}px`,l.style.transformOrigin=`${-w}px ${-S}px`}let P=d&&g&&p>.001?d.render(g(),h,{color:o,ink:r,eyes:b},m):null,k=!1;c.lineCap="round",c.strokeStyle=r,c.fillStyle=o;for(let x=0;x<n.shapes.length;x++){let w=n.shapes[x],S=v[x];if(c.setTransform(m*S[0],m*S[1],m*S[2],m*S[3],m*S[4]-e.left,m*S[5]-e.top),w.kind==="slice"){let R=Xn.get(w.path);if(Ku(w))(!d||!Ii(d,c,R,m,o,w.path.includes(`-${ir}`)))&&c.fill(R.path,R.rule);else if(!P)c.fill(R.path,R.rule);else if(!k){k=!0;let[z,C,T,F,L,$]=y;c.setTransform(m*z,m*C,m*T,m*F,m*L-e.left,m*$-e.top);let O=P.radius*p;c.drawImage(P.canvas,P.x,P.y,P.size,P.size,P.cx-O,P.cy-O,2*O,2*O)}}else if(w.kind==="eye"){if(P)continue;c.fillStyle=r,Co(c,w.mark),c.fillStyle=o}else if(w.kind==="emote"){if(w.body&&d)continue;c.fillStyle=w.body?o:w.ink?r:w.fill,c.fill(w.body?new Path2D(w.d):Zu(w.d)),c.fillStyle=o}else{let R=w.gradient,z=c.createLinearGradient(R.x1,R.y1,R.x2,R.y2),C=R.stops;if(C.length===3)z.addColorStop(0,C[0]),z.addColorStop(.5,C[1]),z.addColorStop(1,C[2]);else for(let F=0;F<C.length;F++)z.addColorStop(F/(C.length-1),C[F]);c.fillStyle=z;let T=fi(w);if(T&&T.length>0){c.beginPath(),c.moveTo(T[0][0],T[0][1]);for(let F=1;F<T.length;F++)c.lineTo(T[F][0],T[F][1]);c.closePath(),c.fill()}else c.fill(new Path2D(w.d));c.fillStyle=o}}if(s&&p>.001){let x=35,w=35,S=12;if(e.volume){let R=e.volume();x=(R.bounds.maxX-R.bounds.minX)/2,w=(R.bounds.maxY-R.bounds.minY)/2,S=0;for(let z=0;z<R.parts.length;z++)R.parts[z].depth/2>S&&(S=R.parts[z].depth/2)}e.painted={material:d,epoch:Oo,fill:o,ink:r,layout:f,bodyScale:p,eyesKey:i,view:h,rx:x,ry:w,rz:S},Bt.delete(e),nt.delete(e),Yo(e,qr(n.root,t))}}function Ni(e,n,t,o=n.color,r=n.ink,a="flat"){Bi(e,n,t,o,r,a,!1,"")}function Vi(e,n,t,o,r,a="flat",s=-1){let i=Hu(n.eyes);if(!e.ctx||t<=0)return{eyesKey:i,reused:!1,deferred:!1};let l=_n(a),c=window.devicePixelRatio||1,u=`${t}|${c}`;if(!n.hasOverlay){let m=e.painted;if(m&&m.material===l&&(l===null||m.epoch===Oo)&&m.fill===o&&m.ink===r&&m.layout===u&&Math.abs(m.bodyScale-1)<1e-4&&m.eyesKey===i){let f=qu(n.view,m.view,m.rx,m.ry,m.rz)*(t/100);if(f<Uu)return Bt.delete(e),nt.delete(e),Yo(e,qr(n.root,t)),{eyesKey:i,reused:!0,deferred:!1};if(l&&s>=0&&f<Gu){if(Yi!==s){for(let h of nt)Bt.delete(h);Yi=s,Gr=0,nt.clear();for(let h of Bt){if(nt.size>=_i)break;nt.add(h)}}let d=_i-Gr;if(d<=0||!nt.has(e)&&d<=nt.size)return Bt.add(e),Yo(e,qr(n.root,t)),{eyesKey:i,reused:!0,deferred:!0};Gr++,Bt.delete(e),nt.delete(e)}}}return Bi(e,n.buildFrame(),t,o,r,a,!n.hasOverlay,i),{eyesKey:i,reused:!1,deferred:!1}}var Ui=0,Bn=null;function Qu(){let e=a=>zo({x:a.clientX,y:a.clientY}),n=()=>zo(null),t=a=>!a.relatedTarget&&n(),o=a=>a.pointerType!=="mouse"&&n(),r=()=>document.hidden&&n();return window.addEventListener("pointermove",e,{passive:!0}),window.addEventListener("pointerdown",e,{passive:!0}),window.addEventListener("pointerout",t),window.addEventListener("pointerup",o),window.addEventListener("pointercancel",o),window.addEventListener("blur",n),document.addEventListener("visibilitychange",r),()=>{window.removeEventListener("pointermove",e),window.removeEventListener("pointerdown",e),window.removeEventListener("pointerout",t),window.removeEventListener("pointerup",o),window.removeEventListener("pointercancel",o),window.removeEventListener("blur",n),document.removeEventListener("visibilitychange",r),zo(null)}}function Gi(){if(typeof window=="undefined")return()=>{};Ui++===0&&(Bn=Qu());let e=!1;return()=>{e||(e=!0,--Ui===0&&(Bn==null||Bn(),Bn=null))}}var Ju="(prefers-reduced-motion: reduce)",mn;function em(){return mn===void 0&&(mn=typeof matchMedia=="undefined"?null:matchMedia(Ju),mn==null||mn.addEventListener("change",kt)),mn}function qi(){var e,n;return(n=(e=em())==null?void 0:e.matches)!=null?n:!1}function tm(e,n,t){var a;e.innerHTML=wi(n,{depth:t});let o=s=>e.querySelector(s),r={z:o('[data-stack="z"]'),x:o('[data-stack="x"]')};return{key:(a=o("[data-avatar-scene]").dataset.avatarScene)!=null?a:"",geometry:Zr(n),motion:o("[data-motion]"),view:o("[data-view]"),stacks:r,slices:{z:[...r.z.children],x:[...r.x.children]},eyes:[0,1].map(s=>{let i=o(`[data-eye="${s}"]`),l=i.querySelector("[data-morph]");return{root:i,pill:i.querySelector("i"),arc:i.querySelector("svg"),morph:l,path:l.querySelector("path")}}),fx:{back:o('[data-fx="back"]'),front:o('[data-fx="front"]')},last:{}}}function je(e,n,t,o,r){e.last[n]!==r&&(e.last[n]=r,t.style[o]=r)}function nm(e,n){je(e,"motion",e.motion,"transform",n.motion),je(e,"view",e.view,"transform",n.view),je(e,"body",e.view,"display",n.body>0?"block":"none");for(let o of["back","front"])e.last[o]!==n[o]&&(e.last[o]=n[o],e.fx[o].innerHTML=n[o]);je(e,"z",e.stacks.z,"display",n.stack==="z"?"block":"none"),je(e,"x",e.stacks.x,"display",n.stack==="x"?"block":"none");let t=e.slices[n.stack];n.slices.forEach((o,r)=>t[r]&&je(e,`${n.stack}${r}`,t[r],"display",o?"block":"none")),n.eyes.forEach((o,r)=>{let a=e.eyes[r];je(e,`e${r}`,a.root,"transform",o.transform),je(e,`v${r}`,a.root,"visibility",o.visible?"visible":"hidden"),je(e,`p${r}`,a.pill,"transform",o.pill),je(e,`ph${r}`,a.pill,"display",o.happy||o.d?"none":"block"),je(e,`a${r}`,a.arc,"display",o.happy&&!o.d?"block":"none"),je(e,`m${r}`,a.morph,"display",o.d?"block":"none"),o.d&&e.last[`d${r}`]!==o.d&&(e.last[`d${r}`]=o.d,a.path.setAttribute("d",o.d))})}var om=/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i,fn=e=>e===void 0||om.test(e),ji=new WeakMap;function Zr(e){var t;let n=ji.get(e);return n===void 0&&(n=JSON.stringify([e==null?void 0:e.id,e==null?void 0:e.name,(t=e==null?void 0:e.body)==null?void 0:t.path,e==null?void 0:e.eyes]),ji.set(e,n)),n}function rm(e){var r;let{x:n,y:t}=(r=e.eyes)!=null?r:{},o=a=>typeof a=="number"&&Number.isFinite(a)?Math.min(1,Math.max(0,a/100)):.5;return{x:o(n),y:o(t)}}var am=128,sm=30,im=60,lm=100,Hi=-1;function Kr(e,n){let t={...n},o=Ya(),r=null,a=null,s=null,i="",l=!1,c=!0,u=null,m=e.clientWidth,f=typeof ResizeObserver=="undefined"?null:new ResizeObserver(([w])=>{let S=w.contentRect.width;S!==m&&(m=S,c=!0,x.request())}),d=!0,h=typeof IntersectionObserver=="undefined"?null:new IntersectionObserver(w=>{let S=w[w.length-1].isIntersecting;S!==d&&(d=S,!d&&s&&Bo(s),d&&x.request())},{rootMargin:`${lm}px`});getComputedStyle(e).position==="static"&&(e.style.position="relative");let p=()=>{var R,z,C,T,F;e.style.color=(R=t.color)!=null?R:So,e.style.setProperty("--avatar-ink",(z=t.eyeColor)!=null?z:ko),t.label===""?(e.removeAttribute("role"),e.removeAttribute("aria-label"),e.setAttribute("aria-hidden","true")):(e.setAttribute("role","img"),e.setAttribute("aria-label",(F=(T=t.label)!=null?T:(C=t.definition)==null?void 0:C.name)!=null?F:"Avatar"),e.removeAttribute("aria-hidden"));let S=!!t.followPointer&&!t.still;S&&!u?u=Gi():!S&&u&&(u(),u=null)},b=()=>{s&&Wr(s),e.textContent="",a=null,s=null,i=""},y=()=>_n(t.material)!==null&&t.renderer!=="scene"&&jr(),v="",M=!1,g=-1,E=w=>{(a||i)&&b();let S=`${Zr(w.definition)}|${w.depth}`;return(!s||s.key!==S||!e.contains(s.canvas))&&(s&&Wr(s),s=Xi(e,S,w.definition,w.depth)),s},P=(w,S,R)=>{let z=fn(w.color)&&fn(w.eyeColor)?null:getComputedStyle(e);return{fill:z&&!fn(w.color)&&z.color||S,ink:z&&!fn(w.eyeColor)&&z.getPropertyValue("--avatar-ink").trim()||R}},k=(w,S)=>{let R=hi(w.definition,{...S,color:w.color,eyeColor:w.eyeColor}),z=E(w),{fill:C,ink:T}=P(w,R.color,R.ink);Ni(z,R,m,C,T,w.material),g=Hr()},A=(w,S)=>{var F;let R=t,z=R.reducedMotion==="system"||R.reducedMotion===void 0?qi():R.reducedMotion,C=performance.now(),T=Tt({state:R.state,mood:R.mood,motion:R.mood});try{if(R.still){let U={color:R.color,eyeColor:R.eyeColor,depth:R.depth,state:T.state,mood:T.mood,view:R.view,gaze:(F=R.lookAt)!=null?F:void 0,reducedMotion:!0};if(y())return m>0&&k(R,{...U,size:m}),l=!1,!1;(a||s)&&b();let _=gi(R.definition,U);return _!==i&&(e.innerHTML=_,i=_),l=!1,!1}i&&b();let L=R.lookAt?R.lookAt:R.followPointer&&S&&r&&r.width>0?sa(S,r,rm(R.definition)):null,$=o.step({now:C,state:T.state,mood:T.mood,target:L,hold:R.holdGaze,reducedMotion:z}),O={depth:R.depth,state:T.state,mood:T.mood,stateAge:$.stateAge,motionBlend:$.motionBlend,size:m||void 0,time:w,gaze:$.gaze,view:R.view,reducedMotion:z},j=!$.moving&&T.mood!=="happy"&&(T.state==="idle"||T.state==="waiting"||T.state==="done");if(R.renderer!=="scene"&&jr()){let U=E(R),_=di(R.definition,{...O,color:R.color,eyeColor:R.eyeColor}),{fill:W,ink:ce}=P(R,_.color,_.ink),{eyesKey:ee,deferred:ie}=Vi(U,_,m,W,ce,R.material,d?w:-1);return M=!ie&&j&&!_.hasOverlay&&ee===v,v=ee,l=!1,!z||$.moving||ie}s&&b();let V=ki(R.definition,{...O,color:R.color});return(!a||a.key!==V.scene||a.geometry!==Zr(R.definition)||!e.contains(a.view))&&(a=tm(e,R.definition,R.depth)),nm(a,V),M=j&&V.back===""&&V.front==="",l=!1,!z||$.moving}catch(L){return l||(b(),console.error("moodbots: render failed",L),l=!0),!1}};p();let x=zi({measure:()=>{r=Li()&&d&&t.followPointer&&!t.still&&!t.holdGaze&&!t.lookAt?e.getBoundingClientRect():null},draw:(w,S)=>{let R=!!t.still&&m>0&&y()&&g!==Hr();if((t.still||!d)&&!c&&!R)return!1;if(t.still&&m>0&&y()){if(Hi===w)return!0;Hi=w}c=!1,M=!1;let z=A(w,S);return!d||!z?!1:m>0&&m<am||M?1/sm:Ti()?1/im:!0}},()=>t.still||!d?!0:!l&&!(t.followPointer&&!t.holdGaze&&!t.lookAt)&&fn(t.color)&&fn(t.eyeColor)&&typeof t.state!="object");return f==null||f.observe(e),h==null||h.observe(e),{update(w){t={...t,...w},p(),c=!0,x.request()},destroy(){x.unsubscribe(),f==null||f.disconnect(),h==null||h.disconnect(),u==null||u(),u=null,b()}}}function dn(e){return"radius"in e?e.radius:Math.max(.5,...e.parts.map(n=>n.depth/2))}var hn=96,Jr=2.4,Nn=new Map;function Wi(e,n){let t=n/2;return e<=t?e:n-t*Math.exp((t-e)/t)}function Qr(e,n,t){let o=Math.max(0,Math.min(1,(t-e)/(n-e)));return o*o*(3-2*o)}function Zi(e){let n=e[0]<<16|e[1]<<8|e[2],t=Nn.get(n);if(t)return t;let[o,r,a]=pt(e),s=(1-Qr(22,32,Math.abs(a-90)))*Qr(.025,.085,r)*Qr(.54,.75,o),i=Math.max(...e),l=e.map(b=>i?b/i:1),c=Math.min(...l),u=l.map(b=>255*(b+(1-b)*(.16+.84*(b-c)))),[m]=pt(u),f=Math.max(.16,Math.min(o,m-.025)),d=r*Math.min(1,f/Math.max(.001,o)),h=m-f,p=new Uint8Array(hn*4);for(let b=0;b<hn;b++){let y=(b+.5)*Jr/hn,v=.82*(Math.cbrt(y)-1),M=v<0?f-Wi(-v,f):f+Wi(v,h),[g,E,P]=it(M,d*Math.min(1,M/f),a);p.set([Math.round(g),Math.round(E),Math.round(P),Math.round(255*s)],b*4)}return Nn.size>=64&&Nn.delete(Nn.keys().next().value),Nn.set(n,p),p}var Le=96,Ye=3.8;function Vn(e,n){return .8-.175*Math.max(0,Math.min(1,n/e-1))}function Ki(e){let{x:n,y:t,w:o,h:r}=Lo(e);return{cx:n+o/2,cy:t+r/2,w:o,h:r,span:Math.max(o,r)+2*Ye}}var No=new Map;function Un(e){if(e.shape==="pill")return Ki(e);let n=Gn(e),t=No.get(n);return t||(t=Ki(e),No.size>=16&&No.clear(),No.set(n,t)),t}function Gn(e){return e.shape==="pill"?`${e.width}|${e.height}|${e.radius}`:e.shape==="arc"?`${e.strokeWidth}|${e.d}`:e.d}function Vo(e,n){let t=Le,{cx:o,cy:r,span:a,w:s,h:i}=Un(n),l=t/a,c=Vn(s,i);e.resetTransform(),e.clearRect(0,0,t,t),e.setTransform(l,0,0,l,t/2-o*l,t/2-r*l),e.lineCap="round",e.fillStyle=e.strokeStyle="#fff",e.translate(o,r),e.scale(1,c),e.translate(-o,-r),Co(e,n);let u=e.getImageData(0,0,t,t).data,m=new Uint8Array(t*t),f=Math.min(1,s/i);for(let p=0;p<t;p++){let b=Math.min(.9999,Math.abs((p+.5-t/2)/(l*i*c/2))),y=Math.max(0,(b-1+f)/f),v=Math.sqrt(1-y*y),M=Math.pow(1-Math.pow(b,2.2),1/2.2),g=i>s?Math.min(1,M/v):1,E=.04*Math.max(0,1-f)*(p+.5-t/2);for(let P=0;P<t;P++){let k=(P+.5-t/2-E)/g+t/2-.5,A=Math.floor(k);if(A<0||A+1>=t)continue;let x=4*(p*t+A)+3;m[p*t+P]=Math.round(u[x]+(u[x+4]-u[x])*(k-A))}}let d=new Float32Array(t*t).fill(t);for(let p=t+1;p<d.length-t-1;p++){let b=m[p]/255,y=b>=.5;(b>0&&b<1||m[p-1]>=128!==y||m[p+1]>=128!==y||m[p-t]>=128!==y||m[p+t]>=128!==y)&&(d[p]=Math.abs(b-.5))}for(let p of[1,-1])for(let b=1;b<t-1;b++)for(let y=1;y<t-1;y++){let v=p===1?b*t+y:(t-1-b)*t+t-1-y,M=v-t*p;d[v]=Math.min(d[v],d[v-p]+1,d[M]+1,d[M-1]+Math.SQRT2,d[M+1]+Math.SQRT2)}let h=new Uint8Array(d.length);for(let p=0;p<h.length;p++){let b=(m[p]>=128?-1:1)*d[p]/l;h[p]=Math.round(255*Math.max(0,Math.min(1,.5+b/(2*Ye))))}return h}var Qi=e=>"radius"in e,re=1.05,pn=3*re,ot=8;function Ji(e,n){let t=0;for(let o=0;o<n;o++)t+=Math.ceil((e-o)/ot);return t}var cm=3.3,um=2;function mm(e){let n=e.bounds,t=dn(e),o=Math.ceil((n.maxX-n.minX+2*pn)/re)+1,r=Math.ceil((n.maxY-n.minY+2*pn)/re)+1,a=Math.ceil((2*t+2*pn)/re)+1;return{x0:n.minX-pn,y0:n.minY-pn,z0:-t-pn,nx:o,ny:r,nz:a,field:new Float32Array(o*r*a).fill(-1e3)}}function fm(e,{bounds:n,radius:t}){let o=n.maxY-t;for(let r=0;r<e.ny;r++){let a=Math.max(0,Math.abs(e.y0+r*re)-o);for(let s=0;s<e.nx;s++){let i=(e.x0+s*re)**2+a**2;for(let l=0;l<e.nz;l++)e.field[s+r*e.nx+l*e.nx*e.ny]=t-Math.sqrt(i+(e.z0+l*re)**2)}}}function dm(e,n){let{field:t,nx:o}=e,r=o*e.ny,a=n.kind==="inflate"&&n.rxy>0&&n.rz>0,s=new Je(n.polys,n.bounds).distances({x0:e.x0,y0:e.y0,step:re,nx:o,ny:e.ny}),i=Te(n.polys),l=Float64Array.from({length:e.nz},(m,f)=>Math.abs(e.z0+f*re)),c=a?l.map(m=>Math.max(0,(m-n.depth/2+n.rz)/n.rz)):null,u=Math.min(n.rxy,n.rz);for(let m=0;m<e.ny;m++){let f=e.y0+m*re;for(let d=0;d<o;d++){let h=e.x0+d*re,p=i.winding(h,f)!==0,b=p?s[d+m*o]:-s[d+m*o],y=n.kind==="inflate"||!p?0:n.height(h,f),v=a?Math.max(0,(n.rxy-b)/n.rxy):0;for(let M=0;M<e.nz;M++){let g;if(c){let P=c[M];g=(1-(v===0?P:P===0?v:Math.hypot(v,P)))*u}else g=Math.min(b,Math.max(.55,y)-l[M]);let E=d+m*o+M*r;g>t[E]&&(t[E]=g)}}}}function hm(e){let{field:n,nx:t,ny:o,nz:r}=e,a=t*o,s=[0,1,t,t+1,a,a+1,a+t,a+t+1],i=[1,t,a],l=new Int32Array(n.length).fill(-1),c=[],u=[],m=[];for(let f=1;f<r-2;f++)for(let d=1;d<o-2;d++)for(let h=1;h<t-2;h++){let p=h+d*t+f*a,b=n[p]>0,y=!1;for(let S=1;S<8&&!y;S++)y=n[p+s[S]]>0!==b;if(!y)continue;let v=0,M=0,g=0,E=0,P=0,k=0,A=0;for(let S=0;S<8;S++){let R=p+s[S];for(let z=0;z<3;z++){if(S&1<<z)continue;let C=R+i[z];if(n[R]>0==n[C]>0)continue;let T=n[R]/(n[R]-n[C]);v+=(S&1)+(z===0?T:0),M+=(S>>1&1)+(z===1?T:0),g+=(S>>2&1)+(z===2?T:0),P+=(n[R-1]-n[R+1])*(1-T)+(n[C-1]-n[C+1])*T,k+=(n[R-t]-n[R+t])*(1-T)+(n[C-t]-n[C+t])*T,A+=(n[R-a]-n[R+a])*(1-T)+(n[C-a]-n[C+a])*T,E++}}let x=Math.hypot(P,k,A)||1,w=c.length/6;l[p]=w,c.push(e.x0+(h+v/E)*re,e.y0+(d+M/E)*re,e.z0+(f+g/E)*re,P/x,k/x,A/x);for(let S=0;S<3;S++){if(n[p+i[S]]>0===b)continue;let R=i[(S+1)%3],z=i[(S+2)%3],C=l[p-R],T=l[p-R-z],F=l[p-z];Math.min(C,T,F)<0||(b||m.push(u.length,u.length+3),u.push(w,C,T,w,T,F))}}return{vertices:c,indices:u,turned:m}}function pm(e,n){for(let t of n){let o=e[t+1];e[t+1]=e[t+2],e[t+2]=o}}function ea(e,n,t,o){let r=Math.min(e.nx-1.001,Math.max(0,(n-e.x0)/re)),a=Math.min(e.ny-1.001,Math.max(0,(t-e.y0)/re)),s=Math.min(e.nz-1.001,Math.max(0,(o-e.z0)/re)),i=Math.floor(r),l=Math.floor(a),c=Math.floor(s),u=r-i,m=a-l,f=s-c,d=e.field,h=e.nx*e.ny,p=i+l*e.nx+c*h,b=d[p]*(1-u)+d[p+1]*u,y=d[p+e.nx]*(1-u)+d[p+e.nx+1]*u,v=d[p+h]*(1-u)+d[p+h+1]*u,M=d[p+h+e.nx]*(1-u)+d[p+h+e.nx+1]*u;return(b*(1-m)+y*m)*(1-f)+(v*(1-m)+M*m)*f}function ym(e,n,t,o){let r=n.length/6,a=Math.ceil(e.nx*re/o)+1,s=Math.ceil(e.ny*re/o)+1,i=new Int32Array(r),l=new Map,c=[];for(let p=0;p<r;p++){let b=6*p,y=n[b+3],v=n[b+4],M=n[b+5],g=Math.abs(y),E=Math.abs(v),P=Math.abs(M),k=g>=E&&g>=P?y>0?0:1:E>=P?v>0?2:3:M>0?4:5,x=(Math.floor((n[b]-e.x0)/o)+a*(Math.floor((n[b+1]-e.y0)/o)+s*Math.floor((n[b+2]-e.z0)/o)))*6+k,w=l.get(x);w===void 0&&(w=c.length/7,l.set(x,w),c.push(0,0,0,0,0,0,0)),i[p]=w;for(let S=0;S<6;S++)c[7*w+S]+=n[b+S];c[7*w+6]++}let u=c.length/7,m=re/2,f=[];for(let p=0;p<u;p++){let b=c[7*p+6],y=c[7*p]/b,v=c[7*p+1]/b,M=c[7*p+2]/b,g=c[7*p+3],E=c[7*p+4],P=c[7*p+5],k=Math.hypot(g,E,P)||1;g/=k,E/=k,P/=k;for(let A=0;A<2;A++){let x=(ea(e,y-g*m,v-E*m,M-P*m)-ea(e,y+g*m,v+E*m,M+P*m))/re;if(x<.3)break;let w=Math.max(-o/2,Math.min(o/2,ea(e,y,v,M)/x));y+=g*w,v+=E*w,M+=P*w}f.push(y,v,M,g,E,P)}let d=new Set,h=[];for(let p=0;p<t.length;p+=3){let b=i[t[p]],y=i[t[p+1]],v=i[t[p+2]];if(b===y||y===v||b===v)continue;let M=Math.min(b,y,v),g=Math.max(b,y,v),E=(M*u+(b+y+v-M-g))*u+g;d.has(E)||(d.add(E),h.push(b,y,v))}return{vertices:f,indices:h}}function bm(e){return()=>(e=Math.imul(e,1664525)+1013904223>>>0)/4294967296}function xm(e,n){let t=bm(51821),o=256,r=ot*o,a=[],s=0;for(let c=0;c<n.length;c+=3){let u=n[c]*6,m=n[c+1]*6,f=n[c+2]*6,d=e[m]-e[u],h=e[m+1]-e[u+1],p=e[m+2]-e[u+2],b=e[f]-e[u],y=e[f+1]-e[u+1],v=e[f+2]-e[u+2],M=.5*Math.hypot(h*v-p*y,p*b-d*v,d*y-h*b),g=Math.floor(M*cm+t());for(let E=0;E<g;E++){let P=Math.sqrt(t()),k=P*t(),A=s++%r;A===0&&a.push(new Float32Array(r*8));let x=a[a.length-1],w=(A%ot*o+Math.floor(A/ot))*8;for(let S=0;S<6;S++)x[w+S]=(1-P)*e[u+S]+(P-k)*e[m+S]+k*e[f+S];x[w+6]=t(),x[w+7]=t()}}let i=new Float32Array(s*8),l=0;for(let c=0;c<ot;c++){let u=c*o*8;for(let m=0;m<a.length;m++){let f=Math.min(o,Math.ceil((s-m*r-c)/ot));i.set(a[m].subarray(u,u+f*8),l),l+=f*8}}return i}function vm(e,n,t,o){let r=Ye+2*o,a=t.eyeScale*(ut*(de.halfWidth+de.stroke/2)+$t)+r,s=t.eyeScale*(bt/2+Dt)+r,i=[],l=new Map,c=(m,f)=>{let d=Math.min(m,f)*67108864+Math.max(m,f),h=l.get(d);if(h===void 0){h=e.length/6;for(let p=0;p<6;p++)e.push((e[6*m+p]+e[6*f+p])/2);l.set(d,h)}return h},u=(m,f,d,h)=>{if(h===0){i.push(m,f,d);return}let p=c(m,f),b=c(f,d),y=c(d,m);u(m,p,y,h-1),u(p,f,b,h-1),u(y,b,d,h-1),u(p,b,y,h-1)};for(let m=0;m<n.length;m+=3){let f=n[m],d=e[6*f],h=e[6*f+1],b=e[6*f+2]>=-2*re&&t.eyePlanes.some(y=>Math.abs(y.x-d)<=a&&Math.abs(y.y-h)<=s);u(f,n[m+1],n[m+2],b?um:0)}return i}function ta(e,n={}){var m;let t=Math.max(re,(m=n.cell)!=null?m:re),o=mm(e);if(Qi(e))fm(o,e);else for(let f of e.parts)dm(o,f);let r=hm(o),a=n.roots===!1?new Float32Array(0):xm(r.vertices,r.indices);pm(r.indices,r.turned);let{vertices:s,indices:i}=t>re?ym(o,r.vertices,r.indices,t):r,l={start:0,count:i.length};if(Qi(e)||n.sockets===!1)return{vertices:new Float32Array(s),indices:new Uint32Array(i),coarse:l,fine:l,roots:a};let c=vm(s,i,e,t),u=new Uint32Array(i.length+c.length);return u.set(i),u.set(c,i.length),{vertices:new Float32Array(s),indices:u,coarse:l,fine:{start:i.length,count:c.length},roots:a}}var Nt={body:0,shell:1,strand:2},na=e=>Number.isInteger(e)?`${e}.`:`${e}`,el=`const int BODY = ${Nt.body}, SHELL = ${Nt.shell}, STRAND = ${Nt.strand};`,tl=`
uniform highp sampler2D eyeField;
uniform vec4 eyeRegion[2]; // face-plane center, square span, maximum host depth
uniform vec2 eyeSize[2];
const float FAR = ${na(Ye)};

float socketDistance(vec3 p, vec3 normal, out vec2 uv, out vec3 local) {
  uv = vec2(0.);
  local = vec3(0.);
  if (normal.z < .03 || p.z < -.05) return FAR;
  for (int i = 0; i < 2; i++) {
    vec4 e = eyeRegion[i];
    vec2 delta = p.xy - e.xy;
    if (e.z > 0. && p.z <= e.w && max(abs(delta.x), abs(delta.y)) < e.z * .49) {
      vec2 coords = delta / e.z;
      vec2 sampleUV = (coords + .5 + vec2(float(i), 0.)) * vec2(.5, 1.);
      float d = (textureLod(eyeField, sampleUV, 0.).r - .5) * ${na(2*Ye)};
      if (d >= 3.77) continue;
      uv = sampleUV;
      local.xy = 2. * delta / max(eyeSize[i], vec2(.01));
      // As lids close, the pressed lip narrows with the expression.
      local.z = smoothstep(.35, 1.5, eyeSize[i].y / max(.01, eyeSize[i].x));
      return d * mix(1.5, 1., local.z);
    }
  }
  return FAR;
}`,nl=`#version 300 es
precision highp float;
precision highp int;
layout(location = 0) in vec3 position;
layout(location = 1) in vec3 normal;
layout(location = 2) in vec2 seed;
uniform mat3 view;
uniform vec3 pivot, extent;
uniform float radius, shell;
uniform float strandWidth; // 1 at full detail; wider where fewer strands are drawn
uniform int pass;
out vec3 P, N, V, pilePosition, lean;
out float tip, variation, across, pocketDepth;
${el}
${tl}

void main() {
  vec3 n = normalize(normal), p = position;
  vec3 rounded = (position - pivot) / extent;
  // Broadly bend the lighting normals across flat front faces of inflated paths.
  vec3 shadingNormal = normalize(n + .78 * rounded);
  pilePosition = position;
  // Sweep across the visible surface. A downwards bias keeps the front from parting at a point.
  // Project without normalizing, so foreshortened locks get shorter continuously at a grazing angle.
  float wave = .21 * sin(dot(position, vec3(.11, .045, .08))) + .14 * sin(.13 * position.y - .07 * position.z);
  float angle = .22 + .94 * (view * shadingNormal).x + wave;
  vec3 sweep = transpose(view) * vec3(sin(angle), cos(angle), .18);
  lean = sweep - n * dot(n, sweep);

  vec2 uv;
  vec3 local;
  float d = socketDistance(position, n, uv, local);
  float seat = min(1.55, max(0., position.z) * .40);
  // The rounded cap sits below the packed pile at the mouth of the socket. At grazing angles the
  // near lip progressively hides the bead.
  float dome = sqrt(max(0., 1. - dot(local.xy, local.xy)));
  float cap = mix(smoothstep(0., 1.3, -d), dome, local.z) * smoothstep(-.15, .38, -d);
  float floorDepth = 1. - smoothstep(-.15, 1.65, d);
  p.z += seat * (.56 * cap - .98 * floorDepth);
  // Compressed fibers lie along the lip. The packed undercoat fills most of their height here, so
  // the opening has a continuous, softly fuzzy edge.
  float loft = mix(.07, 1., smoothstep(.75, 3.7, d));
  float lip = smoothstep(-.10, 1., d) * (1. - smoothstep(1., 2.85, d));
  if (pass == BODY) p.z += seat * .15 * lip;
  pilePosition.z = p.z;

  tip = 0.;
  variation = .5;
  across = 0.;
  if (pass == SHELL) {
    p += n * shell * 1.10 * loft;
    p += lean * (1.05 * shell * loft);
  }
  if (pass == STRAND) {
    // Four cross-sections make a bent, tapered strand. Roots are fixed in model space.
    tip = float(gl_VertexID / 2) / 3.;
    across = float(gl_VertexID % 2) * 2. - 1.;
    vec3 tangent = normalize(cross(n, abs(n.y) < .93 ? vec3(0, 1, 0) : vec3(1, 0, 0)));
    vec3 bitangent = cross(n, tangent);
    float flow = 2.3 * sin(.24 * p.x + .13 * p.z + sin(.22 * p.y)) + 1.3 * sin(.32 * p.y - .15 * p.x);
    float angle = flow + (seed.x - .5) * 2.6;
    vec3 comb = lean + .24 * (tangent * cos(angle) + bitangent * sin(angle));
    if (d < 3.5) {
      // Around a socket the strands lie along its edge.
      vec2 radial = normalize(local.xy * vec2(1.7, 1.) + vec2(.001));
      vec2 alongEdge = vec2(-radial.y, radial.x);
      comb.xy = mix(comb.xy, alongEdge * (dot(comb.xy, alongEdge) < 0. ? -1. : 1.), .88 * (1. - smoothstep(.4, 3.5, d)));
    }
    vec3 bend = cross(n, comb);
    float len = mix(1.6, 3.8, seed.y) * loft;
    vec3 direction = n * (.30 + .18 * tip) + comb * (.93 - .12 * tip) + bend * (seed.x - .5) * .45 * tip;
    pilePosition += comb * (.7 * len * tip);
    p += n * .52 * loft;
    float width = (.073 + .11 * seed.y) * strandWidth;
    p += .065 * n + len * tip * direction;
    vec3 screenDir = view * (direction + .06 * comb);
    vec2 widthDir = normalize(vec2(-screenDir.y, screenDir.x) + vec2(.0001, 0));
    p += transpose(view) * vec3(widthDir * across * width * (1. - .94 * tip), 0);
    shadingNormal = normalize(shadingNormal + .19 * comb);
    variation = seed.x;
  }

  vec3 projected = view * (p - pivot);
  pocketDepth = dot(position - p, n) / max(.01, seat);
  // Test displaced shells and strand tips in the socket's model-space footprint. Their visibility
  // against the bead follows actual depth.
  P = vec3(p.xy, position.z);
  N = view * shadingNormal;
  V = normal;
  gl_Position = vec4(projected.x, -projected.y, -projected.z, radius) / radius;
}`,ol=e=>`#version 300 es
precision highp float;
precision highp int;
uniform sampler2D pile;
uniform sampler2D dyeRamp;
uniform highp sampler3D brushedPile;
uniform vec3 color, ink;
uniform mat3 view;
uniform int pass;
uniform float shell;
in vec3 P, N, V, pilePosition, lean;
in float tip, variation, across, pocketDepth;
out vec4 result;
${el}
${tl}

float fiberMap(vec3 p, vec3 n) {
  vec3 w = pow(abs(n), vec3(5.));
  w /= max(.001, w.x + w.y + w.z);
  return dot(w, vec3(texture(pile, p.zy / 16.).r, texture(pile, p.xz / 16.).r, texture(pile, p.xy / 16.).r));
}

// Sample the same model-space roots at every view: only the direction of the short filter
// changes. The solid coat, the shells and the strands all use this one field.
float brushedHeight() {
  vec3 uvw = pilePosition / 15.;
  vec3 stepUV = lean * .019;
  float locks = 4. * texture(brushedPile, uvw).r;
  ${e?`
  // The same tent as below: the reads at one and two steps, weighing 3 and 2, as one between them.
  locks += 5. * (texture(brushedPile, uvw + 1.4 * stepUV).r + texture(brushedPile, uvw - 1.4 * stepUV).r);
  locks += texture(brushedPile, uvw + 3. * stepUV).r + texture(brushedPile, uvw - 3. * stepUV).r;`:`
  for (int i = 1; i <= 3; i++) {
    vec3 delta = float(i) * stepUV;
    locks += (4. - float(i)) * (texture(brushedPile, uvw + delta).r + texture(brushedPile, uvw - delta).r);
  }`}
  float tuft = texture(brushedPile, uvw * .42).r;
  return clamp(.5 + 1.65 * (locks / 16. - .5) + .16 * (tuft - .5), 0., 1.);
}

void main() {
  vec3 n = normalize(N);
  vec3 light = normalize(vec3(-.52, -.83, .62));
  float diffuse = dot(n, light);
  float wrap = clamp((diffuse + .65) / 1.65, 0., 1.);
  float facingLight = clamp(.66 + .34 * diffuse, 0., 1.);
  float diffuseLevel = .87 + .13 * wrap;
  float sheen = .014 * wrap * wrap;
  float rimExposure = 1.;

  // Pile gives way to the eye.
  vec2 uv;
  vec3 local;
  float d = socketDistance(P, normalize(V), uv, local);
  if (pass == SHELL && d < .1) discard;
  if (pass == STRAND && d < .10 - .08 * variation) discard;

  float height = brushedHeight();
  // Density variation survives rim lighting even when the strongest dye channel is saturated.
  float pileFill = .925 + .075 * smoothstep(.22, .81, height);
  if (pass == STRAND) {
    // MSAA can evaluate a subpixel ribbon outside its edges at the pixel center.
    float edge = min(1., abs(across));
    float glint = smoothstep(.08, .82, tip) * (1. - .32 * edge * edge);
    diffuseLevel *= .935 + .11 * variation + .035 * clamp(tip, 0., 1.);
    sheen += (.012 + .20 * glint) * (.44 + .56 * variation) * facingLight;
  } else {
    float layer = pass == SHELL ? shell : 0.;
    // A shell keeps only the locks that reach its height.
    if (pass == SHELL && height < .21 + .59 * layer) discard;
    // The solid backing is dyed as brightly as the roots. Relief is mostly from the softly lit
    // crests of neighboring locks.
    diffuseLevel *= .895 + .16 * height + .035 * layer;
    sheen += (.012 + .13 * smoothstep(.41, .86, height) + .022 * layer) * facingLight;
    rimExposure = .80 + .34 * layer;
  }

  // A soft light behind the right shoulder grazes the pile. Weighting by view angle confines it
  // to the silhouette as the avatar turns.
  float grazing = 1. - smoothstep(.09, .83, abs(n.z));
  float backlit = smoothstep(-.20, .79, dot(n.xy, vec2(.66, -.75)));

  // Around a socket: a crease where the pile is pressed down, and light on its rolled lip.
  float upper = 0., crease = 0., pileRelief = 0., contact = 0., lipLight = 0.;
  if (d < 3.7) {
    vec2 texel = 1. / vec2(textureSize(eyeField, 0));
    vec2 g = vec2(texture(eyeField, uv + vec2(texel.x, 0)).r - texture(eyeField, uv - vec2(texel.x, 0)).r,
                  texture(eyeField, uv + vec2(0, texel.y)).r - texture(eyeField, uv - vec2(0, texel.y)).r);
    vec2 outward = g / max(length(g), .001);
    upper = dot(outward, normalize(vec2(.96, -.28)));
    float fibers = fiberMap(P, normalize(V));
    // Only material below the mouth picks up the deep socket color. Tips which cover the eye in
    // profile keep the dye of the exposed coat.
    float buried = smoothstep(-.12, .82, pocketDepth);
    crease = (1. - smoothstep(-.12, 1.65 + 1.30 * upper + .6 * (fibers - .5), d)) * mix(.24, 1., buried);
    if (pass == STRAND) {
      // The rolled lip reveals brighter tips above a darker, compressed undercoat.
      pileRelief = ((tip - .46) * .16 + (fibers - .48) * .11) * (1. - smoothstep(1.5, 3.65, d));
    }
    contact = (1. - smoothstep(-.04, .38, d)) * mix(.35, 1., buried);
    float lip = smoothstep(.03, .49, d) * (1. - smoothstep(1.10, 3.65, d));
    float gathered = clamp(.22 - .52 * outward.x + 1.14 * outward.y, 0., 1.22);
    float tipLight = .14 + .22 * fibers;
    lipLight = tipLight * gathered * lip * mix(.40, 1., local.z);
  }
  float occlusion = crease * (.76 + .18 * upper);
  float fiberLight = (sheen + .46 * grazing * backlit * rimExposure) * (1. - crease) + lipLight;
  diffuseLevel = (diffuseLevel * (1. - .48 * occlusion) + pileRelief) * (1. - (.36 + .04 * upper) * contact);

  // Light falling on the body reveals its curvature. Light caught by raised fibers can carry on
  // above the nominal exposure of the dye.
  float backing = diffuseLevel * pileFill;
  float exposure = backing * backing * (.72 + .39 * wrap) + 1.45 * fiberLight * pileFill;
  vec4 ramp = texture(dyeRamp, vec2(exposure / ${na(Jr)}, .5));
  vec3 base = ramp.rgb;
  if (ramp.a > 0.) {
    // On yellow, the dyed roots and the light scattered by the tips can have the same lightness
    // and still differ in color.
    float value = max(color.r, max(color.g, color.b));
    vec3 dye = color / max(value, .001);
    float weakest = min(dye.r, min(dye.g, dye.b));
    vec3 scatter = (1. - dye) * (.09 + .91 * (dye - weakest)) * clamp(1.85 * fiberLight, 0., 1.);
    float brightness = clamp(value * diffuseLevel + (.35 + .65 * value) * fiberLight, 0., 1.);
    base = mix(base, (dye + scatter) * brightness * pileFill, ramp.a);
  }

  if (pass == BODY && d < 3.7) {
    // The eye: a glossy bead in the socket.
    vec2 curve = local.xy * .94;
    vec3 dome = normalize(vec3(curve, sqrt(max(.02, 1. - dot(curve, curve)))));
    vec3 beadNormal = normalize(view * dome);
    // The high strip reflects mostly the light source. The softer side fill picks up more of the
    // nearby coat as the bead turns.
    vec2 key = beadNormal.xy - vec2(.59, -.865);
    key = vec2(key.x - .76 * key.y, key.y) / vec2(.55, .70);
    vec2 fill = beadNormal.xy - vec2(.61, -.195);
    fill = vec2(fill.x - .37 * fill.y, fill.y) / vec2(.47, 1.01);
    float stripLight = .38 * exp(-dot(key, key));
    float sideLight = .13 * exp(-dot(fill, fill));
    float coatBounce = .003 + .018 * pow(1. - clamp(beadNormal.z, 0., 1.), 1.6);
    float inkValue = max(ink.r, max(ink.g, ink.b));
    vec3 bead = ink * sqrt(inkValue) * (.40 + .24 * beadNormal.z + .24 * inkValue) + color * coatBounce;
    vec3 reflection = mix(vec3(1.), color, .28) * stripLight + mix(vec3(1.), color, .72) * sideLight;
    bead += reflection * smoothstep(-.12, .55, -d);
    float aa = max(.15, fwidth(d));
    base = mix(bead, base, smoothstep(-aa * .5, aa * .5, d));
  }
  result = vec4(base, 1.);
}`;var gm=5,rl=2.56,Mm=1024,al=32,wm=4,Sm=.8,km=.1,sl=8,il=2e3,cl=[[1.2,3],[3.4,2]];function ll(e){var o,r;let n=Math.min(1,e/rl),t=Math.max(2,Math.ceil(gm*n));return{shells:t,drawnShells:e<=rl?t-1:t,strandPasses:Math.max(ot/4,Math.ceil(ot*Math.sqrt(n))),fineSockets:n>.75,cell:(r=(o=cl.find(([a])=>e<=a))==null?void 0:o[1])!=null?r:re,fewerReads:n<=.5}}function Em(e){return()=>(e=Math.imul(e,1664525)+1013904223>>>0)/4294967296}function Pm(){let n=document.createElement("canvas");n.width=n.height=128;let t=n.getContext("2d");t.fillStyle="#252525",t.fillRect(0,0,128,128),t.lineCap="round";let o=Em(9213);for(let r=0;r<1400;r++){let a=o()*128,s=o()*128,i=2.4*Math.sin(s*Math.PI/32)+1.4*Math.cos(a*Math.PI/32)+(o()-.5)*3.3,l=Math.cos(i),c=Math.sin(i),u=3+o()*8,m=(o()-.5)*u,f=Math.round(55+200*o());t.strokeStyle=`rgb(${f} ${f} ${f})`,t.lineWidth=.8+o()*1.5;for(let d of[-128,0,128])for(let h of[-128,0,128])a+d<-12||a+d>140||s+h<-12||s+h>140||(t.beginPath(),t.moveTo(a+d,s+h),t.quadraticCurveTo(a+d+l*u*.5-c*m,s+h+c*u*.5+l*m,a+d+l*u,s+h+c*u),t.stroke())}return n}function Am(e){let n=new Uint8Array(e**3),t=73021;for(let o=0;o<n.length;o++)t=Math.imul(t,1664525)+1013904223>>>0,n[o]=t>>>24;return n}function Rm(e,n,t){var r,a;let o=e.createProgram();for(let[s,i]of[[e.VERTEX_SHADER,n],[e.FRAGMENT_SHADER,t]]){let l=e.createShader(s);if(e.shaderSource(l,i),e.compileShader(l),!e.getShaderParameter(l,e.COMPILE_STATUS))throw new Error((r=e.getShaderInfoLog(l))!=null?r:"shader compilation failed");e.attachShader(o,l),e.deleteShader(l)}if(e.linkProgram(o),!e.getProgramParameter(o,e.LINK_STATUS))throw new Error((a=e.getProgramInfoLog(o))!=null?a:"shader linking failed");return o}function zm(){let e=document.createElement("canvas");e.width=e.height=1;let n=e.getContext("2d",{willReadFrequently:!0}),t=new Map;return o=>{let r=t.get(o);if(!r){n.clearRect(0,0,1,1),n.fillStyle="#000",n.fillStyle=o,n.fillRect(0,0,1,1);let[a,s,i]=n.getImageData(0,0,1,1).data;r=[a,s,i],t.size>=64&&t.clear(),t.set(o,r)}return r}}function Tm(e){let n=document.createElement("canvas");n.width=n.height=al;let t=n.getContext("webgl2",{alpha:!0,antialias:!0,premultipliedAlpha:!0,preserveDrawingBuffer:!1});if(!t)return null;n.addEventListener("webglcontextlost",T=>T.preventDefault()),n.addEventListener("webglcontextrestored",e);let o=["pile","eyeField","brushedPile","dyeRamp"],r=new Map,a=T=>{let F=Rm(t,nl,ol(T));t.useProgram(F);let L=$=>t.getUniformLocation(F,$);return o.forEach(($,O)=>t.uniform1i(L($),O)),{program:F,view:L("view"),pivot:L("pivot"),extent:L("extent"),radius:L("radius"),shell:L("shell"),strandWidth:L("strandWidth"),pass:L("pass"),color:L("color"),ink:L("ink"),eyeRegion:L("eyeRegion[0]"),eyeSize:L("eyeSize[0]")}},s=T=>{let F=r.get(T);return F||r.set(T,F=a(T)),F};s(!1),t.enable(t.DEPTH_TEST),t.depthFunc(t.LEQUAL),t.enable(t.SCISSOR_TEST),t.frontFace(t.CW);let i=(T,F)=>{t.activeTexture(t.TEXTURE0+T),t.bindTexture(F,t.createTexture())},l=()=>{t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE)};i(0,t.TEXTURE_2D),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,Pm()),t.generateMipmap(t.TEXTURE_2D),i(2,t.TEXTURE_3D);let c=64;t.texImage3D(t.TEXTURE_3D,0,t.R8,c,c,c,0,t.RED,t.UNSIGNED_BYTE,Am(c)),t.texParameteri(t.TEXTURE_3D,t.TEXTURE_MIN_FILTER,t.LINEAR_MIPMAP_LINEAR),t.generateMipmap(t.TEXTURE_3D),i(3,t.TEXTURE_2D),t.texStorage2D(t.TEXTURE_2D,1,t.RGBA8,hn,1),l(),i(1,t.TEXTURE_2D),t.texStorage2D(t.TEXTURE_2D,1,t.R8,2*Le,Le),l();let u=new Map,m=!1,f=(T,F)=>{let L=t.createBuffer();return t.bindBuffer(T,L),t.bufferData(T,F,t.STATIC_DRAW),L},d=(T,F,L)=>{let $=0;F.forEach((O,j)=>{t.enableVertexAttribArray(j),t.vertexAttribPointer(j,O,t.FLOAT,!1,T,$),L&&t.vertexAttribDivisor(j,1),$+=4*O})},h=T=>{let F=t.createVertexArray();t.bindVertexArray(F);let L=f(t.ARRAY_BUFFER,T.vertices);d(24,[3,3],!1);let $=f(t.ELEMENT_ARRAY_BUFFER,T.indices);return{vertexArray:F,buffers:[L,$],coarse:T.coarse,fine:T.fine}},p=T=>({cell:T,sockets:T===re||cl.some(([F,L])=>L===T&&ll(F).fineSockets)}),b=(T,F)=>{let L=ta(T,p(F)),$=new Map([[F,h(L)]]),O=t.createVertexArray();t.bindVertexArray(O);let j=f(t.ARRAY_BUFFER,L.roots);d(32,[3,3,2],!0);let V=T.bounds,U=(V.maxX-V.minX)/2,_=(V.maxY-V.minY)/2,W=dn(T);return{surfaces:$,strands:O,roots:j,strandCount:L.roots.length/8,cx:V.minX+U,cy:V.minY+_,extent:[U,_,W],radius:Math.ceil(Math.hypot(U,_,W)+wm),usedAt:0}},y=()=>{let T=performance.now();for(let[F,L]of u){if(u.size<=sl)return;if(!(T-L.usedAt<il)){for(let{vertexArray:$,buffers:O}of L.surfaces.values())t.deleteVertexArray($),O.forEach(j=>t.deleteBuffer(j));t.deleteVertexArray(L.strands),t.deleteBuffer(L.roots),u.delete(F)}}m||(m=!0,setTimeout(()=>{m=!1,y()},il))},v=(T,F)=>{let L=u.get(T);return L?u.delete(T):L=b(T,F),u.set(T,L),L.usedAt=performance.now(),u.size>sl&&y(),L},M=(T,F,L)=>{let $=F.surfaces.get(L);return $||F.surfaces.set(L,$=h(ta(T,{...p(L),roots:!1}))),$},g=new Float32Array(8),E=new Float32Array(4),P=document.createElement("canvas");P.width=P.height=Le;let k=P.getContext("2d",{willReadFrequently:!0}),A=new Map,x=(T,F)=>{let L=A.get(F);return L||(L=Vo(k,T),A.size>=48&&A.delete(A.keys().next().value),A.set(F,L)),L},w=zm(),S={geometry:null,view:null,pixels:0,color:"",ink:"",regions:new Float32Array(8),contours:["",""]},R="",z=!1,C=()=>{z||(z=!0,queueMicrotask(()=>{z=!1,S.view=null}))};return(T,F,L,$)=>{if(t.isContextLost())return null;let{shells:O,drawnShells:j,strandPasses:V,fineSockets:U,cell:_,fewerReads:W}=ll($),ce=v(T,_),{cx:ee,cy:ie,radius:ae}=ce,le=Math.min(Mm,Math.max(al,Math.ceil(2*ae*$)));n.width<le&&(n.width=n.height=le);let ue={canvas:n,x:0,y:n.height-le,size:le,cx:ee,cy:ie,radius:ae},Q="eyeZ"in T?T.eyeZ:[];g.fill(0);let Se=["",""];L.eyes.forEach(({mark:K,dx:J,dy:Oe},Ae)=>{let ge=Un(K);g.set([ge.cx+J,ge.cy+Oe,ge.span,Q[Ae]+Sm],4*Ae),E.set([ge.w,ge.h*Vn(ge.w,ge.h)],2*Ae),Se[Ae]=Gn(K)});let Z=S.view?Math.abs(F.cY-S.view.cY)+Math.abs(F.sY-S.view.sY)+Math.abs(F.sP-S.view.sP)+Math.abs(F.cP-S.view.cP):1/0;if(S.geometry===ce&&S.pixels===le&&S.color===L.color&&S.ink===L.ink&&Se.every((K,J)=>K===S.contours[J])&&g.every((K,J)=>K===S.regions[J])&&Z<km/(ae*$))return ue;S.geometry=ce,S.view=F,S.pixels=le,S.color=L.color,S.ink=L.ink,S.regions.set(g);let B=s(W);t.useProgram(B.program),L.eyes.forEach(({mark:K},J)=>{Se[J]!==S.contours[J]&&t.texSubImage2D(t.TEXTURE_2D,0,J*Le,0,Le,Le,t.RED,t.UNSIGNED_BYTE,x(K,Se[J]))}),S.contours=Se,t.uniform4fv(B.eyeRegion,g),t.uniform2fv(B.eyeSize,E);let[G,he,Me]=w(L.color);t.uniform3f(B.color,G/255,he/255,Me/255),R!==L.color&&(t.activeTexture(t.TEXTURE3),t.texSubImage2D(t.TEXTURE_2D,0,0,0,hn,1,t.RGBA,t.UNSIGNED_BYTE,Zi([G,he,Me])),t.activeTexture(t.TEXTURE1),R=L.color);let[Ee,Pe,Pt]=w(L.ink);t.uniform3f(B.ink,Ee/255,Pe/255,Pt/255),t.uniform3f(B.pivot,ee,ie,0),t.uniform3fv(B.extent,ce.extent),t.uniform1f(B.radius,ae),t.uniformMatrix3fv(B.view,!1,[F.cY,F.sY*F.sP,-F.sY*F.cP,0,F.cP,F.sP,F.sY,-F.cY*F.sP,F.facing]),t.viewport(0,0,le,le),t.scissor(0,0,le,le),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT);let{vertexArray:qn,coarse:Ut,fine:Ie}=M(T,ce,_),I=U?Ie:Ut;t.bindVertexArray(qn),t.enable(t.CULL_FACE),t.uniform1i(B.pass,Nt.body),t.drawElements(t.TRIANGLES,I.count,t.UNSIGNED_INT,4*I.start),t.uniform1i(B.pass,Nt.shell);for(let K=1;K<=j;K++)t.uniform1f(B.shell,K/O),t.drawElements(t.TRIANGLES,Ut.count,t.UNSIGNED_INT,4*Ut.start);return t.disable(t.CULL_FACE),t.bindVertexArray(ce.strands),t.uniform1i(B.pass,Nt.strand),t.uniform1f(B.strandWidth,ot/V),t.drawArraysInstanced(t.TRIANGLE_STRIP,0,8,Ji(ce.strandCount,V)),C(),ue}}var Vt;function ul(e,n,t,o){var r;if(Vt===void 0){Vt=null;try{Vt=Tm(()=>{Vt=void 0,Xo(),kt()})}catch(a){console.warn("moodbots: fluffy is unavailable, drawing flat",a)}}return(r=Vt==null?void 0:Vt(e,n,t,o))!=null?r:null}var ml={id:"fluffy",margin:3,render:(...e)=>ul(...e)};var fl=e=>Number.isInteger(e)?`${e}.`:`${e}`,dl=`#version 300 es
precision highp float;
const vec2 POS[3] = vec2[](vec2(-1., -1.), vec2(3., -1.), vec2(-1., 3.));
out vec2 vNdc;
void main() {
  gl_Position = vec4(POS[gl_VertexID], 0., 1.);
  vNdc = POS[gl_VertexID];
}`,Et=`#version 300 es
precision highp float;
precision highp int;

in vec2 vNdc;
out vec4 result;

uniform highp sampler3D volumeField;
uniform highp sampler2D eyeField;
uniform vec3 boxMin;
uniform vec3 boxSpan;
uniform vec2 voxelStep;
uniform vec3 pivot;
uniform float radius;
uniform float halfDepth;
uniform float bottomY;
uniform float pixelSize;
uniform int isCapsule;
uniform vec2 capsuleDims;
uniform mat3 view;
uniform vec3 color;
uniform vec3 ink;
uniform vec4 eyeRegion[2];
uniform vec2 eyeSize[2];

const float FAR = ${fl(Ye)};

float mapSDF(vec3 p) {
  if (isCapsule == 1) {
    vec3 q = p - pivot;
    q.y -= clamp(q.y, -capsuleDims.y, capsuleDims.y);
    return length(q) - capsuleDims.x;
  }
  vec3 q = vec3(p.x, p.y, abs(p.z));
  vec3 boxMax = boxMin + boxSpan;
  vec3 cl = clamp(q, boxMin, boxMax);
  vec3 outVec = q - cl;
  float outDist = length(outVec);

  vec3 texSize = vec3(textureSize(volumeField, 0));
  vec3 norm = (cl - boxMin) / boxSpan;
  vec3 uvw = (norm * (texSize - 1.0) + 0.5) / texSize;
  float sdInsidePos = texture(volumeField, uvw).r;

  if (outDist > 0.0001) {
    return max(-sdInsidePos, 0.0) + outDist;
  }
  return -sdInsidePos;
}

vec3 calcNormalStride(vec3 p, float mult) {
  if (isCapsule == 1) {
    const float e = 0.12;
    return normalize(vec3(
      mapSDF(p + vec3(e, 0., 0.)) - mapSDF(p - vec3(e, 0., 0.)),
      mapSDF(p + vec3(0., e, 0.)) - mapSDF(p - vec3(0., e, 0.)),
      mapSDF(p + vec3(0., 0., e)) - mapSDF(p - vec3(0., 0., e))
    ));
  }
  float hx = voxelStep.x * mult;
  float hz = voxelStep.y * mult;
  vec3 g = vec3(
    (mapSDF(p + vec3(hx, 0., 0.)) - mapSDF(p - vec3(hx, 0., 0.))) / hx,
    (mapSDF(p + vec3(0., hx, 0.)) - mapSDF(p - vec3(0., hx, 0.))) / hx,
    (mapSDF(p + vec3(0., 0., hz)) - mapSDF(p - vec3(0., 0., hz))) / hz
  );
  float len = length(g);
  return len > 1e-5 ? g / len : vec3(0.0, 0.0, 1.0);
}

vec3 calcNormal(vec3 p) {
  return calcNormalStride(p, 0.90);
}

bool marchSurface(vec2 screenXY, mat3 invView, out vec3 pHit, out vec3 rd) {
  vec3 rdS = vec3(0.0, 0.0, -1.0);
  vec3 roS = vec3(screenXY, radius * 1.25);
  vec3 ro = pivot + invView * roS;
  rd = invView * rdS;

  vec3 oc = ro - pivot;
  float b = dot(oc, rd);
  float c = dot(oc, oc) - radius * radius;
  float disc = b * b - c;
  if (disc < 0.0) return false;

  float tMin = max(0.0, -b - sqrt(disc));
  float tMax = -b + sqrt(disc);
  float t = tMin;
  float tPrev = tMin;
  bool hit = false;

  for (int i = 0; i < 64; i++) {
    float d = mapSDF(ro + rd * t);
    if (d <= 0.004) {
      if (d <= 0.0) {
        hit = true;
        break;
      }
      float tProbe = min(tMax, t + 0.06);
      if (mapSDF(ro + rd * tProbe) <= 0.0) {
        tPrev = t;
        t = tProbe;
        hit = true;
        break;
      }
    }
    tPrev = t;
    t += max(d * 0.82, 0.08);
    if (t > tMax) break;
  }
  if (!hit) return false;

  float lo = tPrev, hi = t;
  for (int i = 0; i < 6; i++) {
    float mid = 0.5 * (lo + hi);
    if (mapSDF(ro + rd * mid) <= 0.0) hi = mid;
    else lo = mid;
  }
  pHit = ro + rd * hi;
  return true;
}

float socketDistance(vec3 p, vec3 normal, out vec2 uv, out vec3 local) {
  uv = vec2(0.);
  local = vec3(0.);
  if (normal.z < 0.05 || p.z < 0.0) return FAR;
  for (int i = 0; i < 2; i++) {
    vec4 e = eyeRegion[i];
    vec2 delta = p.xy - e.xy;
    if (e.z > 0. && p.z <= e.w + 2.5 && max(abs(delta.x), abs(delta.y)) < e.z * 0.49) {
      vec2 coords = delta / e.z;
      vec2 sampleUV = (coords + 0.5 + vec2(float(i), 0.)) * vec2(0.5, 1.0);
      float d = (textureLod(eyeField, sampleUV, 0.).r - 0.5) * ${fl(2*Ye)};
      if (d >= 3.6) continue;
      uv = sampleUV;
      local.xy = 2.0 * delta / max(eyeSize[i], vec2(0.01));
      local.z = smoothstep(0.35, 1.5, eyeSize[i].y / max(0.01, eyeSize[i].x));
      return d;
    }
  }
  return FAR;
}

float softbox(vec3 dir, vec3 center, vec2 halfSize, float softness, float tilt) {
  vec3 c = normalize(center);
  float f = dot(dir, c);
  if (f <= 0.05) return 0.0;
  vec3 up = abs(c.y) < 0.92 ? vec3(0., -1., 0.) : vec3(1., 0., 0.);
  vec3 u = normalize(cross(up, c));
  vec3 v = cross(c, u);
  vec2 proj = vec2(dot(dir, u), dot(dir, v)) / max(f, 0.25);
  float ct = cos(tilt), st = sin(tilt);
  proj = mat2(ct, -st, st, ct) * proj;
  vec2 q = abs(proj) - halfSize;
  float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  return 1.0 - smoothstep(-softness, softness, dist);
}
`;var Lm=e=>"radius"in e,Cm=1024,hl=32,pl={xy:104,z:36},Fm={xy:48,z:18},oa=4.5,yl=4,$m=.8,Dm=.06,bl=8,xl=6e3,vl=new Float32Array(1),Im=new Uint32Array(vl.buffer);function _m(e){vl[0]=e;let n=Im[0],t=n>>16&32768,o=(n>>23&255)-127+15,r=n>>13&1023;return o<=0?t:o>=31?t|31744:t|o<<10|r}function ra(e,n,t){let o=Math.max(t-Math.abs(e-n),0)/t;return Math.max(e,n)+o*o*t*.25}function Ym(e,n,t,o,r,a,s,i,l,c){let u=i*i,m=new Je(n.polys,n.bounds),f=Te(n.polys),d=m.distances({x0:t,y0:o,step:a,nx:i,ny:i}),h=Array.from({length:i},(L,$)=>t+$*a),p=new Uint8Array(i),b=new Float32Array(u);for(let L=0;L<i;L++){f.insideRow(o+L*a,h,p);let $=L*i;for(let O=0;O<i;O++)b[$+O]=p[O]?d[$+O]:-d[$+O]}let y=1.1;if((n.kind==="revolve-x"||n.kind==="revolve-y")&&n.axis!==void 0){let L=n.kind==="revolve-y",$=n.axis,O=n.thickness>.01?n.depth/n.thickness:1,j=O>.01?1/O:1,V=Math.min(1,O),U=new Int32Array(i),_=new Float64Array(i);for(let W=0;W<l;W++){let ce=Math.abs(r+W*s)*j;if(L||W===0)for(let ee=0;ee<i;ee++){let ae=((L?$+Math.hypot(h[ee]-$,ce):h[ee])-t)/a;U[ee]=Math.max(0,Math.min(i-2,Math.floor(ae))),_[ee]=Math.max(0,Math.min(1,ae-U[ee]))}for(let ee=0;ee<i;ee++){let ie=o+ee*a,le=((L?ie:$+Math.hypot(ie-$,ce))-o)/a,ue=Math.max(0,Math.min(i-2,Math.floor(le))),Q=Math.max(0,Math.min(1,le-ue)),Se=W*u+ee*i;for(let Z=0;Z<i;Z++){let B=ue*i+U[Z],G=_[Z],he=b[B]*(1-G)+b[B+1]*G,Me=b[B+i]*(1-G)+b[B+i+1]*G,Ee=(he*(1-Q)+Me*Q)*V,Pe=Se+Z;e[Pe]=c?Ee:ra(e[Pe],Ee,y)}}}return}let v=n.depth/2,M=Math.max(1.2,n.rxy),g=Math.max(1.2,n.rz),E=Math.min(M,g),P=Math.max(0,v-g),k=M*1.08,A=Math.max(a*1.4,Math.min(M*.28,3.4)),x=2*(A/a)*(A/a),w=n.bounds,S=Math.max(1,Math.floor((w.minX-t)/a)-1),R=Math.min(i-2,Math.ceil((w.maxX-t)/a)+1),z=Math.max(1,Math.floor((w.minY-o)/a)-1),C=Math.min(i-2,Math.ceil((w.maxY-o)/a)+1),T=new Float32Array(u);for(let L=z;L<=C;L++){let $=L*i;for(let O=S;O<=R;O++){let j=b[$+O];j>0&&(T[$+O]=Math.min(j,k))}}let F=1.25;for(let L=0;L<16;L++)for(let $=z;$<=C;$++){let O=$*i;for(let j=S;j<=R;j++){let V=O+j,U=b[V];if(U<=0)continue;let _=b[V-1],W=b[V+1],ce=b[V-i],ee=b[V+i],ie=_>0?1:Math.max(.15,U/(U-_)),ae=W>0?1:Math.max(.15,U/(U-W)),le=ce>0?1:Math.max(.15,U/(U-ce)),ue=ee>0?1:Math.max(.15,U/(U-ee)),Q=_>0?T[V-1]:0,Se=W>0?T[V+1]:0,Z=ce>0?T[V-i]:0,B=ee>0?T[V+i]:0,G=1+x*(1/(ie*ae)+1/(le*ue)),Me=(Math.min(U,k)+x*(Q/(ie*(ie+ae))+Se/(ae*(ie+ae))+Z/(le*(le+ue))+B/(ue*(le+ue))))/G;T[V]+=F*(Me-T[V])}}for(let L=0;L<i;L++){let $=L*i;for(let O=0;O<i;O++){let j=b[$+O],V=j>0?T[$+O]:j,U=j>0?.055*V:0,_=ra((M-V)/M,0,.28);for(let W=0;W<l;W++){let ce=Math.abs(r+W*s),ee=Math.max(0,(ce-(P+U))/g),ie=(1-Math.hypot(_,ee))*E,ae=$+O+W*u;e[ae]=c?ie:ra(e[ae],ie,y)}}}}function Om(e,n,t){let o=e.bounds,r=Math.max(2,...e.parts.map(E=>E.depth/2))+1,a=o.maxX-o.minX+2*oa,s=o.maxY-o.minY+2*oa,i=Math.max(a,s),l=(o.minX+o.maxX)/2,c=(o.minY+o.maxY)/2,u=l-i/2,m=c-i/2,f=i/(n-1),h=(r+oa)/(t-2),p=-h,b=h*(t-1),y=n*n,v=new Float32Array(y*t).fill(-1e3);e.parts.forEach((E,P)=>{Ym(v,E,u,m,p,f,h,n,t,P===0)});let M=new Float32Array(v.length);for(let E=0;E<3;E++){for(let P=0;P<t;P++){let k=P*y;for(let A=0;A<n;A++){let x=k+A*n;for(let w=0;w<n;w++){let S=w>0?w-1:0,R=w<n-1?w+1:n-1;M[x+w]=.13*v[x+S]+.74*v[x+w]+.13*v[x+R]}}}for(let P=0;P<t;P++){let k=P*y;for(let A=0;A<n;A++){let x=k+(A>0?A-1:0)*n,w=k+A*n,S=k+(A<n-1?A+1:n-1)*n;for(let R=0;R<n;R++)v[w+R]=.13*M[x+R]+.74*M[w+R]+.13*M[S+R]}}for(let P=1;P<t;P++){let k=(P===1?2:P-1)*y,A=P*y,x=(P<t-1?P+1:t-1)*y;for(let w=0;w<y;w++)M[A+w]=.13*v[k+w]+.74*v[A+w]+.13*v[x+w]}for(let P=0;P<y;P++)M[P]=M[2*y+P];[v,M]=[M,v]}let g=new Uint16Array(v.length);for(let E=0;E<v.length;E++)g[E]=_m(v[E]);return{data:g,boxMin:[u,m,p],boxSpan:[i,i,b],voxelStep:[f,h],halfDepth:r,bottomY:o.maxY}}function Xm(e,n,t,o){var a,s;let r=e.createProgram();for(let[i,l]of[[e.VERTEX_SHADER,n],[e.FRAGMENT_SHADER,t]]){let c=e.createShader(i);if(e.shaderSource(c,l),e.compileShader(c),!e.getShaderParameter(c,e.COMPILE_STATUS))throw new Error((a=e.getShaderInfoLog(c))!=null?a:`${o} shader compilation failed`);e.attachShader(r,c),e.deleteShader(c)}if(e.linkProgram(r),!e.getProgramParameter(r,e.LINK_STATUS))throw new Error((s=e.getProgramInfoLog(r))!=null?s:`${o} shader linking failed`);return r}function Bm(){let e=document.createElement("canvas");e.width=e.height=1;let n=e.getContext("2d",{willReadFrequently:!0}),t=new Map;return o=>{let r=t.get(o);if(!r){n.clearRect(0,0,1,1),n.fillStyle="#000",n.fillStyle=o,n.fillRect(0,0,1,1);let[a,s,i]=n.getImageData(0,0,1,1).data;r=[a,s,i],t.size>=64&&t.clear(),t.set(o,r)}return r}}function Nm(e){let n=document.createElement("canvas");n.width=n.height=hl;let t=n.getContext("webgl2",{alpha:!0,antialias:!1,premultipliedAlpha:!0,preserveDrawingBuffer:!1});if(!t)return null;n.addEventListener("webglcontextlost",k=>k.preventDefault()),n.addEventListener("webglcontextrestored",e);let o=t.createVertexArray();t.bindVertexArray(o),t.enable(t.SCISSOR_TEST),t.activeTexture(t.TEXTURE1);let r=t.createTexture();t.bindTexture(t.TEXTURE_2D,r),t.texStorage2D(t.TEXTURE_2D,1,t.R8,2*Le,Le),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE);let a=t.createTexture();t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_3D,a),t.texImage3D(t.TEXTURE_3D,0,t.R16F,1,1,1,0,t.RED,t.HALF_FLOAT,new Uint16Array([0]));let s=new Map,i=(k,A)=>{let x=s.get(k);if(x!==void 0)return x;try{let w=Xm(t,dl,A,k);t.useProgram(w);let S=R=>t.getUniformLocation(w,R);return x={program:w,volumeField:S("volumeField"),eyeField:S("eyeField"),boxMin:S("boxMin"),boxSpan:S("boxSpan"),voxelStep:S("voxelStep"),pivot:S("pivot"),radius:S("radius"),halfDepth:S("halfDepth"),bottomY:S("bottomY"),pixelSize:S("pixelSize"),isCapsule:S("isCapsule"),capsuleDims:S("capsuleDims"),view:S("view"),color:S("color"),ink:S("ink"),eyeRegion:S("eyeRegion[0]"),eyeSize:S("eyeSize[0]")},t.uniform1i(x.volumeField,0),t.uniform1i(x.eyeField,1),s.set(k,x),x}catch(w){return console.warn(`moodbots: ${k} is unavailable, drawing flat`,w),s.set(k,null),null}},l=new Map,c=!1,u=(k,A)=>{let x=k.bounds,w=(x.maxX-x.minX)/2,S=(x.maxY-x.minY)/2,R=x.minX+w,z=x.minY+S;if(Lm(k)){let L=dn(k),$=Math.ceil(Math.hypot(w,S,L)+yl);return{texture:null,gridXY:1,boxMin:[0,0,0],boxSpan:[1,1,1],voxelStep:[1,1],cx:R,cy:z,bottomY:x.maxY,radius:$,halfDepth:L,capsule:!0,capsuleDims:[k.radius,Math.max(0,x.maxY-k.radius)],usedAt:0}}let C=Om(k,A.xy,A.z),T=Math.ceil(Math.hypot(w,S,C.halfDepth)+yl),F=t.createTexture();return t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_3D,F),t.texImage3D(t.TEXTURE_3D,0,t.R16F,A.xy,A.xy,A.z,0,t.RED,t.HALF_FLOAT,C.data),t.texParameteri(t.TEXTURE_3D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_3D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_3D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_3D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_3D,t.TEXTURE_WRAP_R,t.CLAMP_TO_EDGE),{texture:F,gridXY:A.xy,boxMin:C.boxMin,boxSpan:C.boxSpan,voxelStep:C.voxelStep,cx:R,cy:z,bottomY:C.bottomY,radius:T,halfDepth:C.halfDepth,capsule:!1,capsuleDims:[0,0],usedAt:0}},m=()=>{let k=performance.now();for(let[A,x]of l){if(l.size<=bl)return;k-x.usedAt<xl||(x.texture&&t.deleteTexture(x.texture),l.delete(A))}c||(c=!0,setTimeout(()=>{c=!1,m()},xl))},f=(k,A)=>{let x=A?pl:Fm,w=l.get(k);return w&&(!A||w.gridXY>=pl.xy||w.capsule)?l.delete(k):(w!=null&&w.texture&&t.deleteTexture(w.texture),w=u(k,x)),l.set(k,w),w.usedAt=performance.now(),l.size>bl&&m(),w},d=new Float32Array(8),h=new Float32Array(4),p=document.createElement("canvas");p.width=p.height=Le;let b=p.getContext("2d",{willReadFrequently:!0}),y=new Map,v=(k,A)=>{let x=y.get(A);return x||(x=Vo(b,k),y.size>=48&&y.delete(y.keys().next().value),y.set(A,x)),x},M=Bm(),g={id:"",baked:null,view:null,pixels:0,color:"",ink:"",regions:new Float32Array(8),contours:["",""]},E=!1,P=()=>{E||(E=!0,queueMicrotask(()=>{E=!1,g.view=null}))};return{render(k,A,x,w,S,R){var le;if(t.isContextLost())return null;let z=i(k,A);if(!z)return null;let C=f(x,R>=1.4),{cx:T,cy:F,radius:L}=C,$=Math.min(Cm,Math.max(hl,Math.ceil(2*L*R)));n.width<$&&(n.width=n.height=$);let O={canvas:n,x:0,y:n.height-$,size:$,cx:T,cy:F,radius:L},j="eyeZ"in x?x.eyeZ:[];d.fill(0);let V=["",""];S.eyes.forEach(({mark:ue,dx:Q,dy:Se},Z)=>{var G;let B=Un(ue);d.set([B.cx+Q,B.cy+Se,B.span,((G=j[Z])!=null?G:0)+$m],4*Z),h.set([B.w,B.h*Vn(B.w,B.h)],2*Z),V[Z]=Gn(ue)});let U=g.view?Math.abs(w.cY-g.view.cY)+Math.abs(w.sY-g.view.sY)+Math.abs(w.sP-g.view.sP)+Math.abs(w.cP-g.view.cP):1/0;if(g.id===k&&g.baked===C&&g.pixels===$&&g.color===S.color&&g.ink===S.ink&&V.every((ue,Q)=>ue===g.contours[Q])&&d.every((ue,Q)=>ue===g.regions[Q])&&U<Dm/(L*R))return O;g.id=k,g.baked=C,g.view=w,g.pixels=$,g.color=S.color,g.ink=S.ink,g.regions.set(d),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,r),S.eyes.forEach(({mark:ue},Q)=>{V[Q]!==g.contours[Q]&&t.texSubImage2D(t.TEXTURE_2D,0,Q*Le,0,Le,Le,t.RED,t.UNSIGNED_BYTE,v(ue,V[Q]))}),g.contours=V,t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_3D,(le=C.texture)!=null?le:a),t.useProgram(z.program),t.uniform4fv(z.eyeRegion,d),t.uniform2fv(z.eyeSize,h),t.uniform3fv(z.boxMin,C.boxMin),t.uniform3fv(z.boxSpan,C.boxSpan),t.uniform2fv(z.voxelStep,C.voxelStep),t.uniform3f(z.pivot,T,F,0),t.uniform1f(z.radius,L),t.uniform1f(z.halfDepth,C.halfDepth),t.uniform1f(z.bottomY,C.bottomY),t.uniform1f(z.pixelSize,2*L/$),t.uniform1i(z.isCapsule,C.capsule?1:0),t.uniform2fv(z.capsuleDims,C.capsuleDims);let[_,W,ce]=M(S.color);t.uniform3f(z.color,_/255,W/255,ce/255);let[ee,ie,ae]=M(S.ink);return t.uniform3f(z.ink,ee/255,ie/255,ae/255),t.uniformMatrix3fv(z.view,!1,[w.cY,w.sY*w.sP,-w.sY*w.cP,0,w.cP,w.sP,w.sY,-w.cY*w.sP,w.facing]),t.viewport(0,0,$,$),t.scissor(0,0,$,$),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),t.drawArrays(t.TRIANGLES,0,3),P(),O}}}var yn,Uo=new Set;function rt(e,n,t,o,r,a){if(yn===void 0){yn=null;try{yn=Nm(()=>{yn=void 0,Xo(),kt()})}catch(s){return Uo.has(e)||(Uo.add(e),console.warn(`moodbots: ${e} is unavailable, drawing flat`,s)),null}}return yn?yn.render(e,n,t,o,r,a):(Uo.has(e)||(Uo.add(e),console.warn(`moodbots: ${e} is unavailable, drawing flat`)),null)}var gl=e=>Number.isInteger(e)?`${e}.`:`${e}`;var Ml=`#version 300 es
precision highp float;
precision highp int;

in vec2 vNdc;
out vec4 result;

uniform highp sampler3D volumeField; // R16F 3D SDF (positive inside, z >= 0 mirrored)
uniform highp sampler2D eyeField;    // socket.ts signed distance tiles
uniform vec3 boxMin;                 // (x0, y0, z0) in viewBox units
uniform vec3 boxSpan;                // (spanX, spanY, spanZ) in viewBox units
uniform vec2 voxelStep;              // (stepXY, stepZ) for smooth normal gradients
uniform vec3 pivot;                  // (cx, cy, 0) in viewBox units
uniform float radius;                // half-size of orthographic render square, viewBox units
uniform float halfDepth;             // max half depth, viewBox units
uniform float bottomY;               // bottom of avatar bounds, viewBox units
uniform float pixelSize;             // viewBox units per pixel
uniform int isCapsule;               // 1 for state marks (thinking dots / blocked bar)
uniform vec2 capsuleDims;            // (radius, halfStem) for capsule marks
uniform mat3 view;                   // yaw-then-pitch rotation matrix (model -> screen, Y-down)
uniform vec3 color;                  // glass tint color (0..1)
uniform vec3 ink;                    // eye ink color (0..1)
uniform vec4 eyeRegion[2];           // face-plane center, square span, max host depth
uniform vec2 eyeSize[2];

const float FAR = ${gl(Ye)};
const float IOR = 1.50;
const float F0  = 0.04;

// Exact 3D Signed Distance (negative inside, positive outside) directly from Volume.parts!
float mapSDF(vec3 p) {
  if (isCapsule == 1) {
    vec3 q = p - pivot;
    q.y -= clamp(q.y, -capsuleDims.y, capsuleDims.y);
    return length(q) - capsuleDims.x;
  }
  vec3 q = vec3(p.x, p.y, abs(p.z));
  vec3 boxMax = boxMin + boxSpan;
  vec3 cl = clamp(q, boxMin, boxMax);
  vec3 outVec = q - cl;
  float outDist = length(outVec);

  // Sample 3D texture at clamped coordinates; map texel centers [0..N-1] accurately
  vec3 texSize = vec3(textureSize(volumeField, 0));
  vec3 norm = (cl - boxMin) / boxSpan;
  vec3 uvw = (norm * (texSize - 1.0) + 0.5) / texSize;
  float sdInsidePos = texture(volumeField, uvw).r;

  if (outDist > 0.0001) {
    return max(-sdInsidePos, 0.0) + outDist;
  }
  return -sdInsidePos;
}

// Exact 6-tap central-difference gradient over the 3D SDF (correctly scaled for anisotropic voxelStep,
// zero mixed-derivative contamination at concave grooves/corners!).
vec3 calcNormalStride(vec3 p, float mult) {
  if (isCapsule == 1) {
    const float e = 0.12;
    return normalize(vec3(
      mapSDF(p + vec3(e, 0., 0.)) - mapSDF(p - vec3(e, 0., 0.)),
      mapSDF(p + vec3(0., e, 0.)) - mapSDF(p - vec3(0., e, 0.)),
      mapSDF(p + vec3(0., 0., e)) - mapSDF(p - vec3(0., 0., e))
    ));
  }
  float hx = voxelStep.x * mult;
  float hz = voxelStep.y * mult;
  vec3 g = vec3(
    (mapSDF(p + vec3(hx, 0., 0.)) - mapSDF(p - vec3(hx, 0., 0.))) / hx,
    (mapSDF(p + vec3(0., hx, 0.)) - mapSDF(p - vec3(0., hx, 0.))) / hx,
    (mapSDF(p + vec3(0., 0., hz)) - mapSDF(p - vec3(0., 0., hz))) / hz
  );
  float len = length(g);
  return len > 1e-5 ? g / len : vec3(0.0, 0.0, 1.0);
}

vec3 calcNormal(vec3 p) {
  return calcNormalStride(p, 0.90);
}

// Eye socket distance field (same coordinates as fluffy/shaders.ts)
float socketDistance(vec3 p, vec3 normal, out vec2 uv, out vec3 local) {
  uv = vec2(0.);
  local = vec3(0.);
  if (normal.z < 0.05 || p.z < 0.0) return FAR;
  for (int i = 0; i < 2; i++) {
    vec4 e = eyeRegion[i];
    vec2 delta = p.xy - e.xy;
    if (e.z > 0. && p.z <= e.w + 2.5 && max(abs(delta.x), abs(delta.y)) < e.z * 0.49) {
      vec2 coords = delta / e.z;
      vec2 sampleUV = (coords + 0.5 + vec2(float(i), 0.)) * vec2(0.5, 1.0);
      float d = (textureLod(eyeField, sampleUV, 0.).r - 0.5) * ${gl(2*Ye)};
      if (d >= 3.6) continue;
      uv = sampleUV;
      local.xy = 2.0 * delta / max(eyeSize[i], vec2(0.01));
      local.z = smoothstep(0.35, 1.5, eyeSize[i].y / max(0.01, eyeSize[i].x));
      return d;
    }
  }
  return FAR;
}

float softbox(vec3 dir, vec3 center, vec2 halfSize, float softness, float tilt) {
  vec3 c = normalize(center);
  float f = dot(dir, c);
  if (f <= 0.05) return 0.0;
  vec3 up = abs(c.y) < 0.92 ? vec3(0., -1., 0.) : vec3(1., 0., 0.);
  vec3 u = normalize(cross(up, c));
  vec3 v = cross(c, u);
  vec2 proj = vec2(dot(dir, u), dot(dir, v)) / max(f, 0.25);
  float ct = cos(tilt), st = sin(tilt);
  proj = mat2(ct, -st, st, ct) * proj;
  vec2 q = abs(proj) - halfSize;
  float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  return 1.0 - smoothstep(-softness, softness, dist);
}

float fresnelSchlick(float cosTheta) {
  return F0 + (1.0 - F0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0);
}

// --- Smooth Dual-Roughness 3D Studio Environment ---
vec3 sampleOuterStudio(vec3 dirS, vec3 jewelTint) {
  vec3 d = normalize(dirS);

  // Color-accurate quiet dark studio gradient
  float upFade = smoothstep(0.9, -0.9, d.y);
  vec3 baseRoom = mix(vec3(0.020), jewelTint * 0.14, 0.42) * (0.65 + 0.55 * upFade);
  float floorBounce = pow(clamp(d.y, 0.0, 1.0), 2.2);
  vec3 col = baseRoom + jewelTint * (0.42 * floorBounce);

  // Deliberate HDR White Studio Softboxes (exact convex-dome reflection angles, smoothly feathered borders)
  float keyMain      = softbox(d, vec3(-0.60, -0.74, -0.30), vec2(0.70, 0.155), 0.090, -0.52);
  float keyRim       = softbox(d, vec3(-0.24, -0.76, -0.60), vec2(0.70, 0.095), 0.075, -0.22);
  float leftShoulder = softbox(d, vec3(-0.94, -0.06, -0.32), vec2(0.105, 0.28), 0.078,  0.05);
  float leftHip      = softbox(d, vec3(-0.88,  0.42, -0.24), vec2(0.095, 0.18), 0.085, -0.18);
  float rightDome    = softbox(d, vec3( 0.56, -0.70, -0.44), vec2(0.46, 0.085), 0.080,  0.42);
  float rightStrip   = softbox(d, vec3( 0.84, -0.18, -0.50), vec2(0.095, 0.52), 0.080,  0.14);

  // Soft perimeter rim fill so curved bevels & cylindrical walls gleam smoothly at every rotation
  float sideGlow = pow(clamp(1.0 - abs(d.z), 0.0, 1.0), 1.8) * (0.55 + 0.45 * smoothstep(0.6, -0.7, d.y));
  col += vec3(1.0) * (keyMain * 13.0 + keyRim * 8.0 + leftShoulder * 7.0 + leftHip * 4.5 + rightDome * 7.2 + rightStrip * 7.8);
  col += mix(jewelTint, vec3(0.95, 1.0, 1.0), 0.48) * (sideGlow * 1.15);

  return col;
}

vec3 sampleInternalStudio(vec3 posS, vec3 dirS, vec3 jewelTint, float isTIR) {
  vec3 d = normalize(dirS);

  // Silky continuous studio cyclorama (color-accurate, zero hard horizon line)
  float upFade = smoothstep(1.0, -1.0, d.y);
  vec3 col = mix(vec3(0.022), jewelTint * 0.22, 0.55) * (0.65 + 0.50 * upFade);

  // Smoothly feathered caustic tabletop bounce beneath the figurine
  float floorRelY = (bottomY - pivot.y) + 2.8;
  if (d.y > -0.05) {
    float dySafe = max(d.y, 0.08);
    float tFloor = clamp((floorRelY - posS.y) / dySafe, 0.0, 260.0);
    vec3 fp = posS + d * tFloor;
    float r2 = dot(fp.xz, fp.xz) / (radius * radius * 0.60);
    float causticPool = exp(-r2 * 0.85);
    float hotCore     = exp(-r2 * 2.4);
    float floorFade   = smoothstep(-0.05, 0.42, d.y);
    col += jewelTint * (1.05 * causticPool + 0.48 * hotCore) * floorFade;
  }

  // Broad, ultra-soft studio light dome for luminous internal refraction & TIR
  float upperLeft = pow(max(0.0, dot(d, normalize(vec3(-0.55, -0.72, -0.42)))), 3.2);
  float rightRim  = pow(max(0.0, dot(d, normalize(vec3( 0.82, -0.25, -0.52)))), 3.6);
  float leftRim   = pow(max(0.0, dot(d, normalize(vec3(-0.88,  0.12, -0.46)))), 3.4);
  float topGlow   = pow(max(0.0, dot(d, normalize(vec3( 0.05, -0.92, -0.38)))), 3.0);

  float tirBoost = mix(0.92, 1.22, isTIR);
  col += mix(jewelTint, vec3(1.0), 0.52) * (upperLeft * 1.45 + rightRim * 1.15 + leftRim * 1.05 + topGlow * 1.10) * tirBoost;

  return col;
}

// Trace one ray through the exact 3D Volume SDF (front hit -> up to 3 internal bounces + Beer-Lambert!)
vec4 traceRay(vec2 screenXY, mat3 invView, vec3 jewelTint, vec3 absorbSigma) {
  vec3 rdS = vec3(0.0, 0.0, -1.0);
  vec3 roS = vec3(screenXY, radius * 1.25);
  vec3 ro = pivot + invView * roS;
  vec3 rd = invView * rdS;

  vec3 oc = ro - pivot;
  float b = dot(oc, rd);
  float c = dot(oc, oc) - radius * radius;
  float disc = b * b - c;
  if (disc < 0.0) return vec4(0.0);

  float tMin = max(0.0, -b - sqrt(disc));
  float tMax = -b + sqrt(disc);
  float t = tMin;
  float tPrev = tMin;
  bool hit = false;

  for (int i = 0; i < 64; i++) {
    float d = mapSDF(ro + rd * t);
    if (d <= 0.004) {
      if (d <= 0.0) {
        hit = true;
        break;
      }
      // Verify genuine surface crossing (prevents midair false hits grazing flat parallel walls!)
      float tProbe = min(tMax, t + 0.06);
      if (mapSDF(ro + rd * tProbe) <= 0.0) {
        tPrev = t;
        t = tProbe;
        hit = true;
        break;
      }
    }
    tPrev = t;
    t += max(d * 0.82, 0.08);
    if (t > tMax) break;
  }
  if (!hit) return vec4(0.0);

  // 6-step bisection on strictly bracketed mapSDF = 0 crossing for razor-clean hit point & normals
  float lo = tPrev, hi = t;
  for (int i = 0; i < 6; i++) {
    float mid = 0.5 * (lo + hi);
    if (mapSDF(ro + rd * mid) <= 0.0) hi = mid;
    else lo = mid;
  }
  t = hi;

  vec3 p1 = ro + rd * t;
  vec3 n1 = calcNormal(p1);
  vec3 n1S = normalize(view * n1);
  vec3 p1S = view * (p1 - pivot);
  float cos1 = clamp(dot(-rd, n1), 0.0, 1.0);
  float F1 = fresnelSchlick(cos1);

  // --- Opaque Glossy Black Eyes seated cleanly on the front glass surface ---
  float eyeMask = 0.0;
  vec3 eyeColor = vec3(0.0);
  float eyeBezel = 0.0;
  if (isCapsule == 0) {
    vec2 eyeUV;
    vec3 local;
    float dEye = socketDistance(p1, n1, eyeUV, local);
    if (dEye < 1.8) {
      float lip = smoothstep(0.95, 0.04, dEye) * smoothstep(-0.06, 0.18, dEye);
      float lowerRight = smoothstep(-0.25, 0.85, local.y * 0.80 + local.x * 0.45);
      eyeBezel = lip * lowerRight;

      if (dEye < 0.35) {
        vec2 curve = clamp(local.xy * 0.90, vec2(-0.96), vec2(0.96));
        vec3 dome = normalize(vec3(curve, sqrt(max(0.04, 1.0 - dot(curve, curve)))));
        vec3 beadN = normalize(view * dome);
        vec3 beadRefl = reflect(rdS, beadN);
        float beadSpec = softbox(beadRefl, vec3(-0.52, -0.68, 0.52), vec2(0.22, 0.28), 0.10, -0.35);
        eyeColor = ink * 0.12 + vec3(1.0) * (beadSpec * 1.45);
        float aa = max(0.10, pixelSize * 1.2);
        eyeMask = 1.0 - smoothstep(-aa * 0.5, aa * 0.5, dEye);
      }
    }
  }

  // --- 1. External Fresnel Reflection (crisp un-tinted HDR studio softboxes) ---
  vec3 reflDirS = reflect(rdS, n1S);
  vec3 extRefl = sampleOuterStudio(reflDirS, jewelTint);
  vec3 accum = extRefl * F1;

  // --- 2. Physical Internal Glass Path (Snell Refraction + Back-Wall Exit + Continuous Maxwell TIR) ---
  vec3 rayPos = p1 - n1 * 0.05;
  vec3 rayDir = refract(rd, n1, 1.0 / IOR);
  float weight = 1.0 - F1;
  float directTrans = 0.0;
  float tirEnergy = 0.0;

  if (length(rayDir) < 0.001) {
    rayDir = reflect(rd, n1);
    accum += sampleOuterStudio(view * rayDir, jewelTint) * weight;
  } else {
    rayDir = normalize(rayDir);
    vec3 pStart = rayPos + rayDir * 0.05;

    if (mapSDF(pStart) > 0.0) {
      // Sub-pixel razor-thin grazing edge: clean pass-through with no false bounce
      vec3 exitDirS = normalize(view * rayDir);
      vec3 envOut = sampleInternalStudio(p1S, exitDirS, jewelTint, 0.0);
      accum += envOut * weight;
      directTrans = weight * smoothstep(0.10, -0.70, exitDirS.z);
    } else {
      float s = 0.0;
      float sPrev = 0.0;
      float maxDist = max(halfDepth * 4.5, radius * 2.4);
      bool exited = false;

      for (int stepIdx = 0; stepIdx < 64; stepIdx++) {
        vec3 q = pStart + rayDir * s;
        float d = mapSDF(q);
        if (d > 0.0) {
          exited = true;
          break;
        }
        sPrev = s;
        s += max(-d * 0.82, 0.12);
        if (s > maxDist) break;
      }

      if (exited) {
        float lo = sPrev, hi = s;
        for (int bStep = 0; bStep < 5; bStep++) {
          float mid = 0.5 * (lo + hi);
          if (mapSDF(pStart + rayDir * mid) > 0.0) hi = mid;
          else lo = mid;
        }
        s = hi;
      }

      float totalPath = s + 0.06;
      vec3 pExit = pStart + rayDir * s;
      vec3 pExitS = view * (pExit - pivot);

      // Smooth optical thickness compression so thick bodies stay just as crystal-clear as thin ears
      float refScale = max(halfDepth * 2.2, 14.0);
      float opticalDist = totalPath / (refScale + totalPath * 0.30);
      vec3 beer = exp(-absorbSigma * opticalDist);

      if (!exited) {
        vec3 exitDirS = normalize(view * rayDir);
        accum += sampleInternalStudio(pExitS, exitDirS, jewelTint, 0.0) * beer * weight;
        directTrans = weight * smoothstep(0.10, -0.70, exitDirS.z);
      } else {
        vec3 nOut = calcNormalStride(pExit, 1.15);
        vec3 nIn = -nOut;
        vec3 reflDir = normalize(reflect(rayDir, nIn));
        vec3 reflEnv = sampleInternalStudio(pExitS, view * reflDir, jewelTint, 1.0);
        vec3 beerTIR = exp(-absorbSigma * (opticalDist * 1.22));

        vec3 exitDir = refract(rayDir, nIn, IOR);
        if (length(exitDir) < 0.001) {
          // Pure Total Internal Reflection (smoothly joined with F_exit -> 1.0 below!)
          tirEnergy = weight * 0.65;
          accum += reflEnv * beerTIR * weight;
        } else {
          exitDir = normalize(exitDir);
          // Exact Maxwell/Schlick Fresnel for glass->air using transmitted air-side cosine (zero TIR cliff!)
          float cosTrans = clamp(dot(exitDir, nOut), 0.0, 1.0);
          float F_exit = fresnelSchlick(cosTrans);

          vec3 exitDirS = normalize(view * exitDir);
          vec3 envOut = sampleInternalStudio(pExitS, exitDirS, jewelTint, 0.0);
          float exitWeight = weight * (1.0 - F_exit);
          float reflWeight = weight * F_exit;

          accum += envOut * beer * exitWeight + reflEnv * beerTIR * reflWeight;
          directTrans = exitWeight * smoothstep(0.10, -0.70, exitDirS.z);
          tirEnergy = reflWeight * 0.65;
        }
      }
    }
  }

  accum += mix(jewelTint, vec3(1.0), 0.55) * (eyeBezel * 1.05);

  float peak = max(accum.r, max(accum.g, accum.b));
  vec3 col = accum;
  if (peak > 0.0001) {
    float mapped = peak / (1.0 + peak * 0.48);
    col = accum * (mapped / peak);
    float whiteRoll = smoothstep(2.2, 5.2, peak);
    col = mix(col, vec3(mapped), whiteRoll * 0.80);
  }

  float lum = max(col.r, max(col.g, col.b));
  float edgeTransparency = mix(0.36, 0.68, pow(1.0 - cos1, 1.55));
  float alpha = clamp(
    edgeTransparency
    - 0.12 * clamp(directTrans, 0.0, 1.0)
    + 0.52 * smoothstep(0.16, 0.90, lum)
    + 0.16 * clamp(tirEnergy, 0.0, 1.0),
    0.28,
    0.98
  );

  if (eyeMask > 0.001) {
    float ePeak = max(eyeColor.r, max(eyeColor.g, eyeColor.b));
    vec3 eMapped = ePeak > 0.0001 ? eyeColor * ((ePeak / (1.0 + ePeak * 0.4)) / ePeak) : vec3(0.0);
    col = mix(col, eMapped, eyeMask);
    alpha = mix(alpha, 1.0, eyeMask);
  }

  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
  return vec4(col * alpha, alpha);
}

void main() {
  vec2 screenXY = vec2(vNdc.x, -vNdc.y) * radius;
  mat3 invView = transpose(view);

  float maxC = max(color.r, max(color.g, color.b));
  float minC = min(color.r, min(color.g, color.b));
  float sat = maxC > 0.001 ? (maxC - minC) / maxC : 0.0;
  vec3 pureHue = maxC > 0.05 ? (color / maxC) : vec3(0.88, 0.94, 0.97);
  vec3 jewelTint = mix(vec3(0.88, 0.94, 0.97), pureHue, clamp(sat * 1.08, 0.0, 1.0));
  vec3 transColor = mix(vec3(0.97), jewelTint, clamp(sat * 0.88, 0.0, 1.0));
  vec3 absorbSigma = -log(max(transColor, vec3(0.12))) * 0.62 + vec3(0.08);

  // Quick ray-probe near silhouette to trigger 2x2 rotated-grid supersampling (RGSS) on edges
  vec3 probePos = pivot + invView * vec3(screenXY, 0.0);
  float edgeDist = abs(mapSDF(probePos));

  if (pixelSize < 0.85 && edgeDist < max(2.2, pixelSize * 3.0)) {
    vec2 o1 = vec2( 0.375,  0.125) * pixelSize;
    vec2 o2 = vec2(-0.125,  0.375) * pixelSize;
    vec2 o3 = vec2(-0.375, -0.125) * pixelSize;
    vec2 o4 = vec2( 0.125, -0.375) * pixelSize;
    result = 0.25 * (
      traceRay(screenXY + o1, invView, jewelTint, absorbSigma) +
      traceRay(screenXY + o2, invView, jewelTint, absorbSigma) +
      traceRay(screenXY + o3, invView, jewelTint, absorbSigma) +
      traceRay(screenXY + o4, invView, jewelTint, absorbSigma)
    );
  } else {
    result = traceRay(screenXY, invView, jewelTint, absorbSigma);
  }
}`;var wl=!1;function Sl(e,n,t,o){let r=rt("glass",Ml,e,n,t,o);return!r&&!wl&&(wl=!0,console.warn("moodbots: glass is unavailable, drawing flat")),r}var kl={id:"glass",margin:3,render:(...e)=>Sl(...e)};var El=`${Et}

float hash31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise3(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash31(i + vec3(0,0,0)), hash31(i + vec3(1,0,0)), f.x),
        mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
        mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
    f.z
  );
}

float calcAO(vec3 pos, vec3 nor) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 1; i <= 4; i++) {
    float h = 0.55 * float(i);
    float d = mapSDF(pos + nor * h);
    occ += clamp(h - d, 0.0, h) * sca;
    sca *= 0.62;
  }
  return clamp(1.0 - 0.18 * occ, 0.45, 1.0);
}

vec4 shadeClay(vec2 screenXY, mat3 invView, vec3 baseLin, vec3 inkLin) {
  vec3 p1, rd;
  if (!marchSurface(screenXY, invView, p1, rd)) return vec4(0.0);

  vec3 n1 = calcNormal(p1);

  // Subtle world-space clay micro-grain that moves naturally with the sculpted body
  vec3 gp = p1 * 0.42;
  vec3 grain = vec3(
    noise3(gp + vec3(1.7, 0.0, 0.0)) - 0.5,
    noise3(gp + vec3(0.0, 3.1, 0.0)) - 0.5,
    noise3(gp + vec3(0.0, 0.0, 5.3)) - 0.5
  );
  vec3 nClay = normalize(n1 + grain * 0.055);
  vec3 nS = normalize(view * nClay);

  float ao = calcAO(p1, n1);
  vec3 viewDirS = vec3(0.0, 0.0, 1.0);
  float ndotv = clamp(dot(nS, viewDirS), 0.0, 1.0);

  // 3-point softbox studio wrap lighting for tactile matte clay
  vec3 keyL  = normalize(vec3(-0.46, -0.62, 0.64));
  vec3 fillL = normalize(vec3( 0.65, -0.25, 0.72));
  vec3 rimL  = normalize(vec3( 0.12, -0.78, -0.62));

  float wrapKey  = clamp((dot(nS, keyL)  + 0.48) / 1.48, 0.0, 1.0);
  float wrapFill = clamp((dot(nS, fillL) + 0.55) / 1.55, 0.0, 1.0);
  float rim      = pow(1.0 - ndotv, 2.6) * (0.45 + 0.55 * smoothstep(0.5, -0.7, nS.y));
  float backRim  = pow(clamp(dot(nS, rimL) * 0.5 + 0.5, 0.0, 1.0), 3.0) * pow(1.0 - ndotv, 1.8);

  // Subtle subsurface warmth on shadowed edges
  vec3 warmShadow = baseLin * baseLin * 0.36;
  vec3 diffuse =
    baseLin * (vec3(1.06, 1.02, 0.96) * wrapKey * 0.84 + vec3(0.86, 0.93, 1.04) * wrapFill * 0.32 + vec3(0.16)) +
    warmShadow * (1.0 - wrapKey) * 0.55;

  // Broad velvety matte sheen (distinctly clay, not glossy plastic)
  vec3 hKey = normalize(keyL + viewDirS);
  float sheen = pow(clamp(dot(nS, hKey), 0.0, 1.0), 10.0) * 0.10;
  vec3 col = diffuse * ao + mix(baseLin, vec3(1.0), 0.55) * (sheen + rim * 0.24 + backRim * 0.16);

  // Glossy lacquered eyes seated in soft clay dimples
  if (isCapsule == 0) {
    vec2 eyeUV;
    vec3 local;
    float dEye = socketDistance(p1, n1, eyeUV, local);
    if (dEye < 1.8) {
      float dimple = smoothstep(1.35, 0.05, dEye) * smoothstep(-0.08, 0.35, dEye);
      col *= (1.0 - dimple * 0.28);
      if (dEye < 0.35) {
        vec2 curve = clamp(local.xy * 0.92, vec2(-0.96), vec2(0.96));
        vec3 dome = normalize(vec3(curve, sqrt(max(0.04, 1.0 - dot(curve, curve)))));
        vec3 beadN = normalize(view * dome);
        vec3 beadRefl = reflect(vec3(0.0, 0.0, -1.0), beadN);
        float spec1 = softbox(beadRefl, vec3(-0.48, -0.65, 0.58), vec2(0.20, 0.24), 0.08, -0.30);
        float spec2 = softbox(beadRefl, vec3( 0.55,  0.42, 0.72), vec2(0.10, 0.10), 0.10,  0.20);
        vec3 eyeCol = inkLin * 0.16 + vec3(1.0) * (spec1 * 1.35 + spec2 * 0.38);
        float aa = max(0.10, pixelSize * 1.2);
        float eyeMask = 1.0 - smoothstep(-aa * 0.5, aa * 0.5, dEye);
        col = mix(col, eyeCol, eyeMask);
      }
    }
  }

  // Filmic tone curve + gamma
  col = col / (1.0 + col * 0.22);
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
  return vec4(col, 1.0);
}

void main() {
  vec2 screenXY = vec2(vNdc.x, -vNdc.y) * radius;
  mat3 invView = transpose(view);
  vec3 baseLin = pow(clamp(color, 0.0, 1.0), vec3(2.2));
  vec3 inkLin  = pow(clamp(ink, 0.0, 1.0), vec3(2.2));

  vec3 probePos = pivot + invView * vec3(screenXY, 0.0);
  float edgeDist = abs(mapSDF(probePos));

  if (pixelSize < 0.85 && edgeDist < max(2.2, pixelSize * 3.0)) {
    vec2 o1 = vec2( 0.375,  0.125) * pixelSize;
    vec2 o2 = vec2(-0.125,  0.375) * pixelSize;
    vec2 o3 = vec2(-0.375, -0.125) * pixelSize;
    vec2 o4 = vec2( 0.125, -0.375) * pixelSize;
    result = 0.25 * (
      shadeClay(screenXY + o1, invView, baseLin, inkLin) +
      shadeClay(screenXY + o2, invView, baseLin, inkLin) +
      shadeClay(screenXY + o3, invView, baseLin, inkLin) +
      shadeClay(screenXY + o4, invView, baseLin, inkLin)
    );
  } else {
    result = shadeClay(screenXY, invView, baseLin, inkLin);
  }
}
`;var Pl=!1;function Al(e,n,t,o){let r=rt("clay",El,e,n,t,o);return!r&&!Pl&&(Pl=!0,console.warn("moodbots: clay is unavailable, drawing flat")),r}var Rl={id:"clay",margin:3,render:(...e)=>Al(...e)};var zl=`${Et}

vec3 sampleChromeEnv(vec3 dirS, vec3 metalTint) {
  vec3 d = normalize(dirS);

  // Classic liquid-chrome studio horizon: bright arched sky, crisp dark horizon band, warm floor bounce
  float sky   = smoothstep( 0.08, -0.58, d.y);
  float band  = exp(-pow((d.y + 0.04) * 5.8, 2.0));
  float floorB = smoothstep( 0.06,  0.72, d.y);

  vec3 skyCol   = mix(vec3(0.86, 0.90, 0.96), vec3(1.0, 0.98, 0.95), smoothstep(-0.2, -0.9, d.y));
  vec3 darkBand = vec3(0.04, 0.05, 0.07);
  vec3 floorCol = mix(vec3(0.14, 0.15, 0.19), metalTint * 0.55, 0.48);

  vec3 col = mix(darkBand, skyCol, sky);
  col = mix(col, floorCol, floorB);
  col *= (1.0 - 0.72 * band);

  // Crisp studio softboxes for liquid-metal specular arcs
  float topStrip   = softbox(d, vec3(-0.36, -0.78, -0.50), vec2(0.85, 0.14), 0.06, -0.32);
  float sideLeft   = softbox(d, vec3(-0.90, -0.14, -0.40), vec2(0.12, 0.44), 0.06,  0.10);
  float sideRight  = softbox(d, vec3( 0.84, -0.22, -0.48), vec2(0.11, 0.48), 0.06, -0.12);
  float bottomRim  = softbox(d, vec3( 0.25,  0.72, -0.64), vec2(0.65, 0.12), 0.09,  0.22);

  col += vec3(1.0) * (topStrip * 2.8 + sideLeft * 1.9 + sideRight * 2.1);
  col += mix(vec3(0.92, 0.96, 1.0), metalTint, 0.45) * (bottomRim * 1.35);
  return col;
}

vec4 shadeChrome(vec2 screenXY, mat3 invView, vec3 metalF0, vec3 inkLin) {
  vec3 p1, rd;
  if (!marchSurface(screenXY, invView, p1, rd)) return vec4(0.0);

  vec3 n1 = calcNormal(p1);
  vec3 nS = normalize(view * n1);
  vec3 rdS = vec3(0.0, 0.0, -1.0);
  float cos1 = clamp(dot(-rdS, nS), 0.0, 1.0);

  // Conductor Schlick Fresnel tinted by metalF0
  vec3 F = metalF0 + (vec3(1.0) - metalF0) * pow(1.0 - cos1, 5.0);
  vec3 reflDir = reflect(rdS, nS);
  vec3 env = sampleChromeEnv(reflDir, metalF0);

  // Slight blurred secondary reflection for subtle brushed sheen
  vec3 envSoft = sampleChromeEnv(normalize(reflDir + vec3(0.0, -0.12, 0.0)), metalF0);
  vec3 col = mix(env, envSoft, 0.22) * F;

  // Crisp bright Fresnel grazing rim
  float rim = pow(1.0 - cos1, 3.2);
  col += mix(metalF0, vec3(1.0), 0.72) * rim * 0.48;

  // Recessed glossy dark eyes with metallic bezel highlight
  if (isCapsule == 0) {
    vec2 eyeUV;
    vec3 local;
    float dEye = socketDistance(p1, n1, eyeUV, local);
    if (dEye < 1.8) {
      float lip = smoothstep(1.05, 0.08, dEye) * smoothstep(-0.04, 0.22, dEye);
      float lowerRight = smoothstep(-0.25, 0.85, local.y * 0.80 + local.x * 0.45);
      col += mix(metalF0, vec3(1.0), 0.65) * (lip * lowerRight * 0.95);
      col *= (1.0 - lip * (1.0 - lowerRight) * 0.45);

      if (dEye < 0.35) {
        vec2 curve = clamp(local.xy * 0.90, vec2(-0.96), vec2(0.96));
        vec3 dome = normalize(vec3(curve, sqrt(max(0.04, 1.0 - dot(curve, curve)))));
        vec3 beadN = normalize(view * dome);
        vec3 beadRefl = reflect(rdS, beadN);
        float spec = softbox(beadRefl, vec3(-0.50, -0.68, 0.54), vec2(0.20, 0.26), 0.08, -0.32);
        vec3 eyeCol = inkLin * 0.10 + vec3(1.0) * (spec * 1.65);
        float aa = max(0.10, pixelSize * 1.2);
        float eyeMask = 1.0 - smoothstep(-aa * 0.5, aa * 0.5, dEye);
        col = mix(col, eyeCol, eyeMask);
      }
    }
  }

  // ACES-like highlight rolloff so metallic glints gleam cleanly
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
  return vec4(col, 1.0);
}

void main() {
  vec2 screenXY = vec2(vNdc.x, -vNdc.y) * radius;
  mat3 invView = transpose(view);

  float maxC = max(color.r, max(color.g, color.b));
  float minC = min(color.r, min(color.g, color.b));
  float sat = maxC > 0.001 ? (maxC - minC) / maxC : 0.0;
  vec3 pureHue = maxC > 0.05 ? pow(color / maxC, vec3(1.6)) : vec3(0.86, 0.89, 0.94);
  vec3 metalF0 = mix(vec3(0.84, 0.87, 0.92), mix(vec3(0.95), pureHue, 0.72), clamp(sat * 1.05, 0.0, 1.0));
  vec3 inkLin  = pow(clamp(ink, 0.0, 1.0), vec3(2.2));

  vec3 probePos = pivot + invView * vec3(screenXY, 0.0);
  float edgeDist = abs(mapSDF(probePos));

  if (pixelSize < 0.85 && edgeDist < max(2.2, pixelSize * 3.0)) {
    vec2 o1 = vec2( 0.375,  0.125) * pixelSize;
    vec2 o2 = vec2(-0.125,  0.375) * pixelSize;
    vec2 o3 = vec2(-0.375, -0.125) * pixelSize;
    vec2 o4 = vec2( 0.125, -0.375) * pixelSize;
    result = 0.25 * (
      shadeChrome(screenXY + o1, invView, metalF0, inkLin) +
      shadeChrome(screenXY + o2, invView, metalF0, inkLin) +
      shadeChrome(screenXY + o3, invView, metalF0, inkLin) +
      shadeChrome(screenXY + o4, invView, metalF0, inkLin)
    );
  } else {
    result = shadeChrome(screenXY, invView, metalF0, inkLin);
  }
}
`;var Tl=!1;function Ll(e,n,t,o){let r=rt("chrome",zl,e,n,t,o);return!r&&!Tl&&(Tl=!0,console.warn("moodbots: chrome is unavailable, drawing flat")),r}var Cl={id:"chrome",margin:3,render:(...e)=>Ll(...e)};var Fl=`${Et}

vec4 shadeHolo(vec2 screenXY, mat3 invView, vec3 holoTint, vec3 altTint) {
  vec3 p1, rd;
  if (!marchSurface(screenXY, invView, p1, rd)) return vec4(0.0);

  vec3 n1 = calcNormal(p1);
  vec3 nS = normalize(view * n1);
  float cos1 = clamp(dot(vec3(0.0, 0.0, 1.0), nS), 0.0, 1.0);

  // Luminous electric Fresnel shell: glowing translucent core, blazing neon edge
  float fresnel = pow(1.0 - cos1, 1.55);
  float rimHot  = pow(1.0 - cos1, 3.0);

  // Unmistakable horizontal CRT scanlines (scaled in viewBox space so density is steady at every size)
  float scanWave = sin((screenXY.y + radius) * 1.15 * 3.14159);
  float scan = 0.46 + 0.54 * smoothstep(-0.35, 0.45, scanWave);
  // Secondary slow hologram band across the body
  float sweep = 0.85 + 0.30 * smoothstep(-0.2, 0.8, sin((screenXY.y - screenXY.x * 0.25) * 0.14));

  // Analogous iridescent shift (keeps saturation blazing instead of canceling complementary hues)
  float shift = clamp(0.5 + 0.5 * (nS.x * 0.75 - nS.y * 0.55), 0.0, 1.0);
  vec3 irid = mix(holoTint, altTint, shift * 0.42);

  vec3 keyL = normalize(vec3(-0.45, -0.60, 0.66));
  float spec = pow(clamp(dot(nS, normalize(keyL + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 14.0);

  vec3 col =
    holoTint * (0.62 + 0.42 * cos1) * sweep +
    irid * (fresnel * 2.45) +
    mix(irid, vec3(1.0), 0.55) * (rimHot * 1.65 + spec * 0.65);
  col *= scan;

  float alpha = clamp(0.42 + fresnel * 0.54 + rimHot * 0.18, 0.38, 0.96) * (0.68 + 0.32 * scan);

  // Glowing neon visor eyes with crisp halo bloom
  if (isCapsule == 0) {
    vec2 eyeUV;
    vec3 local;
    float dEye = socketDistance(p1, n1, eyeUV, local);
    if (dEye < 2.6) {
      float halo = exp(-max(dEye, 0.0) * 1.15) * 0.95;
      col += mix(holoTint, vec3(1.0), 0.60) * halo;
      alpha = clamp(alpha + halo * 0.52, 0.0, 0.99);

      if (dEye < 0.35) {
        float aa = max(0.10, pixelSize * 1.2);
        float eyeMask = 1.0 - smoothstep(-aa * 0.5, aa * 0.5, dEye);
        vec3 visorCore = mix(vec3(1.0), holoTint, 0.22) * 1.65;
        col = mix(col, visorCore, eyeMask);
        alpha = mix(alpha, 0.99, eyeMask);
      }
    }
  }

  float peak = max(col.r, max(col.g, col.b));
  if (peak > 0.0001) {
    float mapped = peak / (1.0 + peak * 0.26);
    col *= mapped / peak;
  }
  col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
  return vec4(col * alpha, alpha);
}

void main() {
  vec2 screenXY = vec2(vNdc.x, -vNdc.y) * radius;
  mat3 invView = transpose(view);

  // Electric neon hue: neutral colors glow sci-fi cyan; saturated colors keep rich neon chroma
  float maxC = max(color.r, max(color.g, color.b));
  float minC = min(color.r, min(color.g, color.b));
  float sat = maxC > 0.001 ? (maxC - minC) / maxC : 0.0;
  vec3 pureHue = maxC > 0.05 ? pow(color / maxC, vec3(1.35)) : vec3(0.08, 0.92, 1.0);
  vec3 holoTint = mix(vec3(0.08, 0.92, 1.0), pureHue, clamp(sat * 1.15, 0.0, 1.0));
  // Analogous vibrant neighbor (warm colors shift toward hot magenta/gold, cool colors shift toward electric violet/cyan)
  vec3 warmAlt = vec3(1.0, 0.24, 0.72);
  vec3 coolAlt = vec3(0.32, 0.58, 1.0);
  vec3 altTint = mix(coolAlt, warmAlt, smoothstep(0.35, 0.85, holoTint.r));

  vec3 probePos = pivot + invView * vec3(screenXY, 0.0);
  float edgeDist = abs(mapSDF(probePos));

  if (pixelSize < 0.85 && edgeDist < max(2.2, pixelSize * 3.0)) {
    vec2 o1 = vec2( 0.375,  0.125) * pixelSize;
    vec2 o2 = vec2(-0.125,  0.375) * pixelSize;
    vec2 o3 = vec2(-0.375, -0.125) * pixelSize;
    vec2 o4 = vec2( 0.125, -0.375) * pixelSize;
    result = 0.25 * (
      shadeHolo(screenXY + o1, invView, holoTint, altTint) +
      shadeHolo(screenXY + o2, invView, holoTint, altTint) +
      shadeHolo(screenXY + o3, invView, holoTint, altTint) +
      shadeHolo(screenXY + o4, invView, holoTint, altTint)
    );
  } else {
    result = shadeHolo(screenXY, invView, holoTint, altTint);
  }
}
`;var $l=!1;function Dl(e,n,t,o){let r=rt("hologram",Fl,e,n,t,o);return!r&&!$l&&($l=!0,console.warn("moodbots: hologram is unavailable, drawing flat")),r}var Il={id:"hologram",margin:3,render:(...e)=>Dl(...e)};var _l=`${Et}

float bayer4(vec2 cell) {
  int x = int(mod(cell.x, 4.0));
  int y = int(mod(cell.y, 4.0));
  int idx = y * 4 + x;
  if (idx == 0)  return  0.0 / 16.0;
  if (idx == 1)  return  8.0 / 16.0;
  if (idx == 2)  return  2.0 / 16.0;
  if (idx == 3)  return 10.0 / 16.0;
  if (idx == 4)  return 12.0 / 16.0;
  if (idx == 5)  return  4.0 / 16.0;
  if (idx == 6)  return 14.0 / 16.0;
  if (idx == 7)  return  6.0 / 16.0;
  if (idx == 8)  return  3.0 / 16.0;
  if (idx == 9)  return 11.0 / 16.0;
  if (idx == 10) return  1.0 / 16.0;
  if (idx == 11) return  9.0 / 16.0;
  if (idx == 12) return 15.0 / 16.0;
  if (idx == 13) return  7.0 / 16.0;
  if (idx == 14) return 13.0 / 16.0;
  return 5.0 / 16.0;
}

void main() {
  vec2 screenXY = vec2(vNdc.x, -vNdc.y) * radius;
  mat3 invView = transpose(view);

  float grid = isCapsule == 1 ? 14.0 : 32.0;
  float cell = (2.0 * radius) / grid;
  vec2 cellIdx = floor((screenXY + radius) / cell);
  vec2 qXY = (cellIdx + 0.5) * cell - radius;

  vec3 pHit, rd;
  bool hit = marchSurface(qXY, invView, pHit, rd);

  if (!hit) {
    // 1-pixel crisp silhouette outline if any orthogonal neighbor pixel hits the body
    vec3 tmpP, tmpRd;
    bool edge =
      marchSurface(qXY + vec2( cell, 0.0), invView, tmpP, tmpRd) ||
      marchSurface(qXY + vec2(-cell, 0.0), invView, tmpP, tmpRd) ||
      marchSurface(qXY + vec2(0.0,  cell), invView, tmpP, tmpRd) ||
      marchSurface(qXY + vec2(0.0, -cell), invView, tmpP, tmpRd);
    if (!edge) {
      result = vec4(0.0);
      return;
    }
    vec3 outlineCol = mix(color * 0.28, ink * 0.78, 0.62);
    result = vec4(outlineCol, 1.0);
    return;
  }

  vec3 n1 = calcNormal(pHit);
  vec3 n1S = normalize(view * n1);

  // Check crisp pixel eyes
  if (isCapsule == 0) {
    vec2 eyeUV;
    vec3 local;
    float dEye = socketDistance(pHit, n1, eyeUV, local);
    if (dEye < 0.36) {
      // Crisp 1-pixel specular twinkle in upper-left of tall open eyes
      bool glint = local.z > 0.45 && local.x < -0.10 && local.x > -0.75 && local.y < -0.18 && local.y > -0.78 && dEye < -0.15;
      vec3 eyeCol = glint ? vec3(0.97) : ink * 0.92;
      result = vec4(eyeCol, 1.0);
      return;
    }
  }

  // Retro 4-band cel shading + 4x4 Bayer ordered dithering
  vec3 keyL = normalize(vec3(-0.42, -0.58, 0.70));
  float ndotl = clamp(dot(n1S, keyL) * 0.52 + 0.48, 0.0, 1.0);
  float dither = (bayer4(cellIdx) - 0.5) * 0.14;
  float tone = clamp(ndotl + dither, 0.0, 1.0);

  vec3 shadowDeep = mix(color * 0.48, vec3(0.08, 0.06, 0.16), 0.18);
  vec3 shadowMid  = color * 0.76;
  vec3 midBase    = color;
  vec3 highlight  = mix(color, vec3(1.0, 0.99, 0.95), 0.34);

  vec3 col;
  if (tone < 0.30) col = shadowDeep;
  else if (tone < 0.56) col = shadowMid;
  else if (tone < 0.80) col = midBase;
  else col = highlight;

  // Crisp pixel specular sparkle on dome highlight
  vec3 halfV = normalize(keyL + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(0.0, dot(n1S, halfV)), 20.0);
  if (spec > 0.62) {
    col = mix(col, vec3(1.0), 0.65);
  }

  result = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;var Yl=!1;function Ol(e,n,t,o){let r=rt("pixel",_l,e,n,t,o);return!r&&!Yl&&(Yl=!0,console.warn("moodbots: pixel is unavailable, drawing flat")),r}var Xl={id:"pixel",margin:4,render:(...e)=>Ol(...e)};var Nl={flat:void 0,fluffy:ml,glass:kl,clay:Rl,chrome:Cl,holo:Il,pixel:Xl},Bl,Vl=(Bl=window.__DEFS__)!=null?Bl:{},bn=new Map;function Vm(e,n,t,o,r,a){var f;let s=document.getElementById(e);if(!s)return!1;let i=Vl[n];if(!i)return!1;let l=!!a,c=(f=Nl[t])!=null?f:void 0,u=bn.get(e);if(u&&u.shape===n&&u.still===l)return(u.material!==t||u.color!==o||u.state!==r)&&(u.avatar.update({material:c,color:o,state:r,still:l}),u.material=t,u.color=o,u.state=r),!0;if(u){try{u.avatar.destroy()}catch{}bn.delete(e),s.innerHTML=""}let m=Kr(s,{definition:i,color:o,material:c,state:r,still:l});return bn.set(e,{avatar:m,shape:n,material:t,color:o,state:r,still:l}),!0}function Um(e){let n=bn.get(e);if(n){try{n.avatar.destroy()}catch{}bn.delete(e)}let t=document.getElementById(e);return t&&(t.innerHTML=""),!0}function Gm(e){let n=bn.get(e);return n?[n.shape,n.material,n.color,n.state].join("|"):""}window.WiXis={show:Vm,release:Um,state:Gm,materials:Object.keys(Nl),shapes:Object.keys(Vl)};})();
