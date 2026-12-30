'use strict';
const glyphs={
 new:'M13 3H5v18h14V9z M13 3v6h6 M9 14h6m-3-3v6',
 folder:'M3 18V5h7l2 3h8v3 M3 20l2-9h17l-3 9Z',
 save:'M5 3h11l5 5v13H3V3z M8 3v6h7V3 M7 21v-7h10v7',
 edit:'M14 5l5 5 M3 21l5-1L21 7l-4-4L4 16z',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 2.8c-1 .4-1 1-1 2 M12 17h.01',
 export:'M12 15V3 M7 8l5-5 5 5 M4 14v6h16v-6',
 heart:'M12 21 3.8 13C-2 6.5 6.2 0 12 6.5 17.8 0 26 6.5 20.2 13Z',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 chevron:'M6 9l6 6 6-6',sort:'M3 5h12 M3 10h9M3 15h6M17 9v11m-4-4 4 4 4-4',
 undo:'M9 5 3 11l6 6 M4 11h10a6 6 0 0 1 6 6v2',redo:'M15 5l6 6-6 6M20 11H10a6 6 0 0 0-6 6v2',
 wide:'M2 5h20v14H2Z',tall:'M6 2h12v20H6Z',play:'M6 3.8 20 12 6 20.2Z',pause:'M6 4h4v16H6zM14 4h4v16h-4z',
 prev:'M18 5 8 12l10 7Z M5 5v14', next:'M6 5l10 7-10 7Z M19 5v14',
 expand:'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6',shrink:'M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6',
 loop:'M3 11V8q0-2 3-2h13m-3-3 3 3-3 3M21 13v3q0 2-3 2H5m3 3-3-3 3-3',
 film:'M2 4h20v16H2zM6 4v16m12-16v16M2 9h4m12 0h4M2 15h4m12 0h4',
 type:'M4 8V4h16v4M12 4v16M8 20h8',image:'M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5M17 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
 sound:'M3 10v4m4-8v12m5-15v18m5-14v10m4-8v6',
 lines:'M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1',
 reset:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
 drop:'M14 6l3-3a3 3 0 0 1 4 4l-3 3M11 5l8 8M13 7 4 16v4h4l9-9',
 mic:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z M5 10v1a7 7 0 0 0 14 0v-1M12 18v4M9 22h6',
 close:'M5 5l14 14M19 5 5 19',
 check:'M4 12l5 5L20 6',plus:'M4 12h16M12 4v16', arrow:'M8 4l8 8-8 8',
 captions:'M2 5h20v14H2zM5 11h5M5 15h2M10 15h9M14 11h5',
};
function icon(el,key){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const p=document.createElementNS(svg.namespaceURI,'path');
  p.setAttribute('d',glyphs[key]);if(['play','pause','prev','next'].includes(key))p.setAttribute('fill','currentColor');
  svg.append(p);el.replaceChildren(svg);return el;
}
document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon));

