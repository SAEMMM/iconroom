import type { IconManifest } from "@iconroom/core";

export interface PreviewServerOptions {
  manifest: IconManifest;
  port?: number;
}

export function createPreviewServer(_options: PreviewServerOptions) {
  throw new Error("createPreviewServer is planned for the MVP.");
}

