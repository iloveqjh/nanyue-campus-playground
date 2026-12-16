const icons={
 person:'<circle cx="13" cy="4.2" r="2"/><path d="m7 12 2-3.2L13 7l2 4 4 2m-6-5-2 7-4 6m4-7 4 2.5 1.1 4.5"/>',
 eye:'<path d="M2 12C7 2 17 2 22 12 17 22 7 22 2 12Z"/><circle cx="12" cy="12" r="3.25"/>',
 fly:'<path d="M21 3 3 10l7.75 3.25L14 21 21 3ZM10.75 13.25 21 3"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
 sunset:'<path d="M2 17h20M6 21h12M12 2v3M4 6l2 2m12 0 2-2M2 12h1m18 0h1M6 17a6 6 0 1112 0"/>',
 moon:'<path d="M21 15A9.4 9.4 0 019 3a9.5 9.5 0 1012 12Z"/>',
 camera:'<rect x="2" y="6" width="20" height="15" rx="3"/><path d="m7 6 2-3h6l2 3"/><circle cx="12" cy="13.3" r="4"/>',
 settings:'<path d="M3 6h3m4 0h11M3 12h10m4 0h4M3 18h4m4 0h10"/><circle cx="8" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="9" cy="18" r="2"/>',
 expand:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
 contract:'<path d="M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5"/>',
 aim:'<circle cx="12" cy="12" r="7.7"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/><circle cx="12" cy="12" r="1.1"/>',
 help:'<circle cx="12" cy="12" r="9.4"/><path d="M9.4 9a2.7 2.7 0 1 1 4.5 2.1c-1.5 1-1.9 1.1-1.9 2.65M12 17h.01"/>',
 x:'<path d="m6 6 12 12M6 18 18 6"/>',
 next:'<path d="m9 5 7 7-7 7"/>',up:'<path d="M12 21V4M5 11l7-7 7 7"/>',down:'<path d="M12 3v17M5 13l7 7 7-7"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
 north:'<path d="M12 2 3 22l9-5 9 5Z"/><path fill="currentColor" d="M12 2 3 22l9-5Z"/>',
 undo:'<path d="M8 4 3 9l5 5M3 9h11a6 6 0 0 1 0 12H9"/>',
 reset:'<path d="M3 3v6h6M3.4 9a9.1 9.1 0 1 1 0 6"/>',
 toss:'<path d="M3 17C8 3 14 3 21 11m-6-1 6 1-1-6"/><circle cx="6" cy="18" r="3"/>'
}
icons.slow='<circle cx="12" cy="12" r="9.4"/><path d="M12 6v6l4 2M3 3l2 2"/>'
export const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>'
export const toolkit=[
 ['hand','抓取','单击拿起或放下 · 按住拖动','<g stroke="currentColor" stroke-width="2.1"><path d="M12 28c-4-5-6-8-8-11-2-4 2-5 4-3l4 4V6c0-3 4-3 4 0v8-11c0-3 4-3 4 0v11-9c0-3 4-3 4 0v10-6c0-3 4-3 4 0v9c0 5-2 8-4 10Z" transform="translate(1 1)"/></g>'],
 ['carve','拆解','拆解魔方 · 点墙面、围网或物件 · Z 撤销','<g stroke-width="1.5"><path d="M2 10 14 4l5 3-6 4 2 3-6-2L2 10" fill="#e4eee9"/><path d="M2 10v12l9 6 1-8-4-2 3-4Z" fill="#7fb7b0"/><path d="m15 28 2-9-2-4 5-1 1-5 7 3v10Z" fill="#b8dbce"/><path d="m23 6 4-5m0 6 4-1" stroke="#ffd47c" stroke-width="2.5"/></g>'],
 ['ball','篮球','点地面放下 · 再点篮球拿起','<g stroke="#663327" stroke-width="1.65"><circle cx="16" cy="16" r="13" fill="#fc8843"/><path d="M6 8a13 13 0 0 0 22 12c-3 10-16 13-23 2Z" fill="#d95324" stroke="none"/><path d="M5 23 27 9M9 5l14 22M4 13q13 4 14 16M14 3q0 11 14 15"/></g>'],
 ['crate','木箱','点选位置放置 · 可抓起、堆叠或抛出','<g stroke="#865438" stroke-width="1.1"><path d="M3 9 16 3l13 6-13 6Z" fill="#f9d194"/><path d="M3 9v15l13 6V15Z" fill="#d7975f"/><path d="M16 15v15l13-6V9Z" fill="#b97647"/><path d="m6 13 7 12M6 22l7-6m6 0 7 6M19 25l7-13M9 7l13 6" stroke="#ffdaa4" stroke-width="2.4"/></g>'],
 ['block','砖块','点地面放置砖块 · 可叠成矮墙','<g stroke="#8b3924" stroke-width="1"><path d="M1 16v7l11 6v-7L1 16" fill="#ba5534"/><path d="m12 29 18-9v-7l-18 9Z" fill="#a84023"/><path d="m1 16 18-9 11 6-18 9Z" fill="#f48f5c"/><path d="m2 16 10 5 17-8" stroke="#ffc19b"/></g>'],
 ['plank','木板','点选位置放置一块长木板','<g stroke="#815538" stroke-width="1"><path d="m1 19 22-13 8 4-22 14Z" fill="#f7d9aa"/><path d="M1 19v4l8 4v-3Z" fill="#a46641"/><path d="m9 24 22-14v4L9 27Z" fill="#d18c57"/><path d="m7 19 15-9m-8 8 6-3" stroke="#cfa477"/></g>'],
 ['cone','路锥','点地面放置路锥','<path d="m2 23 14-5 14 5v3l-14 5-14-5Z" fill="#465866" stroke="#a2b4b8" stroke-width="1.1"/><path d="M8 23 14 3h4l6 20q-8 5-16 0Z" fill="#fa7226" stroke="none"/><path d="M11.8 10q4 2 8.4 0l1.3 4q-6 2-11 0Z" fill="white" stroke="none"/><path d="M10 17q6 2.5 12 0l1 4q-7 3-14 0Z" fill="white" stroke="none"/>']
]
toolkit.push(
 ['gravity','引力','按住聚拢 · 拖动搬运 · 松开落下', '<g stroke="#91ffed" stroke-width="1.8"><ellipse cx="16" cy="16" rx="14" ry="6" transform="rotate(-39 16 16)"/><path d="M6 21A11.4 11.4 0 0 1 22 6M26 11A11.4 11.4 0 0 1 10 26"/><circle cx="16" cy="16" r="5.4" fill="#296e82"/><circle cx="16" cy="16" r="2.2" fill="#f0fcf1"/><circle cx="26" cy="8" r="2.8" fill="#71e5c7"/></g>'],
 ['pulse','共振','点一下震动附近的物件 · X 慢动作', '<g stroke="#ffba57" stroke-width="2.1"><path d="M7 6q-10 10 0 20m18 0q10-10 0-20M11 10q-6 6 0 12m10 0q6-6 0-12"/><path d="M16 3 19.7 16 16 29 12.3 16Z" fill="#ee6737" stroke="#ffe0a0"/></g>'],
 ['hush','凝时','点一下定住附近物件 · 再点恢复', '<path d="M16 2 27 10 25 23 16 30 6 22 5 10Z" fill="#8860c8" stroke="#e4d6ff" stroke-width="1.7"/><path d="M5 10 16 14 27 10 16 2Z" fill="#cbb6ff"/><path d="M6 22 12 13 16 30Z" fill="#7068d0"/><path d="M14 13v8M19 13v8" stroke="#fffcff" stroke-width="2.7"/>']
)
