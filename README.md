# Velometric

Velometric estimates cycling position in the browser. It opens on a generated sample rider. Choose **New fit** to use your own videos and measurements.

## Recording a fit

1. Put your bike on a stable indoor trainer. Set your tripod level with your hips and perpendicular to the bike. Use the 1× lens in landscape, with your hands, hips, shoes and wheels in frame.
2. Warm up and record 10–15 seconds of steady pedaling. Take separate side, front and rear clips. Choose the leg closest to the camera for the side view. Keep your hand position and effort consistent.
3. Select **Analyze video**. Scrub through the clip and inspect the landmarks. Correct individual frames with **Edit points**. If motion tracking is unavailable, use **Mark frame** for a single-frame measurement.
4. Under **Bike setup**, enter measured dimensions or use square-on photos with a ruler in the same plane. For cleats, photograph each sole separately with the toe pointing up. Mark the ball of the foot on the shoe edge before taking it off.
5. Set components to **Fixed** to exclude them from suggested changes and your adjustment plan. Use **Adjustments** to compare the current setup with a planned change. Record a follow-up after making and verifying the change.
6. Use **Fit history** to compare sessions. Open **View full report** to print the report or export your fit.

## Data and limits

The app saves recordings and session data in the current browser using IndexedDB. It has no account system or automatic sync. To move a session, export it and import it on the other device. Exported JSON includes personal measurements, key frames and landmarks. Keep the file private. Transfer the original video separately if you need playback. Browser storage can be cleared or evicted.

Automatic analysis downloads the [MediaPipe Pose Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker) runtime from jsDelivr or unpkg and model weights from Google. The app processes your footage locally. The site host and software providers receive normal web requests.

These two-dimensional estimates depend on camera position, visibility and point placement. They do not measure pressure, forces, mobility or true three-dimensional joint rotation. Check hardware limits and verify measurements with a ruler. A professional fitter can assess persistent discomfort and fit problems that video cannot resolve.

## Hosting and development

The app is static. For GitHub Pages, use **Settings → Pages → Deploy from a branch**, then choose the main branch and the /docs folder. The app uses relative asset paths and does not require a build or server-side credentials. Only publish the app files and sample images. Keep personal footage and exports outside the repository.

Run the calculation tests with `node --test test.cjs`. With jsdom 26 installed for development, run `node verify.cjs` for simulated document checks. These checks do not exercise a real camera, browser video decoding, or live model inference.

See [third-party notices](docs/assets/licenses.txt) for the icons and QR code library.
