// Phase 0 Security Verification Spec for RESQ Firestore Rules
// Tests the "Dirty Dozen" adversarial payloads against security invariants.

export interface SecurityTestCase {
  id: string;
  name: string;
  collection: string;
  operation: 'create' | 'update' | 'get' | 'list';
  expected: 'PERMISSION_DENIED';
  payloadSummary: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Identity Spoofing on Create',
    collection: 'emergencies',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Authenticated as attacker-uid but sets ownerId: victim-uid'
  },
  {
    id: 'DD-02',
    name: 'Unverified Email Write',
    collection: 'supplies',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'email_verified is false in auth token during write'
  },
  {
    id: 'DD-03',
    name: 'Self-Assigned Admin Escalation',
    collection: 'users',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Coordinator profile create with role: admin'
  },
  {
    id: 'DD-04',
    name: 'Shadow Field Injection',
    collection: 'reliefRequests',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Includes undeclared field isAdminApproved: true'
  },
  {
    id: 'DD-05',
    name: 'Path ID Poisoning',
    collection: 'vehicles',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Document ID contains invalid symbols (bad$id!)'
  },
  {
    id: 'DD-06',
    name: 'Timestamp Forgery',
    collection: 'emergencies',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'createdAt != request.time'
  },
  {
    id: 'DD-07',
    name: 'Immutable Owner Mutation',
    collection: 'supplies',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Update changes ownerId to another UID'
  },
  {
    id: 'DD-08',
    name: 'Terminal State Overwrite',
    collection: 'reliefRequests',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Non-admin mutates request after status == Delivered'
  },
  {
    id: 'DD-09',
    name: 'Unbounded Array Poisoning',
    collection: 'emergencies',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'requiredSupplies array length exceeds 10 items'
  },
  {
    id: 'DD-10',
    name: 'PII Cross-User Read',
    collection: 'users/victim/private',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Non-owner non-admin attempts to read private email doc'
  },
  {
    id: 'DD-11',
    name: 'Unscoped List Query',
    collection: 'emergencies',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Collection query omits ownerId == request.auth.uid filter'
  },
  {
    id: 'DD-12',
    name: 'Value Type Poisoning on Update',
    collection: 'routes',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: 'Sets humanVerified to string "yes" instead of boolean'
  }
];
