export function mp4Mime(Recorder=globalThis.MediaRecorder){
 if(!Recorder?.isTypeSupported)return '';
 return ['video/mp4;codecs=avc1.42E01E','video/mp4;codecs=avc1','video/mp4'].find(type=>Recorder.isTypeSupported(type))||'';
}
export function videoFilename(name){return (name.replace(/\.[^.]+$/,'').replace(/[^a-z0-9_-]+/gi,'-').replace(/^-|-$/g,'')||'bend-lab')+'-bend-sequence.mp4';}
function wrap(ctx,text,x,y,width,maxLines=3){let line='',row=0;for(const word of text.split(/\s+/)){const next=line?line+' '+word:word;if(ctx.measureText(next).width>width&&line){ctx.fillText(line,x,y+row*22);if(++row>=maxLines)return;line=word;}else line=next;}if(row<maxLines)ctx.fillText(line,x,y+row*22);}
// Native MP4 encoding only: never relabel a WebM recording as MP4.
export async function recordSequence({source,duration,render,info,progress=()=>{},signal}){
 const mimeType=mp4Mime();if(!mimeType)throw Error('MP4 recording is unavailable in this browser. Try a current Chrome, Edge or Safari with MP4 recording support.');
 if(signal?.aborted)throw Error('Video export cancelled.');
 const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=720;
 const ctx=canvas.getContext('2d');if(!ctx||!canvas.captureStream)throw Error('Canvas video recording is unavailable in this browser.');
 let stream,recorder,raf,settled=false,start=null,lastPaint=-Infinity;const chunks=[];
 return await new Promise((resolve,reject)=>{
  const cleanup=()=>{cancelAnimationFrame(raf);stream?.getTracks().forEach(t=>t.stop());signal?.removeEventListener('abort',abort);document.removeEventListener('visibilitychange',visibility);};
  const fail=error=>{if(settled)return;settled=true;if(recorder?.state==='recording')recorder.stop();cleanup();reject(error);};
  const abort=()=>fail(Error('Video export cancelled.'));
  const visibility=()=>{if(document.hidden)fail(Error('Export cancelled because the tab was hidden. Keep Bend Lab visible while exporting.'));};
  function paint(seconds,now){render(seconds,now);const data=info();ctx.fillStyle='#fbfcfd';ctx.fillRect(0,0,1280,720);const scale=Math.min(1280/source.width,540/source.height),w=source.width*scale,h=source.height*scale;ctx.drawImage(source,(1280-w)/2,58+(540-h)/2,w,h);ctx.fillStyle='#142d3b';ctx.font='bold 24px sans-serif';ctx.fillText('BEND LAB · '+data.title.slice(0,65),24,34);ctx.font='18px sans-serif';ctx.fillText(data.stage,24,620);ctx.fillStyle=data.warning?'#b42336':'#334155';wrap(ctx,data.status,24,648,1230,2);ctx.fillStyle='#475569';ctx.font='14px sans-serif';ctx.fillText('Simulation preview · approximate geometry · review flagged steps before manufacture',24,706);}
  try{
   paint(0,performance.now());stream=canvas.captureStream(30);recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:6000000});
   if(!recorder.mimeType.toLowerCase().startsWith('video/mp4'))throw Error('The browser did not select an MP4 encoder.');
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onerror=e=>fail(e.error||Error('MP4 encoder failed.'));
   recorder.onstop=()=>{if(settled)return;settled=true;cleanup();const blob=new Blob(chunks,{type:recorder.mimeType});if(blob.size)resolve(blob);else reject(Error('The encoder returned an empty video.'));};
   signal?.addEventListener('abort',abort,{once:true});document.addEventListener('visibilitychange',visibility);recorder.start(1000);
   function frame(now){if(settled)return;try{if(start===null)start=now;const elapsed=(now-start)/1000,total=duration+2;if(now-lastPaint>=1000/30||elapsed>=total){lastPaint=now;paint(Math.min(duration,Math.max(0,elapsed-1)),now);progress(Math.min(1,elapsed/total));}if(settled)return;if(elapsed>=total){recorder.stop();return;}raf=requestAnimationFrame(frame);}catch(e){fail(e);}}
   raf=requestAnimationFrame(frame);
  }catch(e){fail(e);}
 });
}
