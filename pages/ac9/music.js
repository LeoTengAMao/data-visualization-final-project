/* AC9 optional shared audio. Uses an authorized local MP3 from js/home-config.js or
 * the original simple synth melody from the VisualDex homepage. Never bypasses
 * the browser's audible autoplay protections. */
(() => {
  const config = window.VisualDexHomeConfig || {};
  const button = document.querySelector('#ac9-music-toggle');
  const notice = document.querySelector('#ac9-music-hint');
  const unlock = document.querySelector('#ac9-music-unlock');
  if (!button || !notice || !unlock) return;
  let audio=null,context=null,master=null,timer=null,playing=false,step=0;
  const show=() => {button.textContent=playing?'♫ 暫停 BGM':'♫ 播放 BGM';button.setAttribute('aria-pressed', String(playing));};
  const tone=(hz,at,dur,vol) => {
    const osc=context.createOscillator(),gain=context.createGain();
    osc.type='sine';osc.frequency.setValueAtTime(hz,at);
    gain.gain.setValueAtTime(0.0001,at);gain.gain.exponentialRampToValueAtTime(vol,at+.055);
    gain.gain.exponentialRampToValueAtTime(.0001,at+dur);
    osc.connect(gain);gain.connect(master);osc.start(at);osc.stop(at+dur+.02);
  };
  const schedule=() => {
    const pattern=[261.63,329.63,392,493.88,293.66,349.23,440,523.25,246.94,329.63,369.99,493.88,220,293.66,349.23,440];
    const i=step++%pattern.length,when=context.currentTime+.02;
    tone(pattern[i],when,.46,.08);if(i%4===0)tone(pattern[i]/2,when,1.1,.055);
  };
  const start=async(auto=false) => {
    if(playing)return;
    try{
      if(typeof config.licensedBgmPath==='string'&&config.licensedBgmPath.trim()){
        if(!audio){audio=new Audio(new URL(config.licensedBgmPath, new URL('../../', document.baseURI)));audio.loop=true;audio.volume=.25;}
        await audio.play();
      }else{
        const AudioCtx=window.AudioContext||window.webkitAudioContext;
        if(!AudioCtx) throw new Error('Web Audio not supported');
        if(!context){context=new AudioCtx();master=context.createGain();master.gain.value=.25;master.connect(context.destination);}
        if(context.state!=='running'){
          const resume=context.resume();
          if(auto)await Promise.race([resume,new Promise((_,reject)=>setTimeout(()=>reject(new Error('autoplay blocked')),500))]);
          else await resume;
        }
        if(context.state!=='running')throw new Error('autoplay blocked');
        if(!timer){schedule();timer=setInterval(schedule,280);}
      }
      playing=true;notice.hidden=true;show();
    }catch(err){playing=false;show();notice.hidden=false;}
  };
  const stop=async()=>{
    if(timer){clearInterval(timer);timer=null;}
    if(audio)audio.pause();
    if(context?.state==='running')await context.suspend();
    playing=false;show();
  };
  button.addEventListener('click',()=>{if(playing)stop();else start();});
  unlock.addEventListener('click',()=>start());
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stop();});
  show();
  if(config.autoplayBgm!==false)setTimeout(()=>start(true),0);
})();
