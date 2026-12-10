// Usage: node scripts/check-contrast.mjs  -- WCAG AA check of the design tokens (keep in sync with globals.css)
const hsl = (h, s, l) => { s/=100; l/=100; const k=n=>(n+h/30)%12, a=s*Math.min(l,1-l);
  return [0,8,4].map(n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)))).map(v=>v*255); };
const lum = ([r,g,b]) => { const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4}; return .2126*f(r)+.7152*f(g)+.0722*f(b); };
const ratio = (a,b) => { const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p); return (x+.05)/(y+.05); };
const mix = (fg,bg,a) => fg.map((v,i)=>v*a+bg[i]*(1-a));
export const light = {
  background:[38,45,97], foreground:[24,30,11], card:[0,0,100],
  primary:[19,82,36], "primary-foreground":[0,0,100],
  secondary:[36,40,92], "secondary-foreground":[24,30,16],
  muted:[36,30,94], "muted-foreground":[25,12,36],
  accent:[40,70,90], "accent-foreground":[24,40,20],
  destructive:[0,68,40], "destructive-foreground":[0,0,100],
  peacock:[190,75,23], leaf:[150,60,26], indigo:[232,48,38], terracotta:[12,60,38], saffron:[30,100,28],
};
export const dark = {
  background:[24,22,8], foreground:[38,40,94], card:[24,20,11],
  primary:[28,92,60], "primary-foreground":[24,40,8],
  muted:[24,14,15], "muted-foreground":[32,14,68],
  destructive:[0,70,62], "destructive-foreground":[24,40,8],
};
const causes = { blood:[352,70,38], food:[28,90,30], clothes:[285,45,38], education:[225,60,40], environment:[145,60,26], health:[185,70,25], animals:[40,85,27], community:[330,55,38] };
const rows = [];
const chk = (n,fg,bg,min=4.5)=>{ const r=ratio(hsl(...fg),hsl(...bg)); rows.push([n,r.toFixed(2),r>=min?"PASS":"FAIL"]); };
const L=light, D=dark;
chk("L foreground / background",L.foreground,L.background);
chk("L foreground / card",L.foreground,L.card);
chk("L primary-fg / primary",L["primary-foreground"],L.primary);
chk("L primary text / background",L.primary,L.background);
chk("L secondary-fg / secondary",L["secondary-foreground"],L.secondary);
chk("L muted-fg / background",L["muted-foreground"],L.background);
chk("L muted-fg / muted",L["muted-foreground"],L.muted);
chk("L accent-fg / accent",L["accent-foreground"],L.accent);
chk("L destructive-fg / destructive",L["destructive-foreground"],L.destructive);
chk("L destructive text / background",L.destructive,L.background);
for (const k of ["peacock","leaf","indigo","terracotta","saffron"]) chk(`L ${k} text / background`,L[k],L.background);
chk("D foreground / background",D.foreground,D.background);
chk("D primary-fg / primary",D["primary-foreground"],D.primary);
chk("D primary text / background",D.primary,D.background);
chk("D muted-fg / background",D["muted-foreground"],D.background);
chk("D destructive-fg / destructive",D["destructive-foreground"],D.destructive);
chk("D destructive text / background",D.destructive,D.background);
const bgL=hsl(...L.background);
for (const [k,v] of Object.entries(causes)) { const t=mix(hsl(...v),bgL,0.12); const r=ratio(hsl(...v),t); rows.push([`L cause-${k} on 12% tint`,r.toFixed(2),r>=4.5?"PASS":"FAIL"]); }
console.log("pair | ratio | AA\n"+rows.map(r=>r.join(" | ")).join("\n"));
if (rows.some(r=>r[2]==="FAIL")) process.exitCode=1;
