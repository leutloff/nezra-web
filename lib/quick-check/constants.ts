export type VehicleClassId = "small-car" | "compact-van" | "large-van" | "refrigerated-van";

/** A publication that a source relies on. Its name is the same in every language. */
export interface Reference {
  name: string;
  url: string;
}

export interface Source {
  text: { de: string; en: string };
  references: readonly Reference[];
}

export interface Constant {
  value: number;
  unit: "kW" | "ratio";
  source: Source;
}

export interface VehicleClass {
  id: VehicleClassId;
  label: { de: string; en: string };
  consumptionKwhPer100Km: number;
  source: Source;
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

/** The values of the constants, without units and sources. */
export type ConstantValues = Record<
  "gridLimitKw" | "maxChargingPowerPerVehicleKw" | "baseLoadKw" | "chargingEfficiency",
  number
>;

/** What a stored check holds of the constants it was calculated with. */
export interface SavedConstants {
  constantsVersion: string;
  constantValues: ConstantValues;
}

const fixedValue: Source = {
  text: { de: "Fester Wert", en: "Fixed value" },
  references: [],
};

const savedValue: Source = {
  text: { de: "Gespeicherter Wert dieses Checks", en: "Saved value of this check" },
  references: [],
};

/**
 * Change `version` whenever a value that affects a result or the formula changes.
 * Stored checks keep the values but not the formula, so a change of the formula
 * must also decide what happens to them.
 */
export const quickCheckConstants: QuickCheckConstants = {
  version: "2.0.0",
  gridLimitKw: { value: 44, unit: "kW", source: fixedValue },
  maxChargingPowerPerVehicleKw: { value: 11, unit: "kW", source: fixedValue },
  baseLoadKw: { value: 4, unit: "kW", source: fixedValue },
  chargingEfficiency: {
    value: 0.9,
    unit: "ratio",
    source: {
      text: {
        de: "Annahme: Verluste von etwa 5 bis 10 % an einer Wallbox",
        en: "Assumption: losses of about 5 to 10% at a wallbox",
      },
      references: [
        {
          name: "ADAC",
          url: "https://www.adac.de/rund-ums-fahrzeug/elektromobilitaet/laden/ladeverluste-elektroauto-studie/",
        },
      ],
    },
  },
  vehicleClasses: [
    {
      id: "small-car",
      label: { de: "Kleinwagen", en: "Small car" },
      consumptionKwhPer100Km: 16,
      source: {
        text: {
          de: "Annahme: 15,9 bis 19,9 kWh/100 km im Vergleich von Kleinwagen",
          en: "Assumption: 15.9 to 19.9 kWh/100 km in a comparison of small cars",
        },
        references: [
          {
            name: "ADAC",
            url: "https://www.adac.de/rund-ums-fahrzeug/elektromobilitaet/elektroauto/guenstigste-elektro-kleinwagen-vergleich/",
          },
        ],
      },
    },
    {
      id: "compact-van",
      label: { de: "Kleintransporter", en: "Compact van" },
      consumptionKwhPer100Km: 22,
      source: {
        text: {
          de: "Annahme: Renault Kangoo E-Tech mit 15,5 und 24,6 kWh/100 km in zwei Berichten",
          en: "Assumption: Renault Kangoo E-Tech with 15.5 and 24.6 kWh/100 km in two reports",
        },
        references: [
          {
            name: "Edison",
            url: "https://edison.media/verkehr/renault-kangoo-rapid-e-tech-der-tueroeffner/25227939/",
          },
          {
            name: "Auto Bild",
            url: "https://www.autobild.de/artikel/renault-kangoo-e-tech-fahrbericht-25732291.html",
          },
        ],
      },
    },
    {
      id: "large-van",
      label: { de: "Transporter", en: "Large van" },
      consumptionKwhPer100Km: 26,
      source: {
        text: {
          de: "Annahme: Mercedes eSprinter mit 21,9 kWh/100 km, Ford E-Transit mit 24 bis 26 kWh/100 km in der Stadt und 30 bis 32 kWh/100 km auf der Autobahn",
          en: "Assumption: Mercedes eSprinter with 21.9 kWh/100 km, Ford E-Transit with 24 to 26 kWh/100 km in the city and 30 to 32 kWh/100 km on the motorway",
        },
        references: [
          {
            name: "auto motor und sport",
            url: "https://www.auto-motor-und-sport.de/elektroauto/verbrauchstest-mercedes-esprinter-prototyp-2-19-kwh/",
          },
          {
            name: "electrive",
            url: "https://www.electrive.com/2023/02/07/ford-e-transit-review-opening-up-new-ways",
          },
        ],
      },
    },
    {
      id: "refrigerated-van",
      label: { de: "Kühltransporter", en: "Refrigerated van" },
      consumptionKwhPer100Km: 30,
      source: {
        text: {
          de: "Annahme: keine Messung gefunden, geschätzt mit 4 kWh/100 km mehr als beim Transporter",
          en: "Assumption: no measurement found, estimated at 4 kWh/100 km above the large van",
        },
        references: [],
      },
    },
  ],
};

export function valuesOf(constants: QuickCheckConstants): ConstantValues {
  return {
    gridLimitKw: constants.gridLimitKw.value,
    maxChargingPowerPerVehicleKw: constants.maxChargingPowerPerVehicleKw.value,
    baseLoadKw: constants.baseLoadKw.value,
    chargingEfficiency: constants.chargingEfficiency.value,
  };
}

/**
 * `constants` with the version and the values of a stored check. A value that
 * differs gets its own source, because the current one names another number.
 */
export function withSavedValues(
  constants: QuickCheckConstants,
  { constantsVersion, constantValues }: SavedConstants,
): QuickCheckConstants {
  const withValue = (id: keyof ConstantValues): Constant => {
    const constant = constants[id];
    const value = constantValues[id];
    return value === constant.value ? constant : { ...constant, value, source: savedValue };
  };
  return {
    ...constants,
    version: constantsVersion,
    gridLimitKw: withValue("gridLimitKw"),
    maxChargingPowerPerVehicleKw: withValue("maxChargingPowerPerVehicleKw"),
    baseLoadKw: withValue("baseLoadKw"),
    chargingEfficiency: withValue("chargingEfficiency"),
  };
}
