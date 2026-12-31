# Map interaction review

The database-migration hold is historical. See [current status](PROJECT_STATUS.md) and [map requirements](PRD_V2_EN.md#5-v23--personalized-map).

[AtlasMap](../components/map/atlas-map.tsx) resolves site selection, renders the pinned museum popup, manages marker focus and hover hints, and restores navigation with [map navigation](../lib/map-navigation.ts). Preserve selected marker priority and responsive sheets. See [progress](V2_PROGRESS.md) for navigation checks and tooltip fixes.

The original suggestions for closer search zoom, exact popup timing after motion and extra highlighting in crowded areas remain optional UX review points. No pulse effect or additional zoom change is scheduled.
