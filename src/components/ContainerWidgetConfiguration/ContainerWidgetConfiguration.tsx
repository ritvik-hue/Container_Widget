import { useState, useEffect, useRef } from 'react';
import { TextInput } from '@faclon-labs/design-sdk/TextInput';
import { Divider } from '@faclon-labs/design-sdk/Divider';
import { ColorInput } from '@faclon-labs/design-sdk/ColorPicker';
import { IconButton } from '@faclon-labs/design-sdk/IconButton';
import { Tooltip } from '@faclon-labs/design-sdk/Tooltip';
import { ProductAccordionItem } from '@faclon-labs/design-sdk/ProductAccordion';
import { Badge } from '@faclon-labs/design-sdk/Badge';
import { Maximize2, Minimize2, Plus, Minus, Lock, Unlock } from 'react-feather';
import { Alert, BindingEntry, ContainerWidgetEnvelope, ContainerWidgetUIConfig } from '../../iosense-sdk/types';
import { useUNSTree, UNSTree } from '../../iosense-sdk/useUNSTree';
import { AddAlertPanel } from './panels/AddAlertPanel';
import { AlertTile } from './panels/AlertTile';
import './ContainerWidgetConfiguration.css';

interface ContainerWidgetConfigurationProps {
  config: ContainerWidgetEnvelope | undefined;
  authentication?: string;
  onChange: (config: ContainerWidgetEnvelope) => void;

  // Angular UNS injection — all three or none.
  unsTree?: UNSTree;
  isLoadingTree?: boolean;
  onLoadWorkspaces?: () => void;
  resolveUNSValue?: (rawValue: string) => string;
}

const VARIABLE_REGEX = /^\{\{(.+)\}\}$/;

function buildAlertBindings(alerts: Alert[]): BindingEntry[] {
  const out: BindingEntry[] = [];
  alerts.forEach((a, idx) => {
    const raw = a.source.unsPath.trim();
    const m = VARIABLE_REGEX.exec(raw);
    if (!m) return;
    out.push({ key: `alerts[${idx}].source.unsPath`, topic: m[1] });
  });
  return out;
}

const DEFAULT_CONFIG: ContainerWidgetUIConfig = {
  name: '',
  size: { width: 320, height: 200 },
  stroke: { enabled: false, width: 1, color: '#d9d9d9' },
  borderRadius: { tl: 0, tr: 0, br: 0, bl: 0 },
  backgroundColor: '#ffffff',
  alerts: [],
};

function buildEnvelope(
  existing: ContainerWidgetEnvelope | undefined,
  uiConfig: ContainerWidgetUIConfig,
): ContainerWidgetEnvelope {
  return {
    _id: existing?._id ?? `container_${Date.now()}`,
    type: 'ContainerWidget',
    general: { title: uiConfig.name },
    uiConfig,
    dynamicBindingPathList: buildAlertBindings(uiConfig.alerts),
  };
}

const pos = (v: string) => Math.max(0, Number(v) || 0);

function CornerIcon({ corner }: { corner: 'tl' | 'tr' | 'bl' | 'br' }) {
  const paths: Record<typeof corner, string> = {
    tl: 'M 13 2 H 6 a 4 4 0 0 0 -4 4 V 13',
    tr: 'M 3 2 H 10 a 4 4 0 0 1 4 4 V 13',
    bl: 'M 13 14 H 6 a 4 4 0 0 1 -4 -4 V 3',
    br: 'M 3 14 H 10 a 4 4 0 0 0 4 -4 V 3',
  };
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[corner]} />
    </svg>
  );
}

