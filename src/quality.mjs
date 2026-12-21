// Frame timing is observed only while the scene is active. Isolated stalls
// (first draw, tab changes and the first shader compilation) are not a tier.
export const qualities=['auto','detail','fast','lite'];
export function graphicsOptions(query,reduced) {
 const opts=new URLSearchParams(query);
 const requested=opts.get('quality');
 const mode=qualities.includes(requested)?requested:'auto';
 const motion=opts.get('motion');
 return {mode,quiet:motion==='off'||(motion!=='on'&&reduced),followSystem:!['on','off'].includes(motion)}
}
export function frameBudget(mobile){
 let slow=0,stuck=0,fast=0,level=mobile?1:0,cooldown=10;
 return {
  get level(){return level},
  reset(){slow=stuck=fast=0;cooldown=4},
  observe(ms){
    if(cooldown>0){cooldown--;return false}
    if(ms>800||ms<=0){this.reset();return false}
    slow=ms>39?slow+1:Math.max(0,slow-1);
    stuck=ms>104?stuck+1:Math.max(0,stuck-2);
    fast=ms<20?fast+1:Math.max(0,fast-4);
    if(stuck>=8&&level===2){level=3}
    else if((slow>=9||stuck>=4)&&level<2){level=stuck>=4?2:level+1}
    else if(fast>=140&&level>(mobile?1:0)){level--}
    else return false;
    this.reset();cooldown=18;return true
  }
 }
}
export function renderLimits(mode,level,compact,still){
 const tier=mode==='fast'?2:mode==='detail'?0:level;
 const detail=mode==='detail';
 const pixels=(still&&tier<2?detail?4.6:compact?1.26:3.18:
    detail?2.75:compact?[1.02,.92,.39][tier]:[1.64,1.08,.64][tier])*1e6;
 return {pixels, rays:detail?34:[28,21,14][tier],tier}
}
