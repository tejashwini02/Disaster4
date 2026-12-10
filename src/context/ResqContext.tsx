import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { createDemoDataset } from '../data/demoData';
import type {
  AgentLog,
  CommandCenterResponse,
  Emergency,
  ExecutiveReportResult,
  OperationalSnapshot,
  ReliefRequest,
  RoutePlan,
  Supplier,
  SupplyItem,
  SwarmCoordinationResult,
  Vehicle,
} from '../types';

interface ResqContextValue {
  user: User | null;
  authReady: boolean;
  isCloudSynced: boolean;
  cloudSeeded: boolean;
  loadingCloud: boolean;
  geminiConfigured: boolean;
  toast: { type: 'success' | 'error' | 'info'; message: string } | null;
  clearToast: () => void;
  showToast: (type: 'success' | 'error' | 'info', message: string) => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  seedCloudWorkspace: () => Promise<void>;

  emergencies: Emergency[];
  supplies: SupplyItem[];
  suppliers: Supplier[];
  vehicles: Vehicle[];
  reliefRequests: ReliefRequest[];
  routes: RoutePlan[];
  agentLogs: AgentLog[];

  swarmResult: SwarmCoordinationResult | null;
  swarmRunning: boolean;
  runSwarm: (focusArea?: string) => Promise<SwarmCoordinationResult | null>;
  sendCommand: (
    message: string,
    history: Array<{ role: 'user' | 'assistant'; text: string }>
  ) => Promise<CommandCenterResponse | null>;
  generateReport: () => Promise<ExecutiveReportResult | null>;

