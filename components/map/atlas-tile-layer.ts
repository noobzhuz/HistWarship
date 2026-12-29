import L from "leaflet";

// The wheel and slider send non-animated setView calls at frame rate. Leaflet
// normally discards even same-level tiles on each viewprereset. Keep its native
// zoom transform during the gesture and reconcile the grid once it settles.
export class AtlasTileLayer extends L.TileLayer {
  override getEvents() {
    const events = super.getEvents!();
    if (!events.zoomanim) return events;
    let resetting = false;
    let zooming = false;
    let pending: number | undefined;
    const cancel = () => {
      window.clearTimeout(pending);
      pending = undefined;
    };
    this.once("remove", cancel);
    return {
      ...events,
      viewprereset: () => { resetting = true; },
      zoomstart: () => { zooming = true; },
      zoomend: () => { zooming = false; },
      zoom: (event: L.LeafletEvent) => {
        if (!resetting) {
          cancel();
          events.zoom.call(this, event);
        }
      },
      move: (event: L.LeafletEvent) => {
        if (!resetting && !zooming) events.move?.call(this, event);
      },
      moveend: (event: L.LeafletEvent) => {
        if (!resetting) events.moveend.call(this, event);
      },
      viewreset: (event: L.LeafletEvent) => {
        resetting = false;
        cancel();
        const zoom = this._map.getZoom();
        const delta = zoom - (this._tileZoom ?? zoom);
        // Refresh sooner when zooming out exposes new territory or a long
        // gesture would leave the previous level excessively magnified.
        if (delta < -0.5 || delta > 2.5) {
          events.viewreset.call(this, event);
          return;
        }
        const transform = { ...event, center: this._map.getCenter(), zoom, noUpdate: true };
        events.zoomanim.call(this, transform);
        pending = window.setTimeout(() => events.viewreset.call(this, event), 105);
      },
    };
  }
}
