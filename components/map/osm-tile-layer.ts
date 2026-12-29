import L from "leaflet";
import { AtlasTileLayer } from "./atlas-tile-layer";

export class TileRequestError extends Error {
  constructor(readonly status = 0, readonly retryAfter: string | null = null) {
    super("Map tile unavailable");
  }
}

type RequestGroup = {
  url: string;
  controller: AbortController;
  consumers: Map<HTMLImageElement, L.DoneCallback>;
};

// Leaflet's createTile extension point lets us check the status *before*
// handing the bytes to an image decoder. A 403 can itself be a valid PNG.
export class OsmTileLayer extends AtlasTileLayer {
  private requests = new Map<string, RequestGroup>();
  private owners = new WeakMap<HTMLElement, RequestGroup>();
  private queue = new Set<RequestGroup>();
  private active = 0;
  private stopped = false;

  constructor(url: string, options: L.TileLayerOptions) {
    super(url, options);
    const release = ({ tile }: L.TileEvent) => {
      const request = this.owners.get(tile);
      if (!request) return;
      this.owners.delete(tile);
      request.consumers.delete(tile);
      if (!request.consumers.size) this.cancel(request);
    };
    this.on({ tileabort: release, tileunload: release, remove: () => this.stopRequests() });
  }

  stopRequests() {
    this.stopped = true;
    for (const request of this.requests.values()) this.cancel(request);
  }

  private cancel(request: RequestGroup) {
    this.queue.delete(request);
    this.requests.delete(request.url);
    request.controller.abort();
    for (const image of request.consumers.keys()) this.owners.delete(image);
    request.consumers.clear();
  }

  protected override createTile(coords: L.Coords, done: L.DoneCallback) {
    const image = document.createElement("img");
    image.alt = "";
    if (this.stopped) return image;
    // Multiple world copies can share a wrapped URL. Use one in-flight GET.
    const url = this.getTileUrl(coords);
    let request = this.requests.get(url);
    if (!request) {
      request = { url, controller: new AbortController(), consumers: new Map() };
      this.requests.set(url, request);
      this.queue.add(request);
      // Let Leaflet attach the tile and fire tileloadstart first.
      queueMicrotask(() => this.pump());
    }
    request.consumers.set(image, done);
    this.owners.set(image, request);
    return image;
  }

  private pump() {
    // Bound the work already in flight if the provider refuses the first batch.
    for (const request of this.queue) {
      if (this.stopped || this.active >= 6) break;
      this.queue.delete(request);
      this.active++;
      void this.loadTile(request).finally(() => {
        this.active--;
        this.pump();
      });
    }
  }

  private async loadTile(request: RequestGroup) {
    const { controller, consumers, url } = request;
    const { signal } = controller;
    const deadline = window.setTimeout(() => controller.abort(), 15000);
    let blob: Blob;
    try {
      const response = await fetch(url, { mode: "cors", credentials: "omit", signal });
      if (!response.ok) {
        controller.abort();
        throw new TileRequestError(response.status, response.headers.get("Retry-After"));
      }
      blob = await response.blob();
    } catch (error) {
      if (this.requests.get(url) !== request) return;
      this.requests.delete(url);
      const failure = error instanceof TileRequestError ? error : new TileRequestError();
      for (const [image, done] of consumers) {
        this.owners.delete(image);
        if (!this.stopped) done(failure, image);
      }
      return;
    } finally {
      window.clearTimeout(deadline);
    }
    if (this.requests.get(url) !== request) return;
    const blobUrl = URL.createObjectURL(blob);
    try {
      // A wrapped copy may be added or pruned during decode. Settle each
      // subscriber independently so cancelling one cannot fail another.
      for (const [image, done] of consumers) {
        let failure: TileRequestError | undefined;
        try {
          image.src = blobUrl;
          await image.decode();
        } catch {
          failure = new TileRequestError();
        }
        if (this.owners.get(image) !== request) continue;
        this.owners.delete(image);
        consumers.delete(image);
        done(failure, image);
      }
    } finally {
      URL.revokeObjectURL(blobUrl);
      if (this.requests.get(url) === request) this.requests.delete(url);
    }
  }
}
