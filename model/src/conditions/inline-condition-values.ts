type ConditionValueFactory = (obj: any) => any;

interface ConditionValueFactories {
  [type: string]: ConditionValueFactory;
}

const conditionValueFactories: ConditionValueFactories = {};

class Registration {
  type: string;

  constructor(type: string, factory: ConditionValueFactory) {
    conditionValueFactories[type] = factory;
    this.type = type;
  }
}

export abstract class AbstractConditionValue {
  type: string;

  constructor(registration: Registration) {
    if (new.target === AbstractConditionValue) {
      throw new TypeError("Cannot construct ConditionValue instances directly");
    }
    if (!(registration instanceof Registration)) {
      throw new TypeError(
        "You must register your value type! Call registerValueType!"
      );
    }
    this.type = registration.type;
  }

  abstract toPresentationString(): string;
  abstract toExpression(): string;
}

interface ConditionValueData {
  value: string;
  display?: string;
}

interface RelativeTimeValueData {
  timePeriod: string;
  timeUnit: string;
  direction: string;
  timeOnly?: boolean;
}

const valueType = registerValueType("Value", (obj) => ConditionValue.from(obj));
export class ConditionValue extends AbstractConditionValue {
  value: string;
  display: string;

  constructor(value: string, display?: string) {
    super(valueType);
    if (!value || typeof value !== "string") {
      throw Error(`value ${value} is not valid`);
    }
    if (display && typeof display !== "string") {
      throw Error(`display ${display} is not valid`);
    }
    this.value = value;
    this.display = display || value;
  }

  toPresentationString() {
    return this.display;
  }

  toExpression() {
    return this.value;
  }

  static from(obj: ConditionValueData): ConditionValue {
    return new ConditionValue(obj.value, obj.display);
  }

  clone(): ConditionValue {
    return ConditionValue.from(this);
  }
}

export const dateDirections = {
  FUTURE: "in the future",
  PAST: "in the past",
};

export const dateUnits = {
  YEARS: { display: "year(s)", value: "years" },
  MONTHS: { display: "month(s)", value: "months" },
  DAYS: { display: "day(s)", value: "days" },
};
export const timeUnits = {
  HOURS: { display: "hour(s)", value: "hours" },
  MINUTES: { display: "minute(s)", value: "minutes" },
  SECONDS: { display: "second(s)", value: "seconds" },
};
export const dateTimeUnits = Object.assign({}, dateUnits, timeUnits);

export const relativeTimeValueType = registerValueType("RelativeTime", (obj) =>
  RelativeTimeValue.from(obj)
);
export class RelativeTimeValue extends AbstractConditionValue {
  timePeriod: string;
  timeUnit: string;
  direction: string;
  timeOnly: boolean;

  constructor(
    timePeriod: string,
    timeUnit: string,
    direction: string,
    timeOnly = false
  ) {
    super(relativeTimeValueType);
    if (typeof timePeriod !== "string") {
      throw Error(`time period ${timePeriod} is not valid`);
    }
    if (
      !Object.values(dateTimeUnits)
        .map((it) => it.value)
        .includes(timeUnit)
    ) {
      throw Error(`time unit ${timeUnit} is not valid`);
    }
    if (!Object.values(dateDirections).includes(direction)) {
      throw Error(`direction ${direction} is not valid`);
    }
    this.timePeriod = timePeriod;
    this.timeUnit = timeUnit;
    this.direction = direction;
    this.timeOnly = timeOnly;
  }

  toPresentationString() {
    return `${this.timePeriod} ${this.timeUnit} ${this.direction}`;
  }

  toExpression() {
    const timePeriod =
      this.direction === dateDirections.PAST
        ? 0 - Number(this.timePeriod)
        : this.timePeriod;
    return this.timeOnly
      ? `timeForComparison(${timePeriod}, '${this.timeUnit}')`
      : `dateForComparison(${timePeriod}, '${this.timeUnit}')`;
  }

  static from(obj: RelativeTimeValueData): RelativeTimeValue {
    return new RelativeTimeValue(
      obj.timePeriod,
      obj.timeUnit,
      obj.direction,
      obj.timeOnly
    );
  }

  clone(): RelativeTimeValue {
    return RelativeTimeValue.from(this);
  }
}

/**
 * All value types should call this, and should be located in this file.
 * Furthermore the types should be registered without the classes needing to be instantiated.
 *
 * Otherwise we can't guarantee they've been registered for deserialization before
 * valueFrom is called
 */
function registerValueType(
  type: string,
  factory: ConditionValueFactory
): Registration {
  return new Registration(type, factory);
}

export function valueFrom(obj: { type: string; [key: string]: any }): any {
  return conditionValueFactories[obj.type](obj);
}
