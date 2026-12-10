export type DisasterType =
  | 'Flood'
  | 'Cyclone'
  | 'Earthquake'
  | 'Landslide'
  | 'Wildfire'
  | 'Supply Disruption';

export type EmergencySeverity = 'Critical' | 'High' | 'Moderate' | 'Low';
export type EmergencyStatus = 'Active' | 'Contained' | 'Monitoring' | 'Resolved';

export type SupplyCategory =
  | 'Food Packets'
  | 'Drinking Water'
  | 'First-Aid Kits'
  | 'Medicines'
  | 'Blankets'
  | 'Emergency Equipment';

export type StockStatus = 'Adequate' | 'Low Stock' | 'Critical Shortage';

export type SupplierStatus = 'Verified' | 'Active' | 'Capacity Limited' | 'Offline';

export type VehicleType =
  | 'Heavy Truck'
  | 'Rescue Boat'
  | 'Medical Van'
  | 'Cargo Helicopter'
  | 'Refrigerated Unit';

export type VehicleStatus =
  | 'Available'
  | 'En Route'
  | 'Loading'
  | 'Delayed'
  | 'Maintenance';

export type ReliefRequestPriority = 'Critical' | 'High' | 'Medium' | 'Low';
export type ReliefRequestStatus =
  | 'Pending'
  | 'Approved'
  | 'Assigned'
  | 'In Transit'
  | 'Delivered'
  | 'Delayed';

export type RouteHazardStatus =
  | 'Clear (Unverified)'
  | 'Flood Risk'
  | 'Bridge Damage'
  | 'Blocked'
  | 'Human Verified';

export type RouteRiskLevel = 'Low' | 'Moderate' | 'High';

export type AgentName =
  | 'Emergency Monitoring'
  | 'Supply Chain'
  | 'Route Planning'
  | 'Vehicle Coordination'
  | 'Resource Optimisation'
  | 'Coordination Agent';

export type AgentLogSeverity = 'Info' | 'Warning' | 'Critical' | 'Approval Required';
export type ApprovalStatus = 'N/A' | 'Pending Approval' | 'Approved' | 'Rejected';

export type PageId =
  | 'dashboard'
  | 'emergencies'
  | 'monitoring'
  | 'inventory'
  | 'suppliers'
  | 'vehicles'
  | 'routes'
  | 'requests'
  | 'command'
  | 'reports'
  | 'settings';

export interface Emergency {
  id: string;
  title: string;
  disasterType: DisasterType;
  region: string;
  locationName: string;
  lat: number;
  lng: number;
  affectedPeople: number;
  severity: EmergencySeverity;
  status: EmergencyStatus;
  requiredSupplies: string[];
  notes: string;
  isSimulated: boolean;
  ownerId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SupplyItem {
  id: string;
  name: string;
  category: SupplyCategory;
  unit: string;
  availableQty: number;
  requiredQty: number;
  warehouseName: string;
  region: string;
  lat: number;
  lng: number;
  supplierId: string;
  supplierName: string;
  stockStatus: StockStatus;
  isSimulated: boolean;
  ownerId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Supplier {
  id: string;
  name: string;
  region: string;
  lat: number;
  lng: number;
  specialties: string[];
  reliabilityScore: number;
  leadTimeHours: number;
  status: SupplierStatus;
  dispatchHubCode: string;
  isSimulated: boolean;
  ownerId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Vehicle {
  id: string;
  callSign: string;
  vehicleType: VehicleType;
  region: string;
  currentLocation: string;
  lat: number;
  lng: number;
  capacityKg: number;
  status: VehicleStatus;
  assignedRequestId: string;
  etaMinutes: number;
  fuelPercent: number;
  isSimulated: boolean;
  ownerId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ReliefRequest {
  id: string;
  title: string;
  emergencyId: string;
  emergencyTitle: string;
  destinationName: string;
  region: string;
  lat: number;
  lng: number;
  supplyCategory: SupplyCategory;
  quantity: number;
  unit: string;
  priority: ReliefRequestPriority;
  status: ReliefRequestStatus;
  supplierId: string;
  supplierName: string;
  vehicleId: string;
  vehicleCallSign: string;
  routeSummary: string;
  routeVerifiedByHuman: boolean;
  humanApprovedBy: string;
  estimatedMinutes: number;
  isSimulated: boolean;
  ownerId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface RoutePlan {
  id: string;
  name: string;
  originName: string;
  originLat: number;
  originLng: number;
  destName: string;
  destLat: number;
  destLng: number;
  midLat: number;
  midLng: number;
  distanceKm: number;
  estimatedMinutes: number;
  hazardStatus: RouteHazardStatus;
  riskLevel: RouteRiskLevel;
  humanVerified: boolean;
  verifiedBy: string;
  advisoryNote: string;
  isSimulated: boolean;
  ownerId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AgentLog {
  id: string;
  agentName: AgentName;
  actionSummary: string;
  severity: AgentLogSeverity;
  requiresHumanApproval: boolean;
  approvalStatus: ApprovalStatus;
  approvedBy: string;
  payloadSummary: string;
  linkedEntityId: string;
  isSimulated: boolean;
  ownerId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface OperationalSnapshot {
  dataSourceMode: 'simulated' | 'firestore';
  emergencies: Emergency[];
  supplies: SupplyItem[];
  suppliers: Supplier[];
  vehicles: Vehicle[];
  reliefRequests: ReliefRequest[];
  routes: RoutePlan[];
}

export interface SwarmAgentOutput {
  agentName: AgentName;
  statusSummary: string;
  severity: AgentLogSeverity;
  keyFindings: string[];
  recommendations: Array<{
    title: string;
    detail: string;
    targetId: string;
    requiresHumanApproval: boolean;
  }>;
}

export interface SwarmCoordinationResult {
  generatedAt: string;
  unifiedPlanTitle: string;
  executiveSummary: string;
  conflictsDetected: Array<{
    conflict: string;
    agentsInvolved: string[];
    resolutionStrategy: string;
  }>;
  humanApprovalsRequired: Array<{
    actionTitle: string;
    rationale: string;
    linkedEntityId: string;
    riskNote: string;
  }>;
  agentOutputs: SwarmAgentOutput[];
}

export interface CommandCenterResponse {
  answer: string;
  activeAgentsConsulted: AgentName[];
  citedEntities: Array<{
    type: string;
    id: string;
    label: string;
  }>;
  recommendedActions: Array<{
    title: string;
    actionType: string;
    targetId: string;
    requiresHumanApproval: boolean;
    summary: string;
  }>;
}

export interface ExecutiveReportResult {
  reportTitle: string;
  generatedAt: string;
  dataDisclaimer: string;
  situationOverview: string;
  criticalShortages: string[];
  logisticsAndRouteNotes: string[];
  immediatePriorities: string[];
}
