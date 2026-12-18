robocopy C:\Users\idcsh\Downloads\vistas.acm-main-revamped\vistas.acm-main C:\Temp\vistas-check /E /XD .git node_modules .nextVISTAS ACM — CHANGED FILES PATCH

This patch contains only files that differ between the earlier fixed ZIP and the newly uploaded fixed(1) ZIP.

How to apply:
1. Make a backup or commit your current repository state.
2. Extract this ZIP directly into the root of your existing VISTAS ACM repository.
3. Allow Windows to replace matching files.
4. Run git status, inspect the changes, then commit and push.

No CSS file changed between the two compared ZIPs. The mobile styling/layout is therefore not part of this patch. The changes here add local GSAP/ScrollTrigger vendor files and update public-page script references, adjust hero reveal timing to wait for the intro loader, improve hero-logo particle pointer handling and file:// fallback, and slightly adjust binary-hover exclusions.