export function ContainerWidgetConfiguration(props: ContainerWidgetConfigurationProps) {
  const { config, authentication, onChange } = props;

  const hasInjectedUNS =
    props.unsTree !== undefined &&
    props.onLoadWorkspaces !== undefined &&
    props.resolveUNSValue !== undefined;

  const hookResult = useUNSTree(hasInjectedUNS ? undefined : authentication);

  const unsTree         = hasInjectedUNS ? props.unsTree!                : hookResult.unsTree;
  const isLoadingTree   = hasInjectedUNS ? (props.isLoadingTree ?? false): hookResult.isLoadingTree;
  const loadWorkspaces  = hasInjectedUNS ? props.onLoadWorkspaces!       : hookResult.loadWorkspaces;
  const resolveUNSValue = hasInjectedUNS ? props.resolveUNSValue!        : hookResult.resolveUNSValue;

  const [ui, setUi] = useState<ContainerWidgetUIConfig>(
    config?.uiConfig ?? DEFAULT_CONFIG,
  );
  const [perCornerMode, setPerCornerMode] = useState<boolean>(false);
  const [aspectLocked, setAspectLocked] = useState<boolean>(false);
  const [aspectRatio, setAspectRatio] = useState<number>(1);
  const [alertsExpanded, setAlertsExpanded] = useState<boolean>(true);
  const [alertModalOpen, setAlertModalOpen] = useState<boolean>(false);
  const [editingAlert, setEditingAlert] = useState<Alert | null>(null);
  const [modalAnchor, setModalAnchor] = useState<{ x: number; y: number }>({ x: 316, y: 120 });
  const rootRef = useRef<HTMLDivElement>(null);
  const alertsRowRef = useRef<HTMLDivElement>(null);

  function computeAnchorFromRef(
    ref: { current: HTMLElement | null },
    estHeight = 500,
  ) {
    const headerEl = ref.current?.querySelector('.fds-pa-item__header') ?? ref.current;
    const anchorRect = headerEl?.getBoundingClientRect();
    const panelEl = rootRef.current?.closest('.app__config') ?? rootRef.current;
    const panelRect = panelEl?.getBoundingClientRect();
    const x = (panelRect?.right ?? 0) + 20;
    const margin = 16;
    const vh = window.innerHeight;
    let y = anchorRect?.top ?? margin;
    if (y + estHeight + margin > vh) {
      y = Math.max(margin, vh - estHeight - margin);
    }
    if (y < margin) y = margin;
    setModalAnchor({ x, y });
    document.documentElement.style.setProperty('--dpw-anchor-y', `${y}px`);
  }

  useEffect(() => {
    if (config?.uiConfig) {
      setUi(config.uiConfig);
      const { tl, tr, br, bl } = config.uiConfig.borderRadius;
      setPerCornerMode(!(tl === tr && tr === br && br === bl));
    } else {
      onChange(buildEnvelope(undefined, DEFAULT_CONFIG));
    }
  }, [config?._id]);

  function update(patch: Partial<ContainerWidgetUIConfig>) {
    const next = { ...ui, ...patch };
    setUi(next);
    onChange(buildEnvelope(config, next));
  }

  function updateRadius(patch: Partial<ContainerWidgetUIConfig['borderRadius']>) {
    const next: ContainerWidgetUIConfig = {
      ...ui,
      borderRadius: { ...ui.borderRadius, ...patch },
    };
    setUi(next);
    onChange(buildEnvelope(config, next));
  }

  function updateStroke(patch: Partial<ContainerWidgetUIConfig['stroke']>) {
    update({ stroke: { ...ui.stroke, ...patch } });
  }

  function updateSize(patch: Partial<ContainerWidgetUIConfig['size']>) {
    update({ size: { ...ui.size, ...patch } });
  }

  function changeWidth(w: number) {
    if (aspectLocked && aspectRatio > 0) {
      const h = Math.max(0, Math.round(w / aspectRatio));
      update({ size: { width: w, height: h } });
    } else {
      updateSize({ width: w });
    }
  }

  function changeHeight(h: number) {
    if (aspectLocked && aspectRatio > 0) {
      const w = Math.max(0, Math.round(h * aspectRatio));
      update({ size: { width: w, height: h } });
    } else {
      updateSize({ height: h });
    }
  }

  function toggleAspectLock() {
    if (!aspectLocked) {
      const { width, height } = ui.size;
      if (width > 0 && height > 0) setAspectRatio(width / height);
    }
    setAspectLocked((v) => !v);
  }

  function updateRadiusAll(n: number) {
    updateRadius({ tl: n, tr: n, br: n, bl: n });
  }

  function updateRadiusCorner(patch: Partial<ContainerWidgetUIConfig['borderRadius']>) {
    updateRadius(patch);
  }

  function openAddAlert(e: React.MouseEvent) {
    e.stopPropagation();
    computeAnchorFromRef(alertsRowRef, 720);
    setEditingAlert(null);
    setAlertModalOpen(true);
  }

  function openEditAlert(alert: Alert) {
    computeAnchorFromRef(alertsRowRef, 720);
    setEditingAlert(alert);
    setAlertModalOpen(true);
  }

  function closeAlertModal() {
    setAlertModalOpen(false);
    setEditingAlert(null);
  }

  function saveAlert(alert: Alert) {
    const exists = ui.alerts.some((a) => a.id === alert.id);
    const nextAlerts = exists
      ? ui.alerts.map((a) => (a.id === alert.id ? alert : a))
      : [...ui.alerts, alert];
    update({ alerts: nextAlerts });
    closeAlertModal();
  }

  function deleteAlert(id: string) {
    update({ alerts: ui.alerts.filter((a) => a.id !== id) });
  }

  const { tl, tr, br, bl } = ui.borderRadius;
  const allEqual = tl === tr && tr === br && br === bl;
  const singleValue = allEqual ? String(tl) : '';
  const singlePlaceholder = allEqual ? '0' : 'Mixed';

  return (
    <div className="dpw-config" ref={rootRef}>
      <div className="dpw-config__header">
        <span className="dpw-config__title LabelMediumDefault">Container Widget</span>
      </div>

      <div className="dpw-config__body">
        <TextInput
          label="Widget Name"
          placeholder="Enter widget name"
          value={ui.name}
          onChange={({ value }) => update({ name: value })}
        />

        <Divider variant="Muted" className="dpw-config__divider" />

        <div className="dpw-config__size-row">
          <TextInput
            label="Width"
            type="number"
            min={0}
            suffix="px"
            value={String(ui.size.width)}
            onChange={({ value }) => changeWidth(pos(value))}
          />
          <TextInput
            label="Height"
            type="number"
            min={0}
            suffix="px"
            value={String(ui.size.height)}
            onChange={({ value }) => changeHeight(pos(value))}
          />
          <div className="dpw-config__lock">
            <Tooltip bodyText={aspectLocked ? 'Unlock aspect ratio' : 'Lock aspect ratio'}>
              <IconButton
                size="Small"
                accessibilityLabel={aspectLocked ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
                icon={aspectLocked ? <Lock size={16} /> : <Unlock size={16} />}
                onClick={toggleAspectLock}
              />
            </Tooltip>
          </div>
        </div>

        <ColorInput
          label="Background Color"
          placeholder="#ffffff"
          value={ui.backgroundColor}
          onChange={(hex) => update({ backgroundColor: hex })}
        />

        <Divider variant="Muted" className="dpw-config__divider" />

        <div className="dpw-config__section">
          <div className="dpw-config__section-header">
            <span className="BodyMediumSemibold">Corner radius</span>
            <Tooltip bodyText={perCornerMode ? 'Single Corner' : 'Individual Corners'}>
              <IconButton
                size="Small"
                isHighlighted
                accessibilityLabel={perCornerMode ? 'Single Corner' : 'Individual Corners'}
                icon={perCornerMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                onClick={() => setPerCornerMode((m) => !m)}
              />
            </Tooltip>
          </div>
          {perCornerMode ? (
            <div className="dpw-config__radius-grid">
              <TextInput
                label=""
                type="number"
                min={0}
                icon={<CornerIcon corner="tl" />}
                value={String(tl)}
                onChange={({ value }) => updateRadiusCorner({ tl: pos(value) })}
              />
              <TextInput
                label=""
                type="number"
                min={0}
                icon={<CornerIcon corner="tr" />}
                value={String(tr)}
                onChange={({ value }) => updateRadiusCorner({ tr: pos(value) })}
              />
              <TextInput
                label=""
                type="number"
                min={0}
                icon={<CornerIcon corner="bl" />}
                value={String(bl)}
                onChange={({ value }) => updateRadiusCorner({ bl: pos(value) })}
              />
              <TextInput
                label=""
                type="number"
                min={0}
                icon={<CornerIcon corner="br" />}
                value={String(br)}
                onChange={({ value }) => updateRadiusCorner({ br: pos(value) })}
              />
            </div>
          ) : (
            <TextInput
              label=""
              type="number"
              min={0}
              suffix="px"
              placeholder={singlePlaceholder}
              value={singleValue}
              onChange={({ value }) => updateRadiusAll(pos(value))}
            />
          )}
        </div>

        <Divider variant="Muted" className="dpw-config__divider" />

        <div className="dpw-config__section dpw-config__section--stroke">
          <div className="dpw-config__section-header">
            <span className="BodyMediumSemibold">Stroke</span>
            <Tooltip bodyText={ui.stroke.enabled ? 'Remove stroke' : 'Add stroke'}>
              <IconButton
                size="Small"
                accessibilityLabel={ui.stroke.enabled ? 'Remove stroke' : 'Add stroke'}
                icon={ui.stroke.enabled ? <Minus size={16} /> : <Plus size={16} />}
                onClick={() => updateStroke({ enabled: !ui.stroke.enabled })}
              />
            </Tooltip>
          </div>
          {ui.stroke.enabled && (
            <>
              <ColorInput
                label=""
                placeholder="#d9d9d9"
                value={ui.stroke.color}
                onChange={(hex) => updateStroke({ color: hex })}
              />
              <TextInput
                label=""
                type="number"
                min={0}
                suffix="px"
                value={String(ui.stroke.width)}
                onChange={({ value }) => updateStroke({ width: pos(value) })}
              />
            </>
          )}
        </div>

        <Divider variant="Muted" className="dpw-config__divider" />

        <div className="dpw-config__alerts" ref={alertsRowRef}>
          <ProductAccordionItem
            title="Alerts"
            isExpanded={alertsExpanded}
            isActive={ui.alerts.length > 0}
            onToggle={() => setAlertsExpanded((e) => !e)}
            trailingIcon={
              ui.alerts.length > 0 ? (
                <Badge label={String(ui.alerts.length)} color="Neutral" emphasis="Subtle" size="Small" />
              ) : undefined
            }
            headerAction={
              <Tooltip bodyText="Add data alert">
                <IconButton
                  size="Small"
                  accessibilityLabel="Add data alert"
                  icon={<Plus size={16} />}
                  onClick={openAddAlert}
                />
              </Tooltip>
            }
          >
            <div className="dpw-config__alerts-list">
              {ui.alerts.map((a) => (
                <AlertTile
                  key={a.id}
                  alert={a}
                  onEdit={() => openEditAlert(a)}
                  onDelete={() => deleteAlert(a.id)}
                />
              ))}
            </div>
          </ProductAccordionItem>
        </div>
      </div>

      <AddAlertPanel
        isOpen={alertModalOpen}
        initial={editingAlert}
        positionX={modalAnchor.x}
        positionY={modalAnchor.y}
        unsTree={unsTree}
        isLoadingTree={isLoadingTree}
        onLoadWorkspaces={() => loadWorkspaces()}
        resolveUNSValue={resolveUNSValue}
        onClose={closeAlertModal}
        onSubmit={saveAlert}
      />
    </div>
  );
}
