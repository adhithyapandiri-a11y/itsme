# Adhithya Pandiri | Portfolio

The site runs directly from the dist folder. There is no npm install or build step.

## Run on a Mac

Clone the repository and start a local server.

    git clone https://github.com/adhithyapandiri-a11y/itsme.git
    cd itsme

    python3 -m http.server 8000 --bind 127.0.0.1 --directory dist

Visit http://127.0.0.1:8000 in a browser. Press Control+C to stop the server.

## Edit the site

- dist/index.html contains the page content, project descriptions and links.
- dist/styles.css and dist/work.css control layout and colors.
- dist/app.js handles the menu, motion preferences and scroll transitions.
- dist/work.js handles project filtering, deep links and decorative motion.
- dist/avatar.js controls the portrait using an image sequence on a canvas.
- dist/assets/ includes the portrait, 65 turns at each of two resolutions, the pose sheet and site artwork.

Save edits and refresh your browser. A local edit does not update the hosted version.

## Optional artwork tools

The rendered images are included. You can skip these tools to run or edit the site.
render.cpp and render.sh regenerate the portrait frames on Linux using g++, OpenMP, libwebp.so.7 and ImageMagick. art.py generates the decorative artwork in Blender. Back up the images before regenerating them.

## Hosting

[www.adhithyapandiri.in](https://www.adhithyapandiri.in/) is hosted on Vercel. Keep the project root at the repository root. The `vercel.json` configuration serves only the contents of `dist`, where the homepage and its assets live.
