import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import {
  SAMPLE_DONATIONS,
  SAMPLE_IMPACT_RECORDS,
  SAMPLE_NOTIFICATIONS,
  SAMPLE_ORGANISATIONS,
  SAMPLE_REQUESTS,
  SAMPLE_VOLUNTEER_TASKS,
} from '../data/sampleData';
import {
  acceptDonationRequestTransaction,
  advanceVolunteerTaskTransaction,
  createDonation as fbCreateDonation,
  createNotification as fbCreateNotification,
  listDonations as fbListDonations,
  listImpactRecords as fbListImpactRecords,
  listNotifications as fbListNotifications,
  listOrganisations as fbListOrganisations,
  listRequestsForUser as fbListRequestsForUser,
  listVolunteerTasksForUser as fbListVolunteerTasksForUser,
  makeId,
  markNotificationRead as fbMarkNotificationRead,
  rejectOrCancelRequest as fbRejectOrCancelRequest,
  submitDonationRequest as fbSubmitDonationRequest,
  updateDonationStatus as fbUpdateDonationStatus,
} from '../services/firestoreService';
import type {
  DonationListing,
  DonationRequest,
  DonationStatus,
  ImpactRecord,
  NotificationItem,
  OrganisationProfile,
  VolunteerTask,
} from '../types';

interface FoodBridgeContextType {
  loadingData: boolean;
  donations: DonationListing[];
  organisations: OrganisationProfile[];
  requests: DonationRequest[];
  volunteerTasks: VolunteerTask[];
  notifications: NotificationItem[];
  impactRecords: ImpactRecord[];
  refreshAll: () => Promise<void>;
  publishDonation: (
    input: Omit<DonationListing, 'donationId' | 'donorId' | 'status' | 'createdAt' | 'updatedAt'>
  ) => Promise<DonationListing>;
  requestDonation: (params: {
    donation: DonationListing;
    requestedQuantity: number;
    pickupWindow: string;
    notes?: string;
  }) => Promise<void>;
  acceptRequest: (request: DonationRequest) => Promise<void>;
  rejectOrCancelRequest: (request: DonationRequest, action: 'REJECTED' | 'CANCELLED') => Promise<void>;
  claimAndAdvanceTask: (
    task: VolunteerTask,
    nextStatus: 'PICKUP SCHEDULED' | 'COLLECTED' | 'DELIVERED' | 'COMPLETED',
    deliveryNotes?: string
  ) => Promise<void>;
  cancelDonation: (donationId: string) => Promise<void>;
  markRead: (notificationId: string) => Promise<void>;
  resetDemoSandbox: () => void;
}

const FoodBridgeContext = createContext<FoodBridgeContextType | undefined>(undefined);

