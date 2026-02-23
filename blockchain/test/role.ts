export const ProtocolEnums = {
    Role: {
      None: 0,
      Owner: 1,
      Nominee: 2,
      AccessNominee: 3,
      Verifier: 4,
      Reviewer: 5,
      Issuer: 6,
    },
    CaseState: {
      Draft: 0,
      Active: 1,
      TriggerSubmitted: 2,
      UnderReview: 3,
      Verified: 4,
      ReleaseAuthorized: 5,
      Released: 6,
    },
    CertificateState: {
      Issued: 0,
      Active: 1,
      Revoked: 2,
    },
  } as const;
  
  export type RoleType =
    (typeof ProtocolEnums.Role)[keyof typeof ProtocolEnums.Role];
  