const STYLES = {
  requested: 'bg-amber-100 text-amber-800',
  accepted: 'bg-sky-100 text-sky-800',
  en_route_pickup: 'bg-sky-100 text-sky-800',
  picked_up: 'bg-violet-100 text-violet-800',
  en_route_dropoff: 'bg-violet-100 text-violet-800',
  delivered: 'bg-brand-100 text-brand-800',
  cancelled: 'bg-red-100 text-red-800',
};

const LABELS = {
  requested: 'Finding a driver',
  accepted: 'Driver assigned',
  en_route_pickup: 'Driver en route to pickup',
  picked_up: 'Items picked up',
  en_route_dropoff: 'En route to drop-off',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export default function StatusBadge({ status, className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
        STYLES[status] || 'bg-ink-100 text-ink-700'
      } ${className}`}
    >
      {LABELS[status] || status}
    </span>
  );
}

export { LABELS as STATUS_LABELS };
