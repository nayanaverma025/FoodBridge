import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  DonationListing,
  DonationRequest,
  DonationStatus,
  FoodCategory,
  ImpactRecord,
  NotificationItem,
  OrganisationProfile,
  UserProfile,
  VolunteerTask,
  VolunteerTaskStatus,
} from '../types';

function tsToIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  if (typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

// Users
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const path = `users/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'users', userId));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      userId: d.userId,
      fullName: d.fullName || '',
      email: d.email || '',
      phone: d.phone || '',
      role: d.role,
      organisationName: d.organisationName || '',
      address: d.address || '',
      city: d.city || '',
      lat: typeof d.lat === 'number' ? d.lat : undefined,
      lng: typeof d.lng === 'number' ? d.lng : undefined,
      preferredCategories: Array.isArray(d.preferredCategories) ? d.preferredCategories : [],
      capacityKg: typeof d.capacityKg === 'number' ? d.capacityKg : undefined,
      availabilityStatus: d.availabilityStatus || 'available',
      vehicleType: d.vehicleType || '',
      bio: d.bio || '',
      createdAt: tsToIso(d.createdAt),
      updatedAt: tsToIso(d.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createOrUpdateUserProfile(
  userId: string,
  profile: Omit<UserProfile, 'userId' | 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<UserProfile> {
  const path = `users/${userId}`;
  try {
    const payload: Record<string, unknown> = {
      userId,
      fullName: profile.fullName.trim().slice(0, 120) || 'FoodBridge Member',
      email: profile.email.trim().slice(0, 200),
      role: profile.role === 'admin' ? 'donor' : profile.role,
      updatedAt: serverTimestamp(),
    };
    if (profile.phone) payload.phone = profile.phone.trim().slice(0, 40);
    if (profile.organisationName) payload.organisationName = profile.organisationName.trim().slice(0, 160);
    if (profile.address) payload.address = profile.address.trim().slice(0, 240);
    if (profile.city) payload.city = profile.city.trim().slice(0, 100);
    if (typeof profile.lat === 'number' && Number.isFinite(profile.lat)) payload.lat = profile.lat;
    if (typeof profile.lng === 'number' && Number.isFinite(profile.lng)) payload.lng = profile.lng;
    if (Array.isArray(profile.preferredCategories)) {
      payload.preferredCategories = profile.preferredCategories.slice(0, 10);
    }
    if (typeof profile.capacityKg === 'number' && Number.isFinite(profile.capacityKg)) {
      payload.capacityKg = Math.max(0, Math.min(100000, profile.capacityKg));
    }
    if (profile.availabilityStatus) payload.availabilityStatus = profile.availabilityStatus;
    if (profile.vehicleType) payload.vehicleType = profile.vehicleType.trim().slice(0, 60);
    if (profile.bio) payload.bio = profile.bio.trim().slice(0, 1000);

    if (isNew) {
      payload.createdAt = serverTimestamp();
      await setDoc(doc(db, 'users', userId), payload);
    } else {
      await updateDoc(doc(db, 'users', userId), payload);
    }

    // Sync organisation directory entry for donor/ngo
    if (profile.role === 'donor' || profile.role === 'ngo') {
      await upsertOrganisationForUser(userId, profile);
    }

    const saved = await getUserProfile(userId);
    return saved || { ...profile, userId };
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function upsertOrganisationForUser(
  ownerId: string,
  profile: Omit<UserProfile, 'userId' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  const orgId = `org_${ownerId}`.slice(0, 128);
  const path = `organisations/${orgId}`;
  try {
    const existingSnap = await getDoc(doc(db, 'organisations', orgId));
    const payload: Record<string, unknown> = {
      orgId,
      ownerId,
      name: (profile.organisationName || profile.fullName || 'Community Partner').trim().slice(0, 160),
      orgType: profile.role === 'ngo' ? 'ngo' : 'donor',
      categoryPreferences: (profile.preferredCategories || ['Prepared Meals']).slice(0, 10),
      capacityKg: typeof profile.capacityKg === 'number' ? profile.capacityKg : 100,
      availability:
        profile.availabilityStatus === 'offline'
          ? 'closed'
          : profile.availabilityStatus === 'busy'
          ? 'limited'
          : 'open',
      pickupHours: '09:00 – 21:00 Daily',
      address: (profile.address || 'San Francisco, CA').trim().slice(0, 240),
      city: (profile.city || 'San Francisco').trim().slice(0, 100),
      isSample: false,
      updatedAt: serverTimestamp(),
    };
    if (typeof profile.lat === 'number' && Number.isFinite(profile.lat)) payload.lat = profile.lat;
    if (typeof profile.lng === 'number' && Number.isFinite(profile.lng)) payload.lng = profile.lng;

    if (!existingSnap.exists()) {
      payload.verified = false;
      payload.createdAt = serverTimestamp();
      await setDoc(doc(db, 'organisations', orgId), payload);
    } else {
      await updateDoc(doc(db, 'organisations', orgId), payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listOrganisations(): Promise<OrganisationProfile[]> {
  const path = 'organisations';
  try {
    const q = query(collection(db, path), where('orgType', 'in', ['donor', 'ngo']), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        orgId: d.orgId,
        ownerId: d.ownerId,
        name: d.name,
        orgType: d.orgType,
        categoryPreferences: Array.isArray(d.categoryPreferences) ? d.categoryPreferences : [],
        capacityKg: typeof d.capacityKg === 'number' ? d.capacityKg : 100,
        availability: d.availability || 'open',
        pickupHours: d.pickupHours || '09:00 – 20:00',
        address: d.address || '',
        city: d.city || '',
        lat: typeof d.lat === 'number' ? d.lat : undefined,
        lng: typeof d.lng === 'number' ? d.lng : undefined,
        verified: Boolean(d.verified),
        isSample: Boolean(d.isSample),
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// Donations
export async function listDonations(): Promise<DonationListing[]> {
  const path = 'donations';
  try {
    const q = query(
      collection(db, path),
      where('status', 'in', [
        'AVAILABLE',
        'REQUESTED',
        'ACCEPTED',
        'PICKUP SCHEDULED',
        'COLLECTED',
        'DELIVERED',
        'COMPLETED',
        'CANCELLED',
        'EXPIRED',
      ]),
      limit(80)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        donationId: d.donationId,
        donorId: d.donorId,
        donorName: d.donorName,
        foodName: d.foodName,
        category: d.category as FoodCategory,
        description: d.description,
        tags: Array.isArray(d.tags) ? d.tags : [],
        imageUrl: d.imageUrl || '',
        quantity: Number(d.quantity) || 1,
        unit: d.unit || 'kg',
        estimatedKg: Number(d.estimatedKg) || 1,
        preparedAt: d.preparedAt || '',
        pickupDeadline: d.pickupDeadline || '',
        storageCondition: d.storageCondition || '',
        handlingNotes: d.handlingNotes || '',
        safetyConfirmed: Boolean(d.safetyConfirmed),
        pickupAddress: d.pickupAddress || '',
        lat: typeof d.lat === 'number' ? d.lat : undefined,
        lng: typeof d.lng === 'number' ? d.lng : undefined,
        status: d.status as DonationStatus,
        acceptedRequestId: d.acceptedRequestId || '',
        acceptedNgoId: d.acceptedNgoId || '',
        acceptedNgoName: d.acceptedNgoName || '',
        assignedVolunteerId: d.assignedVolunteerId || '',
        assignedVolunteerName: d.assignedVolunteerName || '',
        isSample: Boolean(d.isSample),
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createDonation(
  donorId: string,
  input: Omit<DonationListing, 'donationId' | 'donorId' | 'status' | 'createdAt' | 'updatedAt'>
): Promise<DonationListing> {
  const donationId = makeId('don');
  const path = `donations/${donationId}`;
  try {
    const payload: Record<string, unknown> = {
      donationId,
      donorId,
      donorName: input.donorName.trim().slice(0, 160),
      foodName: input.foodName.trim().slice(0, 160),
      category: input.category,
      description: input.description.trim().slice(0, 2000),
      tags: (input.tags || []).slice(0, 8),
      imageUrl: (input.imageUrl || '').slice(0, 180000),
      quantity: Number(input.quantity),
      unit: input.unit,
      estimatedKg: Number(input.estimatedKg),
      preparedAt: input.preparedAt.slice(0, 60),
      pickupDeadline: input.pickupDeadline.slice(0, 60),
      storageCondition: input.storageCondition.trim().slice(0, 160),
      handlingNotes: (input.handlingNotes || '').trim().slice(0, 600),
      safetyConfirmed: true,
      pickupAddress: input.pickupAddress.trim().slice(0, 240),
      status: 'AVAILABLE',
      acceptedRequestId: '',
      acceptedNgoId: '',
      acceptedNgoName: '',
      assignedVolunteerId: '',
      assignedVolunteerName: '',
      isSample: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (typeof input.lat === 'number' && Number.isFinite(input.lat)) payload.lat = input.lat;
    if (typeof input.lng === 'number' && Number.isFinite(input.lng)) payload.lng = input.lng;

    await setDoc(doc(db, 'donations', donationId), payload);
    const nowIso = new Date().toISOString();
    return {
      ...input,
      donationId,
      donorId,
      status: 'AVAILABLE',
      isSample: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDonationStatus(
  donationId: string,
  updates: Partial<Pick<DonationListing, 'status' | 'assignedVolunteerId' | 'assignedVolunteerName'>>
): Promise<void> {
  const path = `donations/${donationId}`;
  try {
    await updateDoc(doc(db, 'donations', donationId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Requests
export async function listRequestsForUser(uid: string, role: string): Promise<DonationRequest[]> {
  const path = 'donationRequests';
  try {
    const field = role === 'donor' ? 'donorId' : 'ngoId';
    const q =
      role === 'admin'
        ? query(collection(db, path), limit(80))
        : query(collection(db, path), where(field, '==', uid), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        requestId: d.requestId,
        donationId: d.donationId,
        donorId: d.donorId,
        ngoId: d.ngoId,
        ngoName: d.ngoName,
        foodName: d.foodName,
        requestedQuantity: Number(d.requestedQuantity) || 1,
        pickupWindow: d.pickupWindow,
        notes: d.notes || '',
        status: d.status,
        isSample: false,
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitDonationRequest(input: {
  donation: DonationListing;
  ngoId: string;
  ngoName: string;
  requestedQuantity: number;
  pickupWindow: string;
  notes?: string;
}): Promise<DonationRequest> {
  const requestId = `${input.donation.donationId}_${input.ngoId}`;
  const path = `donationRequests/${requestId}`;
  try {
    await runTransaction(db, async (tx) => {
      const donRef = doc(db, 'donations', input.donation.donationId);
      const reqRef = doc(db, 'donationRequests', requestId);
      const [donSnap, reqSnap] = await Promise.all([tx.get(donRef), tx.get(reqRef)]);

      if (!donSnap.exists()) {
        throw new Error('Donation listing no longer exists.');
      }
      const donData = donSnap.data();
      if (donData.acceptedNgoId || !['AVAILABLE', 'REQUESTED'].includes(donData.status)) {
        throw new Error('This donation has already been reserved by another NGO.');
      }
      if (reqSnap.exists()) {
        throw new Error('Your organisation has already submitted a request for this donation.');
      }

      tx.set(reqRef, {
        requestId,
        donationId: input.donation.donationId,
        donorId: input.donation.donorId,
        ngoId: input.ngoId,
        ngoName: input.ngoName.trim().slice(0, 160),
        foodName: input.donation.foodName.slice(0, 160),
        requestedQuantity: Math.max(1, Number(input.requestedQuantity)),
        pickupWindow: input.pickupWindow.trim().slice(0, 120),
        notes: (input.notes || '').trim().slice(0, 600),
        status: 'PENDING',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (donData.status === 'AVAILABLE') {
        tx.update(donRef, {
          status: 'REQUESTED',
          updatedAt: serverTimestamp(),
        });
      }
    });

    const nowIso = new Date().toISOString();
    return {
      requestId,
      donationId: input.donation.donationId,
      donorId: input.donation.donorId,
      ngoId: input.ngoId,
      ngoName: input.ngoName,
      foodName: input.donation.foodName,
      requestedQuantity: input.requestedQuantity,
      pickupWindow: input.pickupWindow,
      notes: input.notes || '',
      status: 'PENDING',
      isSample: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (error) {
    if (error instanceof Error && (error.message.includes('already') || error.message.includes('no longer'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function acceptDonationRequestTransaction(params: {
  request: DonationRequest;
  donation: DonationListing;
  ngoAddress: string;
  ngoLat?: number;
  ngoLng?: number;
  otherPendingRequests: DonationRequest[];
}): Promise<VolunteerTask> {
  const taskId = makeId('task');
  const path = `donations/${params.donation.donationId}`;
  try {
    await runTransaction(db, async (tx) => {
      const donRef = doc(db, 'donations', params.donation.donationId);
      const reqRef = doc(db, 'donationRequests', params.request.requestId);
      const donSnap = await tx.get(donRef);
      if (!donSnap.exists()) throw new Error('Donation not found.');
      const donData = donSnap.data();
      if (donData.acceptedRequestId || !['AVAILABLE', 'REQUESTED'].includes(donData.status)) {
        throw new Error('This donation has already been accepted and locked.');
      }

      tx.update(donRef, {
        status: 'ACCEPTED',
        acceptedRequestId: params.request.requestId,
        acceptedNgoId: params.request.ngoId,
        acceptedNgoName: params.request.ngoName,
        updatedAt: serverTimestamp(),
      });

      tx.update(reqRef, {
        status: 'ACCEPTED',
        updatedAt: serverTimestamp(),
      });

      for (const other of params.otherPendingRequests) {
        if (other.requestId !== params.request.requestId && other.status === 'PENDING') {
          tx.update(doc(db, 'donationRequests', other.requestId), {
            status: 'REJECTED',
            updatedAt: serverTimestamp(),
          });
        }
      }

      const taskRef = doc(db, 'volunteerTasks', taskId);
      const taskPayload: Record<string, unknown> = {
        taskId,
        donationId: params.donation.donationId,
        donorId: params.donation.donorId,
        donorName: params.donation.donorName,
        ngoId: params.request.ngoId,
        ngoName: params.request.ngoName,
        volunteerId: '',
        volunteerName: '',
        foodName: params.donation.foodName,
        quantityLabel: `${params.donation.quantity} ${params.donation.unit} (${params.donation.estimatedKg} kg)`,
        pickupAddress: params.donation.pickupAddress,
        dropoffAddress: params.ngoAddress || `${params.request.ngoName} Facility`,
        pickupDeadline: params.donation.pickupDeadline,
        status: 'OPEN',
        deliveryNotes: params.donation.handlingNotes || '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (typeof params.donation.lat === 'number') taskPayload.pickupLat = params.donation.lat;
      if (typeof params.donation.lng === 'number') taskPayload.pickupLng = params.donation.lng;
      if (typeof params.ngoLat === 'number') taskPayload.dropoffLat = params.ngoLat;
      if (typeof params.ngoLng === 'number') taskPayload.dropoffLng = params.ngoLng;
      tx.set(taskRef, taskPayload);
    });

    const nowIso = new Date().toISOString();
    return {
      taskId,
      donationId: params.donation.donationId,
      donorId: params.donation.donorId,
      donorName: params.donation.donorName,
      ngoId: params.request.ngoId,
      ngoName: params.request.ngoName,
      volunteerId: '',
      volunteerName: '',
      foodName: params.donation.foodName,
      quantityLabel: `${params.donation.quantity} ${params.donation.unit} (${params.donation.estimatedKg} kg)`,
      pickupAddress: params.donation.pickupAddress,
      pickupLat: params.donation.lat,
      pickupLng: params.donation.lng,
      dropoffAddress: params.ngoAddress || `${params.request.ngoName} Facility`,
      dropoffLat: params.ngoLat,
      dropoffLng: params.ngoLng,
      pickupDeadline: params.donation.pickupDeadline,
      status: 'OPEN',
      deliveryNotes: params.donation.handlingNotes || '',
      isSample: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('already')) throw error;
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function rejectOrCancelRequest(requestId: string, status: 'REJECTED' | 'CANCELLED'): Promise<void> {
  const path = `donationRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'donationRequests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Volunteer Tasks
export async function listVolunteerTasksForUser(uid: string, role: string): Promise<VolunteerTask[]> {
  const path = 'volunteerTasks';
  try {
    const queries = [];
    if (role === 'admin') {
      queries.push(query(collection(db, path), limit(80)));
    } else if (role === 'volunteer') {
      queries.push(query(collection(db, path), where('status', '==', 'OPEN'), limit(40)));
      queries.push(query(collection(db, path), where('volunteerId', '==', uid), limit(40)));
    } else if (role === 'donor') {
      queries.push(query(collection(db, path), where('donorId', '==', uid), limit(40)));
    } else {
      queries.push(query(collection(db, path), where('ngoId', '==', uid), limit(40)));
    }

    const snaps = await Promise.all(queries.map((q) => getDocs(q)));
    const map = new Map<string, VolunteerTask>();
    for (const snap of snaps) {
      for (const docSnap of snap.docs) {
        const d = docSnap.data();
        map.set(d.taskId, {
          taskId: d.taskId,
          donationId: d.donationId,
          donorId: d.donorId,
          donorName: d.donorName,
          ngoId: d.ngoId,
          ngoName: d.ngoName,
          volunteerId: d.volunteerId || '',
          volunteerName: d.volunteerName || '',
          foodName: d.foodName,
          quantityLabel: d.quantityLabel,
          pickupAddress: d.pickupAddress,
          pickupLat: typeof d.pickupLat === 'number' ? d.pickupLat : undefined,
          pickupLng: typeof d.pickupLng === 'number' ? d.pickupLng : undefined,
          dropoffAddress: d.dropoffAddress,
          dropoffLat: typeof d.dropoffLat === 'number' ? d.dropoffLat : undefined,
          dropoffLng: typeof d.dropoffLng === 'number' ? d.dropoffLng : undefined,
          pickupDeadline: d.pickupDeadline,
          status: d.status as VolunteerTaskStatus,
          deliveryNotes: d.deliveryNotes || '',
          isSample: false,
          createdAt: tsToIso(d.createdAt),
          updatedAt: tsToIso(d.updatedAt),
        });
      }
    }
    return Array.from(map.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function advanceVolunteerTaskTransaction(params: {
  task: VolunteerTask;
  donation: DonationListing;
  volunteerId: string;
  volunteerName: string;
  nextStatus: 'PICKUP SCHEDULED' | 'COLLECTED' | 'DELIVERED' | 'COMPLETED';
  deliveryNotes?: string;
}): Promise<void> {
  const path = `volunteerTasks/${params.task.taskId}`;
  try {
    await runTransaction(db, async (tx) => {
      const taskRef = doc(db, 'volunteerTasks', params.task.taskId);
      const donRef = doc(db, 'donations', params.task.donationId);
      const taskSnap = await tx.get(taskRef);
      if (!taskSnap.exists()) throw new Error('Task no longer exists.');

      tx.update(taskRef, {
        volunteerId: params.volunteerId,
        volunteerName: params.volunteerName,
        status: params.nextStatus,
        deliveryNotes: (params.deliveryNotes ?? params.task.deliveryNotes ?? '').slice(0, 600),
        updatedAt: serverTimestamp(),
      });

      tx.update(donRef, {
        assignedVolunteerId: params.volunteerId,
        assignedVolunteerName: params.volunteerName,
        status: params.nextStatus,
        updatedAt: serverTimestamp(),
      });

      if (params.nextStatus === 'COMPLETED') {
        const recordId = `imp_${params.donation.donationId}`.slice(0, 128);
        const recRef = doc(db, 'impactRecords', recordId);
        const qtyKg = Math.max(0.5, params.donation.estimatedKg || 1);
        tx.set(recRef, {
          recordId,
          donationId: params.donation.donationId,
          donorId: params.donation.donorId,
          donorName: params.donation.donorName,
          ngoId: params.task.ngoId,
          ngoName: params.task.ngoName,
          volunteerId: params.volunteerId,
          category: params.donation.category,
          quantityKg: qtyKg,
          estimatedMeals: Math.round(qtyKg * 2),
          estimatedCo2Kg: Number((qtyKg * 2.5).toFixed(1)),
          completedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Notifications
export async function listNotifications(userId: string): Promise<NotificationItem[]> {
  const path = 'notifications';
  try {
    const q = query(collection(db, path), where('userId', '==', userId), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          notificationId: d.notificationId,
          userId: d.userId,
          type: d.type,
          title: d.title,
          message: d.message,
          read: Boolean(d.read),
          linkRoute: d.linkRoute,
          createdAt: tsToIso(d.createdAt),
        } as NotificationItem;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createNotification(
  input: Omit<NotificationItem, 'notificationId' | 'read' | 'createdAt'>
): Promise<void> {
  const notificationId = makeId('notif');
  const path = `notifications/${notificationId}`;
  try {
    await setDoc(doc(db, 'notifications', notificationId), {
      notificationId,
      userId: input.userId,
      type: input.type,
      title: input.title.slice(0, 140),
      message: input.message.slice(0, 500),
      read: false,
      linkRoute: input.linkRoute || 'tracking',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    // Non-blocking notification failure log
    console.warn('Notification write skipped:', error, path);
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Impact Records
export async function listImpactRecords(): Promise<ImpactRecord[]> {
  const path = 'impactRecords';
  try {
    const q = query(collection(db, path), where('quantityKg', '>', 0), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        recordId: d.recordId,
        donationId: d.donationId,
        donorId: d.donorId,
        donorName: d.donorName,
        ngoId: d.ngoId,
        ngoName: d.ngoName,
        volunteerId: d.volunteerId || '',
        category: d.category as FoodCategory,
        quantityKg: Number(d.quantityKg) || 0,
        estimatedMeals: Number(d.estimatedMeals) || 0,
        estimatedCo2Kg: Number(d.estimatedCo2Kg) || 0,
        isSample: false,
        completedAt: tsToIso(d.completedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// Admin users list
export async function listAllUsersAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        userId: d.userId,
        fullName: d.fullName,
        email: d.email,
        role: d.role,
        organisationName: d.organisationName || '',
        city: d.city || '',
        availabilityStatus: d.availabilityStatus || 'available',
        createdAt: tsToIso(d.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
