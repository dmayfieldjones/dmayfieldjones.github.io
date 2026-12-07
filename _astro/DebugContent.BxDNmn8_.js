import{r as e,t}from"./react.C1VktWof.js";import{t as n}from"./jsx-runtime._2bRE77D.js";var r=e(t(),1),i=n();function a(){let[e,t]=(0,r.useState)(`Loading...`);return(0,r.useEffect)(()=>{(async()=>{try{let e=await fetch(`/data/balloon5.csv`),n=await e.text(),r=n.split(`
`).slice(0,5);t(`
          Fetch Status: ${e.status} ${e.ok?`OK`:`ERROR`}
          Text Length: ${n.length}
          First 5 lines:
          ${r.join(`
`)}

          Current time: ${new Date().toLocaleString()}
        `)}catch(e){t(`Error: ${e}`)}})()},[]),(0,i.jsxs)(`main`,{className:`content-wrapper`,children:[(0,i.jsx)(`h1`,{children:`Debug Page`}),(0,i.jsx)(`pre`,{style:{whiteSpace:`pre-wrap`,background:`#f0f0f0`,padding:`20px`},children:e})]})}export{a as default};