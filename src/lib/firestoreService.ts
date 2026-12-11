import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  increment,
} from 'firebase/firestore';
import {
  AvailabilityStatus,
  BloodCamp,
  BloodCampInput,
  BloodCampStatus,
  ContactMessage,
  ContactRequest,
  ContactRequestStatus,
  ContactUrgency,
  DonorContactPreference,
  DonorPrivate,
  DonorPublic,
  DonorRegistrationInput,
  EmergencyRequest,
  EmergencyRequestInput,
  EmergencyStatus,
  PublicStats,
  UserProfile,
} from '../types/bloodbridge';
import { SAMPLE_BLOOD_CAMPS, SAMPLE_DONORS, SAMPLE_EMERGENCIES } from '../data/sampleSeed';
import { db, handleFirestoreError, OperationType } from './firebase';

const BOOTSTRAPPED_ADMIN_EMAIL = 'rajebhauk0@gmail.com';
const inFlightUserSync = new Map<string, Promise<{ profile: UserProfile; isAdmin: boolean }>>();

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export function syncUserProfile(user: User): Promise<{ profile: UserProfile; isAdmin: boolean }> {
  const existingPromise = inFlightUserSync.get(user.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = performSyncUserProfile(user).finally(() => {
    inFlightUserSync.delete(user.uid);
  });
  inFlightUserSync.set(user.uid, promise);
  return promise;
}

async function performSyncUserProfile(user: User): Promise<{ profile: UserProfile; isAdmin: boolean }> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const displayName = (user.displayName || user.email?.split('@')[0] || 'BloodBridge Member').slice(0, 100);
  const email = (user.email || 'member@bloodbridge.local').slice(0, 160);

  let existingSnap;
  try {
    existingSnap = await getDocFromServer(userRef);
  } catch (serverErr) {
    if (serverErr instanceof Error && serverErr.message.includes('offline')) {
      try {
        existingSnap = await getDoc(userRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, userPath);
      }
    } else {
      handleFirestoreError(serverErr, OperationType.GET, userPath);
    }
  }

  let profile: UserProfile;
  if (!existingSnap.exists()) {
    const newProfile: UserProfile = {
      uid: user.uid,
      email,
      displayName,
      role: 'user',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(userRef, newProfile);
      profile = newProfile;
    } catch (createError) {
      // Handle rare cross-tab concurrent creation race before surfacing permission errors
      let afterRaceSnap = null;
      try {
        afterRaceSnap = await getDocFromServer(userRef);
      } catch {
        afterRaceSnap = null;
      }

      if (afterRaceSnap && afterRaceSnap.exists()) {
        const existingData = afterRaceSnap.data() as UserProfile;
        profile = existingData;
        if (existingData.displayName !== displayName || existingData.email !== email) {
          try {
            await updateDoc(userRef, {
              displayName,
              email,
              updatedAt: serverTimestamp(),
            });
            profile = { ...existingData, displayName, email };
          } catch (updateErr) {
            handleFirestoreError(updateErr, OperationType.UPDATE, userPath);
          }
        }
      } else {
        handleFirestoreError(createError, OperationType.CREATE, userPath);
      }
    }
  } else {
    const existingData = existingSnap.data() as UserProfile;
    if (existingData.displayName !== displayName || existingData.email !== email) {
      try {
        await updateDoc(userRef, {
          displayName,
          email,
          updatedAt: serverTimestamp(),
        });
        profile = { ...existingData, displayName, email };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      }
    } else {
      profile = existingData;
    }
  }

  let isAdmin = Boolean(user.emailVerified && user.email === BOOTSTRAPPED_ADMIN_EMAIL);
  if (!isAdmin) {
    try {
      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      isAdmin = adminSnap.exists();
    } catch {
      isAdmin = false;
    }
  }

  return { profile, isAdmin };
}

export function subscribePublicDonors(
  onData: (donors: DonorPublic[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(collection(db, 'donors_public'), where('consentToContact', '==', true));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => d.data() as DonorPublic);
      onData(rows);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'donors_public');
    }
  );
}

export function subscribeMyDonors(
  uid: string,
  onData: (donors: DonorPublic[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(collection(db, 'donors_public'), where('ownerUid', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as DonorPublic));
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'donors_public');
    }
  );
}

