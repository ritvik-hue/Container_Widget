export interface UNSNode {
  id: string;
  type: string;
  name?: string;
  path: string | null;
  parentId: string | null;
}

export interface SeriesSlot {
  from: number;
  to: number;
  label: string;
  value: number | null;
  quality: string;
  isPartial?: boolean;
}

export interface SeriesAggregation {
  operator: string;
  downscale: number;
  resolution: string;
}

export interface SeriesMeta {
  type: string;
  key: string;
  unit: string | null;
  dataPrecision: number | null;
  aggregation: SeriesAggregation;
  devID: string;
  sensor: string;
}

export interface SeriesPayload {
  __type: 'series';
  path: string;
  meta: SeriesMeta;
  range: { from: number; to: number };
  slots: SeriesSlot[];
}

export interface ScalarBinding { key: string; topic: string; }
export interface SeriesBinding  { key: string; topic: string; type: 'series'; }
export type BindingEntry = ScalarBinding | SeriesBinding;

export interface DataEntry {
  key: string;
  value: string | number | null | SeriesPayload;
}

export interface Duration {
  id: string;
  label?: string;
  x?: number;
  xPeriod: string; // "minute" | "hour" | "day" | "week" | "month" | "year"
}

export interface TimeConfig {
  timezone: string;
  type: 'local' | 'fixed' | string;
  startTime: number | null;
  endTime: number | null;
  defaultDurationId: string;
  allDurations: Duration[];
  defaultPeriodicity: 'minute' | 'hourly' | 'daily' | 'weekly' | 'monthly';
}

export type WidgetEvent =
  | { type: 'TIME_CHANGE'; payload: { startTime: string; endTime: string; periodicity: string } }
  | { type: 'FILTER_CHANGE'; payload: Record<string, unknown> };

// ---------------------------------------------------------------------------
// ContainerWidget — purely visual layout container. No data bindings.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Alerts (Container Widget)
// ---------------------------------------------------------------------------

export type AlertTargetType = 'UNS' | 'String';
export type AlertOperator = '>' | '<' | '=' | '!=' | '<>' | '><';
export type AlertStringOperator =
  | 'contains'
  | 'not_contains'
  | 'equals'
  | 'not_equals'
  | 'starts_with'
  | 'ends_with';

export interface AlertTimeInterval {
  id: string;
  startTime: string; // "HH:MM" 24h
  endTime: string;
}

export interface Alert {
  id: string;
  label: string;
  targetType: AlertTargetType;
  isString: boolean;
  source: { unsPath: string };           // bindable when targetType === 'UNS'
  operator: AlertOperator | '';
  stringOperator: AlertStringOperator | '';
  value: number | null;
  stringValue: string;
  startRange: number | null;
  endRange: number | null;
  backgroundColor: string;
  strokeColor: string;
  valueRestriction: {
    enabled: boolean;
    min: number | null;
    max: number | null;
  };
  validityTimeInterval: {
    enabled: boolean;
    intervals: AlertTimeInterval[];
  };
}

export const ALERT_OPERATOR_OPTIONS: Array<{ value: AlertOperator; label: string }> = [
  { value: '>',  label: '> (Greater Than)' },
  { value: '<',  label: '< (Less Than)' },
  { value: '=',  label: '= (Equal to)' },
  { value: '!=', label: '!= (Not equal to)' },
  { value: '<>', label: '<> (Range)' },
  { value: '><', label: '>< (Out from range)' },
];

export const ALERT_STRING_OPERATOR_OPTIONS: Array<{ value: AlertStringOperator; label: string }> = [
  { value: 'contains',     label: 'Contains' },
  { value: 'not_contains', label: 'Does not contain' },
  { value: 'equals',       label: 'Equals' },
  { value: 'not_equals',   label: 'Not equal to' },
  { value: 'starts_with',  label: 'Starts with' },
  { value: 'ends_with',    label: 'Ends with' },
];

export function operatorTakesRange(op: AlertOperator | ''): boolean {
  return op === '<>' || op === '><';
}

export interface ContainerWidgetUIConfig {
  name: string;                // displayed title above the container body
  size: {
    width: number;             // px
    height: number;            // px
  };
  stroke: {
    enabled: boolean;
    width: number;             // px
    color: string;             // hex
  };
  borderRadius: {              // px per corner
    tl: number;
    tr: number;
    br: number;
    bl: number;
  };
  backgroundColor: string;     // hex
  alerts: Alert[];
}

export interface ContainerWidgetEnvelope {
  _id: string;
  type: 'ContainerWidget';
  general: { title: string };
  timeConfig?: TimeConfig;
  uiConfig: ContainerWidgetUIConfig;
  dynamicBindingPathList: Array<BindingEntry>;
}
