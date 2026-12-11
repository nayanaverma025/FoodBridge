import React from 'react';
import {
  CheckCircle2,
  Clock,
  PackageCheck,
  Truck,
  XCircle,
  AlertCircle,
  Send,
} from 'lucide-react';
import type { DonationStatus, RequestStatus, VolunteerTaskStatus } from '../types';

type AnyStatus = DonationStatus | RequestStatus | VolunteerTaskStatus;

const STATUS_META: Record<
  AnyStatus,
  { label: string; style: string; icon: React.ComponentType<{ className?: string }> }
> = {
  AVAILABLE: {
    label: 'Available',
    style: 'text-[#166534] bg-[#10B981]/12 border-[#10B981]/30',
    icon: CheckCircle2,
  },
  REQUESTED: {
    label: 'Requested',
    style: 'text-amber-800 bg-[#FACC15]/25 border-[#FACC15]/50',
    icon: Send,
  },
  PENDING: {
    label: 'Pending',
    style: 'text-amber-800 bg-[#FACC15]/25 border-[#FACC15]/50',
    icon: Clock,
  },
  ACCEPTED: {
    label: 'Accepted',
    style: 'text-[#166534] bg-emerald-50 border-emerald-200',
    icon: CheckCircle2,
  },
  OPEN: {
    label: 'Open Dispatch',
    style: 'text-[#166534] bg-emerald-50 border-emerald-200',
    icon: PackageCheck,
  },
  'PICKUP SCHEDULED': {
    label: 'Pickup Scheduled',
    style: 'text-sky-800 bg-sky-50 border-sky-200',
    icon: Clock,
  },
  COLLECTED: {
    label: 'Collected',
    style: 'text-indigo-800 bg-indigo-50 border-indigo-200',
    icon: Truck,
  },
  DELIVERED: {
    label: 'Delivered',
    style: 'text-teal-800 bg-teal-50 border-teal-200',
    icon: PackageCheck,
  },
  COMPLETED: {
    label: 'Completed',
    style: 'text-white bg-[#166534] border-[#166534]',
    icon: CheckCircle2,
  },
  REJECTED: {
    label: 'Rejected',
    style: 'text-red-800 bg-red-50 border-red-200',
    icon: XCircle,
  },
  CANCELLED: {
    label: 'Cancelled',
    style: 'text-slate-700 bg-slate-100 border-slate-200',
    icon: XCircle,
  },
  EXPIRED: {
    label: 'Expired',
    style: 'text-red-800 bg-red-50 border-red-200',
    icon: AlertCircle,
  },
};

export const StatusBadge: React.FC<{ status: AnyStatus }> = ({ status }) => {
  const meta = STATUS_META[status] || {
    label: status,
    style: 'text-slate-700 bg-slate-100 border-slate-200',
    icon: Clock,
  };
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 ${meta.style}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
};
