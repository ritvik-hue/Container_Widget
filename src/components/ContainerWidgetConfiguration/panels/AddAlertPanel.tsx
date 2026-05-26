import { useState, useEffect } from 'react';
import { Modal } from '@faclon-labs/design-sdk/Modal';
import { TextInput } from '@faclon-labs/design-sdk/TextInput';
import { SelectInput } from '@faclon-labs/design-sdk/SelectInput';
import { Checkbox } from '@faclon-labs/design-sdk/Checkbox';
import { Switch } from '@faclon-labs/design-sdk/Switch';
import { Button } from '@faclon-labs/design-sdk/Button';
import { IconButton } from '@faclon-labs/design-sdk/IconButton';
import { DropdownMenu } from '@faclon-labs/design-sdk/DropdownMenu';
import { ActionListItem } from '@faclon-labs/design-sdk/ActionListItem';
import { ColorInput } from '@faclon-labs/design-sdk/ColorPicker';
import { Tag } from '@faclon-labs/design-sdk/Tag';
import { TimeInput, TimeInputValue } from '@faclon-labs/design-sdk/TimeInput';
import { Tooltip } from '@faclon-labs/design-sdk/Tooltip';
import { UNSPathInput } from '@faclon-labs/design-sdk/UNSPathInput';
import { Info, Plus, X } from 'react-feather';
import {
  Alert,
  AlertTimeInterval,
  ALERT_OPERATOR_OPTIONS,
  ALERT_STRING_OPERATOR_OPTIONS,
  operatorTakesRange,
} from '../../../iosense-sdk/types';
import type { UNSTree } from '../../../iosense-sdk/useUNSTree';
import { sanitizeNonNegativeNumber } from '../../../iosense-sdk/numberInput';
import './AddAlertPanel.css';

interface AddAlertPanelProps {
  isOpen: boolean;
  initial: Alert | null;
  positionX: number;
  positionY: number;
  unsTree: UNSTree;
  isLoadingTree: boolean;
  onLoadWorkspaces: () => void;
  resolveUNSValue: (raw: string) => string;
  onClose: () => void;
  onSubmit: (alert: Alert) => void;
}

function emptyAlert(): Alert {
  return {
    id: `al_${Date.now()}`,
    label: '',
    targetType: 'UNS',
    isString: false,
    source: { unsPath: '' },
    operator: '<>',
    stringOperator: 'contains',
    value: null,
    stringValue: '',
    startRange: null,
    endRange: null,
    backgroundColor: '#4ED18F',
    strokeColor: '#4ED18F',
    valueRestriction: { enabled: false, min: null, max: null },
    validityTimeInterval: { enabled: false, intervals: [] },
  };
}

function formatTime(t: TimeInputValue): string {
  return `${String(t.hours).padStart(2, '0')}:${String(t.minutes).padStart(2, '0')}`;
}

const TIP_RESTRICTION =
  'Only triggers this alert when the incoming value falls between the Min and Max you set. Values outside that range are ignored — useful for filtering out noise or sensor spikes.';
const TIP_VALIDITY =
  'Only allows this alert to fire during the time windows you add (for example 9:00 AM – 5:00 PM). Outside those windows the alert stays silent, even if the value matches.';

