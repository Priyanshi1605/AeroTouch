completed phase 0, added desions and security in .gitignore

## Third-party tools and models

| Name | What we use it for | Source | Licence |
| --- | --- | --- | --- |
| MediaPipe Tasks Vision (@mediapipe/tasks-vision) | Runs hand tracking in the browser | developers.google.com/mediapipe | Apache 2.0 |
| hand_landmarker.task (float16) | Pre-trained model that finds 21 hand points per frame | Google, storage.googleapis.com/mediapipe-models | Check the model card on Google's Hand Landmarker page |
| Vite | Dev server and build tool | vite.dev | MIT |
| TypeScript | Typed JavaScript | typescriptlang.org | Apache 2.0 |

Model file lives at frontend/public/models/hand_landmarker.task and is served locally. Video never leaves the device.

to add a feature if the system can't see anythin for more than 5 sec give a pop up with sound that too dark 
