export type VehicleClassId = "small-car" | "compact-van" | "large-van" | "refrigerated-van";

export interface Constant {
  value: number;
  unit: string;
  source: string;
}

export interface VehicleClass {
  id: VehicleClassId;
  label: { de: string; en: string };
  consumptionKwhPer100Km: number;
  source: string;
}

export interface QuickCheckConstants {
  version: string;
  gridLimitKw: Constant;
  maxChargingPowerPerVehicleKw: Constant;
  baseLoadKw: Constant;
  /** Share of the grid energy that reaches the battery. */
  chargingEfficiency: Constant;
  vehicleClasses: readonly VehicleClass[];
}

/** Change `version` whenever a value that affects a result or the formula changes. */
export const quickCheckConstants: QuickCheckConstants = {
  version: "2.0.0",
  gridLimitKw: { value: 44, unit: "kW", source: "Product requirement" },
  maxChargingPowerPerVehicleKw: { value: 11, unit: "kW", source: "Product requirement" },
  baseLoadKw: { value: 4, unit: "kW", source: "Product requirement" },
  chargingEfficiency: {
    value: 0.9,
    unit: "ratio",
    source:
      "Assumption: losses of about 5 to 10 % at a wallbox, ADAC study " +
      "(https://www.adac.de/rund-ums-fahrzeug/elektromobilitaet/laden/ladeverluste-elektroauto-studie/)",
  },
  vehicleClasses: [
    {
      id: "small-car",
      label: { de: "Kleinwagen", en: "Small car" },
      consumptionKwhPer100Km: 16,
      source:
        "Assumption: 15.9 to 19.9 kWh/100 km in the ADAC comparison " +
        "(https://www.adac.de/rund-ums-fahrzeug/elektromobilitaet/elektroauto/guenstigste-elektro-kleinwagen-vergleich/)",
    },
    {
      id: "compact-van",
      label: { de: "Kleintransporter", en: "Compact van" },
      consumptionKwhPer100Km: 22,
      source:
        "Assumption: Renault Kangoo E-Tech with 15.5 kWh/100 km at Edison " +
        "(https://edison.media/verkehr/renault-kangoo-rapid-e-tech-der-tueroeffner/25227939/) " +
        "and 24.6 kWh/100 km at Auto Bild " +
        "(https://www.autobild.de/artikel/renault-kangoo-e-tech-fahrbericht-25732291.html)",
    },
    {
      id: "large-van",
      label: { de: "Transporter", en: "Large van" },
      consumptionKwhPer100Km: 26,
      source:
        "Assumption: Mercedes eSprinter with 21.9 kWh/100 km at auto motor und sport " +
        "(https://www.auto-motor-und-sport.de/elektroauto/verbrauchstest-mercedes-esprinter-prototyp-2-19-kwh/), " +
        "Ford E-Transit with 24 to 26 kWh/100 km in the city and 30 to 32 kWh/100 km on the motorway at electrive " +
        "(https://www.electrive.com/2023/02/07/ford-e-transit-review-opening-up-new-ways)",
    },
    {
      id: "refrigerated-van",
      label: { de: "Kühltransporter", en: "Refrigerated van" },
      consumptionKwhPer100Km: 30,
      source:
        "Assumption: no measurement found, estimated at 4 kWh/100 km above the large van",
    },
  ],
};
