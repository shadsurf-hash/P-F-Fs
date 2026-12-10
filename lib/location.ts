import * as Location from "expo-location";
import { withTimeout } from "@/lib/withTimeout";

const LOCATION_TIMEOUT_MS = 12000;

export function getCurrentPosition() {
  return withTimeout(
    Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    }),
    LOCATION_TIMEOUT_MS,
    "Location request timed out"
  );
}
