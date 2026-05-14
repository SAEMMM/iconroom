# Product Intent

Frontend projects often receive SVG icons from designers through Figma. Converting those SVGs into React components is only one part of the job.

Developers also need to see which icons already exist, verify how each icon renders in the project, normalize SVG details such as colors and viewBox, export components consistently, and use icons with type safety.

Iconroom exists to solve that workflow.

## One-line Definition

Iconroom helps frontend developers preview, clean, and generate typed React components from project SVG icons.

## Core Problem

When a developer adds a Figma SVG to a project, they repeatedly need to:

- save the SVG file
- choose a stable file and component name
- normalize `fill`, `stroke`, `width`, `height`, and `viewBox`
- run or configure SVGR
- export the generated component
- update icon name types
- verify the icon visually
- check whether a similar icon already exists
- write the usage code

This is manageable for a few icons, but becomes fragile in shared projects and design systems.

## Product Direction

Iconroom should be a project-local icon workspace, not just a converter.

The intended flow is:

```txt
Add Figma SVG
-> normalize SVG
-> generate React component
-> generate IconName type
-> update manifest
-> preview locally
-> copy usage code
-> use consistently in the app
```

## Relationship To SVGR

SVGR is the transform engine.

Iconroom is the workflow layer around project icons:

- icon gallery
- SVG quality checks
- generated manifest
- typed icon names
- common React `<Icon />` runtime
- file watch mode
- copyable usage snippets

## MVP

- `iconroom init`
- `iconroom build`
- `iconroom dev`
- SVG folder scan
- React component generation
- `IconName` generation
- `manifest.json` generation
- local preview gallery
- search
- size and color preview controls
- usage copy
- SVG warning display

