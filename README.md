<div align="center">

# 🌟 New Year Kinetic Mobile Studio

**Balance a hanging holiday sculpture, then send a gust through it**

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-242126?style=for-the-badge&logo=threedotjs)](https://threejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![MIT License](https://img.shields.io/badge/Code-MIT-F2D8B8?style=for-the-badge)](LICENSE)

</div>

---

## ✨ Highlights

- Design a three-arm mobile with faceted stars, glass baubles, crystal snowflakes, and bells. Start from **Solstice Brass**, **Cranberry Wish**, or **Frost & Silver**.
- Move the pivots, change the arm lengths, and set each ornament's mass and cord length. Read the load and torque of each arm or balance the entire sculpture in one step.
- Rotate the WebGL scene and send alternating gusts through the assembly. Tune wind strength and damping to change how it settles.
- Export a scene PNG, a dimensioned SVG balance sheet, an editable design JSON, or a single-file website widget.

## ⚖️ Design and balance

1. Open **Ornaments** and select one of the four positions. Choose its shape and color, then set the mass in grams and the cord length in centimetres.
2. Open **Balance** and select an arm. The line marks its center of mass and the triangle marks its pivot. The readout shows the signed torque with the arm level. Positive torque lowers the right side. **Balance all arms** sets each pivot to the nearest selectable center of mass.
3. Choose the metal color and tune the wind in **Motion**. Click **Send a gust** or drag the preview to see the model from another angle. The preview also supports arrow keys.
4. Save the current view with **Frame PNG**. **Balance SVG** records the resting elevation, arm lengths, pivot percentages, loads, and the four cord lengths. **Project** downloads and reopens the editable design. The browser also saves the current design locally.

The balance calculation includes the rods and loads each end of the upper arm with the mass of its entire branch. The preview uses rigid arms and hangers and fixed-length cords. Each cord has its own damped pendulum motion based on its length. The SVG is a design reference with labelled dimensions. [OpenStax on static equilibrium](https://openstax.org/books/university-physics-volume-1/pages/12-1-conditions-for-static-equilibrium)

## 🧩 Add the mobile to a website

Choose **Export widget → Download JS**, upload `new-year-mobile.js`, and place this snippet where you want the sculpture.

```html
<div id="new-year-mobile"></div>
<script defer src="/assets/new-year-mobile.js"
  data-target="#new-year-mobile"></script>
```

Update **Script path or URL** to match the uploaded file and give each mount a unique ID. The script contains the design, renderer, and controls. Shadow DOM scopes the widget's styles. The preview fits its container and uses Canvas 2D when WebGL 2 is unavailable. Use **Let visitors send gusts** to control whether the widget shows the wind controls. [Shadow DOM](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_shadow_DOM) · [Three.js WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html)

The widget dispatches bubbling events.

```js
document.addEventListener('new-year-mobile:gust', ({ detail }) => {
  console.log(detail.title, detail.strength, detail.direction)
})

document.addEventListener('new-year-mobile:export', ({ detail }) => {
  console.log(detail.title, detail.format)
})
```

With a nonce-based Content Security Policy, pass the nonce on the script tag to authorize its stylesheet. Call `NewYearMobile.unmount('#new-year-mobile')` before removing a mount during client-side navigation.

## 🧪 Test the integration

- **Test embed** opens the current design on a plain HTML page. Toggle the narrow layout, interact with the host page, and send a gust to see its event.
- **Download test HTML** includes the widget in the file. Open it from disk to try it offline.
- Open [`/embed-demo.html`](public/embed-demo.html) on the dev server or deployed site to try the default design.
- Run `npm test` to check load transfer, torque, fixed-length geometry, damping, camera fit, and exported files.

## 🛠️ Tech Stack

| Layer | Technology |
| --- | --- |
| Studio | React 19, TypeScript 5.9, Lucide React, CSS |
| Model | Static torque, a three-arm linkage, and fixed-step damped motion |
| Rendering | Three.js, WebGL 2, procedural ornament meshes, and Canvas 2D |
| Exports | PNG, SVG, versioned JSON, standalone JavaScript, and offline HTML |
| Build and tests | Vite 8, Node.js 24.14.0, Node.js test runner |
| Hosting | Netlify or Cloudflare Pages |

```text
react-new-year-mobile-studio/
├── public/
│   ├── embed-demo.html
│   └── fonts/
├── src/
│   ├── mobile/            # Loads, linkage, swing, presets, and balance sheet
│   ├── render/            # WebGL and Canvas 2D preview, camera, and scheduling
│   ├── runtime/           # Standalone widget and stylesheet
│   ├── studio/            # Project files, export, and editing history
│   ├── ui/                # Editor panels, scene controls, and dialogs
│   ├── App.tsx
│   └── index.css
├── tests/
├── netlify.toml
├── wrangler.jsonc
└── vite.config.ts
```

## 🚀 Local Development

Use the Node.js version in [.node-version](.node-version).

```bash
npm ci
npm run dev
```

`npm run build` checks TypeScript and creates `dist/` with the studio, demo page, and one-file runtime. `npm run preview` serves the production output locally.

## 🌐 Deployment

### Netlify

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start)

Import the GitHub repository and select the production branch.

| Netlify setting | Value |
| --- | --- |
| Base directory | Leave blank for a standalone repository. Set `react-new-year-mobile-studio` for a nested project. |
| Build command | `npm run build` |
| Publish directory | `dist` |
| Node.js | `24.14.0` from `.node-version` |

The repository includes [netlify.toml](netlify.toml). [Netlify Vite guide](https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/)

### Cloudflare Pages

[![Deploy to Cloudflare Pages](https://img.shields.io/badge/Deploy_to_Cloudflare_Pages-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://dash.cloudflare.com/?to=/:account/workers-and-pages)

Choose **Create application** → **Continue to Pages** → **Import an existing Git repository**, then select the repository and production branch.

| Pages setting | Value |
| --- | --- |
| Framework preset | React (Vite) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | Leave blank for a standalone repository. Set `react-new-year-mobile-studio` for a nested project. |

Choose **Save and Deploy**. The output directory is configured in [wrangler.jsonc](wrangler.jsonc). [Cloudflare Pages build configuration](https://developers.cloudflare.com/pages/configuration/build-configuration/)

## 📄 License

The application code uses the [MIT License](LICENSE). The standalone widget includes the Three.js MIT notice. The locally hosted fonts use the SIL Open Font License. [Inter license](public/fonts/Inter-LICENSE) · [Cormorant Garamond license](public/fonts/Cormorant-Garamond-LICENSE)