export async function getDonorPrivateRecord(donorId: string): Promise<DonorPrivate | null> {
  const path = `donors_private/${donorId}`;
  try {
    const snap = await getDoc(doc(db, 'donors_private', donorId));
    return snap.exists() ? (snap.data() as DonorPrivate) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function registerDonor(uid: string, input: DonorRegistrationInput): Promise<string> {
  const donorId = makeSafeId('donor');
  const areaLabel = `${input.area.trim()} (${input.pincode.trim()})`.slice(0, 100);
  const displayName = input.fullName.trim().slice(0, 80);

  const publicDoc: DonorPublic = {
    id: donorId,
    ownerUid: uid,
    displayName,
    bloodGroup: input.bloodGroup,
    state: input.state.trim().slice(0, 80),
    city: input.city.trim().slice(0, 80),
    areaLabel,
    availabilityStatus: input.availabilityStatus,
    lastDonationDate: input.lastDonationDate,
    verified: false,
    isSample: false,
    consentToContact: input.consentToContact,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const privateDoc: DonorPrivate = {
    id: donorId,
    ownerUid: uid,
    fullName: input.fullName.trim().slice(0, 100),
    email: input.email.trim().slice(0, 160),
    mobileNumber: input.mobileNumber.trim().slice(0, 20),
    donationContactNumber: input.donationContactNumber.trim().slice(0, 20),
    contactPreference: input.contactPreference,
    age: Math.round(input.age),
    pincode: input.pincode.trim().slice(0, 12),
    consentToContact: input.consentToContact,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'donors_public', donorId), publicDoc);
  batch.set(doc(db, 'donors_private', donorId), privateDoc);

  try {
    await batch.commit();
    return donorId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `donors_public/${donorId}`);
  }
}

export async function updateDonorContactDetails(
  donorId: string,
  donationContactNumber: string,
  contactPreference: DonorContactPreference
): Promise<void> {
  const path = `donors_private/${donorId}`;
  try {
    await updateDoc(doc(db, 'donors_private', donorId), {
      donationContactNumber: donationContactNumber.trim().slice(0, 20),
      contactPreference,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateDonorAvailability(
  donorId: string,
  updates: {
    availabilityStatus?: AvailabilityStatus;
    lastDonationDate?: string;
    consentToContact?: boolean;
  }
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'donors_public', donorId), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
  if (typeof updates.consentToContact === 'boolean') {
    batch.update(doc(db, 'donors_private', donorId), {
      consentToContact: updates.consentToContact,
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `donors_public/${donorId}`);
  }
}

export async function deleteDonorRegistration(donorId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'donors_public', donorId));
  batch.delete(doc(db, 'donors_private', donorId));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `donors_public/${donorId}`);
  }
}

export function subscribePublicEmergencies(
  onData: (items: EmergencyRequest[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(collection(db, 'emergency_requests'), where('status', 'in', ['active', 'fulfilled']));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as EmergencyRequest));
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'emergency_requests');
    }
  );
}

export function subscribeMyEmergencies(
  uid: string,
  onData: (items: EmergencyRequest[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(collection(db, 'emergency_requests'), where('requesterUid', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as EmergencyRequest));
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'emergency_requests');
    }
  );
}

export async function createEmergencyRequest(
  uid: string,
  input: EmergencyRequestInput
): Promise<string> {
  const requestId = makeSafeId('emg');
  const payload: EmergencyRequest = {
    id: requestId,
    requesterUid: uid,
    patientName: input.patientName.trim().slice(0, 100),
    requiredBloodGroup: input.requiredBloodGroup,
    hospitalName: input.hospitalName.trim().slice(0, 120),
    city: input.city.trim().slice(0, 80),
    hospitalAddress: input.hospitalAddress.trim().slice(0, 200),
    contactNumber: input.contactNumber.trim().slice(0, 20),
    requiredUnits: Math.min(20, Math.max(1, Math.round(input.requiredUnits))),
    emergencyDescription: input.emergencyDescription.trim().slice(0, 600),
    status: 'active',
    verified: false,
    isSample: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'emergency_requests', requestId), payload);
    return requestId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `emergency_requests/${requestId}`);
  }
}

export async function updateEmergencyStatus(requestId: string, status: EmergencyStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'emergency_requests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `emergency_requests/${requestId}`);
  }
}

