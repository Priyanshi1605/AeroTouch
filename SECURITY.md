# Security policy

AeroTouch is a research prototype. It is NOT a medical device and must not be used for clinical decisions.

## What the app handles
- Camera video and microphone audio are processed on the laptop. Video is never stored or uploaded.
- In Chrome, the Web Speech API sends voice audio to Google's speech service. An offline mode is planned.
- The app uses only public or synthetic data. No real patient data, ever.
- The database stores usernames, password hashes and an audit log of actions. It never stores video, audio or hand coordinates.

## Rules for contributors
- Never commit secrets. `.env` is git-ignored; `.env.example` holds fake values only.
- Never add real patient data. Sample scans must have a licence listed in `data/LICENSES.md`.

## Reporting a problem
Open a private security advisory on this GitHub repository, or email: YOUR-EMAIL-HERE.
We aim to reply within 3 days.

## If a secret is pushed
1. Revoke or change the secret first.
2. Then remove it from the Git history.
3. Tell the team the same day.

## What we do not claim
No HIPAA compliance, clinical accuracy, regulatory approval, or "unhackable".