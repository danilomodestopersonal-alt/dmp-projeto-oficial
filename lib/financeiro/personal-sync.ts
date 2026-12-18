// Private historical migration plan. Client code imports only the parameterized core.
import {reconcilePersonalFinance as reconcile,type SeptemberMigrationPlan} from "./personal-sync-core";
export {preparePersonalRenewalForNextMonth,normalizePersonalName,type PersonalFinanceAudit} from "./personal-sync-core";
export const SEPTEMBER_MIGRATION_PLANS: SeptemberMigrationPlan[] = [
  {
    legacyName: "Léo e Cida",
    expectedAmount: 980,
    shares: [
      { studentId: "leonardo-scauri", amount: 490 },
      { studentId: "cida-scauri", amount: 490 },
    ],
    split: true,
  },
  {
    legacyName: "João e Bruna",
    expectedAmount: 2000,
    shares: [
      { studentId: "joao-antonio-beltrame-filho", amount: 850 },
      { studentId: "bruna-sickler", amount: 850 },
      { studentId: "benicio-beltrame", amount: 300 },
    ],
    split: true,
  },
  {
    legacyName: "Ruy",
    expectedAmount: 500,
    shares: [{ studentId: "ruy-cesar-silva", amount: 500 }],
    split: false,
  },
  {
    legacyName: "Pedro",
    expectedAmount: 950,
    shares: [{ studentId: "pedro-eroles", amount: 950 }],
    split: false,
  },
  {
    legacyName: "Poeira",
    expectedAmount: 600,
    shares: [{ studentId: "poeira", amount: 600 }],
    split: false,
  },
  {
    legacyName: "Janaina",
    expectedAmount: 600,
    shares: [{ studentId: "janaina-macari", amount: 600 }],
    split: false,
  },
  {
    legacyName: "Juste e Sueli",
    expectedAmount: 900,
    shares: [
      { studentId: "antonio-juste", amount: 300 },
      { studentId: "sueli-juste", amount: 600 },
    ],
    split: true,
  },
  {
    legacyName: "Eduardo",
    expectedAmount: 1200,
    shares: [{ studentId: "eduardo-e-cristiane", amount: 1200 }],
    split: false,
  },
  {
    legacyName: "Luciana",
    expectedAmount: 600,
    shares: [{ studentId: "luciana-grespi", amount: 600 }],
    split: false,
  },
  {
    legacyName: "Juliana",
    expectedAmount: 920,
    shares: [{ studentId: "juliana-revelk", amount: 920 }],
    split: false,
  },
  {
    legacyName: "Juliano Pallone",
    expectedAmount: 1025,
    shares: [
      { studentId: "juliano-pallone", amount: 650 },
      { studentId: "jussara-pallone", amount: 375 },
    ],
    split: true,
  },
  {
    legacyName: "Diego",
    expectedAmount: 600,
    shares: [{ studentId: "diego-tavares", amount: 600 }],
    split: false,
  },
  {
    legacyName: "Rafael e Sylvia",
    expectedAmount: 1280,
    shares: [
      { studentId: "rafael-carminatti", amount: 640 },
      { studentId: "sylvia-cardoso", amount: 640 },
    ],
    split: true,
  },
  {
    legacyName: "Alexandre",
    expectedAmount: 350,
    shares: [{ studentId: "alexandre", amount: 350 }],
    split: false,
  },
  {
    legacyName: "Gra",
    expectedAmount: 950,
    shares: [{ studentId: "graciele-freitas", amount: 950 }],
    split: false,
  },
  {
    legacyName: "Drago",
    expectedAmount: 600,
    shares: [{ studentId: "alessandro-drago", amount: 600 }],
    split: false,
  },
  {
    legacyName: "Rogério",
    expectedAmount: 640,
    shares: [{ studentId: "rogerio-novelli", amount: 640 }],
    split: false,
  },
  {
    legacyName: "Annetta",
    expectedAmount: 450,
    shares: [{ studentId: "gabriel-annetta", amount: 450 }],
    split: false,
  },
];

export function reconcilePersonalFinance(...args:Parameters<typeof reconcile>){
  return reconcile(args[0],args[1],args[2],args[3]??SEPTEMBER_MIGRATION_PLANS);
}
