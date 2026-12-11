import React, { useState } from 'react';
import { CheckCircle2, MapPin, Navigation, PackageCheck, Truck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useFoodBridge } from '../contexts/FoodBridgeContext';
import { useToast } from '../contexts/ToastContext';
import { StatusBadge } from '../components/StatusBadge';
import { LeafletMapView, type MapMarkerItem, type MapRouteLine } from '../components/LeafletMapView';
import type { VolunteerTask } from '../types';

export const VolunteerDashboardPage: React.FC = () => {
  const { profile, isDemoMode } = useAuth();
  const { volunteerTasks, claimAndAdvanceTask } = useFoodBridge();
  const { showToast } = useToast();
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<VolunteerTask | null>(null);

  const openTasks = volunteerTasks.filter((t) => t.status === 'OPEN');
  const myTasks = volunteerTasks.filter(
    (t) =>
      t.status !== 'OPEN' &&
      (t.volunteerId === profile?.userId || isDemoMode)
  );
  const activeTask = selectedTask || myTasks.find((t) => t.status !== 'COMPLETED') || openTasks[0] || null;

  const handleAdvance = async (
    task: VolunteerTask,
    nextStatus: 'PICKUP SCHEDULED' | 'COLLECTED' | 'DELIVERED' | 'COMPLETED'
  ) => {
    setBusyTaskId(task.taskId);
    try {
      await claimAndAdvanceTask(task, nextStatus);
      setSelectedTask({ ...task, status: nextStatus, volunteerId: profile?.userId, volunteerName: profile?.fullName });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not update delivery task.', 'error');
    } finally {
      setBusyTaskId(null);
    }
  };

  const mapMarkers: MapMarkerItem[] = [];
  const mapRoutes: MapRouteLine[] = [];
  if (activeTask) {
    if (typeof activeTask.pickupLat === 'number' && typeof activeTask.pickupLng === 'number') {
      mapMarkers.push({
        id: `pickup_${activeTask.taskId}`,
        lat: activeTask.pickupLat,
        lng: activeTask.pickupLng,
        type: 'donor',
        title: `Pickup: ${activeTask.donorName}`,
        subtitle: activeTask.pickupAddress,
        meta: activeTask.foodName,
      });
    }
    if (typeof activeTask.dropoffLat === 'number' && typeof activeTask.dropoffLng === 'number') {
      mapMarkers.push({
        id: `dropoff_${activeTask.taskId}`,
        lat: activeTask.dropoffLat,
        lng: activeTask.dropoffLng,
        type: 'ngo',
        title: `Drop-off: ${activeTask.ngoName}`,
        subtitle: activeTask.dropoffAddress,
        meta: activeTask.quantityLabel,
      });
    }
    if (
      typeof activeTask.pickupLat === 'number' &&
      typeof activeTask.pickupLng === 'number' &&
      typeof activeTask.dropoffLat === 'number' &&
      typeof activeTask.dropoffLng === 'number'
    ) {
      mapRoutes.push({
        id: activeTask.taskId,
        from: [activeTask.pickupLat, activeTask.pickupLng],
        to: [activeTask.dropoffLat, activeTask.dropoffLng],
        label: `${activeTask.donorName} → ${activeTask.ngoName}`,
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#166534]">
            Volunteer Rescue Dispatch · {isDemoMode ? 'Sample Mode' : 'Live Database'}
          </div>
          <h2 className="font-display text-2xl font-bold text-[#1F2937] mt-1">
            {profile?.fullName || 'Volunteer Courier'}
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Claim open pickup assignments, follow donor-to-NGO map routes, and confirm chain-of-custody delivery.
          </p>
        </div>

        <div className="flex items-center gap-6 text-right">
          <div>
            <div className="text-xs text-slate-500">Open Tasks</div>
            <div className="font-mono text-xl font-bold text-[#166534] tabular-nums">{openTasks.length}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Assigned</div>
            <div className="font-mono text-xl font-bold text-[#1F2937] tabular-nums">{myTasks.length}</div>
          </div>
        </div>
      </div>

      {/* Active Route & Map */}
      {activeTask && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold text-[#166534]">Selected Dispatch Task</span>
                <StatusBadge status={activeTask.status} />
              </div>
              <h3 className="font-display text-lg font-bold text-[#1F2937]">{activeTask.foodName}</h3>
              <p className="font-mono text-xs text-slate-600 mt-1 tabular-nums">{activeTask.quantityLabel}</p>

              <div className="mt-5 space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-[#F8FAF8] border border-slate-200">
                  <div className="font-semibold text-[#166534] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Pickup: {activeTask.donorName}</span>
                  </div>
                  <div className="text-slate-600 mt-1">{activeTask.pickupAddress}</div>
                </div>

                <div className="p-3 rounded-xl bg-[#F8FAF8] border border-slate-200">
                  <div className="font-semibold text-[#10B981] flex items-center gap-1.5">
                    <Navigation className="w-3.5 h-3.5" />
                    <span>Drop-off: {activeTask.ngoName}</span>
                  </div>
                  <div className="text-slate-600 mt-1">{activeTask.dropoffAddress}</div>
                </div>
              </div>

              {activeTask.deliveryNotes && (
                <div className="mt-3 text-xs text-slate-600">
                  <strong className="text-[#1F2937]">Handling notes:</strong> {activeTask.deliveryNotes}
                </div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap gap-2">
              {activeTask.status === 'OPEN' && (
                <button
                  disabled={busyTaskId === activeTask.taskId}
                  onClick={() => handleAdvance(activeTask, 'PICKUP SCHEDULED')}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Truck className="w-4 h-4 text-[#FACC15]" />
                  <span>Accept Task & Schedule Pickup</span>
                </button>
              )}
              {activeTask.status === 'PICKUP SCHEDULED' && (
                <button
                  disabled={busyTaskId === activeTask.taskId}
                  onClick={() => handleAdvance(activeTask, 'COLLECTED')}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <PackageCheck className="w-4 h-4 text-[#FACC15]" />
                  <span>Confirm Food Collected from Donor</span>
                </button>
              )}
              {activeTask.status === 'COLLECTED' && (
                <button
                  disabled={busyTaskId === activeTask.taskId}
                  onClick={() => handleAdvance(activeTask, 'DELIVERED')}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm Delivered to NGO</span>
                </button>
              )}
              {activeTask.status === 'DELIVERED' && (
                <button
                  disabled={busyTaskId === activeTask.taskId}
                  onClick={() => handleAdvance(activeTask, 'COMPLETED')}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#FACC15]" />
                  <span>Complete Rescue & Record Impact</span>
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-4">
            <LeafletMapView
              center={
                mapMarkers[0]
                  ? [mapMarkers[0].lat, mapMarkers[0].lng]
                  : [37.7749, -122.4194]
              }
              zoom={13}
              markers={mapMarkers}
              routes={mapRoutes}
              heightClass="h-[360px]"
            />
          </div>
        </div>
      )}

      {/* Task Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h3 className="font-display text-base font-bold text-[#1F2937] mb-3">
            Available Pickup Tasks ({openTasks.length})
          </h3>
          {openTasks.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No open tasks waiting. Accepted NGO requests automatically appear here.
            </p>
          ) : (
            <div className="space-y-3">
              {openTasks.map((task) => (
                <div
                  key={task.taskId}
                  className="p-4 rounded-xl border border-slate-200 hover:border-[#166534] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-bold text-[#1F2937]">{task.foodName}</div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {task.donorName} → {task.ngoName} · {task.quantityLabel}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {task.isSample ? 'Sample Task' : 'Live Task'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setSelectedTask(task)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-[#1F2937] hover:bg-slate-50"
                    >
                      Route
                    </button>
                    <button
                      disabled={busyTaskId === task.taskId}
                      onClick={() => handleAdvance(task, 'PICKUP SCHEDULED')}
                      className="px-3 py-1.5 rounded-lg bg-[#166534] text-white text-xs font-semibold hover:bg-[#14532d] disabled:opacity-50"
                    >
                      Accept
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h3 className="font-display text-base font-bold text-[#1F2937] mb-3">
            Active & Completed Deliveries ({myTasks.length})
          </h3>
          {myTasks.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              Accept an open task to begin tracking your delivery route.
            </p>
          ) : (
            <div className="space-y-3">
              {myTasks.map((task) => (
                <div
                  key={task.taskId}
                  onClick={() => setSelectedTask(task)}
                  className="cursor-pointer p-4 rounded-xl border border-slate-200 hover:border-[#166534] transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#1F2937] truncate">{task.foodName}</div>
                    <div className="text-xs text-slate-600 mt-0.5 truncate">
                      {task.donorName} → {task.ngoName}
                    </div>
                  </div>
                  <StatusBadge status={task.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
