# Deepfake-Resistant Video KYC

A single-file React component that performs **multi-layered liveness** to defeat deepfake injection:

1. **Hardware Integrity** — `navigator.mediaDevices.enumerateDevices()` + virtual-camera regex (OBS, ManyCam, XSplit, Snap Camera, NVIDIA Broadcast, etc.)
2. **Dynamic Light Reflection** — flashes a random RGB sequence and "samples" the dominant face reflectance per flash; deepfake feeds cannot react to environmental light and fail this check.
3. **Random Micro-Challenges** — eye-trace dot, "hold up exactly 3 fingers", head turn, smile/neutral. Hooked to placeholder MediaPipe / TF.js calls (`detectEyeGaze`, `detectHandLandmarks`).
4. **Attack Simulation** — toggle replaces the camera with a "too smooth" face that has GAN-residue + jawline artefacts and triggers `Synthetic Pattern Detected`.

A live **Trust Score** gauge fluctuates based on `Frame Consistency` + `Hardware Attestation`, and an audit log streams every event.

## Stack
- React 18, Vite 5
- Tailwind CSS 3 (custom HUD palette)
- Framer Motion 11 (scan animations, gauge ring, flash overlay, dot-trace)
- lucide-react icons

## Run

```bash
cd deepfake-resistant-kyc
npm install
npm run dev
# open http://localhost:5174
```

The whole component lives in a single file: `src/DeepfakeResistantKYC.jsx`.

## Swapping in real ML

Replace `detectEyeGaze` / `detectHandLandmarks` with real MediaPipe (`@mediapipe/tasks-vision`) or TensorFlow.js (`@tensorflow-models/face-landmarks-detection`, `@tensorflow-models/hand-pose-detection`) calls. The function shapes are already correct.