export const FoodBridgeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, isDemoMode } = useAuth();
  const { showToast } = useToast();

  const [loadingData, setLoadingData] = useState(false);

  // Sample sandbox state (always clearly marked isSample: true)
  const [sampleDonations, setSampleDonations] = useState<DonationListing[]>(SAMPLE_DONATIONS);
  const [sampleOrgs] = useState<OrganisationProfile[]>(SAMPLE_ORGANISATIONS);
  const [sampleRequests, setSampleRequests] = useState<DonationRequest[]>(SAMPLE_REQUESTS);
  const [sampleTasks, setSampleTasks] = useState<VolunteerTask[]>(SAMPLE_VOLUNTEER_TASKS);
  const [sampleNotifications, setSampleNotifications] = useState<NotificationItem[]>(SAMPLE_NOTIFICATIONS);
  const [sampleImpact, setSampleImpact] = useState<ImpactRecord[]>(SAMPLE_IMPACT_RECORDS);

  // Live Firestore state (isSample: false)
  const [liveDonations, setLiveDonations] = useState<DonationListing[]>([]);
  const [liveOrgs, setLiveOrgs] = useState<OrganisationProfile[]>([]);
  const [liveRequests, setLiveRequests] = useState<DonationRequest[]>([]);
  const [liveTasks, setLiveTasks] = useState<VolunteerTask[]>([]);
  const [liveNotifications, setLiveNotifications] = useState<NotificationItem[]>([]);
  const [liveImpact, setLiveImpact] = useState<ImpactRecord[]>([]);

  const isLiveAuthenticated = Boolean(user && !isDemoMode && profile);

  const refreshAll = useCallback(async () => {
    if (!user || isDemoMode || !profile) {
      setLiveDonations([]);
      setLiveOrgs([]);
      setLiveRequests([]);
      setLiveTasks([]);
      setLiveNotifications([]);
      setLiveImpact([]);
      return;
    }
    setLoadingData(true);
    try {
      const [dons, orgs, reqs, tasks, notifs, imp] = await Promise.all([
        fbListDonations().catch(() => []),
        fbListOrganisations().catch(() => []),
        fbListRequestsForUser(user.uid, profile.role).catch(() => []),
        fbListVolunteerTasksForUser(user.uid, profile.role).catch(() => []),
        fbListNotifications(user.uid).catch(() => []),
        fbListImpactRecords().catch(() => []),
      ]);
      setLiveDonations(dons);
      setLiveOrgs(orgs);
      setLiveRequests(reqs);
      setLiveTasks(tasks);
      setLiveNotifications(notifs);
      setLiveImpact(imp);
    } finally {
      setLoadingData(false);
    }
  }, [user, isDemoMode, profile]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  // Combined views (Live records first, clearly labelled Sample records alongside for discovery/demo)
  const donations = useMemo(
    () => (isLiveAuthenticated ? [...liveDonations, ...sampleDonations] : sampleDonations),
    [isLiveAuthenticated, liveDonations, sampleDonations]
  );

  const organisations = useMemo(
    () => (isLiveAuthenticated ? [...liveOrgs, ...sampleOrgs] : sampleOrgs),
    [isLiveAuthenticated, liveOrgs, sampleOrgs]
  );

  const requests = useMemo(
    () => (isLiveAuthenticated ? [...liveRequests, ...sampleRequests] : sampleRequests),
    [isLiveAuthenticated, liveRequests, sampleRequests]
  );

  const volunteerTasks = useMemo(
    () => (isLiveAuthenticated ? [...liveTasks, ...sampleTasks] : sampleTasks),
    [isLiveAuthenticated, liveTasks, sampleTasks]
  );

  const notifications = useMemo(() => {
    const base = isLiveAuthenticated ? [...liveNotifications, ...sampleNotifications] : sampleNotifications;
    if (!profile) return base;
    if (profile.role === 'admin') return base;
    return base.filter((n) => n.userId === profile.userId || !n.userId.startsWith('demo_'));
  }, [isLiveAuthenticated, liveNotifications, sampleNotifications, profile]);

  const impactRecords = useMemo(
    () => (isLiveAuthenticated ? [...liveImpact, ...sampleImpact] : sampleImpact),
    [isLiveAuthenticated, liveImpact, sampleImpact]
  );

  const publishDonation: FoodBridgeContextType['publishDonation'] = async (input) => {
    if (isLiveAuthenticated && user) {
      const created = await fbCreateDonation(user.uid, input);
      setLiveDonations((prev) => [created, ...prev]);
      showToast('Donation published to live Firestore marketplace.', 'success');
      return created;
    }

    const nowIso = new Date().toISOString();
    const created: DonationListing = {
      ...input,
      donationId: makeId('sample_don'),
      donorId: profile?.userId || 'demo_donor_harbor',
      status: 'AVAILABLE',
      isSample: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setSampleDonations((prev) => [created, ...prev]);
    setSampleNotifications((prev) => [
      {
        notificationId: makeId('sample_notif'),
        userId: 'demo_ngo_mission',
        type: 'system',
        title: 'New Surplus Donation Nearby',
        message: `${created.donorName} listed ${created.foodName} (${created.quantity} ${created.unit}).`,
        read: false,
        linkRoute: 'donations',
        createdAt: nowIso,
      },
      ...prev,
    ]);
    showToast('Donation published in Interactive Demo Mode.', 'success');
    return created;
  };

  const requestDonation: FoodBridgeContextType['requestDonation'] = async ({
    donation,
    requestedQuantity,
    pickupWindow,
    notes,
  }) => {
    if (!profile) throw new Error('Please select a role or sign in first.');
    if (!['AVAILABLE', 'REQUESTED'].includes(donation.status) || donation.acceptedNgoId) {
      throw new Error('This donation has already been accepted and reserved.');
    }

    if (isLiveAuthenticated && user && !donation.isSample) {
      const created = await fbSubmitDonationRequest({
        donation,
        ngoId: user.uid,
        ngoName: profile.organisationName || profile.fullName,
        requestedQuantity,
        pickupWindow,
        notes,
      });
      setLiveRequests((prev) => [created, ...prev]);
      setLiveDonations((prev) =>
        prev.map((d) =>
          d.donationId === donation.donationId && d.status === 'AVAILABLE'
            ? { ...d, status: 'REQUESTED' }
            : d
        )
      );
      await fbCreateNotification({
        userId: donation.donorId,
        type: 'request',
        title: 'New NGO Donation Request',
        message: `${created.ngoName} requested ${donation.foodName} (${pickupWindow}).`,
        linkRoute: 'requests',
      });
      showToast('Donation request submitted to donor.', 'success');
      return;
    }

    // Demo / sample transaction
    const dup = sampleRequests.some(
      (r) =>
        r.donationId === donation.donationId &&
        r.ngoId === profile.userId &&
        r.status !== 'CANCELLED' &&
        r.status !== 'REJECTED'
    );
    if (dup) {
      throw new Error('Your organisation has already submitted a request for this donation.');
    }

    const nowIso = new Date().toISOString();
    const newReq: DonationRequest = {
      requestId: `${donation.donationId}_${profile.userId}`,
      donationId: donation.donationId,
      donorId: donation.donorId,
      ngoId: profile.userId,
      ngoName: profile.organisationName || profile.fullName,
      foodName: donation.foodName,
      requestedQuantity,
      pickupWindow,
      notes,
      status: 'PENDING',
      isSample: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setSampleRequests((prev) => [newReq, ...prev]);
    setSampleDonations((prev) =>
      prev.map((d) =>
        d.donationId === donation.donationId && d.status === 'AVAILABLE'
          ? { ...d, status: 'REQUESTED', updatedAt: nowIso }
          : d
      )
    );
    setSampleNotifications((prev) => [
      {
        notificationId: makeId('sample_notif'),
        userId: donation.donorId,
        type: 'request',
        title: 'New NGO Request Received',
        message: `${newReq.ngoName} requested "${donation.foodName}" for ${pickupWindow}.`,
        read: false,
        linkRoute: 'requests',
        createdAt: nowIso,
      },
      ...prev,
    ]);
    showToast('Request submitted! Switch to Donor role or open Requests to accept.', 'success');
  };

  const acceptRequest: FoodBridgeContextType['acceptRequest'] = async (reqItem) => {
    const targetDon = donations.find((d) => d.donationId === reqItem.donationId);
    if (!targetDon) throw new Error('Donation listing not found.');
    if (targetDon.acceptedRequestId || !['AVAILABLE', 'REQUESTED'].includes(targetDon.status)) {
      throw new Error('This donation is already reserved by an NGO.');
    }

    const ngoOrg = organisations.find((o) => o.ownerId === reqItem.ngoId || o.orgId === reqItem.ngoId);
    const ngoAddress = ngoOrg?.address || `${reqItem.ngoName} Receiving Center`;

    if (isLiveAuthenticated && user && !reqItem.isSample && !targetDon.isSample) {
      const otherPending = liveRequests.filter(
        (r) => r.donationId === targetDon.donationId && r.requestId !== reqItem.requestId && r.status === 'PENDING'
      );
      const task = await acceptDonationRequestTransaction({
        request: reqItem,
        donation: targetDon,
        ngoAddress,
        ngoLat: ngoOrg?.lat,
        ngoLng: ngoOrg?.lng,
        otherPendingRequests: otherPending,
      });
      setLiveTasks((prev) => [task, ...prev]);
      await refreshAll();
      await fbCreateNotification({
        userId: reqItem.ngoId,
        type: 'accepted',
        title: 'Donation Request Accepted',
        message: `${targetDon.donorName} accepted your request for ${targetDon.foodName}. Volunteer dispatch is open.`,
        linkRoute: 'tracking',
      });
      showToast('Request accepted! Donation locked and volunteer task dispatched.', 'success');
      return;
    }

    const nowIso = new Date().toISOString();
    setSampleDonations((prev) =>
      prev.map((d) =>
        d.donationId === targetDon.donationId
          ? {
              ...d,
              status: 'ACCEPTED',
              acceptedRequestId: reqItem.requestId,
              acceptedNgoId: reqItem.ngoId,
              acceptedNgoName: reqItem.ngoName,
              updatedAt: nowIso,
            }
          : d
      )
    );
    setSampleRequests((prev) =>
      prev.map((r) => {
        if (r.requestId === reqItem.requestId) return { ...r, status: 'ACCEPTED', updatedAt: nowIso };
        if (r.donationId === targetDon.donationId && r.status === 'PENDING') {
          return { ...r, status: 'REJECTED', updatedAt: nowIso };
        }
        return r;
      })
    );
    const newTask: VolunteerTask = {
      taskId: makeId('sample_task'),
      donationId: targetDon.donationId,
      donorId: targetDon.donorId,
      donorName: targetDon.donorName,
      ngoId: reqItem.ngoId,
      ngoName: reqItem.ngoName,
      volunteerId: '',
      volunteerName: '',
      foodName: targetDon.foodName,
      quantityLabel: `${targetDon.quantity} ${targetDon.unit} (${targetDon.estimatedKg} kg)`,
      pickupAddress: targetDon.pickupAddress,
      pickupLat: targetDon.lat,
      pickupLng: targetDon.lng,
      dropoffAddress: ngoAddress,
      dropoffLat: ngoOrg?.lat ?? 37.7623,
      dropoffLng: ngoOrg?.lng ?? -122.4193,
      pickupDeadline: targetDon.pickupDeadline,
      status: 'OPEN',
      deliveryNotes: targetDon.handlingNotes || '',
      isSample: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setSampleTasks((prev) => [newTask, ...prev]);
    setSampleNotifications((prev) => [
      {
        notificationId: makeId('sample_notif'),
        userId: reqItem.ngoId,
        type: 'accepted',
        title: 'Donation Request Accepted',
        message: `${targetDon.donorName} accepted your claim for "${targetDon.foodName}".`,
        read: false,
        linkRoute: 'tracking',
        createdAt: nowIso,
      },
      {
        notificationId: makeId('sample_notif'),
        userId: 'demo_vol_priya',
        type: 'pickup',
        title: 'New Volunteer Delivery Task Open',
        message: `Pickup "${targetDon.foodName}" at ${targetDon.donorName} → ${reqItem.ngoName}.`,
        read: false,
        linkRoute: 'volunteer-dashboard',
        createdAt: nowIso,
      },
      ...prev,
    ]);
    showToast('Request accepted and volunteer task created!', 'success');
  };

  const rejectOrCancelRequest: FoodBridgeContextType['rejectOrCancelRequest'] = async (reqItem, action) => {
    if (isLiveAuthenticated && user && !reqItem.isSample) {
      await fbRejectOrCancelRequest(reqItem.requestId, action);
      await refreshAll();
      showToast(`Request marked ${action.toLowerCase()}.`, 'info');
      return;
    }
    const nowIso = new Date().toISOString();
    setSampleRequests((prev) =>
      prev.map((r) => (r.requestId === reqItem.requestId ? { ...r, status: action, updatedAt: nowIso } : r))
    );
    showToast(`Request ${action.toLowerCase()}.`, 'info');
  };

  const claimAndAdvanceTask: FoodBridgeContextType['claimAndAdvanceTask'] = async (
    task,
    nextStatus,
    deliveryNotes
  ) => {
    if (!profile) throw new Error('Please sign in or choose a volunteer role.');
    const targetDon = donations.find((d) => d.donationId === task.donationId);
    if (!targetDon) throw new Error('Linked donation not found.');

    if (isLiveAuthenticated && user && !task.isSample && !targetDon.isSample) {
      await advanceVolunteerTaskTransaction({
        task,
        donation: targetDon,
        volunteerId: user.uid,
        volunteerName: profile.fullName,
        nextStatus,
        deliveryNotes,
      });
      await refreshAll();
      await fbCreateNotification({
        userId: task.donorId,
        type: nextStatus === 'COMPLETED' ? 'completed' : 'pickup',
        title: `Donation Status: ${nextStatus}`,
        message: `${profile.fullName} updated "${task.foodName}" to ${nextStatus}.`,
        linkRoute: 'tracking',
      });
      showToast(`Delivery status updated to ${nextStatus}.`, 'success');
      return;
    }

    const nowIso = new Date().toISOString();
    setSampleTasks((prev) =>
      prev.map((t) =>
        t.taskId === task.taskId
          ? {
              ...t,
              volunteerId: profile.userId,
              volunteerName: profile.fullName,
              status: nextStatus,
              deliveryNotes: deliveryNotes ?? t.deliveryNotes,
              updatedAt: nowIso,
            }
          : t
      )
    );
    setSampleDonations((prev) =>
      prev.map((d) =>
        d.donationId === task.donationId
          ? {
              ...d,
              assignedVolunteerId: profile.userId,
              assignedVolunteerName: profile.fullName,
              status: nextStatus as DonationStatus,
              updatedAt: nowIso,
            }
          : d
      )
    );
    if (nextStatus === 'COMPLETED') {
      const qtyKg = Math.max(0.5, targetDon.estimatedKg || 1);
      setSampleImpact((prev) => {
        if (prev.some((r) => r.donationId === targetDon.donationId)) return prev;
        return [
          {
            recordId: makeId('sample_imp'),
            donationId: targetDon.donationId,
            donorId: targetDon.donorId,
            donorName: targetDon.donorName,
            ngoId: task.ngoId,
            ngoName: task.ngoName,
            volunteerId: profile.userId,
            category: targetDon.category,
            quantityKg: qtyKg,
            estimatedMeals: Math.round(qtyKg * 2),
            estimatedCo2Kg: Number((qtyKg * 2.5).toFixed(1)),
            isSample: true,
            completedAt: nowIso,
          },
          ...prev,
        ];
      });
    }
    showToast(`Delivery status updated to ${nextStatus}.`, 'success');
  };

  const cancelDonation = async (donationId: string) => {
    const target = donations.find((d) => d.donationId === donationId);
    if (!target) return;
    if (isLiveAuthenticated && user && !target.isSample) {
      await fbUpdateDonationStatus(donationId, { status: 'CANCELLED' });
      await refreshAll();
      showToast('Donation marked cancelled.', 'info');
      return;
    }
    setSampleDonations((prev) =>
      prev.map((d) =>
        d.donationId === donationId ? { ...d, status: 'CANCELLED', updatedAt: new Date().toISOString() } : d
      )
    );
    showToast('Sample donation cancelled.', 'info');
  };

  const markRead = async (notificationId: string) => {
    const isSample = notificationId.startsWith('sample_');
    if (isLiveAuthenticated && !isSample) {
      await fbMarkNotificationRead(notificationId);
      setLiveNotifications((prev) =>
        prev.map((n) => (n.notificationId === notificationId ? { ...n, read: true } : n))
      );
      return;
    }
    setSampleNotifications((prev) =>
      prev.map((n) => (n.notificationId === notificationId ? { ...n, read: true } : n))
    );
  };

  const resetDemoSandbox = () => {
    setSampleDonations(SAMPLE_DONATIONS);
    setSampleRequests(SAMPLE_REQUESTS);
    setSampleTasks(SAMPLE_VOLUNTEER_TASKS);
    setSampleNotifications(SAMPLE_NOTIFICATIONS);
    setSampleImpact(SAMPLE_IMPACT_RECORDS);
    showToast('Sample demo dataset reset to initial state.', 'info');
  };

  return (
    <FoodBridgeContext.Provider
      value={{
        loadingData,
        donations,
        organisations,
        requests,
        volunteerTasks,
        notifications,
        impactRecords,
        refreshAll,
        publishDonation,
        requestDonation,
        acceptRequest,
        rejectOrCancelRequest,
        claimAndAdvanceTask,
        cancelDonation,
        markRead,
        resetDemoSandbox,
      }}
    >
      {children}
    </FoodBridgeContext.Provider>
  );
};

export function useFoodBridge() {
  const ctx = useContext(FoodBridgeContext);
  if (!ctx) throw new Error('useFoodBridge must be used within FoodBridgeProvider');
  return ctx;
}
