# Iconroom

Iconroom is a frontend developer tool for previewing, cleaning, and generating typed React components from project SVG icons.

It is designed for teams that receive SVG icons from Figma and want to manage them inside their codebase with a clear local workflow.

```bash
npx iconroom init
npx iconroom dev
npx iconroom build
```

## Goal

Iconroom is not an SVGR replacement. It uses the same idea of turning SVG into components, but adds the missing project workflow around it:

- preview project SVG icons locally
- normalize Figma-exported SVGs
- generate React icon components
- generate `IconName` types
- generate a manifest for preview tools and future editor integrations
- copy usage code from a local gallery

## Planned Packages

- `iconroom`: CLI entrypoint
- `@iconroom/core`: SVG scan, normalize, check, and generate pipeline
- `@iconroom/react`: React runtime component templates
- `@iconroom/preview`: local icon gallery

