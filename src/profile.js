// Artistic texture controls. These scores are never included in the lead payload.
const presets=[[.45,.57,.34],[.13,.15,.86],[.8,.85,.07],[.61,.14,.82]];
function logOdds(p){return Math.log(p/(1-p))}
const sigmoid=v=>1/(1+Math.exp(-v));
export const dimensions=['Вязкость','Прозрачность','Кремовость'];
export function texture(format,items){
 const base=presets[format];
 const weight=1/Math.sqrt(Math.max(1,items.length*.34));
 const inputs=base.map((v,i)=>sigmoid(logOdds(v)+weight*items.reduce((s,x)=>s+x.fx[i],0)));
 const [body,cream,clarity]=inputs;
 const air=clarity*.78+(1-cream)*.19;
 const turn=items.reduce((v,x)=>v+.9+(x.h%60)*.015,0);
 return {body,cream,clarity,air,turn,levels:[body,clarity,cream]}
}
export function nameOfTexture(t){
 if(t.clarity>.56&&t.body>.6)return 'Плотный гель';
 if(t.clarity>.63)return t.body>.34?'Прозрачный гель':'Текучая сыворотка';
 if(t.cream>.7)return t.body>.68?'Густой крем':'Шелковистый крем';
 if(t.body>.7)return 'Плотная эмульсия';
 if(t.body<.27)return 'Жидкая эмульсия';
 return t.cream<.42?'Лёгкий гель':'Мягкий крем'
}
