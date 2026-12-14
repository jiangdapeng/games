import {FilesetResolver,PoseLandmarker} from './vendor/vision.mjs';
export async function loadPoseModel(canvas){
  const files=await FilesetResolver.forVisionTasks(new URL('./vendor/wasm',import.meta.url).href);
  return PoseLandmarker.createFromOptions(files,{
    baseOptions:{delegate:"CPU",modelAssetPath:new URL('./pose.task',import.meta.url).href},
    runningMode:'VIDEO',numPoses:1,...(canvas?{canvas}:{})
  });
}