export function AddAlertPanel(props: AddAlertPanelProps) {
  const {
    isOpen, initial, positionX, positionY,
    unsTree, isLoadingTree, onLoadWorkspaces, resolveUNSValue,
    onClose, onSubmit,
  } = props;

  const [draft, setDraft] = useState<Alert>(emptyAlert());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [opOpen, setOpOpen] = useState(false);
  const [intervalStart, setIntervalStart] = useState<TimeInputValue | null>(null);
  const [intervalEnd, setIntervalEnd] = useState<TimeInputValue | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (initial) {
      setDraft({ ...initial });
      setEditingId(initial.id);
    } else {
      setDraft(emptyAlert());
      setEditingId(null);
    }
    setIntervalStart(null);
    setIntervalEnd(null);
  }, [isOpen, initial?.id]);

  function patch(p: Partial<Alert>) {
    setDraft((d) => ({ ...d, ...p }));
  }

  function updateRestriction(p: Partial<Alert['valueRestriction']>) {
    patch({ valueRestriction: { ...draft.valueRestriction, ...p } });
  }

  function updateValidity(p: Partial<Alert['validityTimeInterval']>) {
    patch({ validityTimeInterval: { ...draft.validityTimeInterval, ...p } });
  }

  const isRange = !draft.isString && operatorTakesRange(draft.operator);
  const opOptions = draft.isString ? ALERT_STRING_OPERATOR_OPTIONS : ALERT_OPERATOR_OPTIONS;
  const operatorLabel = draft.isString
    ? opOptions.find((o) => o.value === draft.stringOperator)?.label ?? ''
    : opOptions.find((o) => o.value === draft.operator)?.label ?? '';

  const sourceValid = draft.source.unsPath.trim().length > 0;

  const valueValid = draft.isString
    ? draft.stringValue.trim().length > 0 && draft.stringOperator !== ''
    : isRange
    ? draft.startRange !== null && draft.endRange !== null
    : draft.value !== null;

  const restrictionValid =
    draft.isString || !draft.valueRestriction.enabled
      ? true
      : draft.valueRestriction.min !== null && draft.valueRestriction.max !== null;

  const fieldsValid =
    draft.label.trim().length > 0 &&
    (draft.isString ? draft.stringOperator !== '' : draft.operator !== '') &&
    sourceValid &&
    valueValid &&
    restrictionValid;

  const isDirty = editingId ? JSON.stringify(draft) !== JSON.stringify(initial) : true;
  const canSubmit = fieldsValid && isDirty;

  function addInterval() {
    if (!intervalStart || !intervalEnd) return;
    const next: AlertTimeInterval = {
      id: `iv_${Date.now()}`,
      startTime: formatTime(intervalStart),
      endTime: formatTime(intervalEnd),
    };
    updateValidity({ intervals: [...draft.validityTimeInterval.intervals, next] });
    setIntervalStart(null);
    setIntervalEnd(null);
  }

  function removeInterval(id: string) {
    updateValidity({
      intervals: draft.validityTimeInterval.intervals.filter((i) => i.id !== id),
    });
  }

  function handleSubmit() {
    onSubmit({ ...draft, id: editingId ?? draft.id });
  }

  return (
    <Modal
      {...({ transparent: true } as any)}
      isOpen={isOpen}
      positionX={positionX}
      positionY={positionY}
      size="Small"
      hasBodyPadding={false}
      className="dpw-side-modal dpw-alert-modal"
      onClose={onClose}
      header={
        <div className="add-ds__header">
          <span className="BodyLargeSemibold">{editingId ? 'Edit Data Alert' : 'Add Data Alert'}</span>
          <IconButton
            size="Medium"
            emphasis="Subtle"
            accessibilityLabel="Close"
            icon={<X size={20} />}
            onClick={onClose}
          />
        </div>
      }
      footer={
        <div className="add-ds__footer">
          <Button
            variant="Primary"
            color="Primary"
            size="Medium"
            isFullWidth
            label={editingId ? 'Save Changes' : 'Add Alert'}
            isDisabled={!canSubmit}
            onClick={handleSubmit}
          />
        </div>
      }
    >
      <div className="add-ds">
        <div className="add-ds__body">
          <TextInput
            label="Alert Label"
            necessityIndicator="required"
            placeholder="Enter alert label"
            type="text"
            value={draft.label}
            onChange={({ value }) => patch({ label: value })}
          />

          <UNSPathInput
            label="UNS Source"
            placeholder="Type / to browse UNS or paste {{topic}}"
            value={draft.source.unsPath}
            tree={unsTree}
            isLoading={isLoadingTree}
            onChange={(value: string) => {
              const resolved = resolveUNSValue(value);
              patch({ source: { unsPath: resolved } });
            }}
            onOpen={() => onLoadWorkspaces()}
          />

          <Checkbox
            label="String Contain"
            size="Medium"
            checked={draft.isString}
            onChange={(e) => {
              const on = e.target.checked;
              patch({
                isString: on,
                stringOperator: on ? (draft.stringOperator || 'contains') : draft.stringOperator,
                operator: !on ? (draft.operator || '<>') : draft.operator,
              });
            }}
          />

          <SelectInput
            label="Operator *"
            placeholder="Select operator"
            value={operatorLabel}
            isOpen={opOpen}
            onClick={() => setOpOpen((o) => !o)}
          >
            <DropdownMenu>
              {opOptions.map((o) => (
                <ActionListItem
                  key={o.value}
                  title={o.label}
                  isSelected={
                    draft.isString
                      ? draft.stringOperator === o.value
                      : draft.operator === o.value
                  }
                  onClick={() => {
                    if (draft.isString) {
                      patch({ stringOperator: o.value as Alert['stringOperator'] });
                    } else {
                      patch({ operator: o.value as Alert['operator'] });
                    }
                    setOpOpen(false);
                  }}
                />
              ))}
            </DropdownMenu>
          </SelectInput>

          {draft.isString ? (
            <TextInput
              label="Value"
              necessityIndicator="required"
              placeholder="Enter value"
              type="text"
              value={draft.stringValue}
              onChange={({ value }) => patch({ stringValue: value })}
            />
          ) : isRange ? (
            <div className="add-ds__row">
              <TextInput
                label="Start Range"
                necessityIndicator="required"
                placeholder="Enter value"
                type="text"
                value={draft.startRange === null ? '' : String(draft.startRange)}
                onChange={({ value }) => patch({ startRange: sanitizeNonNegativeNumber(value) })}
              />
              <TextInput
                label="End Range"
                necessityIndicator="required"
                placeholder="Enter value"
                type="text"
                value={draft.endRange === null ? '' : String(draft.endRange)}
                onChange={({ value }) => patch({ endRange: sanitizeNonNegativeNumber(value) })}
              />
            </div>
          ) : (
            <TextInput
              label="Value"
              necessityIndicator="required"
              placeholder="Enter value"
              type="text"
              value={draft.value === null ? '' : String(draft.value)}
              onChange={({ value }) => patch({ value: sanitizeNonNegativeNumber(value) })}
            />
          )}

          <ColorInput
            label="Background Color"
            value={draft.backgroundColor}
            onChange={(hex) => patch({ backgroundColor: hex })}
          />

          <ColorInput
            label="Stroke Color"
            value={draft.strokeColor}
            onChange={(hex) => patch({ strokeColor: hex })}
          />

          <div className="add-alert__divider" />

          <div className="add-alert__toggle-row">
            <span className="add-alert__heading BodyMediumSemibold">
              Apply Value Restriction
              <Tooltip bodyText={TIP_RESTRICTION}>
                <span className="add-alert__info"><Info size={14} /></span>
              </Tooltip>
            </span>
            <Switch
              accessibilityLabel="Apply Value Restriction"
              isChecked={draft.valueRestriction.enabled}
              onChange={({ isChecked }) => updateRestriction({ enabled: isChecked })}
            />
          </div>

          {draft.valueRestriction.enabled && !draft.isString && (
            <div className="add-ds__row">
              <TextInput
                label="Min Value"
                necessityIndicator="required"
                placeholder="Enter value"
                type="text"
                value={draft.valueRestriction.min === null ? '' : String(draft.valueRestriction.min)}
                onChange={({ value }) => updateRestriction({ min: sanitizeNonNegativeNumber(value) })}
              />
              <TextInput
                label="Max Value"
                necessityIndicator="required"
                placeholder="Enter value"
                type="text"
                value={draft.valueRestriction.max === null ? '' : String(draft.valueRestriction.max)}
                onChange={({ value }) => updateRestriction({ max: sanitizeNonNegativeNumber(value) })}
              />
            </div>
          )}

          <div className="add-alert__divider" />

          <div className="add-alert__toggle-row">
            <span className="add-alert__heading BodyMediumSemibold">
              Trigger Validity Time Interval
              <Tooltip bodyText={TIP_VALIDITY}>
                <span className="add-alert__info"><Info size={14} /></span>
              </Tooltip>
            </span>
            <Switch
              accessibilityLabel="Trigger Validity Time Interval"
              isChecked={draft.validityTimeInterval.enabled}
              onChange={({ isChecked }) => updateValidity({ enabled: isChecked })}
            />
          </div>

          {draft.validityTimeInterval.enabled && (
            <>
              <div className="add-ds__row">
                <TimeInput
                  label="Start Time"
                  hourFormat="12"
                  placeholder="00 : 00 AM"
                  value={intervalStart}
                  onChange={({ value }) => setIntervalStart(value)}
                />
                <TimeInput
                  label="End Time"
                  hourFormat="12"
                  placeholder="00 : 00 AM"
                  value={intervalEnd}
                  onChange={({ value }) => setIntervalEnd(value)}
                />
              </div>
              <Button
                variant="Secondary"
                size="Medium"
                isFullWidth
                label="Add Time Interval"
                leadingIcon={<Plus size={16} />}
                isDisabled={!intervalStart || !intervalEnd}
                onClick={addInterval}
              />
              {draft.validityTimeInterval.intervals.length > 0 && (
                <div className="add-alert__intervals">
                  {draft.validityTimeInterval.intervals.map((iv) => (
                    <Tag
                      key={iv.id}
                      label={`${iv.startTime} - ${iv.endTime}`}
                      onDismiss={() => removeInterval(iv.id)}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
