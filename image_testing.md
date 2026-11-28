## TEST AGENT PROMPT – IMAGE INTEGRATION RULES ##
- Always use base64-encoded images for all tests and requests.
- Accepted formats: JPEG, PNG, WEBP only. No SVG, BMP, HEIC.
- Do not upload blank, solid-color, or uniform-variance images. Every image must contain real visual features.
- If the image is not PNG/JPEG/WEBP, transcode it before upload; re-detect MIME after transformations.
- If animated, extract first frame only. Resize large images to reasonable bounds.
- Vision attachments use base64. App upload endpoints must use multipart uploadForm (not base64 storage).
- For guided skin reports test explicit consent, no-face/poor-photo refusal, mandatory quality gate, report hidden pending Montse, access isolation, withdrawal/deletion, export and retention. Do not fabricate clinical scores.
- Test with synthetic/non-identifying reference fixtures only; do not use a real client's photograph. Remove created report and consent test records afterwards. Provider/DPA legal settings must be restored to their prior state after tests.