  addEmergency: (input: Omit<Emergency, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateEmergencyStatus: (
    id: string,
    patch: Pick<Emergency, 'status' | 'severity' | 'affectedPeople' | 'requiredSupplies' | 'notes'>
  ) => Promise<void>;
  deleteEmergency: (id: string) => Promise<void>;

  addSupply: (input: Omit<SupplyItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateSupplyQty: (
    id: string,
    availableQty: number,
    requiredQty: number
  ) => Promise<void>;
  deleteSupply: (id: string) => Promise<void>;

  addSupplier: (input: Omit<Supplier, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateSupplierStatus: (
    id: string,
    patch: Pick<Supplier, 'status' | 'reliabilityScore' | 'leadTimeHours' | 'specialties'>
  ) => Promise<void>;

  addVehicle: (input: Omit<Vehicle, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateVehicleAssignment: (
    id: string,
    patch: Pick<Vehicle, 'status' | 'assignedRequestId' | 'etaMinutes'>
  ) => Promise<void>;

  addReliefRequest: (
    input: Omit<ReliefRequest, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  approveAndAdvanceRequest: (
    id: string,
    nextStatus: ReliefRequest['status'],
    approverName?: string
  ) => Promise<void>;
  assignReliefRequestResources: (
    id: string,
    supplier: Supplier | null,
    vehicle: Vehicle | null
  ) => Promise<void>;

  verifyRouteByHuman: (
    id: string,
    humanVerified: boolean,
    hazardStatus: RoutePlan['hazardStatus'],
    advisoryNote: string
  ) => Promise<void>;

  resolveAgentApproval: (id: string, decision: 'Approved' | 'Rejected') => Promise<void>;
  resetDemoSession: () => void;
}

const ResqContext = createContext<ResqContextValue | null>(null);

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function serializeTimestamp(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function computeStockStatus(availableQty: number, requiredQty: number): SupplyItem['stockStatus'] {
  if (requiredQty <= 0) return 'Adequate';
  const ratio = availableQty / requiredQty;
  if (ratio < 0.45) return 'Critical Shortage';
  if (ratio < 0.95) return 'Low Stock';
  return 'Adequate';
}

export function ResqProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudSeeded, setCloudSeeded] = useState(false);
  const [loadingCloud, setLoadingCloud] = useState(false);
  const [geminiConfigured, setGeminiConfigured] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const initialDemo = useMemo(() => createDemoDataset('demo-session'), []);
  const [demoEmergencies, setDemoEmergencies] = useState<Emergency[]>(initialDemo.emergencies);
  const [demoSupplies, setDemoSupplies] = useState<SupplyItem[]>(initialDemo.supplies);
  const [demoSuppliers, setDemoSuppliers] = useState<Supplier[]>(initialDemo.suppliers);
  const [demoVehicles, setDemoVehicles] = useState<Vehicle[]>(initialDemo.vehicles);
  const [demoRequests, setDemoRequests] = useState<ReliefRequest[]>(initialDemo.reliefRequests);
  const [demoRoutes, setDemoRoutes] = useState<RoutePlan[]>(initialDemo.routes);
  const [demoLogs, setDemoLogs] = useState<AgentLog[]>(initialDemo.agentLogs);

  const [cloudEmergencies, setCloudEmergencies] = useState<Emergency[]>([]);
  const [cloudSupplies, setCloudSupplies] = useState<SupplyItem[]>([]);
  const [cloudSuppliers, setCloudSuppliers] = useState<Supplier[]>([]);
  const [cloudVehicles, setCloudVehicles] = useState<Vehicle[]>([]);
  const [cloudRequests, setCloudRequests] = useState<ReliefRequest[]>([]);
  const [cloudRoutes, setCloudRoutes] = useState<RoutePlan[]>([]);
  const [cloudLogs, setCloudLogs] = useState<AgentLog[]>([]);

  const [swarmResult, setSwarmResult] = useState<SwarmCoordinationResult | null>(null);
  const [swarmRunning, setSwarmRunning] = useState(false);

  const showToast = (type: 'success' | 'error' | 'info', message: string) => {
    setToast({ type, message });
  };

  const clearToast = () => setToast(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  // Check backend Gemini health on mount
  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data: { geminiConfigured?: boolean }) => {
        if (typeof data.geminiConfigured === 'boolean') {
          setGeminiConfigured(data.geminiConfigured);
        }
      })
      .catch(() => {
        // Backend check failed; errors will surface on direct calls
      });
  }, []);

  // Auth listener & user profile bootstrap
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser) {
        try {
          const userRef = doc(db, 'users', nextUser.uid);
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            await setDoc(userRef, {
              uid: nextUser.uid,
              displayName: (nextUser.displayName || 'RESQ Coordinator').slice(0, 120),
              role: 'coordinator',
              department: 'Emergency Operations',
              seeded: false,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            await setDoc(doc(db, 'users', nextUser.uid, 'private', 'info'), {
              uid: nextUser.uid,
              email: (nextUser.email || '').slice(0, 200),
              updatedAt: serverTimestamp(),
            });
            setCloudSeeded(false);
          } else {
            const data = snap.data();
            setCloudSeeded(Boolean(data?.seeded));
          }
        } catch (err) {
          console.error('Profile bootstrap check error:', err);
        }
      } else {
        setCloudSeeded(false);
        setCloudEmergencies([]);
        setCloudSupplies([]);
        setCloudSuppliers([]);
        setCloudVehicles([]);
        setCloudRequests([]);
        setCloudRoutes([]);
        setCloudLogs([]);
      }
    });
    return unsub;
  }, []);

  const uid = user?.uid ?? null;
  const isCloudSynced = Boolean(authReady && uid);

  // Bounded Firestore onSnapshot listeners gated on authReady && uid
  useEffect(() => {
    if (!authReady || !uid) return;
    setLoadingCloud(true);

    const makeListener = <T extends { id: string }>(
      colName: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
      markLoaded?: boolean
    ) => {
      const q = query(
        collection(db, colName),
        where('ownerId', '==', uid),
        limit(50)
      );
      return onSnapshot(
        q,
        (snapshot) => {
          const rows = snapshot.docs.map((d) => {
            const raw = d.data();
            return {
              ...raw,
              id: d.id,
              createdAt: serializeTimestamp(raw.createdAt),
              updatedAt: serializeTimestamp(raw.updatedAt),
            } as unknown as T;
          });
          setter(rows);
          if (markLoaded) setLoadingCloud(false);
        },
        (error) => {
          setLoadingCloud(false);
          handleFirestoreError(error, OperationType.LIST, colName);
        }
      );
    };

    const unsubs = [
      makeListener<Emergency>('emergencies', setCloudEmergencies, true),
      makeListener<SupplyItem>('supplies', setCloudSupplies),
      makeListener<Supplier>('suppliers', setCloudSuppliers),
      makeListener<Vehicle>('vehicles', setCloudVehicles),
      makeListener<ReliefRequest>('reliefRequests', setCloudRequests),
      makeListener<RoutePlan>('routes', setCloudRoutes),
      makeListener<AgentLog>('agentLogs', setCloudLogs),
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, uid]);

  const emergencies = isCloudSynced ? cloudEmergencies : demoEmergencies;
  const supplies = isCloudSynced ? cloudSupplies : demoSupplies;
  const suppliers = isCloudSynced ? cloudSuppliers : demoSuppliers;
  const vehicles = isCloudSynced ? cloudVehicles : demoVehicles;
  const reliefRequests = isCloudSynced ? cloudRequests : demoRequests;
  const routes = isCloudSynced ? cloudRoutes : demoRoutes;
  const agentLogs = isCloudSynced ? cloudLogs : demoLogs;

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('success', 'Signed in with Google. Cloud Firestore sync is active.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      showToast('error', msg);
    }
  };

  const signOutUser = async () => {
    try {
      await signOut(auth);
      showToast('info', 'Signed out. Switched to Simulated Demo Session.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Sign-out failed.');
    }
  };

  const seedCloudWorkspace = async () => {
    if (!uid) {
      showToast('error', 'Please sign in with Google before seeding Cloud Firestore.');
      return;
    }
    try {
      const dataset = createDemoDataset(uid);
      const batch = writeBatch(db);

      const writeGroup = <T extends { id: string }>(
        colName: string,
        items: T[]
      ) => {
        items.forEach((item) => {
          const { id, ...rest } = item;
          batch.set(doc(db, colName, id), {
            ...rest,
            ownerId: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
      };

      writeGroup('emergencies', dataset.emergencies);
      writeGroup('supplies', dataset.supplies);
      writeGroup('suppliers', dataset.suppliers);
      writeGroup('vehicles', dataset.vehicles);
      writeGroup('reliefRequests', dataset.reliefRequests);
      writeGroup('routes', dataset.routes);
      writeGroup('agentLogs', dataset.agentLogs);

      batch.update(doc(db, 'users', uid), {
        seeded: true,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      setCloudSeeded(true);
      showToast('success', 'Demo operational dataset synced to Cloud Firestore.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'batch-seed');
    }
  };

  const resetDemoSession = () => {
    const fresh = createDemoDataset('demo-session');
    setDemoEmergencies(fresh.emergencies);
    setDemoSupplies(fresh.supplies);
    setDemoSuppliers(fresh.suppliers);
    setDemoVehicles(fresh.vehicles);
    setDemoRequests(fresh.reliefRequests);
    setDemoRoutes(fresh.routes);
    setDemoLogs(fresh.agentLogs);
    setSwarmResult(null);
    showToast('info', 'Simulated demo session reset to baseline scenario.');
  };

  const buildSnapshot = (): OperationalSnapshot => ({
    dataSourceMode: isCloudSynced ? 'firestore' : 'simulated',
    emergencies,
    supplies,
    suppliers,
    vehicles,
    reliefRequests,
    routes,
  });

  const addEmergency: ResqContextValue['addEmergency'] = async (input) => {
    const id = makeId('emg');
    const clean = {
      title: input.title.trim().slice(0, 160),
      disasterType: input.disasterType,
      region: input.region.trim().slice(0, 100),
      locationName: input.locationName.trim().slice(0, 140),
      lat: Number(input.lat),
      lng: Number(input.lng),
      affectedPeople: Math.max(0, Math.round(Number(input.affectedPeople) || 0)),
      severity: input.severity,
      status: input.status,
      requiredSupplies: input.requiredSupplies.slice(0, 10),
      notes: input.notes.trim().slice(0, 1200),
      isSimulated: Boolean(input.isSimulated),
    };

    if (!isCloudSynced || !uid) {
      const now = new Date().toISOString();
      setDemoEmergencies((prev) => [{ id, ...clean, ownerId: 'demo-session', createdAt: now, updatedAt: now }, ...prev]);
      showToast('success', `Emergency "${clean.title}" registered in simulated session.`);
      return;
    }

    try {
      await setDoc(doc(db, 'emergencies', id), {
        ...clean,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('success', `Emergency "${clean.title}" saved to Cloud Firestore.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `emergencies/${id}`);
    }
  };

  const updateEmergencyStatus: ResqContextValue['updateEmergencyStatus'] = async (id, patch) => {
    const cleanPatch = {
      status: patch.status,
      severity: patch.severity,
      affectedPeople: Math.max(0, Math.round(Number(patch.affectedPeople) || 0)),
      requiredSupplies: patch.requiredSupplies.slice(0, 10),
      notes: patch.notes.trim().slice(0, 1200),
    };
    if (!isCloudSynced) {
      setDemoEmergencies((prev) =>
        prev.map((e) => (e.id === id ? { ...e, ...cleanPatch, updatedAt: new Date().toISOString() } : e))
      );
      showToast('success', 'Emergency record updated.');
      return;
    }
    try {
      await updateDoc(doc(db, 'emergencies', id), {
        ...cleanPatch,
        updatedAt: serverTimestamp(),
      });
      showToast('success', 'Emergency record updated in Cloud Firestore.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `emergencies/${id}`);
    }
  };

  const deleteEmergency = async (id: string) => {
    if (!isCloudSynced) {
      setDemoEmergencies((prev) => prev.filter((e) => e.id !== id));
      showToast('info', 'Emergency removed from simulated session.');
      return;
    }
    try {
      await deleteDoc(doc(db, 'emergencies', id));
      showToast('info', 'Emergency removed from Cloud Firestore.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `emergencies/${id}`);
    }
  };

  const addSupply: ResqContextValue['addSupply'] = async (input) => {
    const id = makeId('inv');
    const availableQty = Math.max(0, Math.round(Number(input.availableQty) || 0));
    const requiredQty = Math.max(0, Math.round(Number(input.requiredQty) || 0));
    const clean = {
      name: input.name.trim().slice(0, 140),
      category: input.category,
      unit: input.unit.trim().slice(0, 40) || 'units',
      availableQty,
      requiredQty,
      warehouseName: input.warehouseName.trim().slice(0, 140),
      region: input.region.trim().slice(0, 100),
      lat: Number(input.lat),
      lng: Number(input.lng),
      supplierId: (input.supplierId || 'sup-manual').slice(0, 128).replace(/[^a-zA-Z0-9_-]/g, ''),
      supplierName: input.supplierName.trim().slice(0, 140),
      stockStatus: computeStockStatus(availableQty, requiredQty),
      isSimulated: Boolean(input.isSimulated),
    };
    if (!isCloudSynced || !uid) {
      const now = new Date().toISOString();
      setDemoSupplies((prev) => [{ id, ...clean, ownerId: 'demo-session', createdAt: now, updatedAt: now }, ...prev]);
      showToast('success', `Inventory item "${clean.name}" added.`);
      return;
    }
    try {
      await setDoc(doc(db, 'supplies', id), {
        ...clean,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('success', `Inventory item "${clean.name}" saved to Cloud Firestore.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `supplies/${id}`);
    }
  };

  const updateSupplyQty = async (id: string, availableQty: number, requiredQty: number) => {
    const avail = Math.max(0, Math.round(availableQty));
    const req = Math.max(0, Math.round(requiredQty));
    const stockStatus = computeStockStatus(avail, req);
    if (!isCloudSynced) {
      setDemoSupplies((prev) =>
        prev.map((s) =>
          s.id === id
            ? { ...s, availableQty: avail, requiredQty: req, stockStatus, updatedAt: new Date().toISOString() }
            : s
        )
      );
      showToast('success', 'Inventory quantities updated.');
      return;
    }
    try {
      await updateDoc(doc(db, 'supplies', id), {
        availableQty: avail,
        requiredQty: req,
        stockStatus,
        updatedAt: serverTimestamp(),
      });
      showToast('success', 'Inventory quantities updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `supplies/${id}`);
    }
  };

  const deleteSupply = async (id: string) => {
    if (!isCloudSynced) {
      setDemoSupplies((prev) => prev.filter((s) => s.id !== id));
      showToast('info', 'Supply record removed.');
      return;
    }
    try {
      await deleteDoc(doc(db, 'supplies', id));
      showToast('info', 'Supply record removed.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `supplies/${id}`);
    }
  };

  const addSupplier: ResqContextValue['addSupplier'] = async (input) => {
    const id = makeId('sup');
    const clean = {
      name: input.name.trim().slice(0, 140),
      region: input.region.trim().slice(0, 100),
      lat: Number(input.lat),
      lng: Number(input.lng),
      specialties: input.specialties.slice(0, 8),
      reliabilityScore: Math.min(100, Math.max(0, Math.round(Number(input.reliabilityScore) || 85))),
      leadTimeHours: Math.max(1, Math.round(Number(input.leadTimeHours) || 4)),
      status: input.status,
      dispatchHubCode: input.dispatchHubCode.trim().slice(0, 80),
      isSimulated: Boolean(input.isSimulated),
    };
    if (!isCloudSynced || !uid) {
      const now = new Date().toISOString();
      setDemoSuppliers((prev) => [{ id, ...clean, ownerId: 'demo-session', createdAt: now, updatedAt: now }, ...prev]);
      showToast('success', `Supplier "${clean.name}" added.`);
      return;
    }
    try {
      await setDoc(doc(db, 'suppliers', id), {
        ...clean,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('success', `Supplier "${clean.name}" saved to Cloud Firestore.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `suppliers/${id}`);
    }
  };

  const updateSupplierStatus: ResqContextValue['updateSupplierStatus'] = async (id, patch) => {
    const clean = {
      status: patch.status,
      reliabilityScore: Math.min(100, Math.max(0, Math.round(patch.reliabilityScore))),
      leadTimeHours: Math.max(0, Math.round(patch.leadTimeHours)),
      specialties: patch.specialties.slice(0, 8),
    };
    if (!isCloudSynced) {
      setDemoSuppliers((prev) =>
        prev.map((s) => (s.id === id ? { ...s, ...clean, updatedAt: new Date().toISOString() } : s))
      );
      showToast('success', 'Supplier profile updated.');
      return;
    }
    try {
      await updateDoc(doc(db, 'suppliers', id), {
        ...clean,
        updatedAt: serverTimestamp(),
      });
      showToast('success', 'Supplier profile updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `suppliers/${id}`);
    }
  };

  const addVehicle: ResqContextValue['addVehicle'] = async (input) => {
    const id = makeId('veh');
    const clean = {
      callSign: input.callSign.trim().slice(0, 60),
      vehicleType: input.vehicleType,
      region: input.region.trim().slice(0, 100),
      currentLocation: input.currentLocation.trim().slice(0, 140),
      lat: Number(input.lat),
      lng: Number(input.lng),
      capacityKg: Math.max(0, Math.round(Number(input.capacityKg) || 1000)),
      status: input.status,
      assignedRequestId: input.assignedRequestId.slice(0, 128),
      etaMinutes: Math.max(0, Math.round(Number(input.etaMinutes) || 0)),
      fuelPercent: Math.min(100, Math.max(0, Math.round(Number(input.fuelPercent) || 100))),
      isSimulated: Boolean(input.isSimulated),
    };
    if (!isCloudSynced || !uid) {
      const now = new Date().toISOString();
      setDemoVehicles((prev) => [{ id, ...clean, ownerId: 'demo-session', createdAt: now, updatedAt: now }, ...prev]);
      showToast('success', `Vehicle ${clean.callSign} registered.`);
      return;
    }
    try {
      await setDoc(doc(db, 'vehicles', id), {
        ...clean,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('success', `Vehicle ${clean.callSign} saved to Cloud Firestore.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `vehicles/${id}`);
    }
  };

  const updateVehicleAssignment: ResqContextValue['updateVehicleAssignment'] = async (id, patch) => {
    const clean = {
      status: patch.status,
      assignedRequestId: patch.assignedRequestId.slice(0, 128),
      etaMinutes: Math.max(0, Math.round(patch.etaMinutes)),
    };
    if (!isCloudSynced) {
      setDemoVehicles((prev) =>
        prev.map((v) => (v.id === id ? { ...v, ...clean, updatedAt: new Date().toISOString() } : v))
      );
      showToast('success', 'Vehicle dispatch state updated.');
      return;
    }
    try {
      await updateDoc(doc(db, 'vehicles', id), {
        ...clean,
        updatedAt: serverTimestamp(),
      });
      showToast('success', 'Vehicle dispatch state updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `vehicles/${id}`);
    }
  };

  const addReliefRequest: ResqContextValue['addReliefRequest'] = async (input) => {
    const id = makeId('req');
    const clean = {
      title: input.title.trim().slice(0, 160),
      emergencyId: input.emergencyId.slice(0, 128).replace(/[^a-zA-Z0-9_-]/g, ''),
      emergencyTitle: input.emergencyTitle.trim().slice(0, 160),
      destinationName: input.destinationName.trim().slice(0, 140),
      region: input.region.trim().slice(0, 100),
      lat: Number(input.lat),
      lng: Number(input.lng),
      supplyCategory: input.supplyCategory,
      quantity: Math.max(1, Math.round(Number(input.quantity) || 1)),
      unit: input.unit.trim().slice(0, 40) || 'units',
      priority: input.priority,
      status: input.status,
      supplierId: input.supplierId.slice(0, 128),
      supplierName: input.supplierName.slice(0, 140),
      vehicleId: input.vehicleId.slice(0, 128),
      vehicleCallSign: input.vehicleCallSign.slice(0, 80),
      routeSummary: input.routeSummary.slice(0, 300),
      routeVerifiedByHuman: Boolean(input.routeVerifiedByHuman),
      humanApprovedBy: input.humanApprovedBy.slice(0, 140),
      estimatedMinutes: Math.max(0, Math.round(Number(input.estimatedMinutes) || 0)),
      isSimulated: Boolean(input.isSimulated),
    };
    if (!isCloudSynced || !uid) {
      const now = new Date().toISOString();
      setDemoRequests((prev) => [{ id, ...clean, ownerId: 'demo-session', createdAt: now, updatedAt: now }, ...prev]);
      showToast('success', `Relief request "${clean.title}" created.`);
      return;
    }
    try {
      await setDoc(doc(db, 'reliefRequests', id), {
        ...clean,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast('success', `Relief request "${clean.title}" saved to Cloud Firestore.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reliefRequests/${id}`);
    }
  };

  const approveAndAdvanceRequest = async (
    id: string,
    nextStatus: ReliefRequest['status'],
    approverName?: string
  ) => {
    const actor = (approverName || user?.displayName || 'Coordinator').slice(0, 140);
    if (!isCloudSynced) {
      setDemoRequests((prev) =>
        prev.map((r) =>
          r.id === id
            ? { ...r, status: nextStatus, humanApprovedBy: actor, updatedAt: new Date().toISOString() }
            : r
        )
      );
      showToast('success', `Request transitioned to ${nextStatus}.`);
      return;
    }
    try {
      await updateDoc(doc(db, 'reliefRequests', id), {
        status: nextStatus,
        humanApprovedBy: actor,
        updatedAt: serverTimestamp(),
      });
      showToast('success', `Request transitioned to ${nextStatus}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reliefRequests/${id}`);
    }
  };

  const assignReliefRequestResources = async (
    id: string,
    supplier: Supplier | null,
    vehicle: Vehicle | null
  ) => {
    const nextStatus: ReliefRequest['status'] = vehicle ? 'Assigned' : 'Approved';
    const patch = {
      supplierId: supplier ? supplier.id : '',
      supplierName: supplier ? supplier.name : '',
      vehicleId: vehicle ? vehicle.id : '',
      vehicleCallSign: vehicle ? vehicle.callSign : '',
      status: nextStatus,
    };
    if (!isCloudSynced) {
      setDemoRequests((prev) =>
        prev.map((r) => (r.id === id ? { ...r, ...patch, updatedAt: new Date().toISOString() } : r))
      );
      if (vehicle) {
        setDemoVehicles((prev) =>
          prev.map((v) =>
            v.id === vehicle.id
              ? { ...v, status: 'Loading', assignedRequestId: id, etaMinutes: 45, updatedAt: new Date().toISOString() }
              : v
          )
        );
      }
      showToast('success', 'Resources assigned to relief request.');
      return;
    }
    try {
      await updateDoc(doc(db, 'reliefRequests', id), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      if (vehicle) {
        await updateDoc(doc(db, 'vehicles', vehicle.id), {
          status: 'Loading',
          assignedRequestId: id,
          etaMinutes: 45,
          updatedAt: serverTimestamp(),
        });
      }
      showToast('success', 'Resources assigned in Cloud Firestore.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reliefRequests/${id}`);
    }
  };

  const verifyRouteByHuman = async (
    id: string,
    humanVerified: boolean,
    hazardStatus: RoutePlan['hazardStatus'],
    advisoryNote: string
  ) => {
    const verifier = humanVerified ? (user?.displayName || 'Lead Coordinator').slice(0, 140) : '';
    const riskLevel: RoutePlan['riskLevel'] =
      hazardStatus === 'Blocked' || hazardStatus === 'Bridge Damage'
        ? 'High'
        : hazardStatus === 'Flood Risk'
        ? 'Moderate'
        : 'Low';

    const existing = routes.find((r) => r.id === id);
    const patch = {
      hazardStatus,
      riskLevel,
      humanVerified,
      verifiedBy: verifier,
      advisoryNote: advisoryNote.trim().slice(0, 600),
      estimatedMinutes: existing?.estimatedMinutes ?? 30,
    };

    if (!isCloudSynced) {
      setDemoRoutes((prev) =>
        prev.map((r) => (r.id === id ? { ...r, ...patch, updatedAt: new Date().toISOString() } : r))
      );
      showToast('success', humanVerified ? 'Route marked as Human Verified.' : 'Route verification flag updated.');
      return;
    }
    try {
      await updateDoc(doc(db, 'routes', id), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      showToast('success', humanVerified ? 'Route marked as Human Verified.' : 'Route verification flag updated.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `routes/${id}`);
    }
  };

  const resolveAgentApproval = async (id: string, decision: 'Approved' | 'Rejected') => {
    const actor = (user?.displayName || 'Coordinator').slice(0, 140);
    if (!isCloudSynced) {
      setDemoLogs((prev) =>
        prev.map((l) =>
          l.id === id
            ? { ...l, approvalStatus: decision, approvedBy: actor, updatedAt: new Date().toISOString() }
            : l
        )
      );
      showToast('success', `Coordination action ${decision.toLowerCase()}.`);
      return;
    }
    try {
      await updateDoc(doc(db, 'agentLogs', id), {
        approvalStatus: decision,
        approvedBy: actor,
        updatedAt: serverTimestamp(),
      });
      showToast('success', `Coordination action ${decision.toLowerCase()}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `agentLogs/${id}`);
    }
  };

  const logSwarmOutputs = async (result: SwarmCoordinationResult) => {
    const coordinatorOutput = result.agentOutputs.find((a) => a.agentName === 'Coordination Agent');
    const summaryText = `${result.unifiedPlanTitle}: ${result.executiveSummary}`.slice(0, 400);
    const hasApprovals = result.humanApprovalsRequired.length > 0;
    const payloadSummary = JSON.stringify({
      conflicts: result.conflictsDetected.length,
      approvals: result.humanApprovalsRequired.map((a) => a.actionTitle),
      agents: result.agentOutputs.map((a) => ({ agent: a.agentName, summary: a.statusSummary })),
    }).slice(0, 3900);

    const logId = makeId('log');
    const logItem: Omit<AgentLog, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> = {
      agentName: 'Coordination Agent',
      actionSummary: summaryText,
      severity: hasApprovals ? 'Approval Required' : coordinatorOutput?.severity || 'Info',
      requiresHumanApproval: hasApprovals,
      approvalStatus: hasApprovals ? 'Pending Approval' : 'N/A',
      approvedBy: '',
      payloadSummary,
      linkedEntityId: result.humanApprovalsRequired[0]?.linkedEntityId || '',
      isSimulated: !isCloudSynced,
    };

    if (!isCloudSynced || !uid) {
      const now = new Date().toISOString();
      setDemoLogs((prev) => [{ id: logId, ...logItem, ownerId: 'demo-session', createdAt: now, updatedAt: now }, ...prev]);
      return;
    }
    try {
      await setDoc(doc(db, 'agentLogs', logId), {
        ...logItem,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `agentLogs/${logId}`);
    }
  };

  const runSwarm = async (focusArea?: string): Promise<SwarmCoordinationResult | null> => {
    setSwarmRunning(true);
    try {
      const res = await fetch('/api/agents/swarm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ focusArea, snapshot: buildSnapshot() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Swarm coordination failed.');
      }
      const typed = data as SwarmCoordinationResult;
      setSwarmResult(typed);
      await logSwarmOutputs(typed);
      showToast('success', '6-Agent Swarm coordination plan updated.');
      return typed;
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Swarm request failed.');
      return null;
    } finally {
      setSwarmRunning(false);
    }
  };

  const sendCommand = async (
    message: string,
    history: Array<{ role: 'user' | 'assistant'; text: string }>
  ): Promise<CommandCenterResponse | null> => {
    try {
      const res = await fetch('/api/agents/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, history, snapshot: buildSnapshot() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Command query failed.');
      }
      return data as CommandCenterResponse;
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Command Centre error.');
      return null;
    }
  };

  const generateReport = async (): Promise<ExecutiveReportResult | null> => {
    try {
      const res = await fetch('/api/agents/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ snapshot: buildSnapshot() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Report generation failed.');
      }
      return data as ExecutiveReportResult;
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Report generation failed.');
      return null;
    }
  };

  return (
    <ResqContext.Provider
      value={{
        user,
        authReady,
        isCloudSynced,
        cloudSeeded,
        loadingCloud,
        geminiConfigured,
        toast,
        clearToast,
        showToast,
        signInWithGoogle,
        signOutUser,
        seedCloudWorkspace,
        emergencies,
        supplies,
        suppliers,
        vehicles,
        reliefRequests,
        routes,
        agentLogs,
        swarmResult,
        swarmRunning,
        runSwarm,
        sendCommand,
        generateReport,
        addEmergency,
        updateEmergencyStatus,
        deleteEmergency,
        addSupply,
        updateSupplyQty,
        deleteSupply,
        addSupplier,
        updateSupplierStatus,
        addVehicle,
        updateVehicleAssignment,
        addReliefRequest,
        approveAndAdvanceRequest,
        assignReliefRequestResources,
        verifyRouteByHuman,
        resolveAgentApproval,
        resetDemoSession,
      }}
    >
      {children}
    </ResqContext.Provider>
  );
}

export function useResq() {
  const ctx = useContext(ResqContext);
  if (!ctx) {
    throw new Error('useResq must be used inside ResqProvider');
  }
  return ctx;
}
