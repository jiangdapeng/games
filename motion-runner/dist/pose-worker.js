let model;
self.onmessage=async({data})=>{
  try{
    if(data.type==='init'){
      const {loadPoseModel}=await import('./pose-model.js');
      model=await loadPoseModel(new OffscreenCanvas(1,1));
      self.postMessage({type:'ready',model:'Pose Landmarker Lite'});return;
    }
    try{
      const result=model.detectForVideo(data.bitmap,data.time);
      self.postMessage({type:'pose',points:result.landmarks[0],time:data.time});
    }finally{data.bitmap.close();}
  }catch(error){self.postMessage({type:'error',message:error.message});}
};
