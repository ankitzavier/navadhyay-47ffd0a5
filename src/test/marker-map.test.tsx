import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ maps: [] as any[] }));
vi.mock('@/contexts/ThemeContext', () => ({ useTheme: () => ({ theme: 'light' }) }));
vi.mock('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url', () => ({ default: '' }));
vi.mock('maplibre-gl', () => ({
  setWorkerUrl: vi.fn(),
  Map: class {
    zoom = 12;
    fitBounds = vi.fn(() => { this.zoom = 13; });
    jumpTo = vi.fn((options) => { this.zoom = options.zoom; });
    easeTo = vi.fn((options) => { if (options.zoom !== undefined) this.zoom = options.zoom; });
    getZoom = () => this.zoom;
    addControl() {}
    on() {}
    remove() {}
    constructor() { mocks.maps.push(this); }
  },
  Marker: class {
    setLngLat() { return this; }
    addTo() { return this; }
    remove() {}
  },
  NavigationControl: class {},
  LngLatBounds: class { extend() { return this; } },
}));

import MarkerMap from '@/components/maps/MarkerMap';

const markers = [
  { id: 'library:one', lat: 25.5941, lng: 85.1376 },
  { id: 'pg:two', lat: 25.61, lng: 85.16 },
];
const freshMarkers = () => markers.map((marker) => ({ ...marker }));

beforeEach(() => { mocks.maps.length = 0; });
afterEach(cleanup);

describe('MarkerMap camera stability', () => {
  it('preserves user zoom when selecting a pin and receiving equivalent results', () => {
    const { rerender } = render(<MarkerMap markers={freshMarkers()} />);
    const map = mocks.maps[0];
    expect(map.fitBounds).toHaveBeenCalledTimes(1);
    map.zoom = 17;
    rerender(<MarkerMap markers={freshMarkers()} selectedId="library:one" />);
    expect(map.zoom).toBe(17);
    expect(map.fitBounds).toHaveBeenCalledTimes(1);
    expect(map.easeTo).toHaveBeenLastCalledWith(expect.objectContaining({ center: [85.1376, 25.5941], zoom: 17 }));
    const selectionCalls = map.easeTo.mock.calls.length;
    rerender(<MarkerMap markers={freshMarkers().reverse()} selectedId="library:one" userLocation={{ lat: 25.6, lng: 85.14 }} />);
    expect(map.fitBounds).toHaveBeenCalledTimes(1);
    expect(map.easeTo).toHaveBeenCalledTimes(selectionCalls);
    expect(map.zoom).toBe(17);
  });

  it('zooms a selected pin to at least level 15', () => {
    const { rerender } = render(<MarkerMap markers={freshMarkers()} />);
    const map = mocks.maps[0];
    rerender(<MarkerMap markers={freshMarkers()} selectedId="pg:two" />);
    expect(map.zoom).toBe(15);
  });

  it('fits again only when the result locations actually change', () => {
    const { rerender } = render(<MarkerMap markers={freshMarkers()} />);
    const map = mocks.maps[0];
    rerender(<MarkerMap markers={[markers[0], { ...markers[1], lat: 25.7 }]} />);
    expect(map.fitBounds).toHaveBeenCalledTimes(2);
  });

  it('does not reset a single-marker camera on unrelated renders', () => {
    const { rerender } = render(<MarkerMap markers={[{ ...markers[0] }]} />);
    const map = mocks.maps[0];
    map.zoom = 18;
    rerender(<MarkerMap markers={[{ ...markers[0] }]} />);
    expect(map.jumpTo).toHaveBeenCalledTimes(1);
    expect(map.zoom).toBe(18);
  });

  it('respects disabled automatic fitting even for a single marker', () => {
    render(<MarkerMap markers={[markers[0]]} fitToMarkers={false} />);
    expect(mocks.maps[0].jumpTo).not.toHaveBeenCalled();
  });
});