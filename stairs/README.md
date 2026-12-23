# The stairs of the Arab world

The scene at the top of the home page (React Three Fiber, TypeScript). It is built into one file, `js/stairs.js`, which is
committed, because the site has no build step of its own.

    cd stairs && npm install
    npx tsc --noEmit          # types
    npx vite build            # writes ../js/stairs.js

- `src/` the scene. `js/home-stairs.js` runs it with the person's own data; the stations are listed in `js/stations.js`.
- `sculpt/` the models, made in Blender: `blender -b --python sculpt/landmarks.py -- riyadh`, then `node sculpt/pack.mjs`.
- `../assets/stairs/` the models, the album pictures, and `flat/`: the still pictures for phones that cannot draw the scene.

After changing a model or a picture, raise `STAIRS` in `sw.js`, or phones keep the copy they already have.
