/**
 * FoodBridge Security Rules Adversarial Verification Suite
 * Validates the "Dirty Dozen" payloads against firestore.rules invariants.
 */

export interface SecurityAssertion {
  id: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
  rationale: string;
}

export const DIRTY_DOZEN_ASSERTIONS: SecurityAssertion[] = [
  {
    id: 'DD-01',
    collection: 'users',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Blocks self-assignment of admin role during registration.',
  },
  {
    id: 'DD-02',
    collection: 'users',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Blocks privilege escalation to admin via profile update.',
  },
  {
    id: 'DD-03',
    collection: 'donations',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Rejects shadow ghost fields via strict keys().hasOnly() blueprint.',
  },
  {
    id: 'DD-04',
    collection: 'users',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'Restricts listing user PII exclusively to verified admins.',
  },
  {
    id: 'DD-05',
    collection: 'donations',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Requires incoming().donorId == request.auth.uid.',
  },
  {
    id: 'DD-06',
    collection: 'donations',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Mandates safetyConfirmed == true on every food donation listing.',
  },
  {
    id: 'DD-07',
    collection: 'donations',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Prevents another NGO from overwriting acceptedNgoId after reservation.',
  },
  {
    id: 'DD-08',
    collection: 'donations',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Locks terminal statuses (COMPLETED, CANCELLED, EXPIRED) against non-admin edits.',
  },
  {
    id: 'DD-09',
    collection: 'donations',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'Enforces isValidId() regex and 128-char boundary on document IDs.',
  },
  {
    id: 'DD-10',
    collection: 'donationRequests',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Requires ngoId == request.auth.uid and status == PENDING.',
  },
  {
    id: 'DD-11',
    collection: 'donationRequests',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Requires referenced donation document to exist via exists().',
  },
  {
    id: 'DD-12',
    collection: 'donations',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Requires createdAt == request.time and updatedAt == request.time.',
  },
];
