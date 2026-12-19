import React from "react"
export function Art(){
return <svg className="art" viewBox="0 0 360 210" aria-hidden="true">
<defs>
<linearGradient id="pink" x2="0.3" y2="1"><stop stopColor="#ffe1e9"/><stop offset="1" stopColor="#db759d"/></linearGradient>
<linearGradient id="cream" x2="0" y2="1"><stop stopColor="#fffdf7"/><stop offset="1" stopColor="#f2d9bd"/></linearGradient>
<linearGradient id="leaf"><stop stopColor="#859985"/><stop offset="1" stopColor="#bbc2a0"/></linearGradient>
</defs>
<ellipse cx="187" cy="188" rx="143" ry="10" fill="#ca668a" opacity=".13"/>
<g stroke="#877b63" strokeWidth="2" fill="none"><path d="M195 162Q202 85 283 26M221 90Q235 62 226 26M235 71Q257 61 307 69M122 175Q100 92 49 73"/></g>
{[[268,40,8],[247,58,-105],[237,69,155],[230,55,210],[219,96,-86],[281,66,-57],[282,66,44],[96,125,185],[79,102,-106],[86,110,-62]].map(([x,y,r],i)=><path key={i} transform={'translate('+x+' '+y+') rotate('+r+')'} d="M0 0Q6 -20 32 -10Q15 5 0 0" fill="url(#leaf)"/>)}
{[[280,29,1],[227,34,.76],[303,70,.72],[60,81,.8],[260,79,.48],[94,119,.52]].map(([x,y,r],i)=><g key={i} transform={'translate('+x+' '+y+') scale('+r+')'}>{[0,72,144,216,288].map(a=><ellipse key={a} rx="10" ry="14" cy="-10" transform={'rotate('+a+')'} fill="url(#pink)" stroke="#faadc5"/>)}<circle r="5" fill="#cf8747"/></g>)}
{['#ae536f','#819986','#c36687'].map((c,i)=><g key={c} transform={'translate('+(86+10*i)+' '+(157-i*28)+') rotate('+(i===1?-4:2)+' 90 14)'}>
<path d="M185 0H13Q-7 14 13 30H185Z" fill={c}/><path d="M83 4H185Q176 15 185 26H83Q72 15 83 4" fill="url(#cream)"/><path d="M90 11H181M85 20H179" stroke="#dbbda9"/><path d="M18 2V28M22 2V28M64 2V28" stroke="#f5d099" strokeWidth="2"/><path d="M41 7L47 15L41 22L35 15Z" fill="#f9d59c"/></g>)}
<path d="M132 100L105 63Q154 54 182 91Q198 64 254 62L229 103L180 113Z" fill="#b65d7a"/>
<path d="M181 108Q149 85 130 95L107 56Q153 50 181 86Q205 52 251 55L231 94Q210 88 181 108" fill="url(#cream)" stroke="#d7a782"/>
<path d="M181 106V85M120 64Q151 61 174 87M240 63Q212 65 189 87M127 73Q152 71 173 92M232 72Q213 72 190 93" stroke="#dcbda6" fill="none"/>
<path d="M206 139L205 171L212 165L219 171V139" fill="#e29886"/>
{[[72,35],[307,129],[153,23],[42,153]].map(([x,y])=><path key={x} transform={'translate('+x+' '+y+')'} d="M0 -10Q0 0 8 0Q0 0 0 10Q0 0 -8 0Q0 0 0 -10" fill="#d79856"/>)}
</svg>}
