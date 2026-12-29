# Decision log

These decisions are fixed so we do not re-argue them during the 13-day build.
Change one only if its "Revisit if" condition happens, and add a dated line under "Changes" below.

| ID | Decision | Alternatives rejected | Why | Revisit if |
| --- | --- | --- | --- | --- |
| D1 | Build a web app that runs in Chrome | Native desktop app, Python OpenCV app | Matches the slide (MediaPipe in JavaScript); nothing to install for judges; free hosting | Chrome blocks the camera on the expo laptop |
| D2 | Run hand tracking in the browser with MediaPipe Hand Landmarker | Cloud vision API, OpenPose, custom-trained model | Free, fast, no video leaves the laptop, no training needed | FPS stays under 15 on the demo laptop |
| D3 | Rule-based gesture recognition on landmarks | Training an ML gesture classifier | Explainable to judges, no dataset needed, testable with plain numbers | Rules cannot separate two gestures reliably |
| D4 | XState state machine for the safety logic | Hand-written if/else flags | States, guards and timers are exactly the safety rules; easy to test and draw | Team finds XState too heavy by day 3 (then use a plain reducer) |
| D5 | TypeScript with Vite, no UI framework | React, Vue | Fewer concepts to learn in 13 days; types catch mistakes | You already know React well |
| D6 | Image viewer on HTML canvas over a pre-converted slice stack (PNG/JPEG) | Full DICOM parsing, OHIF viewer | A working scroll/zoom/pan in 2 days; DICOM is a stretch goal | Time is left after Phase 8 (then add Cornerstone3D) |
| D7 | Python FastAPI backend with SQLite | Node/Express, Firebase, Postgres | Free, one-file database, automatic API docs, good for teaching service layers | You prefer Node |
| D8 | Mock all hospital systems (images, vitals, login) behind the same interface a real system would use | Connecting to real systems | Safe, free, reliable on demo day; shows the integration design | Never for the prototype |
| D9 | Voice: browser Web Speech API first, offline Vosk as stretch | Cloud speech APIs, Whisper | Free and quick to wire up; Vosk gives a fully offline mode later | Chrome speech fails on expo Wi-Fi (then use Vosk or typed-transcript mock) |
| D10 | Voice and gestures share one command pipeline and one safety state machine | Separate logic for voice | One place to enforce safety; fewer bugs | Never |
| D11 | Use only public or de-identified sample scans; never real patient data | Hospital scans | Legal and ethical safety; keeps the demo shareable | Never |
| D12 | Demo runs on localhost on the laptop, with a GitHub Pages copy and a recorded video as fallbacks | Live cloud backend | Works with no internet; three layers of backup | Expo guarantees reliable internet |
| D13 | Every action is written to a tamper-evident audit log | No logging | Real hospitals need accountability; strong security talking point | Never |
| D14 | Build in small phases, commit after each working step, tag a release at the end of each phase | Big-bang build | Small steps are recoverable while learning Git | Never |
| D15 | An AI coding tool writes first drafts; I read, run and understand every file before committing | Pasting code blindly | Judges will ask how it works | Never |

## Changes

(Add one line per change: date, decision ID, what changed, why.)