# Abdul Aziz Siddiqui, portfolio

A single page site. Open `index.html` through any static web server (it uses ES modules, so opening the file directly from disk will not load the scripts).

    python3 -m http.server 8000

## What's in here

- `index.html`: markup and styles
- `js/main.js`: smooth scrolling, the scroll film, intro, timeline chapters, small interactions
- `js/motifs.js` and `js/portrait.js`: the small dot animations on each project card
- `js/projects.js` and `js/projects-data.js`: the project popups, their animated explainers and the full write ups (edit the text in projects-data.js)
- `js/brain.js` and `assets/brain.b64.txt`: the brain in the About section, 17,000 neurons that settle into shape as the text is read (WebGL, with a 2D fallback)
- `assets/demo/livescribble.mp4`: the LiveScribble demo from its GitHub repo, sped up
- `assets/seq/d` and `assets/seq/m`: the film as frames, drawn to a canvas as you scroll. The hello wave keeps every frame so it plays smoothly on arrival; `assets/seq/index.json` lists which clip frame each file is
- `assets/tree-loop.mp4`: the looping background in the contact section
- `prep/tree-clip.mp4`: the original 8 second clip made in Google Flow (Veo 3.1)
- `prep/frames.sh`: rebuilds the frames and the loop from a clip (needs ffmpeg and Python with Pillow)
- `vendor/`: GSAP (ScrollTrigger, SplitText) and Lenis, so nothing loads from a CDN

## How the film works

The clip was made in Google Flow (Veo) from your approved image: you wave hello while a tree of golden light grows behind you. The first version was made from two images of you: you standing on black (start frame) and the same shot with a tree of golden light behind you (end frame). Veo animated the tree growing between them. The site splits it into frames and shows the frame that matches how far you have scrolled, with the timeline chapters fading in as the roots, trunk and crown grow.

To swap in a new clip, put it in `prep/` and run `sh prep/frames.sh prep/your-clip.mp4`.

## Deploying

Upload the whole folder to any static host (Netlify, Vercel, GitHub Pages, Cloudflare Pages). There is no build step.
