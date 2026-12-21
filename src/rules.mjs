// Policy for the demonstration raw materials only. No inference from product co-selection.
export const sources={
 spec:{title:'Spec-Chem · рекомендации по трипептиду меди',url:'https://soap-formula.ru/assets/sertifikati_new/active/Copper_tripeptide_presentation_Spec-Chem.pdf#page=46'},
 avena:{title:'Avena Lab · техническая спецификация',url:'https://avenalab.com/images/0001DOKUMENTACIJA/TDS/Copper_Tripeptide_1_GHK_Cu_1000ppm_TDS_ENG.pdf#page=4'}
};
export const rules=[
 {id:'cu-edta',pair:['cu','edta'],severity:'block',source:'spec',
  title:'Нельзя добавлять вместе',reason:'ЭДТА может связать медь и нарушить стабильность пептидного комплекса. Для этого примера действует ограничение Spec-Chem.'},
 {id:'cu-carb',pair:['cu','carb'],severity:'review',source:'avena',
  title:'Обязательная консультация',reason:'Сочетание с карбомером может изменить вязкость и стабильность геля. Технологу нужно проверить сырьё и основу.'}
];
export function check(ids){
 const set=new Set(ids);
 const matched=rules.filter(r=>r.pair.every(x=>set.has(x)));
 const blocked=matched.filter(r=>r.severity==='block');
 const review=matched.filter(r=>r.severity==='review');
 return {blocked,review,matched,unknown:set.size*(set.size-1)/2-matched.length}
}
export function concerns(ids,candidate){
 const set=new Set(ids);
 return rules.filter(r=>r.pair.includes(candidate)&&r.pair.every(x=>x===candidate||set.has(x)))
}
export function validateSelection(ids,advice){
 const {blocked,review}=check(ids);
 if(blocked.length)return {code:'conflict',rules:blocked.map(r=>r.id)};
 if(review.length&&!advice)return {code:'review',rules:review.map(r=>r.id)};
 return null
}
