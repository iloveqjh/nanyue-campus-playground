import rows from './film-views.json' with {type:'json'}

// 24 fps. Coordinates and look-at come from the three films' camera tracks.
// Keep the existing 0–69 destination IDs stable for the club API and old replays.
export const views=rows.map(([film,name,frame,p,look,fov,time,sun],i)=>{
 const [x,y,z]=look.map((n,k)=>n-p[k])
 const yaw=Math.atan2(-x,-z),pitch=Math.atan2(y,Math.hypot(x,z))
 return {id:100+i,film,name,frame,p,yaw,pitch,fov,time,sun,mode:2,zone:film,preview:'film'+i,
  snow:film!=='向晚',setting:time<.26?'日景':time<.74?'黄昏':'夜景'}
})
export function enterView(game,s){
 if(!!game.snowOn!==s.snow)game.toggleSnow()
 game.setTime(s.time);game.clock=s.time
 game.marker={...s,id:-1,viewId:s.id}
 game.go(-1)
}
