export enum CaseState {
    Draft = 0,
    Active = 1,
    TriggerSubmitted = 2,
    UnderReview = 3,
    Verified = 4,
    ReleaseAuthorized = 5,
    Released = 6,
  }
  
  export enum Role {
    None = 0,
    Owner = 1,
    AccessNominee = 2,
    Verifier = 3,
    Reviewer = 4,
    Issuer = 5,
  }
  
  export type CaseId = bigint;
  export type Address = `0x${string}`;
  