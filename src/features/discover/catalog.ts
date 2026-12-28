export type Card = {
  id: string;
  title: string;
  year: string;
  summary: string;
  score?: string;
  poster?: string;
  landscape?: string;
  art?: number;
};
export const samples: Card[] = [
  [
    "movie:693134",
    "Dűne • Második rész",
    "2024",
    "Paul a fremenek között keres otthont, miközben Arrakis sorsáról kell döntenie.",
  ],
  [
    "tv:95396",
    "Különválás",
    "2022",
    "Egy vállalat dolgozói a liftben hagyják a munkahelyi emlékeiket. Egy nap a két világ összeér.",
  ],
  [
    "movie:157336",
    "Csillagok között",
    "2014",
    "Egy apa a Szaturnusz közelében nyíló féregjáraton túl keres új otthont az emberiségnek.",
  ],
  [
    "tv:100088",
    "The Last of Us",
    "2023",
    "Egy különös páros kel át a járvány után magára maradt Amerikán.",
  ],
  [
    "movie:335984",
    "Szárnyas fejvadász 2049",
    "2017",
    "Egy nyomozó egy eltűnt fejvadász nyomába ered a ködbe burkolózó Los Angelesben.",
  ],
  [
    "tv:70523",
    "Dark",
    "2017",
    "Egy eltűnt gyerek után kutatva négy család múltja fonódik össze egy német kisvárosban.",
  ],
  [
    "movie:129",
    "Chihiro Szellemországban",
    "2001",
    "Egy elhagyottnak tűnő vidámpark bejárata egy varázslatos fürdőházba vezet.",
  ],
  [
    "tv:119051",
    "Wednesday",
    "2022",
    "Wednesday egy bentlakásos iskolában családi titkok és rejtélyes támadások nyomába ered.",
  ],
  [
    "movie:329865",
    "Érkezés",
    "2016",
    "Egy nyelvésznek meg kell találnia a közös hangot a Földre érkező látogatókkal.",
  ],
  [
    "tv:66732",
    "Stranger Things",
    "2016",
    "Egy fiú eltűnése után barátai egy titkos labor és egy másik világ nyomára bukkannak.",
  ],
].map(([id, title, year, summary], art) => ({ id, title, year, summary, art }));
export const storageKey = "hc.discover.v1";
