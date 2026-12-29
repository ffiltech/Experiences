const demoTrips = [
  {
    id: "monopoli",
    title: "A passo lento, in Puglia",
    destination: "Monopoli",
    country: "Italia",
    start_date: "2026-09-04",
    end_date: "2026-09-12",
    cover: "coast",
    description:
      "Giornate senza fretta, vicoli bianchi e un tuffo dove il mare è più blu. Un itinerario dimostrativo ispirato a un viaggio a Monopoli.",
    entry_count: 5,
    is_owner: false,
    entries: [
      {
        id: 1,
        kind: "transport",
        title: "Si parte per la Puglia",
        detail: "Tieni qui orari, biglietti e dettagli del tuo spostamento.",
        day: "2026-09-04",
        time: "09:00",
        status: "confirmed",
      },
      {
        id: 2,
        kind: "stay",
        title: "Una casa nel centro storico",
        detail: "Check-in e una prima passeggiata tra i vicoli.",
        day: "2026-09-04",
        time: "15:00",
        status: "confirmed",
      },
      {
        id: 3,
        kind: "place",
        title: "Porto antico di Monopoli",
        detail:
          "Le barche azzurre, il profumo del mare. Il punto perfetto da cui cominciare.",
        day: "2026-09-04",
        time: "17:30",
        status: "planned",
      },
      {
        id: 4,
        kind: "place",
        title: "Cala Porta Vecchia",
        detail: "Una mattina in spiaggia, appena fuori dalle mura.",
        day: "2026-09-05",
        time: "09:30",
        status: "planned",
      },
      {
        id: 5,
        kind: "note",
        title: "Lascia spazio agli imprevisti belli",
        detail:
          "Un tavolino all’aperto, un tramonto, una strada presa per caso. Non tutto va pianificato.",
        day: "2026-09-05",
        time: "",
        status: "planned",
      },
    ],
    members: [],
  },
  {
    id: "rome",
    title: "Tutte le strade, Roma",
    destination: "Roma",
    country: "Italia",
    start_date: "2026-10-24",
    end_date: "2026-10-25",
    cover: "rome",
    description:
      "Un weekend tra storia, piazze e piccoli indirizzi da ricordare. Esempio dimostrativo.",
    entry_count: 3,
    is_owner: false,
    entries: [
      {
        id: 1,
        kind: "place",
        title: "Il Colosseo, di prima mattina",
        detail: "Aggiungi qui i dettagli della visita e della prenotazione.",
        day: "2026-10-24",
        time: "09:00",
        status: "planned",
      },
      {
        id: 2,
        kind: "place",
        title: "Una passeggiata a Trastevere",
        detail: "Vicoli, botteghe e una sosta a pranzo.",
        day: "2026-10-24",
        time: "13:00",
        status: "planned",
      },
      {
        id: 3,
        kind: "note",
        title: "La città a piedi",
        detail: "Scarpe comode e tempo per guardarsi intorno.",
        day: "2026-10-25",
        time: "",
        status: "planned",
      },
    ],
    members: [],
  },
  {
    id: "barcelona",
    title: "La luce di Barcellona",
    destination: "Barcellona",
    country: "Spagna",
    start_date: "2026-07-08",
    end_date: "2026-07-22",
    cover: "barcelona",
    description:
      "Architettura, mare e serate da allungare. Esempio dimostrativo ispirato a Barcellona Ramblas.",
    entry_count: 3,
    is_owner: false,
    entries: [
      {
        id: 1,
        kind: "place",
        title: "Il ritmo delle Ramblas",
        detail: "La prima passeggiata in città.",
        day: "2026-07-08",
        time: "17:00",
        status: "planned",
      },
      {
        id: 2,
        kind: "place",
        title: "Sagrada Família",
        detail: "Salva qui orario e riferimento della prenotazione.",
        day: "2026-07-09",
        time: "10:00",
        status: "planned",
      },
      {
        id: 3,
        kind: "place",
        title: "Un pomeriggio alla Barceloneta",
        detail: "Il mare, a due passi dalla città.",
        day: "2026-07-10",
        time: "16:00",
        status: "planned",
      },
    ],
    members: [],
  },
];
for (const t of demoTrips) {
  t.companions = [
    { name: "Anna", surname: "Rossi", gender: "Donna" },
    { name: "Luca", surname: "Bianchi", gender: "Uomo" },
    {
      type: "group",
      name: "Gruppo viaggiatori · esempio",
      surname: "",
      gender: "",
    },
  ];
}
demoTrips[0].entries[0].status = "planned";
demoTrips[0].entries[0].detail =
  "Orari programmati del treno. Gli orari effettivi non sono stati annotati.";
