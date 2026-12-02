# Vikas Yadav | Portfolio

Static site (HTML, CSS, JavaScript). Animation libraries (GSAP, ScrollTrigger, Lenis) and the Yatra One font are bundled in the project, so nothing needs installing.

## Preview on your computer
1. Open this folder in VS Code.
2. Install the **Live Server** extension.
3. Right-click `index.html` > **Open with Live Server**.

## Images you still need to add (put them in `assets/`)
| File | What it is |
|---|---|
| `Profile pic.png` | Your portrait (4:5), used on the home page and About page |
| `project-1.jpg`, `project-2.jpg` | Wide project cards, 16:9, about 1600x900 |
| `resume.pdf` | Your resume (linked from "My Resume" and "Read resume") |
| `logo-rs.png` (optional) | Your RS logo, to replace the "RS" text tile (see the `EDIT` note in `index.html`) |

Until a file exists, a labelled placeholder shows in its place.

## Edit your content
Search `index.html` for `EDIT:`. Those comments mark the email, social links, project titles and the Products description.
Colors and fonts are at the top of `css/style.css` under `:root`.

## Where the motion lives
`js/main.js`, in numbered sections: loader, hero intro (the arms unfold, then the icons pop in), idle floating, mouse parallax, scroll effects per section, cursor/magnetic/tilt.
The arm positions are the `.arm-*` rules in `css/style.css`; the icon positions are `.i-*`.
For temporary arm and icon tuning, add `<script src="js/arm-tuner.js"></script>` after `story.js` in `index.html`, open the page, wait for the intro, and press `T`. Adjust the sliders and use **Copy CSS**; update only `width`, `left`, and `top` on the four arm rules, keeping each `transform-origin`. The icon rules include their size and centering margin. The mobile icon rules in `@media (max-width: 560px)` may still need position adjustments. Remove the tuner script tag when tuning is complete.

## Put it online (GitHub Pages)
In a terminal inside this folder (replace the URL with your repo's):
```
git init
git add .
git commit -m "Portfolio homepage"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/portfolio.git
git push -u origin main
```
Then on GitHub: repo > Settings > Pages > Source: **Deploy from a branch** > `main` / `(root)` > Save.
Your site appears at `https://YOUR-USERNAME.github.io/portfolio/` within a couple of minutes.

## Licences
`fonts/OFL.txt` is the licence for Yatra One.


## Scroll-story version (index.html)

`index.html` is the cinematic scroll experience (pinned scenes: Journey and Work gallery; then Impact + Products). Contact lives on its own page, `contact.html`.
`classic.html` is the earlier normal-scroll homepage, kept as a backup. Styles: `css/story.css`, motion: `js/story.js`.

### Scroll-scrubbed video (optional)
Open `js/story.js`, find `const VIDEOS = { journey: "", work: "" }` and set a path, e.g.
`journey: "assets/video/journey.mp4"`. The video plays frame by frame as you scroll and replaces the still background.
Export clips so every frame is a keyframe (otherwise scrubbing stutters):

    ffmpeg -i input.mp4 -vf scale=1920:-2 -c:v libx264 -g 1 -crf 23 -an -movflags +faststart journey.mp4

Keep each clip under about 8 MB for GitHub Pages. If a path is empty or fails to load, the still images are used.

### Case study pages
`reposystems.html` and `dispatch.html` (styles in `css/case.css`, behaviour in `js/case.js`) open from the first two Work cards.
To add screenshots, save them into `assets/reposystems/` or `assets/dispatch/` using the names listed in each folder's README. Upload the new files and folders along with the rest of the site.

### Creative design page (Work 03)
`creative.html` opens from the third Work card. Add its images to `assets/creative/`.

### About page
`about.html` (styles in `css/about.css`, behaviour in `js/about.js`). Add photos and logos to `assets/about/` using the names in that folder's README.

### Contact page
`contact.html` opens the visitor's email app with the form filled in. Set your address in the form's `data-email`, the visible email link, and the footer's email icon in `index.html`.

### Tuning the scroll
The Journey scroll zoom opens the saint's mouth and dives into its light before transitioning to the Design Mantra cards. Scene lengths are set by each ScrollTrigger's `end` value (journey 1050, work 480). Smaller values make a scene faster.
Impact and Products scroll normally at every width; each card reveals once and stays visible.
