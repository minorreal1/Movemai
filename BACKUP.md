# MoveMAI · After Class 4.4 source snapshot

This isolated source branch mirrors the preview release b37fc26. It does not include accounts, runtime databases, local saves, site identity, or past review notes. See V44-REVIEW.md and public/review.html for checks. Auto-deploy from this branch is disabled.

The private site's public/island/pose.task binary is intentionally omitted from public distribution pending confirmation of the exact redistribution terms. For an authorized local restore, take that single file from the owner's 4.4 archive and verify SHA-256 59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a. Touch games do not require camera models.

The hand and face model sources and Apache-2.0 manifests are in public/relay/arcade/vendor. The Rocketbox, Three.js and typeface notices accompany their assets. See public/relay/credits.txt for attribution including OSM and venue photography.

Never trust incoming identity headers on a self-hosted copy. The authenticated schedule requires a trusted hosting proxy with D1 and is not a public group service. Keep GPS and live participation off.

The connector could not transfer two unmodified MediaPipe WASM libraries. To restore the original dependencies, run `node scripts/restore-camera.mjs /path/to/MoveMAI-v4.4` from the repository root with a local, authorized copy of the extracted archive. It checks the model and WASM digests before writing. No downloads, keys or network permissions required. The exact SDK version is registered in the vendor manifest.
