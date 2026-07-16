export class UseHint{
  constructor(container){this.element=document.createElement('div');this.element.className='use-hint';this.element.hidden=true;container.append(this.element)}
  update(item){if(!item||item.type==='weapon'||!item.usable){this.element.hidden=true;return}const action=item.consumableData?.shopPortal?'상점으로 이동':item.consumableData?.skill?'투척':item.consumableData?.healAmount?'사용':'탄약 충전';this.element.innerHTML=`<kbd>Q</kbd><span>${item.name}<small>${action}</small></span>`;this.element.hidden=false}
  dispose(){this.element.remove()}
}
