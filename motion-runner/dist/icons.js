const paths={
  run:'M15 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4M5 11l3-3 5 1 3 4 5-2M13 9l-3 6 5 2 1 5M10 15l-3 5H2',
  pad:'M7 5h10q4 0 5 11 0 6-6 0H8q-6 6-6 0Q3 5 7 5ZM6 11h4M8 9v4M15 12h.1M18 10h.1',
  cup:'M6 3h12v6a6 6 0 0 1-12 0ZM6 5H2q0 7 5 7M18 5h4q0 7-5 7M12 15v6M7 21h10',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 4 3l-1 1v1M12 17h.1',
  sound:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q6 7 0 14',
  mute:'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6',
  full:'M4 9V4h5M15 4h5v5M4 15v5h5M15 20h5v-5',
  home:'M2 11 12 3l10 8M5 9v12h5v-6h4v6h5V9',
  pause:'M8 5v14M16 5v14',left:'M20 12H4l7-7m-7 7 7 7',right:'M4 12h16l-7 7m7-7-7-7',
  up:'M12 21V3l-7 7m7-7 7 7',down:'M12 3v18l-7-7m7 7 7-7',move:'M2 12h20m-6-6 6 6-6 6M8 6l-6 6 6 6',
  heart:'M12 21C-8 7 7-1 12 7 17-1 32 7 12 21Z',
  shield:'M12 2 3 6q0 13 9 16 9-3 9-16Z',
  hand:'M7 13V6a1.6 1.6 0 0 1 3 0v5-7a1.6 1.6 0 0 1 3 0v7-6a1.6 1.6 0 0 1 3 0v6-3a1.6 1.6 0 0 1 3 0v7q0 7-7 7-3 0-5-3l-4-6q0-3 4 0Z',
  star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z'
};
export const icon=id=>'<svg viewBox="0 0 24 24" fill="'+(['heart','shield','star'].includes(id)?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(id==='pause'?4:2.15)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[id]+'"/></svg>';
for(const i of document.querySelectorAll('[data-icon]'))i.innerHTML=icon(i.dataset.icon);
