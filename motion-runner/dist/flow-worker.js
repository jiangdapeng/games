import {FastTrack} from './flow.js';

// Read pixels and match patches away from the thread that draws the race.
const tracker=new FastTrack(new OffscreenCanvas(128,96));
self.onmessage=({data})=>{
  const {frame,time,anchor,anchorTime,lastSample,nearBar}=data;
  let motion=null;
  try{
    tracker.sample(frame,time,{
      anchor,anchorTime,lastSample,nearBar:()=>nearBar,
      predict:(_points,_time,...values)=>{motion=values}
    });
    self.postMessage({motion});
  }finally{frame.close()}
};