export async function createContactRequest(
  requesterUid: string,
  requesterName: string,
  requesterEmail: string,
  donor: DonorPublic,
  payload: {
    hospitalName: string;
    city: string;
    urgency: ContactUrgency;
    message: string;
  }
): Promise<string> {
  const contactId = makeSafeId('creq');
  const record: ContactRequest = {
    id: contactId,
    donorId: donor.id,
    donorOwnerUid: donor.ownerUid,
    donorDisplayName: donor.displayName,
    donorBloodGroup: donor.bloodGroup,
    requesterUid,
    requesterName: requesterName.trim().slice(0, 100),
    requesterEmail: requesterEmail.trim().slice(0, 160),
    hospitalName: payload.hospitalName.trim().slice(0, 120),
    city: payload.city.trim().slice(0, 80),
    urgency: payload.urgency,
    message: payload.message.trim().slice(0, 500),
    status: 'pending',
    sharedContact: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'contact_requests', contactId), record);
    return contactId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `contact_requests/${contactId}`);
  }
}

export function subscribeIncomingContactRequests(
  uid: string,
  onData: (items: ContactRequest[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(collection(db, 'contact_requests'), where('donorOwnerUid', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as ContactRequest));
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'contact_requests');
    }
  );
}

export function subscribeOutgoingContactRequests(
  uid: string,
  onData: (items: ContactRequest[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(collection(db, 'contact_requests'), where('requesterUid', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as ContactRequest));
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'contact_requests');
    }
  );
}

export async function getApprovedSharedContactForDonor(
  requesterUid: string,
  donorId: string
): Promise<string | null> {
  try {
    const q = query(
      collection(db, 'contact_requests'),
      where('requesterUid', '==', requesterUid)
    );
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      const data = d.data() as ContactRequest;
      if (
        data.donorId === donorId &&
        (data.status === 'approved' || data.status === 'connected') &&
        data.sharedContact
      ) {
        return data.sharedContact;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function respondToContactRequest(
  contactId: string,
  previousStatus: ContactRequestStatus,
  nextStatus: ContactRequestStatus,
  sharedContact: string
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'contact_requests', contactId), {
    status: nextStatus,
    sharedContact: sharedContact.trim().slice(0, 80),
    updatedAt: serverTimestamp(),
  });

  const isBecomingConnected =
    (previousStatus === 'pending' && (nextStatus === 'approved' || nextStatus === 'connected'));

  if (isBecomingConnected) {
    const statsRef = doc(db, 'stats', 'network');
    const statsSnap = await getDoc(statsRef);
    if (!statsSnap.exists()) {
      batch.set(statsRef, {
        totalConnections: 1,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(statsRef, {
        totalConnections: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `contact_requests/${contactId}`);
  }
}

export async function markContactConnected(contactId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'contact_requests', contactId), {
      status: 'connected',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `contact_requests/${contactId}`);
  }
}

export function subscribePublicStats(onData: (stats: PublicStats) => void) {
  return onSnapshot(
    doc(db, 'stats', 'network'),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as PublicStats);
      } else {
        onData({ totalConnections: 0 });
      }
    },
    () => {
      onData({ totalConnections: 0 });
    }
  );
}

export async function submitContactMessage(
  uid: string,
  input: { name: string; email: string; subject: string; message: string }
): Promise<string> {
  const messageId = makeSafeId('msg');
  const record: ContactMessage = {
    id: messageId,
    userId: uid,
    name: input.name.trim().slice(0, 100),
    email: input.email.trim().slice(0, 160),
    subject: input.subject.trim().slice(0, 140),
    message: input.message.trim().slice(0, 1200),
    status: 'new',
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'contact_messages', messageId), record);
    return messageId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `contact_messages/${messageId}`);
  }
}

// --- Admin Operations ---

export async function adminListAllDonors(): Promise<DonorPublic[]> {
  try {
    const snap = await getDocs(collection(db, 'donors_public'));
    return snap.docs.map((d) => d.data() as DonorPublic);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'donors_public');
  }
}

export async function adminListAllEmergencies(): Promise<EmergencyRequest[]> {
  try {
    const snap = await getDocs(collection(db, 'emergency_requests'));
    return snap.docs.map((d) => d.data() as EmergencyRequest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'emergency_requests');
  }
}

export async function adminListAllContactMessages(): Promise<ContactMessage[]> {
  try {
    const snap = await getDocs(collection(db, 'contact_messages'));
    return snap.docs.map((d) => d.data() as ContactMessage);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'contact_messages');
  }
}

export async function adminVerifyDonor(donorId: string, verified: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'donors_public', donorId), {
      verified,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `donors_public/${donorId}`);
  }
}

export async function adminVerifyEmergency(
  requestId: string,
  verified: boolean,
  status?: EmergencyStatus
): Promise<void> {
  const payload: Record<string, unknown> = {
    verified,
    updatedAt: serverTimestamp(),
  };
  if (status) payload.status = status;
  try {
    await updateDoc(doc(db, 'emergency_requests', requestId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `emergency_requests/${requestId}`);
  }
}

export async function adminDeleteEmergency(requestId: string): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(db, 'emergency_requests', requestId));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `emergency_requests/${requestId}`);
  }
}

