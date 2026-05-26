import { Alert, DataEntry, WidgetEvent, ContainerWidgetUIConfig } from '../../iosense-sdk/types';
import './ContainerWidget.css';

interface ContainerWidgetProps {
  config: ContainerWidgetUIConfig;
  data: DataEntry[];
  onEvent: (event: WidgetEvent) => void;
}

function getScalar(key: string, data: DataEntry[]): string | number | null {
  const entry = data.find((d) => d.key === key);
  if (!entry) return null;
  const v = entry.value;
  if (v !== null && typeof v === 'object') return null;
  return v as string | number | null;
}

function withinRestriction(n: number, a: Alert): boolean {
  if (!a.valueRestriction.enabled) return true;
  const { min, max } = a.valueRestriction;
  if (min !== null && n < min) return false;
  if (max !== null && n > max) return false;
  return true;
}

function nowMinutes(): number {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

function withinValidity(a: Alert): boolean {
  if (!a.validityTimeInterval.enabled) return true;
  if (a.validityTimeInterval.intervals.length === 0) return true;
  const t = nowMinutes();
  return a.validityTimeInterval.intervals.some((iv) => {
    const [sh, sm] = iv.startTime.split(':').map(Number);
    const [eh, em] = iv.endTime.split(':').map(Number);
    const start = sh * 60 + sm;
    const end = eh * 60 + em;
    return t >= start && t <= end;
  });
}

function alertMatches(a: Alert, raw: string | number | null): boolean {
  if (raw === null) return false;
  if (a.isString) {
    const s = String(raw);
    switch (a.stringOperator) {
      case 'contains':     return s.includes(a.stringValue);
      case 'not_contains': return !s.includes(a.stringValue);
      case 'equals':       return s === a.stringValue;
      case 'not_equals':   return s !== a.stringValue;
      case 'starts_with':  return s.startsWith(a.stringValue);
      case 'ends_with':    return s.endsWith(a.stringValue);
      default: return false;
    }
  }
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return false;
  if (!withinRestriction(n, a)) return false;
  switch (a.operator) {
    case '>':  return a.value !== null && n > a.value;
    case '<':  return a.value !== null && n < a.value;
    case '=':  return a.value !== null && n === a.value;
    case '!=': return a.value !== null && n !== a.value;
    case '<>': return a.startRange !== null && a.endRange !== null && n >= a.startRange && n <= a.endRange;
    case '><': return a.startRange !== null && a.endRange !== null && (n < a.startRange || n > a.endRange);
    default: return false;
  }
}

function findActiveAlert(config: ContainerWidgetUIConfig, data: DataEntry[]): Alert | null {
  for (let i = 0; i < config.alerts.length; i++) {
    const a = config.alerts[i];
    if (!withinValidity(a)) continue;
    const raw = getScalar(`alerts[${i}].source.unsPath`, data);
    if (alertMatches(a, raw)) return a;
  }
  return null;
}

export function ContainerWidget({ config, data }: ContainerWidgetProps) {
  const active = findActiveAlert(config, data);
  const bg = active?.backgroundColor ?? config.backgroundColor;
  const strokeColor = active?.strokeColor ?? config.stroke.color;
  const strokeOn = active ? true : config.stroke.enabled;

  const { tl, tr, br, bl } = config.borderRadius;
  const containerStyle: React.CSSProperties = {
    width: `${config.size.width}px`,
    height: `${config.size.height}px`,
    backgroundColor: bg,
    borderRadius: `${tl}px ${tr}px ${br}px ${bl}px`,
    border: strokeOn ? `${config.stroke.width}px solid ${strokeColor}` : 'none',
  };

  return <div className="cw__box" style={containerStyle} />;
}
