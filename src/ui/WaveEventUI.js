export class WaveEventUI{
  constructor(container){this.element=document.createElement('div');this.element.className='wave-event-hud';this.element.hidden=true;container.append(this.element)}
  show(event){this.element.style.setProperty('--event-color',event.visualProfile?.color||'#75e6b0');this.element.innerHTML=`<small>WAVE EVENT</small><strong>${event.displayName}</strong><span>${event.description}</span>`;this.element.hidden=false;this.element.classList.remove('is-entering');void this.element.offsetWidth;this.element.classList.add('is-entering')}
  hide(){this.element.hidden=true}
  dispose(){this.element.remove()}
}