demoTrips[0].entries[0].metadata = {
  from_name: "Roma Termini",
  to_name: "Bari Centrale",
  segment_type: "train",
  carrier: "Trenitalia",
  service_id: "FR 8303",
  departure: "2026-09-04T09:00",
  arrival: "2026-09-04T13:10",
  from_lat: 41.901,
  from_lng: 12.501,
  to_lat: 41.117,
  to_lng: 16.869,
};
demoTrips[0].entries[2].metadata = {
  address: "Porto antico",
  city: "Monopoli",
  country: "Italia",
  lat: 40.953,
  lng: 17.304,
};
demoTrips[0].entries[3].metadata = {
  address: "Cala Porta Vecchia",
  city: "Monopoli",
  lat: 40.949,
  lng: 17.305,
};
demoTrips[0].entries[4].metadata = { after_entry_id: "3" };
demoTrips[1].entries[0].metadata = {
  category: "Monumento",
  address: "Piazza del Colosseo",
  city: "Roma",
  lat: 41.8902,
  lng: 12.4922,
};
demoTrips[1].entries[1].metadata = {
  category: "Quartiere",
  city: "Roma",
  lat: 41.889,
  lng: 12.47,
};
demoTrips[2].entries[0].metadata = {
  city: "Barcellona",
  lat: 41.38,
  lng: 2.173,
};
demoTrips[2].entries[1].metadata = {
  category: "Monumento",
  lat: 41.4036,
  lng: 2.1744,
};
demoTrips[2].entries.unshift({
  id: "demo-outbound",
  kind: "transport",
  title: "Roma → Barcellona",
  detail: "Volo dimostrativo.",
  day: "2026-07-08",
  time: "09:00",
  status: "completed",
  metadata: {
    segment_type: "flight",
    carrier: "Compagnia esempio",
    service_id: "AB123",
    from_name: "Aeroporto di Roma Fiumicino (FCO)",
    to_name: "Aeroporto di Barcellona (BCN)",
    from_lat: 41.8034632,
    from_lng: 12.2519211,
    to_lat: 41.2983405,
    to_lng: 2.0800095,
    departure: "2026-07-08T09:00",
    arrival: "2026-07-08T10:50",
    delay_minutes: 10,
    delay_arrival_minutes: -5,
    actual_departure: "2026-07-08T09:10",
    actual_arrival: "2026-07-08T10:45",
  },
});
demoTrips[2].entries.push({
  id: "demo-return",
  kind: "transport",
  title: "Barcellona → Roma",
  detail: "Volo dimostrativo di rientro.",
  day: "2026-07-22",
  time: "11:40",
  status: "completed",
  metadata: {
    segment_type: "flight",
    carrier: "Compagnia esempio",
    service_id: "AB124",
    from_name: "Aeroporto di Barcellona (BCN)",
    to_name: "Aeroporto di Roma Fiumicino (FCO)",
    from_lat: 41.2983405,
    from_lng: 2.0800095,
    to_lat: 41.8034632,
    to_lng: 12.2519211,
    departure: "2026-07-22T11:40",
    arrival: "2026-07-22T13:30",
    delay_minutes: 0,
    delay_arrival_minutes: 0,
    actual_departure: "2026-07-22T11:40",
    actual_arrival: "2026-07-22T13:30",
  },
});
demoTrips[2].entries.push({
  id: "demo-tip",
  kind: "note",
  title: "Consiglio",
  detail: "Tieni a portata di mano documento e carta d’imbarco.",
  metadata: { note_type: "tip", after_entry_id: "demo-outbound" },
});
demoTrips.push({
  id: "next-escape",
  title: "Il prossimo orizzonte",
  destination: "Dolomiti",
  country: "Italia",
  start_date: "",
  end_date: "",
  cover: "mountain",
  description:
    "Un’idea da costruire, un luogo da esplorare. Scegli le date quando sei pronto.",
  entry_count: 1,
  is_owner: false,
  entries: [
    {
      id: "idea-1",
      kind: "place",
      title: "Un sentiero tra le montagne",
      detail: "Prima idea per il prossimo viaggio.",
      status: "planned",
      metadata: {},
    },
  ],
  members: [],
  companions: [],
});
const nextYear = Number(today().slice(0, 4)) + 1;
demoTrips.push({
  id: "next-summer",
  title: "Una nuova estate in Puglia",
  destination: "Monopoli",
  country: "Italia",
  start_date: nextYear + "-09-04",
  end_date: nextYear + "-09-12",
  cover: "coast",
  description:
    "Esempio di viaggio in programma: gli orari effettivi saranno aggiunti dopo lo spostamento.",
  entry_count: 1,
  is_owner: false,
  entries: [
    {
      id: "future-train",
      kind: "transport",
      title: "Roma → Bari",
      day: nextYear + "-09-04",
      time: "09:00",
      status: "planned",
      metadata: {
        ...demoTrips[0].entries[0].metadata,
        departure: nextYear + "-09-04T09:00",
        arrival: nextYear + "-09-04T13:10",
      },
    },
  ],
  members: [],
  companions: [],
});
for (const trip of demoTrips) trip.entry_count = trip.entries.length;
