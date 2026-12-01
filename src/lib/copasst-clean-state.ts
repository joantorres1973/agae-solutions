import { CopasstGlobalState } from '@/types/copasst';

export function buildStableCopasstToken(nit?: string, periodStart?: string): string {
  const cleanNit = String(nit || 'empresa').replace(/[^0-9a-zA-Z]/g, '') || 'empresa';
  const cleanPeriod = String(periodStart || new Date().getFullYear()).replace(/[^0-9]/g, '').slice(0, 4) || String(new Date().getFullYear());
  return `cop-${cleanNit}-${cleanPeriod}`;
}

export function createCleanCopasstState(nit?: string): CopasstGlobalState {
  const year = new Date().getFullYear();
  const periodStart = `${year}-01-01`;
  const periodEnd = `${year + 1}-12-31`;
  const token = buildStableCopasstToken(nit, periodStart);

  return {
    mechanismType: 'COPASST',
    ruleExplanation:
      'Se determina automáticamente según el censo de trabajadores activos (Vigía SST para menos de 10 trabajadores; COPASST paritario para 10 o más trabajadores, Decreto 1072 de 2015 Art. 2.2.4.6.8 y Resolución 2013 de 1986).',
    periodYears: 2,
    periodStart,
    periodEnd,
    status: 'PENDIENTE_DEFINIR',
    vigiaProfile: null,
    vigiaActuations: [],
    election: {
      periodStart,
      periodEnd,
      convocationDate: new Date().toISOString().slice(0, 10),
      nominationStartDate: new Date().toISOString().slice(0, 10),
      nominationEndDate: '',
      candidatesPublicationDate: '',
      votingStartDate: '',
      votingEndDate: '',
      scrutinyDate: '',
      nominationsClosed: false,
      isVotingOpen: false,
      isClosed: false,
      totalEligibleVoters: 0,
      votesSubmitted: 0,
      blankVotes: 0,
      nullVotes: 0,
      voterAuditLog: [],
      candidates: [],
      resultsPublished: false,
      publicVotingUrlToken: token
    },
    members: [],
    meetings: [],
    commitments: [],
    findings: [],
    trainings: [],
    processHistory: [],
    documentNotes: {},
    documentCustomContent: {},
    documentSignatures: {},
    hybridDocuments: [],
    uploadedDocuments: []
  };
}