export async function adminMarkMessageReviewed(messageId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'contact_messages', messageId), {
      status: 'reviewed',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `contact_messages/${messageId}`);
  }
}

export async function adminSeedSampleDataset(adminUid: string): Promise<void> {
  const existingPublic = await getDocs(collection(db, 'donors_public'));
  const existingPublicIds = new Set(existingPublic.docs.map((d) => d.id));
  const existingEmergencies = await getDocs(collection(db, 'emergency_requests'));
  const existingEmergencyIds = new Set(existingEmergencies.docs.map((d) => d.id));

  const batch = writeBatch(db);
  let ops = 0;

  for (const donor of SAMPLE_DONORS) {
    if (existingPublicIds.has(donor.id)) continue;
    batch.set(doc(db, 'donors_public', donor.id), {
      ...donor,
      ownerUid: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'donors_private', donor.id), {
      id: donor.id,
      ownerUid: adminUid,
      fullName: donor.displayName,
      email: `${donor.id}@sample.bloodbridge.demo`,
      mobileNumber: '+91 90000 00000',
      age: 29,
      pincode: '411038',
      consentToContact: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    ops += 2;
  }

  for (const emg of SAMPLE_EMERGENCIES) {
    if (existingEmergencyIds.has(emg.id)) continue;
    batch.set(doc(db, 'emergency_requests', emg.id), {
      ...emg,
      requesterUid: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    ops += 1;
  }

  const existingCamps = await getDocs(collection(db, 'blood_camps'));
  const existingCampIds = new Set(existingCamps.docs.map((d) => d.id));
  for (const camp of SAMPLE_BLOOD_CAMPS) {
    if (existingCampIds.has(camp.id)) continue;
    batch.set(doc(db, 'blood_camps', camp.id), {
      ...camp,
      organizerUid: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    ops += 1;
  }

  if (ops === 0) return;

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'sample_seed');
  }
}

export async function adminClearSampleDataset(): Promise<void> {
  const batch = writeBatch(db);
  for (const donor of SAMPLE_DONORS) {
    batch.delete(doc(db, 'donors_public', donor.id));
    batch.delete(doc(db, 'donors_private', donor.id));
  }
  for (const emg of SAMPLE_EMERGENCIES) {
    batch.delete(doc(db, 'emergency_requests', emg.id));
  }
  for (const camp of SAMPLE_BLOOD_CAMPS) {
    batch.delete(doc(db, 'blood_camps', camp.id));
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'sample_clear');
  }
}

export function subscribePublicBloodCamps(
  onData: (items: BloodCamp[]) => void,
  onError?: (err: Error) => void
) {
  const q = query(collection(db, 'blood_camps'), where('status', 'in', ['upcoming', 'completed']));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((d) => d.data() as BloodCamp));
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, 'blood_camps');
    }
  );
}

export async function createBloodCamp(uid: string, input: BloodCampInput): Promise<string> {
  const campId = makeSafeId('camp');
  const payload: BloodCamp = {
    id: campId,
    organizerUid: uid,
    organizerName: input.organizerName.trim().slice(0, 100),
    title: input.title.trim().slice(0, 120),
    city: input.city.trim().slice(0, 80),
    venue: input.venue.trim().slice(0, 200),
    campDate: input.campDate.trim().slice(0, 10),
    timing: input.timing.trim().slice(0, 60),
    contactNumber: input.contactNumber.trim().slice(0, 20),
    status: 'upcoming',
    verified: false,
    isSample: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'blood_camps', campId), payload);
    return campId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `blood_camps/${campId}`);
  }
}

export async function updateBloodCampStatus(campId: string, status: BloodCampStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'blood_camps', campId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `blood_camps/${campId}`);
  }
}

export async function adminListAllBloodCamps(): Promise<BloodCamp[]> {
  try {
    const snap = await getDocs(collection(db, 'blood_camps'));
    return snap.docs.map((d) => d.data() as BloodCamp);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'blood_camps');
  }
}

export async function adminVerifyBloodCamp(campId: string, verified: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'blood_camps', campId), {
      verified,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `blood_camps/${campId}`);
  }
}

export async function adminDeleteBloodCamp(campId: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'blood_camps', campId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `blood_camps/${campId}`);
  }
}
