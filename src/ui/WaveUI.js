export class WaveUI{
  constructor(container,mapName='감염된 전초기지'){this.mapName=mapName;this.element=document.createElement('div');this.element.className='wave-announcement';this.element.hidden=true;container.append(this.element);this.timer=null}
  showCountdown(value,label=''){clearTimeout(this.timer);if(value==null){this.element.hidden=true;return}this.element.innerHTML=`<small>${label||'PREPARE · NEXT WAVE'}</small><strong>${value}</strong>`;this.element.hidden=false}
  announce(wave,isBoss=false,isFinal=false){clearTimeout(this.timer);this.element.innerHTML=isBoss?`<small>${this.mapName} · ${isFinal?'FINAL BOSS':'MID-BOSS'} · WAVE ${wave} / 20</small><strong>${isFinal?'FINAL BOSS':'BOSS WAVE'}</strong>`:`<small>${this.mapName} · INCOMING</small><strong>WAVE ${wave} / 20</strong>`;this.element.hidden=false;this.element.classList.remove('is-wave');void this.element.offsetWidth;this.element.classList.add('is-wave');this.timer=setTimeout(()=>{this.element.hidden=true},isBoss?2800:2100)}
  dispose(){clearTimeout(this.timer);this.element.remove()}
}
