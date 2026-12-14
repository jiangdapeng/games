# Third-party components

- Three.js 0.170.0 — MIT License. License copy: `dist/vendor/THREE-LICENSE.txt`. Upstream: https://github.com/mrdoob/three.js
- MediaPipe Tasks Vision 0.10.22-rc.20250304 — Apache License 2.0. Upstream: https://github.com/google-ai-edge/mediapipe. License copy: `dist/vendor/MEDIAPIPE-LICENSE.txt`. Runtime: `dist/vendor/vision.mjs` and `dist/vendor/wasm/`.
- MediaPipe Pose Landmarker Lite — Apache License 2.0. Model file: `dist/pose.task`. Model documentation: https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker

The pose runtime and model are reused unchanged from the local stable fruit-slicing project. Camera data is processed on the device; this game does not upload camera images.
