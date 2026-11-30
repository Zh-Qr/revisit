# Revisit with Evidence

**Agentic Video Generation with Spatial Memory**

Qirui Zhong, Juncheng Wang, Shujun Wang, and Cheng Xue.

[Project website](https://zh-qr.github.io/revisit/) · [Paper](https://arxiv.org/abs/2611.37026)

Revisit with Evidence learns to select historical evidence, coordinate Memory and Geometry, and verify scene updates for camera-controlled video generation. This repository hosts the project website, method figures, and video demonstrations.

## Preview locally

The website uses static HTML, CSS, and JavaScript and requires no build step.

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000> in a browser.

## Website files

- `index.html`: project description, method, experiments, and video comparisons.
- `site-config.js`: project metadata, authors, paper link, and website URL.
- `styles.css` and `main.js`: responsive layout and interactive video and figure controls.
- `assets/`: figures, video posters, videos, and favicon.
- `.nojekyll`: serves the static website directly on GitHub Pages.

## Publishing

GitHub Pages serves the root directory of the `main` branch. Updates pushed to `main` are published automatically.

## Contact

[Qirui Zhong](mailto:qiruizhong@seu.edu.cn)
