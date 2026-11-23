import { ShipType } from "@prisma/client";

export const mapShipType = (typeLabel: string): ShipType => {
  const normalized = typeLabel.trim().toLowerCase();

  if (normalized.includes("ship of the line") || normalized.includes("sailing")) {
    return ShipType.SAILING_WARSHIP;
  }
  if (normalized.includes("aircraft carrier") || normalized === "carrier") {
    return ShipType.AIRCRAFT_CARRIER;
  }
  if (normalized.includes("amphibious") || normalized.includes("landing ship")) {
    return ShipType.AMPHIBIOUS_SHIP;
  }
  if (normalized.includes("missile boat")) return ShipType.MISSILE_BOAT;
  if (normalized.includes("minesweeper")) return ShipType.MINESWEEPER;
  if (normalized.includes("training ship")) return ShipType.TRAINING_SHIP;
  if (normalized.includes("battleship")) return ShipType.BATTLESHIP;
  if (normalized.includes("cruiser")) return ShipType.CRUISER;
  if (normalized.includes("destroyer")) return ShipType.DESTROYER;
  if (normalized.includes("submarine")) return ShipType.SUBMARINE;
  if (normalized.includes("corvette")) return ShipType.CORVETTE;
  if (normalized.includes("frigate")) return ShipType.FRIGATE;

  return ShipType.OTHER;
};
