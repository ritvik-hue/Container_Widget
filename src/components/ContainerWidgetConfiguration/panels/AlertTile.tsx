import { ListCard, ListCardLeadingItem, ListCardTrailingItem } from '@faclon-labs/design-sdk/ListCard';
import { IconButton } from '@faclon-labs/design-sdk/IconButton';
import { Trash2 } from 'react-feather';
import { Alert, operatorTakesRange } from '../../../iosense-sdk/types';

interface AlertTileProps {
  alert: Alert;
  onEdit: () => void;
  onDelete: () => void;
}

function describeAlert(a: Alert): string {
  if (a.isString) {
    return a.stringOperator
      ? `${a.stringOperator} "${a.stringValue || '—'}"`
      : `Type: ${a.targetType}`;
  }
  if (!a.operator) return `Type: ${a.targetType}`;
  if (operatorTakesRange(a.operator)) {
    return `${a.operator} ${a.startRange ?? '—'} - ${a.endRange ?? '—'}`;
  }
  return `${a.operator} ${a.value ?? '—'}`;
}

export function AlertTile({ alert, onEdit, onDelete }: AlertTileProps) {
  return (
    <div onClick={onEdit} style={{ cursor: 'pointer' }}>
      <ListCard
        title={alert.label || 'Untitled Alert'}
        subtitle={describeAlert(alert)}
        leadingItem={<ListCardLeadingItem leading="Color" color={alert.backgroundColor} />}
        trailingItems={
          <ListCardTrailingItem
            trailing="Icon"
            icon={
              <IconButton
                size="Small"
                accessibilityLabel="Delete alert"
                icon={<Trash2 size={14} />}
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
              />
            }
          />
        }
      />
    </div>
  );
}
