export interface LocalizedAttraction {
  name?: string;
  description?: string;
}

export interface LocalizedJrPass {
  name?: string;
  duration?: string;
  note?: string;
}

export interface LocalizedTripTemplate {
  name?: string;
  subtitle?: string;
}

export interface LocalizedRouteTrainType {
  name: string;
  desc: string;
}

export interface LocalizedRouteDetail {
  duration?: string;
  fare?: string;
  operator?: string;
  frequency?: string;
  reservation?: string;
  passCoverage?: string;
  description?: string;
  trainTypes?: LocalizedRouteTrainType[];
  amenities?: string[];
  stops?: string[];
}

export interface LocalizedRailOp {
  scheduleSummary?: string;
  seasonalNote?: string;
  scenicSeatTip?: string;
  oversizedBaggageRule?: string;
  bookingName?: string;
  bookingHint?: string;
}

export interface LocalizedScenicCorridor {
  badge?: string;
  title?: string;
  description?: string;
  seatSide?: string;
}

export interface LocalizedStationGuide {
  ekibenName?: string;
  ekibenNote?: string;
  facilities?: string[];
}

export interface LocalizedFareLeg {
  from?: string;
  to?: string;
  train?: string;
  duration?: string;
  note?: string;
}

export interface LocalizedLiveTrain {
  trainName?: string;
  directionLabel?: string;
  scheduleNote?: string;
}

export interface LocalizedPeakPeriod {
  label?: string;
  lines?: string;
  detail?: string;
}

export interface LocalizedPrivatePass {
  name?: string;
  duration?: string;
  coverage?: string;
  note?: string;
}

export interface LocalizedDataBundle {
  attractions?: Record<string, LocalizedAttraction>;
  jrPasses?: Record<string, LocalizedJrPass>;
  tripTemplates?: Record<string, LocalizedTripTemplate>;
  routeDetails?: Record<string, LocalizedRouteDetail>;
  railOps?: Record<string, LocalizedRailOp>;
  scenicCorridors?: Record<string, LocalizedScenicCorridor>;
  stationGuides?: Record<string, LocalizedStationGuide>;
  fareLegs?: Record<string, LocalizedFareLeg>;
  liveTrains?: Record<string, LocalizedLiveTrain>;
  stationBoundaries?: Record<string, string>;
  peakPeriods?: Record<string, LocalizedPeakPeriod>;
  privatePasses?: Record<string, LocalizedPrivatePass>;
  stations?: Record<string, string>;
}
