# Velometric

Velometric estimates cycling position in the browser. It opens on a generated sample rider. Choose **New fit** to use your own videos and measurements.

## Recording a fit

1. Put your bike on a stable indoor trainer. Set your tripod level with your hips and perpendicular to the bike. Use the 1× lens in landscape, with your hands, hips, shoes and wheels in frame.
2. Warm up and record 10–15 seconds of steady pedaling. Use Right side for the drivetrain and Left side for the other leg. Add Front and Rear clips separately. Analyzing a new view keeps the other three in place. The app assigns older single-side recordings to their selected leg. Keep your hand position and effort consistent.
3. Select **Analyze video**. Scrub through the clip and inspect the landmarks. Correct individual frames with **Edit points**. If motion tracking is unavailable, use **Mark frame** for a single-frame measurement.
4. Open **View full report** to see guidance on saddle height, fore/aft and cleats first. You can check balance, add a missing view, or reanalyze an original clip saved in this browser. No equipment dimensions are required.
5. Under **Bike setup**, enter measured dimensions or use square-on photos with a ruler in the same plane. For cleats, photograph each sole separately with the toe pointing up. Mark the ball of the foot on the shoe edge before taking it off.
6. Set components to **Fixed** to exclude them from suggested changes and your adjustment plan. Use **Adjustments** to compare the current setup with a planned change. Record a follow-up after making and verifying the change.
7. Use **Fit history** to compare sessions. Open **View full report** to print the report or export your fit.

## Cleat photos and fit review

Use the two cleat photo controls in the studio, report or Bike setup. Select a picture from the photo library, take a picture or drop it on the photo panel. Each image is saved independently. For matching three-bolt cleats, **Quick check** compares the front bolt position along a line from cleat nose to rear edge. A larger percentage suggests the cleat is farther toward the toe relative to its mounting bolt. Use the same camera angle and cleat model. The 3 percentage point flag is a visual check, not a clinical threshold. A calibrated photo with a marked foot reference is required for a millimeter estimate.

A single frame cannot show full extension. The app requires consistent complete strokes and uses a 30–40° dynamic knee flexion guide. It withholds trial changes if the two usable sides disagree by more than 5°, disagree on direction, or an available second clip is unreliable. The 3° margin, 2 mm trial and disagreement checks are conservative software choices. They do not convert joint angles into a prescribed saddle height. Fore/aft guidance uses your balance observations. Stop if you develop pain or numbness and seek professional assessment.

## Data and limits

The app saves recordings and session data in the current browser using IndexedDB. It has no account system or automatic sync. To move a session, export it and import it on the other device. Exported JSON includes personal measurements, key frames, cleat images, marks and landmarks. The v2 importer accepts original v1 exports and opens each import as a separate session. Keep the file private. Transfer the original video separately if you need playback. Browser storage can be cleared or evicted.

Automatic analysis downloads the [MediaPipe Pose Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker) runtime from jsDelivr or unpkg and model weights from Google. If native HEIC decoding fails, it requests [heic-to](https://github.com/hoppergee/heic-to) from jsDelivr. The app processes your footage locally. The site host and software providers receive normal web requests.

These two-dimensional estimates depend on camera position, visibility and point placement. They do not measure pressure, forces, mobility or true three-dimensional joint rotation. Check hardware limits and verify measurements with a ruler. A professional fitter can assess persistent discomfort and fit problems that video cannot resolve.

## Hosting and development

The app is static. For GitHub Pages, use **Settings → Pages → Deploy from a branch**, then choose the main branch and the /docs folder. The app uses relative asset paths and does not require a build or server-side credentials. Only publish the app files and sample images. Keep personal footage and exports outside the repository.

Run the calculation tests with `node --test test.cjs`. With jsdom 26 installed for development, run `node verify.cjs` for simulated document checks. These checks do not exercise a real camera, browser video decoding, or live model inference.

See [third-party notices](docs/assets/licenses.txt) for the icons and QR code library.
