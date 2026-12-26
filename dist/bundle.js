(() => {
  var __defProp = Object.defineProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // vendor/phaser-global-shim.js
  var phaser_global_shim_default = globalThis.Phaser;

  // vendor/pillowfort/platform.ts
  var HOST_STORAGE_TIMEOUT_MS = 2e3;
  var timedOutStorages = /* @__PURE__ */ new WeakSet();
  function getPillowfort() {
    return globalThis.pillowfort;
  }
  function callHostStorage(storage, fn) {
    if (timedOutStorages.has(storage)) {
      return Promise.reject(new Error("Host storage timed out"));
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        timedOutStorages.add(storage);
        console.warn(
          "[web-kit] host storage timed out; falling back to localStorage for this session."
        );
        reject(new Error("Host storage timed out"));
      }, HOST_STORAGE_TIMEOUT_MS);
      Promise.resolve().then(fn).then(
        (value) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve(value);
          }
        },
        (err) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            reject(err);
          }
        }
      );
    });
  }
  function readLocalStorage(key, defaultValue) {
    try {
      const raw = globalThis.localStorage?.getItem(key);
      if (raw === null || raw === void 0) return defaultValue;
      return JSON.parse(raw);
    } catch {
      return defaultValue;
    }
  }
  function writeLocalStorage(key, value) {
    try {
      if (value === void 0) {
        globalThis.localStorage?.removeItem(key);
        return;
      }
      const serialized = JSON.stringify(value);
      if (serialized !== void 0) {
        globalThis.localStorage?.setItem(key, serialized);
      }
    } catch {
    }
  }
  async function loadState(key, defaultValue) {
    const storage = getPillowfort()?.storage;
    if (storage?.get) {
      try {
        const value = await callHostStorage(
          storage,
          () => storage.get(key, defaultValue)
        );
        return value === null || value === void 0 ? defaultValue : value;
      } catch {
      }
    }
    return readLocalStorage(key, defaultValue);
  }
  async function saveState(key, value) {
    const storage = getPillowfort()?.storage;
    if (storage?.set) {
      try {
        return await callHostStorage(storage, () => storage.set(key, value));
      } catch {
      }
    }
    writeLocalStorage(key, value);
    return value;
  }
  function setTouchControls(controls) {
    try {
      globalThis.pillowfort?.gamepad?.setControls(controls);
    } catch {
    }
  }

  // src/types.ts
  var TRACKS = [
    {
      id: "pradera",
      name: "Parque Tangamanga",
      shortName: "PARQUE TANGAMANGA",
      subtitle: "Circuito clásico entre prados, árboles y curvas amplias",
      theme: "meadow",
      skyKey: "sky_horizon"
    },
    {
      id: "slp_angeles",
      name: "Circuito García Diego (SLP)",
      shortName: "CIRCUITO GARCÍA DIEGO",
      subtitle: "García Diego 130 • Tequisquiapan, San Luis Potosí",
      theme: "urban_slp",
      skyKey: "sky_slp_horizon"
    },
    {
      id: "arcoiris",
      name: "Autopista Arcoíris",
      shortName: "AUTOPISTA ARCOÍRIS",
      subtitle: "¡Desafío extremo! Saltos espaciales, aceleradores, curvas sin baranda y barreras estelares",
      theme: "cosmic_arcoiris",
      skyKey: "sky_arcoiris_horizon"
    },
    {
      id: "constanzo",
      name: "Fábrica Constanzo",
      shortName: "FÁBRICA CONSTANZO",
      subtitle: "Ríos de chocolate fundido, calderas de cobre y pistas de cacao",
      theme: "chocolate_constanzo",
      skyKey: "sky_constanzo_horizon"
    },
    {
      id: "tienda_constanzo",
      name: "Tienda Constanzo",
      shortName: "TIENDA CONSTANZO",
      subtitle: "Circuito interior entre vitrinas de dulces, fuente de chocolate y charcos de cacao",
      theme: "tienda_constanzo",
      skyKey: "sky_tienda_constanzo_horizon"
    },
    {
      id: "fierreros",
      name: "Los Fierreros",
      shortName: "LOS FIERREROS",
      subtitle: "Tianguis de SLP entre vías del tren, puestos de libros y papel picado",
      theme: "tianguis_fierreros",
      skyKey: "sky_fierreros_horizon"
    }
  ];
  var CUPS = [
    {
      id: "willy_yoli",
      name: "COPA WILLY Y YOLI",
      subtitle: "Parque Tangamanga • Circuito García Diego • Los Fierreros",
      tracks: ["pradera", "slp_angeles", "fierreros"],
      accentColor: "#facc15"
    },
    {
      id: "constanzo",
      name: "COPA CONSTANZO",
      subtitle: "Fábrica Constanzo • Tienda Constanzo • Parque Tangamanga",
      tracks: ["constanzo", "tienda_constanzo", "pradera"],
      accentColor: "#f97316"
    },
    {
      id: "polvo_cosmico",
      name: "POLVO CÓSMICO",
      subtitle: "Los Fierreros • Tienda Constanzo • Autopista Arcoíris (2x)",
      tracks: ["fierreros", "tienda_constanzo", "arcoiris"],
      unlockable: true,
      accentColor: "#c084fc"
    }
  ];
  var STANDARD_CUP_IDS = CUPS.filter((c) => !c.unlockable).map((c) => c.id);
  var STORAGE_CUP_PROGRESS_KEY = "rangel_kart_cup_progress";
  function wrapAngleRad(a) {
    let r = a;
    while (r > Math.PI) r -= Math.PI * 2;
    while (r < -Math.PI) r += Math.PI * 2;
    return r;
  }
  function resolveKartPerspective(angles, relativeAngleRad) {
    const a = wrapAngleRad(relativeAngleRad);
    const absA = Math.abs(a);
    const flipLeft = a < 0;
    const step = Math.PI / 8;
    if (absA < step) {
      return { textureKey: angles.backKey, imagePath: angles.backPath, flipX: false, sector: 0 };
    }
    if (absA < step * 3) {
      return {
        textureKey: angles.back34Key,
        imagePath: angles.back34Path,
        flipX: flipLeft,
        sector: flipLeft ? 7 : 1
      };
    }
    if (absA < step * 5) {
      return {
        textureKey: angles.sideKey,
        imagePath: angles.sidePath,
        flipX: flipLeft,
        sector: flipLeft ? 6 : 2
      };
    }
    if (absA < step * 7) {
      return {
        textureKey: angles.front34Key,
        imagePath: angles.front34Path,
        flipX: flipLeft,
        sector: flipLeft ? 5 : 3
      };
    }
    return { textureKey: angles.frontKey, imagePath: angles.frontPath, flipX: false, sector: 4 };
  }
  function getRacerOutfit(racer, outfitIndex = 0) {
    if (racer.outfits && racer.outfits.length > 0) {
      const len = racer.outfits.length;
      const safeIdx = (outfitIndex % len + len) % len;
      return racer.outfits[safeIdx];
    }
    return {
      iconPath: racer.iconPath,
      angles: racer.angles
    };
  }
  var RACERS = [
    {
      id: "jorge",
      name: "Jorge",
      tag: "Dúo Fiel",
      iconPath: "assets/sprites/icon_jorge.png",
      angles: {
        backKey: "kart_jorge_back",
        backPath: "assets/sprites/kart_jorge_back.png",
        back34Key: "kart_jorge_back34",
        back34Path: "assets/sprites/kart_jorge_back34.png",
        sideKey: "kart_jorge_side_right",
        sidePath: "assets/sprites/kart_jorge_side_right.png",
        front34Key: "kart_jorge_side",
        front34Path: "assets/sprites/kart_jorge_side.png",
        frontKey: "kart_jorge_front",
        frontPath: "assets/sprites/kart_jorge_front.png"
      },
      outfits: [
        {
          id: "classic",
          label: "Jorge Clásico",
          iconPath: "assets/sprites/icon_jorge.png",
          angles: {
            backKey: "kart_jorge_back",
            backPath: "assets/sprites/kart_jorge_back.png",
            back34Key: "kart_jorge_back34",
            back34Path: "assets/sprites/kart_jorge_back34.png",
            sideKey: "kart_jorge_side_right",
            sidePath: "assets/sprites/kart_jorge_side_right.png",
            front34Key: "kart_jorge_side",
            front34Path: "assets/sprites/kart_jorge_side.png",
            frontKey: "kart_jorge_front",
            frontPath: "assets/sprites/kart_jorge_front.png"
          }
        },
        {
          id: "jorge_kid",
          label: "Jorge Kid",
          iconPath: "assets/sprites/icon_jorge_kid.png",
          angles: {
            backKey: "kart_jorge_kid_back",
            backPath: "assets/sprites/kart_jorge_kid_back.png",
            back34Key: "kart_jorge_kid_back34",
            back34Path: "assets/sprites/kart_jorge_kid_back34.png",
            sideKey: "kart_jorge_kid_side",
            sidePath: "assets/sprites/kart_jorge_kid_side.png",
            front34Key: "kart_jorge_kid_front34",
            front34Path: "assets/sprites/kart_jorge_kid_front34.png",
            frontKey: "kart_jorge_kid_front",
            frontPath: "assets/sprites/kart_jorge_kid_front.png"
          }
        }
      ],
      colorHex: 959977,
      cssColor: "#0ea5e9",
      topSpeed: 424,
      accel: 348,
      turnRate: 3.02,
      statSpeed: 4,
      statAccel: 4,
      statHandling: 4
    },
    {
      id: "andres",
      name: "Andres",
      tag: "Arquitecto",
      iconPath: "assets/sprites/icon_andres.png",
      angles: {
        backKey: "kart_andres_back",
        backPath: "assets/sprites/kart_andres_back.png",
        back34Key: "kart_andres_back34",
        back34Path: "assets/sprites/kart_andres_back34.png",
        sideKey: "kart_andres_side",
        sidePath: "assets/sprites/kart_andres_side.png",
        front34Key: "kart_andres_front34",
        front34Path: "assets/sprites/kart_andres_front34.png",
        frontKey: "kart_andres_front",
        frontPath: "assets/sprites/kart_andres_front.png"
      },
      colorHex: 16096779,
      cssColor: "#f59e0b",
      topSpeed: 428,
      accel: 344,
      turnRate: 3.06,
      statSpeed: 5,
      statAccel: 4,
      statHandling: 4
    },
    {
      id: "luis",
      name: "Luis",
      tag: "Elegante",
      iconPath: "assets/sprites/icon_luis.png",
      angles: {
        backKey: "kart_luis_back",
        backPath: "assets/sprites/kart_luis_back.png",
        back34Key: "kart_luis_back34",
        back34Path: "assets/sprites/kart_luis_back34.png",
        sideKey: "kart_luis_side",
        sidePath: "assets/sprites/kart_luis_side.png",
        front34Key: "kart_luis_front34",
        front34Path: "assets/sprites/kart_luis_front34.png",
        frontKey: "kart_luis_front",
        frontPath: "assets/sprites/kart_luis_front.png"
      },
      colorHex: 14753096,
      cssColor: "#e11d48",
      topSpeed: 426,
      accel: 346,
      turnRate: 3.04,
      statSpeed: 4,
      statAccel: 4,
      statHandling: 4
    },
    {
      id: "yoli",
      name: "Yoli",
      tag: "Campeona",
      iconPath: "assets/sprites/icon_yoli.png",
      angles: {
        backKey: "kart_yoli_back",
        backPath: "assets/sprites/kart_yoli_back.png",
        back34Key: "kart_yoli_back34",
        back34Path: "assets/sprites/kart_yoli_back34.png",
        sideKey: "kart_yoli_side",
        sidePath: "assets/sprites/kart_yoli_side.png",
        front34Key: "kart_yoli_front34",
        front34Path: "assets/sprites/kart_yoli_front34.png",
        frontKey: "kart_yoli_front",
        frontPath: "assets/sprites/kart_yoli_front.png"
      },
      colorHex: 15381256,
      cssColor: "#eab308",
      topSpeed: 427,
      accel: 352,
      turnRate: 3.1,
      statSpeed: 4,
      statAccel: 5,
      statHandling: 5
    },
    {
      id: "dani",
      name: "Dani",
      tag: "Bufona",
      iconPath: "assets/sprites/icon_dani.png",
      angles: {
        backKey: "kart_dani_back",
        backPath: "assets/sprites/kart_dani_back.png",
        back34Key: "kart_dani_back34",
        back34Path: "assets/sprites/kart_dani_back34.png",
        sideKey: "kart_dani_side",
        sidePath: "assets/sprites/kart_dani_side.png",
        front34Key: "kart_dani_front34",
        front34Path: "assets/sprites/kart_dani_front34.png",
        frontKey: "kart_dani_front",
        frontPath: "assets/sprites/kart_dani_front.png"
      },
      colorHex: 14427686,
      cssColor: "#dc2626",
      topSpeed: 423,
      accel: 358,
      turnRate: 3.14,
      statSpeed: 4,
      statAccel: 5,
      statHandling: 5
    },
    {
      id: "lari",
      name: "Lari",
      tag: "Capitana",
      iconPath: "assets/sprites/icon_lari.png",
      angles: {
        backKey: "kart_lari_back",
        backPath: "assets/sprites/kart_lari_back.png",
        back34Key: "kart_lari_back34",
        back34Path: "assets/sprites/kart_lari_back34.png",
        sideKey: "kart_lari_side",
        sidePath: "assets/sprites/kart_lari_side.png",
        front34Key: "kart_lari_front34",
        front34Path: "assets/sprites/kart_lari_front34.png",
        frontKey: "kart_lari_front",
        frontPath: "assets/sprites/kart_lari_front.png"
      },
      colorHex: 1096065,
      cssColor: "#10b981",
      topSpeed: 426,
      accel: 350,
      turnRate: 3.12,
      statSpeed: 4,
      statAccel: 4,
      statHandling: 5
    },
    {
      id: "daniel",
      name: "Daniel",
      tag: "Portero",
      iconPath: "assets/sprites/icon_daniel.png",
      angles: {
        backKey: "kart_daniel_back",
        backPath: "assets/sprites/kart_daniel_back.png",
        back34Key: "kart_daniel_back34",
        back34Path: "assets/sprites/kart_daniel_back34.png",
        sideKey: "kart_daniel_side",
        sidePath: "assets/sprites/kart_daniel_side.png",
        front34Key: "kart_daniel_front34",
        front34Path: "assets/sprites/kart_daniel_front34.png",
        frontKey: "kart_daniel_front",
        frontPath: "assets/sprites/kart_daniel_front.png"
      },
      colorHex: 440020,
      cssColor: "#06b6d4",
      topSpeed: 430,
      accel: 342,
      turnRate: 3.04,
      statSpeed: 5,
      statAccel: 4,
      statHandling: 4
    },
    {
      id: "papel",
      name: "???",
      tag: "Papel",
      iconPath: "assets/sprites/icon_papel.png",
      angles: {
        backKey: "kart_papel_back",
        backPath: "assets/sprites/kart_papel_back.png",
        back34Key: "kart_papel_back34",
        back34Path: "assets/sprites/kart_papel_back34.png",
        sideKey: "kart_papel_side",
        sidePath: "assets/sprites/kart_papel_side.png",
        front34Key: "kart_papel_front34",
        front34Path: "assets/sprites/kart_papel_front34.png",
        frontKey: "kart_papel_front",
        frontPath: "assets/sprites/kart_papel_front.png"
      },
      colorHex: 16478597,
      cssColor: "#fb7185",
      topSpeed: 421,
      accel: 362,
      turnRate: 3.16,
      statSpeed: 3,
      statAccel: 5,
      statHandling: 5
    },
    {
      id: "sofi",
      name: "Sofi",
      tag: "Maga",
      iconPath: "assets/sprites/icon_sofi.png",
      angles: {
        backKey: "kart_sofi_back",
        backPath: "assets/sprites/kart_sofi_back.png",
        back34Key: "kart_sofi_back34",
        back34Path: "assets/sprites/kart_sofi_back34.png",
        sideKey: "kart_sofi_side",
        sidePath: "assets/sprites/kart_sofi_side.png",
        front34Key: "kart_sofi_front34",
        front34Path: "assets/sprites/kart_sofi_front34.png",
        frontKey: "kart_sofi_front",
        frontPath: "assets/sprites/kart_sofi_front.png"
      },
      colorHex: 6333946,
      cssColor: "#60a5fa",
      topSpeed: 428,
      accel: 349,
      turnRate: 3.08,
      statSpeed: 4,
      statAccel: 4,
      statHandling: 4
    },
    {
      id: "luis_moto",
      name: "Luis",
      tag: "Motociclista",
      vehicleType: "motorcycle",
      iconPath: "assets/sprites/icon_luis_moto_biker.png",
      angles: {
        backKey: "moto_luis_biker_back",
        backPath: "assets/sprites/moto_luis_biker_back.png",
        back34Key: "moto_luis_biker_back34",
        back34Path: "assets/sprites/moto_luis_biker_back34.png",
        sideKey: "moto_luis_biker_side",
        sidePath: "assets/sprites/moto_luis_biker_side.png",
        front34Key: "moto_luis_biker_front34",
        front34Path: "assets/sprites/moto_luis_biker_front34.png",
        frontKey: "moto_luis_biker_front",
        frontPath: "assets/sprites/moto_luis_biker_front.png"
      },
      outfits: [
        {
          id: "biker",
          label: "Chaleco Biker",
          iconPath: "assets/sprites/icon_luis_moto_biker.png",
          angles: {
            backKey: "moto_luis_biker_back",
            backPath: "assets/sprites/moto_luis_biker_back.png",
            back34Key: "moto_luis_biker_back34",
            back34Path: "assets/sprites/moto_luis_biker_back34.png",
            sideKey: "moto_luis_biker_side",
            sidePath: "assets/sprites/moto_luis_biker_side.png",
            front34Key: "moto_luis_biker_front34",
            front34Path: "assets/sprites/moto_luis_biker_front34.png",
            frontKey: "moto_luis_biker_front",
            frontPath: "assets/sprites/moto_luis_biker_front.png"
          }
        },
        {
          id: "casual",
          label: "Chaqueta Casual",
          iconPath: "assets/sprites/icon_luis_moto_casual.png",
          angles: {
            backKey: "moto_luis_casual_back",
            backPath: "assets/sprites/moto_luis_casual_back.png",
            back34Key: "moto_luis_casual_back34",
            back34Path: "assets/sprites/moto_luis_casual_back34.png",
            sideKey: "moto_luis_casual_side",
            sidePath: "assets/sprites/moto_luis_casual_side.png",
            front34Key: "moto_luis_casual_front34",
            front34Path: "assets/sprites/moto_luis_casual_front34.png",
            frontKey: "moto_luis_casual_front",
            frontPath: "assets/sprites/moto_luis_casual_front.png"
          }
        }
      ],
      colorHex: 16347926,
      cssColor: "#f97316",
      topSpeed: 432,
      accel: 354,
      turnRate: 3.12,
      statSpeed: 5,
      statAccel: 4,
      statHandling: 5
    },
    {
      id: "willy",
      name: "Willy",
      tag: "Clásico #11",
      iconPath: "assets/sprites/icon_willy.png",
      angles: {
        backKey: "kart_willy_back",
        backPath: "assets/sprites/kart_willy_back.png",
        back34Key: "kart_willy_back34",
        back34Path: "assets/sprites/kart_willy_back34.png",
        sideKey: "kart_willy_side",
        sidePath: "assets/sprites/kart_willy_side.png",
        front34Key: "kart_willy_front34",
        front34Path: "assets/sprites/kart_willy_front34.png",
        frontKey: "kart_willy_front",
        frontPath: "assets/sprites/kart_willy_front.png"
      },
      outfits: [
        {
          id: "classic",
          label: "Traje Clásico",
          iconPath: "assets/sprites/icon_willy.png",
          angles: {
            backKey: "kart_willy_back",
            backPath: "assets/sprites/kart_willy_back.png",
            back34Key: "kart_willy_back34",
            back34Path: "assets/sprites/kart_willy_back34.png",
            sideKey: "kart_willy_side",
            sidePath: "assets/sprites/kart_willy_side.png",
            front34Key: "kart_willy_front34",
            front34Path: "assets/sprites/kart_willy_front34.png",
            frontKey: "kart_willy_front",
            frontPath: "assets/sprites/kart_willy_front.png"
          }
        },
        {
          id: "jersey",
          label: "Jersey Verde",
          iconPath: "assets/sprites/icon_willy_jersey.png",
          angles: {
            backKey: "kart_willy_jersey_back",
            backPath: "assets/sprites/kart_willy_jersey_back.png",
            back34Key: "kart_willy_jersey_back34",
            back34Path: "assets/sprites/kart_willy_jersey_back34.png",
            sideKey: "kart_willy_jersey_side",
            sidePath: "assets/sprites/kart_willy_jersey_side.png",
            front34Key: "kart_willy_jersey_front34",
            front34Path: "assets/sprites/kart_willy_jersey_front34.png",
            frontKey: "kart_willy_jersey_front",
            frontPath: "assets/sprites/kart_willy_jersey_front.png"
          }
        }
      ],
      colorHex: 9741240,
      cssColor: "#94a3b8",
      topSpeed: 427,
      accel: 348,
      turnRate: 3.06,
      statSpeed: 4,
      statAccel: 4,
      statHandling: 4
    },
    {
      id: "aurora",
      name: "Aurora",
      tag: "Estrella #5",
      iconPath: "assets/sprites/icon_aurora.png",
      angles: {
        backKey: "kart_aurora_back",
        backPath: "assets/sprites/kart_aurora_back.png",
        back34Key: "kart_aurora_back34",
        back34Path: "assets/sprites/kart_aurora_back34.png",
        sideKey: "kart_aurora_side",
        sidePath: "assets/sprites/kart_aurora_side.png",
        front34Key: "kart_aurora_front34",
        front34Path: "assets/sprites/kart_aurora_front34.png",
        frontKey: "kart_aurora_front",
        frontPath: "assets/sprites/kart_aurora_front.png"
      },
      colorHex: 16020150,
      cssColor: "#f472b6",
      topSpeed: 422,
      accel: 360,
      turnRate: 3.16,
      statSpeed: 4,
      statAccel: 5,
      statHandling: 5
    },
    {
      id: "erika",
      name: "Erika",
      tag: "Estrella",
      iconPath: "assets/sprites/icon_erika.png",
      angles: {
        backKey: "kart_erika_back",
        backPath: "assets/sprites/kart_erika_back.png",
        back34Key: "kart_erika_back34",
        back34Path: "assets/sprites/kart_erika_back34.png",
        sideKey: "kart_erika_side",
        sidePath: "assets/sprites/kart_erika_side.png",
        front34Key: "kart_erika_front34",
        front34Path: "assets/sprites/kart_erika_front34.png",
        frontKey: "kart_erika_front",
        frontPath: "assets/sprites/kart_erika_front.png"
      },
      colorHex: 15680580,
      cssColor: "#ef4444",
      topSpeed: 429,
      accel: 354,
      turnRate: 3.12,
      statSpeed: 5,
      statAccel: 4,
      statHandling: 5
    },
    {
      id: "saide",
      name: "Saide",
      tag: "Turbo #27",
      iconPath: "assets/sprites/icon_saide.png",
      angles: {
        backKey: "kart_saide_back",
        backPath: "assets/sprites/kart_saide_back.png",
        back34Key: "kart_saide_back34",
        back34Path: "assets/sprites/kart_saide_back34.png",
        sideKey: "kart_saide_side",
        sidePath: "assets/sprites/kart_saide_side.png",
        front34Key: "kart_saide_front34",
        front34Path: "assets/sprites/kart_saide_front34.png",
        frontKey: "kart_saide_front",
        frontPath: "assets/sprites/kart_saide_front.png"
      },
      colorHex: 2278750,
      cssColor: "#22c55e",
      topSpeed: 430,
      accel: 356,
      turnRate: 3.14,
      statSpeed: 5,
      statAccel: 4,
      statHandling: 5
    },
    {
      id: "tio_leto",
      name: "Tío Leto",
      tag: "Clásico #1",
      iconPath: "assets/sprites/icon_tio_leto.png",
      angles: {
        backKey: "kart_tio_leto_back",
        backPath: "assets/sprites/kart_tio_leto_back.png",
        back34Key: "kart_tio_leto_back34",
        back34Path: "assets/sprites/kart_tio_leto_back34.png",
        sideKey: "kart_tio_leto_side",
        sidePath: "assets/sprites/kart_tio_leto_side.png",
        front34Key: "kart_tio_leto_front34",
        front34Path: "assets/sprites/kart_tio_leto_front34.png",
        frontKey: "kart_tio_leto_front",
        frontPath: "assets/sprites/kart_tio_leto_front.png"
      },
      colorHex: 14251782,
      cssColor: "#d97706",
      topSpeed: 431,
      accel: 342,
      turnRate: 3.02,
      statSpeed: 5,
      statAccel: 3,
      statHandling: 4
    },
    {
      id: "mario",
      name: "Mario",
      tag: "Turbo Estelar",
      iconPath: "assets/sprites/icon_mario.png",
      angles: {
        backKey: "kart_mario_back",
        backPath: "assets/sprites/kart_mario_back.png",
        back34Key: "kart_mario_back34",
        back34Path: "assets/sprites/kart_mario_back34.png",
        sideKey: "kart_mario_side",
        sidePath: "assets/sprites/kart_mario_side.png",
        front34Key: "kart_mario_front34",
        front34Path: "assets/sprites/kart_mario_front34.png",
        frontKey: "kart_mario_front",
        frontPath: "assets/sprites/kart_mario_front.png"
      },
      colorHex: 14427686,
      cssColor: "#dc2626",
      topSpeed: 430,
      accel: 352,
      turnRate: 3.1,
      statSpeed: 5,
      statAccel: 4,
      statHandling: 4
    },
    {
      id: "willy_15",
      name: "Willy #15",
      tag: "Vocho #15",
      iconPath: "assets/sprites/icon_willy_15.png",
      angles: {
        backKey: "kart_willy_15_back",
        backPath: "assets/sprites/kart_willy_15_back.png",
        back34Key: "kart_willy_15_back34",
        back34Path: "assets/sprites/kart_willy_15_back34.png",
        sideKey: "kart_willy_15_side",
        sidePath: "assets/sprites/kart_willy_15_side.png",
        front34Key: "kart_willy_15_front34",
        front34Path: "assets/sprites/kart_willy_15_front34.png",
        frontKey: "kart_willy_15_front",
        frontPath: "assets/sprites/kart_willy_15_front.png"
      },
      colorHex: 16436245,
      cssColor: "#facc15",
      topSpeed: 430,
      accel: 352,
      turnRate: 3.1,
      statSpeed: 5,
      statAccel: 4,
      statHandling: 4
    },
    {
      id: "mau_kid",
      name: "Mau kid",
      tag: "Estrella #1",
      iconPath: "assets/sprites/icon_mau_kid.png",
      angles: {
        backKey: "kart_mau_kid_back",
        backPath: "assets/sprites/kart_mau_kid_back.png",
        back34Key: "kart_mau_kid_back34",
        back34Path: "assets/sprites/kart_mau_kid_back34.png",
        sideKey: "kart_mau_kid_side",
        sidePath: "assets/sprites/kart_mau_kid_side.png",
        front34Key: "kart_mau_kid_front34",
        front34Path: "assets/sprites/kart_mau_kid_front34.png",
        frontKey: "kart_mau_kid_front",
        frontPath: "assets/sprites/kart_mau_kid_front.png"
      },
      colorHex: 1920728,
      cssColor: "#1d4ed8",
      topSpeed: 430,
      accel: 356,
      turnRate: 3.14,
      statSpeed: 5,
      statAccel: 5,
      statHandling: 4
    },
    {
      id: "gina",
      name: "Gina",
      tag: "Pastel #1",
      iconPath: "assets/sprites/icon_gina.png",
      angles: {
        backKey: "kart_gina_back",
        backPath: "assets/sprites/kart_gina_back.png",
        back34Key: "kart_gina_back34",
        back34Path: "assets/sprites/kart_gina_back34.png",
        sideKey: "kart_gina_side",
        sidePath: "assets/sprites/kart_gina_side.png",
        front34Key: "kart_gina_front34",
        front34Path: "assets/sprites/kart_gina_front34.png",
        frontKey: "kart_gina_front",
        frontPath: "assets/sprites/kart_gina_front.png"
      },
      colorHex: 15485081,
      cssColor: "#ec4899",
      topSpeed: 430,
      accel: 356,
      turnRate: 3.14,
      statSpeed: 5,
      statAccel: 5,
      statHandling: 4
    },
    {
      id: "dante",
      name: "Dante",
      tag: "Moto Clásica",
      vehicleType: "motorcycle",
      iconPath: "assets/sprites/icon_dante.png",
      angles: {
        backKey: "moto_dante_back",
        backPath: "assets/sprites/moto_dante_back.png",
        back34Key: "moto_dante_back34",
        back34Path: "assets/sprites/moto_dante_back34.png",
        sideKey: "moto_dante_side",
        sidePath: "assets/sprites/moto_dante_side.png",
        front34Key: "moto_dante_front34",
        front34Path: "assets/sprites/moto_dante_front34.png",
        frontKey: "moto_dante_front",
        frontPath: "assets/sprites/moto_dante_front.png"
      },
      colorHex: 2450411,
      cssColor: "#2563eb",
      topSpeed: 432,
      accel: 354,
      turnRate: 3.12,
      statSpeed: 5,
      statAccel: 4,
      statHandling: 5
    },
    {
      id: "oliver_santa",
      name: "Oliver Santa",
      tag: "Especial ★",
      specialCard: true,
      iconPath: "assets/sprites/icon_oliver_santa.png",
      angles: {
        backKey: "kart_oliver_santa_back",
        backPath: "assets/sprites/kart_oliver_santa_back.png",
        back34Key: "kart_oliver_santa_back34",
        back34Path: "assets/sprites/kart_oliver_santa_back34.png",
        sideKey: "kart_oliver_santa_side",
        sidePath: "assets/sprites/kart_oliver_santa_side.png",
        front34Key: "kart_oliver_santa_front34",
        front34Path: "assets/sprites/kart_oliver_santa_front34.png",
        frontKey: "kart_oliver_santa_front",
        frontPath: "assets/sprites/kart_oliver_santa_front.png"
      },
      colorHex: 14427686,
      cssColor: "#dc2626",
      topSpeed: 432,
      accel: 356,
      turnRate: 3.14,
      statSpeed: 5,
      statAccel: 5,
      statHandling: 5
    },
    {
      id: "fivel",
      name: "Fivel",
      tag: "Catrín Turbo",
      iconPath: "assets/sprites/icon_fivel.png",
      angles: {
        backKey: "kart_fivel_back",
        backPath: "assets/sprites/kart_fivel_back.png",
        back34Key: "kart_fivel_back34",
        back34Path: "assets/sprites/kart_fivel_back34.png",
        sideKey: "kart_fivel_side",
        sidePath: "assets/sprites/kart_fivel_side.png",
        front34Key: "kart_fivel_front34",
        front34Path: "assets/sprites/kart_fivel_front34.png",
        frontKey: "kart_fivel_front",
        frontPath: "assets/sprites/kart_fivel_front.png"
      },
      colorHex: 16347926,
      cssColor: "#f97316",
      topSpeed: 432,
      accel: 355,
      turnRate: 3.14,
      statSpeed: 5,
      statAccel: 5,
      statHandling: 5
    },
    {
      id: "mau",
      name: "Mau",
      tag: "Turbo #7",
      iconPath: "assets/sprites/icon_mau.png",
      angles: {
        backKey: "kart_mau_back",
        backPath: "assets/sprites/kart_mau_back.png",
        back34Key: "kart_mau_back34",
        back34Path: "assets/sprites/kart_mau_back34.png",
        sideKey: "kart_mau_side",
        sidePath: "assets/sprites/kart_mau_side.png",
        front34Key: "kart_mau_front34",
        front34Path: "assets/sprites/kart_mau_front34.png",
        frontKey: "kart_mau_front",
        frontPath: "assets/sprites/kart_mau_front.png"
      },
      colorHex: 15485081,
      cssColor: "#ec4899",
      topSpeed: 432,
      accel: 356,
      turnRate: 3.14,
      statSpeed: 5,
      statAccel: 5,
      statHandling: 5
    },
    {
      id: "wilfrido",
      name: "Wilfrido",
      tag: "Clásico Azul",
      iconPath: "assets/sprites/icon_wilfrido.png",
      angles: {
        backKey: "kart_wilfrido_back",
        backPath: "assets/sprites/kart_wilfrido_back.png",
        back34Key: "kart_wilfrido_back34",
        back34Path: "assets/sprites/kart_wilfrido_back34.png",
        sideKey: "kart_wilfrido_side",
        sidePath: "assets/sprites/kart_wilfrido_side.png",
        front34Key: "kart_wilfrido_front34",
        front34Path: "assets/sprites/kart_wilfrido_front34.png",
        frontKey: "kart_wilfrido_front",
        frontPath: "assets/sprites/kart_wilfrido_front.png"
      },
      colorHex: 1981066,
      cssColor: "#2563eb",
      topSpeed: 428,
      accel: 348,
      turnRate: 3.08,
      statSpeed: 4,
      statAccel: 4,
      statHandling: 4
    },
    {
      id: "julieta",
      name: "Julieta",
      tag: "Secreta",
      hidden: true,
      iconPath: "assets/sprites/icon_julieta.png",
      angles: {
        backKey: "kart_julieta_back",
        backPath: "assets/sprites/kart_julieta_back.png",
        back34Key: "kart_julieta_back34",
        back34Path: "assets/sprites/kart_julieta_back34.png",
        sideKey: "kart_julieta_side",
        sidePath: "assets/sprites/kart_julieta_side.png",
        front34Key: "kart_julieta_front34",
        front34Path: "assets/sprites/kart_julieta_front34.png",
        frontKey: "kart_julieta_front",
        frontPath: "assets/sprites/kart_julieta_front.png"
      },
      colorHex: 15485081,
      cssColor: "#ec4899",
      topSpeed: 432,
      accel: 356,
      turnRate: 3.14,
      statSpeed: 5,
      statAccel: 5,
      statHandling: 5
    },
    {
      id: "leo",
      name: "Leo",
      tag: "Secreto #7",
      hidden: true,
      iconPath: "assets/sprites/icon_leo.png",
      angles: {
        backKey: "kart_leo_back",
        backPath: "assets/sprites/kart_leo_back.png",
        back34Key: "kart_leo_back34",
        back34Path: "assets/sprites/kart_leo_back34.png",
        sideKey: "kart_leo_side",
        sidePath: "assets/sprites/kart_leo_side.png",
        front34Key: "kart_leo_front34",
        front34Path: "assets/sprites/kart_leo_front34.png",
        frontKey: "kart_leo_front",
        frontPath: "assets/sprites/kart_leo_front.png"
      },
      colorHex: 1920728,
      cssColor: "#2563eb",
      topSpeed: 434,
      accel: 356,
      turnRate: 3.12,
      statSpeed: 5,
      statAccel: 5,
      statHandling: 5
    }
  ];
  var ITEMS = {
    tea: {
      id: "tea",
      name: "Taza de Té de Limón",
      shortDesc: "¡Turbo caliente!",
      textureKey: "item_tea",
      imagePath: "assets/sprites/item_tea.png"
    },
    book: {
      id: "book",
      name: "Libro",
      shortDesc: "¡Lanza un libro!",
      textureKey: "item_book",
      imagePath: "assets/sprites/item_book.png"
    },
    chocolate: {
      id: "chocolate",
      name: "Chocolate Constanzo",
      shortDesc: "¡Poder + envoltura!",
      textureKey: "item_chocolate",
      imagePath: "assets/sprites/item_chocolate.png"
    },
    trophy: {
      id: "trophy",
      name: "Trofeo de Corredor",
      shortDesc: "¡Escudo + mega turbo!",
      textureKey: "item_trophy",
      imagePath: "assets/sprites/item_trophy.png"
    },
    galaxia: {
      id: "galaxia",
      name: "Barra Galáctica",
      shortDesc: "¡Turbo caramelo!",
      textureKey: "item_galaxia",
      imagePath: "assets/sprites/item_galaxia.png"
    },
    lightning: {
      id: "lightning",
      name: "Rayo",
      shortDesc: "¡Encoge a todos!",
      textureKey: "item_lightning",
      imagePath: "assets/sprites/item_lightning.png"
    },
    panchis: {
      id: "panchis",
      name: "Panchis",
      shortDesc: "¡Pug gigante al ataque!",
      textureKey: "item_panchis",
      imagePath: "assets/sprites/item_panchis.png"
    },
    berry: {
      id: "berry",
      name: "Baya Turbo",
      shortDesc: "¡Turbo veloz!",
      textureKey: "item_berry",
      imagePath: "assets/sprites/item_berry.png"
    },
    acorn: {
      id: "acorn",
      name: "Bellota Veloz",
      shortDesc: "¡Aturde rivales!",
      textureKey: "item_acorn",
      imagePath: "assets/sprites/item_acorn.png"
    },
    shield: {
      id: "shield",
      name: "Escudo Burbuja",
      shortDesc: "¡Bloquea golpes!",
      textureKey: "item_shield",
      imagePath: "assets/sprites/item_shield.png"
    },
    mud: {
      id: "mud",
      name: "Charco de Barro",
      shortDesc: "¡Trampa trasera!",
      textureKey: "item_mud",
      imagePath: "assets/sprites/item_mud.png"
    }
  };

  // src/slpSegments.ts
  var SLP_SEGMENTS = [
    {
      id: 1,
      key: "seg1_garcia_diego_start",
      streetName: "GARCÍA DIEGO",
      label: "Inicio de pista (IMAGEN 01)",
      startFrac: 0,
      endFrac: 0.135,
      detailed: true
    },
    {
      id: 2,
      key: "seg2_curva1_leona",
      streetName: "GARCÍA DIEGO • LEONA VICARIO",
      label: "Primera curva (IMAGEN 02)",
      startFrac: 0.135,
      endFrac: 0.215,
      detailed: true
    },
    {
      id: 3,
      key: "seg3_leona_inicio",
      streetName: "LEONA VICARIO",
      label: "Recta, inicia la cuadra (IMAGEN 03)",
      startFrac: 0.215,
      endFrac: 0.325,
      detailed: true
    },
    {
      id: 4,
      key: "seg4_leona_mitad",
      streetName: "LEONA VICARIO GP",
      label: "Mitad de cuadra (IMAGEN 04)",
      startFrac: 0.325,
      endFrac: 0.435,
      detailed: true
    },
    {
      id: 5,
      key: "seg5_curva_ignacio",
      streetName: "LEONA VICARIO • IGNACIO MARTÍNEZ",
      label: "Curva norte (IMAGEN 05)",
      startFrac: 0.435,
      endFrac: 0.525,
      detailed: true
    },
    {
      id: 6,
      key: "seg6_ignacio_interseccion",
      streetName: "IGNACIO MARTÍNEZ",
      label: "Cruce peatonal y ALTO (IMAGEN 06)",
      startFrac: 0.525,
      endFrac: 0.64,
      detailed: true
    },
    {
      id: 7,
      key: "seg7_ignacio_mora",
      streetName: "IGNACIO MORA GP",
      label: "Bugambilia y casa moderna (IMAGEN 07)",
      startFrac: 0.64,
      endFrac: 0.745,
      detailed: true
    },
    {
      id: 8,
      key: "seg8_albino_tomasa",
      streetName: "ALBINO GARCÍA • TOMASA",
      label: "Edificio ladrillo y público (IMAGEN 08)",
      startFrac: 0.745,
      endFrac: 0.85,
      detailed: true
    },
    {
      id: 9,
      key: "seg9_tomasa_estevez",
      streetName: "TOMASA ESTÉVEZ GP",
      label: "Portones azules y autobús (IMAGEN 09)",
      startFrac: 0.85,
      endFrac: 0.945,
      detailed: true
    },
    {
      id: 10,
      key: "seg10_curva_final",
      streetName: "TOMASA ESTÉVEZ • GARCÍA DIEGO",
      label: "Última curva hacia meta (IMAGEN 10)",
      startFrac: 0.945,
      endFrac: 1,
      detailed: true
    }
  ];
  var SLP_WORLD_WIDTH = 3600;
  var SLP_WORLD_HEIGHT = 2700;
  var SLP_SAMPLES_PER_SEG = 10;
  var SLP_START_INDEX = 11;
  var SLP_CONTROL_POINTS = [
    // Seg 1: García Diego (heading WEST)
    [2340, 2245],
    // 0: Exit of Curve 10 onto García Diego (behind starting grid)
    [2060, 2258],
    // 1: SALIDA / Start-Finish line (IMAGEN 01)
    [1720, 2272],
    // 2: Mid García Diego straight (warehouse, truck, white building, stone wall)
    [1360, 2286],
    // 3: Approaching Curve 1 (Leona Vicario)
    // Seg 2: Primera curva (IMAGEN 02) turning NORTH onto Leona Vicario
    [1120, 2250],
    // 4: Curve 1 entry/apex
    [1040, 2060],
    // 5: Curve 1 exit heading North onto Leona Vicario
    // Seg 3: Recta, inicia la cuadra (IMAGEN 03) — Leona Vicario heading NORTH
    [1025, 1740],
    // 6: Lower Leona Vicario straight
    [1010, 1410],
    // 7: Approaching Galerías de la Rosa
    // Seg 4: Mitad de cuadra (IMAGEN 04) — Leona Vicario heading NORTH
    [995, 1060],
    // 8: Upper Leona Vicario straight
    [985, 720],
    // 9: Approaching Curve 5
    // Seg 5: Curva norte (IMAGEN 05) turning EAST-SOUTHEAST onto Ignacio Martínez
    [1045, 480],
    // 10: Top-left curve apex
    [1240, 425],
    // 11: Entering Ignacio Martínez intersection
    // Seg 6: Intersección & Prol. (IMAGEN 06) heading EAST-SOUTHEAST
    [1580, 515],
    // 12: Mid Ignacio Martínez (sloping ESE)
    [1920, 610],
    // 13: Prol. heading ESE
    // Seg 7: Curva noreste (IMAGEN 06/07) turning SOUTH onto east street
    [2260, 715],
    // 14: Entering east curve
    [2470, 860],
    // 15: Apex turning South onto east street
    [2530, 1080],
    // 16: Exit onto east street heading South
    // Seg 8: Recta, inicio de cuadra (IMAGEN 08) — East street heading SOUTH
    [2545, 1400],
    // 17: Mid-upper east straight
    // Seg 9: Final de cuadra (IMAGEN 09) — East street heading SOUTH
    [2560, 1740],
    // 18: Mid-lower east straight
    [2565, 2040],
    // 19: Approaching final curve
    // Seg 10: Última curva (IMAGEN 10) turning WEST back onto García Diego
    [2500, 2215]
    // 20: Final curve apex turning West onto García Diego
  ];
  function getSlpStreetName(progress) {
    const p = (progress % 1 + 1) % 1;
    for (const seg of SLP_SEGMENTS) {
      if (p >= seg.startFrac && p < seg.endFrac) {
        return seg.streetName;
      }
    }
    return "GARCÍA DIEGO";
  }
  function offsetFromTrack(track, idx, side, dist, along = 0) {
    const n = track.points.length;
    const pt = track.points[(idx % n + n) % n];
    return {
      x: pt.x + pt.nx * side * dist + pt.tx * along,
      y: pt.y + pt.ny * side * dist + pt.ty * along
    };
  }
  function addPoleSequence(track, poleDeltas, crossCables = true) {
    const hw = track.roadHalfWidth;
    const n = track.points.length;
    const sIdx = track.startIndex;
    const at = (delta) => ((sIdx + delta) % n + n) % n;
    const polePositions = [];
    for (const ps of poleDeltas) {
      const pos = offsetFromTrack(track, at(ps.d), ps.side, hw + CURB_WIDTH + 30);
      polePositions.push({ x: pos.x, y: pos.y, side: ps.side, d: ps.d });
      track.urbanProps.push({
        x: pos.x,
        y: pos.y,
        scale: 1,
        kind: "seg1_utility_pole",
        flipX: ps.side > 0
      });
    }
    const addPowerLinePair = (a, b) => {
      const spans = [
        { x0: a.x, y0: a.y, x1: b.x, y1: b.y, z: 124, sag: 8 },
        { x0: a.x, y0: a.y, x1: b.x, y1: b.y, z: 116, sag: 11 }
      ];
      track.powerLines.push(...spans);
    };
    for (let i = 0; i < polePositions.length - 1; i++) {
      if (crossCables) {
        addPowerLinePair(polePositions[i], polePositions[i + 1]);
      }
      if (i + 2 < polePositions.length && polePositions[i].side === polePositions[i + 2].side) {
        track.powerLines.push({
          x0: polePositions[i].x,
          y0: polePositions[i].y,
          x1: polePositions[i + 2].x,
          y1: polePositions[i + 2].y,
          z: 122,
          sag: 7
        });
      }
    }
  }
  function populateSegment1GarciaDiego(track) {
    const hw = track.roadHalfWidth;
    const n = track.points.length;
    const sIdx = track.startIndex;
    const at = (delta) => ((sIdx + delta) % n + n) % n;
    {
      const pos = offsetFromTrack(track, at(2), -1, hw + CURB_WIDTH + 30);
      track.urbanProps.push({
        x: pos.x,
        y: pos.y,
        scale: 0.78,
        kind: "seg1_white_truck",
        flipX: false
      });
    }
    const rightTreeSpecs = [
      { d: 4, dist: hw + CURB_WIDTH + 34, scale: 0.5, variant: "rich" },
      { d: 11, dist: hw + CURB_WIDTH + 34, scale: 0.56, variant: "rich" },
      { d: 18, dist: hw + CURB_WIDTH + 34, scale: 0.48, variant: "rich" },
      { d: 25, dist: hw + CURB_WIDTH + 32, scale: 0.42, variant: "classic" }
    ];
    for (const ts of rightTreeSpecs) {
      const pos = offsetFromTrack(track, at(ts.d), 1, ts.dist);
      track.trees.push({
        x: pos.x,
        y: pos.y,
        scale: ts.scale,
        rotation: 0,
        variant: ts.variant
      });
    }
    for (const d of [6, 15]) {
      const pos = offsetFromTrack(track, at(d), 1, hw + CURB_WIDTH + 32);
      track.bushes.push({ x: pos.x, y: pos.y, scale: 0.3 });
    }
    addPoleSequence(track, [
      { d: -4, side: -1 },
      { d: 3, side: 1 },
      { d: 10, side: -1 },
      { d: 17, side: 1 },
      { d: 24, side: -1 }
    ]);
  }
  function populateSegment2CurvaLeona(track) {
    const hw = track.roadHalfWidth;
    const n = track.points.length;
    const sIdx = track.startIndex;
    const at = (delta) => ((sIdx + delta) % n + n) % n;
    {
      const p1 = offsetFromTrack(track, at(30), -1, hw + CURB_WIDTH + 24);
      track.urbanProps.push({ x: p1.x, y: p1.y, scale: 1, kind: "car_sedan", flipX: false });
      const p2 = offsetFromTrack(track, at(36), -1, hw + CURB_WIDTH + 24);
      track.urbanProps.push({ x: p2.x, y: p2.y, scale: 0.96, kind: "car_dark_van", flipX: false });
    }
    {
      const tPos = offsetFromTrack(track, at(35), 1, hw + CURB_WIDTH + 30);
      track.trees.push({ x: tPos.x, y: tPos.y, scale: 0.56, rotation: 0, variant: "rich" });
      const bPos = offsetFromTrack(track, at(38), 1, hw + CURB_WIDTH + 28);
      track.bushes.push({ x: bPos.x, y: bPos.y, scale: 0.34 });
    }
    addPoleSequence(track, [
      { d: 31, side: 1 },
      { d: 37, side: -1 },
      { d: 42, side: 1 }
    ]);
  }
  function populateSegment3LeonaRecta(track) {
    const hw = track.roadHalfWidth;
    const n = track.points.length;
    const sIdx = track.startIndex;
    const at = (delta) => ((sIdx + delta) % n + n) % n;
    {
      const cartPos = offsetFromTrack(track, at(49), -1, hw + CURB_WIDTH + 24);
      track.urbanProps.push({
        x: cartPos.x,
        y: cartPos.y,
        scale: 1.05,
        kind: "seg3_food_cart",
        flipX: false
      });
    }
    for (const d of [58, 64]) {
      const pos = offsetFromTrack(track, at(d), -1, hw + CURB_WIDTH + 32);
      track.trees.push({ x: pos.x, y: pos.y, scale: 0.42, rotation: 0, variant: "classic" });
    }
    {
      const redSuvPos = offsetFromTrack(track, at(48), 1, hw + CURB_WIDTH + 24);
      track.urbanProps.push({ x: redSuvPos.x, y: redSuvPos.y, scale: 1.04, kind: "car_red_suv", flipX: true });
      const darkSuvPos = offsetFromTrack(track, at(54), 1, hw + CURB_WIDTH + 24);
      track.urbanProps.push({ x: darkSuvPos.x, y: darkSuvPos.y, scale: 1, kind: "car_dark_van", flipX: true });
    }
    for (const d of [46, 51, 56, 61, 66]) {
      const pos = offsetFromTrack(track, at(d), 1, hw + CURB_WIDTH + 34);
      track.trees.push({ x: pos.x, y: pos.y, scale: 0.56, rotation: 0, variant: "rich" });
    }
    addPoleSequence(track, [
      { d: 47, side: -1 },
      { d: 55, side: 1 },
      { d: 63, side: -1 }
    ]);
  }
  function populateSegment4LeonaMitad(track) {
    const hw = track.roadHalfWidth;
    const n = track.points.length;
    const sIdx = track.startIndex;
    const at = (delta) => ((sIdx + delta) % n + n) % n;
    for (const d of [69, 73, 79, 85]) {
      const pos = offsetFromTrack(track, at(d), -1, hw + CURB_WIDTH + 32);
      track.trees.push({ x: pos.x, y: pos.y, scale: 0.45, rotation: 0, variant: "classic" });
    }
    {
      const beetlePos = offsetFromTrack(track, at(76), -1, hw + CURB_WIDTH + 23);
      track.urbanProps.push({
        x: beetlePos.x,
        y: beetlePos.y,
        scale: 0.98,
        kind: "car_red_beetle",
        flipX: false
      });
      const sedanPos = offsetFromTrack(track, at(84), -1, hw + CURB_WIDTH + 23);
      track.urbanProps.push({
        x: sedanPos.x,
        y: sedanPos.y,
        scale: 0.95,
        kind: "car_sedan",
        flipX: false
      });
    }
    {
      const rTree = offsetFromTrack(track, at(71), 1, hw + CURB_WIDTH + 32);
      track.trees.push({ x: rTree.x, y: rTree.y, scale: 0.52, rotation: 0, variant: "rich" });
      const rBush = offsetFromTrack(track, at(78), 1, hw + CURB_WIDTH + 30);
      track.bushes.push({ x: rBush.x, y: rBush.y, scale: 0.3 });
    }
    addPoleSequence(track, [
      { d: 72, side: -1 },
      { d: 80, side: 1 },
      { d: 88, side: -1 }
    ]);
  }
  function populateSegment5CurvaNorte(track) {
    const hw = track.roadHalfWidth;
    const n = track.points.length;
    const sIdx = track.startIndex;
    const at = (delta) => ((sIdx + delta) % n + n) % n;
    {
      const miniPos = offsetFromTrack(track, at(92), -1, hw + CURB_WIDTH + 23);
      track.urbanProps.push({
        x: miniPos.x,
        y: miniPos.y,
        scale: 0.96,
        kind: "car_blue_mini",
        flipX: false
      });
      const carPos = offsetFromTrack(track, at(97), -1, hw + CURB_WIDTH + 23);
      track.urbanProps.push({
        x: carPos.x,
        y: carPos.y,
        scale: 0.96,
        kind: "car_sedan",
        flipX: false
      });
      const altoPos = offsetFromTrack(track, at(101), -1, hw + CURB_WIDTH + 20);
      track.urbanProps.push({
        x: altoPos.x,
        y: altoPos.y,
        scale: 1,
        kind: "alto_sign",
        flipX: false
      });
    }
    {
      const vanPos = offsetFromTrack(track, at(91), 1, hw + CURB_WIDTH + 24);
      track.urbanProps.push({
        x: vanPos.x,
        y: vanPos.y,
        scale: 1.02,
        kind: "car_dark_van",
        flipX: true
      });
      const silverPos = offsetFromTrack(track, at(98), 1, hw + CURB_WIDTH + 24);
      track.urbanProps.push({
        x: silverPos.x,
        y: silverPos.y,
        scale: 0.98,
        kind: "car_sedan",
        flipX: true
      });
    }
    for (const d of [94, 100, 105]) {
      const pos = offsetFromTrack(track, at(d), 1, hw + CURB_WIDTH + 32);
      track.trees.push({ x: pos.x, y: pos.y, scale: 0.5, rotation: 0, variant: "rich" });
    }
    addPoleSequence(track, [
      { d: 93, side: -1 },
      { d: 102, side: 1 }
    ]);
  }
  function populateSegment6IgnacioMartinez(track) {
    const hw = track.roadHalfWidth;
    const n = track.points.length;
    const sIdx = track.startIndex;
    const at = (delta) => ((sIdx + delta) % n + n) % n;
    {
      const altoPos = offsetFromTrack(track, at(115), 1, hw + CURB_WIDTH + 20);
      track.urbanProps.push({
        x: altoPos.x,
        y: altoPos.y,
        scale: 1,
        kind: "alto_sign",
        flipX: false
      });
    }
    {
      const hatchPos = offsetFromTrack(track, at(118), -1, hw + CURB_WIDTH + 23);
      track.urbanProps.push({
        x: hatchPos.x,
        y: hatchPos.y,
        scale: 0.96,
        kind: "car_sedan",
        flipX: false
      });
      const bigTreePos = offsetFromTrack(track, at(117), -1, hw + CURB_WIDTH + 34);
      track.trees.push({ x: bigTreePos.x, y: bigTreePos.y, scale: 0.62, rotation: 0, variant: "rich" });
    }
    {
      const tPos = offsetFromTrack(track, at(127), 1, hw + CURB_WIDTH + 34);
      track.trees.push({ x: tPos.x, y: tPos.y, scale: 0.48, rotation: 0, variant: "classic" });
    }
    addPoleSequence(track, [
      { d: 111, side: -1 },
      { d: 121, side: 1 },
      { d: 130, side: -1 }
    ]);
  }
  function populateSegment7IgnacioMora(track) {
    const hw = track.roadHalfWidth;
    const n = track.points.length;
    const sIdx = track.startIndex;
    const at = (delta) => ((sIdx + delta) % n + n) % n;
    for (const d of [137, 146]) {
      const pos = offsetFromTrack(track, at(d), -1, hw + CURB_WIDTH + 34);
      track.trees.push({ x: pos.x, y: pos.y, scale: d === 137 ? 0.6 : 0.5, rotation: 0, variant: "rich" });
    }
    for (const d of [139, 145, 151]) {
      const pos = offsetFromTrack(track, at(d), 1, hw + CURB_WIDTH + 28);
      track.bushes.push({ x: pos.x, y: pos.y, scale: 0.34 });
    }
    addPoleSequence(track, [
      { d: 138, side: 1 },
      { d: 148, side: -1 }
    ]);
  }
  function populateSegment8AlbinoTomasa(track) {
    const hw = track.roadHalfWidth;
    const n = track.points.length;
    const sIdx = track.startIndex;
    const at = (delta) => ((sIdx + delta) % n + n) % n;
    {
      const suvPos = offsetFromTrack(track, at(161), -1, hw + CURB_WIDTH + 24);
      track.urbanProps.push({
        x: suvPos.x,
        y: suvPos.y,
        scale: 1.02,
        kind: "car_white_suv",
        flipX: false
      });
    }
    {
      const tPos = offsetFromTrack(track, at(172), -1, hw + CURB_WIDTH + 34);
      track.trees.push({ x: tPos.x, y: tPos.y, scale: 0.46, rotation: 0, variant: "classic" });
    }
    addPoleSequence(track, [
      { d: 158, side: 1 },
      { d: 168, side: -1 },
      { d: 176, side: 1 }
    ]);
  }
  function populateSegments9To10TomasaEstevez(track) {
    const hw = track.roadHalfWidth;
    const n = track.points.length;
    const sIdx = track.startIndex;
    const at = (delta) => ((sIdx + delta) % n + n) % n;
    {
      const hatchPos = offsetFromTrack(track, at(182), -1, hw + CURB_WIDTH + 23);
      track.urbanProps.push({
        x: hatchPos.x,
        y: hatchPos.y,
        scale: 0.96,
        kind: "car_sedan",
        flipX: false
      });
    }
    {
      const busPos = offsetFromTrack(track, at(191), 1, hw + CURB_WIDTH + 26);
      track.urbanProps.push({
        x: busPos.x,
        y: busPos.y,
        scale: 1.04,
        kind: "school_bus",
        flipX: false
      });
    }
    for (const d of [185, 196]) {
      const pos = offsetFromTrack(track, at(d), 1, hw + CURB_WIDTH + 34);
      track.trees.push({ x: pos.x, y: pos.y, scale: 0.48, rotation: 0, variant: "rich" });
    }
    addPoleSequence(track, [
      { d: 184, side: -1 },
      { d: 193, side: 1 }
    ]);
    for (let step = 28; step < n - 8; step += 2) {
      const i = at(step);
      const prev = track.points[(i - 3 + n) % n];
      const curr = track.points[i];
      const next = track.points[(i + 3) % n];
      let dAng = next.angle - prev.angle;
      while (dAng > Math.PI) dAng -= Math.PI * 2;
      while (dAng < -Math.PI) dAng += Math.PI * 2;
      if (Math.abs(dAng) > 0.34 && step % 4 === 0) {
        const outerSide = dAng > 0 ? -1 : 1;
        const sx = curr.x + curr.nx * outerSide * (hw + CURB_WIDTH + 26);
        const sy = curr.y + curr.ny * outerSide * (hw + CURB_WIDTH + 26);
        if (!track.turnSigns.some((s) => Math.hypot(s.x - sx, s.y - sy) < 110)) {
          track.turnSigns.push({ x: sx, y: sy, flipX: dAng < 0 });
        }
      }
    }
  }
  function buildSlpUrbanScenery(track) {
    populateSegment1GarciaDiego(track);
    populateSegment2CurvaLeona(track);
    populateSegment3LeonaRecta(track);
    populateSegment4LeonaMitad(track);
    populateSegment5CurvaNorte(track);
    populateSegment6IgnacioMartinez(track);
    populateSegment7IgnacioMora(track);
    populateSegment8AlbinoTomasa(track);
    populateSegments9To10TomasaEstevez(track);
  }

  // src/track.ts
  var WORLD_WIDTH = 3400;
  var WORLD_HEIGHT = 2500;
  var ROAD_HALF_WIDTH = 126;
  var CURB_WIDTH = 18;
  var TOTAL_LAPS = 3;
  var PRADERA_CONTROL_POINTS = [
    [1150, 2020],
    [1850, 2020],
    [2580, 1980],
    [2920, 1620],
    [2840, 1120],
    [2520, 720],
    [2020, 520],
    [1580, 680],
    [1240, 960],
    [840, 740],
    [480, 960],
    [540, 1520],
    [760, 1920]
  ];
  var ARCOIRIS_CONTROL_POINTS = [
    [2300, 6120],
    // 0: Start/finish straight start (heading East)
    [4600, 6120],
    // 1: Start/finish straight mid (Boost chain!)
    [7050, 6080],
    // 2: High-speed straight into SE bend
    [8520, 5580],
    // 3: Sweeping SE turn
    [8680, 4420],
    // 4: East climb (Chasm Jump #1!)
    [7560, 3820],
    // 5: Tight inward chicane apex (no guardrail!)
    [8580, 2940],
    // 6: Sharp outward snap-back S-bend (no guardrail!)
    [7720, 1780],
    // 7: NE cosmic hairpin
    [6180, 1520],
    // 8: North-east straight (Chasm Jump #2!)
    [4920, 2520],
    // 9: Deep cosmic V-dip apex (meteor & barrier gauntlet)
    [3720, 1340],
    // 10: North-west crest
    [2160, 1280],
    // 11: Northern high-speed straight
    [1120, 2060],
    // 12: Tight NW hairpin
    [1180, 3440],
    // 13: West descent (narrow no-guardrail bridge!)
    [2140, 4240],
    // 14: Sharp west S-bend apex
    [1120, 5240]
    // 15: Final cosmic turn (Chasm Jump #3 onto home straight!)
  ];
  var CONSTANZO_CONTROL_POINTS = [
    [820, 2120],
    // Grand Fábrica Constanzo start/finish straight (heading East)
    [1720, 2120],
    // Main conveyor straightaway
    [2540, 2060],
    // East cocoa-vat sweeper entry
    [2980, 1660],
    // Wide SE chocolate river curve
    [2880, 1080],
    // East boiler climb
    [2420, 740],
    // NE caramel hairpin entry
    [1960, 1060],
    // Inner mixing-hall chicane dip
    [1520, 620],
    // Northern cocoa-roaster straight
    [920, 480],
    // NW chocolate canal bend
    [500, 820],
    // West wrapping-line descent
    [660, 1340],
    // Mid-west S-curve
    [460, 1780]
    // Final wafer bend onto home straight
  ];
  var TIENDA_CONSTANZO_CONTROL_POINTS = [
    [920, 2040],
    // Recta principal del mostrador (heading East)
    [1720, 2040],
    // Pasillo de vitrinas de chocolate
    [2520, 1980],
    // Curva de la caja "ORDENE AQUÍ"
    [2900, 1620],
    // Pasillo oriente de estantes y frascos
    [2860, 1040],
    // Curva de los dispensadores de chicles
    [2520, 580],
    // Esquina de la puerta "FÁBRICA"
    [1980, 540],
    // Recta norte de dulces clásicos
    [1620, 940],
    // Chicana de la fuente de chocolate
    [1200, 540],
    // Curva norponiente de vitrinas
    [640, 680],
    // Esquina de bolsas rojas Constanzo
    [480, 1200],
    // Pasillo poniente de estantes
    [700, 1680],
    // Curva final de conos naranjas
    [600, 1960]
    // Salida hacia la línea de meta
  ];
  var FIERREROS_CONTROL_POINTS = [
    [940, 2080],
    // Recta principal del Tianguis Los Fierreros (heading East)
    [1780, 2080],
    // Corredor de puestos de libros y lonas
    [2580, 2040],
    // Curva de las vías del tren
    [2920, 1680],
    // Recta oriente junto a las vías
    [2900, 1080],
    // Curva del patio ferroviario
    [2540, 580],
    // Recta norte de antojitos y frutas
    [1840, 520],
    // Pasillo central de libreros
    [1240, 820],
    // Chicana del tianguis
    [780, 560],
    // Curva norponiente
    [480, 960],
    // Recta poniente de curiosidades
    [520, 1620],
    // Curva de las llantas pintadas
    [660, 1980]
    // Salida a la recta de meta
  ];
  function catmullRom(p0, p1, p2, p3, t) {
    const t2 = t * t;
    const t3 = t2 * t;
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
  }
  var CircuitTrack = class {
    constructor(trackId = "pradera") {
      __publicField(this, "id");
      __publicField(this, "theme");
      __publicField(this, "worldWidth");
      __publicField(this, "worldHeight");
      __publicField(this, "roadHalfWidth");
      __publicField(this, "points", []);
      __publicField(this, "totalLength", 0);
      __publicField(this, "startIndex", 6);
      __publicField(this, "trees", []);
      __publicField(this, "bushes", []);
      __publicField(this, "grandstands", []);
      __publicField(this, "chevrons", []);
      __publicField(this, "barriers", []);
      __publicField(this, "roadsideLamps", []);
      __publicField(this, "urbanProps", []);
      __publicField(this, "powerLines", []);
      __publicField(this, "turnSigns", []);
      __publicField(this, "cosmicProps", []);
      __publicField(this, "factoryProps", []);
      __publicField(this, "tiendaProps", []);
      __publicField(this, "tiendaPuddles", []);
      __publicField(this, "tianguisProps", []);
      __publicField(this, "papelPicadoBanners", []);
      __publicField(this, "rainbowArches", []);
      __publicField(this, "itemBoxSpawns", []);
      __publicField(this, "boostPads", []);
      __publicField(this, "jumpRamps", []);
      __publicField(this, "cosmicHazards", []);
      __publicField(this, "panchisSpawns", []);
      __publicField(this, "minX");
      __publicField(this, "maxX");
      __publicField(this, "minY");
      __publicField(this, "maxY");
      this.id = trackId;
      this.theme = trackId === "slp_angeles" ? "urban_slp" : trackId === "arcoiris" ? "cosmic_arcoiris" : trackId === "constanzo" ? "chocolate_constanzo" : trackId === "tienda_constanzo" ? "tienda_constanzo" : trackId === "fierreros" ? "tianguis_fierreros" : "meadow";
      this.worldWidth = trackId === "arcoiris" ? 9600 : trackId === "slp_angeles" ? SLP_WORLD_WIDTH : WORLD_WIDTH;
      this.worldHeight = trackId === "arcoiris" ? 7200 : trackId === "slp_angeles" ? SLP_WORLD_HEIGHT : WORLD_HEIGHT;
      this.roadHalfWidth = trackId === "arcoiris" ? 154 : trackId === "constanzo" ? 148 : trackId === "tienda_constanzo" ? 138 : trackId === "fierreros" ? 134 : ROAD_HALF_WIDTH;
      this.startIndex = trackId === "slp_angeles" ? SLP_START_INDEX : trackId === "arcoiris" ? 16 : 6;
      const controlPoints = trackId === "slp_angeles" ? SLP_CONTROL_POINTS : trackId === "arcoiris" ? ARCOIRIS_CONTROL_POINTS : trackId === "constanzo" ? CONSTANZO_CONTROL_POINTS : trackId === "tienda_constanzo" ? TIENDA_CONSTANZO_CONTROL_POINTS : trackId === "fierreros" ? FIERREROS_CONTROL_POINTS : PRADERA_CONTROL_POINTS;
      const raw = [];
      const n = controlPoints.length;
      const samplesPerSeg = trackId === "slp_angeles" ? SLP_SAMPLES_PER_SEG : trackId === "arcoiris" ? 32 : 14;
      for (let i = 0; i < n; i++) {
        const p0 = controlPoints[(i - 1 + n) % n];
        const p1 = controlPoints[i];
        const p2 = controlPoints[(i + 1) % n];
        const p3 = controlPoints[(i + 2) % n];
        for (let j = 0; j < samplesPerSeg; j++) {
          const t = j / samplesPerSeg;
          raw.push({
            x: catmullRom(p0[0], p1[0], p2[0], p3[0], t),
            y: catmullRom(p0[1], p1[1], p2[1], p3[1], t)
          });
        }
      }
      let accum = 0;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (let i = 0; i < raw.length; i++) {
        const prev = raw[(i - 1 + raw.length) % raw.length];
        const curr = raw[i];
        const next = raw[(i + 1) % raw.length];
        if (i > 0) {
          accum += Math.hypot(curr.x - prev.x, curr.y - prev.y);
        }
        const dx = next.x - prev.x;
        const dy = next.y - prev.y;
        const len = Math.hypot(dx, dy) || 1;
        const tx = dx / len;
        const ty = dy / len;
        const nx = -ty;
        const ny = tx;
        minX = Math.min(minX, curr.x);
        maxX = Math.max(maxX, curr.x);
        minY = Math.min(minY, curr.y);
        maxY = Math.max(maxY, curr.y);
        this.points.push({
          x: curr.x,
          y: curr.y,
          tx,
          ty,
          nx,
          ny,
          angle: Math.atan2(ty, tx),
          s: accum,
          halfWidth: this.roadHalfWidth,
          hasGuardrail: true,
          isGap: false
        });
      }
      if (this.theme === "cosmic_arcoiris") {
        this.applyArcoirisTrackFeatures();
      }
      const last = raw[raw.length - 1];
      const first = raw[0];
      this.totalLength = accum + Math.hypot(first.x - last.x, first.y - last.y);
      this.minX = minX;
      this.maxX = maxX;
      this.minY = minY;
      this.maxY = maxY;
      this.generateItemBoxes();
      this.generateBoostPads();
      this.generatePanchisSpawns();
      if (this.theme === "urban_slp") {
        this.generateUrbanScenery();
      } else if (this.theme === "cosmic_arcoiris") {
        this.generateJumpRamps();
        this.generateCosmicHazards();
        this.generateCosmicScenery();
      } else if (this.theme === "chocolate_constanzo") {
        this.generateFactoryScenery();
      } else if (this.theme === "tienda_constanzo") {
        this.generateTiendaScenery();
      } else if (this.theme === "tianguis_fierreros") {
        this.generateTianguisScenery();
      } else {
        this.generateGrandstands();
        this.generateCornerDetails();
        this.generateTrees();
        this.generateBushes();
      }
    }
    getStreetName(progress) {
      if (this.theme === "cosmic_arcoiris") return "AUTOPISTA ARCOÍRIS";
      if (this.theme === "chocolate_constanzo") return "FÁBRICA CONSTANZO";
      if (this.theme === "tienda_constanzo") {
        if (progress < 0.25 || progress >= 0.88) return "TIENDA CONSTANZO • MOSTRADOR";
        if (progress < 0.56) return "PASILLO DE VITRINAS Y DULCES";
        return "FUENTE DE CHOCOLATE • FÁBRICA";
      }
      if (this.theme === "tianguis_fierreros") {
        if (progress < 0.25 || progress >= 0.88) return "LOS FIERREROS • VÍAS DEL TREN";
        if (progress < 0.56) return "PASILLO DE LIBROS • SLP";
        return "TIANGUIS LOS FIERREROS";
      }
      if (this.theme !== "urban_slp") return "PARQUE TANGAMANGA";
      return getSlpStreetName(progress);
    }
    applyArcoirisTrackFeatures() {
      const n = this.points.length;
      const baseW = this.roadHalfWidth;
      const narrowZones = [
        { start: 146, end: 212, minW: 94, taper: 10 },
        { start: 366, end: 430, minW: 98, taper: 10 }
      ];
      for (let rel = 0; rel < n; rel++) {
        const idx = (this.startIndex + rel) % n;
        const pt = this.points[idx];
        let w = baseW;
        let guardrail = true;
        for (const z of narrowZones) {
          if (rel >= z.start && rel <= z.end) {
            const distFromStart = rel - z.start;
            const distFromEnd = z.end - rel;
            const edgeDist = Math.min(distFromStart, distFromEnd);
            const blend = Math.min(1, edgeDist / z.taper);
            const smooth = blend * blend * (3 - 2 * blend);
            w = Math.min(w, baseW + (z.minW - baseW) * smooth);
            if (rel >= z.start + 4 && rel <= z.end - 4) {
              guardrail = false;
            }
          }
        }
        pt.halfWidth = w;
        pt.hasGuardrail = guardrail;
      }
      const gapZones = [
        { start: 116, end: 121 },
        // Chasm #1: East cosmic climb
        { start: 246, end: 251 },
        // Chasm #2: North-east launch
        { start: 462, end: 467 }
        // Chasm #3: Final sprint mega-leap
      ];
      for (const g of gapZones) {
        for (let rel = g.start; rel <= g.end; rel++) {
          const idx = (this.startIndex + rel) % n;
          const pt = this.points[idx];
          pt.isGap = true;
          pt.hasGuardrail = false;
        }
      }
    }
    generateItemBoxes() {
      const rowFractions = this.theme === "cosmic_arcoiris" ? [0.08, 0.19, 0.34, 0.45, 0.58, 0.69, 0.84, 0.96] : this.theme === "chocolate_constanzo" ? [0.2, 0.48, 0.78] : this.theme === "tienda_constanzo" ? [0.22, 0.5, 0.78] : this.theme === "tianguis_fierreros" ? [0.22, 0.5, 0.78] : this.theme === "urban_slp" ? [0.26, 0.54, 0.8] : [0.24, 0.56, 0.84];
      const n = this.points.length;
      for (const frac of rowFractions) {
        let idx = (this.startIndex + Math.floor(frac * n)) % n;
        let guard = 0;
        while (this.points[idx]?.isGap && guard < 16) {
          idx = (idx + 1) % n;
          guard++;
        }
        const pt = this.points[idx];
        const maxOff = Math.max(36, pt.halfWidth - 36);
        const offsets = this.theme === "cosmic_arcoiris" ? pt.halfWidth < 115 ? [-maxOff * 0.7, 0, maxOff * 0.7] : [-96, -32, 32, 96] : [-64, 0, 64];
        for (const off of offsets) {
          this.itemBoxSpawns.push({
            x: pt.x + pt.nx * off,
            y: pt.y + pt.ny * off,
            angle: pt.angle
          });
        }
      }
    }
    generateBoostPads() {
      const n = this.points.length;
      const addPad = (relIdx, latOffset, halfLen = 52, halfWidth = 34, mega = false) => {
        const idx = ((this.startIndex + relIdx) % n + n) % n;
        const pt = this.points[idx];
        if (!pt || pt.isGap) return;
        const clampedLat = Math.max(
          -(pt.halfWidth - halfWidth - 8),
          Math.min(pt.halfWidth - halfWidth - 8, latOffset)
        );
        this.boostPads.push({
          x: pt.x + pt.nx * clampedLat,
          y: pt.y + pt.ny * clampedLat,
          tx: pt.tx,
          ty: pt.ty,
          nx: pt.nx,
          ny: pt.ny,
          angle: pt.angle,
          halfLen,
          halfWidth,
          trackIndex: idx,
          latOffset: clampedLat,
          mega
        });
      };
      if (this.theme === "cosmic_arcoiris") {
        addPad(10, 0, 96, 54, false);
        addPad(26, -54, 92, 48, false);
        addPad(26, 54, 92, 48, false);
        addPad(76, 38, 92, 48, false);
        addPad(100, 0, 104, 58, true);
        addPad(108, 0, 104, 62, true);
        addPad(176, 0, 88, 42, false);
        addPad(230, 0, 104, 58, true);
        addPad(238, 0, 104, 62, true);
        addPad(294, 0, 94, 52, false);
        addPad(332, -52, 92, 48, false);
        addPad(344, 52, 92, 48, false);
        addPad(398, 0, 88, 42, false);
        addPad(446, 0, 104, 58, true);
        addPad(454, 0, 104, 62, true);
        addPad(488, 0, 106, 58, true);
      } else if (this.theme === "meadow") {
        const specs = [
          { frac: 0.08, lat: 0 },
          { frac: 0.3, lat: -36 },
          { frac: 0.51, lat: 34 },
          { frac: 0.72, lat: -32 },
          { frac: 0.9, lat: 0 }
        ];
        for (const sp of specs) addPad(Math.floor(sp.frac * n), sp.lat, 48, 32, false);
      } else if (this.theme === "urban_slp") {
        const specs = [
          { frac: 0.09, lat: 0 },
          { frac: 0.32, lat: -34 },
          { frac: 0.58, lat: 34 },
          { frac: 0.76, lat: 0 },
          { frac: 0.91, lat: 0 }
        ];
        for (const sp of specs) addPad(Math.floor(sp.frac * n), sp.lat, 50, 32, false);
      } else if (this.theme === "chocolate_constanzo") {
        const specs = [
          { frac: 0.09, lat: 0 },
          { frac: 0.28, lat: 40 },
          { frac: 0.54, lat: -38 },
          { frac: 0.74, lat: 36 },
          { frac: 0.9, lat: 0 }
        ];
        for (const sp of specs) addPad(Math.floor(sp.frac * n), sp.lat, 50, 34, false);
      } else if (this.theme === "tienda_constanzo") {
        const specs = [
          { frac: 0.09, lat: 0 },
          { frac: 0.34, lat: -36 },
          { frac: 0.62, lat: 36 },
          { frac: 0.89, lat: 0 }
        ];
        for (const sp of specs) addPad(Math.floor(sp.frac * n), sp.lat, 48, 32, false);
      } else if (this.theme === "tianguis_fierreros") {
        const specs = [
          { frac: 0.09, lat: 0 },
          { frac: 0.31, lat: 36 },
          { frac: 0.57, lat: -36 },
          { frac: 0.76, lat: 30 },
          { frac: 0.91, lat: 0 }
        ];
        for (const sp of specs) addPad(Math.floor(sp.frac * n), sp.lat, 48, 32, false);
      }
    }
    generatePanchisSpawns() {
      const n = this.points.length;
      const specs = this.theme === "cosmic_arcoiris" ? [{ frac: 0.16, side: 1 }] : [{ frac: 0.34, side: 1 }];
      for (const sp of specs) {
        let idx = (this.startIndex + Math.floor(sp.frac * n)) % n;
        let guard = 0;
        while ((this.points[idx]?.isGap || !this.points[idx]?.hasGuardrail) && guard < 20) {
          idx = (idx + 1) % n;
          guard++;
        }
        const pt = this.points[idx];
        if (!pt || pt.isGap) continue;
        const postLat = sp.side * (pt.halfWidth + 8);
        this.panchisSpawns.push({
          postX: pt.x + pt.nx * postLat,
          postY: pt.y + pt.ny * postLat,
          trackIndex: idx,
          side: sp.side,
          chainMaxLen: Math.min(185, pt.halfWidth + 46)
        });
      }
    }
    generateJumpRamps() {
      const n = this.points.length;
      const addRamp = (relIdx, latOffset, halfLen, halfWidth, launchVz, boostSpeed, isMega) => {
        const idx = ((this.startIndex + relIdx) % n + n) % n;
        const pt = this.points[idx];
        if (!pt || pt.isGap) return;
        this.jumpRamps.push({
          x: pt.x + pt.nx * latOffset,
          y: pt.y + pt.ny * latOffset,
          tx: pt.tx,
          ty: pt.ty,
          nx: pt.nx,
          ny: pt.ny,
          angle: pt.angle,
          halfLen,
          halfWidth,
          launchVz,
          boostSpeed,
          trackIndex: idx,
          latOffset,
          isMega
        });
      };
      addRamp(44, 0, 54, 72, 162, 65, false);
      addRamp(114, 0, 62, 134, 212, 115, true);
      addRamp(244, 0, 62, 134, 212, 115, true);
      addRamp(302, 0, 54, 76, 168, 70, false);
      addRamp(460, 0, 62, 134, 215, 120, true);
    }
    generateCosmicHazards() {
      const n = this.points.length;
      const addHazard = (relIdx, spec) => {
        const idx = ((this.startIndex + relIdx) % n + n) % n;
        if (this.points[idx]?.isGap) return;
        this.cosmicHazards.push({ ...spec, trackIndex: idx });
      };
      addHazard(62, { kind: "orbit_star", baseLat: 0, ampLat: 98, speed: 2.1, phase: 0, radius: 34, heightZ: 14 });
      addHazard(92, { kind: "orbit_star", baseLat: 0, ampLat: 102, speed: 2.4, phase: 2.1, radius: 34, heightZ: 14 });
      addHazard(274, { kind: "orbit_star", baseLat: 0, ampLat: 104, speed: 2.5, phase: 1, radius: 34, heightZ: 14 });
      addHazard(324, { kind: "orbit_star", baseLat: 0, ampLat: 100, speed: 2.7, phase: 3.4, radius: 34, heightZ: 14 });
      addHazard(406, { kind: "orbit_star", baseLat: 0, ampLat: 62, speed: 2.2, phase: 0.7, radius: 30, heightZ: 14 });
      addHazard(138, { kind: "energy_gate", baseLat: 0, ampLat: 0, speed: 1.35, phase: 0, radius: 24, heightZ: 18 });
      addHazard(262, { kind: "energy_gate", baseLat: 0, ampLat: 0, speed: 1.45, phase: 1.6, radius: 24, heightZ: 18 });
      addHazard(354, { kind: "energy_gate", baseLat: 0, ampLat: 0, speed: 1.5, phase: 3.1, radius: 24, heightZ: 18 });
      addHazard(438, { kind: "energy_gate", baseLat: 0, ampLat: 0, speed: 1.4, phase: 0.8, radius: 24, heightZ: 18 });
      addHazard(164, { kind: "meteor_crystal", baseLat: -42, ampLat: 0, speed: 0, phase: 0, radius: 30, heightZ: 4 });
      addHazard(196, { kind: "meteor_crystal", baseLat: 42, ampLat: 0, speed: 0, phase: 1.2, radius: 30, heightZ: 4 });
      addHazard(288, { kind: "meteor_crystal", baseLat: 56, ampLat: 0, speed: 0, phase: 2.4, radius: 32, heightZ: 4 });
      addHazard(314, { kind: "meteor_crystal", baseLat: -56, ampLat: 0, speed: 0, phase: 0.6, radius: 32, heightZ: 4 });
      addHazard(386, { kind: "meteor_crystal", baseLat: -36, ampLat: 0, speed: 0, phase: 1.8, radius: 28, heightZ: 4 });
    }
    generateTiendaScenery() {
      const n = this.points.length;
      const hw = this.roadHalfWidth;
      let seed = 551823;
      const rand = () => {
        seed = seed * 1664525 + 1013904223 >>> 0;
        return seed / 4294967296;
      };
      for (let i = 0; i < n; i += 2) {
        if (Math.abs(i - this.startIndex) < 4 || Math.abs(i - this.startIndex) > n - 4) continue;
        const prev = this.points[(i - 3 + n) % n];
        const curr = this.points[i];
        const next = this.points[(i + 3) % n];
        let dAng = next.angle - prev.angle;
        while (dAng > Math.PI) dAng -= Math.PI * 2;
        while (dAng < -Math.PI) dAng += Math.PI * 2;
        if (Math.abs(dAng) > 0.22) {
          const outerSide = dAng > 0 ? -1 : 1;
          const cx = curr.x + curr.nx * outerSide * (hw + CURB_WIDTH + 3);
          const cy = curr.y + curr.ny * outerSide * (hw + CURB_WIDTH + 3);
          if (!this.tiendaProps.some((p) => p.kind === "cone" && Math.hypot(p.x - cx, p.y - cy) < 62)) {
            this.tiendaProps.push({
              x: cx,
              y: cy,
              scale: 0.94 + rand() * 0.14,
              kind: "cone"
            });
          }
        }
      }
      for (let i = 4; i < n; i += 6) {
        if (Math.abs(i - this.startIndex) < 4 || Math.abs(i - this.startIndex) > n - 4) continue;
        const pt = this.points[i];
        const side = i % 2 === 0 ? 1 : -1;
        const dist = hw + CURB_WIDTH - 6 + rand() * 14;
        const cx = pt.x + pt.nx * side * dist;
        const cy = pt.y + pt.ny * side * dist;
        if (this.tiendaProps.some((p) => Math.hypot(p.x - cx, p.y - cy) < 34)) continue;
        this.tiendaProps.push({
          x: cx,
          y: cy,
          scale: 0.88 + rand() * 0.25,
          kind: "candy",
          flipX: rand() > 0.5
        });
      }
      const puddleSpecs = [
        { frac: 0.12, lat: -52 },
        { frac: 0.29, lat: 56 },
        { frac: 0.41, lat: -48 },
        { frac: 0.57, lat: 46 },
        { frac: 0.69, lat: -54 },
        { frac: 0.84, lat: 52 },
        { frac: 0.92, lat: -46 }
      ];
      for (const spec of puddleSpecs) {
        const idx = (this.startIndex + Math.floor(spec.frac * n)) % n;
        const pt = this.points[idx];
        this.tiendaPuddles.push({
          x: pt.x + pt.nx * spec.lat,
          y: pt.y + pt.ny * spec.lat,
          radius: 34
        });
      }
    }
    generateTianguisScenery() {
      const n = this.points.length;
      const hw = this.roadHalfWidth;
      const stallKinds = [
        "books",
        "fruit",
        "books",
        "clothes",
        "books",
        "fruit",
        "clothes"
      ];
      let seed = 442911;
      const rand = () => {
        seed = seed * 1664525 + 1013904223 >>> 0;
        return seed / 4294967296;
      };
      for (let i = 0; i < n; i += 3) {
        if (Math.abs(i - this.startIndex) < 4 || Math.abs(i - this.startIndex) > n - 4) continue;
        const prev = this.points[(i - 3 + n) % n];
        const curr = this.points[i];
        const next = this.points[(i + 3) % n];
        let dAng = next.angle - prev.angle;
        while (dAng > Math.PI) dAng -= Math.PI * 2;
        while (dAng < -Math.PI) dAng += Math.PI * 2;
        if (Math.abs(dAng) > 0.28) {
          const outerSide = dAng > 0 ? -1 : 1;
          const tx = curr.x + curr.nx * outerSide * (hw + CURB_WIDTH + 9);
          const ty = curr.y + curr.ny * outerSide * (hw + CURB_WIDTH + 9);
          if (!this.tianguisProps.some((p) => p.kind === "tires" && Math.hypot(p.x - tx, p.y - ty) < 74)) {
            this.tianguisProps.push({
              x: tx,
              y: ty,
              scale: 0.92 + rand() * 0.16,
              kind: "tires"
            });
          }
        }
      }
      for (let i = 0; i < n; i += 3) {
        if (Math.abs(i - this.startIndex) < 3 || Math.abs(i - this.startIndex) > n - 3) continue;
        const pt = this.points[i];
        for (const side of [-1, 1]) {
          const dist = hw + CURB_WIDTH + 96 + rand() * 34;
          const px = pt.x + pt.nx * side * dist;
          const py = pt.y + pt.ny * side * dist;
          if (px < 100 || px > this.worldWidth - 100 || py < 100 || py > this.worldHeight - 100) {
            continue;
          }
          const q = this.query(px, py);
          if (q.dist < hw + CURB_WIDTH + 72) continue;
          if (this.tianguisProps.some((p) => p.kind !== "tires" && Math.hypot(p.x - px, p.y - py) < 108)) {
            continue;
          }
          const kind = stallKinds[(i + (side > 0 ? 2 : 0)) % stallKinds.length];
          this.tianguisProps.push({
            x: px,
            y: py,
            scale: 0.94 + rand() * 0.18,
            kind,
            flipX: side < 0
          });
        }
      }
      const bannerFractions = [0.09, 0.21, 0.35, 0.49, 0.63, 0.77, 0.9];
      for (const frac of bannerFractions) {
        const ptIdx = (this.startIndex + Math.floor(frac * n)) % n;
        this.papelPicadoBanners.push({ index: ptIdx });
      }
    }
    generateFactoryScenery() {
      const n = this.points.length;
      const hw = this.roadHalfWidth;
      const kinds = ["vat", "conveyor", "sacks"];
      let seed = 272791;
      const rand = () => {
        seed = seed * 1664525 + 1013904223 >>> 0;
        return seed / 4294967296;
      };
      for (let i = 0; i < n; i += 4) {
        if (Math.abs(i - this.startIndex) < 4 || Math.abs(i - this.startIndex) > n - 4) continue;
        const pt = this.points[i];
        for (const side of [-1, 1]) {
          const dist = hw + CURB_WIDTH + (side === 1 ? 105 : 95) + rand() * 55;
          const px = pt.x + pt.nx * side * dist;
          const py = pt.y + pt.ny * side * dist;
          if (px < 120 || px > this.worldWidth - 120 || py < 120 || py > this.worldHeight - 120) {
            continue;
          }
          const q = this.query(px, py);
          if (q.dist < hw + CURB_WIDTH + 68) continue;
          if (this.factoryProps.some((p) => Math.hypot(p.x - px, p.y - py) < 130)) continue;
          const kind = kinds[(i + (side > 0 ? 1 : 0)) % kinds.length];
          this.factoryProps.push({
            x: px,
            y: py,
            scale: 0.92 + rand() * 0.24,
            kind,
            flipX: side < 0
          });
        }
      }
    }
    generateCosmicScenery() {
      const n = this.points.length;
      for (let i = 0; i < n; i += 4) {
        const pt = this.points[i];
        if (!pt.hasGuardrail || pt.isGap) continue;
        for (const side of [-1, 1]) {
          const px = pt.x + pt.nx * side * (pt.halfWidth + CURB_WIDTH + 10);
          const py = pt.y + pt.ny * side * (pt.halfWidth + CURB_WIDTH + 10);
          this.cosmicProps.push({
            x: px,
            y: py,
            scale: 1,
            kind: "star_pillar"
          });
        }
      }
      for (let i = 3; i < n; i += 10) {
        const pt = this.points[i];
        const side = (i / 10 | 0) % 2 === 0 ? -1 : 1;
        const dist = pt.halfWidth + CURB_WIDTH + 145 + i * 29 % 115;
        const cx = pt.x + pt.nx * side * dist;
        const cy = pt.y + pt.ny * side * dist;
        if (cx < 120 || cx > this.worldWidth - 120 || cy < 120 || cy > this.worldHeight - 120) continue;
        if (this.query(cx, cy).dist < this.roadHalfWidth + CURB_WIDTH + 85) continue;
        this.cosmicProps.push({
          x: cx,
          y: cy,
          scale: 0.85 + i * 13 % 5 * 0.12,
          kind: "cosmic_crystal"
        });
      }
      const archRelIndices = [24, 48, 86, 118, 152, 210, 248, 306, 368, 426, 464, 494];
      const archColors = [16731540, 3718648, 16436245, 4906624, 12616956, 16486972];
      archRelIndices.forEach((rel, idx) => {
        const ptIdx = (this.startIndex + rel) % n;
        this.rainbowArches.push({
          index: ptIdx,
          color: archColors[idx % archColors.length]
        });
      });
    }
    generateUrbanScenery() {
      buildSlpUrbanScenery(this);
    }
    generateGrandstands() {
      const placements = [
        { idx: this.startIndex + 5, side: -1, dist: this.roadHalfWidth + 116, scale: 1.08 },
        { idx: this.startIndex + 12, side: 1, dist: this.roadHalfWidth + 120, scale: 1.04 },
        { idx: Math.floor(this.points.length * 0.28), side: 1, dist: this.roadHalfWidth + 124, scale: 0.98 },
        { idx: Math.floor(this.points.length * 0.48), side: -1, dist: this.roadHalfWidth + 124, scale: 1 },
        { idx: Math.floor(this.points.length * 0.72), side: -1, dist: this.roadHalfWidth + 124, scale: 0.96 },
        { idx: Math.floor(this.points.length * 0.88), side: 1, dist: this.roadHalfWidth + 122, scale: 0.98 }
      ];
      for (const p of placements) {
        const pt = this.points[(p.idx % this.points.length + this.points.length) % this.points.length];
        if (this.isNearTangamangaArch(pt.x, pt.y)) continue;
        this.grandstands.push({
          x: pt.x + pt.nx * p.side * p.dist,
          y: pt.y + pt.ny * p.side * p.dist,
          scale: p.scale
        });
      }
    }
    generateCornerDetails() {
      const n = this.points.length;
      for (let i = 0; i < n; i += 2) {
        const prev = this.points[(i - 2 + n) % n];
        const curr = this.points[i];
        const next = this.points[(i + 2) % n];
        let dAng = next.angle - prev.angle;
        while (dAng > Math.PI) dAng -= Math.PI * 2;
        while (dAng < -Math.PI) dAng += Math.PI * 2;
        const absCurv = Math.abs(dAng);
        if (absCurv > 0.17) {
          const outerSide = dAng > 0 ? -1 : 1;
          const bx = curr.x + curr.nx * outerSide * (this.roadHalfWidth + CURB_WIDTH + 20);
          const by = curr.y + curr.ny * outerSide * (this.roadHalfWidth + CURB_WIDTH + 20);
          if (!this.isNearTangamangaArch(bx, by)) {
            this.barriers.push({ x: bx, y: by });
          }
          if (i % 4 === 0 && absCurv > 0.24) {
            const cx = curr.x + curr.nx * outerSide * (this.roadHalfWidth + CURB_WIDTH + 44);
            const cy = curr.y + curr.ny * outerSide * (this.roadHalfWidth + CURB_WIDTH + 44);
            const nearStand = this.grandstands.some((g) => Math.hypot(g.x - cx, g.y - cy) < 130);
            if (!nearStand && !this.isNearTangamangaArch(cx, cy)) {
              this.chevrons.push({
                x: cx,
                y: cy,
                flipX: dAng < 0
              });
            }
          }
        }
      }
      for (let i = 4; i < n; i += 7) {
        const pt = this.points[i];
        for (const side of [-1, 1]) {
          const lx = pt.x + pt.nx * side * (this.roadHalfWidth + CURB_WIDTH + 32);
          const ly = pt.y + pt.ny * side * (this.roadHalfWidth + CURB_WIDTH + 32);
          if (this.isNearTangamangaArch(lx, ly)) continue;
          if (this.query(lx, ly).dist < this.roadHalfWidth + CURB_WIDTH + 22) continue;
          if (this.chevrons.some((c) => Math.hypot(c.x - lx, c.y - ly) < 42)) continue;
          if (this.roadsideLamps.some((l) => Math.hypot(l.x - lx, l.y - ly) < 95)) continue;
          this.roadsideLamps.push({ x: lx, y: ly, side });
        }
      }
    }
    isNearTangamangaArch(x, y) {
      if (this.theme !== "meadow") return false;
      const sf = this.points[this.startIndex];
      if (!sf) return false;
      const dx = x - sf.x;
      const dy = y - sf.y;
      const along = Math.abs(dx * sf.tx + dy * sf.ty);
      const lat = Math.abs(dx * sf.nx + dy * sf.ny);
      return along < 120 && lat < this.roadHalfWidth + 190;
    }
    generateTrees() {
      let seed = 421337;
      const rand = () => {
        seed = seed * 1664525 + 1013904223 >>> 0;
        return seed / 4294967296;
      };
      const placed = [];
      const n = this.points.length;
      for (let i = 0; i < n; i += 5) {
        const pt = this.points[i];
        for (const side of [-1, 1]) {
          const dist = this.roadHalfWidth + 86 + rand() * 36;
          const x = pt.x + pt.nx * side * dist;
          const y = pt.y + pt.ny * side * dist;
          if (x < 120 || x > this.worldWidth - 120 || y < 120 || y > this.worldHeight - 120) continue;
          if (this.query(x, y).dist < this.roadHalfWidth + 74) continue;
          if (this.isNearTangamangaArch(x, y)) continue;
          if (this.grandstands.some((g) => Math.hypot(x - g.x, y - g.y) < 145)) continue;
          if (placed.some((t) => Math.hypot(x - t.x, y - t.y) < 105)) continue;
          placed.push({
            x,
            y,
            scale: 0.44 + rand() * 0.2,
            rotation: rand() * Math.PI * 2,
            variant: (i + (side > 0 ? 1 : 0)) % 3 === 0 ? "classic" : "rich"
          });
        }
      }
      for (let attempt = 0; attempt < 260 && placed.length < 118; attempt++) {
        const x = 140 + rand() * (this.worldWidth - 280);
        const y = 140 + rand() * (this.worldHeight - 280);
        const q = this.query(x, y);
        if (q.dist < this.roadHalfWidth + 135) continue;
        if (this.isNearTangamangaArch(x, y)) continue;
        if (this.grandstands.some((g) => Math.hypot(x - g.x, y - g.y) < 165)) continue;
        let tooClose = false;
        for (const t of placed) {
          if (Math.hypot(x - t.x, y - t.y) < 116) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;
        placed.push({
          x,
          y,
          scale: 0.42 + rand() * 0.24,
          rotation: rand() * Math.PI * 2,
          variant: rand() < 0.65 ? "rich" : "classic"
        });
      }
      this.trees.push(...placed);
    }
    generateBushes() {
      let seed = 987651;
      const rand = () => {
        seed = seed * 1664525 + 1013904223 >>> 0;
        return seed / 4294967296;
      };
      const n = this.points.length;
      for (let i = 2; i < n; i += 6) {
        const pt = this.points[i];
        const side = i / 6 % 2 === 0 ? 1 : -1;
        const dist = this.roadHalfWidth + 56 + rand() * 22;
        const x = pt.x + pt.nx * side * dist;
        const y = pt.y + pt.ny * side * dist;
        if (x < 120 || x > this.worldWidth - 120 || y < 120 || y > this.worldHeight - 120) continue;
        if (this.query(x, y).dist < this.roadHalfWidth + 48) continue;
        if (this.isNearTangamangaArch(x, y)) continue;
        if (this.grandstands.some((g) => Math.hypot(x - g.x, y - g.y) < 120)) continue;
        if (this.trees.some((t) => Math.hypot(x - t.x, y - t.y) < 44)) continue;
        if (this.bushes.some((b) => Math.hypot(x - b.x, y - b.y) < 82)) continue;
        this.bushes.push({
          x,
          y,
          scale: 0.28 + rand() * 0.14
        });
      }
      for (let attempt = 0; attempt < 180 && this.bushes.length < 64; attempt++) {
        const x = 150 + rand() * (this.worldWidth - 300);
        const y = 150 + rand() * (this.worldHeight - 300);
        const q = this.query(x, y);
        if (q.dist < this.roadHalfWidth + 74 || q.dist > this.roadHalfWidth + 340) continue;
        if (this.isNearTangamangaArch(x, y)) continue;
        if (this.grandstands.some((g) => Math.hypot(x - g.x, y - g.y) < 130)) continue;
        if (this.trees.some((t) => Math.hypot(x - t.x, y - t.y) < 54)) continue;
        if (this.bushes.some((b) => Math.hypot(x - b.x, y - b.y) < 86)) continue;
        this.bushes.push({
          x,
          y,
          scale: 0.26 + rand() * 0.14
        });
      }
    }
    query(x, y) {
      let bestIdx = 0;
      let bestDistSq = Infinity;
      for (let i = 0; i < this.points.length; i++) {
        const p = this.points[i];
        const dx2 = x - p.x;
        const dy2 = y - p.y;
        const dSq = dx2 * dx2 + dy2 * dy2;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = i;
        }
      }
      const pt = this.points[bestIdx];
      const dist = Math.sqrt(bestDistSq);
      const dx = x - pt.x;
      const dy = y - pt.y;
      const signedOffset = dx * pt.nx + dy * pt.ny;
      const relIdx = (bestIdx - this.startIndex + this.points.length) % this.points.length;
      const progress = relIdx / this.points.length;
      return {
        index: bestIdx,
        dist,
        signedOffset,
        progress,
        tangentAngle: pt.angle,
        closestX: pt.x,
        closestY: pt.y,
        onRoad: !pt.isGap && dist <= pt.halfWidth + (pt.hasGuardrail ? CURB_WIDTH * 0.65 : 2),
        halfWidth: pt.halfWidth,
        hasGuardrail: pt.hasGuardrail,
        isGap: pt.isGap
      };
    }
    findSafeRescuePoint(fromIndex) {
      const n = this.points.length;
      let idx = (fromIndex % n + n) % n;
      if (this.points[idx]?.isGap) {
        let steps = 0;
        while (this.points[idx]?.isGap && steps < 24) {
          idx = (idx - 1 + n) % n;
          steps++;
        }
        idx = (idx - 10 + n) % n;
      }
      return this.points[idx];
    }
    getPointAtOffset(index, lateralOffset) {
      const wrapped = (index % this.points.length + this.points.length) % this.points.length;
      const pt = this.points[wrapped];
      return {
        x: pt.x + pt.nx * lateralOffset,
        y: pt.y + pt.ny * lateralOffset,
        angle: pt.angle
      };
    }
  };

  // src/mode7.ts
  var GROUND_TEX_KEY = "mode7_ground_tex";
  var MAP_W = 1536;
  var MAP_H = 1152;
  var BUF_W = 384;
  var BUF_H = 152;
  var HORIZON_NORM = 0.4;
  var FOCAL_NORM = 0.86;
  var CAM_HEIGHT = 46;
  var CAM_BACK_DIST = 96;
  var Mode7Renderer = class {
    constructor(scene, track, texKey = GROUND_TEX_KEY, shared) {
      __publicField(this, "scene");
      __publicField(this, "mapPixels");
      __publicField(this, "grassPixels");
      __publicField(this, "grassW");
      __publicField(this, "grassH");
      __publicField(this, "grassTileCanvas", null);
      __publicField(this, "theme", "meadow");
      __publicField(this, "worldW", WORLD_WIDTH);
      __publicField(this, "worldH", WORLD_HEIGHT);
      __publicField(this, "canvasTex");
      __publicField(this, "ctx");
      __publicField(this, "imgData");
      __publicField(this, "out32");
      __publicField(this, "skySprite");
      __publicField(this, "groundImage");
      __publicField(this, "viewX", 0);
      __publicField(this, "viewY", 0);
      __publicField(this, "viewW", 1280);
      __publicField(this, "viewH", 720);
      __publicField(this, "horizonY", 288);
      __publicField(this, "focalScreen", 619);
      __publicField(this, "camX", 0);
      __publicField(this, "camY", 0);
      __publicField(this, "camZ", CAM_HEIGHT);
      __publicField(this, "camAngle", 0);
      __publicField(this, "cosA", 1);
      __publicField(this, "sinA", 0);
      __publicField(this, "rightX", 0);
      __publicField(this, "rightY", 1);
      this.scene = scene;
      this.theme = track.theme;
      this.worldW = track.worldWidth;
      this.worldH = track.worldHeight;
      if (shared) {
        this.mapPixels = shared.mapPixels;
        this.grassPixels = shared.grassPixels;
        this.grassW = shared.grassW;
        this.grassH = shared.grassH;
      } else {
        this.grassW = 128;
        this.grassH = 128;
        let gCanvas = null;
        let loadedGrass = false;
        try {
          if (scene.textures.exists("grass_tile")) {
            const grassSrc = scene.textures.get("grass_tile").getSourceImage();
            if (grassSrc && (grassSrc.width || 0) > 32 && (grassSrc.height || 0) > 32) {
              const probeCanvas = document.createElement("canvas");
              probeCanvas.width = this.grassW;
              probeCanvas.height = this.grassH;
              const probeCtx = probeCanvas.getContext("2d");
              probeCtx.imageSmoothingEnabled = false;
              probeCtx.drawImage(grassSrc, 0, 0, this.grassW, this.grassH);
              const gData = probeCtx.getImageData(0, 0, this.grassW, this.grassH);
              this.grassPixels = new Uint32Array(gData.data.buffer);
              gCanvas = probeCanvas;
              loadedGrass = true;
            }
          }
        } catch {
          loadedGrass = false;
        }
        if (!loadedGrass || !gCanvas) {
          gCanvas = document.createElement("canvas");
          gCanvas.width = this.grassW;
          gCanvas.height = this.grassH;
          const gCtx = gCanvas.getContext("2d");
          gCtx.imageSmoothingEnabled = false;
          gCtx.fillStyle = "#388e3c";
          gCtx.fillRect(0, 0, this.grassW, this.grassH);
          gCtx.fillStyle = "#43a047";
          for (let ty = 0; ty < this.grassH; ty += 16) {
            for (let tx = 0; tx < this.grassW; tx += 16) {
              if ((tx + ty) / 16 % 2 === 0) gCtx.fillRect(tx, ty, 16, 16);
            }
          }
          const gData = gCtx.getImageData(0, 0, this.grassW, this.grassH);
          this.grassPixels = new Uint32Array(gData.data.buffer);
        }
        this.grassTileCanvas = gCanvas;
        this.mapPixels = this.bakeTrackMap(track, gCanvas);
      }
      if (scene.textures.exists(texKey)) {
        scene.textures.remove(texKey);
      }
      this.canvasTex = scene.textures.createCanvas(texKey, BUF_W, BUF_H);
      this.ctx = this.canvasTex.getContext();
      this.imgData = this.ctx.createImageData(BUF_W, BUF_H);
      this.out32 = new Uint32Array(this.imgData.data.buffer);
      const skyKey = this.getSkyKeyForTheme(track.theme);
      this.skySprite = scene.add.tileSprite(0, 0, 1280, 300, skyKey).setOrigin(0, 0).setDepth(1);
      this.groundImage = scene.add.image(0, 300, texKey).setOrigin(0, 0).setDepth(2);
      this.resize(scene.scale.width, scene.scale.height);
    }
    getSkyKeyForTheme(theme) {
      if (theme === "urban_slp") return "sky_slp_horizon";
      if (theme === "cosmic_arcoiris") return "sky_arcoiris_horizon";
      if (theme === "chocolate_constanzo") return "sky_constanzo_horizon";
      if (theme === "tienda_constanzo") return "sky_tienda_constanzo_horizon";
      if (theme === "tianguis_fierreros") return "sky_fierreros_horizon";
      return "sky_horizon";
    }
    rebuildTrack(track, shared) {
      this.theme = track.theme;
      this.worldW = track.worldWidth;
      this.worldH = track.worldHeight;
      if (shared) {
        this.mapPixels = shared.mapPixels;
        this.grassPixels = shared.grassPixels;
        this.grassW = shared.grassW;
        this.grassH = shared.grassH;
      } else if (this.grassTileCanvas) {
        this.mapPixels = this.bakeTrackMap(track, this.grassTileCanvas);
      }
      const skyKey = this.getSkyKeyForTheme(track.theme);
      if (this.scene.textures.exists(skyKey)) {
        this.skySprite.setTexture(skyKey);
      }
      this.setViewport(this.viewX, this.viewY, this.viewW, this.viewH);
    }
    getSharedBuffers() {
      return {
        mapPixels: this.mapPixels,
        grassPixels: this.grassPixels,
        grassW: this.grassW,
        grassH: this.grassH
      };
    }
    setVisible(visible) {
      this.skySprite.setVisible(visible);
      this.groundImage.setVisible(visible);
    }
    bakeTrackMap(track, grassTileCanvas) {
      const canvas = document.createElement("canvas");
      canvas.width = MAP_W;
      canvas.height = MAP_H;
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      const sx = MAP_W / track.worldWidth;
      const sy = MAP_H / track.worldHeight;
      const hw = track.roadHalfWidth;
      const isUrban = track.theme === "urban_slp";
      const isCosmic = track.theme === "cosmic_arcoiris";
      const isConstanzo = track.theme === "chocolate_constanzo";
      const isTienda = track.theme === "tienda_constanzo";
      const isFierreros = track.theme === "tianguis_fierreros";
      if (isCosmic) {
        ctx.fillStyle = "#060918";
        ctx.fillRect(0, 0, MAP_W, MAP_H);
        const grad1 = ctx.createRadialGradient(MAP_W * 0.28, MAP_H * 0.32, 20, MAP_W * 0.28, MAP_H * 0.32, 340);
        grad1.addColorStop(0, "rgba(139, 92, 246, 0.22)");
        grad1.addColorStop(1, "rgba(6, 9, 24, 0)");
        ctx.fillStyle = grad1;
        ctx.fillRect(0, 0, MAP_W, MAP_H);
        const grad2 = ctx.createRadialGradient(MAP_W * 0.74, MAP_H * 0.65, 20, MAP_W * 0.74, MAP_H * 0.65, 360);
        grad2.addColorStop(0, "rgba(6, 182, 212, 0.18)");
        grad2.addColorStop(1, "rgba(6, 9, 24, 0)");
        ctx.fillStyle = grad2;
        ctx.fillRect(0, 0, MAP_W, MAP_H);
        let starSeed = 777123;
        const starRand = () => {
          starSeed = starSeed * 1664525 + 1013904223 >>> 0;
          return starSeed / 4294967296;
        };
        const starColors = ["#ffffff", "#fef08a", "#bae6fd", "#f5d0fe"];
        for (let i = 0; i < 650; i++) {
          const rx = Math.floor(starRand() * MAP_W);
          const ry = Math.floor(starRand() * MAP_H);
          const sz = starRand() > 0.82 ? 3 : 2;
          ctx.fillStyle = starColors[i % starColors.length];
          ctx.fillRect(rx, ry, sz, sz);
        }
      } else if (isConstanzo) {
        ctx.fillStyle = "#c89b6e";
        ctx.fillRect(0, 0, MAP_W, MAP_H);
        const tile = 32;
        for (let gy = 0; gy < MAP_H; gy += tile) {
          for (let gx = 0; gx < MAP_W; gx += tile) {
            const alt = (gx / tile + gy / tile) % 2 === 0;
            ctx.fillStyle = alt ? "#d6ad82" : "#b88656";
            ctx.fillRect(gx, gy, tile, tile);
          }
        }
        ctx.strokeStyle = "rgba(78, 38, 18, 0.22)";
        ctx.lineWidth = 1;
        for (let gx = 0; gx < MAP_W; gx += tile) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, MAP_H);
          ctx.stroke();
        }
        for (let gy = 0; gy < MAP_H; gy += tile) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(MAP_W, gy);
          ctx.stroke();
        }
        ctx.fillStyle = "#a16207";
        ctx.beginPath();
        ctx.ellipse(MAP_W * 0.5, MAP_H * 0.54, MAP_W * 0.16, MAP_H * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#4e2612";
        ctx.beginPath();
        ctx.ellipse(MAP_W * 0.5, MAP_H * 0.54, MAP_W * 0.148, MAP_H * 0.106, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#c88d55";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(MAP_W * 0.48, MAP_H * 0.53, 32, 0.2, Math.PI * 1.4);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(MAP_W * 0.54, MAP_H * 0.55, 22, 1, Math.PI * 1.9);
        ctx.stroke();
      } else if (isTienda) {
        ctx.fillStyle = "#f3e3c6";
        ctx.fillRect(0, 0, MAP_W, MAP_H);
        const tile = 24;
        for (let gy = 0; gy < MAP_H; gy += tile) {
          for (let gx = 0; gx < MAP_W; gx += tile) {
            const alt = (gx / tile + gy / tile) % 2 === 0;
            ctx.fillStyle = alt ? "#f5e6cc" : "#a9754c";
            ctx.fillRect(gx, gy, tile, tile);
          }
        }
        ctx.strokeStyle = "rgba(74, 42, 20, 0.24)";
        ctx.lineWidth = 1;
        for (let gx = 0; gx < MAP_W; gx += tile) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, MAP_H);
          ctx.stroke();
        }
        for (let gy = 0; gy < MAP_H; gy += tile) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(MAP_W, gy);
          ctx.stroke();
        }
      } else if (isFierreros) {
        ctx.fillStyle = "#cbb89d";
        ctx.fillRect(0, 0, MAP_W, MAP_H);
        const tile = 28;
        for (let gy = 0; gy < MAP_H; gy += tile) {
          for (let gx = 0; gx < MAP_W; gx += tile) {
            const alt = (gx / tile + gy / tile) % 2 === 0;
            ctx.fillStyle = alt ? "#d4c3aa" : "#c0ac8e";
            ctx.fillRect(gx, gy, tile, tile);
          }
        }
        ctx.strokeStyle = "rgba(101, 82, 58, 0.15)";
        ctx.lineWidth = 1;
        for (let gx = 0; gx < MAP_W; gx += tile) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, MAP_H);
          ctx.stroke();
        }
        for (let gy = 0; gy < MAP_H; gy += tile) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(MAP_W, gy);
          ctx.stroke();
        }
      } else if (isUrban) {
        ctx.fillStyle = "#c8bda8";
        ctx.fillRect(0, 0, MAP_W, MAP_H);
        ctx.strokeStyle = "rgba(92, 76, 58, 0.14)";
        ctx.lineWidth = 1;
        for (let gx = 0; gx < MAP_W; gx += 24) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, MAP_H);
          ctx.stroke();
        }
        for (let gy = 0; gy < MAP_H; gy += 24) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(MAP_W, gy);
          ctx.stroke();
        }
        ctx.fillStyle = "#b4a892";
        ctx.beginPath();
        ctx.moveTo(1180 * sx, 640 * sy);
        ctx.lineTo(2340 * sx, 940 * sy);
        ctx.lineTo(2360 * sx, 2090 * sy);
        ctx.lineTo(1200 * sx, 2110 * sy);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#5c8f35";
        ctx.beginPath();
        ctx.moveTo(1380 * sx, 920 * sy);
        ctx.lineTo(2140 * sx, 1100 * sy);
        ctx.lineTo(2160 * sx, 1840 * sy);
        ctx.lineTo(1400 * sx, 1860 * sy);
        ctx.closePath();
        ctx.fill();
      } else {
        const pattern = ctx.createPattern(grassTileCanvas, "repeat");
        if (pattern) {
          ctx.fillStyle = pattern;
          ctx.fillRect(0, 0, MAP_W, MAP_H);
        } else {
          ctx.fillStyle = "#388e3c";
          ctx.fillRect(0, 0, MAP_W, MAP_H);
        }
      }
      const pts = track.points;
      const n = pts.length;
      const strokeLoop = (widthWorld, color) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = widthWorld * ((sx + sy) * 0.5);
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const px = pts[i].x * sx;
          const py = pts[i].y * sy;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      };
      const strokeOffset = (offset, color, widthPx) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = widthPx;
        ctx.lineJoin = "round";
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
          const px = (pts[i].x + pts[i].nx * offset) * sx;
          const py = (pts[i].y + pts[i].ny * offset) * sy;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      };
      if (isCosmic) {
        const rainbowColors = [
          "#ef4444",
          // red
          "#f97316",
          // orange
          "#facc15",
          // yellow
          "#22c55e",
          // green
          "#06b6d4",
          // cyan
          "#3b82f6",
          // blue
          "#a855f7"
          // violet
        ];
        for (let i = 0; i < n; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % n];
          if (a.isGap || b.isGap) {
            const prev = pts[(i - 1 + n) % n];
            if (!a.isGap && b.isGap) {
              ctx.strokeStyle = "#ff2e93";
              ctx.lineWidth = 6;
              ctx.beginPath();
              ctx.moveTo((a.x - a.nx * a.halfWidth) * sx, (a.y - a.ny * a.halfWidth) * sy);
              ctx.lineTo((a.x + a.nx * a.halfWidth) * sx, (a.y + a.ny * a.halfWidth) * sy);
              ctx.stroke();
            } else if (a.isGap && !b.isGap) {
              ctx.strokeStyle = "#22d3ee";
              ctx.lineWidth = 6;
              ctx.beginPath();
              ctx.moveTo((b.x - b.nx * b.halfWidth) * sx, (b.y - b.ny * b.halfWidth) * sy);
              ctx.lineTo((b.x + b.nx * b.halfWidth) * sx, (b.y + b.ny * b.halfWidth) * sy);
              ctx.stroke();
            } else if (prev.isGap && a.isGap) {
              ctx.fillStyle = i % 2 === 0 ? "rgba(56, 189, 248, 0.35)" : "rgba(244, 114, 182, 0.35)";
              ctx.fillRect(a.x * sx - 1, a.y * sy - 1, 2, 2);
            }
            continue;
          }
          const hwA = a.halfWidth;
          const hwB = b.halfWidth;
          if (a.hasGuardrail && b.hasGuardrail) {
            const rA = hwA + CURB_WIDTH;
            const rB = hwB + CURB_WIDTH;
            ctx.fillStyle = "#facc15";
            ctx.beginPath();
            ctx.moveTo((a.x - a.nx * rA) * sx, (a.y - a.ny * rA) * sy);
            ctx.lineTo((a.x + a.nx * rA) * sx, (a.y + a.ny * rA) * sy);
            ctx.lineTo((b.x + b.nx * rB) * sx, (b.y + b.ny * rB) * sy);
            ctx.lineTo((b.x - b.nx * rB) * sx, (b.y - b.ny * rB) * sy);
            ctx.closePath();
            ctx.fill();
          } else {
            const rA = hwA + 6;
            const rB = hwB + 6;
            ctx.fillStyle = i % 2 === 0 ? "#f43f5e" : "#f8fafc";
            ctx.beginPath();
            ctx.moveTo((a.x - a.nx * rA) * sx, (a.y - a.ny * rA) * sy);
            ctx.lineTo((a.x + a.nx * rA) * sx, (a.y + a.ny * rA) * sy);
            ctx.lineTo((b.x + b.nx * rB) * sx, (b.y + b.ny * rB) * sy);
            ctx.lineTo((b.x - b.nx * rB) * sx, (b.y - b.ny * rB) * sy);
            ctx.closePath();
            ctx.fill();
          }
          const baseColor = rainbowColors[i % rainbowColors.length];
          ctx.fillStyle = baseColor;
          ctx.beginPath();
          ctx.moveTo((a.x - a.nx * hwA) * sx, (a.y - a.ny * hwA) * sy);
          ctx.lineTo((a.x + a.nx * hwA) * sx, (a.y + a.ny * hwA) * sy);
          ctx.lineTo((b.x + b.nx * hwB) * sx, (b.y + b.ny * hwB) * sy);
          ctx.lineTo((b.x - b.nx * hwB) * sx, (b.y - b.ny * hwB) * sy);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo((a.x - a.nx * hwA) * sx, (a.y - a.ny * hwA) * sy);
          ctx.lineTo((a.x + a.nx * hwA) * sx, (a.y + a.ny * hwA) * sy);
          ctx.stroke();
          ctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(a.x * sx, a.y * sy);
          ctx.lineTo(b.x * sx, b.y * sy);
          ctx.stroke();
          if (a.hasGuardrail && i % 2 === 0) {
            for (const side of [-1, 1]) {
              const gx = (a.x + a.nx * side * (hwA + CURB_WIDTH * 0.55)) * sx;
              const gy = (a.y + a.ny * side * (hwA + CURB_WIDTH * 0.55)) * sy;
              ctx.fillStyle = "#ffffff";
              ctx.fillRect(gx - 2, gy - 2, 4, 4);
            }
          }
        }
      } else if (isConstanzo) {
        strokeLoop((hw + CURB_WIDTH + 64) * 2, "#92400e");
        strokeLoop((hw + CURB_WIDTH + 56) * 2, "#4a210d");
        strokeLoop((hw + CURB_WIDTH + 44) * 2, "#6b3216");
        for (let i = 0; i < n; i += 2) {
          const a = pts[i];
          const b = pts[(i + 1) % n];
          for (const side of [-1, 1]) {
            const rSwirl = hw + CURB_WIDTH + 34 + i % 4 * 4;
            ctx.strokeStyle = i % 4 === 0 ? "rgba(253, 224, 71, 0.35)" : "rgba(217, 155, 92, 0.48)";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo((a.x + a.nx * side * rSwirl) * sx, (a.y + a.ny * side * rSwirl) * sy);
            ctx.lineTo((b.x + b.nx * side * rSwirl) * sx, (b.y + b.ny * side * rSwirl) * sy);
            ctx.stroke();
          }
        }
        strokeLoop((hw + CURB_WIDTH + 10) * 2, "#b45309");
        strokeLoop((hw + CURB_WIDTH + 3) * 2, "#451a03");
        for (let i = 0; i < n; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % n];
          const mod = i % 3;
          const baseColor = mod === 0 ? "#dc2626" : mod === 1 ? "#fef3c7" : "#d97706";
          const shadeColor = mod === 0 ? "#991b1b" : mod === 1 ? "#e7d5a8" : "#92400e";
          for (const side of [-1, 1]) {
            const r0 = hw;
            const rMid = hw + CURB_WIDTH * 0.68;
            const r1 = hw + CURB_WIDTH;
            ctx.fillStyle = shadeColor;
            ctx.beginPath();
            ctx.moveTo((a.x + a.nx * side * rMid) * sx, (a.y + a.ny * side * rMid) * sy);
            ctx.lineTo((a.x + a.nx * side * r1) * sx, (a.y + a.ny * side * r1) * sy);
            ctx.lineTo((b.x + b.nx * side * r1) * sx, (b.y + b.ny * side * r1) * sy);
            ctx.lineTo((b.x + b.nx * side * rMid) * sx, (b.y + b.ny * side * rMid) * sy);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = baseColor;
            ctx.beginPath();
            ctx.moveTo((a.x + a.nx * side * r0) * sx, (a.y + a.ny * side * r0) * sy);
            ctx.lineTo((a.x + a.nx * side * rMid) * sx, (a.y + a.ny * side * rMid) * sy);
            ctx.lineTo((b.x + b.nx * side * rMid) * sx, (b.y + b.ny * side * rMid) * sy);
            ctx.lineTo((b.x + b.nx * side * r0) * sx, (b.y + b.ny * side * r0) * sy);
            ctx.closePath();
            ctx.fill();
          }
        }
        strokeLoop(hw * 2, "#4a2511");
        strokeLoop((hw - 10) * 2, "#5c3018");
        strokeLoop((hw - 24) * 2, "#6b3a1e");
        strokeOffset(-(hw - 6), "#fde68a", 2.2);
        strokeOffset(hw - 6, "#fde68a", 2.2);
      } else if (isTienda) {
        strokeOffset(-(hw + CURB_WIDTH + 24), "rgba(54, 24, 8, 0.72)", 6);
        strokeOffset(hw + CURB_WIDTH + 24, "rgba(54, 24, 8, 0.72)", 6);
        strokeOffset(-(hw + CURB_WIDTH + 3), "rgba(69, 26, 3, 0.45)", 3);
        strokeOffset(hw + CURB_WIDTH + 3, "rgba(69, 26, 3, 0.45)", 3);
        for (let i = 0; i < n; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % n];
          const isRed = i % 2 === 0;
          const baseColor = isRed ? "#dc2626" : "#f8fafc";
          const hiColor = isRed ? "#ef4444" : "#ffffff";
          const shadeColor = isRed ? "#991b1b" : "#cbd5e1";
          for (const side of [-1, 1]) {
            const r0 = hw;
            const rMid = hw + CURB_WIDTH * 0.68;
            const r1 = hw + CURB_WIDTH;
            ctx.fillStyle = shadeColor;
            ctx.beginPath();
            ctx.moveTo((a.x + a.nx * side * rMid) * sx, (a.y + a.ny * side * rMid) * sy);
            ctx.lineTo((a.x + a.nx * side * r1) * sx, (a.y + a.ny * side * r1) * sy);
            ctx.lineTo((b.x + b.nx * side * r1) * sx, (b.y + b.ny * side * r1) * sy);
            ctx.lineTo((b.x + b.nx * side * rMid) * sx, (b.y + b.ny * side * rMid) * sy);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = baseColor;
            ctx.beginPath();
            ctx.moveTo((a.x + a.nx * side * r0) * sx, (a.y + a.ny * side * r0) * sy);
            ctx.lineTo((a.x + a.nx * side * rMid) * sx, (a.y + a.ny * side * rMid) * sy);
            ctx.lineTo((b.x + b.nx * side * rMid) * sx, (b.y + b.ny * side * rMid) * sy);
            ctx.lineTo((b.x + b.nx * side * r0) * sx, (b.y + b.ny * side * r0) * sy);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = hiColor;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo((a.x + a.nx * side * (r0 + 3)) * sx, (a.y + a.ny * side * (r0 + 3)) * sy);
            ctx.lineTo((b.x + b.nx * side * (r0 + 3)) * sx, (b.y + b.ny * side * (r0 + 3)) * sy);
            ctx.stroke();
          }
        }
        strokeOffset(-40, "rgba(69, 26, 3, 0.08)", 7);
        strokeOffset(40, "rgba(69, 26, 3, 0.08)", 7);
      } else if (isFierreros) {
        strokeLoop((hw + CURB_WIDTH + 66) * 2, "#9a8b78");
        strokeLoop((hw + CURB_WIDTH + 58) * 2, "#78716c");
        strokeLoop((hw + CURB_WIDTH + 50) * 2, "#8c847c");
        const railCenterOff = hw + CURB_WIDTH + 34;
        const tieHalf = 14;
        for (let i = 0; i < n; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % n];
          for (let sub = 0; sub < 2; sub++) {
            const t = sub * 0.5;
            const px = a.x + (b.x - a.x) * t;
            const py = a.y + (b.y - a.y) * t;
            for (const side of [-1, 1]) {
              const innerR = railCenterOff - tieHalf;
              const outerR = railCenterOff + tieHalf;
              ctx.strokeStyle = "#5c3a21";
              ctx.lineWidth = 3.2;
              ctx.beginPath();
              ctx.moveTo((px + a.nx * side * innerR) * sx, (py + a.ny * side * innerR) * sy);
              ctx.lineTo((px + a.nx * side * outerR) * sx, (py + a.ny * side * outerR) * sy);
              ctx.stroke();
            }
          }
        }
        const railHalfGauge = 8.5;
        for (const side of [-1, 1]) {
          const rInner = side * (railCenterOff - railHalfGauge);
          const rOuter = side * (railCenterOff + railHalfGauge);
          strokeOffset(rInner, "#334155", 3.4);
          strokeOffset(rInner, "#e2e8f0", 1.6);
          strokeOffset(rOuter, "#334155", 3.4);
          strokeOffset(rOuter, "#e2e8f0", 1.6);
        }
        strokeLoop((hw + CURB_WIDTH + 10) * 2, "#64748b");
        const fierrerosCurbBase = ["#ef4444", "#facc15", "#06b6d4", "#f97316", "#f8fafc"];
        const fierrerosCurbShade = ["#b91c1c", "#ca8a04", "#0e7490", "#c2410c", "#cbd5e1"];
        for (let i = 0; i < n; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % n];
          const ci = i % fierrerosCurbBase.length;
          const baseColor = fierrerosCurbBase[ci];
          const shadeColor = fierrerosCurbShade[ci];
          for (const side of [-1, 1]) {
            const r0 = hw;
            const rMid = hw + CURB_WIDTH * 0.68;
            const r1 = hw + CURB_WIDTH;
            ctx.fillStyle = shadeColor;
            ctx.beginPath();
            ctx.moveTo((a.x + a.nx * side * rMid) * sx, (a.y + a.ny * side * rMid) * sy);
            ctx.lineTo((a.x + a.nx * side * r1) * sx, (a.y + a.ny * side * r1) * sy);
            ctx.lineTo((b.x + b.nx * side * r1) * sx, (b.y + b.ny * side * r1) * sy);
            ctx.lineTo((b.x + b.nx * side * rMid) * sx, (b.y + b.ny * side * rMid) * sy);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = baseColor;
            ctx.beginPath();
            ctx.moveTo((a.x + a.nx * side * r0) * sx, (a.y + a.ny * side * r0) * sy);
            ctx.lineTo((a.x + a.nx * side * rMid) * sx, (a.y + a.ny * side * rMid) * sy);
            ctx.lineTo((b.x + b.nx * side * rMid) * sx, (b.y + b.ny * side * rMid) * sy);
            ctx.lineTo((b.x + b.nx * side * r0) * sx, (b.y + b.ny * side * r0) * sy);
            ctx.closePath();
            ctx.fill();
          }
        }
        strokeLoop(hw * 2, "#334155");
        strokeLoop((hw - 10) * 2, "#3f4b5b");
        strokeLoop((hw - 24) * 2, "#475569");
        strokeOffset(-(hw - 6), "#f8fafc", 2);
        strokeOffset(hw - 6, "#f8fafc", 2);
      } else if (isUrban) {
        strokeLoop((hw + CURB_WIDTH + 74) * 2, "#9ca3af");
        strokeLoop((hw + CURB_WIDTH + 66) * 2, "#d8d4cc");
        strokeOffset(-(hw + CURB_WIDTH + 54), "rgba(30, 27, 24, 0.62)", 5);
        strokeOffset(hw + CURB_WIDTH + 54, "rgba(30, 27, 24, 0.62)", 5);
        strokeLoop((hw + CURB_WIDTH + 6) * 2, "#4b5563");
        for (let i = 0; i < n; i += 2) {
          const p = pts[i];
          for (const side of [-1, 1]) {
            const rIn = hw + CURB_WIDTH + 6;
            const rOut = hw + CURB_WIDTH + 64;
            ctx.strokeStyle = "rgba(100, 116, 139, 0.28)";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo((p.x + p.nx * side * rIn) * sx, (p.y + p.ny * side * rIn) * sy);
            ctx.lineTo((p.x + p.nx * side * rOut) * sx, (p.y + p.ny * side * rOut) * sy);
            ctx.stroke();
          }
        }
        for (let i = 0; i < n; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % n];
          const isRed = i % 2 === 0;
          const baseColor = isRed ? "#dc2626" : "#f8fafc";
          const hiColor = isRed ? "#ef4444" : "#ffffff";
          const shadeColor = isRed ? "#991b1b" : "#cbd5e1";
          for (const side of [-1, 1]) {
            const r0 = hw;
            const rMid = hw + CURB_WIDTH * 0.68;
            const r1 = hw + CURB_WIDTH;
            ctx.fillStyle = shadeColor;
            ctx.beginPath();
            ctx.moveTo((a.x + a.nx * side * rMid) * sx, (a.y + a.ny * side * rMid) * sy);
            ctx.lineTo((a.x + a.nx * side * r1) * sx, (a.y + a.ny * side * r1) * sy);
            ctx.lineTo((b.x + b.nx * side * r1) * sx, (b.y + b.ny * side * r1) * sy);
            ctx.lineTo((b.x + b.nx * side * rMid) * sx, (b.y + b.ny * side * rMid) * sy);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = baseColor;
            ctx.beginPath();
            ctx.moveTo((a.x + a.nx * side * r0) * sx, (a.y + a.ny * side * r0) * sy);
            ctx.lineTo((a.x + a.nx * side * rMid) * sx, (a.y + a.ny * side * rMid) * sy);
            ctx.lineTo((b.x + b.nx * side * rMid) * sx, (b.y + b.ny * side * rMid) * sy);
            ctx.lineTo((b.x + b.nx * side * r0) * sx, (b.y + b.ny * side * r0) * sy);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = hiColor;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo((a.x + a.nx * side * (r0 + 3)) * sx, (a.y + a.ny * side * (r0 + 3)) * sy);
            ctx.lineTo((b.x + b.nx * side * (r0 + 3)) * sx, (b.y + b.ny * side * (r0 + 3)) * sy);
            ctx.stroke();
          }
        }
        strokeLoop(hw * 2, "#414b59");
        strokeLoop((hw - 10) * 2, "#4d5868");
        strokeLoop((hw - 24) * 2, "#586475");
        const drawAsphaltChevronPair = (ptIdx, latOffset) => {
          const pt = pts[(ptIdx % n + n) % n];
          for (let k = 0; k < 2; k++) {
            const alongShift = k * 24;
            const cx = pt.x + pt.nx * latOffset + pt.tx * alongShift;
            const cy = pt.y + pt.ny * latOffset + pt.ty * alongShift;
            const tipX = cx + pt.tx * 16;
            const tipY = cy + pt.ty * 16;
            const wingL_X = cx - pt.tx * 8 - pt.nx * 22;
            const wingL_Y = cy - pt.ty * 8 - pt.ny * 22;
            const wingR_X = cx - pt.tx * 8 + pt.nx * 22;
            const wingR_Y = cy - pt.ty * 8 + pt.ny * 22;
            ctx.strokeStyle = "rgba(241, 245, 249, 0.88)";
            ctx.lineWidth = 4.2;
            ctx.lineCap = "butt";
            ctx.lineJoin = "miter";
            ctx.beginPath();
            ctx.moveTo(wingL_X * sx, wingL_Y * sy);
            ctx.lineTo(tipX * sx, tipY * sy);
            ctx.lineTo(wingR_X * sx, wingR_Y * sy);
            ctx.stroke();
          }
        };
        const chevronDeltas = [2, 11, 20, 52, 82, 118, 162, 188];
        for (const delta of chevronDeltas) {
          drawAsphaltChevronPair(track.startIndex + delta, -46);
          drawAsphaltChevronPair(track.startIndex + delta, 46);
        }
      } else {
        strokeLoop((hw + CURB_WIDTH + 34) * 2, "#2f7d32");
        strokeLoop((hw + CURB_WIDTH + 22) * 2, "#a38258");
        strokeLoop((hw + CURB_WIDTH + 14) * 2, "#b69468");
        strokeLoop((hw + CURB_WIDTH + 3) * 2, "#3b2e1e");
        for (let i = 0; i < n; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % n];
          const isRed = i % 2 === 0;
          const baseColor = isRed ? "#dc2626" : "#f1f5f9";
          const hiColor = isRed ? "#ef4444" : "#ffffff";
          const shadeColor = isRed ? "#991b1b" : "#cbd5e1";
          for (const side of [-1, 1]) {
            const r0 = hw;
            const rMid = hw + CURB_WIDTH * 0.68;
            const r1 = hw + CURB_WIDTH;
            ctx.fillStyle = shadeColor;
            ctx.beginPath();
            ctx.moveTo((a.x + a.nx * side * rMid) * sx, (a.y + a.ny * side * rMid) * sy);
            ctx.lineTo((a.x + a.nx * side * r1) * sx, (a.y + a.ny * side * r1) * sy);
            ctx.lineTo((b.x + b.nx * side * r1) * sx, (b.y + b.ny * side * r1) * sy);
            ctx.lineTo((b.x + b.nx * side * rMid) * sx, (b.y + b.ny * side * rMid) * sy);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = baseColor;
            ctx.beginPath();
            ctx.moveTo((a.x + a.nx * side * r0) * sx, (a.y + a.ny * side * r0) * sy);
            ctx.lineTo((a.x + a.nx * side * rMid) * sx, (a.y + a.ny * side * rMid) * sy);
            ctx.lineTo((b.x + b.nx * side * rMid) * sx, (b.y + b.ny * side * rMid) * sy);
            ctx.lineTo((b.x + b.nx * side * r0) * sx, (b.y + b.ny * side * r0) * sy);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = hiColor;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo((a.x + a.nx * side * (r0 + 3)) * sx, (a.y + a.ny * side * (r0 + 3)) * sy);
            ctx.lineTo((b.x + b.nx * side * (r0 + 3)) * sx, (b.y + b.ny * side * (r0 + 3)) * sy);
            ctx.stroke();
          }
        }
        strokeLoop(hw * 2, "#374151");
        strokeLoop((hw - 9) * 2, "#4b5563");
        strokeLoop((hw - 22) * 2, "#566274");
      }
      if (!isCosmic && !isTienda) {
        strokeOffset(-42, "rgba(30, 41, 59, 0.24)", 9);
        strokeOffset(42, "rgba(30, 41, 59, 0.24)", 9);
        strokeOffset(-28, "rgba(203, 213, 225, 0.08)", 4);
        strokeOffset(28, "rgba(203, 213, 225, 0.08)", 4);
        let grainSeed = 133791;
        const grainRand = () => {
          grainSeed = grainSeed * 1664525 + 1013904223 >>> 0;
          return grainSeed / 4294967296;
        };
        for (let i = 0; i < n; i++) {
          const p = pts[i];
          if (i % 2 === 0) {
            ctx.strokeStyle = "rgba(255, 255, 255, 0.075)";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo((p.x - p.nx * (hw - 14)) * sx, (p.y - p.ny * (hw - 14)) * sy);
            ctx.lineTo((p.x + p.nx * (hw - 14)) * sx, (p.y + p.ny * (hw - 14)) * sy);
            ctx.stroke();
          }
          for (let g = 0; g < 10; g++) {
            const lat = (grainRand() * 2 - 1) * (hw - 12);
            const along = (grainRand() - 0.5) * 44;
            const gx = (p.x + p.nx * lat + p.tx * along) * sx;
            const gy = (p.y + p.ny * lat + p.ty * along) * sy;
            ctx.fillStyle = grainRand() > 0.5 ? "rgba(226, 232, 240, 0.14)" : "rgba(15, 23, 42, 0.2)";
            ctx.fillRect(gx, gy, 2, 2);
          }
        }
        strokeOffset(-(hw - 6), "#f8fafc", 3);
        strokeOffset(hw - 6, "#f8fafc", 3);
        if (!isUrban) {
          for (let i = 0; i < n; i += 2) {
            const a = pts[i];
            const b = pts[(i + 1) % n];
            ctx.strokeStyle = "rgba(15, 23, 42, 0.35)";
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(a.x * sx, a.y * sy);
            ctx.lineTo(b.x * sx, b.y * sy);
            ctx.stroke();
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(a.x * sx, a.y * sy);
            ctx.lineTo(b.x * sx, b.y * sy);
            ctx.stroke();
          }
        }
      }
      if (isUrban) {
        const cwIdx = (track.startIndex + 114) % n;
        const cwPt = pts[cwIdx];
        const cwStripes = 7;
        const cwLen = 34;
        const cwSpan = (hw - 8) * 2;
        const stripePitch = cwSpan / cwStripes;
        const stripeW = stripePitch * 0.56;
        ctx.fillStyle = "#facc15";
        for (let s = 0; s < cwStripes; s++) {
          const latCenter = -(hw - 8) + (s + 0.5) * stripePitch;
          const lat0 = latCenter - stripeW * 0.5;
          const lat1 = latCenter + stripeW * 0.5;
          const along0 = -cwLen * 0.5;
          const along1 = cwLen * 0.5;
          ctx.beginPath();
          ctx.moveTo((cwPt.x + cwPt.tx * along0 + cwPt.nx * lat0) * sx, (cwPt.y + cwPt.ty * along0 + cwPt.ny * lat0) * sy);
          ctx.lineTo((cwPt.x + cwPt.tx * along1 + cwPt.nx * lat0) * sx, (cwPt.y + cwPt.ty * along1 + cwPt.ny * lat0) * sy);
          ctx.lineTo((cwPt.x + cwPt.tx * along1 + cwPt.nx * lat1) * sx, (cwPt.y + cwPt.ty * along1 + cwPt.ny * lat1) * sy);
          ctx.lineTo((cwPt.x + cwPt.tx * along0 + cwPt.nx * lat1) * sx, (cwPt.y + cwPt.ty * along0 + cwPt.ny * lat1) * sy);
          ctx.closePath();
          ctx.fill();
        }
      }
      for (const pad of track.boostPads) {
        const hl = pad.halfLen;
        const hwPad = pad.halfWidth;
        const toMap = (along, lat) => [
          (pad.x + pad.tx * along + pad.nx * lat) * sx,
          (pad.y + pad.ty * along + pad.ny * lat) * sy
        ];
        ctx.fillStyle = pad.mega ? "rgba(250, 204, 21, 0.45)" : "rgba(34, 211, 238, 0.38)";
        ctx.beginPath();
        const [ax0, ay0] = toMap(-hl - 6, -hwPad - 6);
        const [ax1, ay1] = toMap(hl + 6, -hwPad - 6);
        const [ax2, ay2] = toMap(hl + 6, hwPad + 6);
        const [ax3, ay3] = toMap(-hl - 6, hwPad + 6);
        ctx.moveTo(ax0, ay0);
        ctx.lineTo(ax1, ay1);
        ctx.lineTo(ax2, ay2);
        ctx.lineTo(ax3, ay3);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#0b1220";
        ctx.beginPath();
        const [bx0, by0] = toMap(-hl, -hwPad);
        const [bx1, by1] = toMap(hl, -hwPad);
        const [bx2, by2] = toMap(hl, hwPad);
        const [bx3, by3] = toMap(-hl, hwPad);
        ctx.moveTo(bx0, by0);
        ctx.lineTo(bx1, by1);
        ctx.lineTo(bx2, by2);
        ctx.lineTo(bx3, by3);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = pad.mega ? "#fde047" : "#22d3ee";
        ctx.lineWidth = 2.2;
        ctx.stroke();
        const chevColors = pad.mega ? ["#ff2e93", "#f97316", "#fde047"] : ["#06b6d4", "#4ade80", "#fde047"];
        const chevOffsets = [-hl * 0.56, 0, hl * 0.56];
        for (let c = 0; c < 3; c++) {
          const baseA = chevOffsets[c];
          const tipA = baseA + hl * 0.34;
          const tailA = baseA - hl * 0.16;
          const innerTipA = baseA + hl * 0.16;
          const wSpan = hwPad * 0.78;
          const [pL0x, pL0y] = toMap(tailA, -wSpan);
          const [pTipX, pTipY] = toMap(tipA, 0);
          const [pR0x, pR0y] = toMap(tailA, wSpan);
          const [pR1x, pR1y] = toMap(tailA - hl * 0.12, wSpan);
          const [pInX, pInY] = toMap(innerTipA, 0);
          const [pL1x, pL1y] = toMap(tailA - hl * 0.12, -wSpan);
          ctx.fillStyle = chevColors[c];
          ctx.beginPath();
          ctx.moveTo(pL0x, pL0y);
          ctx.lineTo(pTipX, pTipY);
          ctx.lineTo(pR0x, pR0y);
          ctx.lineTo(pR1x, pR1y);
          ctx.lineTo(pInX, pInY);
          ctx.lineTo(pL1x, pL1y);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          const [wLx, wLy] = toMap(tailA - hl * 0.04, -wSpan * 0.65);
          const [wTx, wTy] = toMap(tipA - hl * 0.05, 0);
          const [wRx, wRy] = toMap(tailA - hl * 0.04, wSpan * 0.65);
          ctx.moveTo(wLx, wLy);
          ctx.lineTo(wTx, wTy);
          ctx.lineTo(wRx, wRy);
          ctx.stroke();
        }
      }
      for (const ramp of track.jumpRamps) {
        const hl = ramp.halfLen;
        const hwR = ramp.halfWidth;
        const toMap = (along, lat) => [
          (ramp.x + ramp.tx * along + ramp.nx * lat) * sx,
          (ramp.y + ramp.ty * along + ramp.ny * lat) * sy
        ];
        ctx.fillStyle = "#1e1b4b";
        ctx.beginPath();
        const [rx0, ry0] = toMap(-hl, -hwR);
        const [rx1, ry1] = toMap(hl, -hwR);
        const [rx2, ry2] = toMap(hl, hwR);
        const [rx3, ry3] = toMap(-hl, hwR);
        ctx.moveTo(rx0, ry0);
        ctx.lineTo(rx1, ry1);
        ctx.lineTo(rx2, ry2);
        ctx.lineTo(rx3, ry3);
        ctx.closePath();
        ctx.fill();
        const bands = ["#a855f7", "#ec4899", "#f97316", "#fde047", "#22d3ee"];
        for (let b = 0; b < bands.length; b++) {
          const a0 = -hl + b / bands.length * (hl * 2);
          const a1 = -hl + (b + 1) / bands.length * (hl * 2);
          ctx.fillStyle = bands[b];
          ctx.beginPath();
          const [x0, y0] = toMap(a0, -hwR * 0.92);
          const [x1, y1] = toMap(a1, -hwR * 0.92);
          const [x2, y2] = toMap(a1, hwR * 0.92);
          const [x3, y3] = toMap(a0, hwR * 0.92);
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.lineTo(x3, y3);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        const [lx0, ly0] = toMap(hl, -hwR);
        const [lx1, ly1] = toMap(hl, hwR);
        ctx.moveTo(lx0, ly0);
        ctx.lineTo(lx1, ly1);
        ctx.stroke();
      }
      const sf = pts[track.startIndex];
      const rows = 3;
      const cols = isCosmic ? 18 : 14;
      const cellW = 14;
      const cellH = hw * 2 / cols;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const isWhite = (r + c) % 2 === 0;
          const along0 = (r - rows / 2) * cellW;
          const along1 = along0 + cellW;
          const lat0 = -hw + c * cellH;
          const lat1 = lat0 + cellH;
          ctx.fillStyle = isWhite ? "#ffffff" : "#111827";
          ctx.beginPath();
          ctx.moveTo((sf.x + sf.tx * along0 + sf.nx * lat0) * sx, (sf.y + sf.ty * along0 + sf.ny * lat0) * sy);
          ctx.lineTo((sf.x + sf.tx * along1 + sf.nx * lat0) * sx, (sf.y + sf.ty * along1 + sf.ny * lat0) * sy);
          ctx.lineTo((sf.x + sf.tx * along1 + sf.nx * lat1) * sx, (sf.y + sf.ty * along1 + sf.ny * lat1) * sy);
          ctx.lineTo((sf.x + sf.tx * along0 + sf.nx * lat1) * sx, (sf.y + sf.ty * along0 + sf.ny * lat1) * sy);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
      ctx.lineWidth = 2.5;
      for (let slotIdx = 0; slotIdx < 8; slotIdx++) {
        const back = 48 + slotIdx * 38;
        const lat = slotIdx % 2 === 0 ? -52 : 52;
        const cx = sf.x - sf.tx * back + sf.nx * lat;
        const cy = sf.y - sf.ty * back + sf.ny * lat;
        const fx = sf.tx * 20;
        const fy = sf.ty * 20;
        const rx = sf.nx * 20;
        const ry = sf.ny * 20;
        ctx.beginPath();
        ctx.moveTo((cx + fx - rx) * sx, (cy + fy - ry) * sy);
        ctx.lineTo((cx + fx + rx) * sx, (cy + fy + ry) * sy);
        ctx.lineTo((cx - fx * 0.4 + rx) * sx, (cy - fy * 0.4 + ry) * sy);
        ctx.stroke();
      }
      const data = ctx.getImageData(0, 0, MAP_W, MAP_H);
      return new Uint32Array(data.data.buffer);
    }
    resize(width, height) {
      this.setViewport(0, 0, width, height);
    }
    setViewport(x, y, width, height) {
      this.viewX = Math.round(x);
      this.viewY = Math.round(y);
      this.viewW = Math.max(1, Math.round(width));
      this.viewH = Math.max(1, Math.round(height));
      this.horizonY = this.viewY + Math.round(this.viewH * HORIZON_NORM);
      const maxFocalForWidth = this.viewW * 0.62;
      this.focalScreen = Math.min(
        Math.max(this.viewH * FOCAL_NORM, this.viewW * 0.34),
        maxFocalForWidth
      );
      const skyH = this.horizonY - this.viewY + 2;
      this.skySprite.setPosition(this.viewX, this.viewY);
      this.skySprite.setSize(this.viewW, skyH);
      const skySrc = this.skySprite.texture.getSourceImage();
      const rawTexH = skySrc?.height || 0;
      const texH = rawTexH > 64 ? rawTexH : 1024;
      const skyScale = skyH / texH;
      this.skySprite.setTileScale(skyScale, skyScale);
      const groundH = Math.max(1, this.viewY + this.viewH - this.horizonY);
      this.groundImage.setPosition(this.viewX, this.horizonY);
      this.groundImage.setDisplaySize(this.viewW, groundH);
    }
    getHorizonY() {
      return this.horizonY;
    }
    getViewSize() {
      return { width: this.viewW, height: this.viewH };
    }
    getViewport() {
      return { x: this.viewX, y: this.viewY, width: this.viewW, height: this.viewH };
    }
    getCameraState() {
      return {
        camX: this.camX,
        camY: this.camY,
        camZ: this.camZ,
        camAngle: this.camAngle,
        cosA: this.cosA,
        sinA: this.sinA,
        rightX: this.rightX,
        rightY: this.rightY,
        viewX: this.viewX,
        viewY: this.viewY,
        viewW: this.viewW,
        viewH: this.viewH,
        horizonY: this.horizonY,
        focalScreen: this.focalScreen
      };
    }
    renderGround(camX, camY, camAngle, camZ = CAM_HEIGHT) {
      this.camX = camX;
      this.camY = camY;
      this.camZ = camZ;
      this.camAngle = camAngle;
      this.cosA = Math.cos(camAngle);
      this.sinA = Math.sin(camAngle);
      this.rightX = -this.sinA;
      this.rightY = this.cosA;
      const skyTexW = this.skySprite.texture.getSourceImage().width || 2048;
      const normAngle = (camAngle % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      this.skySprite.tilePositionX = normAngle / (Math.PI * 2) * skyTexW * 2;
      const groundScreenH = Math.max(1, this.viewY + this.viewH - this.horizonY);
      const scaleYBufToScreen = groundScreenH / BUF_H;
      const scaleXBufToScreen = this.viewW / BUF_W;
      const halfBufW = BUF_W * 0.5;
      const mapScaleX = MAP_W / this.worldW;
      const mapScaleY = MAP_H / this.worldH;
      const worldW = this.worldW;
      const worldH = this.worldH;
      const isCosmic = this.theme === "cosmic_arcoiris";
      const isUrban = this.theme === "urban_slp";
      const isConstanzo = this.theme === "chocolate_constanzo";
      const isTienda = this.theme === "tienda_constanzo";
      const isFierreros = this.theme === "tianguis_fierreros";
      const mapPixels = this.mapPixels;
      const grassPixels = this.grassPixels;
      const grassMaskX = this.grassW - 1;
      const grassMaskY = this.grassH - 1;
      const grassW = this.grassW;
      const out32 = this.out32;
      const hazeR = isCosmic ? 28 : isTienda ? 236 : isConstanzo ? 175 : 185;
      const hazeG = isCosmic ? 18 : isTienda ? 218 : isConstanzo ? 118 : 232;
      const hazeB = isCosmic ? 58 : isTienda ? 188 : isConstanzo ? 68 : 248;
      for (let y = 0; y < BUF_H; y++) {
        const dyScreen = (y + 0.85) * scaleYBufToScreen;
        const dist = camZ * this.focalScreen / dyScreen;
        const worldPerBufX = dist * scaleXBufToScreen / this.focalScreen;
        const stepX = this.rightX * worldPerBufX;
        const stepY = this.rightY * worldPerBufX;
        let wx = camX + this.cosA * dist - stepX * halfBufW;
        let wy = camY + this.sinA * dist - stepY * halfBufW;
        const rowOff = y * BUF_W;
        const haze = y < 7 ? (7 - y) / 14 : 0;
        for (let x = 0; x < BUF_W; x++) {
          let color;
          if (wx >= 0 && wx < worldW && wy >= 0 && wy < worldH) {
            const mx = wx * mapScaleX | 0;
            const my = wy * mapScaleY | 0;
            color = mapPixels[my * MAP_W + mx];
          } else if (isCosmic) {
            const h = (wx * 0.12 | 0) * 73856093 ^ (wy * 0.12 | 0) * 19349663;
            color = (h & 255) === 0 ? 4293851647 : 4279765254;
          } else if (isTienda) {
            const alt = (wx * 0.018 | 0) + (wy * 0.018 | 0) & 1;
            color = alt ? 4291618549 : 4283200937;
          } else if (isConstanzo) {
            color = 4283860664;
          } else if (isFierreros) {
            color = 4288526539;
          } else if (isUrban) {
            color = 4288459714;
          } else {
            const gx = (wx * 0.45 | 0) & grassMaskX;
            const gy = (wy * 0.45 | 0) & grassMaskY;
            color = grassPixels[gy * grassW + gx];
          }
          if (haze > 0) {
            const r = color & 255;
            const g = color >> 8 & 255;
            const b = color >> 16 & 255;
            const nr = r + (hazeR - r) * haze | 0;
            const ng = g + (hazeG - g) * haze | 0;
            const nb = b + (hazeB - b) * haze | 0;
            color = 4278190080 | nb << 16 | ng << 8 | nr;
          }
          out32[rowOff + x] = color;
          wx += stepX;
          wy += stepY;
        }
      }
      this.ctx.putImageData(this.imgData, 0, 0);
      this.canvasTex.refresh();
    }
    project(wx, wy, wz = 0) {
      const rx = wx - this.camX;
      const ry = wy - this.camY;
      const depth = rx * this.cosA + ry * this.sinA;
      if (depth <= 12 || depth > 2400) {
        return { visible: false, screenX: -9999, screenY: -9999, scale: 0, depth };
      }
      const lat = rx * this.rightX + ry * this.rightY;
      const invDepth = this.focalScreen / depth;
      const screenX = this.viewX + this.viewW * 0.5 + lat * invDepth;
      const screenY = this.horizonY + (this.camZ - wz) * invDepth;
      const margin = Math.max(180, 260 * (invDepth / 6));
      if (screenX < this.viewX - margin || screenX > this.viewX + this.viewW + margin) {
        return { visible: false, screenX, screenY, scale: invDepth, depth };
      }
      return {
        visible: true,
        screenX,
        screenY,
        scale: invDepth,
        depth
      };
    }
    destroy() {
      this.skySprite.destroy();
      this.groundImage.destroy();
    }
  };

  // vendor/pillowfort/audio.ts
  function clamp01(v) {
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
  }
  async function readSavedMute(key) {
    const val = await loadState(key, null);
    return typeof val === "boolean" ? val : null;
  }
  function writeSavedMute(key, muted) {
    void saveState(key, muted);
  }
  function createAudio(options = {}) {
    let bgmVolume = clamp01(options.bgmVolume ?? 0.5);
    let sfxVolume = clamp01(options.sfxVolume ?? 0.8);
    let muted = Boolean(options.muted ?? false);
    const muteStorageKey = options.muteStorageKey;
    const defaultSfxMinGapMs = Math.max(0, options.defaultSfxMinGapMs ?? 40);
    const now = options.now ?? (() => performance.now());
    let ctx = null;
    let masterGain = null;
    let bgmGain = null;
    let sfxGain = null;
    let disposed = false;
    let muteExplicitlySet = false;
    const rawBytes = /* @__PURE__ */ new Map();
    const decoded = /* @__PURE__ */ new Map();
    const pendingLoads = /* @__PURE__ */ new Map();
    const registeredKeys = /* @__PURE__ */ new Set();
    const pendingDecodes = /* @__PURE__ */ new Map();
    const lastSfxAt = /* @__PURE__ */ new Map();
    let currentBgm = null;
    let pendingBgm = null;
    let loadingBgmKey = null;
    let bgmGeneration = 0;
    if (muteStorageKey) {
      void readSavedMute(muteStorageKey).then((saved) => {
        if (!disposed && !muteExplicitlySet && saved !== null) {
          muted = saved;
          syncGains();
        }
      });
    }
    function syncGains() {
      if (masterGain) masterGain.gain.value = muted ? 0 : 1;
      if (bgmGain) bgmGain.gain.value = bgmVolume;
      if (sfxGain) sfxGain.gain.value = sfxVolume;
    }
    function ensureContext() {
      if (disposed) return null;
      if (ctx) return ctx;
      const ctor = options.createContext ?? (() => {
        const AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!AudioCtx) throw new Error("AudioContext unavailable");
        return new AudioCtx();
      });
      try {
        ctx = ctor();
        masterGain = ctx.createGain();
        bgmGain = ctx.createGain();
        sfxGain = ctx.createGain();
        bgmGain.connect(masterGain);
        sfxGain.connect(masterGain);
        masterGain.connect(ctx.destination);
        syncGains();
        return ctx;
      } catch {
        ctx = null;
        return null;
      }
    }
    async function fetchBytes(url) {
      try {
        const res = await fetch(String(url));
        if (!res.ok) return null;
        return await res.arrayBuffer();
      } catch {
        return null;
      }
    }
    async function resolveBuffer(keyOrUrl) {
      if (disposed) return null;
      const cached = decoded.get(keyOrUrl);
      if (cached) return cached;
      const inflight = pendingDecodes.get(keyOrUrl);
      if (inflight) return inflight;
      const task = (async () => {
        try {
          const pendingLoad = pendingLoads.get(keyOrUrl);
          if (pendingLoad) {
            await pendingLoad;
            if (disposed) return null;
            const afterLoad = decoded.get(keyOrUrl);
            if (afterLoad) return afterLoad;
          }
          const audioCtx = ensureContext();
          if (!audioCtx) return null;
          let bytes = rawBytes.get(keyOrUrl);
          if (!bytes) {
            if (registeredKeys.has(keyOrUrl)) return null;
            const fetched = await fetchBytes(keyOrUrl);
            if (!fetched || disposed) return null;
            bytes = fetched;
          }
          const buf = await audioCtx.decodeAudioData(bytes.slice(0));
          if (disposed) return null;
          rawBytes.delete(keyOrUrl);
          decoded.set(keyOrUrl, buf);
          return buf;
        } catch {
          rawBytes.delete(keyOrUrl);
          return null;
        } finally {
          pendingDecodes.delete(keyOrUrl);
        }
      })();
      pendingDecodes.set(keyOrUrl, task);
      return task;
    }
    function stopBgm(fadeMs = 0) {
      bgmGeneration++;
      pendingBgm = null;
      loadingBgmKey = null;
      if (!currentBgm) return;
      const active = currentBgm;
      currentBgm = null;
      try {
        if (fadeMs > 0 && ctx && active.gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          active.gain.gain.cancelScheduledValues?.(t);
          active.gain.gain.setValueAtTime?.(active.gain.gain.value, t);
          active.gain.gain.linearRampToValueAtTime(0, t + fadeMs / 1e3);
          active.source.stop(t + fadeMs / 1e3);
        } else {
          active.source.stop();
        }
      } catch {
      }
    }
    function startBgmNow(key, opts, gen) {
      loadingBgmKey = key;
      void resolveBuffer(key).then((buffer) => {
        if (gen === bgmGeneration && loadingBgmKey === key) {
          loadingBgmKey = null;
        }
        if (disposed || gen !== bgmGeneration || !buffer || !ctx || !bgmGain) {
          return;
        }
        if (ctx.state === "suspended") {
          pendingBgm = { key, opts };
          return;
        }
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        const targetVol = clamp01(opts.volume ?? 1);
        source.buffer = buffer;
        source.loop = opts.loop ?? true;
        source.connect(gain);
        gain.connect(bgmGain);
        const fadeMs = Math.max(0, opts.fadeMs ?? 0);
        if (fadeMs > 0 && gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          gain.gain.setValueAtTime?.(0, t);
          gain.gain.linearRampToValueAtTime(targetVol, t + fadeMs / 1e3);
        } else {
          gain.gain.value = targetVol;
        }
        source.onended = () => {
          if (currentBgm?.source === source) {
            currentBgm = null;
          }
        };
        source.start();
        currentBgm = { key, source, gain };
      });
    }
    function playBgm(keyOrUrl, opts = {}) {
      if (disposed) return;
      if (currentBgm?.key === keyOrUrl || loadingBgmKey === keyOrUrl) return;
      stopBgm(opts.fadeMs ?? 0);
      const gen = ++bgmGeneration;
      const audioCtx = ensureContext();
      if (!audioCtx || audioCtx.state === "suspended") {
        pendingBgm = { key: keyOrUrl, opts };
        return;
      }
      startBgmNow(keyOrUrl, opts, gen);
    }
    async function unlock() {
      if (disposed) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") {
        try {
          await audioCtx.resume();
        } catch {
          return;
        }
      }
      if (audioCtx.state === "running") {
        abort.abort();
        if (pendingBgm && !disposed) {
          const { key, opts } = pendingBgm;
          pendingBgm = null;
          startBgmNow(key, opts, bgmGeneration);
        }
      }
    }
    const abort = new AbortController();
    const win = globalThis.window;
    if (win?.addEventListener) {
      const onGesture = () => {
        void unlock();
      };
      win.addEventListener("pointerdown", onGesture, { signal: abort.signal });
      win.addEventListener("keydown", onGesture, { signal: abort.signal });
    }
    return {
      get context() {
        return ctx;
      },
      get bgmGain() {
        return bgmGain;
      },
      get sfxGain() {
        return sfxGain;
      },
      unlock,
      async load(tracks) {
        if (disposed) return { loaded: [], failed: Object.keys(tracks) };
        const loaded = [];
        const failed = [];
        await Promise.all(
          Object.entries(tracks).map(([key, url]) => {
            registeredKeys.add(key);
            const task = (async () => {
              const bytes = await fetchBytes(url);
              if (!bytes || disposed) {
                failed.push(key);
                return;
              }
              if (ctx) {
                try {
                  const buf = await ctx.decodeAudioData(bytes.slice(0));
                  if (disposed) {
                    failed.push(key);
                    return;
                  }
                  decoded.set(key, buf);
                  loaded.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded.push(key);
            })();
            const tracked = task.finally(() => {
              if (pendingLoads.get(key) === tracked) {
                pendingLoads.delete(key);
              }
            });
            pendingLoads.set(key, tracked);
            return tracked;
          })
        );
        return { loaded, failed };
      },
      playBgm,
      stopBgm,
      playSfx(keyOrUrl, opts = {}) {
        if (disposed || muted) return;
        const audioCtx = ensureContext();
        if (!audioCtx || audioCtx.state === "suspended" || !sfxGain) return;
        const minGap = opts.minGapMs ?? defaultSfxMinGapMs;
        const t = now();
        const prev = lastSfxAt.get(keyOrUrl);
        if (minGap > 0 && prev !== void 0 && t - prev < minGap) return;
        lastSfxAt.set(keyOrUrl, t);
        void resolveBuffer(keyOrUrl).then((buffer) => {
          if (disposed || muted || !buffer || !ctx || !sfxGain) return;
          const source = ctx.createBufferSource();
          const gain = ctx.createGain();
          source.buffer = buffer;
          const baseRate = opts.rate ?? 1;
          const jitter = opts.jitter ?? 0;
          if (source.playbackRate) {
            source.playbackRate.value = jitter > 0 ? Math.max(0.25, baseRate + (Math.random() * 2 - 1) * jitter) : baseRate;
          }
          gain.gain.value = clamp01(opts.volume ?? 1);
          source.connect(gain);
          gain.connect(sfxGain);
          source.start();
        });
      },
      setMuted(next) {
        muteExplicitlySet = true;
        muted = Boolean(next);
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
      },
      toggleMute() {
        muteExplicitlySet = true;
        muted = !muted;
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
        return muted;
      },
      isMuted: () => muted,
      setBgmVolume(volume) {
        bgmVolume = clamp01(volume);
        syncGains();
      },
      setSfxVolume(volume) {
        sfxVolume = clamp01(volume);
        syncGains();
      },
      dispose() {
        disposed = true;
        stopBgm();
        abort.abort();
        const toClose = ctx;
        ctx = null;
        masterGain = null;
        bgmGain = null;
        sfxGain = null;
        void toClose?.close?.().catch(() => {
        });
      }
    };
  }

  // src/boleroMusic.ts
  function midiToHz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }
  var BOLERO_TRACKS = {
    // 1. Parque Tangamanga — "Bolero del Parque" (D minor, 94 BPM, warm nostalgic trio)
    pradera: {
      id: "pradera",
      title: "Bolero del Parque",
      bpm: 94,
      shimmer: 0.15,
      percEnergy: 0.85,
      chords: [
        { bass: 38, bassAlt: 45, voicing: [53, 57, 60, 62] },
        // Dm7
        { bass: 43, bassAlt: 50, voicing: [55, 58, 62, 65] },
        // Gm7
        { bass: 45, bassAlt: 40, voicing: [55, 57, 61, 64] },
        // A7
        { bass: 38, bassAlt: 45, voicing: [53, 57, 62, 65] },
        // Dm
        { bass: 46, bassAlt: 41, voicing: [53, 57, 58, 62] },
        // Bbmaj7
        { bass: 43, bassAlt: 38, voicing: [55, 58, 62, 65] },
        // Gm7
        { bass: 40, bassAlt: 46, voicing: [52, 55, 58, 62] },
        // Em7b5
        { bass: 45, bassAlt: 40, voicing: [55, 57, 61, 64] }
        // A7
      ],
      melody: [
        // Bar 1 (Dm7)
        null,
        69,
        70,
        69,
        65,
        null,
        62,
        null,
        // Bar 2 (Gm7)
        null,
        67,
        69,
        70,
        74,
        null,
        70,
        null,
        // Bar 3 (A7)
        null,
        73,
        74,
        73,
        69,
        null,
        67,
        64,
        // Bar 4 (Dm)
        65,
        null,
        62,
        null,
        65,
        67,
        69,
        null,
        // Bar 5 (Bbmaj7)
        70,
        null,
        74,
        72,
        70,
        null,
        69,
        65,
        // Bar 6 (Gm7)
        67,
        null,
        70,
        69,
        67,
        null,
        65,
        62,
        // Bar 7 (Em7b5)
        64,
        null,
        67,
        70,
        69,
        null,
        67,
        65,
        // Bar 8 (A7)
        64,
        null,
        61,
        null,
        64,
        67,
        69,
        null
      ],
      harmony: [
        null,
        65,
        67,
        65,
        62,
        null,
        57,
        null,
        null,
        62,
        65,
        67,
        70,
        null,
        67,
        null,
        null,
        69,
        70,
        69,
        64,
        null,
        61,
        null,
        62,
        null,
        57,
        null,
        null,
        null,
        65,
        null,
        65,
        null,
        70,
        69,
        65,
        null,
        65,
        null,
        62,
        null,
        67,
        65,
        62,
        null,
        null,
        null,
        58,
        null,
        64,
        67,
        65,
        null,
        64,
        null,
        61,
        null,
        57,
        null,
        61,
        64,
        67,
        null
      ]
    },
    // 2. Circuito García Diego — "Serenata en García Diego" (A minor, 98 BPM, nocturnal Potosino serenata)
    slp_angeles: {
      id: "slp_angeles",
      title: "Serenata en García Diego",
      bpm: 98,
      shimmer: 0.1,
      percEnergy: 0.92,
      chords: [
        { bass: 45, bassAlt: 40, voicing: [57, 60, 64, 69] },
        // Am
        { bass: 40, bassAlt: 47, voicing: [56, 59, 62, 64] },
        // E7
        { bass: 45, bassAlt: 40, voicing: [57, 60, 64, 67] },
        // Am7
        { bass: 45, bassAlt: 43, voicing: [55, 57, 61, 64] },
        // A7
        { bass: 38, bassAlt: 45, voicing: [53, 57, 60, 62] },
        // Dm7
        { bass: 45, bassAlt: 40, voicing: [57, 60, 64, 69] },
        // Am
        { bass: 47, bassAlt: 42, voicing: [57, 59, 63, 66] },
        // B7
        { bass: 40, bassAlt: 47, voicing: [56, 59, 62, 64] }
        // E7
      ],
      melody: [
        // Bar 1 (Am)
        76,
        null,
        72,
        71,
        69,
        null,
        72,
        76,
        // Bar 2 (E7)
        74,
        null,
        71,
        68,
        71,
        null,
        null,
        68,
        // Bar 3 (Am7)
        69,
        null,
        72,
        74,
        76,
        null,
        79,
        76,
        // Bar 4 (A7)
        73,
        null,
        76,
        74,
        73,
        null,
        69,
        null,
        // Bar 5 (Dm7)
        74,
        null,
        77,
        76,
        74,
        null,
        72,
        69,
        // Bar 6 (Am)
        72,
        null,
        76,
        74,
        72,
        null,
        69,
        null,
        // Bar 7 (B7)
        71,
        null,
        75,
        78,
        75,
        null,
        71,
        72,
        // Bar 8 (E7)
        74,
        72,
        71,
        null,
        68,
        71,
        74,
        null
      ],
      harmony: [
        72,
        null,
        69,
        67,
        64,
        null,
        69,
        72,
        71,
        null,
        68,
        64,
        68,
        null,
        null,
        null,
        64,
        null,
        69,
        71,
        72,
        null,
        76,
        72,
        69,
        null,
        73,
        71,
        69,
        null,
        64,
        null,
        69,
        null,
        74,
        72,
        69,
        null,
        69,
        null,
        69,
        null,
        72,
        71,
        69,
        null,
        64,
        null,
        66,
        null,
        71,
        75,
        71,
        null,
        66,
        null,
        71,
        68,
        68,
        null,
        64,
        68,
        71,
        null
      ]
    },
    // 3. Autopista Arcoíris — "Bolero Estelar" (E minor / G major, 100 BPM, shimmering cosmic bolero)
    arcoiris: {
      id: "arcoiris",
      title: "Bolero Estelar",
      bpm: 100,
      shimmer: 0.85,
      percEnergy: 0.78,
      chords: [
        { bass: 40, bassAlt: 47, voicing: [55, 59, 62, 66] },
        // Em9
        { bass: 45, bassAlt: 40, voicing: [55, 60, 64, 67] },
        // Am7
        { bass: 38, bassAlt: 45, voicing: [54, 57, 60, 64] },
        // D9
        { bass: 43, bassAlt: 38, voicing: [55, 59, 62, 66] },
        // Gmaj7
        { bass: 36, bassAlt: 43, voicing: [55, 59, 60, 64] },
        // Cmaj7
        { bass: 42, bassAlt: 48, voicing: [54, 57, 60, 64] },
        // F#m7b5
        { bass: 47, bassAlt: 42, voicing: [54, 57, 63, 66] },
        // B7
        { bass: 40, bassAlt: 47, voicing: [55, 59, 64, 66] }
        // Em(add9)
      ],
      melody: [
        // Bar 1 (Em9)
        null,
        76,
        78,
        79,
        83,
        null,
        79,
        78,
        // Bar 2 (Am7)
        76,
        null,
        72,
        74,
        76,
        null,
        79,
        null,
        // Bar 3 (D9)
        78,
        null,
        74,
        76,
        78,
        null,
        81,
        78,
        // Bar 4 (Gmaj7)
        79,
        null,
        74,
        null,
        71,
        74,
        79,
        null,
        // Bar 5 (Cmaj7)
        76,
        null,
        79,
        83,
        81,
        null,
        79,
        76,
        // Bar 6 (F#m7b5)
        78,
        null,
        76,
        74,
        72,
        null,
        76,
        null,
        // Bar 7 (B7)
        75,
        null,
        78,
        81,
        79,
        null,
        78,
        75,
        // Bar 8 (Em)
        76,
        null,
        71,
        null,
        74,
        76,
        79,
        null
      ],
      harmony: [
        null,
        71,
        74,
        76,
        79,
        null,
        76,
        74,
        72,
        null,
        69,
        71,
        72,
        null,
        76,
        null,
        74,
        null,
        69,
        72,
        74,
        null,
        78,
        74,
        74,
        null,
        71,
        null,
        67,
        71,
        74,
        null,
        71,
        null,
        76,
        79,
        76,
        null,
        76,
        72,
        72,
        null,
        72,
        69,
        69,
        null,
        72,
        null,
        71,
        null,
        75,
        78,
        75,
        null,
        75,
        71,
        71,
        null,
        67,
        null,
        71,
        71,
        76,
        null
      ]
    },
    // 4. Fábrica Constanzo — "Cacao y Terciopelo" (G minor, 92 BPM, velvety rich romantic bolero)
    constanzo: {
      id: "constanzo",
      title: "Cacao y Terciopelo",
      bpm: 92,
      shimmer: 0.2,
      percEnergy: 0.84,
      chords: [
        { bass: 43, bassAlt: 38, voicing: [55, 58, 62, 65] },
        // Gm7
        { bass: 36, bassAlt: 43, voicing: [55, 58, 60, 63] },
        // Cm7
        { bass: 41, bassAlt: 36, voicing: [53, 57, 60, 63] },
        // F7
        { bass: 46, bassAlt: 41, voicing: [53, 57, 58, 62] },
        // Bbmaj7
        { bass: 39, bassAlt: 46, voicing: [55, 58, 62, 63] },
        // Ebmaj7
        { bass: 45, bassAlt: 39, voicing: [55, 57, 60, 63] },
        // Am7b5
        { bass: 38, bassAlt: 45, voicing: [54, 57, 60, 62] },
        // D7
        { bass: 43, bassAlt: 38, voicing: [55, 58, 62, 67] }
        // Gm
      ],
      melody: [
        // Bar 1 (Gm7)
        null,
        67,
        70,
        74,
        72,
        null,
        70,
        67,
        // Bar 2 (Cm7)
        72,
        null,
        75,
        74,
        72,
        null,
        70,
        null,
        // Bar 3 (F7)
        69,
        null,
        72,
        75,
        74,
        null,
        72,
        69,
        // Bar 4 (Bbmaj7)
        70,
        null,
        65,
        null,
        69,
        70,
        74,
        null,
        // Bar 5 (Ebmaj7)
        75,
        null,
        74,
        70,
        67,
        null,
        70,
        75,
        // Bar 6 (Am7b5)
        74,
        null,
        72,
        69,
        72,
        null,
        75,
        null,
        // Bar 7 (D7)
        74,
        null,
        72,
        70,
        69,
        null,
        66,
        69,
        // Bar 8 (Gm)
        67,
        null,
        62,
        null,
        67,
        69,
        70,
        null
      ],
      harmony: [
        null,
        62,
        67,
        70,
        67,
        null,
        67,
        62,
        67,
        null,
        72,
        70,
        67,
        null,
        67,
        null,
        65,
        null,
        69,
        72,
        69,
        null,
        69,
        65,
        65,
        null,
        62,
        null,
        65,
        65,
        70,
        null,
        70,
        null,
        70,
        67,
        63,
        null,
        67,
        70,
        69,
        null,
        67,
        63,
        67,
        null,
        72,
        null,
        69,
        null,
        66,
        66,
        66,
        null,
        62,
        66,
        62,
        null,
        58,
        null,
        62,
        66,
        67,
        null
      ]
    },
    // 5. Tienda Constanzo — "Dulce Bolero" (C major, 102 BPM, bright charming vintage candy-shop bolero)
    tienda_constanzo: {
      id: "tienda_constanzo",
      title: "Dulce Bolero",
      bpm: 102,
      shimmer: 0.35,
      percEnergy: 0.95,
      chords: [
        { bass: 36, bassAlt: 43, voicing: [55, 59, 60, 64] },
        // Cmaj7
        { bass: 45, bassAlt: 40, voicing: [55, 57, 61, 64] },
        // A7
        { bass: 38, bassAlt: 45, voicing: [53, 57, 60, 62] },
        // Dm7
        { bass: 43, bassAlt: 38, voicing: [53, 55, 59, 62] },
        // G7
        { bass: 40, bassAlt: 47, voicing: [55, 59, 62, 64] },
        // Em7
        { bass: 45, bassAlt: 40, voicing: [55, 57, 61, 64] },
        // A7
        { bass: 38, bassAlt: 45, voicing: [53, 57, 60, 65] },
        // Dm7
        { bass: 43, bassAlt: 38, voicing: [53, 55, 59, 64] }
        // G13
      ],
      melody: [
        // Bar 1 (Cmaj7)
        72,
        null,
        76,
        79,
        76,
        null,
        74,
        72,
        // Bar 2 (A7)
        73,
        null,
        76,
        79,
        76,
        null,
        73,
        null,
        // Bar 3 (Dm7)
        74,
        null,
        77,
        81,
        79,
        null,
        77,
        74,
        // Bar 4 (G7)
        76,
        null,
        74,
        71,
        74,
        null,
        79,
        null,
        // Bar 5 (Em7)
        79,
        null,
        76,
        74,
        71,
        null,
        74,
        76,
        // Bar 6 (A7)
        79,
        null,
        76,
        73,
        76,
        null,
        73,
        71,
        // Bar 7 (Dm7)
        72,
        74,
        77,
        null,
        81,
        79,
        77,
        74,
        // Bar 8 (G13)
        76,
        null,
        74,
        null,
        71,
        74,
        76,
        null
      ],
      harmony: [
        67,
        null,
        72,
        76,
        72,
        null,
        71,
        67,
        69,
        null,
        73,
        76,
        73,
        null,
        69,
        null,
        69,
        null,
        74,
        77,
        74,
        null,
        74,
        69,
        71,
        null,
        71,
        67,
        71,
        null,
        74,
        null,
        76,
        null,
        71,
        71,
        67,
        null,
        71,
        71,
        76,
        null,
        73,
        69,
        73,
        null,
        69,
        null,
        69,
        69,
        74,
        null,
        77,
        74,
        74,
        69,
        71,
        null,
        71,
        null,
        67,
        71,
        71,
        null
      ]
    },
    // 6. Los Fierreros — "Bolero del Tianguis" (E minor, 104 BPM, lively Potosino street bolero-son)
    fierreros: {
      id: "fierreros",
      title: "Bolero del Tianguis",
      bpm: 104,
      shimmer: 0.12,
      percEnergy: 1.12,
      chords: [
        { bass: 40, bassAlt: 47, voicing: [55, 59, 64, 67] },
        // Em
        { bass: 47, bassAlt: 42, voicing: [54, 57, 63, 66] },
        // B7
        { bass: 40, bassAlt: 47, voicing: [55, 59, 64, 67] },
        // Em
        { bass: 40, bassAlt: 44, voicing: [56, 59, 62, 64] },
        // E7
        { bass: 45, bassAlt: 40, voicing: [57, 60, 64, 69] },
        // Am
        { bass: 40, bassAlt: 47, voicing: [55, 59, 64, 67] },
        // Em
        { bass: 42, bassAlt: 49, voicing: [54, 58, 61, 64] },
        // F#7
        { bass: 47, bassAlt: 42, voicing: [54, 57, 63, 66] }
        // B7
      ],
      melody: [
        // Bar 1 (Em)
        71,
        74,
        76,
        null,
        79,
        78,
        76,
        71,
        // Bar 2 (B7)
        75,
        null,
        78,
        76,
        75,
        null,
        71,
        null,
        // Bar 3 (Em)
        71,
        74,
        76,
        79,
        83,
        null,
        79,
        76,
        // Bar 4 (E7)
        80,
        null,
        76,
        74,
        71,
        null,
        76,
        null,
        // Bar 5 (Am)
        81,
        null,
        79,
        76,
        72,
        null,
        76,
        81,
        // Bar 6 (Em)
        79,
        null,
        76,
        74,
        71,
        null,
        76,
        null,
        // Bar 7 (F#7)
        78,
        null,
        76,
        73,
        70,
        null,
        73,
        76,
        // Bar 8 (B7)
        75,
        76,
        78,
        null,
        75,
        71,
        75,
        null
      ],
      harmony: [
        67,
        71,
        71,
        null,
        76,
        74,
        71,
        67,
        71,
        null,
        75,
        71,
        71,
        null,
        66,
        null,
        67,
        71,
        71,
        76,
        79,
        null,
        76,
        71,
        76,
        null,
        71,
        68,
        68,
        null,
        71,
        null,
        76,
        null,
        76,
        72,
        69,
        null,
        72,
        76,
        76,
        null,
        71,
        71,
        67,
        null,
        71,
        null,
        73,
        null,
        70,
        70,
        66,
        null,
        70,
        73,
        71,
        71,
        75,
        null,
        71,
        66,
        71,
        null
      ]
    }
  };
  var BoleroMusicEngine = class {
    constructor() {
      __publicField(this, "currentTrackId", null);
      __publicField(this, "schedulerId", null);
      __publicField(this, "stepIndex", 0);
      __publicField(this, "nextStepTime", 0);
      __publicField(this, "noiseBuffer", null);
      __publicField(this, "ctxRef", null);
      __publicField(this, "busRef", null);
      __publicField(this, "masterGain", null);
    }
    getCurrentTrackId() {
      return this.currentTrackId;
    }
    isPlaying() {
      return this.schedulerId !== null && this.currentTrackId !== null;
    }
    start(trackId, ctx, bgmBus) {
      if (this.currentTrackId === trackId && this.schedulerId !== null) {
        return;
      }
      this.stop();
      this.ctxRef = ctx;
      this.busRef = bgmBus;
      this.currentTrackId = trackId;
      this.stepIndex = 0;
      try {
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(1e-3, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.88, ctx.currentTime + 0.35);
        gain.connect(bgmBus);
        this.masterGain = gain;
        if (!this.noiseBuffer || this.noiseBuffer.sampleRate !== ctx.sampleRate) {
          const len = Math.floor(ctx.sampleRate * 0.14);
          const buf = ctx.createBuffer(1, len, ctx.sampleRate);
          const data = buf.getChannelData(0);
          for (let i = 0; i < len; i++) {
            data[i] = (Math.random() * 2 - 1) * (1 - i / len);
          }
          this.noiseBuffer = buf;
        }
        this.nextStepTime = ctx.currentTime + 0.06;
        this.schedulerId = window.setInterval(() => this.tick(), 55);
        this.tick();
      } catch {
        this.stop();
      }
    }
    stop() {
      if (this.schedulerId !== null) {
        window.clearInterval(this.schedulerId);
        this.schedulerId = null;
      }
      if (this.masterGain && this.ctxRef) {
        try {
          const now = this.ctxRef.currentTime;
          this.masterGain.gain.cancelScheduledValues(now);
          this.masterGain.gain.setTargetAtTime(1e-4, now, 0.05);
          const oldGain = this.masterGain;
          window.setTimeout(() => {
            try {
              oldGain.disconnect();
            } catch {
            }
          }, 250);
        } catch {
        }
      }
      this.masterGain = null;
      this.currentTrackId = null;
    }
    tick() {
      if (!this.ctxRef || !this.masterGain || !this.currentTrackId) return;
      if (this.ctxRef.state === "suspended") return;
      const comp = BOLERO_TRACKS[this.currentTrackId];
      const eighthDur = 60 / comp.bpm / 2;
      const lookahead = 0.2;
      if (this.nextStepTime < this.ctxRef.currentTime - 0.35) {
        this.nextStepTime = this.ctxRef.currentTime + 0.05;
      }
      while (this.nextStepTime < this.ctxRef.currentTime + lookahead) {
        this.scheduleStep(comp, this.stepIndex, this.nextStepTime, eighthDur);
        this.nextStepTime += eighthDur;
        this.stepIndex = (this.stepIndex + 1) % 64;
      }
    }
    scheduleStep(comp, step, time, eighthDur) {
      const ctx = this.ctxRef;
      const out = this.masterGain;
      if (!ctx || !out) return;
      const bar = Math.floor(step / 8);
      const sub = step % 8;
      const chord = comp.chords[bar % comp.chords.length];
      if (sub === 0) {
        this.playAcousticBass(ctx, out, midiToHz(chord.bass), time, eighthDur * 2.6, 0.36);
      } else if (sub === 3) {
        this.playAcousticBass(ctx, out, midiToHz(chord.bassAlt), time, eighthDur * 2.2, 0.28);
      } else if (sub === 6) {
        this.playAcousticBass(ctx, out, midiToHz(chord.bassAlt), time, eighthDur * 1.6, 0.26);
      }
      if (sub === 0) {
        this.playGuitarChord(ctx, out, chord.voicing, time, eighthDur * 2.2, 0.085, comp.shimmer);
      } else if (sub === 2 || sub === 3 || sub === 5 || sub === 7) {
        const voiceIdx = (sub + bar) % chord.voicing.length;
        const note = chord.voicing[voiceIdx];
        this.playNylonPluck(
          ctx,
          out,
          midiToHz(note),
          time,
          eighthDur * 1.7,
          sub === 3 ? 0.095 : 0.072,
          comp.shimmer
        );
      } else if (sub === 4) {
        this.playGuitarChord(ctx, out, chord.voicing, time, eighthDur * 1.6, 0.07, comp.shimmer);
      }
      const melNote = comp.melody[step];
      if (melNote !== null) {
        let durSteps = 1;
        for (let k = 1; k < 4; k++) {
          if (comp.melody[(step + k) % 64] === null) durSteps++;
          else break;
        }
        this.playRequintoLead(
          ctx,
          out,
          midiToHz(melNote),
          time,
          eighthDur * (durSteps + 0.35),
          0.18,
          comp.shimmer
        );
      }
      const harmNote = comp.harmony[step];
      if (harmNote !== null) {
        this.playRequintoLead(
          ctx,
          out,
          midiToHz(harmNote),
          time + 8e-3,
          eighthDur * 1.65,
          0.09,
          comp.shimmer
        );
      }
      const pe = comp.percEnergy;
      this.playMaraca(ctx, out, time, (sub % 2 === 1 ? 0.055 : 0.032) * pe);
      if (sub === 0) {
        this.playBongo(ctx, out, 148, time, 0.14 * pe);
      } else if (sub === 2 || sub === 5) {
        this.playBongo(ctx, out, 232, time, 0.09 * pe);
      } else if (sub === 3) {
        this.playBongo(ctx, out, 162, time, 0.11 * pe);
      } else if (sub === 6) {
        this.playBongo(ctx, out, 224, time, 0.08 * pe);
      }
      if (bar % 2 === 0 && (sub === 0 || sub === 3 || sub === 6)) {
        this.playClave(ctx, out, time, 0.048 * pe);
      } else if (bar % 2 === 1 && (sub === 2 || sub === 4)) {
        this.playClave(ctx, out, time, 0.044 * pe);
      }
    }
    playAcousticBass(ctx, out, freq, time, dur, peak) {
      const osc = ctx.createOscillator();
      const subOsc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, time);
      subOsc.type = "sine";
      subOsc.frequency.setValueAtTime(freq, time);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(340, time);
      filter.frequency.exponentialRampToValueAtTime(160, time + dur);
      gain.gain.setValueAtTime(1e-4, time);
      gain.gain.linearRampToValueAtTime(peak, time + 0.018);
      gain.gain.exponentialRampToValueAtTime(1e-4, time + dur);
      osc.connect(filter);
      subOsc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(time);
      subOsc.start(time);
      osc.stop(time + dur + 0.02);
      subOsc.stop(time + dur + 0.02);
    }
    playNylonPluck(ctx, out, freq, time, dur, peak, shimmer) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = shimmer > 0.5 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, time);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1400 + shimmer * 1200, time);
      filter.frequency.exponentialRampToValueAtTime(480 + shimmer * 400, time + dur);
      gain.gain.setValueAtTime(1e-4, time);
      gain.gain.linearRampToValueAtTime(peak, time + 0.012);
      gain.gain.exponentialRampToValueAtTime(1e-4, time + dur);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    }
    playGuitarChord(ctx, out, voicing, time, dur, peak, shimmer) {
      voicing.forEach((midi, idx) => {
        this.playNylonPluck(
          ctx,
          out,
          midiToHz(midi),
          time + idx * 0.013,
          dur,
          peak * (idx === 0 ? 0.95 : 0.8),
          shimmer
        );
      });
    }
    playRequintoLead(ctx, out, freq, time, dur, peak, shimmer) {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc1.type = "triangle";
      osc1.frequency.setValueAtTime(freq, time);
      osc2.type = shimmer > 0.5 ? "sine" : "sawtooth";
      osc2.frequency.setValueAtTime(freq * (shimmer > 0.5 ? 2 : 1), time);
      osc2.detune.setValueAtTime(shimmer > 0.5 ? 4 : 5, time);
      if (dur > 0.35) {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 5.4;
        lfoGain.gain.value = 4.5;
        lfo.connect(lfoGain);
        lfoGain.connect(osc1.detune);
        lfo.start(time + 0.12);
        lfo.stop(time + dur + 0.03);
      }
      const osc2Gain = ctx.createGain();
      osc2Gain.gain.value = shimmer > 0.5 ? 0.24 : 0.16;
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2400 + shimmer * 1200, time);
      filter.frequency.exponentialRampToValueAtTime(820 + shimmer * 500, time + dur);
      gain.gain.setValueAtTime(1e-4, time);
      gain.gain.linearRampToValueAtTime(peak, time + 0.014);
      gain.gain.exponentialRampToValueAtTime(peak * 0.45, time + Math.min(dur * 0.45, 0.22));
      gain.gain.exponentialRampToValueAtTime(1e-4, time + dur);
      osc1.connect(filter);
      osc2.connect(osc2Gain);
      osc2Gain.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + dur + 0.03);
      osc2.stop(time + dur + 0.03);
    }
    playMaraca(ctx, out, time, peak) {
      if (!this.noiseBuffer) return;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 6400;
      filter.Q.value = 1.8;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(1e-4, time);
      gain.gain.linearRampToValueAtTime(peak, time + 8e-3);
      gain.gain.exponentialRampToValueAtTime(1e-4, time + 0.065);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start(time);
      src.stop(time + 0.075);
    }
    playBongo(ctx, out, baseHz, time, peak) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(baseHz * 1.42, time);
      osc.frequency.exponentialRampToValueAtTime(baseHz, time + 0.045);
      gain.gain.setValueAtTime(1e-4, time);
      gain.gain.linearRampToValueAtTime(peak, time + 6e-3);
      gain.gain.exponentialRampToValueAtTime(1e-4, time + 0.14);
      osc.connect(gain);
      gain.connect(out);
      osc.start(time);
      osc.stop(time + 0.16);
    }
    playClave(ctx, out, time, peak) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1860, time);
      filter.type = "bandpass";
      filter.frequency.value = 1860;
      filter.Q.value = 6;
      gain.gain.setValueAtTime(1e-4, time);
      gain.gain.linearRampToValueAtTime(peak, time + 3e-3);
      gain.gain.exponentialRampToValueAtTime(1e-4, time + 0.042);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(time);
      osc.stop(time + 0.05);
    }
    dispose() {
      this.stop();
      this.noiseBuffer = null;
      this.ctxRef = null;
      this.busRef = null;
    }
  };

  // src/audio.ts
  var AUDIO_TRACKS = {
    bgm: "assets/audio/bgm_circuit.mp3",
    hop: "assets/audio/sfx_hop.wav",
    drift_spark: "assets/audio/sfx_drift_spark.wav",
    boost: "assets/audio/sfx_boost.wav",
    item_pickup: "assets/audio/sfx_item_pickup.wav",
    acorn_toss: "assets/audio/sfx_acorn_toss.wav",
    hit: "assets/audio/sfx_hit.wav",
    shield: "assets/audio/sfx_shield.wav",
    mud: "assets/audio/sfx_mud.wav",
    beep: "assets/audio/sfx_beep.wav",
    go: "assets/audio/sfx_go.wav",
    lap: "assets/audio/sfx_lap.wav",
    finish: "assets/audio/sfx_finish.wav",
    click: "assets/audio/sfx_click.wav",
    lightning: "assets/audio/sfx_lightning.wav"
  };
  var RaceAudio = class {
    constructor() {
      __publicField(this, "manager");
      __publicField(this, "bolero", new BoleroMusicEngine());
      __publicField(this, "isFileProtocol", typeof window !== "undefined" && window.location.protocol === "file:");
      __publicField(this, "loaded", false);
      __publicField(this, "engineOsc", null);
      __publicField(this, "engineGain", null);
      __publicField(this, "driftOsc", null);
      __publicField(this, "driftGain", null);
      __publicField(this, "bgmStarted", false);
      __publicField(this, "activeBoleroTrackId", null);
      __publicField(this, "fileBgmEl", null);
      __publicField(this, "fileSfxLastPlay", /* @__PURE__ */ new Map());
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "turbo_circuito_animal_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      if (this.isFileProtocol) {
        return;
      }
      try {
        await this.manager.load(AUDIO_TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      try {
        this.manager.unlock();
        this.ensureEngineSynth();
        if (this.activeBoleroTrackId) {
          const ctx = this.manager.context;
          const bgmBus = this.manager.bgmGain;
          if (ctx && bgmBus && !this.bolero.isPlaying()) {
            this.bolero.start(this.activeBoleroTrackId, ctx, bgmBus);
          }
          return;
        }
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          if (this.isFileProtocol) {
            this.startFileBgm();
          } else {
            this.manager.playBgm("bgm", { loop: true, volume: 0.9, fadeMs: 350 });
          }
        }
      } catch {
      }
    }
    playTrackBolero(trackId) {
      this.activeBoleroTrackId = trackId;
      try {
        this.manager.unlock();
        this.ensureEngineSynth();
        this.bgmStarted = false;
        this.manager.stopBgm();
        if (this.fileBgmEl) {
          this.fileBgmEl.pause();
        }
        const ctx = this.manager.context;
        const bgmBus = this.manager.bgmGain;
        if (ctx && bgmBus) {
          this.bolero.start(trackId, ctx, bgmBus);
        }
      } catch {
      }
    }
    stopTrackBolero(resumeMenuBgm = true) {
      this.activeBoleroTrackId = null;
      this.bolero.stop();
      if (resumeMenuBgm) {
        this.unlockAndStartBgm();
      }
    }
    getActiveBoleroTrackId() {
      return this.activeBoleroTrackId;
    }
    startFileBgm() {
      try {
        if (!this.fileBgmEl) {
          const el = new Audio(AUDIO_TRACKS.bgm);
          el.loop = true;
          el.volume = 0.31;
          el.muted = this.manager.isMuted();
          this.fileBgmEl = el;
        }
        this.fileBgmEl.muted = this.manager.isMuted();
        void this.fileBgmEl.play().catch(() => {
        });
      } catch {
      }
    }
    ensureEngineSynth() {
      const ctx = this.manager.context;
      const sfxBus = this.manager.sfxGain;
      if (!ctx || !sfxBus || this.engineOsc) return;
      try {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.value = 68;
        filter.type = "lowpass";
        filter.frequency.value = 260;
        gain.gain.value = 0;
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(sfxBus);
        osc.start();
        this.engineOsc = osc;
        this.engineGain = gain;
        const dOsc = ctx.createOscillator();
        const dFilter = ctx.createBiquadFilter();
        const dGain = ctx.createGain();
        dOsc.type = "triangle";
        dOsc.frequency.value = 540;
        dFilter.type = "bandpass";
        dFilter.frequency.value = 900;
        dGain.gain.value = 0;
        dOsc.connect(dFilter);
        dFilter.connect(dGain);
        dGain.connect(sfxBus);
        dOsc.start();
        this.driftOsc = dOsc;
        this.driftGain = dGain;
      } catch {
      }
    }
    updateEngine(speedNorm, drifting, active, shrunk = false) {
      const ctx = this.manager.context;
      if (!ctx || !this.engineOsc || !this.engineGain || !this.driftOsc || !this.driftGain) return;
      const now = ctx.currentTime;
      if (!active || this.manager.isMuted()) {
        this.engineGain.gain.setTargetAtTime(0, now, 0.05);
        this.driftGain.gain.setTargetAtTime(0, now, 0.04);
        return;
      }
      const clamped = Math.max(0, Math.min(1.4, speedNorm));
      const pitchMult = shrunk ? 1.54 : 1;
      const targetFreq = (64 + clamped * 118) * pitchMult;
      const targetVol = 0.035 + clamped * 0.04;
      this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);
      this.engineGain.gain.setTargetAtTime(targetVol, now, 0.06);
      if (drifting && clamped > 0.35) {
        this.driftOsc.frequency.setTargetAtTime((520 + clamped * 240) * (shrunk ? 1.3 : 1), now, 0.05);
        this.driftGain.gain.setTargetAtTime(0.032, now, 0.04);
      } else {
        this.driftGain.gain.setTargetAtTime(0, now, 0.04);
      }
    }
    updateCountdownRev(revving, active) {
      const ctx = this.manager.context;
      if (!ctx || !this.engineOsc || !this.engineGain || !this.driftGain) return;
      const now = ctx.currentTime;
      if (!active || this.manager.isMuted()) {
        this.engineGain.gain.setTargetAtTime(0, now, 0.05);
        this.driftGain.gain.setTargetAtTime(0, now, 0.04);
        return;
      }
      const targetFreq = revving ? 148 : 76;
      const targetVol = revving ? 0.072 : 0.036;
      this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.07);
      this.engineGain.gain.setTargetAtTime(targetVol, now, 0.06);
      this.driftGain.gain.setTargetAtTime(0, now, 0.04);
    }
    playRaceStartFanfare() {
      if (this.manager.isMuted()) return;
      this.unlockAndStartBgm();
      const ctx = this.manager.context;
      const sfxBus = this.manager.sfxGain;
      if (!ctx || !sfxBus) return;
      try {
        const now = ctx.currentTime;
        const revFilter = ctx.createBiquadFilter();
        revFilter.type = "lowpass";
        revFilter.frequency.setValueAtTime(240, now);
        revFilter.frequency.exponentialRampToValueAtTime(980, now + 0.34);
        revFilter.frequency.exponentialRampToValueAtTime(360, now + 0.78);
        const revGain = ctx.createGain();
        revGain.gain.setValueAtTime(1e-3, now);
        revGain.gain.linearRampToValueAtTime(0.16, now + 0.14);
        revGain.gain.linearRampToValueAtTime(0.11, now + 0.45);
        revGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.85);
        revFilter.connect(revGain);
        revGain.connect(sfxBus);
        for (const detune of [-10, 10]) {
          const osc = ctx.createOscillator();
          osc.type = "sawtooth";
          osc.detune.value = detune;
          osc.frequency.setValueAtTime(58, now);
          osc.frequency.exponentialRampToValueAtTime(142, now + 0.32);
          osc.frequency.exponentialRampToValueAtTime(84, now + 0.78);
          osc.connect(revFilter);
          osc.start(now);
          osc.stop(now + 0.88);
        }
        const notes = [261.63, 329.63, 392];
        notes.forEach((freq, idx) => {
          const t = now + idx * 0.085;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(1e-3, t);
          gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
          gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.19);
          osc.connect(gain);
          gain.connect(sfxBus);
          osc.start(t);
          osc.stop(t + 0.21);
        });
      } catch {
      }
    }
    playCountdownBeep(step) {
      if (this.manager.isMuted()) return;
      this.unlockAndStartBgm();
      const pitchMap = { 3: 440, 2: 466.16, 1: 493.88 };
      const rateMap = { 3: 0.94, 2: 1, 1: 1.06 };
      this.playSfx("beep", { volume: 0.42, rate: rateMap[step] });
      const ctx = this.manager.context;
      const sfxBus = this.manager.sfxGain;
      if (!ctx || !sfxBus) return;
      try {
        const now = ctx.currentTime;
        const baseFreq = pitchMap[step];
        const osc1 = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain1 = ctx.createGain();
        osc1.type = "square";
        osc1.frequency.setValueAtTime(baseFreq * 1.03, now);
        osc1.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.035);
        filter.type = "lowpass";
        filter.frequency.value = 2200;
        gain1.gain.setValueAtTime(1e-3, now);
        gain1.gain.linearRampToValueAtTime(0.15, now + 0.012);
        gain1.gain.setValueAtTime(0.13, now + 0.16);
        gain1.gain.exponentialRampToValueAtTime(1e-3, now + 0.34);
        osc1.connect(filter);
        filter.connect(gain1);
        gain1.connect(sfxBus);
        osc1.start(now);
        osc1.stop(now + 0.36);
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = "triangle";
        osc2.frequency.setValueAtTime(baseFreq * 0.5, now);
        gain2.gain.setValueAtTime(1e-3, now);
        gain2.gain.linearRampToValueAtTime(0.14, now + 0.012);
        gain2.gain.exponentialRampToValueAtTime(1e-3, now + 0.32);
        osc2.connect(gain2);
        gain2.connect(sfxBus);
        osc2.start(now);
        osc2.stop(now + 0.34);
      } catch {
      }
    }
    playRaceGoHorn() {
      if (this.manager.isMuted()) return;
      this.unlockAndStartBgm();
      this.playSfx("go", { volume: 0.52 });
      const ctx = this.manager.context;
      const sfxBus = this.manager.sfxGain;
      if (!ctx || !sfxBus) return;
      try {
        const now = ctx.currentTime;
        const chord = [523.25, 659.25, 783.99, 1046.5];
        chord.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = idx === 0 || idx === 3 ? "sawtooth" : "square";
          osc.frequency.setValueAtTime(freq * 0.985, now);
          osc.frequency.exponentialRampToValueAtTime(freq, now + 0.04);
          filter.type = "lowpass";
          filter.frequency.setValueAtTime(3400, now);
          filter.frequency.exponentialRampToValueAtTime(1400, now + 0.65);
          const peak = idx === 3 ? 0.09 : 0.11;
          gain.gain.setValueAtTime(1e-3, now);
          gain.gain.linearRampToValueAtTime(peak, now + 0.018);
          gain.gain.setValueAtTime(peak * 0.85, now + 0.24);
          gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.68);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(sfxBus);
          osc.start(now);
          osc.stop(now + 0.7);
        });
        const launchOsc = ctx.createOscillator();
        const launchFilter = ctx.createBiquadFilter();
        const launchGain = ctx.createGain();
        launchOsc.type = "sawtooth";
        launchOsc.frequency.setValueAtTime(95, now);
        launchOsc.frequency.exponentialRampToValueAtTime(240, now + 0.28);
        launchFilter.type = "lowpass";
        launchFilter.frequency.value = 720;
        launchGain.gain.setValueAtTime(1e-3, now);
        launchGain.gain.linearRampToValueAtTime(0.13, now + 0.04);
        launchGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.36);
        launchOsc.connect(launchFilter);
        launchFilter.connect(launchGain);
        launchGain.connect(sfxBus);
        launchOsc.start(now);
        launchOsc.stop(now + 0.38);
      } catch {
      }
    }
    playLightningStrike() {
      if (this.manager.isMuted()) return;
      this.unlockAndStartBgm();
      this.playSfx("lightning", { volume: 0.85 });
      const ctx = this.manager.context;
      const sfxBus = this.manager.sfxGain;
      if (!ctx || !sfxBus) return;
      try {
        const now = ctx.currentTime;
        const zapOsc = ctx.createOscillator();
        const zapGain = ctx.createGain();
        zapOsc.type = "sawtooth";
        zapOsc.frequency.setValueAtTime(1180, now);
        zapOsc.frequency.exponentialRampToValueAtTime(190, now + 0.38);
        zapGain.gain.setValueAtTime(1e-3, now);
        zapGain.gain.linearRampToValueAtTime(0.14, now + 0.015);
        zapGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.42);
        zapOsc.connect(zapGain);
        zapGain.connect(sfxBus);
        zapOsc.start(now);
        zapOsc.stop(now + 0.44);
        const thOsc = ctx.createOscillator();
        const thGain = ctx.createGain();
        thOsc.type = "triangle";
        thOsc.frequency.setValueAtTime(110, now);
        thOsc.frequency.exponentialRampToValueAtTime(38, now + 0.55);
        thGain.gain.setValueAtTime(1e-3, now);
        thGain.gain.linearRampToValueAtTime(0.22, now + 0.02);
        thGain.gain.exponentialRampToValueAtTime(1e-3, now + 0.58);
        thOsc.connect(thGain);
        thGain.connect(sfxBus);
        thOsc.start(now);
        thOsc.stop(now + 0.6);
      } catch {
      }
    }
    playGrowBack() {
      if (this.manager.isMuted()) return;
      const ctx = this.manager.context;
      const sfxBus = this.manager.sfxGain;
      if (!ctx || !sfxBus) return;
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(660, now + 0.16);
        gain.gain.setValueAtTime(1e-3, now);
        gain.gain.linearRampToValueAtTime(0.14, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.22);
        osc.connect(gain);
        gain.connect(sfxBus);
        osc.start(now);
        osc.stop(now + 0.24);
      } catch {
      }
    }
    playBoostPad(mega = false) {
      if (this.manager.isMuted()) return;
      this.unlockAndStartBgm();
      this.playSfx("boost", { volume: mega ? 0.85 : 0.72, rate: mega ? 1.24 : 1.12 });
      const ctx = this.manager.context;
      const sfxBus = this.manager.sfxGain;
      if (!ctx || !sfxBus) return;
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(mega ? 320 : 260, now);
        osc.frequency.exponentialRampToValueAtTime(mega ? 1280 : 940, now + 0.22);
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(800, now);
        filter.frequency.exponentialRampToValueAtTime(2600, now + 0.22);
        gain.gain.setValueAtTime(1e-3, now);
        gain.gain.linearRampToValueAtTime(mega ? 0.15 : 0.11, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.28);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(sfxBus);
        osc.start(now);
        osc.stop(now + 0.3);
      } catch {
      }
    }
    playJumpLaunch(mega = false) {
      if (this.manager.isMuted()) return;
      this.unlockAndStartBgm();
      this.playSfx("hop", { volume: mega ? 0.8 : 0.65, rate: mega ? 1.28 : 1.14 });
      const ctx = this.manager.context;
      const sfxBus = this.manager.sfxGain;
      if (!ctx || !sfxBus) return;
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(mega ? 240 : 210, now);
        osc.frequency.exponentialRampToValueAtTime(mega ? 1120 : 780, now + 0.32);
        gain.gain.setValueAtTime(1e-3, now);
        gain.gain.linearRampToValueAtTime(mega ? 0.18 : 0.13, now + 0.025);
        gain.gain.exponentialRampToValueAtTime(1e-3, now + 0.36);
        osc.connect(gain);
        gain.connect(sfxBus);
        osc.start(now);
        osc.stop(now + 0.38);
        if (mega) {
          const osc2 = ctx.createOscillator();
          const gain2 = ctx.createGain();
          osc2.type = "sine";
          osc2.frequency.setValueAtTime(360, now);
          osc2.frequency.exponentialRampToValueAtTime(1680, now + 0.34);
          gain2.gain.setValueAtTime(1e-3, now);
          gain2.gain.linearRampToValueAtTime(0.09, now + 0.04);
          gain2.gain.exponentialRampToValueAtTime(1e-3, now + 0.36);
          osc2.connect(gain2);
          gain2.connect(sfxBus);
          osc2.start(now);
          osc2.stop(now + 0.38);
        }
      } catch {
      }
    }
    playJumpLand() {
      if (this.manager.isMuted()) return;
      this.playSfx("hop", { volume: 0.48, rate: 0.72 });
    }
    playPugBark() {
      if (this.manager.isMuted()) return;
      this.unlockAndStartBgm();
      const ctx = this.manager.context;
      const sfxBus = this.manager.sfxGain;
      if (!ctx || !sfxBus) return;
      try {
        const now = ctx.currentTime;
        for (let b = 0; b < 2; b++) {
          const t = now + b * 0.13;
          const osc = ctx.createOscillator();
          const filter = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(b === 0 ? 310 : 350, t);
          osc.frequency.exponentialRampToValueAtTime(145, t + 0.095);
          filter.type = "bandpass";
          filter.frequency.setValueAtTime(720, t);
          filter.Q.value = 2.4;
          gain.gain.setValueAtTime(1e-3, t);
          gain.gain.linearRampToValueAtTime(0.22, t + 0.015);
          gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.11);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(sfxBus);
          osc.start(t);
          osc.stop(t + 0.12);
        }
      } catch {
      }
    }
    playChainSnap() {
      if (this.manager.isMuted()) return;
      this.unlockAndStartBgm();
      this.playSfx("hit", { volume: 0.55, rate: 1.45 });
      const ctx = this.manager.context;
      const sfxBus = this.manager.sfxGain;
      if (!ctx || !sfxBus) return;
      try {
        const now = ctx.currentTime;
        const freqs = [1480, 2120, 890];
        freqs.forEach((f, idx) => {
          const t = now + idx * 0.025;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "square";
          osc.frequency.setValueAtTime(f, t);
          osc.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.09);
          gain.gain.setValueAtTime(1e-3, t);
          gain.gain.linearRampToValueAtTime(0.11, t + 8e-3);
          gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.1);
          osc.connect(gain);
          gain.connect(sfxBus);
          osc.start(t);
          osc.stop(t + 0.11);
        });
      } catch {
      }
    }
    playCoinDrop() {
      if (this.manager.isMuted()) return;
      const ctx = this.manager.context;
      const sfxBus = this.manager.sfxGain;
      if (!ctx || !sfxBus) return;
      try {
        const now = ctx.currentTime;
        const notes = [987.77, 1318.5, 1174.66];
        notes.forEach((f, idx) => {
          const t = now + idx * 0.055;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(f, t);
          gain.gain.setValueAtTime(1e-3, t);
          gain.gain.linearRampToValueAtTime(0.12, t + 0.01);
          gain.gain.exponentialRampToValueAtTime(1e-3, t + 0.14);
          osc.connect(gain);
          gain.connect(sfxBus);
          osc.start(t);
          osc.stop(t + 0.15);
        });
      } catch {
      }
    }
    playSfx(key, opts) {
      try {
        if (this.isFileProtocol) {
          if (this.manager.isMuted()) return;
          const now = performance.now();
          const prev = this.fileSfxLastPlay.get(key) ?? 0;
          if (now - prev < 45) return;
          this.fileSfxLastPlay.set(key, now);
          const url = AUDIO_TRACKS[key];
          if (!url) return;
          const el = new Audio(url);
          el.volume = Math.max(0, Math.min(1, (opts?.volume ?? 0.65) * 0.65));
          if (opts?.rate && Number.isFinite(opts.rate)) {
            el.playbackRate = Math.max(0.5, Math.min(2, opts.rate));
          }
          void el.play().catch(() => {
          });
          return;
        }
        this.manager.playSfx(key, opts);
      } catch {
      }
    }
    toggleMute() {
      const muted = this.manager.toggleMute();
      if (this.fileBgmEl) {
        this.fileBgmEl.muted = muted;
      }
      if (muted) {
        this.updateEngine(0, false, false);
      }
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/podiumCeremony.ts
  var PODIUM_BG_SRC = "assets/backgrounds/podium_la_tipica.jpg";
  var COPA_CAJETA_SRC = "assets/sprites/copa_cajeta_trophy.png";
  var CONFETTI_COLORS = [
    "#fde047",
    "#ef4444",
    "#38bdf8",
    "#4ade80",
    "#f472b6",
    "#ffffff",
    "#fb923c"
  ];
  var SPARKLE_COLORS = ["#fef08a", "#ffffff", "#fde047", "#7dd3fc", "#f9a8d4"];
  var PodiumCeremony = class {
    constructor(canvas) {
      __publicField(this, "canvas");
      __publicField(this, "ctx");
      __publicField(this, "rafId", null);
      __publicField(this, "lastTs", 0);
      __publicField(this, "elapsed", 0);
      __publicField(this, "topThree", []);
      __publicField(this, "awardedCopaCajeta", false);
      __publicField(this, "imgCache", /* @__PURE__ */ new Map());
      __publicField(this, "confetti", []);
      __publicField(this, "drops", []);
      __publicField(this, "corks", []);
      __publicField(this, "sparkles", []);
      __publicField(this, "sprayCooldowns", [0.25, 1.35, 2]);
      __publicField(this, "sprayTimers", [1.4, 0, 0]);
      __publicField(this, "logicalW", 420);
      __publicField(this, "logicalH", 600);
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.preloadImage(PODIUM_BG_SRC);
      this.preloadImage(COPA_CAJETA_SRC);
      this.initSparkles();
    }
    preloadImage(src) {
      let img = this.imgCache.get(src);
      if (!img) {
        img = new Image();
        img.src = src;
        this.imgCache.set(src, img);
      }
      return img;
    }
    resolveKartSpritePath(entry) {
      if (entry.kartFrontPath) return entry.kartFrontPath;
      const racer = RACERS.find((r) => r.id === entry.id);
      if (racer?.angles.frontPath) return racer.angles.frontPath;
      return entry.iconPath;
    }
    syncCanvasSize() {
      const rect = this.canvas.getBoundingClientRect();
      const cssW = Math.max(220, Math.round(rect.width || 420));
      const cssH = Math.max(200, Math.round(rect.height || 580));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
        this.canvas.width = targetW;
        this.canvas.height = targetH;
        this.logicalW = cssW;
        this.logicalH = cssH;
        this.initConfetti();
      } else {
        this.logicalW = cssW;
        this.logicalH = cssH;
      }
    }
    start(standings, options) {
      this.stop();
      this.topThree = standings.slice(0, 3);
      this.awardedCopaCajeta = Boolean(options?.awardedCopaCajeta);
      this.preloadImage(PODIUM_BG_SRC);
      if (this.awardedCopaCajeta) {
        this.preloadImage(COPA_CAJETA_SRC);
      }
      for (const entry of this.topThree) {
        this.preloadImage(this.resolveKartSpritePath(entry));
        if (entry.iconPath) this.preloadImage(entry.iconPath);
      }
      this.syncCanvasSize();
      this.elapsed = 0;
      this.lastTs = performance.now();
      this.drops.length = 0;
      this.corks.length = 0;
      this.sprayCooldowns = [0.2, 1.25, 2.05];
      this.sprayTimers = [1.45, 0, 0];
      this.initConfetti();
      const loop = (now) => {
        const dt = Math.min(0.05, Math.max(1e-3, (now - this.lastTs) / 1e3));
        this.lastTs = now;
        this.syncCanvasSize();
        this.update(dt);
        this.render();
        this.rafId = window.requestAnimationFrame(loop);
      };
      this.render();
      this.rafId = window.requestAnimationFrame(loop);
    }
    stop() {
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }
    initSparkles() {
      this.sparkles.length = 0;
      const spots = [
        [0.37, 0.56],
        [0.63, 0.56],
        [0.5, 0.51],
        [0.19, 0.62],
        [0.81, 0.62],
        [0.32, 0.67],
        [0.68, 0.68],
        [0.44, 0.61],
        [0.56, 0.61],
        [0.25, 0.58],
        [0.75, 0.59],
        [0.5, 0.72]
      ];
      for (let i = 0; i < spots.length; i++) {
        this.sparkles.push({
          nx: spots[i][0],
          ny: spots[i][1],
          phase: i * 1.15,
          speed: 3.4 + i % 4 * 0.85,
          size: 3.5 + i % 3 * 1.8,
          color: SPARKLE_COLORS[i % SPARKLE_COLORS.length]
        });
      }
    }
    initConfetti() {
      this.confetti.length = 0;
      const w = this.logicalW;
      const h = this.logicalH;
      for (let i = 0; i < 64; i++) {
        this.confetti.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 24,
          vy: 34 + Math.random() * 52,
          size: 4.5 + Math.random() * 4.5,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
          phase: Math.random() * Math.PI * 2,
          spin: 3.5 + Math.random() * 5.2,
          wobble: 16 + Math.random() * 22
        });
      }
    }
    getImageRect(w, h) {
      const bgImg = this.preloadImage(PODIUM_BG_SRC);
      const natW = bgImg.naturalWidth > 0 ? bgImg.naturalWidth : 768;
      const natH = bgImg.naturalHeight > 0 ? bgImg.naturalHeight : 1305;
      const scale = Math.min(w / natW, h / natH);
      const drawW = natW * scale;
      const drawH = natH * scale;
      return {
        x: (w - drawW) * 0.5,
        y: (h - drawH) * 0.5,
        w: drawW,
        h: drawH
      };
    }
    getSlotLayout(imgRect) {
      const { x, y, w, h } = imgRect;
      return [
        {
          rank: 2,
          cx: x + w * 0.275,
          deckY: y + h * 0.746,
          kartSize: w * 0.285,
          badgeX: x + w * 0.215,
          badgeY: y + h * 0.948,
          entry: this.topThree[1]
        },
        {
          rank: 1,
          cx: x + w * 0.5,
          deckY: y + h * 0.722,
          kartSize: w * 0.335,
          badgeX: x + w * 0.5,
          badgeY: y + h * 0.948,
          entry: this.topThree[0]
        },
        {
          rank: 3,
          cx: x + w * 0.725,
          deckY: y + h * 0.764,
          kartSize: w * 0.275,
          badgeX: x + w * 0.785,
          badgeY: y + h * 0.948,
          entry: this.topThree[2]
        }
      ];
    }
    update(dt) {
      this.elapsed += dt;
      const w = this.logicalW;
      const h = this.logicalH;
      const imgRect = this.getImageRect(w, h);
      const scaleFactor = Math.max(0.55, imgRect.h / 560);
      for (const c of this.confetti) {
        c.phase += c.spin * dt;
        c.x += (c.vx + Math.sin(c.phase * 0.7) * c.wobble) * dt;
        c.y += c.vy * dt;
        if (c.y > h + 12) {
          c.y = -10;
          c.x = Math.random() * w;
        }
        if (c.x < -16) c.x = w + 12;
        if (c.x > w + 16) c.x = -12;
      }
      const slots = this.getSlotLayout(imgRect);
      const rankOrder = [0, 1, 2];
      for (const idx of rankOrder) {
        const slot = slots.find((s) => s.rank === idx + 1);
        if (!slot || !slot.entry) continue;
        this.sprayCooldowns[idx] -= dt;
        if (this.sprayCooldowns[idx] <= 0) {
          this.sprayTimers[idx] = idx === 0 ? 1.45 : 0.85;
          this.sprayCooldowns[idx] = idx === 0 ? 2.5 : 3.4;
          const dir = idx === 1 ? -1 : 1;
          const nozzleX = slot.cx + dir * slot.kartSize * 0.36;
          const nozzleY = slot.deckY - slot.kartSize * 0.62;
          this.corks.push({
            x: nozzleX,
            y: nozzleY,
            vx: dir * (58 + Math.random() * 42) * scaleFactor,
            vy: -(160 + Math.random() * 40) * scaleFactor,
            rot: 0,
            vrot: dir * 12,
            life: 1.15
          });
        }
        if (this.sprayTimers[idx] > 0) {
          this.sprayTimers[idx] = Math.max(0, this.sprayTimers[idx] - dt);
          const dir = idx === 1 ? -1 : idx === 2 ? 1 : Math.sin(this.elapsed * 3.8) >= 0 ? 1 : -1;
          const bounce = Math.abs(Math.sin(this.elapsed * (idx === 0 ? 6.2 : 5) + idx * 1.4)) * (idx === 0 ? 7 : 4.5) * scaleFactor;
          const nozzleX = slot.cx + dir * slot.kartSize * 0.36;
          const nozzleY = slot.deckY - slot.kartSize * 0.58 - bounce;
          const burstCount = idx === 0 ? 3 : 2;
          for (let b = 0; b < burstCount; b++) {
            const speed = ((idx === 0 ? 130 : 98) + Math.random() * 72) * scaleFactor;
            const baseAng = dir > 0 ? -0.95 : -Math.PI + 0.95;
            const ang = baseAng + (Math.random() - 0.5) * 0.44;
            this.drops.push({
              x: nozzleX,
              y: nozzleY,
              vx: Math.cos(ang) * speed,
              vy: Math.sin(ang) * speed,
              r: (1.8 + Math.random() * 2.4) * scaleFactor,
              life: 0.65 + Math.random() * 0.32,
              maxLife: 0.97,
              foam: Math.random() < 0.58
            });
          }
        }
      }
      for (let i = this.drops.length - 1; i >= 0; i--) {
        const d = this.drops[i];
        d.life -= dt;
        if (d.life <= 0) {
          this.drops.splice(i, 1);
          continue;
        }
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vy += 290 * scaleFactor * dt;
        d.vx *= 0.985;
      }
      for (let i = this.corks.length - 1; i >= 0; i--) {
        const c = this.corks[i];
        c.life -= dt;
        if (c.life <= 0) {
          this.corks.splice(i, 1);
          continue;
        }
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vy += 350 * scaleFactor * dt;
        c.rot += c.vrot * dt;
      }
    }
    render() {
      const ctx = this.ctx;
      if (!ctx) return;
      const w = this.logicalW;
      const h = this.logicalH;
      const scaleX = this.canvas.width / w;
      const scaleY = this.canvas.height / h;
      ctx.save();
      ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, "#3b1d0e");
      bgGrad.addColorStop(0.5, "#6b122c");
      bgGrad.addColorStop(1, "#18141c");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);
      const bgImg = this.preloadImage(PODIUM_BG_SRC);
      const imgRect = this.getImageRect(w, h);
      if (bgImg.complete && bgImg.naturalWidth > 0) {
        if (imgRect.x > 1 || imgRect.y > 1) {
          ctx.save();
          ctx.imageSmoothingEnabled = true;
          const coverScale = Math.max(w / bgImg.naturalWidth, h / bgImg.naturalHeight);
          const cw = bgImg.naturalWidth * coverScale;
          const ch = bgImg.naturalHeight * coverScale;
          ctx.filter = "blur(12px) brightness(0.45)";
          ctx.drawImage(bgImg, (w - cw) * 0.5, (h - ch) * 0.5, cw, ch);
          ctx.restore();
        }
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(bgImg, imgRect.x, imgRect.y, imgRect.w, imgRect.h);
        ctx.restore();
        if (imgRect.x > 2) {
          ctx.save();
          ctx.strokeStyle = "rgba(253, 224, 71, 0.35)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(imgRect.x, 0);
          ctx.lineTo(imgRect.x, h);
          ctx.moveTo(imgRect.x + imgRect.w, 0);
          ctx.lineTo(imgRect.x + imgRect.w, h);
          ctx.stroke();
          ctx.restore();
        }
      }
      this.drawSparkles(ctx, imgRect);
      if (this.awardedCopaCajeta) {
        this.drawCopaCajetaSpotlight(ctx, imgRect);
      }
      const slots = this.getSlotLayout(imgRect);
      const drawOrder = [slots[0], slots[2], slots[1]];
      for (const slot of drawOrder) {
        this.drawKartOnPodium(ctx, slot, imgRect);
      }
      for (const slot of drawOrder) {
        this.drawWinnerBadge(ctx, slot, imgRect);
      }
      for (const d of this.drops) {
        const alpha = Math.max(0, Math.min(1, d.life / (d.maxLife * 0.55)));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = d.foam ? "#ffffff" : "#fef08a";
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const c of this.corks) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.fillStyle = "#d97706";
        ctx.strokeStyle = "#451a03";
        ctx.lineWidth = 1.5;
        ctx.fillRect(-4, -3, 8, 6);
        ctx.strokeRect(-4, -3, 8, 6);
        ctx.restore();
      }
      for (const c of this.confetti) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.phase * 0.6);
        const scaleYConf = Math.max(0.25, Math.abs(Math.cos(c.phase)));
        ctx.fillStyle = c.color;
        ctx.fillRect(
          -c.size * 0.5,
          -c.size * 0.35 * scaleYConf,
          c.size,
          c.size * 0.7 * scaleYConf
        );
        ctx.restore();
      }
      const ribbonFontSize = Math.max(10, Math.min(14, Math.round(imgRect.w * 0.044)));
      ctx.save();
      ctx.font = `700 ${ribbonFontSize}px Silkscreen, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const titleText = this.awardedCopaCajeta ? "★ ¡COPA CAJETA! ★" : "★ ¡PREMIACIÓN! ★";
      const textW = ctx.measureText(titleText).width;
      const pillW = textW + 18;
      const pillH = ribbonFontSize + 10;
      const pillX = w * 0.5 - pillW * 0.5;
      const pillY = Math.max(5, imgRect.y + imgRect.h * 0.018);
      ctx.fillStyle = this.awardedCopaCajeta ? "rgba(120, 53, 15, 0.90)" : "rgba(15, 23, 42, 0.78)";
      this.fillRoundedRect(ctx, pillX, pillY, pillW, pillH, 6);
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = this.awardedCopaCajeta ? 2 : 1.5;
      this.strokeRoundedRect(ctx, pillX, pillY, pillW, pillH, 6);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#090d16";
      ctx.strokeText(titleText, w * 0.5, pillY + pillH * 0.5 + 0.5);
      ctx.fillStyle = "#fde047";
      ctx.fillText(titleText, w * 0.5, pillY + pillH * 0.5 + 0.5);
      ctx.restore();
      ctx.restore();
    }
    drawCopaCajetaSpotlight(ctx, imgRect) {
      const trophyImg = this.preloadImage(COPA_CAJETA_SRC);
      const cx = imgRect.x + imgRect.w * 0.5;
      const unit = Math.max(0.55, imgRect.h / 560);
      const bob = Math.sin(this.elapsed * 3.1) * 4.2 * unit;
      const cy = imgRect.y + imgRect.h * 0.395 + bob;
      const trophySize = imgRect.w * 0.42;
      const t = Math.min(1, this.elapsed / 0.65);
      const c1 = 1.70158;
      const c3 = c1 + 1;
      const popScale = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      ctx.save();
      ctx.translate(cx, cy);
      const glowR = trophySize * 0.76 * popScale;
      const halo = ctx.createRadialGradient(0, 0, glowR * 0.1, 0, 0, glowR);
      halo.addColorStop(0, "rgba(254, 240, 138, 0.78)");
      halo.addColorStop(0.55, "rgba(245, 158, 11, 0.32)");
      halo.addColorStop(1, "rgba(245, 158, 11, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(this.elapsed * 0.55);
      const rayCount = 12;
      ctx.fillStyle = "rgba(254, 240, 138, 0.24)";
      for (let i = 0; i < rayCount; i++) {
        const a0 = i / rayCount * Math.PI * 2;
        const a1 = a0 + Math.PI / rayCount * 0.65;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, glowR * 0.96, a0, a1);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      if (trophyImg.complete && trophyImg.naturalWidth > 0) {
        const drawSize = trophySize * popScale;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.sin(this.elapsed * 2.1) * 0.035);
        ctx.imageSmoothingEnabled = true;
        ctx.shadowColor = "rgba(253, 224, 71, 0.85)";
        ctx.shadowBlur = 14 * unit;
        ctx.drawImage(trophyImg, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
        ctx.restore();
      }
    }
    drawSparkles(ctx, imgRect) {
      const unit = Math.max(0.55, imgRect.h / 560);
      for (const sp of this.sparkles) {
        const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * sp.speed + sp.phase);
        if (pulse < 0.2) continue;
        const sx = imgRect.x + sp.nx * imgRect.w;
        const sy = imgRect.y + sp.ny * imgRect.h;
        const r = sp.size * unit * (0.55 + pulse * 0.65);
        ctx.save();
        ctx.globalAlpha = 0.35 + pulse * 0.6;
        ctx.fillStyle = sp.color;
        ctx.translate(sx, sy);
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.28, -r * 0.28);
        ctx.lineTo(r, 0);
        ctx.lineTo(r * 0.28, r * 0.28);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.28, r * 0.28);
        ctx.lineTo(-r, 0);
        ctx.lineTo(-r * 0.28, -r * 0.28);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    drawKartOnPodium(ctx, slot, imgRect) {
      const { rank, cx, deckY, kartSize, entry } = slot;
      if (!entry) return;
      const unit = Math.max(0.55, imgRect.h / 560);
      const bounceSpeed = rank === 1 ? 6.2 : 5;
      const bounceAmp = (rank === 1 ? 6.5 : 4.2) * unit;
      const bounce = Math.abs(Math.sin(this.elapsed * bounceSpeed + rank * 1.4)) * bounceAmp;
      const rockAngle = Math.sin(this.elapsed * (bounceSpeed * 0.5) + rank) * 0.032;
      const shadowScale = 1 - bounce / Math.max(24, kartSize * 0.45);
      ctx.save();
      ctx.fillStyle = "rgba(9, 13, 22, 0.56)";
      ctx.beginPath();
      ctx.ellipse(
        cx,
        deckY + 1,
        kartSize * 0.42 * shadowScale,
        Math.max(3.5, kartSize * 0.085) * shadowScale,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
      if (rank === 1) {
        const auraGrad = ctx.createRadialGradient(
          cx,
          deckY - kartSize * 0.45,
          kartSize * 0.08,
          cx,
          deckY - kartSize * 0.45,
          kartSize * 0.65
        );
        auraGrad.addColorStop(0, "rgba(254, 240, 138, 0.38)");
        auraGrad.addColorStop(1, "rgba(254, 240, 138, 0)");
        ctx.save();
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(cx, deckY - kartSize * 0.45, kartSize * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const kartSrc = this.resolveKartSpritePath(entry);
      const kartImg = this.preloadImage(kartSrc);
      if (kartImg.complete && kartImg.naturalWidth > 0) {
        ctx.save();
        const pivotY = deckY + kartSize * 0.035 - bounce;
        ctx.translate(cx, pivotY);
        ctx.rotate(rockAngle);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(kartImg, -kartSize * 0.5, -kartSize, kartSize, kartSize);
        ctx.restore();
      }
      if (rank === 1) {
        const crownScale = Math.max(0.6, Math.min(1.1, kartSize / 110));
        const crownY = deckY - kartSize - 6 * crownScale - bounce + Math.sin(this.elapsed * 5.2) * 2.2 * unit;
        ctx.save();
        ctx.translate(cx, crownY);
        ctx.scale(crownScale, crownScale);
        ctx.fillStyle = "#fde047";
        ctx.strokeStyle = "#78350f";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-13, 7);
        ctx.lineTo(-15, -4);
        ctx.lineTo(-5, 2);
        ctx.lineTo(0, -8);
        ctx.lineTo(5, 2);
        ctx.lineTo(15, -4);
        ctx.lineTo(13, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    drawWinnerBadge(ctx, slot, imgRect) {
      const { rank, badgeY, entry } = slot;
      if (!entry) return;
      const borderColor = rank === 1 ? "#fde047" : rank === 2 ? "#cbd5e1" : "#fb923c";
      const rankColor = rank === 1 ? "#fde047" : rank === 2 ? "#e2e8f0" : "#fdba74";
      const spanW = Math.max(imgRect.w, this.logicalW - 12);
      const spanLeft = (this.logicalW - spanW) * 0.5;
      const badgeX = rank === 2 ? spanLeft + spanW * 0.175 : rank === 1 ? spanLeft + spanW * 0.5 : spanLeft + spanW * 0.825;
      const fontSize = Math.max(7, Math.min(11, Math.round(spanW * 0.03)));
      const maxPillW = spanW * 0.315;
      const rawName = entry.name.toUpperCase();
      const label = `${rank}° ${rawName}`;
      ctx.save();
      ctx.font = `700 ${fontSize}px Silkscreen, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      let displayLabel = label;
      while (displayLabel.length > 4 && ctx.measureText(displayLabel).width > maxPillW - 8) {
        displayLabel = displayLabel.slice(0, -1);
      }
      const textW = ctx.measureText(displayLabel).width;
      const pillW = Math.min(maxPillW, Math.max(spanW * 0.22, textW + 10));
      const pillH = fontSize + 8;
      const px = badgeX - pillW * 0.5;
      const py = badgeY - pillH * 0.5;
      ctx.fillStyle = entry.isPlayer ? "rgba(185, 28, 28, 0.92)" : "rgba(9, 13, 22, 0.88)";
      this.fillRoundedRect(ctx, px, py, pillW, pillH, 4);
      ctx.strokeStyle = entry.isPlayer ? "#fde047" : borderColor;
      ctx.lineWidth = entry.isPlayer ? 2 : 1.5;
      this.strokeRoundedRect(ctx, px, py, pillW, pillH, 4);
      ctx.fillStyle = entry.isPlayer ? "#fef08a" : rankColor;
      ctx.fillText(displayLabel, badgeX, badgeY + 0.5);
      ctx.restore();
    }
    fillRoundedRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
      ctx.fill();
    }
    strokeRoundedRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
      ctx.stroke();
    }
  };

  // src/ui.ts
  var GRID_COLUMNS = 5;
  var MIN_GRID_SLOTS = 15;
  var SECRET_TRIGGER_RACER_ID = "papel";
  var SECRET_UNLOCK_SEQUENCE = ["julieta", "leo"];
  var SECRET_REQUIRED_CLICKS = 5;
  var STORAGE_UNLOCKED_SECRETS_KEY = "rangel_kart_unlocked_secrets";
  var MODE_ORDER = ["solo", "local", "online"];
  var TURNTABLE_SEQUENCE = [
    (a) => ({ src: a.front34Path, flip: false }),
    (a) => ({ src: a.frontPath, flip: false }),
    (a) => ({ src: a.front34Path, flip: true }),
    (a) => ({ src: a.sidePath, flip: true }),
    (a) => ({ src: a.back34Path, flip: true }),
    (a) => ({ src: a.backPath, flip: false }),
    (a) => ({ src: a.back34Path, flip: false }),
    (a) => ({ src: a.sidePath, flip: false })
  ];
  var RaceUI = class {
    constructor(callbacks) {
      this.callbacks = callbacks;
      __publicField(this, "attractScreen");
      __publicField(this, "btnAttractStart");
      __publicField(this, "mainMenuScreen");
      __publicField(this, "btnMenuToTitle");
      __publicField(this, "btnModeSolo");
      __publicField(this, "btnModeLocal");
      __publicField(this, "btnModeOnline");
      __publicField(this, "menuShowcaseStage");
      __publicField(this, "menuShowcaseImg");
      __publicField(this, "menuShowcaseName");
      __publicField(this, "menuShowcaseTag");
      __publicField(this, "menuShowcaseDot");
      __publicField(this, "titleScreen");
      __publicField(this, "onlineScreen");
      __publicField(this, "previewStage");
      __publicField(this, "dualPreviewStage");
      __publicField(this, "p2TargetBar");
      __publicField(this, "btnTargetP1");
      __publicField(this, "btnTargetP2");
      __publicField(this, "dualCardP1");
      __publicField(this, "dualCardP2");
      __publicField(this, "dualImgP1");
      __publicField(this, "dualImgP2");
      __publicField(this, "dualNameP1");
      __publicField(this, "dualNameP2");
      __publicField(this, "selectHeading");
      __publicField(this, "selectModePill");
      __publicField(this, "rotateOverlay");
      __publicField(this, "secretUnlockBanner");
      __publicField(this, "raceHud");
      __publicField(this, "soloHud");
      __publicField(this, "splitHud");
      __publicField(this, "hudOnlineBadge");
      __publicField(this, "pauseScreen");
      __publicField(this, "finishScreen");
      __publicField(this, "racerPicker");
      __publicField(this, "rosterCountEl");
      __publicField(this, "hudPosTotalEl");
      __publicField(this, "previewKartImg");
      __publicField(this, "previewRacerName");
      __publicField(this, "previewRacerTag");
      __publicField(this, "previewColorDot");
      __publicField(this, "btnToggleOutfit");
      __publicField(this, "outfitLabelEl");
      __publicField(this, "btnToggleOutfitP1");
      __publicField(this, "outfitLabelP1");
      __publicField(this, "btnToggleOutfitP2");
      __publicField(this, "outfitLabelP2");
      __publicField(this, "selectedStatsEl");
      __publicField(this, "controlsHint");
      __publicField(this, "btnBackAttract");
      __publicField(this, "btnSpinLeft");
      __publicField(this, "btnSpinRight");
      __publicField(this, "btnStart");
      __publicField(this, "btnRestart");
      __publicField(this, "btnChangeRacer");
      __publicField(this, "btnFinishMenu");
      __publicField(this, "btnMute");
      __publicField(this, "btnPause");
      __publicField(this, "btnMuteSplit");
      __publicField(this, "btnPauseSplit");
      __publicField(this, "btnPauseResume");
      __publicField(this, "btnPauseRestart");
      __publicField(this, "btnPauseSelect");
      __publicField(this, "btnPauseTitle");
      // Online Lobby DOM
      __publicField(this, "onlineChoiceView");
      __publicField(this, "onlineRoomView");
      __publicField(this, "onlineTransportPill");
      __publicField(this, "onlineTransportText");
      __publicField(this, "onlineRoomCodeEl");
      __publicField(this, "onlineRoomStatusEl");
      __publicField(this, "onlinePeerListEl");
      __publicField(this, "onlineRacerStripEl");
      __publicField(this, "onlineSelectedNameEl");
      __publicField(this, "onlineStatusMsgEl");
      __publicField(this, "inputOnlineNick");
      __publicField(this, "inputOnlineServer");
      __publicField(this, "btnOnlineConnect");
      __publicField(this, "btnOnlineLocal");
      __publicField(this, "btnOnlineOutfit");
      __publicField(this, "btnOnlineReady");
      __publicField(this, "inputOnlineCode");
      __publicField(this, "btnOnlineCreate");
      __publicField(this, "btnOnlineJoin");
      __publicField(this, "btnOnlineCopy");
      __publicField(this, "btnOnlineLeave");
      __publicField(this, "btnOnlineStart");
      __publicField(this, "btnOnlineBack");
      // Solo HUD DOM
      __publicField(this, "hudPos");
      __publicField(this, "hudLap");
      __publicField(this, "hudTime");
      __publicField(this, "hudSpeed");
      __publicField(this, "hudDriftFill");
      __publicField(this, "hudItemSlot");
      __publicField(this, "hudItemImg");
      __publicField(this, "hudItemName");
      __publicField(this, "hudBanner");
      __publicField(this, "hudToast");
      // Split-Screen 2P HUD DOM
      __publicField(this, "hudP1Pos");
      __publicField(this, "hudP1Lap");
      __publicField(this, "hudP1Speed");
      __publicField(this, "hudP1ItemSlot");
      __publicField(this, "hudP1ItemImg");
      __publicField(this, "hudP2Pos");
      __publicField(this, "hudP2Lap");
      __publicField(this, "hudP2Speed");
      __publicField(this, "hudP2ItemSlot");
      __publicField(this, "hudP2ItemImg");
      __publicField(this, "hudSplitTime");
      __publicField(this, "hudBannerP1");
      __publicField(this, "hudBannerP2");
      __publicField(this, "hudToastP1");
      __publicField(this, "hudToastP2");
      __publicField(this, "startSemaphore");
      __publicField(this, "semLamp1");
      __publicField(this, "semLamp2");
      __publicField(this, "semLamp3");
      __publicField(this, "semLampGo");
      __publicField(this, "semText");
      __publicField(this, "standingsList");
      __publicField(this, "resultsTrackNameEl");
      __publicField(this, "resultsCupNameEl");
      __publicField(this, "resultsCupSvgEl");
      __publicField(this, "resultsCupTrophyImgEl");
      __publicField(this, "cupFinalBannerEl");
      __publicField(this, "copaCajetaModal");
      __publicField(this, "copaCajetaCupLabel");
      __publicField(this, "copaCajetaChampLabel");
      __publicField(this, "copaCajetaUnlockPill");
      __publicField(this, "btnCopaCajetaClose");
      __publicField(this, "hudCupBadge");
      __publicField(this, "soloModeScreen");
      __publicField(this, "btnSoloCup");
      __publicField(this, "btnSoloFree");
      __publicField(this, "btnSoloModeBack");
      __publicField(this, "btnSoloModeConfirm");
      __publicField(this, "btnStartLabel");
      __publicField(this, "trackScreen");
      __publicField(this, "trackHeaderTitleEl");
      __publicField(this, "trackControlsHintEl");
      __publicField(this, "btnTrackGoLabelEl");
      __publicField(this, "btnTabCup");
      __publicField(this, "btnTabFree");
      __publicField(this, "cupListCol");
      __publicField(this, "trackListCol");
      __publicField(this, "trackPreviewImg");
      __publicField(this, "trackPreviewCanvas");
      __publicField(this, "trackPreviewCaption");
      __publicField(this, "btnTrackPradera");
      __publicField(this, "btnTrackSlp");
      __publicField(this, "btnTrackArcoiris");
      __publicField(this, "btnTrackConstanzo");
      __publicField(this, "btnTrackTiendaConstanzo");
      __publicField(this, "btnTrackFierreros");
      __publicField(this, "btnTrackBack");
      __publicField(this, "btnTrackGo");
      __publicField(this, "btnOnlineTrackPradera");
      __publicField(this, "btnOnlineTrackSlp");
      __publicField(this, "btnOnlineTrackArcoiris");
      __publicField(this, "btnOnlineTrackConstanzo");
      __publicField(this, "btnOnlineTrackTiendaConstanzo");
      __publicField(this, "btnOnlineTrackFierreros");
      __publicField(this, "btnOnlineModeFree");
      __publicField(this, "btnOnlineModeCup");
      __publicField(this, "onlineCupSelector");
      __publicField(this, "btnOnlineCupButtons");
      __publicField(this, "minimapCanvas");
      __publicField(this, "minimapCtx");
      __publicField(this, "podiumCeremony");
      __publicField(this, "currentMode", "solo");
      __publicField(this, "selectedTrackId", "pradera");
      __publicField(this, "cupSelectionMode", true);
      __publicField(this, "selectedCupId", "willy_yoli");
      __publicField(this, "cupProgress", {
        wonCups: [],
        bestPoints: {},
        polvoCosmicoUnlocked: false
      });
      __publicField(this, "finishHasNextCupRace", false);
      __publicField(this, "focusedModeIndex", 0);
      __publicField(this, "focusedSoloSubMode", "cup");
      __publicField(this, "selectedRacerId", RACERS[0].id);
      __publicField(this, "selectedRacerP2Id", RACERS[1]?.id ?? RACERS[0].id);
      __publicField(this, "activeClickTarget", 1);
      __publicField(this, "selectedOutfits", {});
      __publicField(this, "unlockedSecretIds", /* @__PURE__ */ new Set());
      __publicField(this, "secretPapelClickCount", 0);
      __publicField(this, "justUnlockedRacerId", null);
      __publicField(this, "secretBannerTimeout", null);
      __publicField(this, "toastTimeout", null);
      __publicField(this, "bannerTimeout", null);
      __publicField(this, "semaphoreTimeout", null);
      __publicField(this, "splitBannerTimeouts", [null, null]);
      __publicField(this, "splitToastTimeouts", [null, null]);
      __publicField(this, "turntableStep", 0);
      __publicField(this, "turntableInterval", null);
      __publicField(this, "manualSpinHoldUntil", 0);
      __publicField(this, "menuShowcaseIdx", 0);
      __publicField(this, "menuShowcaseSpin", 0);
      __publicField(this, "menuShowcaseInterval", null);
      __publicField(this, "orientationBlocked", false);
      __publicField(this, "preloadedImages", []);
      __publicField(this, "resolvedItemSrcs", {});
      __publicField(this, "itemRouletteUntil", [0, 0]);
      this.attractScreen = document.getElementById("attract-screen");
      this.btnAttractStart = document.getElementById("btn-attract-start");
      this.mainMenuScreen = document.getElementById("main-menu-screen");
      this.btnMenuToTitle = document.getElementById("btn-menu-to-title");
      this.btnModeSolo = document.getElementById("btn-mode-solo");
      this.btnModeLocal = document.getElementById("btn-mode-local");
      this.btnModeOnline = document.getElementById("btn-mode-online");
      this.menuShowcaseStage = document.getElementById("menu-showcase-stage");
      this.menuShowcaseImg = document.getElementById("menu-showcase-img");
      this.menuShowcaseName = document.getElementById("menu-showcase-name");
      this.menuShowcaseTag = document.getElementById("menu-showcase-tag");
      this.menuShowcaseDot = document.getElementById("menu-showcase-dot");
      this.titleScreen = document.getElementById("title-screen");
      this.trackScreen = document.getElementById("track-screen");
      this.onlineScreen = document.getElementById("online-screen");
      this.previewStage = document.getElementById("solo-preview-stage");
      this.dualPreviewStage = document.getElementById("dual-preview-stage");
      this.p2TargetBar = document.getElementById("p2-target-bar");
      this.btnTargetP1 = document.getElementById("btn-target-p1");
      this.btnTargetP2 = document.getElementById("btn-target-p2");
      this.dualCardP1 = document.getElementById("dual-card-p1");
      this.dualCardP2 = document.getElementById("dual-card-p2");
      this.dualImgP1 = document.getElementById("dual-img-p1");
      this.dualImgP2 = document.getElementById("dual-img-p2");
      this.dualNameP1 = document.getElementById("dual-name-p1");
      this.dualNameP2 = document.getElementById("dual-name-p2");
      this.selectHeading = document.getElementById("select-heading");
      this.selectModePill = document.getElementById("select-mode-pill");
      this.rotateOverlay = document.getElementById("rotate-overlay");
      this.secretUnlockBanner = document.getElementById("secret-unlock-banner");
      this.raceHud = document.getElementById("race-hud");
      this.soloHud = document.getElementById("solo-hud");
      this.splitHud = document.getElementById("split-hud");
      this.hudOnlineBadge = document.getElementById("hud-online-badge");
      this.pauseScreen = document.getElementById("pause-screen");
      this.finishScreen = document.getElementById("finish-screen");
      this.racerPicker = document.getElementById("racer-picker");
      this.rosterCountEl = document.getElementById("roster-count");
      this.hudPosTotalEl = document.getElementById("hud-pos-total");
      this.previewKartImg = document.getElementById("preview-kart-img");
      this.previewRacerName = document.getElementById("preview-racer-name");
      this.previewRacerTag = document.getElementById("preview-racer-tag");
      this.previewColorDot = document.getElementById("preview-color-dot");
      this.btnToggleOutfit = document.getElementById("btn-toggle-outfit");
      this.outfitLabelEl = document.getElementById("outfit-label");
      this.btnToggleOutfitP1 = document.getElementById("btn-toggle-outfit-p1");
      this.outfitLabelP1 = document.getElementById("outfit-label-p1");
      this.btnToggleOutfitP2 = document.getElementById("btn-toggle-outfit-p2");
      this.outfitLabelP2 = document.getElementById("outfit-label-p2");
      this.selectedStatsEl = document.getElementById("selected-stats");
      this.controlsHint = document.getElementById("controls-hint");
      this.btnBackAttract = document.getElementById("btn-back-attract");
      this.btnSpinLeft = document.getElementById("btn-spin-left");
      this.btnSpinRight = document.getElementById("btn-spin-right");
      this.btnStart = document.getElementById("btn-start");
      this.btnRestart = document.getElementById("btn-restart");
      this.btnChangeRacer = document.getElementById("btn-change-racer");
      this.btnFinishMenu = document.getElementById("btn-finish-menu");
      this.btnMute = document.getElementById("btn-mute");
      this.btnPause = document.getElementById("btn-pause");
      this.btnMuteSplit = document.getElementById("btn-mute-split");
      this.btnPauseSplit = document.getElementById("btn-pause-split");
      this.btnPauseResume = document.getElementById("btn-pause-resume");
      this.btnPauseRestart = document.getElementById("btn-pause-restart");
      this.btnPauseSelect = document.getElementById("btn-pause-select");
      this.btnPauseTitle = document.getElementById("btn-pause-title");
      this.onlineChoiceView = document.getElementById("online-choice-view");
      this.onlineRoomView = document.getElementById("online-room-view");
      this.onlineTransportPill = document.getElementById("online-transport-pill");
      this.onlineTransportText = document.getElementById("online-transport-text");
      this.onlineRoomCodeEl = document.getElementById("online-room-code");
      this.onlineRoomStatusEl = document.getElementById("online-room-status");
      this.onlinePeerListEl = document.getElementById("online-peer-list");
      this.onlineRacerStripEl = document.getElementById("online-racer-strip");
      this.onlineSelectedNameEl = document.getElementById("online-selected-name");
      this.onlineStatusMsgEl = document.getElementById("online-status-msg");
      this.inputOnlineNick = document.getElementById("input-online-nick");
      this.inputOnlineServer = document.getElementById("input-online-server");
      this.btnOnlineConnect = document.getElementById("btn-online-connect");
      this.btnOnlineLocal = document.getElementById("btn-online-local");
      this.btnOnlineOutfit = document.getElementById("btn-online-outfit");
      this.btnOnlineReady = document.getElementById("btn-online-ready");
      this.inputOnlineCode = document.getElementById("input-online-code");
      this.btnOnlineCreate = document.getElementById("btn-online-create");
      this.btnOnlineJoin = document.getElementById("btn-online-join");
      this.btnOnlineCopy = document.getElementById("btn-online-copy");
      this.btnOnlineLeave = document.getElementById("btn-online-leave");
      this.btnOnlineStart = document.getElementById("btn-online-start");
      this.btnOnlineBack = document.getElementById("btn-online-back");
      this.hudPos = document.getElementById("hud-pos");
      this.hudLap = document.getElementById("hud-lap");
      this.hudTime = document.getElementById("hud-time");
      this.hudSpeed = document.getElementById("hud-speed");
      this.hudDriftFill = document.getElementById("hud-drift-fill");
      this.hudItemSlot = document.getElementById("hud-item-slot");
      this.hudItemImg = document.getElementById("hud-item-img");
      this.hudItemName = document.getElementById("hud-item-name");
      this.hudBanner = document.getElementById("hud-banner");
      this.hudToast = document.getElementById("hud-toast");
      this.hudP1Pos = document.getElementById("hud-p1-pos");
      this.hudP1Lap = document.getElementById("hud-p1-lap");
      this.hudP1Speed = document.getElementById("hud-p1-speed");
      this.hudP1ItemSlot = document.getElementById("hud-p1-item-slot");
      this.hudP1ItemImg = document.getElementById("hud-p1-item-img");
      this.hudP2Pos = document.getElementById("hud-p2-pos");
      this.hudP2Lap = document.getElementById("hud-p2-lap");
      this.hudP2Speed = document.getElementById("hud-p2-speed");
      this.hudP2ItemSlot = document.getElementById("hud-p2-item-slot");
      this.hudP2ItemImg = document.getElementById("hud-p2-item-img");
      this.hudSplitTime = document.getElementById("hud-split-time");
      this.hudBannerP1 = document.getElementById("hud-banner-p1");
      this.hudBannerP2 = document.getElementById("hud-banner-p2");
      this.hudToastP1 = document.getElementById("hud-toast-p1");
      this.hudToastP2 = document.getElementById("hud-toast-p2");
      this.startSemaphore = document.getElementById("start-semaphore");
      this.semLamp1 = document.getElementById("sem-lamp-1");
      this.semLamp2 = document.getElementById("sem-lamp-2");
      this.semLamp3 = document.getElementById("sem-lamp-3");
      this.semLampGo = document.getElementById("sem-lamp-go");
      this.semText = document.getElementById("semaphore-text");
      this.standingsList = document.getElementById("standings-list");
      this.resultsTrackNameEl = document.getElementById("results-track-name");
      this.resultsCupNameEl = document.getElementById("results-cup-name");
      this.resultsCupSvgEl = document.getElementById("results-cup-svg");
      this.resultsCupTrophyImgEl = document.getElementById(
        "results-cup-trophy-img"
      );
      this.cupFinalBannerEl = document.getElementById("cup-final-banner");
      this.copaCajetaModal = document.getElementById("copa-cajeta-modal");
      this.copaCajetaCupLabel = document.getElementById("copa-cajeta-cup-label");
      this.copaCajetaChampLabel = document.getElementById("copa-cajeta-champ-label");
      this.copaCajetaUnlockPill = document.getElementById("copa-cajeta-unlock-pill");
      this.btnCopaCajetaClose = document.getElementById(
        "btn-copa-cajeta-close"
      );
      this.hudCupBadge = document.getElementById("hud-cup-badge");
      this.soloModeScreen = document.getElementById("solo-mode-screen");
      this.btnSoloCup = document.getElementById("btn-solo-cup");
      this.btnSoloFree = document.getElementById("btn-solo-free");
      this.btnSoloModeBack = document.getElementById("btn-solo-mode-back");
      this.btnSoloModeConfirm = document.getElementById("btn-solo-mode-go");
      this.btnStartLabel = document.getElementById("btn-start-label");
      this.trackHeaderTitleEl = document.getElementById("track-header-title");
      this.trackControlsHintEl = document.getElementById("track-controls-hint");
      this.btnTrackGoLabelEl = document.getElementById("btn-track-go-label");
      this.btnTabCup = document.getElementById("btn-tab-cup");
      this.btnTabFree = document.getElementById("btn-tab-free");
      this.cupListCol = document.getElementById("cup-list-col");
      this.trackListCol = document.getElementById("track-list-col");
      this.trackPreviewImg = document.getElementById("track-preview-img");
      this.trackPreviewCanvas = document.getElementById("track-preview-canvas");
      this.trackPreviewCaption = document.getElementById("track-preview-caption");
      this.btnTrackPradera = document.getElementById("btn-track-pradera");
      this.btnTrackSlp = document.getElementById("btn-track-slp");
      this.btnTrackArcoiris = document.getElementById("btn-track-arcoiris");
      this.btnTrackConstanzo = document.getElementById("btn-track-constanzo");
      this.btnTrackTiendaConstanzo = document.getElementById("btn-track-tienda-constanzo");
      this.btnTrackFierreros = document.getElementById("btn-track-fierreros");
      this.btnTrackBack = document.getElementById("btn-track-back");
      this.btnTrackGo = document.getElementById("btn-track-go");
      this.btnOnlineTrackPradera = document.getElementById("btn-online-track-pradera");
      this.btnOnlineTrackSlp = document.getElementById("btn-online-track-slp");
      this.btnOnlineTrackArcoiris = document.getElementById("btn-online-track-arcoiris");
      this.btnOnlineTrackConstanzo = document.getElementById("btn-online-track-constanzo");
      this.btnOnlineTrackTiendaConstanzo = document.getElementById("btn-online-track-tienda-constanzo");
      this.btnOnlineTrackFierreros = document.getElementById("btn-online-track-fierreros");
      this.btnOnlineModeFree = document.getElementById("btn-online-mode-free");
      this.btnOnlineModeCup = document.getElementById("btn-online-mode-cup");
      this.onlineCupSelector = document.getElementById("online-cup-selector");
      this.btnOnlineCupButtons = Array.from(
        document.querySelectorAll("#online-cup-selector [data-cup-id]")
      );
      this.minimapCanvas = document.getElementById("minimap-canvas");
      this.minimapCtx = this.minimapCanvas.getContext("2d");
      const podiumCanvas = document.getElementById("podium-canvas");
      this.podiumCeremony = podiumCanvas ? new PodiumCeremony(podiumCanvas) : null;
      this.loadPersistedSecretUnlocks();
      this.preloadRacerPreviews();
      this.buildRacerPicker();
      this.buildOnlineRacerStrip();
      this.renderSelectedPreview();
      this.updateControlsCopy();
      this.bindEvents();
      this.initOrientationGuard();
      this.updateModeFocusVisual();
    }
    loadPersistedSecretUnlocks() {
      try {
        const raw = window.localStorage?.getItem(STORAGE_UNLOCKED_SECRETS_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return;
        const validIds = new Set(SECRET_UNLOCK_SEQUENCE);
        for (const item of parsed) {
          if (typeof item === "string" && validIds.has(item)) {
            this.unlockedSecretIds.add(item);
          }
        }
      } catch {
      }
    }
    savePersistedSecretUnlocks() {
      try {
        const validIds = Array.from(this.unlockedSecretIds).filter(
          (id) => SECRET_UNLOCK_SEQUENCE.includes(id)
        );
        window.localStorage?.setItem(STORAGE_UNLOCKED_SECRETS_KEY, JSON.stringify(validIds));
      } catch {
      }
    }
    getVisibleRacers() {
      return RACERS.filter((r) => !r.hidden || this.unlockedSecretIds.has(r.id));
    }
    isRacerUnlocked(racerId) {
      const racer = RACERS.find((r) => r.id === racerId);
      if (!racer) return false;
      return !racer.hidden || this.unlockedSecretIds.has(racerId);
    }
    getUnlockedSecretIds() {
      return Array.from(this.unlockedSecretIds);
    }
    stepModeFocus(delta) {
      this.focusedModeIndex = (this.focusedModeIndex + delta + MODE_ORDER.length) % MODE_ORDER.length;
      this.updateModeFocusVisual();
    }
    confirmFocusedMode() {
      const mode = MODE_ORDER[this.focusedModeIndex] ?? "solo";
      this.callbacks.onSelectMode(mode);
    }
    updateModeFocusVisual() {
      const btns = [this.btnModeSolo, this.btnModeLocal, this.btnModeOnline];
      btns.forEach((btn, idx) => {
        btn.classList.toggle("focused", idx === this.focusedModeIndex);
      });
    }
    registerItemIconSources(sources) {
      Object.assign(this.resolvedItemSrcs, sources);
    }
    preloadRacerPreviews() {
      const urls = /* @__PURE__ */ new Set();
      const addAngles = (a) => {
        urls.add(a.backPath);
        urls.add(a.back34Path);
        urls.add(a.sidePath);
        urls.add(a.front34Path);
        urls.add(a.frontPath);
      };
      for (const r of RACERS) {
        urls.add(r.iconPath);
        addAngles(r.angles);
        if (r.outfits) {
          for (const o of r.outfits) {
            urls.add(o.iconPath);
            addAngles(o.angles);
          }
        }
      }
      for (const meta of Object.values(ITEMS)) {
        urls.add(meta.imagePath);
      }
      urls.add("assets/backgrounds/cover_los_angeles.png");
      urls.add("assets/backgrounds/cover_tienda_constanzo.png");
      urls.add("assets/sprites/copa_cajeta_trophy.png");
      for (const url of urls) {
        const img = new Image();
        img.src = url;
        this.preloadedImages.push(img);
      }
    }
    handleRacerIconClick(racerId) {
      if (this.currentMode === "local" && this.activeClickTarget === 2) {
        this.selectRacerP2(racerId);
        return;
      }
      const nextSecretId = SECRET_UNLOCK_SEQUENCE.find((id) => !this.isRacerUnlocked(id));
      if (racerId === SECRET_TRIGGER_RACER_ID && nextSecretId) {
        this.secretPapelClickCount += 1;
        if (this.secretPapelClickCount >= SECRET_REQUIRED_CLICKS) {
          this.secretPapelClickCount = 0;
          this.unlockSecretRacer(nextSecretId);
          return;
        }
      } else {
        this.secretPapelClickCount = 0;
      }
      this.selectRacer(racerId, false);
    }
    unlockSecretRacer(racerId) {
      const racer = RACERS.find((r) => r.id === racerId);
      if (!racer || this.unlockedSecretIds.has(racerId)) return;
      this.unlockedSecretIds.add(racerId);
      this.savePersistedSecretUnlocks();
      this.justUnlockedRacerId = racerId;
      this.buildRacerPicker();
      this.buildOnlineRacerStrip();
      this.selectRacer(racerId, false);
      this.showSecretUnlockBanner(`★ ¡PERSONAJE SECRETO DESBLOQUEADO: ${racer.name.toUpperCase()}! ★`);
      this.callbacks.onSecretUnlocked?.(racerId);
    }
    showSecretUnlockBanner(text, durationMs = 3400) {
      if (!this.secretUnlockBanner) return;
      if (this.secretBannerTimeout !== null) {
        window.clearTimeout(this.secretBannerTimeout);
        this.secretBannerTimeout = null;
      }
      this.secretUnlockBanner.textContent = text;
      this.secretUnlockBanner.classList.remove("hidden");
      this.secretBannerTimeout = window.setTimeout(() => {
        this.secretUnlockBanner?.classList.add("hidden");
        this.secretBannerTimeout = null;
      }, durationMs);
    }
    hideSecretUnlockBanner() {
      if (this.secretBannerTimeout !== null) {
        window.clearTimeout(this.secretBannerTimeout);
        this.secretBannerTimeout = null;
      }
      this.secretUnlockBanner?.classList.add("hidden");
    }
    buildRacerPicker() {
      const visibleRacers = this.getVisibleRacers();
      this.racerPicker.innerHTML = "";
      this.rosterCountEl.textContent = `${visibleRacers.length} CORREDORES`;
      if (this.hudPosTotalEl) {
        this.hudPosTotalEl.textContent = `/ ${visibleRacers.length}`;
      }
      for (const racer of visibleRacers) {
        const isSelected = racer.id === this.selectedRacerId;
        const isSelectedP2 = this.currentMode === "local" && racer.id === this.selectedRacerP2Id;
        const isJustUnlocked = racer.id === this.justUnlockedRacerId;
        const activeOutfit = getRacerOutfit(racer, this.getSelectedOutfitIndex(racer.id));
        const btn = document.createElement("button");
        btn.type = "button";
        const specialCls = racer.specialCard ? " special-card" : "";
        btn.className = `racer-icon-btn${specialCls}${isSelected ? " selected" : ""}${isSelectedP2 ? " selected-p2" : ""}${isJustUnlocked ? " secret-just-unlocked" : ""}`;
        btn.dataset.racerId = racer.id;
        btn.setAttribute("aria-pressed", String(isSelected));
        btn.setAttribute("aria-label", racer.name);
        btn.title = `${racer.name} (${racer.tag})`;
        btn.innerHTML = `
        <span class="cursor-1p" aria-hidden="true">1P</span>
        <span class="cursor-2p" aria-hidden="true">2P</span>
        <span class="cursor-corner tl" aria-hidden="true"></span>
        <span class="cursor-corner tr" aria-hidden="true"></span>
        <span class="cursor-corner bl" aria-hidden="true"></span>
        <span class="cursor-corner br" aria-hidden="true"></span>
        ${racer.specialCard ? '<span class="special-card-star" aria-hidden="true">★</span>' : ""}
        <img class="racer-head-img" src="${activeOutfit.iconPath}" alt="${racer.name}" />
      `;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.handleRacerIconClick(racer.id);
        });
        const cell = document.createElement("div");
        cell.className = "racer-card-cell";
        const nameLbl = document.createElement("span");
        nameLbl.className = "racer-card-name";
        nameLbl.textContent = racer.name;
        cell.appendChild(btn);
        cell.appendChild(nameLbl);
        this.racerPicker.appendChild(cell);
      }
      this.justUnlockedRacerId = null;
      const totalSlots = Math.max(
        MIN_GRID_SLOTS,
        Math.ceil(visibleRacers.length / GRID_COLUMNS) * GRID_COLUMNS
      );
      const emptyCount = totalSlots - visibleRacers.length;
      for (let i = 0; i < emptyCount; i++) {
        const cell = document.createElement("div");
        cell.className = "racer-card-cell";
        const empty = document.createElement("div");
        empty.className = "racer-icon-empty";
        empty.setAttribute("aria-hidden", "true");
        empty.title = "Próximamente más corredores";
        empty.innerHTML = `<span class="empty-mark">?</span>`;
        cell.appendChild(empty);
        this.racerPicker.appendChild(cell);
      }
      this.startSelectedTurntable();
    }
    buildOnlineRacerStrip() {
      const visibleRacers = this.getVisibleRacers();
      this.onlineRacerStripEl.innerHTML = "";
      for (const racer of visibleRacers) {
        const activeOutfit = getRacerOutfit(racer, this.getSelectedOutfitIndex(racer.id));
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `online-racer-mini${racer.id === this.selectedRacerId ? " selected" : ""}`;
        btn.dataset.racerId = racer.id;
        btn.title = racer.name;
        btn.innerHTML = `<img src="${activeOutfit.iconPath}" alt="${racer.name}" />`;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.selectRacer(racer.id, false);
          this.callbacks.onOnlineSelectRacer(racer.id);
          this.syncOnlineRacerSelection();
        });
        this.onlineRacerStripEl.appendChild(btn);
      }
      this.syncOnlineRacerSelection();
    }
    syncOnlineRacerSelection() {
      const racer = this.getSelectedRacer();
      const hasOutfits = Boolean(racer.outfits && racer.outfits.length > 1);
      const activeOutfit = getRacerOutfit(racer, this.getSelectedOutfitIndex(racer.id));
      this.onlineSelectedNameEl.textContent = hasOutfits && activeOutfit.label ? `${racer.name.toUpperCase()} (${activeOutfit.label.toUpperCase()})` : racer.name.toUpperCase();
      this.btnOnlineOutfit?.classList.toggle("hidden", !hasOutfits);
      const btns = this.onlineRacerStripEl.querySelectorAll(".online-racer-mini");
      btns.forEach((btn) => {
        btn.classList.toggle("selected", btn.dataset.racerId === this.selectedRacerId);
      });
    }
    getSelectedRacer() {
      const visible = this.getVisibleRacers();
      return visible.find((r) => r.id === this.selectedRacerId) ?? visible[0] ?? RACERS[0];
    }
    getSelectedRacerP2() {
      const visible = this.getVisibleRacers();
      return visible.find((r) => r.id === this.selectedRacerP2Id) ?? visible[1] ?? visible[0] ?? RACERS[0];
    }
    getSelectedOutfitIndex(racerId) {
      return this.selectedOutfits[racerId] ?? 0;
    }
    getSelectedOutfitId(racerId) {
      const racer = RACERS.find((r) => r.id === racerId);
      if (!racer?.outfits?.length) return void 0;
      return getRacerOutfit(racer, this.getSelectedOutfitIndex(racerId)).id;
    }
    toggleOutfitForSlot(slot) {
      const racer = slot === 2 ? this.getSelectedRacerP2() : this.getSelectedRacer();
      if (!racer.outfits || racer.outfits.length <= 1) return false;
      const nextIdx = (this.getSelectedOutfitIndex(racer.id) + 1) % racer.outfits.length;
      this.selectedOutfits[racer.id] = nextIdx;
      const activeOutfit = getRacerOutfit(racer, nextIdx);
      const btn = this.racerPicker.querySelector(
        `.racer-icon-btn[data-racer-id="${racer.id}"]`
      );
      const img = btn?.querySelector(".racer-head-img");
      if (img) {
        img.src = activeOutfit.iconPath;
      }
      const onlineImg = this.onlineRacerStripEl.querySelector(
        `.online-racer-mini[data-racer-id="${racer.id}"] img`
      );
      if (onlineImg) {
        onlineImg.src = activeOutfit.iconPath;
      }
      this.renderSelectedPreview();
      this.callbacks.onToggleOutfit(racer.id, nextIdx);
      return true;
    }
    toggleSelectedOutfit() {
      if (this.currentMode === "local") {
        if (this.toggleOutfitForSlot(this.activeClickTarget)) return true;
        return this.toggleOutfitForSlot(this.activeClickTarget === 1 ? 2 : 1);
      }
      return this.toggleOutfitForSlot(1);
    }
    applyTurntableFrame() {
      const racer = this.getSelectedRacer();
      const activeOutfit = getRacerOutfit(racer, this.getSelectedOutfitIndex(racer.id));
      const frame = TURNTABLE_SEQUENCE[this.turntableStep % TURNTABLE_SEQUENCE.length](
        activeOutfit.angles
      );
      if (this.previewKartImg.dataset.frameSrc !== frame.src) {
        this.previewKartImg.dataset.frameSrc = frame.src;
        this.previewKartImg.src = frame.src;
      }
      const vehicleLabel = racer.vehicleType === "motorcycle" ? "motocicleta" : "kart";
      this.previewKartImg.alt = `${racer.name} en su ${vehicleLabel}`;
      this.previewKartImg.style.transform = frame.flip ? "scaleX(-1)" : "";
      if (this.currentMode === "local") {
        if (this.dualImgP1) {
          if (this.dualImgP1.dataset.frameSrc !== frame.src) {
            this.dualImgP1.dataset.frameSrc = frame.src;
            this.dualImgP1.src = frame.src;
          }
          this.dualImgP1.style.transform = frame.flip ? "scaleX(-1)" : "";
        }
        const racerP2 = this.getSelectedRacerP2();
        const outfitP2 = getRacerOutfit(racerP2, this.getSelectedOutfitIndex(racerP2.id));
        const frameP2 = TURNTABLE_SEQUENCE[this.turntableStep % TURNTABLE_SEQUENCE.length](
          outfitP2.angles
        );
        if (this.dualImgP2) {
          if (this.dualImgP2.dataset.frameSrc !== frameP2.src) {
            this.dualImgP2.dataset.frameSrc = frameP2.src;
            this.dualImgP2.src = frameP2.src;
          }
          this.dualImgP2.style.transform = frameP2.flip ? "scaleX(-1)" : "";
        }
      }
    }
    startSelectedTurntable() {
      if (this.turntableInterval !== null) {
        window.clearInterval(this.turntableInterval);
      }
      this.turntableInterval = window.setInterval(() => {
        if (this.titleScreen.classList.contains("hidden")) return;
        if (performance.now() < this.manualSpinHoldUntil) return;
        this.turntableStep = (this.turntableStep + 1) % TURNTABLE_SEQUENCE.length;
        this.applyTurntableFrame();
      }, 440);
    }
    spinTurntable(delta) {
      const len = TURNTABLE_SEQUENCE.length;
      this.turntableStep = (this.turntableStep + delta + len) % len;
      this.manualSpinHoldUntil = performance.now() + 2200;
      this.applyTurntableFrame();
    }
    renderStatPips(value) {
      let html = "";
      for (let i = 1; i <= 5; i++) {
        html += `<span class="stat-pip${i <= value ? " filled" : ""}"></span>`;
      }
      return html;
    }
    renderSelectedPreview() {
      const racer = this.getSelectedRacer();
      this.previewRacerName.textContent = racer.name.toUpperCase();
      this.previewRacerTag.textContent = racer.tag.toUpperCase();
      this.previewColorDot.style.background = racer.cssColor;
      this.applyTurntableFrame();
      const hasOutfits = Boolean(racer.outfits && racer.outfits.length > 1);
      this.btnToggleOutfit.classList.toggle("hidden", !hasOutfits);
      this.previewStage?.classList.toggle("has-outfit", hasOutfits);
      if (hasOutfits) {
        const activeOutfit = getRacerOutfit(racer, this.getSelectedOutfitIndex(racer.id));
        this.outfitLabelEl.textContent = (activeOutfit.label ?? "").toUpperCase();
      }
      this.selectedStatsEl.innerHTML = `
      <div class="stat-row">
        <span class="stat-lbl">VELOCIDAD</span>
        <div class="stat-pips">${this.renderStatPips(racer.statSpeed)}</div>
      </div>
      <div class="stat-row">
        <span class="stat-lbl">ACELERACIÓN</span>
        <div class="stat-pips">${this.renderStatPips(racer.statAccel)}</div>
      </div>
      <div class="stat-row">
        <span class="stat-lbl">MANEJO</span>
        <div class="stat-pips">${this.renderStatPips(racer.statHandling)}</div>
      </div>
    `;
      if (this.dualNameP1) {
        this.dualNameP1.textContent = racer.name.toUpperCase();
      }
      if (this.btnToggleOutfitP1) {
        this.btnToggleOutfitP1.classList.toggle("hidden", !hasOutfits);
        if (hasOutfits && this.outfitLabelP1) {
          const activeOutfitP1 = getRacerOutfit(racer, this.getSelectedOutfitIndex(racer.id));
          this.outfitLabelP1.textContent = (activeOutfitP1.label ?? "").toUpperCase();
        }
      }
      const racerP2 = this.getSelectedRacerP2();
      const hasOutfitsP2 = Boolean(racerP2.outfits && racerP2.outfits.length > 1);
      if (this.dualNameP2) {
        this.dualNameP2.textContent = racerP2.name.toUpperCase();
      }
      if (this.btnToggleOutfitP2) {
        this.btnToggleOutfitP2.classList.toggle("hidden", !hasOutfitsP2);
        if (hasOutfitsP2 && this.outfitLabelP2) {
          const activeOutfitP2 = getRacerOutfit(racerP2, this.getSelectedOutfitIndex(racerP2.id));
          this.outfitLabelP2.textContent = (activeOutfitP2.label ?? "").toUpperCase();
        }
      }
    }
    computeNextGridIndex(currentId, dx, dy) {
      const visible = this.getVisibleRacers();
      const count = visible.length;
      if (count <= 1) return null;
      const idx = Math.max(0, visible.findIndex((r) => r.id === currentId));
      let nextIdx = idx;
      if (dx !== 0) {
        nextIdx = (idx + dx + count) % count;
      } else if (dy !== 0) {
        const col = idx % GRID_COLUMNS;
        const totalRows = Math.ceil(count / GRID_COLUMNS);
        if (totalRows <= 1) {
          nextIdx = (idx + dy + count) % count;
        } else {
          let row = Math.floor(idx / GRID_COLUMNS);
          for (let tries = 0; tries < totalRows; tries++) {
            row = (row + dy + totalRows) % totalRows;
            const candidate = row * GRID_COLUMNS + col;
            if (candidate < count) {
              nextIdx = candidate;
              break;
            }
          }
        }
      }
      return nextIdx !== idx ? visible[nextIdx].id : null;
    }
    navigateGrid(dx, dy) {
      const nextId = this.computeNextGridIndex(this.selectedRacerId, dx, dy);
      if (nextId) {
        this.selectRacer(nextId);
      }
    }
    navigateGridP2(dx, dy) {
      const nextId = this.computeNextGridIndex(this.selectedRacerP2Id, dx, dy);
      if (nextId) {
        this.selectRacerP2(nextId);
      }
    }
    selectRacer(racerId, resetSecretClicks = true) {
      if (!this.isRacerUnlocked(racerId)) return;
      if (resetSecretClicks) {
        this.secretPapelClickCount = 0;
      }
      this.selectedRacerId = racerId;
      this.turntableStep = 0;
      this.manualSpinHoldUntil = 0;
      this.syncGridHighlights(1);
      this.renderSelectedPreview();
      this.syncOnlineRacerSelection();
      this.callbacks.onSelectRacer(racerId);
    }
    selectRacerP2(racerId) {
      if (!this.isRacerUnlocked(racerId)) return;
      this.selectedRacerP2Id = racerId;
      this.syncGridHighlights(2);
      this.renderSelectedPreview();
      this.callbacks.onSelectRacerP2?.(racerId);
    }
    syncGridHighlights(scrollTarget) {
      const buttons = this.racerPicker.querySelectorAll(".racer-icon-btn");
      const target = scrollTarget ?? this.activeClickTarget;
      buttons.forEach((btn) => {
        const id = btn.dataset.racerId;
        const activeP1 = id === this.selectedRacerId;
        const activeP2 = this.currentMode === "local" && id === this.selectedRacerP2Id;
        btn.classList.toggle("selected", activeP1);
        btn.classList.toggle("selected-p2", activeP2);
        btn.setAttribute("aria-pressed", String(activeP1 || activeP2));
        if (target === 1 && activeP1 || target === 2 && activeP2) {
          btn.scrollIntoView({ block: "nearest", inline: "nearest" });
        }
      });
    }
    getSelectedRacerId() {
      return this.selectedRacerId;
    }
    getSelectedRacerP2Id() {
      return this.selectedRacerP2Id;
    }
    setActiveClickTarget(target) {
      this.activeClickTarget = target;
      this.btnTargetP1?.classList.toggle("active-p1", target === 1);
      this.btnTargetP2?.classList.toggle("active-p2", target === 2);
    }
    isTouchDevice() {
      return Boolean(
        window.matchMedia?.("(pointer: coarse)").matches || typeof navigator !== "undefined" && navigator.maxTouchPoints > 0
      );
    }
    tryLockLandscape() {
      if (!this.isTouchDevice()) return;
      try {
        const orientation = screen.orientation;
        if (orientation && typeof orientation.lock === "function") {
          orientation.lock("landscape").catch(() => {
          });
        }
      } catch {
      }
    }
    initOrientationGuard() {
      const check = () => {
        const portraitMobile = this.isTouchDevice() && window.innerHeight > window.innerWidth;
        if (this.rotateOverlay) {
          this.rotateOverlay.classList.toggle("hidden", !portraitMobile);
        }
        if (portraitMobile !== this.orientationBlocked) {
          this.orientationBlocked = portraitMobile;
          this.callbacks.onOrientationBlocked?.(portraitMobile);
        }
      };
      window.addEventListener("resize", check);
      window.addEventListener("orientationchange", check);
      check();
    }
    updateControlsCopy() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      if (this.currentMode === "local") {
        this.controlsHint.textContent = "1P: WASD • 2P: Flechas • R: Ropa • Enter: Pista";
        return;
      }
      if (isCoarse) {
        this.controlsHint.textContent = "Toca un personaje • Pulsa ¡A CORRER!";
      } else {
        this.controlsHint.textContent = "Flechas / WASD: Elegir • R: Cambiar Ropa • Enter: Correr";
      }
    }
    setCupProgress(progress) {
      this.cupProgress = {
        wonCups: [...progress.wonCups],
        bestPoints: { ...progress.bestPoints },
        polvoCosmicoUnlocked: Boolean(progress.polvoCosmicoUnlocked)
      };
      this.renderCupList();
    }
    isCupModeSelected() {
      return this.cupSelectionMode;
    }
    getSelectedCupId() {
      return this.selectedCupId;
    }
    isCupUnlocked(cupId) {
      const cup = CUPS.find((c) => c.id === cupId);
      if (!cup) return false;
      return !cup.unlockable || this.cupProgress.polvoCosmicoUnlocked;
    }
    setTrackSelectionTab(isCupMode) {
      this.cupSelectionMode = isCupMode;
      this.btnTabCup?.classList.toggle("active", isCupMode);
      this.btnTabCup?.setAttribute("aria-selected", String(isCupMode));
      this.btnTabFree?.classList.toggle("active", !isCupMode);
      this.btnTabFree?.setAttribute("aria-selected", String(!isCupMode));
      this.cupListCol?.classList.toggle("hidden", !isCupMode);
      this.trackListCol?.classList.toggle("hidden", isCupMode);
      if (this.trackHeaderTitleEl) {
        this.trackHeaderTitleEl.textContent = isCupMode ? "MODO COPA" : "PISTA LIBRE";
      }
      if (this.trackControlsHintEl) {
        this.trackControlsHintEl.textContent = isCupMode ? "Arriba / Abajo: Elegir Copa • Enter: ¡Iniciar Copa!" : "Arriba / Abajo: Elegir Pista • Enter: ¡A Correr!";
      }
      if (this.btnTrackGoLabelEl) {
        this.btnTrackGoLabelEl.textContent = isCupMode ? "¡INICIAR COPA!" : "¡A CORRER!";
      }
      if (isCupMode) {
        this.renderCupList();
        this.syncCupPreview();
      } else {
        this.syncTrackButtons();
        this.renderTrackPreviewCanvas(this.selectedTrackId);
      }
    }
    selectCup(cupId, notify = true) {
      if (!this.isCupUnlocked(cupId)) return;
      this.selectedCupId = cupId;
      this.renderCupList();
      this.syncCupPreview();
      if (notify) {
        this.callbacks.onSelectCup?.(cupId);
      }
    }
    stepCupSelection(delta) {
      const unlocked = CUPS.filter((c) => this.isCupUnlocked(c.id));
      if (unlocked.length === 0) return;
      const idx = Math.max(0, unlocked.findIndex((c) => c.id === this.selectedCupId));
      const next = unlocked[(idx + delta + unlocked.length) % unlocked.length];
      this.selectCup(next.id);
    }
    syncCupPreview() {
      const cup = CUPS.find((c) => c.id === this.selectedCupId) ?? CUPS[0];
      const firstTrack = cup.tracks[0] ?? "pradera";
      this.renderTrackPreviewCanvas(firstTrack);
      if (this.trackPreviewCaption) {
        this.trackPreviewCaption.textContent = `${cup.name}: ${cup.subtitle}`;
      }
    }
    renderCupList() {
      if (!this.cupListCol) return;
      this.cupListCol.innerHTML = "";
      const wonStandardCount = STANDARD_CUP_IDS.filter(
        (id) => this.cupProgress.wonCups.includes(id)
      ).length;
      for (const cup of CUPS) {
        const unlocked = this.isCupUnlocked(cup.id);
        const isWon = this.cupProgress.wonCups.includes(cup.id);
        const isSelected = unlocked && cup.id === this.selectedCupId;
        const isCosmic = cup.id === "polvo_cosmico";
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.cupId = cup.id;
        btn.disabled = !unlocked;
        btn.className = `cup-card-btn${isCosmic ? " cosmic" : ""}${isSelected ? " selected" : ""}${!unlocked ? " locked" : ""}`;
        const statusClass = !unlocked ? "locked" : isWon ? "won" : "open";
        const statusLabel = !unlocked ? `🔒 BLOQUEADA (${wonStandardCount}/${STANDARD_CUP_IDS.length})` : isWon ? '<img class="cup-won-cajeta-icon" src="assets/sprites/copa_cajeta_trophy.png" alt="Copa Cajeta" />COPA CAJETA' : `${cup.tracks.length} CARRERAS`;
        const trackOrderText = unlocked ? cup.tracks.map((tid, idx) => {
          const t = TRACKS.find((tr) => tr.id === tid);
          return `${idx + 1}. ${t ? t.name : tid}`;
        }).join("  →  ") : `Gana el 1° lugar total en todas las demás copas (${wonStandardCount}/${STANDARD_CUP_IDS.length}) para desbloquear`;
        btn.innerHTML = `
        <div class="cup-card-top">
          <span class="cup-card-title">${isSelected ? "▶ " : ""}${isCosmic ? "✦ " : ""}${cup.name}</span>
          <span class="cup-status-pill ${statusClass}">${statusLabel}</span>
        </div>
        <div class="cup-tracks-list">${trackOrderText}</div>
      `;
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (!unlocked) return;
          this.selectCup(cup.id);
        });
        this.cupListCol.appendChild(btn);
      }
    }
    selectTrack(trackId, notify = true) {
      this.selectedTrackId = trackId;
      this.syncTrackButtons();
      this.renderTrackPreviewCanvas(trackId);
      if (notify) {
        this.callbacks.onSelectTrack(trackId);
      }
    }
    stepTrackSelection(delta) {
      if (this.cupSelectionMode) {
        this.stepCupSelection(delta);
        return;
      }
      const order = [
        "pradera",
        "slp_angeles",
        "arcoiris",
        "constanzo",
        "tienda_constanzo",
        "fierreros"
      ];
      const idx = Math.max(0, order.indexOf(this.selectedTrackId));
      const next = order[(idx + delta + order.length) % order.length];
      this.selectTrack(next);
    }
    getSelectedTrackId() {
      return this.selectedTrackId;
    }
    syncTrackButtons(onlineHostEditable = true) {
      const id = this.selectedTrackId;
      this.btnTrackPradera?.classList.toggle("selected", id === "pradera");
      this.btnTrackSlp?.classList.toggle("selected", id === "slp_angeles");
      this.btnTrackArcoiris?.classList.toggle("selected", id === "arcoiris");
      this.btnTrackConstanzo?.classList.toggle("selected", id === "constanzo");
      this.btnTrackTiendaConstanzo?.classList.toggle("selected", id === "tienda_constanzo");
      this.btnTrackFierreros?.classList.toggle("selected", id === "fierreros");
      this.btnOnlineTrackPradera?.classList.toggle("selected", id === "pradera");
      this.btnOnlineTrackSlp?.classList.toggle("selected", id === "slp_angeles");
      this.btnOnlineTrackArcoiris?.classList.toggle("selected", id === "arcoiris");
      this.btnOnlineTrackConstanzo?.classList.toggle("selected", id === "constanzo");
      this.btnOnlineTrackTiendaConstanzo?.classList.toggle("selected", id === "tienda_constanzo");
      this.btnOnlineTrackFierreros?.classList.toggle("selected", id === "fierreros");
      if (this.btnOnlineTrackPradera) this.btnOnlineTrackPradera.disabled = !onlineHostEditable;
      if (this.btnOnlineTrackSlp) this.btnOnlineTrackSlp.disabled = !onlineHostEditable;
      if (this.btnOnlineTrackArcoiris) this.btnOnlineTrackArcoiris.disabled = !onlineHostEditable;
      if (this.btnOnlineTrackConstanzo) this.btnOnlineTrackConstanzo.disabled = !onlineHostEditable;
      if (this.btnOnlineTrackTiendaConstanzo) {
        this.btnOnlineTrackTiendaConstanzo.disabled = !onlineHostEditable;
      }
      if (this.btnOnlineTrackFierreros) this.btnOnlineTrackFierreros.disabled = !onlineHostEditable;
      const meta = TRACKS.find((t) => t.id === id) ?? TRACKS[0];
      if (this.resultsTrackNameEl) {
        this.resultsTrackNameEl.textContent = meta.shortName;
      }
      if (this.trackPreviewCaption && !this.cupSelectionMode) {
        this.trackPreviewCaption.textContent = meta.subtitle;
      }
    }
    renderTrackPreviewCanvas(trackId) {
      const coverSrc = trackId === "pradera" ? "assets/backgrounds/cover_tangamanga.png" : trackId === "slp_angeles" ? "assets/backgrounds/cover_los_angeles.png" : trackId === "tienda_constanzo" ? "assets/backgrounds/cover_tienda_constanzo.png" : null;
      const useCoverImg = Boolean(coverSrc && this.trackPreviewImg);
      if (this.trackPreviewImg) {
        if (coverSrc) {
          if (this.trackPreviewImg.getAttribute("src") !== coverSrc) {
            this.trackPreviewImg.src = coverSrc;
          }
          this.trackPreviewImg.alt = trackId === "tienda_constanzo" ? "Portada de Tienda Constanzo" : trackId === "slp_angeles" ? "Portada de Circuito García Diego" : "Portada de Parque Tangamanga";
        }
        this.trackPreviewImg.classList.toggle("hidden", !useCoverImg);
      }
      if (this.trackPreviewCanvas) {
        this.trackPreviewCanvas.classList.toggle("hidden", useCoverImg);
      }
      if (useCoverImg) return;
      const canvas = this.trackPreviewCanvas;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.imageSmoothingEnabled = false;
      const horizonY = Math.round(h * 0.44);
      if (trackId === "fierreros") {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
        skyGrad.addColorStop(0, "#0ea5e9");
        skyGrad.addColorStop(1, "#bae6fd");
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, horizonY);
        ctx.fillStyle = "#7c8db0";
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.lineTo(55, horizonY - 22);
        ctx.lineTo(140, horizonY - 12);
        ctx.lineTo(235, horizonY - 26);
        ctx.lineTo(w, horizonY - 10);
        ctx.lineTo(w, horizonY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#cbb89d";
        ctx.fillRect(0, horizonY, w, h - horizonY);
        ctx.fillStyle = "#78716c";
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - 46, horizonY);
        ctx.lineTo(w * 0.5 - 24, horizonY);
        ctx.lineTo(w * 0.5 - 126, h);
        ctx.lineTo(w * 0.5 - 168, h);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(w * 0.5 + 24, horizonY);
        ctx.lineTo(w * 0.5 + 46, horizonY);
        ctx.lineTo(w * 0.5 + 168, h);
        ctx.lineTo(w * 0.5 + 126, h);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#5c3a21";
        ctx.lineWidth = 2;
        for (let i = 1; i < 10; i++) {
          const t = i / 10 * (i / 10);
          const y = horizonY + t * (h - horizonY);
          const inX = 26 + t * 98;
          const outX = 44 + t * 120;
          ctx.beginPath();
          ctx.moveTo(w * 0.5 - outX, y);
          ctx.lineTo(w * 0.5 - inX, y);
          ctx.moveTo(w * 0.5 + inX, y);
          ctx.lineTo(w * 0.5 + outX, y);
          ctx.stroke();
        }
        ctx.strokeStyle = "#e2e8f0";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - 31, horizonY);
        ctx.lineTo(w * 0.5 - 137, h);
        ctx.moveTo(w * 0.5 - 39, horizonY);
        ctx.lineTo(w * 0.5 - 157, h);
        ctx.moveTo(w * 0.5 + 31, horizonY);
        ctx.lineTo(w * 0.5 + 137, h);
        ctx.moveTo(w * 0.5 + 39, horizonY);
        ctx.lineTo(w * 0.5 + 157, h);
        ctx.stroke();
        ctx.fillStyle = "#3f4b5b";
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - 24, horizonY);
        ctx.lineTo(w * 0.5 + 24, horizonY);
        ctx.lineTo(w * 0.5 + 106, h);
        ctx.lineTo(w * 0.5 - 106, h);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 5;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - 24, horizonY);
        ctx.lineTo(w * 0.5 - 108, h);
        ctx.moveTo(w * 0.5 + 24, horizonY);
        ctx.lineTo(w * 0.5 + 108, h);
        ctx.stroke();
        ctx.setLineDash([]);
        const leftCanopies = ["#ef4444", "#facc15", "#3b82f6"];
        const rightCanopies = ["#f97316", "#ec4899", "#ef4444"];
        for (let i = 0; i < 3; i++) {
          const cy = horizonY - 12 + i * 24;
          const cw = 36 + i * 10;
          const ch = 14 + i * 4;
          ctx.fillStyle = leftCanopies[i];
          ctx.fillRect(6, cy, cw, ch);
          ctx.fillStyle = rightCanopies[i];
          ctx.fillRect(w - cw - 6, cy, cw, ch);
        }
        const papelColors = ["#ec4899", "#facc15", "#06b6d4", "#f97316", "#22c55e", "#ef4444", "#a855f7"];
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(16, 18);
        ctx.quadraticCurveTo(w * 0.5, 34, w - 16, 18);
        ctx.stroke();
        for (let i = 0; i < 7; i++) {
          const fx = 34 + i * 42;
          const sag = Math.sin((i + 0.5) / 7 * Math.PI) * 10;
          ctx.fillStyle = papelColors[i % papelColors.length];
          ctx.fillRect(fx - 10, 18 + sag, 20, 14);
        }
        ctx.fillStyle = "#991b1b";
        ctx.fillRect(w * 0.5 - 70, horizonY - 12, 140, 22);
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2;
        ctx.strokeRect(w * 0.5 - 70, horizonY - 12, 140, 22);
        ctx.fillStyle = "#fef08a";
        ctx.font = "bold 10px Silkscreen, monospace";
        ctx.textAlign = "center";
        ctx.fillText("LOS FIERREROS", w * 0.5, horizonY + 3);
      } else if (trackId === "constanzo") {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
        skyGrad.addColorStop(0, "#451a03");
        skyGrad.addColorStop(0.55, "#78350f");
        skyGrad.addColorStop(1, "#b45309");
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, horizonY);
        ctx.fillStyle = "#fde68a";
        for (let i = 0; i < 4; i++) {
          const ax = 36 + i * 82;
          ctx.beginPath();
          ctx.arc(ax, horizonY - 22, 16, Math.PI, 0);
          ctx.lineTo(ax + 16, horizonY - 4);
          ctx.lineTo(ax - 16, horizonY - 4);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = "#d97706";
        ctx.fillRect(14, horizonY - 24, 34, 24);
        ctx.fillRect(w - 52, horizonY - 28, 38, 28);
        ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
        ctx.beginPath();
        ctx.arc(31, horizonY - 32, 8, 0, Math.PI * 2);
        ctx.arc(w - 34, horizonY - 36, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#c89b6e";
        ctx.fillRect(0, horizonY, w, h - horizonY);
        ctx.fillStyle = "#4a210d";
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - 42, horizonY);
        ctx.lineTo(w * 0.5 - 24, horizonY);
        ctx.lineTo(w * 0.5 - 118, h);
        ctx.lineTo(w * 0.5 - 160, h);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(w * 0.5 + 24, horizonY);
        ctx.lineTo(w * 0.5 + 42, horizonY);
        ctx.lineTo(w * 0.5 + 160, h);
        ctx.lineTo(w * 0.5 + 118, h);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#5c3018";
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - 24, horizonY);
        ctx.lineTo(w * 0.5 + 24, horizonY);
        ctx.lineTo(w * 0.5 + 112, h);
        ctx.lineTo(w * 0.5 - 112, h);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#dc2626";
        ctx.lineWidth = 6;
        ctx.setLineDash([9, 9]);
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - 25, horizonY);
        ctx.lineTo(w * 0.5 - 115, h);
        ctx.moveTo(w * 0.5 + 25, horizonY);
        ctx.lineTo(w * 0.5 + 115, h);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#78350f";
        ctx.fillRect(w * 0.5 - 76, horizonY - 12, 152, 22);
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2;
        ctx.strokeRect(w * 0.5 - 76, horizonY - 12, 152, 22);
        ctx.fillStyle = "#fde047";
        ctx.font = "bold 10px Silkscreen, monospace";
        ctx.textAlign = "center";
        ctx.fillText("FÁBRICA CONSTANZO", w * 0.5, horizonY + 3);
      } else if (trackId === "arcoiris") {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
        skyGrad.addColorStop(0, "#090d24");
        skyGrad.addColorStop(0.55, "#1e1b4b");
        skyGrad.addColorStop(1, "#4c1d95");
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, horizonY);
        ctx.fillStyle = "#ffffff";
        for (let i = 0; i < 42; i++) {
          const sx = (i * 73 + 19) % w;
          const sy = (i * 41 + 7) % (horizonY - 6);
          ctx.fillRect(sx, sy, i % 5 === 0 ? 3 : 2, i % 5 === 0 ? 3 : 2);
        }
        ctx.fillStyle = "#f472b6";
        ctx.beginPath();
        ctx.arc(w * 0.22, horizonY * 0.45, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(w * 0.22, horizonY * 0.45, 24, 6, -0.25, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#060918";
        ctx.fillRect(0, horizonY, w, h - horizonY);
        const bands = ["#ef4444", "#f97316", "#facc15", "#22c55e", "#06b6d4", "#3b82f6", "#a855f7"];
        const rows = 14;
        for (let r = 0; r < rows; r++) {
          const t0 = r / rows;
          const t1 = (r + 1) / rows;
          const y0 = horizonY + t0 * t0 * (h - horizonY);
          const y1 = horizonY + t1 * t1 * (h - horizonY);
          const hw0 = 26 + t0 * 116;
          const hw1 = 26 + t1 * 116;
          ctx.fillStyle = bands[r % bands.length];
          ctx.beginPath();
          ctx.moveTo(w * 0.5 - hw0, y0);
          ctx.lineTo(w * 0.5 + hw0, y0);
          ctx.lineTo(w * 0.5 + hw1, y1);
          ctx.lineTo(w * 0.5 - hw1, y1);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - 26, horizonY);
        ctx.lineTo(w * 0.5 - 142, h);
        ctx.moveTo(w * 0.5 + 26, horizonY);
        ctx.lineTo(w * 0.5 + 142, h);
        ctx.stroke();
        const archCols = ["#ef4444", "#facc15", "#4ade80", "#38bdf8", "#c084fc"];
        archCols.forEach((col, i) => {
          ctx.strokeStyle = col;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(w * 0.5, horizonY + 18, 66 - i * 4, Math.PI, 0);
          ctx.stroke();
        });
      } else if (trackId === "slp_angeles") {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
        skyGrad.addColorStop(0, "#38bdf8");
        skyGrad.addColorStop(1, "#bae6fd");
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, horizonY);
        ctx.fillStyle = "#64748b";
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.lineTo(50, horizonY - 26);
        ctx.lineTo(130, horizonY - 14);
        ctx.lineTo(220, horizonY - 30);
        ctx.lineTo(w, horizonY - 12);
        ctx.lineTo(w, horizonY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#d97706";
        ctx.fillRect(16, horizonY - 22, 46, 22);
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(245, horizonY - 26, 58, 26);
        ctx.fillStyle = "#b45309";
        ctx.beginPath();
        ctx.arc(165, horizonY - 14, 14, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = "#d1d5db";
        ctx.fillRect(0, horizonY, w, h - horizonY);
        ctx.fillStyle = "#374151";
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - 24, horizonY);
        ctx.lineTo(w * 0.5 + 24, horizonY);
        ctx.lineTo(w * 0.5 + 112, h);
        ctx.lineTo(w * 0.5 - 112, h);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - 25, horizonY);
        ctx.lineTo(w * 0.5 - 115, h);
        ctx.moveTo(w * 0.5 + 25, horizonY);
        ctx.lineTo(w * 0.5 + 115, h);
        ctx.stroke();
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.fillRect(w * 0.5 - 74, h - 28, 148, 20);
        ctx.fillStyle = "#fde047";
        ctx.font = "bold 10px Silkscreen, monospace";
        ctx.textAlign = "center";
        ctx.fillText("GARCÍA DIEGO 130", w * 0.5, h - 14);
      } else {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
        skyGrad.addColorStop(0, "#38bdf8");
        skyGrad.addColorStop(1, "#e0f2fe");
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, horizonY);
        ctx.fillStyle = "#22c55e";
        ctx.beginPath();
        ctx.arc(70, horizonY + 10, 52, Math.PI, 0);
        ctx.arc(175, horizonY + 14, 62, Math.PI, 0);
        ctx.arc(275, horizonY + 10, 54, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = "#4ade80";
        ctx.fillRect(0, horizonY, w, h - horizonY);
        ctx.fillStyle = "#4b5563";
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - 22, horizonY);
        ctx.lineTo(w * 0.5 + 22, horizonY);
        ctx.lineTo(w * 0.5 + 112, h);
        ctx.lineTo(w * 0.5 - 112, h);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 6;
        ctx.setLineDash([10, 10]);
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - 23, horizonY);
        ctx.lineTo(w * 0.5 - 115, h);
        ctx.moveTo(w * 0.5 + 23, horizonY);
        ctx.lineTo(w * 0.5 + 115, h);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 8]);
        ctx.beginPath();
        ctx.moveTo(w * 0.5, horizonY + 4);
        ctx.lineTo(w * 0.5, h);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    bindEvents() {
      this.btnTrackPradera?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.selectTrack("pradera");
      });
      this.btnTrackSlp?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.selectTrack("slp_angeles");
      });
      this.btnTrackArcoiris?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.selectTrack("arcoiris");
      });
      this.btnTrackConstanzo?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.selectTrack("constanzo");
      });
      this.btnTrackTiendaConstanzo?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.selectTrack("tienda_constanzo");
      });
      this.btnTrackFierreros?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.selectTrack("fierreros");
      });
      this.btnTabCup?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.setTrackSelectionTab(true);
      });
      this.btnTabFree?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.setTrackSelectionTab(false);
      });
      this.btnTrackBack?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onTrackBackToSelect();
      });
      this.btnTrackGo?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.tryLockLandscape();
        if (this.cupSelectionMode) {
          this.callbacks.onStartCup?.(this.selectedCupId);
        } else {
          this.callbacks.onStart();
        }
      });
      this.btnSoloCup?.addEventListener("mouseenter", () => {
        this.focusedSoloSubMode = "cup";
        this.updateSoloModeFocusVisual();
      });
      this.btnSoloFree?.addEventListener("mouseenter", () => {
        this.focusedSoloSubMode = "free";
        this.updateSoloModeFocusVisual();
      });
      this.btnSoloCup?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.focusedSoloSubMode = "cup";
        this.updateSoloModeFocusVisual();
        this.callbacks.onSoloModeSelected?.(true);
      });
      this.btnSoloFree?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.focusedSoloSubMode = "free";
        this.updateSoloModeFocusVisual();
        this.callbacks.onSoloModeSelected?.(false);
      });
      this.btnSoloModeConfirm?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.confirmSoloMode();
      });
      this.btnSoloModeBack?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onSoloModeBackToMainMenu?.();
      });
      this.btnOnlineTrackPradera?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.selectTrack("pradera");
      });
      this.btnOnlineTrackSlp?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.selectTrack("slp_angeles");
      });
      this.btnOnlineTrackArcoiris?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.selectTrack("arcoiris");
      });
      this.btnOnlineTrackConstanzo?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.selectTrack("constanzo");
      });
      this.btnOnlineTrackTiendaConstanzo?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.selectTrack("tienda_constanzo");
      });
      this.btnOnlineTrackFierreros?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.selectTrack("fierreros");
      });
      this.btnOnlineModeFree?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onOnlineSetCup?.(null);
      });
      this.btnOnlineModeCup?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onOnlineSetCup?.("willy_yoli");
      });
      for (const btn of this.btnOnlineCupButtons) {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const cupId = btn.dataset.cupId;
          if (cupId) this.callbacks.onOnlineSetCup?.(cupId);
        });
      }
      const onAttractStart = (e) => {
        e.stopPropagation();
        if (this.btnAttractStart.disabled) return;
        this.tryLockLandscape();
        this.callbacks.onOpenMainMenu();
      };
      this.attractScreen.addEventListener("click", onAttractStart);
      this.btnAttractStart.addEventListener("click", onAttractStart);
      this.btnMenuToTitle.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onBackToTitle();
      });
      const modeBtns = [this.btnModeSolo, this.btnModeLocal, this.btnModeOnline];
      modeBtns.forEach((btn, idx) => {
        btn.addEventListener("mouseenter", () => {
          this.focusedModeIndex = idx;
          this.updateModeFocusVisual();
        });
      });
      this.btnModeSolo.addEventListener("click", (e) => {
        e.stopPropagation();
        this.tryLockLandscape();
        this.focusedModeIndex = 0;
        this.updateModeFocusVisual();
        this.callbacks.onSelectMode("solo");
      });
      this.btnModeLocal.addEventListener("click", (e) => {
        e.stopPropagation();
        this.tryLockLandscape();
        this.focusedModeIndex = 1;
        this.updateModeFocusVisual();
        this.callbacks.onSelectMode("local");
      });
      this.btnModeOnline.addEventListener("click", (e) => {
        e.stopPropagation();
        this.tryLockLandscape();
        this.focusedModeIndex = 2;
        this.updateModeFocusVisual();
        this.callbacks.onSelectMode("online");
      });
      this.btnTargetP1?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.setActiveClickTarget(1);
      });
      this.btnTargetP2?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.setActiveClickTarget(2);
      });
      this.dualCardP1?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.setActiveClickTarget(1);
      });
      this.dualCardP2?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.setActiveClickTarget(2);
      });
      this.btnBackAttract.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onBackToAttract();
      });
      this.btnSpinLeft.addEventListener("click", (e) => {
        e.stopPropagation();
        this.spinTurntable(-1);
      });
      this.btnSpinRight.addEventListener("click", (e) => {
        e.stopPropagation();
        this.spinTurntable(1);
      });
      this.btnToggleOutfit.addEventListener("click", (e) => {
        e.stopPropagation();
        this.toggleOutfitForSlot(1);
      });
      this.btnToggleOutfitP1?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.setActiveClickTarget(1);
        this.toggleOutfitForSlot(1);
      });
      this.btnToggleOutfitP2?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.setActiveClickTarget(2);
        this.toggleOutfitForSlot(2);
      });
      this.btnStart.addEventListener("click", (e) => {
        e.stopPropagation();
        this.tryLockLandscape();
        this.callbacks.onOpenTrackSelect();
      });
      this.inputOnlineNick?.addEventListener("keydown", (e) => {
        e.stopPropagation();
      });
      this.inputOnlineNick?.addEventListener("change", () => {
        this.callbacks.onOnlineSetNickname?.(this.inputOnlineNick?.value ?? "");
      });
      this.inputOnlineServer?.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Enter") {
          this.callbacks.onOnlineConfigureServer?.(this.inputOnlineServer?.value ?? "");
        }
      });
      this.btnOnlineConnect?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onOnlineConfigureServer?.(this.inputOnlineServer?.value ?? "");
      });
      this.btnOnlineLocal?.addEventListener("click", (e) => {
        e.stopPropagation();
        if (this.inputOnlineServer) this.inputOnlineServer.value = "";
        this.callbacks.onOnlineConfigureServer?.("");
      });
      this.btnOnlineOutfit?.addEventListener("click", (e) => {
        e.stopPropagation();
        if (this.toggleOutfitForSlot(1)) {
          this.syncOnlineRacerSelection();
          this.callbacks.onOnlineSelectRacer(this.selectedRacerId);
        }
      });
      this.btnOnlineReady?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onOnlineToggleReady?.();
      });
      this.btnOnlineCreate.addEventListener("click", (e) => {
        e.stopPropagation();
        if (this.inputOnlineNick) {
          this.callbacks.onOnlineSetNickname?.(this.inputOnlineNick.value);
        }
        this.callbacks.onOnlineCreateRoom();
      });
      this.btnOnlineJoin.addEventListener("click", (e) => {
        e.stopPropagation();
        if (this.inputOnlineNick) {
          this.callbacks.onOnlineSetNickname?.(this.inputOnlineNick.value);
        }
        this.callbacks.onOnlineJoinRoom(this.inputOnlineCode.value);
      });
      this.inputOnlineCode.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Enter") {
          this.callbacks.onOnlineJoinRoom(this.inputOnlineCode.value);
        }
      });
      this.btnOnlineCopy.addEventListener("click", (e) => {
        e.stopPropagation();
        const code = this.onlineRoomCodeEl.textContent?.trim() ?? "";
        if (code && navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(code).catch(() => {
          });
        }
        this.btnOnlineCopy.textContent = "¡COPIADO!";
        window.setTimeout(() => {
          this.btnOnlineCopy.textContent = "COPIAR";
        }, 1200);
      });
      this.btnOnlineLeave.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onOnlineLeaveRoom();
      });
      this.btnOnlineStart.addEventListener("click", (e) => {
        e.stopPropagation();
        this.tryLockLandscape();
        this.callbacks.onOnlineStartRace();
      });
      this.btnOnlineBack.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onOnlineBackToMenu();
      });
      this.btnRestart.addEventListener("click", (e) => {
        e.stopPropagation();
        if (this.finishHasNextCupRace) {
          this.callbacks.onNextCupRace?.();
        } else {
          this.callbacks.onRestart();
        }
      });
      this.btnChangeRacer.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onReturnToSelect();
      });
      this.btnFinishMenu.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onReturnToMainMenu();
      });
      this.btnCopaCajetaClose?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.hideCopaCajetaModal();
      });
      this.copaCajetaModal?.addEventListener("click", (e) => {
        if (e.target === this.copaCajetaModal) {
          e.stopPropagation();
          this.hideCopaCajetaModal();
        }
      });
      window.addEventListener("keydown", (e) => {
        if (this.copaCajetaModal && !this.copaCajetaModal.classList.contains("hidden")) {
          if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            this.hideCopaCajetaModal();
          }
        }
      });
      this.hudItemSlot.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onUseItem();
      });
      const onMuteClick = (e) => {
        e.stopPropagation();
        const muted = this.callbacks.onToggleMute();
        this.setMutedIcon(muted);
      };
      this.btnMute.addEventListener("click", onMuteClick);
      this.btnMuteSplit.addEventListener("click", onMuteClick);
      const onPauseClick = (e) => {
        e.stopPropagation();
        this.callbacks.onPauseToggle();
      };
      this.btnPause.addEventListener("click", onPauseClick);
      this.btnPauseSplit.addEventListener("click", onPauseClick);
      this.btnPauseResume.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onPauseResume();
      });
      this.btnPauseRestart.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onPauseRestart();
      });
      this.btnPauseSelect.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onPauseToSelect();
      });
      this.btnPauseTitle.addEventListener("click", (e) => {
        e.stopPropagation();
        this.callbacks.onPauseToTitle();
      });
    }
    setStartReady(ready) {
      this.btnAttractStart.disabled = !ready;
      this.btnModeSolo.disabled = !ready;
      this.btnModeLocal.disabled = !ready;
      this.btnModeOnline.disabled = !ready;
      this.btnStart.disabled = !ready;
    }
    setMutedIcon(muted) {
      const txt = muted ? "MUDO" : "SFX";
      this.btnMute.textContent = txt;
      this.btnMuteSplit.textContent = txt;
    }
    showPause(visible, mode = this.currentMode) {
      this.pauseScreen.classList.toggle("hidden", !visible);
      if (visible) {
        this.btnPauseSelect.textContent = mode === "online" ? "VOLVER A LA SALA" : "CAMBIAR CORREDOR";
      }
    }
    renderMenuShowcase(triggerSlide) {
      const visible = this.getVisibleRacers();
      if (visible.length === 0) return;
      const racer = visible[this.menuShowcaseIdx % visible.length];
      const outfit = getRacerOutfit(racer, this.getSelectedOutfitIndex(racer.id));
      const frame = TURNTABLE_SEQUENCE[this.menuShowcaseSpin % TURNTABLE_SEQUENCE.length](
        outfit.angles
      );
      if (this.menuShowcaseImg) {
        if (this.menuShowcaseImg.dataset.frameSrc !== frame.src) {
          this.menuShowcaseImg.dataset.frameSrc = frame.src;
          this.menuShowcaseImg.src = frame.src;
        }
        this.menuShowcaseImg.alt = racer.name;
        this.menuShowcaseImg.style.transform = frame.flip ? "scaleX(-1)" : "";
      }
      if (this.menuShowcaseName) {
        this.menuShowcaseName.textContent = racer.name.toUpperCase();
      }
      if (this.menuShowcaseTag) {
        this.menuShowcaseTag.textContent = racer.tag.toUpperCase();
      }
      if (this.menuShowcaseDot) {
        this.menuShowcaseDot.style.background = racer.cssColor;
      }
      if (triggerSlide && this.menuShowcaseStage) {
        this.menuShowcaseStage.classList.remove("slide-in");
        void this.menuShowcaseStage.offsetWidth;
        this.menuShowcaseStage.classList.add("slide-in");
      }
    }
    startMenuShowcase() {
      this.stopMenuShowcase();
      this.menuShowcaseSpin = 0;
      this.renderMenuShowcase(true);
      let ticks = 0;
      this.menuShowcaseInterval = window.setInterval(() => {
        if (this.mainMenuScreen.classList.contains("hidden")) {
          this.stopMenuShowcase();
          return;
        }
        ticks += 1;
        if (ticks % 8 === 0) {
          const visible = this.getVisibleRacers();
          this.menuShowcaseIdx = (this.menuShowcaseIdx + 1) % Math.max(1, visible.length);
          this.menuShowcaseSpin = 0;
          this.renderMenuShowcase(true);
        } else {
          this.menuShowcaseSpin = (this.menuShowcaseSpin + 1) % TURNTABLE_SEQUENCE.length;
          this.renderMenuShowcase(false);
        }
      }, 380);
    }
    stopMenuShowcase() {
      if (this.menuShowcaseInterval !== null) {
        window.clearInterval(this.menuShowcaseInterval);
        this.menuShowcaseInterval = null;
      }
    }
    showAttract() {
      this.stopMenuShowcase();
      this.secretPapelClickCount = 0;
      this.hideSecretUnlockBanner();
      this.attractScreen.classList.remove("hidden");
      this.mainMenuScreen.classList.add("hidden");
      this.titleScreen.classList.add("hidden");
      this.soloModeScreen?.classList.add("hidden");
      this.trackScreen.classList.add("hidden");
      this.onlineScreen.classList.add("hidden");
      this.raceHud.classList.add("hidden");
      this.pauseScreen.classList.add("hidden");
      this.finishScreen.classList.add("hidden");
      this.podiumCeremony?.stop();
      this.hideBanner();
    }
    showMainMenu() {
      this.secretPapelClickCount = 0;
      this.hideSecretUnlockBanner();
      this.attractScreen.classList.add("hidden");
      this.mainMenuScreen.classList.remove("hidden");
      this.titleScreen.classList.add("hidden");
      this.soloModeScreen?.classList.add("hidden");
      this.trackScreen.classList.add("hidden");
      this.onlineScreen.classList.add("hidden");
      this.raceHud.classList.add("hidden");
      this.pauseScreen.classList.add("hidden");
      this.finishScreen.classList.add("hidden");
      this.podiumCeremony?.stop();
      this.hideBanner();
      this.updateModeFocusVisual();
      this.startMenuShowcase();
    }
    showTitle(mode = "solo") {
      this.stopMenuShowcase();
      this.currentMode = mode;
      this.activeClickTarget = 1;
      this.setActiveClickTarget(1);
      this.secretPapelClickCount = 0;
      this.hideSecretUnlockBanner();
      this.attractScreen.classList.add("hidden");
      this.mainMenuScreen.classList.add("hidden");
      this.titleScreen.classList.remove("hidden");
      this.soloModeScreen?.classList.add("hidden");
      this.trackScreen.classList.add("hidden");
      this.onlineScreen.classList.add("hidden");
      this.raceHud.classList.add("hidden");
      this.pauseScreen.classList.add("hidden");
      this.finishScreen.classList.add("hidden");
      this.podiumCeremony?.stop();
      this.hideBanner();
      const isLocal = mode === "local";
      this.previewStage?.classList.toggle("hidden", isLocal);
      this.dualPreviewStage?.classList.toggle("hidden", !isLocal);
      this.p2TargetBar?.classList.toggle("hidden", !isLocal);
      if (this.selectHeading) {
        this.selectHeading.textContent = isLocal ? "ELIGE CORREDORES (2P)" : "ELIGE TU CORREDOR";
      }
      if (this.selectModePill) {
        this.selectModePill.textContent = isLocal ? "MULTIJUGADOR LOCAL • 2P" : "1 JUGADOR • COPA WILLY Y YOLI";
      }
      if (this.btnStartLabel) {
        this.btnStartLabel.textContent = isLocal ? "ELEGIR PISTA" : "SELECCIONAR MODO";
      }
      this.updateControlsCopy();
      this.syncGridHighlights();
      this.renderSelectedPreview();
    }
    updateSoloModeFocusVisual() {
      const isCup = this.focusedSoloSubMode === "cup";
      this.btnSoloCup?.classList.toggle("selected", isCup);
      this.btnSoloCup?.setAttribute("aria-pressed", String(isCup));
      this.btnSoloFree?.classList.toggle("selected", !isCup);
      this.btnSoloFree?.setAttribute("aria-pressed", String(!isCup));
    }
    stepSoloModeFocus(delta) {
      if (delta !== 0) {
        this.focusedSoloSubMode = this.focusedSoloSubMode === "cup" ? "free" : "cup";
      }
      this.updateSoloModeFocusVisual();
    }
    confirmSoloMode() {
      this.callbacks.onSoloModeSelected?.(this.focusedSoloSubMode === "cup");
    }
    showSoloModeSelect() {
      this.stopMenuShowcase();
      this.secretPapelClickCount = 0;
      this.hideSecretUnlockBanner();
      this.attractScreen.classList.add("hidden");
      this.mainMenuScreen.classList.add("hidden");
      this.titleScreen.classList.add("hidden");
      this.soloModeScreen?.classList.remove("hidden");
      this.trackScreen.classList.add("hidden");
      this.onlineScreen.classList.add("hidden");
      this.raceHud.classList.add("hidden");
      this.pauseScreen.classList.add("hidden");
      this.finishScreen.classList.add("hidden");
      this.podiumCeremony?.stop();
      this.hideBanner();
      this.focusedSoloSubMode = this.cupSelectionMode ? "cup" : "free";
      this.updateSoloModeFocusVisual();
    }
    showTrackSelect() {
      this.stopMenuShowcase();
      this.secretPapelClickCount = 0;
      this.hideSecretUnlockBanner();
      this.attractScreen.classList.add("hidden");
      this.mainMenuScreen.classList.add("hidden");
      this.titleScreen.classList.add("hidden");
      this.soloModeScreen?.classList.add("hidden");
      this.trackScreen.classList.remove("hidden");
      this.onlineScreen.classList.add("hidden");
      this.raceHud.classList.add("hidden");
      this.pauseScreen.classList.add("hidden");
      this.finishScreen.classList.add("hidden");
      this.podiumCeremony?.stop();
      this.hideBanner();
      this.setTrackSelectionTab(this.cupSelectionMode);
    }
    showOnlineLobby(snapshot) {
      this.stopMenuShowcase();
      this.currentMode = "online";
      this.secretPapelClickCount = 0;
      this.hideSecretUnlockBanner();
      this.attractScreen.classList.add("hidden");
      this.mainMenuScreen.classList.add("hidden");
      this.titleScreen.classList.add("hidden");
      this.soloModeScreen?.classList.add("hidden");
      this.trackScreen.classList.add("hidden");
      this.onlineScreen.classList.remove("hidden");
      this.raceHud.classList.add("hidden");
      this.pauseScreen.classList.add("hidden");
      this.finishScreen.classList.add("hidden");
      this.podiumCeremony?.stop();
      this.hideBanner();
      this.updateOnlineLobby(snapshot);
    }
    updateOnlineLobby(snapshot) {
      if (this.onlineTransportText) {
        this.onlineTransportText.textContent = snapshot.transportName;
      } else {
        this.onlineTransportPill.textContent = snapshot.transportName;
      }
      this.onlineTransportPill.classList.remove("local", "connecting", "error");
      if (snapshot.connectionState === "local") {
        this.onlineTransportPill.classList.add("local");
      } else if (snapshot.connectionState === "connecting" || snapshot.connectionState === "reconnecting") {
        this.onlineTransportPill.classList.add("connecting");
      } else if (snapshot.connectionState === "error" || snapshot.connectionState === "disconnected") {
        this.onlineTransportPill.classList.add("error");
      }
      if (this.inputOnlineNick && document.activeElement !== this.inputOnlineNick) {
        this.inputOnlineNick.value = snapshot.localNickname;
      }
      if (this.inputOnlineServer && document.activeElement !== this.inputOnlineServer) {
        this.inputOnlineServer.value = snapshot.serverUrl;
      }
      this.onlineStatusMsgEl.textContent = snapshot.statusMessage;
      this.onlineStatusMsgEl.classList.toggle(
        "error",
        snapshot.status === "error" || snapshot.connectionState === "error" || snapshot.connectionState === "disconnected"
      );
      const inRoom = snapshot.status === "hosting" || snapshot.status === "connected";
      this.onlineChoiceView.classList.toggle("hidden", inRoom);
      this.onlineRoomView.classList.toggle("hidden", !inRoom);
      if (inRoom) {
        this.selectedTrackId = snapshot.trackId;
        const cupActive = snapshot.cupId !== null;
        this.btnOnlineModeFree?.classList.toggle("selected", !cupActive);
        this.btnOnlineModeCup?.classList.toggle("selected", cupActive);
        if (this.btnOnlineModeFree) this.btnOnlineModeFree.disabled = !snapshot.isHost;
        if (this.btnOnlineModeCup) this.btnOnlineModeCup.disabled = !snapshot.isHost;
        this.onlineCupSelector?.classList.toggle("hidden", !cupActive);
        for (const btn of this.btnOnlineCupButtons) {
          const id = btn.dataset.cupId;
          btn.classList.toggle("selected", cupActive && id === snapshot.cupId);
          btn.disabled = !snapshot.isHost;
        }
        this.syncTrackButtons(snapshot.isHost && !cupActive);
        this.onlineRoomCodeEl.textContent = snapshot.roomCode || "----";
        this.onlineRoomStatusEl.textContent = snapshot.isHost ? `ANFITRIÓN • ${snapshot.peers.length}/4` : `CONECTADO • ${snapshot.peers.length}/4`;
        this.onlineRoomStatusEl.classList.remove("error");
        if (this.btnOnlineReady) {
          this.btnOnlineReady.textContent = snapshot.localReady ? "✓ LISTO" : "⏳ EN ESPERA";
        }
        this.btnOnlineStart.disabled = !snapshot.isHost;
        const allReady = snapshot.peers.every((p) => p.ready);
        const startLabel = cupActive ? "¡INICIAR COPA!" : "¡INICIAR CARRERA!";
        this.btnOnlineStart.textContent = snapshot.isHost ? allReady ? startLabel : "INICIAR (FALTA LISTO)" : "ESPERANDO AL ANFITRIÓN...";
        this.onlinePeerListEl.innerHTML = "";
        for (const peer of snapshot.peers) {
          const racer = RACERS.find((r) => r.id === peer.racerId) ?? RACERS[0];
          const outfit = getRacerOutfit(racer, peer.outfitIndex);
          const isSelf = peer.peerId === snapshot.localPeerId;
          const li = document.createElement("li");
          li.className = `online-peer-item${isSelf ? " is-self" : ""}`;
          const outfitSuffix = outfit.label ? ` • ${outfit.label.toUpperCase()}` : "";
          li.innerHTML = `
          <span class="online-peer-left">
            <img class="online-peer-icon" src="${outfit.iconPath}" alt="${racer.name}" />
            <span class="online-peer-meta">
              <span class="online-peer-nick">${peer.nickname}${isSelf ? " (TÚ)" : ""}</span>
              <span class="online-peer-racer">${racer.name.toUpperCase()}${outfitSuffix}</span>
            </span>
          </span>
          <span class="online-peer-badges">
            ${peer.isHost ? '<span class="online-host-pill">★ ANFITRIÓN</span>' : ""}
            <span class="online-ready-pill${peer.ready ? "" : " waiting"}">
              ${peer.ready ? "✓ LISTO" : "⏳ ESPERA"}
            </span>
          </span>
        `;
          this.onlinePeerListEl.appendChild(li);
        }
        for (let slot = snapshot.peers.length + 1; slot <= 4; slot++) {
          const emptyLi = document.createElement("li");
          emptyLi.className = "online-peer-item empty-slot";
          emptyLi.innerHTML = `<span>ESPACIO ${slot}P</span><span>ESPERANDO PILOTO...</span>`;
          this.onlinePeerListEl.appendChild(emptyLi);
        }
        this.syncOnlineRacerSelection();
      } else {
        this.onlineRoomStatusEl.classList.toggle("error", snapshot.status === "error");
      }
    }
    showRaceHud(mode = "solo", onlineRoomCode, cupBadgeText) {
      this.currentMode = mode;
      this.secretPapelClickCount = 0;
      this.hideSecretUnlockBanner();
      this.attractScreen.classList.add("hidden");
      this.mainMenuScreen.classList.add("hidden");
      this.titleScreen.classList.add("hidden");
      this.soloModeScreen?.classList.add("hidden");
      this.trackScreen.classList.add("hidden");
      this.onlineScreen.classList.add("hidden");
      this.raceHud.classList.remove("hidden");
      this.pauseScreen.classList.add("hidden");
      this.finishScreen.classList.add("hidden");
      this.podiumCeremony?.stop();
      const isSplit = mode === "local";
      this.soloHud.classList.toggle("hidden", isSplit);
      this.splitHud.classList.toggle("hidden", !isSplit);
      if (this.hudCupBadge) {
        if (cupBadgeText) {
          this.hudCupBadge.textContent = cupBadgeText;
          this.hudCupBadge.classList.remove("hidden");
        } else {
          this.hudCupBadge.classList.add("hidden");
        }
      }
      if (mode === "online" && onlineRoomCode) {
        this.hudOnlineBadge.textContent = `EN LÍNEA • ${onlineRoomCode}`;
        this.hudOnlineBadge.classList.remove("hidden");
      } else {
        this.hudOnlineBadge.classList.add("hidden");
      }
    }
    formatOrdinal(rank) {
      return `${rank}°`;
    }
    setTotalRacers(total) {
      if (this.hudPosTotalEl) {
        this.hudPosTotalEl.textContent = `/ ${Math.max(1, total)}`;
      }
    }
    hideCopaCajetaModal() {
      this.copaCajetaModal?.classList.add("hidden");
    }
    showCopaCajetaModal(opts) {
      if (!this.copaCajetaModal) return;
      if (this.copaCajetaCupLabel) {
        this.copaCajetaCupLabel.textContent = `★ CAMPEÓN DE ${opts.cupName.toUpperCase()} ★`;
      }
      if (this.copaCajetaChampLabel) {
        const champ = opts.championName ? opts.championName.toUpperCase() : "1° LUGAR";
        const pts = typeof opts.championPoints === "number" ? ` • ${opts.championPoints} PTS` : "";
        this.copaCajetaChampLabel.textContent = `${champ} — 1° LUGAR GENERAL${pts}`;
      }
      if (this.copaCajetaUnlockPill) {
        this.copaCajetaUnlockPill.classList.toggle("hidden", !opts.unlockedCosmic);
      }
      this.copaCajetaModal.classList.remove("hidden");
    }
    showFinish(standings, _playerRank, mode = this.currentMode, cupInfo) {
      this.attractScreen.classList.add("hidden");
      this.mainMenuScreen.classList.add("hidden");
      this.titleScreen.classList.add("hidden");
      this.trackScreen.classList.add("hidden");
      this.onlineScreen.classList.add("hidden");
      this.raceHud.classList.add("hidden");
      this.pauseScreen.classList.add("hidden");
      this.finishScreen.classList.remove("hidden");
      this.hideBanner();
      const hasNextRace = Boolean(cupInfo && !cupInfo.isCupFinal);
      const wonCopaCajeta = Boolean(cupInfo?.isCupFinal && cupInfo?.wonCopaCajeta);
      this.finishHasNextCupRace = hasNextRace;
      if (this.resultsCupNameEl) {
        this.resultsCupNameEl.textContent = cupInfo ? cupInfo.cupName : "PISTA LIBRE";
      }
      if (this.resultsCupSvgEl && this.resultsCupTrophyImgEl) {
        this.resultsCupSvgEl.classList.toggle("hidden", wonCopaCajeta);
        this.resultsCupTrophyImgEl.classList.toggle("hidden", !wonCopaCajeta);
      }
      if (this.resultsTrackNameEl) {
        if (cupInfo?.isCupFinal) {
          this.resultsTrackNameEl.textContent = wonCopaCajeta ? "COPA CAJETA" : "PODIO FINAL DE COPA";
        } else {
          const meta = TRACKS.find((t) => t.id === this.selectedTrackId) ?? TRACKS[0];
          this.resultsTrackNameEl.textContent = cupInfo ? `${meta.shortName} (${cupInfo.raceIndex + 1}/${cupInfo.totalRaces})` : meta.shortName;
        }
      }
      if (this.cupFinalBannerEl) {
        this.cupFinalBannerEl.classList.toggle("copa-cajeta-win", wonCopaCajeta);
        if (cupInfo?.bannerText) {
          this.cupFinalBannerEl.textContent = cupInfo.bannerText;
          this.cupFinalBannerEl.classList.remove("hidden");
        } else {
          this.cupFinalBannerEl.classList.add("hidden");
        }
      }
      if (hasNextRace && cupInfo) {
        this.btnRestart.textContent = `SIGUIENTE CARRERA (${cupInfo.raceIndex + 2}/${cupInfo.totalRaces}) →`;
      } else if (cupInfo?.isCupFinal) {
        this.btnRestart.textContent = "CORRER COPA DE NUEVO";
      } else {
        this.btnRestart.textContent = "CORRER DE NUEVO";
      }
      this.btnChangeRacer.textContent = mode === "online" ? "SALA ONLINE" : "CORREDORES";
      this.podiumCeremony?.start(standings, { awardedCopaCajeta: wonCopaCajeta });
      if (wonCopaCajeta && cupInfo) {
        this.showCopaCajetaModal({
          cupName: cupInfo.cupName,
          championName: cupInfo.championName,
          championPoints: cupInfo.championPoints,
          unlockedCosmic: cupInfo.unlockedCosmic
        });
      } else {
        this.hideCopaCajetaModal();
      }
      const rowCount = Math.max(1, standings.length);
      this.standingsList.style.setProperty("--row-count", String(rowCount));
      this.standingsList.style.setProperty("--half-rows", String(Math.ceil(rowCount / 2)));
      this.standingsList.innerHTML = "";
      for (const row of standings) {
        const li = document.createElement("li");
        const isP2 = row.playerSlot === 2;
        const isP1 = row.isPlayer && !isP2;
        li.className = `results-row${isP1 ? " is-player" : ""}${isP2 ? " is-player2" : ""}`;
        const timeStr = formatFinishTimeMs(row.displayTime);
        let badgeHtml = "";
        if (isP1) {
          badgeHtml = `<span class="res-you-pill">${mode === "local" ? "1P" : "TÚ"}</span>`;
        } else if (isP2) {
          badgeHtml = '<span class="res-p2-pill">2P</span>';
        } else if (row.playerLabel) {
          badgeHtml = `<span class="res-online-pill">${row.playerLabel}</span>`;
        }
        li.innerHTML = `
        <span class="res-rank" data-rank="${row.rank}">${this.formatOrdinal(row.rank)}</span>
        <span class="res-portrait">
          <img class="res-portrait-img" src="${row.iconPath}" alt="${row.name}" />
        </span>
        <span class="res-name">
          <span class="res-name-text">${row.name.toUpperCase()}</span>${badgeHtml}
        </span>
        <span class="res-time">${timeStr}</span>
        <span class="res-delta">+${row.pointsGained}</span>
        <span class="res-points"><span class="res-pts-num">${row.totalPoints}</span> <span class="res-pts-lbl">PUNTOS</span></span>
      `;
        this.standingsList.appendChild(li);
      }
    }
    triggerItemRoulette(playerSlot = 1) {
      this.itemRouletteUntil[playerSlot - 1] = performance.now() + 520;
    }
    resolveRouletteDisplayItem(actualItem, playerSlot) {
      const until = this.itemRouletteUntil[playerSlot - 1];
      const now = performance.now();
      if (now < until) {
        const cycle = [
          "tea",
          "book",
          "chocolate",
          "trophy",
          "galaxia",
          "lightning"
        ];
        const idx = Math.floor(now / 65) % cycle.length;
        return { item: cycle[idx], spinning: true };
      }
      return { item: actualItem, spinning: false };
    }
    updateHud(data) {
      this.hudPos.textContent = this.formatOrdinal(data.rank);
      this.hudLap.textContent = `${Math.min(data.lap, data.totalLaps)} / ${data.totalLaps}`;
      this.hudTime.textContent = formatRaceTime(data.raceTime);
      this.hudSpeed.textContent = String(Math.round(data.speedKmh));
      const pct = Math.max(0, Math.min(100, data.driftChargeNorm * 100));
      this.hudDriftFill.style.width = `${pct}%`;
      if (data.driftStage >= 2) {
        this.hudDriftFill.style.background = "#f97316";
      } else if (data.driftStage === 1) {
        this.hudDriftFill.style.background = "#38bdf8";
      } else {
        this.hudDriftFill.style.background = "#94a3b8";
      }
      if (data.item) {
        const { item: shownItem, spinning } = this.resolveRouletteDisplayItem(data.item, 1);
        const meta = ITEMS[shownItem];
        const desiredSrc = this.resolvedItemSrcs[shownItem] ?? meta.imagePath;
        if (this.hudItemImg.dataset.itemKey !== shownItem || !this.hudItemImg.getAttribute("src")) {
          this.hudItemImg.dataset.itemKey = shownItem;
          this.hudItemImg.src = desiredSrc;
        }
        this.hudItemImg.alt = meta.name;
        this.hudItemImg.classList.remove("hidden");
        this.hudItemName.textContent = spinning ? "¡RULETA!" : meta.name.toUpperCase();
        this.hudItemName.classList.remove("hidden");
        this.hudItemSlot.classList.add("has-item");
        this.hudItemSlot.classList.toggle("roulette-spin", spinning);
      } else {
        this.itemRouletteUntil[0] = 0;
        this.hudItemImg.classList.add("hidden");
        this.hudItemName.classList.add("hidden");
        this.hudItemSlot.classList.remove("has-item");
        this.hudItemSlot.classList.remove("roulette-spin");
      }
    }
    updateSplitHud(data) {
      this.hudSplitTime.textContent = formatRaceTime(data.raceTime);
      this.hudP1Pos.textContent = this.formatOrdinal(data.p1.rank);
      this.hudP1Lap.textContent = `${Math.min(data.p1.lap, data.totalLaps)}/${data.totalLaps}`;
      this.hudP1Speed.textContent = String(Math.round(data.p1.speedKmh));
      this.syncSplitItemSlot(this.hudP1ItemSlot, this.hudP1ItemImg, data.p1.item, 1);
      this.hudP2Pos.textContent = this.formatOrdinal(data.p2.rank);
      this.hudP2Lap.textContent = `${Math.min(data.p2.lap, data.totalLaps)}/${data.totalLaps}`;
      this.hudP2Speed.textContent = String(Math.round(data.p2.speedKmh));
      this.syncSplitItemSlot(this.hudP2ItemSlot, this.hudP2ItemImg, data.p2.item, 2);
    }
    syncSplitItemSlot(slot, img, item, playerSlot) {
      if (item) {
        const { item: shownItem, spinning } = this.resolveRouletteDisplayItem(item, playerSlot);
        const meta = ITEMS[shownItem];
        const desiredSrc = this.resolvedItemSrcs[shownItem] ?? meta.imagePath;
        if (img.dataset.itemKey !== shownItem || !img.getAttribute("src")) {
          img.dataset.itemKey = shownItem;
          img.src = desiredSrc;
        }
        img.alt = meta.name;
        img.classList.remove("hidden");
        slot.classList.add("has-item");
        slot.classList.toggle("roulette-spin", spinning);
      } else {
        this.itemRouletteUntil[playerSlot - 1] = 0;
        img.classList.add("hidden");
        slot.classList.remove("has-item");
        slot.classList.remove("roulette-spin");
      }
    }
    showBanner(text, durationMs = 950, color = "#ffe066") {
      if (this.currentMode === "local") {
        this.showSplitBanner(1, text, durationMs, color);
        this.showSplitBanner(2, text, durationMs, color);
        return;
      }
      if (this.bannerTimeout !== null) {
        window.clearTimeout(this.bannerTimeout);
        this.bannerTimeout = null;
      }
      this.hudBanner.textContent = text;
      this.hudBanner.style.color = color;
      this.hudBanner.classList.remove("hidden");
      if (durationMs > 0) {
        this.bannerTimeout = window.setTimeout(() => {
          this.hudBanner.classList.add("hidden");
        }, durationMs);
      }
    }
    showSplitBanner(playerSlot, text, durationMs = 950, color = "#ffe066") {
      const idx = playerSlot - 1;
      const el = playerSlot === 1 ? this.hudBannerP1 : this.hudBannerP2;
      if (this.splitBannerTimeouts[idx] !== null) {
        window.clearTimeout(this.splitBannerTimeouts[idx]);
        this.splitBannerTimeouts[idx] = null;
      }
      el.textContent = text;
      el.style.color = color;
      el.classList.remove("hidden");
      if (durationMs > 0) {
        this.splitBannerTimeouts[idx] = window.setTimeout(() => {
          el.classList.add("hidden");
          this.splitBannerTimeouts[idx] = null;
        }, durationMs);
      }
    }
    showSemaphore(step, durationMs = 0) {
      if (!this.startSemaphore) return;
      if (this.semaphoreTimeout !== null) {
        window.clearTimeout(this.semaphoreTimeout);
        this.semaphoreTimeout = null;
      }
      this.startSemaphore.classList.toggle("split-mode", this.currentMode === "local");
      this.startSemaphore.classList.remove("hidden");
      const isGo = step === "go";
      const litReds = isGo ? 0 : step === 3 ? 1 : step === 2 ? 2 : 3;
      this.semLamp1?.classList.toggle("lit-red", !isGo && litReds >= 1);
      this.semLamp2?.classList.toggle("lit-red", !isGo && litReds >= 2);
      this.semLamp3?.classList.toggle("lit-red", !isGo && litReds >= 3);
      this.semLamp1?.classList.remove("lit-green");
      this.semLamp2?.classList.remove("lit-green");
      this.semLamp3?.classList.remove("lit-green");
      this.semLampGo?.classList.toggle("lit-green", isGo);
      this.semLampGo?.classList.remove("lit-red");
      if (this.semText) {
        this.semText.textContent = isGo ? "¡YA!" : String(step);
        this.semText.classList.toggle("go", isGo);
        this.semText.style.animation = "none";
        void this.semText.offsetWidth;
        this.semText.style.animation = "";
      }
      if (durationMs > 0) {
        this.semaphoreTimeout = window.setTimeout(() => {
          this.hideSemaphore();
        }, durationMs);
      }
    }
    hideSemaphore() {
      if (this.semaphoreTimeout !== null) {
        window.clearTimeout(this.semaphoreTimeout);
        this.semaphoreTimeout = null;
      }
      this.startSemaphore?.classList.add("hidden");
    }
    hideBanner() {
      if (this.bannerTimeout !== null) {
        window.clearTimeout(this.bannerTimeout);
        this.bannerTimeout = null;
      }
      this.hudBanner.classList.add("hidden");
      for (const idx of [0, 1]) {
        if (this.splitBannerTimeouts[idx] !== null) {
          window.clearTimeout(this.splitBannerTimeouts[idx]);
          this.splitBannerTimeouts[idx] = null;
        }
      }
      this.hudBannerP1.classList.add("hidden");
      this.hudBannerP2.classList.add("hidden");
      this.hideSemaphore();
    }
    showToast(text, durationMs = 1400, playerSlot = 1) {
      if (this.currentMode === "local") {
        const idx = playerSlot - 1;
        const el = playerSlot === 1 ? this.hudToastP1 : this.hudToastP2;
        if (this.splitToastTimeouts[idx] !== null) {
          window.clearTimeout(this.splitToastTimeouts[idx]);
        }
        el.textContent = text;
        el.classList.remove("hidden");
        this.splitToastTimeouts[idx] = window.setTimeout(() => {
          el.classList.add("hidden");
        }, durationMs);
        return;
      }
      if (this.toastTimeout !== null) {
        window.clearTimeout(this.toastTimeout);
      }
      this.hudToast.textContent = text;
      this.hudToast.classList.remove("hidden");
      this.toastTimeout = window.setTimeout(() => {
        this.hudToast.classList.add("hidden");
      }, durationMs);
    }
    drawMinimap(track, karts) {
      const ctx = this.minimapCtx;
      if (!ctx) return;
      const w = this.minimapCanvas.width;
      const h = this.minimapCanvas.height;
      ctx.clearRect(0, 0, w, h);
      const pad = 10;
      const spanX = track.maxX - track.minX || 1;
      const spanY = track.maxY - track.minY || 1;
      const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY);
      const ox = (w - spanX * scale) * 0.5 - track.minX * scale;
      const oy = (h - spanY * scale) * 0.5 - track.minY * scale;
      ctx.strokeStyle = "rgba(203, 213, 225, 0.88)";
      ctx.lineWidth = 5;
      ctx.lineJoin = "round";
      ctx.beginPath();
      track.points.forEach((pt, idx) => {
        const mx = pt.x * scale + ox;
        const my = pt.y * scale + oy;
        if (idx === 0) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      });
      ctx.closePath();
      ctx.stroke();
      const sf = track.points[track.startIndex];
      ctx.fillStyle = "#fde047";
      ctx.fillRect(sf.x * scale + ox - 3, sf.y * scale + oy - 3, 6, 6);
      for (const k of karts) {
        const kx = k.x * scale + ox;
        const ky = k.y * scale + oy;
        const isHuman = k.isPlayer || k.playerSlot === 2;
        ctx.beginPath();
        ctx.fillStyle = isHuman ? "#ffffff" : k.cssColor;
        ctx.arc(kx, ky, isHuman ? 4.5 : 3.2, 0, Math.PI * 2);
        ctx.fill();
        if (isHuman) {
          ctx.strokeStyle = k.playerSlot === 2 ? "#38bdf8" : "#ef4444";
          ctx.lineWidth = 1.8;
          ctx.stroke();
        }
      }
    }
  };
  function formatRaceTime(seconds) {
    const safe = Math.max(0, seconds);
    const mins = Math.floor(safe / 60);
    const secs = Math.floor(safe % 60);
    const tenths = Math.floor(safe * 10 % 10);
    const mm = String(mins).padStart(2, "0");
    const ss = String(secs).padStart(2, "0");
    return `${mm}:${ss}.${tenths}`;
  }
  function formatFinishTimeMs(seconds) {
    const safe = Math.max(0, seconds);
    const totalMs = Math.round(safe * 1e3);
    const mins = Math.floor(totalMs / 6e4);
    const secs = Math.floor(totalMs % 6e4 / 1e3);
    const ms = totalMs % 1e3;
    const mm = String(mins).padStart(2, "0");
    const ss = String(secs).padStart(2, "0");
    const mmm = String(ms).padStart(3, "0");
    return `${mm}:${ss}:${mmm}`;
  }

  // src/titleParade.ts
  var TitleParade = class {
    constructor(scene) {
      __publicField(this, "scene");
      __publicField(this, "container");
      __publicField(this, "skyFillGfx");
      __publicField(this, "houseBg");
      __publicField(this, "roadFxGfx");
      __publicField(this, "fxGfx");
      __publicField(this, "clouds", []);
      __publicField(this, "karts", []);
      __publicField(this, "acorns", []);
      __publicField(this, "muds", []);
      __publicField(this, "particles", []);
      __publicField(this, "width", 1280);
      __publicField(this, "height", 720);
      __publicField(this, "bgTopY", 0);
      __publicField(this, "bgDisplayH", 720);
      __publicField(this, "visible", false);
      __publicField(this, "elapsed", 0);
      __publicField(this, "eventCooldown", 1.25);
      __publicField(this, "nextEventIndex", 0);
      this.scene = scene;
      this.container = scene.add.container(0, 0).setDepth(1e4).setVisible(false);
      this.skyFillGfx = scene.add.graphics();
      this.container.add(this.skyFillGfx);
      this.houseBg = scene.add.image(0, 0, "title_house_bg").setOrigin(0.5, 1);
      this.container.add(this.houseBg);
      this.roadFxGfx = scene.add.graphics();
      this.container.add(this.roadFxGfx);
      this.clouds = [
        { x: 60, yNorm: 0.08, w: 84, h: 22, speed: 12 },
        { x: 240, yNorm: 0.16, w: 98, h: 26, speed: 9 },
        { x: 420, yNorm: 0.11, w: 76, h: 20, speed: 15 }
      ];
      const visibleRacers = RACERS.filter((r) => !r.hidden);
      visibleRacers.forEach((cfg, idx) => {
        this.appendKart(cfg, idx);
      });
      this.fxGfx = scene.add.graphics();
      this.container.add(this.fxGfx);
      this.resize(scene.scale.width, scene.scale.height);
    }
    appendKart(cfg, idx) {
      const spacing = 154;
      const outfit = getRacerOutfit(cfg, 0);
      const shadow = this.scene.add.ellipse(0, 0, 74, 18, 725536, 0.42);
      const sprite = this.scene.add.image(0, 0, outfit.angles.sideKey).setOrigin(0.5, 0.92);
      const shieldSprite = this.scene.add.image(0, 0, "item_shield").setOrigin(0.5, 0.5).setAlpha(0.72).setVisible(false);
      const iconSprite = this.scene.add.image(0, 0, "item_berry").setOrigin(0.5, 0.5).setVisible(false);
      this.container.add([shadow, sprite, shieldSprite, iconSprite]);
      const lane = idx % 3;
      const baseSpeed = 186 + idx * 37 % 5 * 14;
      this.karts.push({
        config: cfg,
        angles: outfit.angles,
        sprite,
        shadow,
        shieldSprite,
        iconSprite,
        x: 90 + idx * spacing,
        laneFloat: lane,
        targetLane: lane,
        laneChangeCooldown: 0.8 + idx % 4 * 0.45,
        baseSpeed,
        speed: baseSpeed,
        paceFreq: 0.75 + idx % 5 * 0.17,
        pacePhase: idx * 1.35,
        bobPhase: idx * 1.7,
        wheelPhase: idx * 2.1,
        driftTimer: 0,
        driftDir: 0,
        draftTimer: 0,
        stunTimer: 0,
        hopTimer: 0,
        boostTimer: 0,
        shieldTimer: 0,
        iconTimer: 0,
        spinAngle: 0,
        turnYaw: 0,
        leanAngle: 0
      });
    }
    addRacer(cfg) {
      if (this.karts.some((k) => k.config.id === cfg.id)) return;
      this.appendKart(cfg, this.karts.length);
    }
    setRacerOutfit(racerId, outfitIndex) {
      const kart = this.karts.find((k) => k.config.id === racerId);
      if (!kart) return;
      const outfit = getRacerOutfit(kart.config, outfitIndex);
      kart.angles = outfit.angles;
      kart.sprite.setTexture(outfit.angles.sideKey);
    }
    setVisible(visible) {
      this.visible = visible;
      this.container.setVisible(visible);
      if (!visible) {
        this.clearDynamicEntities();
      }
    }
    isVisible() {
      return this.visible;
    }
    clearDynamicEntities() {
      for (const a of this.acorns) a.sprite.destroy();
      this.acorns.length = 0;
      for (const m of this.muds) m.sprite.destroy();
      this.muds.length = 0;
      this.particles.length = 0;
      this.roadFxGfx.clear();
      this.fxGfx.clear();
    }
    resize(width, height) {
      this.width = Math.max(320, width);
      this.height = Math.max(240, height);
      const src = this.houseBg.texture.getSourceImage();
      const rawW = src?.width || 0;
      const rawH = src?.height || 0;
      const texW = rawW > 64 ? rawW : 1536;
      const texH = rawH > 64 ? rawH : 658;
      if (this.width >= this.height * 0.95) {
        const scale = Math.max(this.width / texW, this.height / texH);
        this.bgDisplayH = texH * scale;
        this.bgTopY = this.height - this.bgDisplayH;
        this.houseBg.setOrigin(0.5, 1).setPosition(this.width * 0.5, this.height).setScale(scale);
      } else {
        const targetH = Math.min(this.height, Math.max(this.height * 0.56, this.width * 0.85));
        const scale = targetH / texH;
        const displayW = texW * scale;
        this.bgDisplayH = texH * scale;
        this.bgTopY = this.height - this.bgDisplayH;
        const originX = displayW > this.width * 1.4 ? 0.36 : 0.5;
        this.houseBg.setOrigin(originX, 1).setPosition(this.width * 0.5, this.height).setScale(scale);
      }
      this.drawSkyFill();
    }
    getRoadMetrics() {
      const roadTopY = Math.round(this.bgTopY + this.bgDisplayH * 0.756);
      const roadBottomY = Math.round(this.bgTopY + this.bgDisplayH * 0.928);
      const topLaneY = this.bgTopY + this.bgDisplayH * 0.802;
      const botLaneY = this.bgTopY + this.bgDisplayH * 0.916;
      const kartDisplaySize = Math.round(phaser_global_shim_default.Math.Clamp(this.bgDisplayH * 0.146, 56, 118));
      return {
        roadTopY,
        roadBottomY,
        laneY: (lf) => topLaneY + phaser_global_shim_default.Math.Clamp(lf, 0, 2) / 2 * (botLaneY - topLaneY),
        kartDisplaySize
      };
    }
    isLaneClear(self, candidateLane, paradeSpan) {
      for (const other of this.karts) {
        if (other === self) continue;
        if (Math.abs(other.laneFloat - candidateLane) > 0.52) continue;
        let dx = other.x - self.x;
        if (dx > paradeSpan * 0.5) dx -= paradeSpan;
        if (dx < -paradeSpan * 0.5) dx += paradeSpan;
        if (Math.abs(dx) < 110) return false;
      }
      return true;
    }
    update(dt) {
      if (!this.visible) return;
      const stepDt = Math.min(dt, 0.05);
      this.elapsed += stepDt;
      const m = this.getRoadMetrics();
      if (this.bgTopY > 4) {
        for (const c of this.clouds) {
          c.x -= c.speed * stepDt;
          if (c.x < -c.w - 40) {
            c.x = this.width + 60;
          }
        }
        this.drawSkyFill();
      }
      this.eventCooldown -= stepDt;
      if (this.eventCooldown <= 0) {
        this.triggerPlayfulItemEvent(m);
        this.eventCooldown = 1.65 + this.nextEventIndex % 3 * 0.35;
      }
      const paradeSpan = Math.max(this.width + 320, this.karts.length * 154);
      const wrapRight = paradeSpan - 140;
      this.roadFxGfx.clear();
      for (const k of this.karts) {
        const speedNorm = phaser_global_shim_default.Math.Clamp(k.speed / 240, 0.3, 1.85);
        k.bobPhase += stepDt * (16 + speedNorm * 10);
        k.wheelPhase += stepDt * (24 + speedNorm * 22);
        if (k.hopTimer > 0) k.hopTimer = Math.max(0, k.hopTimer - stepDt);
        if (k.boostTimer > 0) k.boostTimer = Math.max(0, k.boostTimer - stepDt);
        if (k.shieldTimer > 0) k.shieldTimer = Math.max(0, k.shieldTimer - stepDt);
        if (k.iconTimer > 0) k.iconTimer = Math.max(0, k.iconTimer - stepDt);
        if (k.driftTimer > 0) k.driftTimer = Math.max(0, k.driftTimer - stepDt);
        if (k.draftTimer > 0) k.draftTimer = Math.max(0, k.draftTimer - stepDt);
        if (k.laneChangeCooldown > 0) k.laneChangeCooldown = Math.max(0, k.laneChangeCooldown - stepDt);
        const paceWave = Math.sin(this.elapsed * k.paceFreq + k.pacePhase) * 32 + Math.sin(this.elapsed * (k.paceFreq * 0.43) + k.pacePhase * 1.9) * 18;
        const desiredCruise = Math.max(150, k.baseSpeed + paceWave);
        if (k.stunTimer > 0) {
          k.stunTimer = Math.max(0, k.stunTimer - stepDt);
          k.speed = phaser_global_shim_default.Math.Linear(k.speed, k.baseSpeed * 0.28, Math.min(1, stepDt * 7));
          k.spinAngle += stepDt * 14.5;
          if (k.stunTimer <= 0) {
            k.spinAngle = 0;
            k.boostTimer = 0.85;
            k.hopTimer = 0.24;
          }
        } else {
          k.spinAngle = phaser_global_shim_default.Math.Linear(k.spinAngle, 0, Math.min(1, stepDt * 12));
          let blockingAhead = null;
          let closestDx = 9999;
          for (const other of this.karts) {
            if (other === k) continue;
            if (Math.abs(other.laneFloat - k.laneFloat) > 0.48) continue;
            let dx = other.x - k.x;
            if (dx < -paradeSpan * 0.5) dx += paradeSpan;
            if (dx > paradeSpan * 0.5) dx -= paradeSpan;
            if (dx > 28 && dx < 185 && dx < closestDx) {
              closestDx = dx;
              blockingAhead = other;
            }
          }
          if (blockingAhead && (k.speed >= blockingAhead.speed - 8 || closestDx < 120)) {
            k.draftTimer = Math.min(0.65, k.draftTimer + stepDt * 1.4);
            if (k.laneChangeCooldown <= 0) {
              const candidates = k.targetLane === 1 ? [0, 2] : k.targetLane === 0 ? [1, 2] : [1, 0];
              let chosen = -1;
              for (const cand of candidates) {
                if (this.isLaneClear(k, cand, paradeSpan)) {
                  chosen = cand;
                  break;
                }
              }
              if (chosen === -1) {
                chosen = candidates[0];
              }
              k.driftDir = chosen > k.laneFloat ? 1 : -1;
              k.targetLane = chosen;
              k.driftTimer = 0.58;
              k.hopTimer = 0.19;
              k.boostTimer = Math.max(k.boostTimer, 0.72);
              k.laneChangeCooldown = 1.4 + Math.random() * 0.9;
            }
          } else if (k.laneChangeCooldown <= 0 && k.x > 40 && k.x < this.width - 80 && Math.random() < stepDt * 0.22) {
            const altLanes = [0, 1, 2].filter((l) => l !== k.targetLane);
            const pick = altLanes[Math.floor(Math.random() * altLanes.length)];
            if (this.isLaneClear(k, pick, paradeSpan)) {
              k.driftDir = pick > k.laneFloat ? 1 : -1;
              k.targetLane = pick;
              k.driftTimer = 0.46;
              k.laneChangeCooldown = 2 + Math.random() * 1.4;
            }
          }
          const laneDiff = k.targetLane - k.laneFloat;
          const laneRate = k.driftTimer > 0 ? 4.4 : 2.8;
          k.laneFloat += laneDiff * Math.min(1, stepDt * laneRate);
          const targetYaw = Math.abs(laneDiff) > 0.06 ? phaser_global_shim_default.Math.Clamp(laneDiff * 0.72, -0.58, 0.58) : k.driftTimer > 0 ? k.driftDir * 0.34 : 0;
          k.turnYaw = phaser_global_shim_default.Math.Linear(k.turnYaw, targetYaw, Math.min(1, stepDt * 9));
          const boostMul = k.boostTimer > 0 ? 1.48 : k.draftTimer > 0.15 ? 1.18 : 1;
          const targetSpd = desiredCruise * boostMul;
          k.speed = phaser_global_shim_default.Math.Linear(k.speed, targetSpd, Math.min(1, stepDt * 5.2));
        }
        k.x += k.speed * stepDt;
        if (k.x > wrapRight) {
          k.x -= paradeSpan;
          const freshLane = Math.floor(Math.random() * 3);
          k.targetLane = freshLane;
          k.laneFloat = freshLane;
        }
        const baseY = m.laneY(k.laneFloat);
        const laneScale = 0.84 + k.laneFloat / 2 * 0.24;
        const dispSize = m.kartDisplaySize * laneScale;
        const sc = dispSize / 256;
        const hopPhase = k.hopTimer > 0 ? Math.sin(k.hopTimer / 0.26 * Math.PI) : 0;
        const hopOffset = hopPhase * (dispSize * 0.32);
        const suspensionBob = k.stunTimer <= 0 ? Math.abs(Math.sin(k.bobPhase)) * (1.8 + speedNorm * 1.1) + Math.sin(k.bobPhase * 0.37) * 0.9 : 0;
        const drawY = baseY - hopOffset - suspensionBob;
        const squashX = 1 + (hopPhase > 0.05 ? -hopPhase * 0.06 : k.boostTimer > 0 ? 0.045 : 0);
        const squashY = 1 + (hopPhase > 0.05 ? hopPhase * 0.08 : k.boostTimer > 0 ? -0.03 : 0);
        let targetLean = 0;
        if (k.stunTimer > 0) {
          targetLean = Math.sin(this.elapsed * 22) * 0.13;
        } else if (k.boostTimer > 0) {
          targetLean = -0.075 + k.turnYaw * 0.08;
        } else {
          targetLean = -0.015 * speedNorm + k.turnYaw * 0.11;
        }
        k.leanAngle = phaser_global_shim_default.Math.Linear(k.leanAngle, targetLean, Math.min(1, stepDt * 12));
        const viewAngle = Math.PI * 0.5 + k.spinAngle + k.turnYaw;
        const persp = resolveKartPerspective(k.angles, viewAngle);
        if (k.sprite.texture.key !== persp.textureKey) {
          k.sprite.setTexture(persp.textureKey);
        }
        k.sprite.setFlipX(persp.flipX);
        const shadowScale = 1 - hopPhase * 0.24;
        k.shadow.setPosition(k.x, baseY + 2).setDisplaySize(dispSize * 0.84 * shadowScale, dispSize * 0.2 * shadowScale).setAlpha(0.42 - hopPhase * 0.14);
        k.sprite.setPosition(k.x, drawY).setScale(sc * squashX, sc * squashY).setRotation(k.leanAngle);
        if (k.x > -80 && k.x < this.width + 80 && k.stunTimer <= 0 && hopPhase < 0.25) {
          this.drawWheelSpinAndSkid(k, baseY, dispSize, speedNorm);
        }
        if (k.x > -60 && k.x < this.width + 60) {
          const rearX = k.x - dispSize * 0.4;
          const rearY = baseY - dispSize * 0.08;
          if (k.boostTimer > 0) {
            if (Math.random() < 0.85) {
              const flameCols = [16733986, 16750592, 16771899, 16777215];
              this.spawnParticle(
                "flame",
                rearX - 2,
                rearY - 4 + (Math.random() - 0.5) * 7,
                -170 - Math.random() * 110,
                (Math.random() - 0.5) * 26,
                Math.max(4, dispSize * 0.085),
                0,
                flameCols[Math.floor(Math.random() * flameCols.length)],
                0.24
              );
            }
            if (Math.random() < 0.45) {
              this.spawnParticle(
                "streak",
                k.x + (Math.random() - 0.3) * dispSize * 0.5,
                drawY - dispSize * (0.2 + Math.random() * 0.55),
                -360 - Math.random() * 180,
                0,
                2,
                18 + Math.random() * 24,
                14742270,
                0.16
              );
            }
          }
          if (k.driftTimer > 0 && k.stunTimer <= 0) {
            if (Math.random() < 0.85) {
              const sparkCols = [3718648, 16436245, 16347926, 16777215];
              this.spawnParticle(
                "spark",
                rearX + 4,
                baseY - 2,
                -150 - Math.random() * 110,
                -45 - Math.random() * 75,
                Math.max(3, dispSize * 0.055),
                0,
                sparkCols[Math.floor(Math.random() * sparkCols.length)],
                0.26
              );
            }
            if (Math.random() < 0.55) {
              this.spawnParticle(
                "smoke",
                rearX + 2,
                baseY - 3,
                -70 - Math.random() * 45,
                -16 - Math.random() * 18,
                Math.max(5, dispSize * 0.09),
                0,
                14870768,
                0.38
              );
            }
          } else if (k.stunTimer <= 0 && Math.random() < 0.24 * speedNorm) {
            const dustCol = Math.random() < 0.55 ? 14078929 : 15857145;
            this.spawnParticle(
              "dust",
              rearX,
              baseY - 2 - Math.random() * 4,
              -80 - Math.random() * 45,
              -10 - Math.random() * 16,
              Math.max(3, dispSize * 0.06),
              0,
              dustCol,
              0.34
            );
          }
          if (k.draftTimer > 0.18 && Math.random() < 0.35) {
            this.spawnParticle(
              "streak",
              k.x + dispSize * 0.38,
              drawY - dispSize * (0.25 + Math.random() * 0.35),
              -260 - Math.random() * 90,
              0,
              2,
              14 + Math.random() * 16,
              8246268,
              0.18
            );
          }
        }
        if (k.shieldTimer > 0) {
          const pulse = sc * (1.24 + Math.sin(this.elapsed * 10) * 0.07);
          k.shieldSprite.setVisible(true).setPosition(k.x, drawY - dispSize * 0.42).setScale(pulse);
        } else {
          k.shieldSprite.setVisible(false);
        }
        if (k.iconTimer > 0) {
          const popY = drawY - dispSize * 1.05 - Math.sin(this.elapsed * 12) * 3;
          k.iconSprite.setVisible(true).setPosition(k.x, popY).setScale(sc * 0.46);
        } else {
          k.iconSprite.setVisible(false);
        }
      }
      for (let i = this.acorns.length - 1; i >= 0; i--) {
        const a = this.acorns[i];
        a.life -= stepDt;
        a.x += a.vx * stepDt;
        a.y += a.vy * stepDt;
        a.vy += 420 * stepDt;
        const floorY = m.laneY(a.laneFloat) - m.kartDisplaySize * 0.22;
        if (a.y > floorY) {
          a.y = floorY;
          a.vy = -Math.abs(a.vy) * 0.45;
        }
        if (a.sprite.texture.key.startsWith("item_book")) {
          const flapKey = Math.floor(this.elapsed * 10) % 2 === 0 ? "item_book_open1" : "item_book_open2";
          if (a.sprite.texture.key !== flapKey) a.sprite.setTexture(flapKey);
          a.sprite.setPosition(a.x, a.y).setRotation(Math.sin(this.elapsed * 12) * 0.25);
        } else {
          a.sprite.setPosition(a.x, a.y).setRotation(this.elapsed * 15);
        }
        let hit = a.life <= 0 || a.x > this.width + 100;
        if (!hit) {
          for (const k of this.karts) {
            if (k.config.id === a.ownerId || k.stunTimer > 0) continue;
            const ky = m.laneY(k.laneFloat) - m.kartDisplaySize * 0.25;
            if (Math.abs(k.x - a.x) < m.kartDisplaySize * 0.42 && Math.abs(ky - a.y) < m.kartDisplaySize * 0.55) {
              this.hitKart(k, m, 16638023);
              hit = true;
              break;
            }
          }
        }
        if (hit) {
          a.sprite.destroy();
          this.acorns.splice(i, 1);
        }
      }
      for (let i = this.muds.length - 1; i >= 0; i--) {
        const mud = this.muds[i];
        mud.life -= stepDt;
        if (mud.graceTimer > 0) mud.graceTimer -= stepDt;
        mud.y = m.laneY(mud.laneFloat) - 2;
        mud.sprite.setPosition(mud.x, mud.y);
        let hit = mud.life <= 0 || mud.x < -80 || mud.x > this.width + 80;
        if (!hit) {
          for (const k of this.karts) {
            if (k.config.id === mud.ownerId && mud.graceTimer > 0) continue;
            if (k.stunTimer > 0 || Math.abs(k.laneFloat - mud.laneFloat) > 0.45) continue;
            if (Math.abs(k.x - mud.x) < m.kartDisplaySize * 0.36) {
              this.hitKart(k, m, 9268835);
              hit = true;
              break;
            }
          }
        }
        if (hit) {
          mud.sprite.destroy();
          this.muds.splice(i, 1);
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= stepDt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * stepDt;
        p.y += p.vy * stepDt;
        if (p.kind === "spark") {
          p.vy += 220 * stepDt;
        } else if (p.kind === "smoke" || p.kind === "dust") {
          p.vx *= 0.96;
          p.size += stepDt * 7;
        }
      }
      this.sortParadeDepth();
      this.drawParticles();
    }
    drawWheelSpinAndSkid(k, baseY, dispSize, speedNorm) {
      const g = this.roadFxGfx;
      const rearWheelX = k.x - dispSize * 0.25;
      const frontWheelX = k.x + dispSize * 0.24;
      const wheelY = baseY - dispSize * 0.03;
      const spokeA = Math.sin(k.wheelPhase) * 3.2;
      const spokeB = Math.cos(k.wheelPhase) * 3.2;
      g.fillStyle(16777215, 0.38);
      g.fillRect(Math.round(rearWheelX + spokeA - 2), Math.round(wheelY - 3), 4, 2);
      g.fillRect(Math.round(frontWheelX + spokeB - 2), Math.round(wheelY - 3), 4, 2);
      const streakLen = Math.round(10 + speedNorm * 14);
      const alpha = k.boostTimer > 0 ? 0.42 : 0.22;
      g.fillStyle(k.boostTimer > 0 ? 16638023 : 14870768, alpha);
      g.fillRect(Math.round(rearWheelX - streakLen - 4), Math.round(baseY - 1), streakLen, 2);
      if (k.driftTimer > 0) {
        g.fillStyle(1976635, 0.45);
        g.fillRect(Math.round(rearWheelX - 24), Math.round(baseY), 24, 3);
      }
    }
    sortParadeDepth() {
      this.container.bringToTop(this.roadFxGfx);
      const sortedKarts = [...this.karts].sort((a, b) => a.laneFloat - b.laneFloat);
      for (const mud of this.muds) {
        this.container.bringToTop(mud.sprite);
      }
      for (const k of sortedKarts) {
        this.container.bringToTop(k.shadow);
        this.container.bringToTop(k.sprite);
        this.container.bringToTop(k.shieldSprite);
        this.container.bringToTop(k.iconSprite);
      }
      for (const a of this.acorns) {
        this.container.bringToTop(a.sprite);
      }
      this.container.bringToTop(this.fxGfx);
    }
    triggerPlayfulItemEvent(m) {
      const visibleKarts = this.karts.filter(
        (k) => k.x > 60 && k.x < this.width - 120 && k.stunTimer <= 0
      );
      if (visibleKarts.length === 0) return;
      const actionType = this.nextEventIndex % 4;
      this.nextEventIndex++;
      if (actionType === 0 || actionType === 2) {
        const sorted = [...visibleKarts].sort((a, b) => a.x - b.x);
        const thrower = sorted[0];
        const target = sorted.find((k) => k.x > thrower.x + 90) ?? sorted[sorted.length - 1];
        if (thrower && target && thrower !== target) {
          const startX = thrower.x + m.kartDisplaySize * 0.35;
          const startY = m.laneY(thrower.laneFloat) - m.kartDisplaySize * 0.48;
          const projKey = actionType === 2 ? "item_book" : "item_acorn";
          const sprite = this.scene.add.image(startX, startY, projKey).setOrigin(0.5, 0.5).setScale(m.kartDisplaySize * (actionType === 2 ? 0.44 : 0.38) / 256);
          this.container.add(sprite);
          this.acorns.push({
            sprite,
            x: startX,
            y: startY,
            vx: thrower.speed + 290,
            vy: -155,
            laneFloat: target.laneFloat,
            ownerId: thrower.config.id,
            life: 2.2
          });
          thrower.hopTimer = 0.22;
          thrower.turnYaw = 0.52;
        }
      } else if (actionType === 1) {
        const sorted = [...visibleKarts].sort((a, b) => b.x - a.x);
        const leader = sorted[0];
        if (leader) {
          const mx = leader.x - m.kartDisplaySize * 0.48;
          const my = m.laneY(leader.laneFloat) - 2;
          const sprite = this.scene.add.image(mx, my, "item_mud").setOrigin(0.5, 0.65).setScale(m.kartDisplaySize * 0.45 / 256, m.kartDisplaySize * 0.24 / 256);
          this.container.add(sprite);
          this.muds.push({
            sprite,
            x: mx,
            y: my,
            laneFloat: leader.laneFloat,
            ownerId: leader.config.id,
            graceTimer: 0.45,
            life: 4
          });
          leader.turnYaw = -0.5;
        }
      } else {
        const racer = visibleKarts[this.nextEventIndex % visibleKarts.length];
        racer.boostTimer = 1.25;
        racer.hopTimer = 0.26;
        racer.turnYaw = 0.48;
        racer.iconSprite.setTexture("item_berry");
        racer.iconTimer = 0.9;
        const other = visibleKarts.find((k) => k !== racer);
        if (other && other.shieldTimer <= 0) {
          other.shieldTimer = 2.6;
        }
      }
    }
    hitKart(k, m, burstColor) {
      const ky = m.laneY(k.laneFloat) - m.kartDisplaySize * 0.35;
      if (k.shieldTimer > 0) {
        k.shieldTimer = 0;
        k.hopTimer = 0.24;
        k.turnYaw = 0.65;
        for (let i = 0; i < 8; i++) {
          const ang = Math.PI * 2 * i / 8;
          this.spawnParticle(
            "spark",
            k.x,
            ky,
            Math.cos(ang) * 110,
            Math.sin(ang) * 90 - 40,
            6,
            0,
            3718648,
            0.38
          );
        }
        return;
      }
      k.stunTimer = 0.88;
      k.spinAngle = 0;
      k.hopTimer = 0.34;
      for (let i = 0; i < 10; i++) {
        const ang = Math.PI * 2 * i / 10;
        this.spawnParticle(
          "spark",
          k.x,
          ky,
          Math.cos(ang) * (80 + Math.random() * 50),
          Math.sin(ang) * (70 + Math.random() * 40) - 55,
          Math.max(4, m.kartDisplaySize * 0.075),
          0,
          burstColor,
          0.42
        );
      }
    }
    spawnParticle(kind, x, y, vx, vy, size, length, color, life) {
      if (this.particles.length > 140) return;
      this.particles.push({ kind, x, y, vx, vy, size, length, color, life, maxLife: life });
    }
    drawSkyFill() {
      const g = this.skyFillGfx;
      g.clear();
      g.fillStyle(6542079, 1);
      g.fillRect(0, 0, this.width, this.height);
      if (this.bgTopY > 24) {
        for (const c of this.clouds) {
          const cy = Math.round(this.bgTopY * (0.22 + c.yNorm * 2.2));
          if (cy + c.h > this.bgTopY - 8) continue;
          const cx = Math.round(c.x);
          g.fillStyle(16777215, 0.92);
          g.fillRect(cx, cy, c.w, c.h);
          g.fillRect(cx + 12, cy - 8, c.w - 24, 10);
          g.fillRect(cx + 22, cy - 14, Math.round(c.w * 0.38), 7);
          g.fillStyle(14412542, 0.9);
          g.fillRect(cx + 4, cy + c.h - 5, c.w - 8, 5);
        }
      }
    }
    drawParticles() {
      const g = this.fxGfx;
      g.clear();
      for (const p of this.particles) {
        const ratio = Math.max(0, p.life / p.maxLife);
        if (p.kind === "streak") {
          g.fillStyle(p.color, ratio * 0.72);
          g.fillRect(Math.round(p.x), Math.round(p.y), Math.round(p.length), Math.round(p.size));
        } else if (p.kind === "smoke" || p.kind === "dust") {
          const s = Math.round(p.size);
          g.fillStyle(p.color, ratio * 0.58);
          g.fillRect(Math.round(p.x - s * 0.5), Math.round(p.y - s * 0.5), s, s);
        } else {
          const s = Math.round(p.size);
          g.fillStyle(p.color, ratio);
          g.fillRect(Math.round(p.x - s * 0.5), Math.round(p.y - s * 0.5), s, s);
        }
      }
    }
    destroy() {
      this.clearDynamicEntities();
      this.container.destroy(true);
    }
  };

  // src/onlineProtocol.ts
  var ONLINE_PROTOCOL_VERSION = 1;
  var MAX_ONLINE_ROOM_PLAYERS = 4;
  var VALID_WIRE_TYPES = /* @__PURE__ */ new Set([
    "CREATE_ROOM",
    "JOIN_REQ",
    "ROOM_SYNC",
    "UPDATE_PEER",
    "SET_READY",
    "SET_TRACK",
    "LEAVE",
    "START_RACE",
    "KART_STATE",
    "ITEM_EVENT",
    "RACE_FINISH",
    "HEARTBEAT",
    "PING",
    "PONG",
    "SERVER_ERROR"
  ]);
  function isWireEnvelope(raw) {
    if (!raw || typeof raw !== "object") return false;
    const candidate = raw;
    return typeof candidate.type === "string" && VALID_WIRE_TYPES.has(candidate.type) && typeof candidate.roomCode === "string" && typeof candidate.senderId === "string";
  }

  // src/onlineTransport.ts
  var CHANNEL_NAME = "rangel_kart_online_v1";
  var BroadcastChannelTransport = class {
    constructor(handlers) {
      this.handlers = handlers;
      __publicField(this, "mode", "broadcast");
      __publicField(this, "url", "");
      __publicField(this, "channel", null);
      __publicField(this, "state", "local");
    }
    getState() {
      return this.state;
    }
    connect() {
      if (this.channel) {
        this.state = "local";
        this.handlers.onStateChange("local");
        return;
      }
      if (typeof BroadcastChannel === "undefined") {
        this.state = "error";
        this.handlers.onError(
          "UNSUPPORTED_TRANSPORT",
          "Tu navegador no soporta salas en vivo entre pestañas."
        );
        return;
      }
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      this.channel.onmessage = (ev) => {
        if (isWireEnvelope(ev.data)) {
          this.handlers.onMessage(ev.data);
        }
      };
      this.state = "local";
      this.handlers.onStateChange("local");
    }
    disconnect() {
      if (this.channel) {
        this.channel.onmessage = null;
        this.channel.close();
        this.channel = null;
      }
    }
    send(message) {
      if (!this.channel) {
        this.connect();
      }
      if (!this.channel || !message.roomCode) return false;
      try {
        this.channel.postMessage(message);
        return true;
      } catch {
        return false;
      }
    }
    dispose() {
      this.disconnect();
    }
  };
  var QUEUEABLE_CONTROL_TYPES = /* @__PURE__ */ new Set([
    "CREATE_ROOM",
    "JOIN_REQ",
    "UPDATE_PEER",
    "SET_READY",
    "SET_TRACK",
    "START_RACE",
    "RACE_FINISH"
  ]);
  var WebSocketTransport = class {
    constructor(url, handlers, options = {}) {
      this.url = url;
      this.handlers = handlers;
      __publicField(this, "mode", "websocket");
      __publicField(this, "socket", null);
      __publicField(this, "state", "disconnected");
      __publicField(this, "connectTimer", null);
      __publicField(this, "reconnectTimer", null);
      __publicField(this, "reconnectAttempt", 0);
      __publicField(this, "hasConnectedOnce", false);
      __publicField(this, "manualDisconnect", false);
      __publicField(this, "pendingQueue", []);
      __publicField(this, "connectTimeoutMs");
      __publicField(this, "maxReconnectAttempts");
      __publicField(this, "baseReconnectDelayMs");
      this.connectTimeoutMs = options.connectTimeoutMs ?? 4500;
      this.maxReconnectAttempts = options.maxReconnectAttempts ?? 3;
      this.baseReconnectDelayMs = options.baseReconnectDelayMs ?? 1200;
    }
    getState() {
      return this.state;
    }
    connect() {
      this.manualDisconnect = false;
      this.clearTimers();
      this.closeSocketOnly();
      this.openSocket();
    }
    openSocket() {
      this.state = this.reconnectAttempt > 0 ? "reconnecting" : "connecting";
      const msg = this.reconnectAttempt > 0 ? `Reconectando al servidor (${this.reconnectAttempt}/${this.maxReconnectAttempts})...` : `Conectando al servidor ${this.url}...`;
      this.handlers.onStateChange(this.state, {
        message: msg,
        reconnectAttempt: this.reconnectAttempt
      });
      let ws;
      try {
        ws = new WebSocket(this.url);
      } catch {
        this.state = "error";
        this.handlers.onError(
          "CONNECTION_FAILED",
          "WebSocket bloqueado o no disponible. Usando Canal Local."
        );
        return;
      }
      this.socket = ws;
      this.connectTimer = window.setTimeout(() => {
        if (this.socket === ws && ws.readyState !== WebSocket.OPEN) {
          this.closeSocketOnly();
          if (this.hasConnectedOnce) {
            this.scheduleReconnect("Tiempo de espera agotado al reconectar.");
          } else {
            this.state = "error";
            this.handlers.onError(
              "CONNECTION_TIMEOUT",
              "No respondió el servidor. Usando Canal Local de respaldo."
            );
          }
        }
      }, this.connectTimeoutMs);
      ws.onopen = () => {
        if (this.socket !== ws) return;
        this.clearConnectTimer();
        this.hasConnectedOnce = true;
        this.reconnectAttempt = 0;
        this.state = "online";
        this.handlers.onStateChange("online", {
          message: "Conectado al servidor en línea. ¡Crea o únete a una sala!",
          reconnectAttempt: 0
        });
        this.flushQueue();
      };
      ws.onmessage = (ev) => {
        if (this.socket !== ws) return;
        try {
          const parsed = JSON.parse(ev.data);
          if (isWireEnvelope(parsed)) {
            this.handlers.onMessage(parsed);
          }
        } catch {
        }
      };
      ws.onerror = () => {
        if (this.socket !== ws) return;
        this.clearConnectTimer();
        if (!this.hasConnectedOnce) {
          this.closeSocketOnly();
          this.state = "error";
          this.handlers.onError(
            "CONNECTION_FAILED",
            "No se pudo conectar al servidor WebSocket. Respaldo en Canal Local."
          );
        }
      };
      ws.onclose = () => {
        if (this.socket !== ws) return;
        this.clearConnectTimer();
        this.socket = null;
        if (this.manualDisconnect) {
          this.state = "disconnected";
          this.handlers.onStateChange("disconnected", {
            message: "Desconectado del servidor WebSocket.",
            reconnectAttempt: 0
          });
          return;
        }
        if (this.hasConnectedOnce) {
          this.scheduleReconnect("Se perdió la conexión con el servidor.");
        } else if (this.state !== "error") {
          this.state = "error";
          this.handlers.onError(
            "CONNECTION_FAILED",
            "Conexión rechazada por el servidor. Respaldo en Canal Local."
          );
        }
      };
    }
    scheduleReconnect(reason) {
      if (this.manualDisconnect) return;
      if (this.reconnectAttempt >= this.maxReconnectAttempts) {
        this.state = "disconnected";
        this.pendingQueue = [];
        this.handlers.onError(
          "RECONNECT_FAILED",
          `${reason} No se pudo reconectar tras ${this.maxReconnectAttempts} intentos. Respaldo en Canal Local.`
        );
        return;
      }
      this.reconnectAttempt += 1;
      const delayMs = this.baseReconnectDelayMs * Math.pow(2, this.reconnectAttempt - 1);
      this.state = "reconnecting";
      this.handlers.onStateChange("reconnecting", {
        message: `${reason} Reintentando (${this.reconnectAttempt}/${this.maxReconnectAttempts})...`,
        reconnectAttempt: this.reconnectAttempt
      });
      this.reconnectTimer = window.setTimeout(() => {
        this.reconnectTimer = null;
        if (!this.manualDisconnect) {
          this.openSocket();
        }
      }, delayMs);
    }
    flushQueue() {
      if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return;
      const queued = this.pendingQueue.splice(0, this.pendingQueue.length);
      for (const msg of queued) {
        try {
          this.socket.send(JSON.stringify(msg));
        } catch {
        }
      }
    }
    send(message) {
      if (this.socket && this.socket.readyState === WebSocket.OPEN) {
        try {
          this.socket.send(JSON.stringify(message));
          return true;
        } catch {
          return false;
        }
      }
      if ((this.state === "connecting" || this.state === "reconnecting") && QUEUEABLE_CONTROL_TYPES.has(message.type)) {
        if (this.pendingQueue.length < 16) {
          this.pendingQueue.push(message);
        }
        return true;
      }
      return false;
    }
    disconnect() {
      this.manualDisconnect = true;
      this.clearTimers();
      this.pendingQueue = [];
      this.closeSocketOnly();
      this.state = "disconnected";
    }
    dispose() {
      this.disconnect();
    }
    clearConnectTimer() {
      if (this.connectTimer !== null) {
        window.clearTimeout(this.connectTimer);
        this.connectTimer = null;
      }
    }
    clearTimers() {
      this.clearConnectTimer();
      if (this.reconnectTimer !== null) {
        window.clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
    }
    closeSocketOnly() {
      if (!this.socket) return;
      const ws = this.socket;
      this.socket = null;
      ws.onopen = null;
      ws.onmessage = null;
      ws.onerror = null;
      ws.onclose = null;
      try {
        ws.close();
      } catch {
      }
    }
  };

  // src/onlineTransportSupabase.ts
  var ROOM_TOPIC_PREFIX = "realtime:rangel_kart_room:";
  var IDLE_TOPIC = `${ROOM_TOPIC_PREFIX}_lobby`;
  function supabaseChannelTopic(roomCode) {
    const clean = (roomCode ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    return clean ? `${ROOM_TOPIC_PREFIX}${clean}` : IDLE_TOPIC;
  }
  function buildSupabaseRealtimeUrl(projectUrl, anonKey, apiVersion = "v1") {
    const trimmed = projectUrl.trim();
    let base;
    try {
      if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed)) {
        base = new URL(trimmed.replace(/^https?:/i, (m) => m));
      } else {
        base = new URL(`https://${trimmed}`);
      }
    } catch {
      throw new Error(`URL de Supabase inválida: ${projectUrl}`);
    }
    if (/\/realtime\/v\d+\/websocket/i.test(base.pathname)) {
      if (!base.searchParams.get("apikey")) base.searchParams.set("apikey", anonKey);
      if (!base.searchParams.get("vsn")) base.searchParams.set("vsn", "1.0.0");
      return base.toString();
    }
    const proto = base.protocol === "http:" || base.protocol === "ws:" ? "ws:" : "wss:";
    const params = new URLSearchParams({ apikey: anonKey, vsn: "1.0.0" });
    return `${proto}//${base.host}/realtime/${apiVersion}/websocket?${params.toString()}`;
  }
  var SupabaseTransport = class {
    constructor(config, handlers, options = {}) {
      this.config = config;
      this.handlers = handlers;
      __publicField(this, "mode", "websocket");
      __publicField(this, "url");
      __publicField(this, "socket", null);
      __publicField(this, "state", "disconnected");
      __publicField(this, "connectTimer", null);
      __publicField(this, "reconnectTimer", null);
      __publicField(this, "heartbeatTimer", null);
      __publicField(this, "reconnectAttempt", 0);
      __publicField(this, "hasConnectedOnce", false);
      __publicField(this, "manualDisconnect", false);
      __publicField(this, "refCounter", 0);
      __publicField(this, "joinRef", null);
      __publicField(this, "topic", IDLE_TOPIC);
      __publicField(this, "roomCode", "");
      __publicField(this, "channelJoined", false);
      __publicField(this, "pendingQueue", []);
      __publicField(this, "connectTimeoutMs");
      __publicField(this, "maxReconnectAttempts");
      __publicField(this, "baseReconnectDelayMs");
      __publicField(this, "timeoutMs");
      this.url = buildSupabaseRealtimeUrl(config.url, config.anonKey, config.apiVersion);
      this.connectTimeoutMs = options.connectTimeoutMs ?? config.joinTimeoutMs ?? 8e3;
      this.timeoutMs = config.timeoutMs ?? 15e3;
      this.maxReconnectAttempts = options.maxReconnectAttempts ?? 3;
      this.baseReconnectDelayMs = options.baseReconnectDelayMs ?? 1200;
    }
    getState() {
      return this.state;
    }
    /** The Realtime channel topic currently bound by this client. */
    getTopic() {
      return this.topic;
    }
    connect() {
      this.manualDisconnect = false;
      this.clearTimers();
      this.closeSocketOnly();
      this.openSocket();
    }
    nextRef() {
      this.refCounter += 1;
      return String(this.refCounter);
    }
    openSocket() {
      this.state = this.reconnectAttempt > 0 ? "reconnecting" : "connecting";
      this.channelJoined = false;
      this.handlers.onStateChange(this.state, {
        message: this.reconnectAttempt > 0 ? `Reconectando a Supabase (${this.reconnectAttempt}/${this.maxReconnectAttempts})...` : "Conectando a Supabase Realtime...",
        reconnectAttempt: this.reconnectAttempt
      });
      let ws;
      try {
        ws = new WebSocket(this.url);
      } catch {
        this.state = "error";
        this.handlers.onError(
          "CONNECTION_FAILED",
          "No se pudo abrir el WebSocket de Supabase. Respaldo en Canal Local."
        );
        return;
      }
      this.socket = ws;
      this.connectTimer = window.setTimeout(() => {
        if (this.socket === ws && ws.readyState !== WebSocket.OPEN) {
          this.closeSocketOnly();
          if (this.hasConnectedOnce) {
            this.scheduleReconnect("Tiempo de espera agotado al reconectar con Supabase.");
          } else {
            this.state = "error";
            this.handlers.onError(
              "CONNECTION_TIMEOUT",
              "Supabase Realtime no respondió. Respaldo en Canal Local."
            );
          }
        }
      }, this.connectTimeoutMs);
      ws.onopen = () => {
        if (this.socket !== ws) return;
        this.stopConnectTimer();
        this.hasConnectedOnce = true;
        this.reconnectAttempt = 0;
        this.state = "online";
        this.handlers.onStateChange("online", {
          message: "Conectado a Supabase Realtime. ¡Crea o únete a una sala!",
          reconnectAttempt: 0
        });
        this.startHeartbeat();
        this.joinTopic(this.roomCode ? supabaseChannelTopic(this.roomCode) : IDLE_TOPIC);
      };
      ws.onmessage = (ev) => {
        if (this.socket !== ws) return;
        this.handleFrame(typeof ev.data === "string" ? ev.data : String(ev.data));
      };
      ws.onerror = () => {
        if (this.socket !== ws) return;
        this.stopConnectTimer();
        if (!this.hasConnectedOnce) {
          this.closeSocketOnly();
          this.state = "error";
          this.handlers.onError(
            "CONNECTION_FAILED",
            "No se pudo conectar a Supabase Realtime. Respaldo en Canal Local."
          );
        }
      };
      ws.onclose = () => {
        if (this.socket !== ws) return;
        this.stopConnectTimer();
        this.socket = null;
        this.channelJoined = false;
        if (this.manualDisconnect) {
          this.state = "disconnected";
          this.handlers.onStateChange("disconnected", {
            message: "Desconectado de Supabase Realtime.",
            reconnectAttempt: 0
          });
          return;
        }
        if (this.hasConnectedOnce) {
          this.scheduleReconnect("Se perdió la conexión con Supabase Realtime.");
        } else if (this.state !== "error") {
          this.state = "error";
          this.handlers.onError(
            "CONNECTION_FAILED",
            "Supabase Realtime cerró la conexión. Respaldo en Canal Local."
          );
        }
      };
    }
    scheduleReconnect(reason) {
      if (this.manualDisconnect) return;
      if (this.reconnectAttempt >= this.maxReconnectAttempts) {
        this.state = "disconnected";
        this.pendingQueue = [];
        this.handlers.onError(
          "RECONNECT_FAILED",
          `${reason} No se pudo reconectar tras ${this.maxReconnectAttempts} intentos. Respaldo en Canal Local.`
        );
        return;
      }
      this.reconnectAttempt += 1;
      const delayMs = this.baseReconnectDelayMs * Math.pow(2, this.reconnectAttempt - 1);
      this.state = "reconnecting";
      this.handlers.onStateChange("reconnecting", {
        message: `${reason} Reintentando (${this.reconnectAttempt}/${this.maxReconnectAttempts})...`,
        reconnectAttempt: this.reconnectAttempt
      });
      this.reconnectTimer = window.setTimeout(() => {
        this.reconnectTimer = null;
        if (!this.manualDisconnect) {
          this.openSocket();
        }
      }, delayMs);
    }
    startHeartbeat() {
      if (this.heartbeatTimer !== null) return;
      const interval = Math.max(5e3, Math.min(2e4, Math.floor(this.timeoutMs / 2)));
      this.heartbeatTimer = window.setInterval(() => {
        this.sendFrame("phoenix", "heartbeat", {}, null);
      }, interval);
    }
    sendFrame(topic, event, payload, joinRef) {
      const ws = this.socket;
      if (!ws || ws.readyState !== WebSocket.OPEN) return false;
      const frame = {
        topic,
        event,
        payload,
        ref: this.nextRef(),
        join_ref: joinRef
      };
      try {
        ws.send(JSON.stringify(frame));
        return true;
      } catch {
        return false;
      }
    }
    /** Sends `phx_join` for the given topic (leaves the previous topic if needed). */
    joinTopic(topic) {
      const prevTopic = this.topic;
      if (this.socket?.readyState === WebSocket.OPEN && prevTopic !== topic) {
        this.sendFrame(prevTopic, "phx_leave", {}, this.joinRef);
      }
      this.topic = topic;
      this.channelJoined = false;
      const joinRef = this.nextRef();
      this.joinRef = joinRef;
      const joinPayload = {
        config: {
          broadcast: { self: true, ack: false },
          presence: { key: this.roomCode || "_lobby" },
          private: false
        },
        access_token: this.config.anonKey
      };
      this.sendFrame(topic, "phx_join", joinPayload, joinRef);
    }
    handleFrame(raw) {
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        return;
      }
      if (!parsed || typeof parsed !== "object") return;
      const frame = parsed;
      const topic = typeof frame.topic === "string" ? frame.topic : "";
      switch (frame.event) {
        case "phx_reply": {
          if (topic !== this.topic) return;
          const payload = frame.payload;
          if (payload?.status === "ok") {
            this.channelJoined = true;
            this.flushQueue();
            return;
          }
          this.channelJoined = false;
          this.state = "error";
          this.handlers.onError(
            "CONNECTION_FAILED",
            `Supabase rechazó el canal (${String(payload?.response?.reason ?? payload?.status ?? "error")}). Respaldo en Canal Local.`
          );
          return;
        }
        case "phx_error": {
          if (topic !== this.topic) return;
          this.channelJoined = false;
          window.setTimeout(() => {
            if (!this.manualDisconnect && this.socket?.readyState === WebSocket.OPEN) {
              this.joinTopic(this.topic);
            }
          }, 400);
          return;
        }
        case "phx_close": {
          if (topic !== this.topic) return;
          this.channelJoined = false;
          return;
        }
        case "broadcast": {
          const payload = frame.payload;
          if (payload?.event === "wire" && isWireEnvelope(payload.payload)) {
            this.handlers.onMessage(payload.payload);
          }
          return;
        }
        case "presence_state":
        case "presence_diff":
        case "system":
          return;
        default: {
          if (isWireEnvelope(parsed)) {
            this.handlers.onMessage(parsed);
          }
        }
      }
    }
    flushQueue() {
      if (!this.channelJoined) return;
      const queued = this.pendingQueue.splice(0, this.pendingQueue.length);
      for (const msg of queued) {
        this.postWire(msg);
      }
    }
    /** Broadcasts a protocol envelope on the channel bound to its roomCode. */
    postWire(message) {
      const room = message.roomCode?.toUpperCase();
      if (!room) return false;
      const desiredTopic = supabaseChannelTopic(room);
      if (desiredTopic !== this.topic) {
        this.roomCode = room;
        if (this.pendingQueue.length < 32) this.pendingQueue.push(message);
        this.joinTopic(desiredTopic);
        return true;
      }
      if (!this.channelJoined) {
        if (this.pendingQueue.length < 32) this.pendingQueue.push(message);
        return true;
      }
      const wire = { ...message, v: ONLINE_PROTOCOL_VERSION };
      return this.sendFrame(
        this.topic,
        "broadcast",
        { type: "broadcast", event: "wire", payload: wire },
        this.joinRef
      );
    }
    send(message) {
      if (!message.roomCode) return false;
      if (this.state === "connecting" || this.state === "reconnecting") {
        if (this.pendingQueue.length < 32) this.pendingQueue.push(message);
        return true;
      }
      if (this.state === "online") {
        return this.postWire(message);
      }
      return false;
    }
    disconnect() {
      this.manualDisconnect = true;
      this.clearTimers();
      this.pendingQueue = [];
      this.channelJoined = false;
      if (this.socket && this.socket.readyState === WebSocket.OPEN && this.topic) {
        this.sendFrame(this.topic, "phx_leave", {}, this.joinRef);
      }
      this.closeSocketOnly();
      this.state = "disconnected";
    }
    dispose() {
      this.disconnect();
    }
    stopConnectTimer() {
      if (this.connectTimer !== null) {
        window.clearTimeout(this.connectTimer);
        this.connectTimer = null;
      }
    }
    clearTimers() {
      this.stopConnectTimer();
      if (this.reconnectTimer !== null) {
        window.clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      if (this.heartbeatTimer !== null) {
        window.clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }
    }
    closeSocketOnly() {
      if (!this.socket) return;
      const ws = this.socket;
      this.socket = null;
      ws.onopen = null;
      ws.onmessage = null;
      ws.onerror = null;
      ws.onclose = null;
      try {
        ws.close();
      } catch {
      }
    }
  };
  function createSupabaseTransport(config, handlers, options) {
    return new SupabaseTransport(config, handlers, options);
  }

  // src/onlineConfig.ts
  var SUPABASE = {
    url: "https://aoikqvdudrbaasclaetq.supabase.co",
    anonKey: "sb_publishable_0Fx6y_UCu-t6iqhyPxfyxw_krJxaYMA"
  };
  function resolveSupabaseConfig() {
    try {
      const params = new URLSearchParams(window.location.search);
      const url = params.get("supabase_url")?.trim() || window.RANGEL_SUPABASE_URL?.trim() || SUPABASE.url.trim();
      const anonKey = params.get("supabase_key")?.trim() || window.RANGEL_SUPABASE_KEY?.trim() || SUPABASE.anonKey.trim();
      if (url && anonKey) {
        return { url, anonKey, timeoutMs: SUPABASE.timeoutMs };
      }
    } catch {
      if (SUPABASE.url && SUPABASE.anonKey) return { ...SUPABASE };
    }
    return null;
  }

  // src/online.ts
  var STORAGE_SERVER_KEY = "rangel_kart_server_url";
  var STORAGE_NICK_KEY = "rangel_kart_nickname";
  var CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  var PEER_TIMEOUT_MS = 6500;
  var DEFAULT_COUNTDOWN_MS = 2700;
  function generateRoomCode() {
    let code = "";
    for (let i = 0; i < 4; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    return code;
  }
  function makePeerId() {
    return `p_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36).slice(-4)}`;
  }
  function resolveVehicleType(racerId) {
    const racer = RACERS.find((r) => r.id === racerId);
    return racer?.vehicleType === "motorcycle" ? "motorcycle" : "kart";
  }
  function readInitialServerUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      const q = params.get("server")?.trim();
      if (q && /^wss?:\/\//i.test(q)) return q;
      const winCfg = window.RANGEL_SERVER_URL;
      if (typeof winCfg === "string" && /^wss?:\/\//i.test(winCfg.trim())) {
        return winCfg.trim();
      }
      const saved = window.localStorage?.getItem(STORAGE_SERVER_KEY)?.trim() ?? "";
      if (saved && /^wss?:\/\//i.test(saved)) return saved;
      const origin = window.location;
      if (/^https?:$/i.test(origin.protocol) && origin.hostname) {
        const host = origin.hostname;
        const isLocal = host === "localhost" || host === "127.0.0.1";
        if (!isLocal) {
          const proto = origin.protocol === "https:" ? "wss" : "ws";
          return `${proto}://${host}:8080`;
        }
      }
    } catch {
    }
    return "";
  }
  function readInitialNickname() {
    try {
      const saved = window.localStorage?.getItem(STORAGE_NICK_KEY)?.trim();
      if (saved) return saved.slice(0, 14).toUpperCase();
    } catch {
    }
    return "PILOTO";
  }
  function readInitialBackend(serverUrl) {
    if (resolveSupabaseConfig()) return "supabase";
    return serverUrl ? "ws" : "local";
  }
  var OnlineSession = class {
    constructor(callbacks) {
      this.callbacks = callbacks;
      __publicField(this, "localPeerId", makePeerId());
      __publicField(this, "transport");
      __publicField(this, "serverUrl", readInitialServerUrl());
      /** "ws" = relay WebSocket, "supabase" = Supabase Realtime Broadcast, "local" = BroadcastChannel. */
      __publicField(this, "backend", "local");
      __publicField(this, "supabaseTransport", null);
      __publicField(this, "localNickname", readInitialNickname());
      __publicField(this, "localReady", true);
      __publicField(this, "transportMode", "broadcast");
      __publicField(this, "connectionState", "local");
      __publicField(this, "pingMs", null);
      __publicField(this, "lastPingSentAt", 0);
      __publicField(this, "reconnectAttempt", 0);
      __publicField(this, "lastError", null);
      __publicField(this, "kartPacketSeq", 0);
      __publicField(this, "status", "idle");
      __publicField(this, "roomCode", "");
      __publicField(this, "trackId", "pradera");
      __publicField(this, "cupId", null);
      __publicField(this, "cupRaceIndex", 0);
      __publicField(this, "isHost", false);
      __publicField(this, "statusMessage", "Elige Crear Sala o Unirse a Sala para comenzar.");
      __publicField(this, "peers", /* @__PURE__ */ new Map());
      __publicField(this, "joinTimeout", null);
      __publicField(this, "heartbeatInterval", null);
      __publicField(this, "lastBroadcastTime", 0);
      this.transport = new BroadcastChannelTransport(this.createTransportHandlers());
      this.backend = readInitialBackend(this.serverUrl);
      if (this.backend === "supabase") {
        this.configureSupabase();
      } else if (this.backend === "ws") {
        this.connectWebSocket(this.serverUrl);
      }
    }
    createTransportHandlers() {
      return {
        onStateChange: (state, info) => {
          const prevState = this.connectionState;
          this.connectionState = state;
          this.reconnectAttempt = info?.reconnectAttempt ?? 0;
          if (state === "online") {
            this.lastError = null;
            if (info?.message) {
              this.statusMessage = info.message;
            }
            this.sendPing();
            if (prevState === "reconnecting" && this.roomCode && this.isActive()) {
              const self = this.peers.get(this.localPeerId);
              if (self) {
                if (this.isHost) {
                  this.post("CREATE_ROOM", {
                    roomCode: this.roomCode,
                    trackId: this.trackId,
                    peer: self
                  });
                  this.broadcastRoomSync();
                  this.statusMessage = `Reconectado • Sala ${this.roomCode} restaurada.`;
                } else {
                  this.post("JOIN_REQ", self);
                  this.statusMessage = `Reconectado • Sincronizando sala ${this.roomCode}...`;
                }
              }
            }
          } else if (state === "connecting" || state === "reconnecting") {
            this.pingMs = null;
            if (info?.message) {
              this.statusMessage = info.message;
            }
          } else if (state === "disconnected") {
            this.pingMs = null;
            if (info?.message) {
              this.statusMessage = info.message;
            }
          }
          this.callbacks.onLobbyChanged(this.getSnapshot());
        },
        onMessage: (msg) => {
          this.handleMessage(msg);
        },
        onError: (code, message) => {
          this.lastError = { code, message, at: Date.now() };
          if (this.transportMode === "websocket") {
            this.fallbackToLocal(message, code);
          } else {
            this.connectionState = "error";
            this.statusMessage = message;
            this.callbacks.onLobbyChanged(this.getSnapshot());
          }
        }
      };
    }
    /**
     * Plug in a custom `OnlineTransportAdapter` (e.g. a hosted backend SDK adapter).
     */
    setTransportAdapter(adapter) {
      this.transport.dispose();
      this.transport = adapter;
      this.transportMode = adapter.mode;
      this.serverUrl = adapter.url;
      this.connectionState = adapter.getState();
      this.pingMs = null;
      this.reconnectAttempt = 0;
      this.lastError = null;
      this.transport.connect();
      this.callbacks.onLobbyChanged(this.getSnapshot());
    }
    getServerUrl() {
      return this.serverUrl;
    }
    getNickname() {
      return this.localNickname;
    }
    setNickname(rawName) {
      const clean = rawName.trim().replace(/\s+/g, " ").slice(0, 14).toUpperCase() || "PILOTO";
      this.localNickname = clean;
      try {
        window.localStorage?.setItem(STORAGE_NICK_KEY, clean);
      } catch {
      }
      const self = this.peers.get(this.localPeerId);
      if (self) {
        self.nickname = clean;
        if (this.isHost) {
          this.broadcastRoomSync();
        } else if (this.status === "connected") {
          this.post("UPDATE_PEER", self);
        }
      }
      this.callbacks.onLobbyChanged(this.getSnapshot());
    }
    /**
     * Configure the online backend (Canal Local ↔ WebSocket relay).
     *
     * - `""` → Canal Local (BroadcastChannel between tabs).
     * - `wss://...` → relay WebSocket (`server/relay.mjs`).
     *
     * Supabase is NOT configured from here: it is configured from the backend config
     * (`src/onlineConfig.ts`). When Supabase credentials are present, it is the primary
     * backend for every room and this method leaves it untouched.
     */
    configureServer(rawUrl) {
      if (this.backend === "supabase") {
        return;
      }
      const trimmed = rawUrl.trim();
      if (!trimmed) {
        this.serverUrl = "";
        this.backend = "local";
        this.lastError = null;
        this.reconnectAttempt = 0;
        this.pingMs = null;
        try {
          window.localStorage?.removeItem(STORAGE_SERVER_KEY);
        } catch {
        }
        this.transport.dispose();
        this.transportMode = "broadcast";
        this.connectionState = "local";
        this.transport = new BroadcastChannelTransport(this.createTransportHandlers());
        this.statusMessage = "Modo Canal Local activo (prueba en vivo entre pestañas).";
        this.callbacks.onLobbyChanged(this.getSnapshot());
        return;
      }
      if (!/^wss?:\/\//i.test(trimmed)) {
        this.connectionState = "error";
        const msg = "URL inválida. Usa formato ws:// o wss:// (ej. wss://tu-servidor.com).";
        this.lastError = { code: "INVALID_URL", message: msg, at: Date.now() };
        this.statusMessage = msg;
        this.callbacks.onLobbyChanged(this.getSnapshot());
        return;
      }
      this.connectWebSocket(trimmed);
    }
    /** Connects to the WebSocket relay (`wss://...`). */
    connectWebSocket(url) {
      this.serverUrl = url;
      this.backend = "ws";
      this.lastError = null;
      try {
        window.localStorage?.setItem(STORAGE_SERVER_KEY, url);
      } catch {
      }
      this.transport.dispose();
      this.transportMode = "websocket";
      this.connectionState = "connecting";
      this.pingMs = null;
      this.reconnectAttempt = 0;
      this.transport = new WebSocketTransport(url, this.createTransportHandlers());
      this.transport.connect();
    }
    /**
     * Connects to Supabase Realtime Broadcast using the backend config
     * (`src/onlineConfig.ts`). No arguments: credentials live in the code, never in the UI.
     */
    configureSupabase() {
      const config = resolveSupabaseConfig();
      if (!config) {
        this.connectionState = "error";
        const msg = "Supabase no está configurado en el backend.";
        this.lastError = { code: "INVALID_URL", message: msg, at: Date.now() };
        this.statusMessage = msg;
        this.callbacks.onLobbyChanged(this.getSnapshot());
        return;
      }
      this.serverUrl = config.url;
      this.backend = "supabase";
      this.lastError = null;
      try {
        window.localStorage?.setItem(STORAGE_SERVER_KEY, config.url);
      } catch {
      }
      this.transport.dispose();
      this.transportMode = "websocket";
      this.connectionState = "connecting";
      this.pingMs = null;
      this.reconnectAttempt = 0;
      this.transport = createSupabaseTransport(config, this.createTransportHandlers());
      this.supabaseTransport = this.transport;
      this.transport.connect();
      this.callbacks.onLobbyChanged(this.getSnapshot());
    }
    /** True when the current backend is Supabase Realtime. */
    isSupabase() {
      return this.backend === "supabase";
    }
    fallbackToLocal(message, code = "CONNECTION_FAILED") {
      this.transport.dispose();
      this.supabaseTransport = null;
      this.backend = "local";
      this.transportMode = "broadcast";
      this.connectionState = "local";
      this.pingMs = null;
      this.reconnectAttempt = 0;
      this.lastError = { code, message, at: Date.now() };
      this.transport = new BroadcastChannelTransport(this.createTransportHandlers());
      this.statusMessage = message;
      this.callbacks.onLobbyChanged(this.getSnapshot());
    }
    post(type, payload) {
      const msg = {
        v: ONLINE_PROTOCOL_VERSION,
        roomCode: this.roomCode,
        senderId: this.localPeerId,
        type,
        payload,
        ts: Date.now()
      };
      this.transport.send(msg);
    }
    sendPing() {
      if (this.transportMode !== "websocket" || this.connectionState !== "online") return;
      if (this.backend === "supabase") return;
      this.lastPingSentAt = performance.now();
      this.post("PING", { t: this.lastPingSentAt });
    }
    getSnapshot() {
      const sortedPeers = Array.from(this.peers.values()).sort((a, b) => {
        if (a.isHost && !b.isHost) return -1;
        if (!a.isHost && b.isHost) return 1;
        return a.nickname.localeCompare(b.nickname);
      });
      let transportName = "CANAL LOCAL";
      if (this.transportMode === "websocket") {
        const brand = this.backend === "supabase" ? "SUPABASE" : "SERVIDOR WS";
        if (this.connectionState === "online") {
          transportName = this.pingMs !== null ? `${brand} • ${this.pingMs}ms` : brand;
        } else if (this.connectionState === "reconnecting") {
          transportName = `RECONECTANDO (${this.reconnectAttempt})...`;
        } else if (this.connectionState === "disconnected") {
          transportName = `${brand} DESCONECTADO`;
        } else if (this.connectionState === "error") {
          transportName = "ERROR DE CONEXIÓN";
        } else {
          transportName = `CONECTANDO ${brand}...`;
        }
      } else if (typeof BroadcastChannel !== "undefined") {
        transportName = "CANAL LOCAL EN VIVO";
      }
      return {
        status: this.status,
        connectionState: this.connectionState,
        transportMode: this.transportMode,
        // Supabase stays completely in the backend: never expose its URL to the UI.
        serverUrl: this.backend === "supabase" ? "" : this.serverUrl,
        pingMs: this.pingMs,
        reconnectAttempt: this.reconnectAttempt,
        roomCode: this.roomCode,
        trackId: this.trackId,
        cupId: this.cupId,
        cupRaceIndex: this.cupRaceIndex,
        isHost: this.isHost,
        localPeerId: this.localPeerId,
        localNickname: this.localNickname,
        localReady: this.localReady,
        peers: sortedPeers,
        statusMessage: this.statusMessage,
        transportName,
        lastError: this.lastError
      };
    }
    setTrackId(trackId) {
      this.trackId = trackId;
      if (this.isHost && this.isActive()) {
        this.post("SET_TRACK", { trackId });
        this.broadcastRoomSync();
      }
      this.callbacks.onLobbyChanged(this.getSnapshot());
    }
    /** Host selects the Cup mode for the room (null = single free race). */
    setCup(cupId, raceIndex = 0) {
      this.cupId = cupId;
      this.cupRaceIndex = cupId ? Math.max(0, raceIndex) : 0;
      if (cupId) {
        const cup = CUPS.find((c) => c.id === cupId);
        const cupTrack = cup?.tracks[this.cupRaceIndex];
        if (cupTrack) this.trackId = cupTrack;
      }
      if (this.isHost && this.isActive()) {
        this.broadcastRoomSync();
      }
      this.callbacks.onLobbyChanged(this.getSnapshot());
    }
    /** Host advances to a specific Cup race index on the current room. */
    setCupRaceIndex(raceIndex) {
      if (!this.cupId) return;
      this.cupRaceIndex = Math.max(0, raceIndex);
      const cup = CUPS.find((c) => c.id === this.cupId);
      const cupTrack = cup?.tracks[this.cupRaceIndex];
      if (cupTrack) this.trackId = cupTrack;
      if (this.isHost && this.isActive()) {
        this.broadcastRoomSync();
      }
      this.callbacks.onLobbyChanged(this.getSnapshot());
    }
    toggleReady() {
      const self = this.peers.get(this.localPeerId);
      if (!self) return false;
      this.localReady = !this.localReady;
      self.ready = this.localReady;
      self.lastSeen = Date.now();
      if (this.isHost) {
        this.broadcastRoomSync();
      } else if (this.status === "connected") {
        this.post("SET_READY", { peerId: this.localPeerId, ready: this.localReady });
        this.post("UPDATE_PEER", self);
      }
      this.callbacks.onLobbyChanged(this.getSnapshot());
      return this.localReady;
    }
    isActive() {
      return this.status === "hosting" || this.status === "connected";
    }
    isHosting() {
      return this.isHost && this.status === "hosting";
    }
    getRoomCode() {
      return this.roomCode;
    }
    getRemotePeers() {
      return Array.from(this.peers.values()).filter((p) => p.peerId !== this.localPeerId);
    }
    createRoom(racerId, outfitIndex, trackId = this.trackId, customCode) {
      this.leaveRoom(false);
      this.lastError = null;
      if (this.transportMode === "broadcast") {
        this.transport.connect();
      }
      const code = (customCode || generateRoomCode()).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
      this.roomCode = code || generateRoomCode();
      this.trackId = trackId;
      this.isHost = true;
      this.localReady = true;
      this.status = "hosting";
      this.statusMessage = this.transportMode === "websocket" ? this.backend === "supabase" ? `Sala ${this.roomCode} creada en Supabase. Comparte el código con tus amigos.` : `Sala ${this.roomCode} creada en servidor. Comparte el código con tus amigos.` : `Sala ${this.roomCode} activa. Comparte el código o inicia la carrera.`;
      const hostPeer = {
        peerId: this.localPeerId,
        nickname: this.localNickname || "ANFITRIÓN 1P",
        racerId,
        outfitIndex,
        vehicleType: resolveVehicleType(racerId),
        isHost: true,
        ready: true,
        connected: true,
        lastSeen: Date.now()
      };
      this.peers.clear();
      this.peers.set(this.localPeerId, hostPeer);
      if (this.transportMode === "websocket") {
        this.post("CREATE_ROOM", { roomCode: this.roomCode, trackId: this.trackId, peer: hostPeer });
      }
      this.startHeartbeat();
      const snap = this.getSnapshot();
      this.callbacks.onLobbyChanged(snap);
      return snap;
    }
    joinRoom(rawCode, racerId, outfitIndex) {
      const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
      if (code.length < 3) {
        this.status = "error";
        const msg = "Ingresa un código de sala válido (4 caracteres).";
        this.lastError = { code: "INVALID_CODE", message: msg, at: Date.now() };
        this.statusMessage = msg;
        this.callbacks.onLobbyChanged(this.getSnapshot());
        return;
      }
      this.leaveRoom(false);
      this.lastError = null;
      const hasWs = this.transportMode === "websocket" && (this.connectionState === "online" || this.connectionState === "connecting");
      if (!hasWs) {
        this.transport.connect();
        if (this.transport.getState() === "error") {
          this.status = "error";
          this.callbacks.onLobbyChanged(this.getSnapshot());
          return;
        }
      }
      this.roomCode = code;
      this.isHost = false;
      this.localReady = true;
      this.status = "joining";
      this.statusMessage = `Buscando sala ${code}...`;
      this.peers.clear();
      const localPeer = {
        peerId: this.localPeerId,
        nickname: this.localNickname || "PILOTO",
        racerId,
        outfitIndex,
        vehicleType: resolveVehicleType(racerId),
        isHost: false,
        ready: true,
        connected: true,
        lastSeen: Date.now()
      };
      this.peers.set(this.localPeerId, localPeer);
      this.callbacks.onLobbyChanged(this.getSnapshot());
      this.post("JOIN_REQ", localPeer);
      this.joinTimeout = window.setTimeout(() => {
        if (this.status === "joining") {
          this.status = "error";
          const msg = hasWs ? `No se encontró la sala ${code} en el servidor.` : `No se encontró la sala ${code} activa. Abre otra pestaña para probar o crea esta sala.`;
          this.lastError = { code: "ROOM_NOT_FOUND", message: msg, at: Date.now() };
          this.statusMessage = msg;
          this.callbacks.onLobbyChanged(this.getSnapshot());
        }
      }, hasWs ? 3200 : 1500);
    }
    updateLocalRacer(racerId, outfitIndex) {
      const self = this.peers.get(this.localPeerId);
      if (!self) return;
      self.racerId = racerId;
      self.outfitIndex = outfitIndex;
      self.vehicleType = resolveVehicleType(racerId);
      self.lastSeen = Date.now();
      if (this.isHost) {
        this.broadcastRoomSync();
      } else if (this.status === "connected") {
        this.post("UPDATE_PEER", self);
      }
      this.callbacks.onLobbyChanged(this.getSnapshot());
    }
    startOnlineRace(countdownMs = DEFAULT_COUNTDOWN_MS) {
      if (!this.isHost || !this.roomCode) return null;
      this.kartPacketSeq = 0;
      let startTrack = this.trackId;
      if (this.cupId) {
        const cup = CUPS.find((c) => c.id === this.cupId);
        const cupTrack = cup?.tracks[this.cupRaceIndex];
        if (cupTrack) startTrack = cupTrack;
      }
      const payload = {
        roomCode: this.roomCode,
        trackId: startTrack,
        peers: this.getSnapshot().peers,
        startedAt: Date.now(),
        countdownMs,
        cupId: this.cupId,
        cupRaceIndex: this.cupRaceIndex
      };
      this.post("START_RACE", payload);
      return payload;
    }
    sendKartState(packet) {
      if (!this.isActive()) return;
      const now = performance.now();
      if (now - this.lastBroadcastTime < 45) return;
      this.lastBroadcastTime = now;
      this.kartPacketSeq += 1;
      this.post("KART_STATE", {
        ...packet,
        peerId: this.localPeerId,
        seq: this.kartPacketSeq,
        sentAt: Date.now()
      });
    }
    sendItemEvent(packet) {
      if (!this.isActive()) return;
      this.post("ITEM_EVENT", { ...packet, peerId: this.localPeerId, sentAt: Date.now() });
    }
    sendRaceFinish(finishTime, lap, racerId, rank) {
      if (!this.isActive()) return;
      this.post("RACE_FINISH", {
        peerId: this.localPeerId,
        racerId,
        finishTime,
        lap,
        rank
      });
    }
    leaveRoom(notify = true) {
      if (this.roomCode) {
        this.post("LEAVE", { peerId: this.localPeerId, reason: "manual" });
      }
      if (this.joinTimeout !== null) {
        window.clearTimeout(this.joinTimeout);
        this.joinTimeout = null;
      }
      if (this.heartbeatInterval !== null) {
        window.clearInterval(this.heartbeatInterval);
        this.heartbeatInterval = null;
      }
      this.status = "idle";
      this.roomCode = "";
      this.isHost = false;
      this.peers.clear();
      this.lastError = null;
      this.statusMessage = "Elige Crear Sala o Unirse a Sala para comenzar.";
      if (notify) {
        this.callbacks.onLobbyChanged(this.getSnapshot());
      }
    }
    dispose() {
      this.leaveRoom(false);
      this.transport.dispose();
      this.supabaseTransport = null;
    }
    startHeartbeat() {
      if (this.heartbeatInterval !== null) {
        window.clearInterval(this.heartbeatInterval);
      }
      this.heartbeatInterval = window.setInterval(() => {
        if (!this.isActive()) return;
        const now = Date.now();
        const self = this.peers.get(this.localPeerId);
        if (self) self.lastSeen = now;
        this.post("HEARTBEAT", { peerId: this.localPeerId });
        if (this.transportMode === "websocket") {
          this.sendPing();
        }
        let pruned = false;
        for (const [id, peer] of this.peers.entries()) {
          if (id === this.localPeerId) continue;
          if (now - peer.lastSeen > PEER_TIMEOUT_MS) {
            this.peers.delete(id);
            pruned = true;
          }
        }
        if (pruned) {
          if (this.isHost) {
            this.broadcastRoomSync();
          }
          this.callbacks.onLobbyChanged(this.getSnapshot());
        }
      }, 1500);
    }
    broadcastRoomSync() {
      if (!this.isHost) return;
      const payload = {
        roomCode: this.roomCode,
        trackId: this.trackId,
        peers: Array.from(this.peers.values()),
        cupId: this.cupId,
        cupRaceIndex: this.cupRaceIndex
      };
      this.post("ROOM_SYNC", payload);
    }
    handleMessage(msg) {
      if (!msg) return;
      if (msg.type === "PONG") {
        if (this.lastPingSentAt > 0) {
          this.pingMs = Math.max(1, Math.round(performance.now() - this.lastPingSentAt));
          this.callbacks.onLobbyChanged(this.getSnapshot());
        }
        return;
      }
      if (msg.type === "SERVER_ERROR") {
        if (this.joinTimeout !== null) {
          window.clearTimeout(this.joinTimeout);
          this.joinTimeout = null;
        }
        const data = msg.payload;
        const code = data?.code ?? "UNKNOWN";
        const message = data?.message || "Error del servidor en línea.";
        this.status = "error";
        this.lastError = { code, message, at: Date.now() };
        this.statusMessage = message;
        this.callbacks.onLobbyChanged(this.getSnapshot());
        return;
      }
      if (msg.senderId === this.localPeerId) return;
      if (!this.roomCode || msg.roomCode !== this.roomCode) return;
      const now = Date.now();
      if (msg.type === "JOIN_REQ" && this.isHost) {
        const incoming = msg.payload;
        if (!incoming?.peerId) return;
        if (this.peers.size >= MAX_ONLINE_ROOM_PLAYERS && !this.peers.has(incoming.peerId)) return;
        const slotNum = this.peers.size + 1;
        const cleanName = incoming.nickname?.trim() || `PILOTO ${slotNum}P`;
        this.peers.set(incoming.peerId, {
          ...incoming,
          nickname: cleanName,
          vehicleType: incoming.vehicleType ?? resolveVehicleType(incoming.racerId),
          isHost: false,
          ready: incoming.ready ?? true,
          connected: true,
          lastSeen: now
        });
        this.statusMessage = `Sala ${this.roomCode} • ${this.peers.size}/${MAX_ONLINE_ROOM_PLAYERS} piloto(s) conectados.`;
        this.broadcastRoomSync();
        this.callbacks.onLobbyChanged(this.getSnapshot());
        return;
      }
      if (msg.type === "ROOM_SYNC" && !this.isHost) {
        const data = msg.payload;
        if (!data?.peers) return;
        if (this.joinTimeout !== null) {
          window.clearTimeout(this.joinTimeout);
          this.joinTimeout = null;
        }
        if (data.trackId) {
          this.trackId = data.trackId;
        }
        if (data.cupId !== void 0) {
          this.cupId = data.cupId;
        }
        if (typeof data.cupRaceIndex === "number") {
          this.cupRaceIndex = data.cupRaceIndex;
        }
        this.peers.clear();
        for (const p of data.peers) {
          this.peers.set(p.peerId, {
            ...p,
            vehicleType: p.vehicleType ?? resolveVehicleType(p.racerId),
            connected: true,
            lastSeen: now
          });
        }
        if (this.status === "joining") {
          this.status = "connected";
          this.lastError = null;
          this.startHeartbeat();
        }
        this.statusMessage = `Conectado a sala ${this.roomCode} (${this.peers.size}/${MAX_ONLINE_ROOM_PLAYERS}). Esperando al anfitrión...`;
        this.callbacks.onLobbyChanged(this.getSnapshot());
        return;
      }
      if ((msg.type === "UPDATE_PEER" || msg.type === "SET_READY") && this.isHost) {
        const incoming = msg.payload;
        if (!incoming?.peerId) return;
        const existing = this.peers.get(incoming.peerId);
        if (existing) {
          if (incoming.racerId) {
            existing.racerId = incoming.racerId;
            existing.vehicleType = incoming.vehicleType ?? resolveVehicleType(incoming.racerId);
          }
          if (typeof incoming.outfitIndex === "number") existing.outfitIndex = incoming.outfitIndex;
          if (typeof incoming.ready === "boolean") existing.ready = incoming.ready;
          if (incoming.nickname) existing.nickname = incoming.nickname;
          existing.lastSeen = now;
          this.broadcastRoomSync();
          this.callbacks.onLobbyChanged(this.getSnapshot());
        }
        return;
      }
      if (msg.type === "SET_TRACK" && !this.isHost) {
        const data = msg.payload;
        if (data?.trackId) {
          this.trackId = data.trackId;
          this.callbacks.onLobbyChanged(this.getSnapshot());
        }
        return;
      }
      if (msg.type === "LEAVE") {
        const data = msg.payload;
        if (!data?.peerId) return;
        const leaving = this.peers.get(data.peerId);
        this.peers.delete(data.peerId);
        if (leaving?.isHost && !this.isHost) {
          this.status = "error";
          const msgText = "El anfitrión cerró la sala.";
          this.lastError = { code: "HOST_LEFT", message: msgText, at: now };
          this.statusMessage = msgText;
          this.callbacks.onLobbyChanged(this.getSnapshot());
        } else if (this.isHost) {
          this.statusMessage = `Sala ${this.roomCode} • ${this.peers.size}/${MAX_ONLINE_ROOM_PLAYERS} piloto(s) conectados.`;
          this.broadcastRoomSync();
          this.callbacks.onLobbyChanged(this.getSnapshot());
        }
        return;
      }
      if (msg.type === "HEARTBEAT") {
        const data = msg.payload;
        const existing = data?.peerId ? this.peers.get(data.peerId) : void 0;
        if (existing) existing.lastSeen = now;
        return;
      }
      if (msg.type === "START_RACE" && !this.isHost && this.status === "connected") {
        const payload = msg.payload;
        if (payload?.peers) {
          this.callbacks.onRaceStart(payload);
        }
        return;
      }
      if (msg.type === "KART_STATE") {
        const packet = msg.payload;
        if (packet?.peerId) {
          const existing = this.peers.get(packet.peerId);
          if (existing) existing.lastSeen = now;
          this.callbacks.onRemoteKartState(packet);
        }
        return;
      }
      if (msg.type === "ITEM_EVENT") {
        const packet = msg.payload;
        if (packet?.peerId) {
          this.callbacks.onRemoteItemEvent(packet);
        }
        return;
      }
      if (msg.type === "RACE_FINISH") {
        const payload = msg.payload;
        if (payload?.peerId) {
          this.callbacks.onRemoteRaceFinish?.(payload);
        }
      }
    }
  };

  // src/itemBox3D.ts
  var CUBE_VERTS = [
    { x: -1, y: -1, z: -1 },
    { x: 1, y: -1, z: -1 },
    { x: 1, y: 1, z: -1 },
    { x: -1, y: 1, z: -1 },
    { x: -1, y: -1, z: 1 },
    { x: 1, y: -1, z: 1 },
    { x: 1, y: 1, z: 1 },
    { x: -1, y: 1, z: 1 }
  ];
  var CUBE_FACES = [
    [4, 5, 6, 7],
    // front (+Z)
    [1, 0, 3, 2],
    // back (-Z)
    [5, 1, 2, 6],
    // right (+X)
    [0, 4, 7, 3],
    // left (-X)
    [0, 1, 5, 4],
    // top (-Y)
    [7, 6, 2, 3]
    // bottom (+Y)
  ];
  var LIGHT_X = -0.34;
  var LIGHT_Y = -0.66;
  var LIGHT_Z = 0.67;
  function hsvToRgb(h, s, v) {
    const hue = (h % 360 + 360) % 360;
    const c = v * s;
    const x = c * (1 - Math.abs(hue / 60 % 2 - 1));
    const m = v - c;
    let r = 0;
    let g = 0;
    let b = 0;
    if (hue < 60) [r, g, b] = [c, x, 0];
    else if (hue < 120) [r, g, b] = [x, c, 0];
    else if (hue < 180) [r, g, b] = [0, c, x];
    else if (hue < 240) [r, g, b] = [0, x, c];
    else if (hue < 300) [r, g, b] = [x, 0, c];
    else [r, g, b] = [c, 0, x];
    return [
      Math.min(255, Math.max(0, Math.round((r + m) * 255))),
      Math.min(255, Math.max(0, Math.round((g + m) * 255))),
      Math.min(255, Math.max(0, Math.round((b + m) * 255)))
    ];
  }
  function rgbToHex(r, g, b) {
    return (r & 255) << 16 | (g & 255) << 8 | b & 255;
  }
  function computeVisibleFaces(cx, cy, radiusPx, phase) {
    const yaw = phase * 1.18;
    const pitch = 0.54 + Math.sin(phase * 0.75) * 0.12;
    const roll = 0.36;
    const cyaw = Math.cos(yaw);
    const syaw = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const cr = Math.cos(roll);
    const sr = Math.sin(roll);
    const camDist = 4.6;
    const rotated = new Array(8);
    const proj = new Array(8);
    for (let i = 0; i < 8; i++) {
      const v = CUBE_VERTS[i];
      const x1 = v.x * cyaw + v.z * syaw;
      const y1 = v.y;
      const z1 = -v.x * syaw + v.z * cyaw;
      const x2 = x1;
      const y2 = y1 * cp - z1 * sp;
      const z2 = y1 * sp + z1 * cp;
      const x3 = x2 * cr - y2 * sr;
      const y3 = x2 * sr + y2 * cr;
      const z3 = z2;
      rotated[i] = { x: x3, y: y3, z: z3 };
      const persp = camDist / (camDist - z3);
      proj[i] = {
        x: cx + x3 * radiusPx * persp,
        y: cy + y3 * radiusPx * persp
      };
    }
    const visible = [];
    for (let f = 0; f < CUBE_FACES.length; f++) {
      const [i0, i1, i2, i3] = CUBE_FACES[f];
      const p0 = proj[i0];
      const p1 = proj[i1];
      const p2 = proj[i2];
      const p3 = proj[i3];
      const cross2d = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
      if (cross2d <= 0) continue;
      const r0 = rotated[i0];
      const r1 = rotated[i1];
      const r2 = rotated[i2];
      const r3 = rotated[i3];
      const ux = r1.x - r0.x;
      const uy = r1.y - r0.y;
      const uz = r1.z - r0.z;
      const vx = r2.x - r0.x;
      const vy = r2.y - r0.y;
      const vz = r2.z - r0.z;
      let nx = uy * vz - uz * vy;
      let ny = uz * vx - ux * vz;
      let nz = ux * vy - uy * vx;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen;
      ny /= nLen;
      nz /= nLen;
      if (nz < 0) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }
      const dot = Math.max(0, nx * LIGHT_X + ny * LIGHT_Y + nz * LIGHT_Z);
      const shade = 0.56 + 0.44 * dot;
      const depth = (r0.z + r1.z + r2.z + r3.z) * 0.25;
      const fcx = (p0.x + p1.x + p2.x + p3.x) * 0.25;
      const fcy = (p0.y + p1.y + p2.y + p3.y) * 0.25;
      const bevel = 0.72;
      const verts = [p0, p1, p2, p3];
      const innerVerts = verts.map((p) => ({
        x: fcx + (p.x - fcx) * bevel,
        y: fcy + (p.y - fcy) * bevel
      }));
      visible.push({ verts, innerVerts, depth, shade, faceIndex: f });
    }
    visible.sort((a, b) => a.depth - b.depth);
    return visible;
  }
  function draw3DItemBoxPhaser(gfx, cx, cy, radiusPx, phase) {
    gfx.clear();
    if (radiusPx < 2.5) return;
    const faces = computeVisibleFaces(cx, cy, radiusPx, phase);
    const baseHue = phase * 58 % 360;
    const auraR = radiusPx * 1.42;
    const [ar, ag, ab] = hsvToRgb((baseHue + 40) % 360, 0.75, 1);
    gfx.fillStyle(rgbToHex(ar, ag, ab), 0.16);
    gfx.fillCircle(cx, cy, auraR);
    const edgeWidth = Math.max(1.2, Math.min(3.2, radiusPx * 0.095));
    for (const face of faces) {
      const faceHue = (baseHue + face.faceIndex * 55) % 360;
      const [r, g, b] = hsvToRgb(faceHue, 0.72, Math.min(1, face.shade * 0.96));
      const [ir, ig, ib] = hsvToRgb((faceHue + 28) % 360, 0.52, Math.min(1, face.shade * 1.12));
      gfx.fillStyle(rgbToHex(r, g, b), 0.88);
      gfx.beginPath();
      gfx.moveTo(face.verts[0].x, face.verts[0].y);
      gfx.lineTo(face.verts[1].x, face.verts[1].y);
      gfx.lineTo(face.verts[2].x, face.verts[2].y);
      gfx.lineTo(face.verts[3].x, face.verts[3].y);
      gfx.closePath();
      gfx.fillPath();
      gfx.fillStyle(rgbToHex(ir, ig, ib), 0.78);
      gfx.beginPath();
      gfx.moveTo(face.innerVerts[0].x, face.innerVerts[0].y);
      gfx.lineTo(face.innerVerts[1].x, face.innerVerts[1].y);
      gfx.lineTo(face.innerVerts[2].x, face.innerVerts[2].y);
      gfx.lineTo(face.innerVerts[3].x, face.innerVerts[3].y);
      gfx.closePath();
      gfx.fillPath();
      gfx.lineStyle(Math.max(1, edgeWidth * 0.65), 16777215, 0.45);
      for (let k = 0; k < 4; k++) {
        gfx.beginPath();
        gfx.moveTo(face.verts[k].x, face.verts[k].y);
        gfx.lineTo(face.innerVerts[k].x, face.innerVerts[k].y);
        gfx.strokePath();
      }
      gfx.lineStyle(edgeWidth, 988970, 0.75);
      gfx.beginPath();
      gfx.moveTo(face.verts[0].x, face.verts[0].y);
      gfx.lineTo(face.verts[1].x, face.verts[1].y);
      gfx.lineTo(face.verts[2].x, face.verts[2].y);
      gfx.lineTo(face.verts[3].x, face.verts[3].y);
      gfx.closePath();
      gfx.strokePath();
      gfx.lineStyle(Math.max(1, edgeWidth * 0.55), 16710083, 0.85);
      gfx.beginPath();
      gfx.moveTo(face.innerVerts[0].x, face.innerVerts[0].y);
      gfx.lineTo(face.innerVerts[1].x, face.innerVerts[1].y);
      gfx.lineTo(face.innerVerts[2].x, face.innerVerts[2].y);
      gfx.lineTo(face.innerVerts[3].x, face.innerVerts[3].y);
      gfx.closePath();
      gfx.strokePath();
    }
    const qScale = radiusPx * 0.54;
    if (qScale >= 2.2) {
      const pulse = 1 + Math.sin(phase * 5.2) * 0.08;
      const s = qScale * pulse;
      gfx.fillStyle(16707722, 0.34);
      gfx.fillCircle(cx, cy, s * 1.15);
      const drawQShape = (ox, oy, thick, color) => {
        gfx.lineStyle(thick, color, 1);
        gfx.beginPath();
        gfx.moveTo(cx + ox - s * 0.44, cy + oy - s * 0.34);
        gfx.lineTo(cx + ox - s * 0.24, cy + oy - s * 0.64);
        gfx.lineTo(cx + ox + s * 0.26, cy + oy - s * 0.64);
        gfx.lineTo(cx + ox + s * 0.46, cy + oy - s * 0.34);
        gfx.lineTo(cx + ox + s * 0.34, cy + oy - s * 0.04);
        gfx.lineTo(cx + ox + s * 0, cy + oy + s * 0.1);
        gfx.lineTo(cx + ox + s * 0, cy + oy + s * 0.32);
        gfx.strokePath();
        gfx.fillStyle(color, 1);
        gfx.fillCircle(cx + ox, cy + oy + s * 0.62, Math.max(1.2, thick * 0.58));
      };
      const mainThick = Math.max(1.8, s * 0.34);
      drawQShape(0, s * 0.06, mainThick * 1.68, 1973067);
      drawQShape(0, 0, mainThick, 16638023);
      drawQShape(-s * 0.05, -s * 0.05, mainThick * 0.42, 16777215);
    }
  }
  function draw3DItemBoxCanvas(ctx, cx, cy, radiusPx, phase) {
    if (radiusPx < 2.5) return;
    const faces = computeVisibleFaces(cx, cy, radiusPx, phase);
    const baseHue = phase * 58 % 360;
    ctx.save();
    const [ar, ag, ab] = hsvToRgb((baseHue + 40) % 360, 0.75, 1);
    ctx.fillStyle = `rgba(${ar},${ag},${ab},0.18)`;
    ctx.beginPath();
    ctx.arc(cx, cy, radiusPx * 1.4, 0, Math.PI * 2);
    ctx.fill();
    const edgeWidth = Math.max(1.1, Math.min(3, radiusPx * 0.095));
    for (const face of faces) {
      const faceHue = (baseHue + face.faceIndex * 55) % 360;
      const [r, g, b] = hsvToRgb(faceHue, 0.72, Math.min(1, face.shade * 0.96));
      const [ir, ig, ib] = hsvToRgb((faceHue + 28) % 360, 0.52, Math.min(1, face.shade * 1.12));
      ctx.fillStyle = `rgba(${r},${g},${b},0.88)`;
      ctx.beginPath();
      ctx.moveTo(face.verts[0].x, face.verts[0].y);
      ctx.lineTo(face.verts[1].x, face.verts[1].y);
      ctx.lineTo(face.verts[2].x, face.verts[2].y);
      ctx.lineTo(face.verts[3].x, face.verts[3].y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = `rgba(${ir},${ig},${ib},0.78)`;
      ctx.beginPath();
      ctx.moveTo(face.innerVerts[0].x, face.innerVerts[0].y);
      ctx.lineTo(face.innerVerts[1].x, face.innerVerts[1].y);
      ctx.lineTo(face.innerVerts[2].x, face.innerVerts[2].y);
      ctx.lineTo(face.innerVerts[3].x, face.innerVerts[3].y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = Math.max(1, edgeWidth * 0.65);
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.moveTo(face.verts[k].x, face.verts[k].y);
        ctx.lineTo(face.innerVerts[k].x, face.innerVerts[k].y);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(15,23,42,0.75)";
      ctx.lineWidth = edgeWidth;
      ctx.beginPath();
      ctx.moveTo(face.verts[0].x, face.verts[0].y);
      ctx.lineTo(face.verts[1].x, face.verts[1].y);
      ctx.lineTo(face.verts[2].x, face.verts[2].y);
      ctx.lineTo(face.verts[3].x, face.verts[3].y);
      ctx.closePath();
      ctx.stroke();
      ctx.strokeStyle = "rgba(254,249,195,0.85)";
      ctx.lineWidth = Math.max(1, edgeWidth * 0.55);
      ctx.beginPath();
      ctx.moveTo(face.innerVerts[0].x, face.innerVerts[0].y);
      ctx.lineTo(face.innerVerts[1].x, face.innerVerts[1].y);
      ctx.lineTo(face.innerVerts[2].x, face.innerVerts[2].y);
      ctx.lineTo(face.innerVerts[3].x, face.innerVerts[3].y);
      ctx.closePath();
      ctx.stroke();
    }
    const qScale = radiusPx * 0.54;
    if (qScale >= 2.2) {
      const pulse = 1 + Math.sin(phase * 5.2) * 0.08;
      const s = qScale * pulse;
      ctx.fillStyle = "rgba(254,240,138,0.34)";
      ctx.beginPath();
      ctx.arc(cx, cy, s * 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const drawQ = (ox, oy, thick, color) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = thick;
        ctx.beginPath();
        ctx.moveTo(cx + ox - s * 0.44, cy + oy - s * 0.34);
        ctx.lineTo(cx + ox - s * 0.24, cy + oy - s * 0.64);
        ctx.lineTo(cx + ox + s * 0.26, cy + oy - s * 0.64);
        ctx.lineTo(cx + ox + s * 0.46, cy + oy - s * 0.34);
        ctx.lineTo(cx + ox + s * 0.34, cy + oy - s * 0.04);
        ctx.lineTo(cx + ox + s * 0, cy + oy + s * 0.1);
        ctx.lineTo(cx + ox + s * 0, cy + oy + s * 0.32);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy + s * 0.62, Math.max(1.2, thick * 0.58), 0, Math.PI * 2);
        ctx.fill();
      };
      const mainThick = Math.max(1.8, s * 0.34);
      drawQ(0, s * 0.06, mainThick * 1.68, "#1e1b4b");
      drawQ(0, 0, mainThick, "#fde047");
      drawQ(-s * 0.05, -s * 0.05, mainThick * 0.42, "#ffffff");
    }
    ctx.restore();
  }

  // src/tangamangaArch.ts
  function hexToCss(hex, alpha = 1) {
    const r = hex >> 16 & 255;
    const g = hex >> 8 & 255;
    const b = hex & 255;
    return alpha >= 0.999 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
  }
  function buildTangamangaArchGeometry(m7, track, phase, lastCountdownStep, sx, sy) {
    const emptyResult = {
      drawn: false,
      avgDepth: 9999,
      signX: 0,
      signY: 0,
      signSpanW: 0,
      signPlaqueH: 0
    };
    const sf = track.points[track.startIndex];
    if (!sf) return { polys: [], lamps: [], result: emptyResult };
    const hw = track.roadHalfWidth;
    const pRoadL = m7.project(sf.x - sf.nx * (hw + 22), sf.y - sf.ny * (hw + 22), 0);
    const pRoadR = m7.project(sf.x + sf.nx * (hw + 22), sf.y + sf.ny * (hw + 22), 0);
    const pCenter = m7.project(sf.x, sf.y, 0);
    if (!pRoadL.visible && !pRoadR.visible && !pCenter.visible) {
      return { polys: [], lamps: [], result: emptyResult };
    }
    const avgDepth = (pRoadL.depth + pRoadR.depth) * 0.5;
    if (pRoadL.depth <= 24 || pRoadR.depth <= 24 || avgDepth > 1950) {
      return { polys: [], lamps: [], result: emptyResult };
    }
    const proj = (lat, along, z) => {
      const wx = sf.x + sf.nx * lat + sf.tx * along;
      const wy = sf.y + sf.ny * lat + sf.ty * along;
      const p = m7.project(wx, wy, z);
      if (p.depth <= 18) return null;
      return {
        visible: p.visible,
        screenX: p.screenX * sx,
        screenY: p.screenY * sy,
        scale: p.scale,
        depth: p.depth
      };
    };
    const polys = [];
    const lamps = [];
    const pushQuad = (lat0, lat1, along0, along1, z0, z1, fill, alpha = 1, stroke, strokeWidth = 1) => {
      const a = proj(lat0, along0, z0);
      const b = proj(lat1, along1, z0);
      const c = proj(lat1, along1, z1);
      const d = proj(lat0, along0, z1);
      if (!a || !b || !c || !d) return false;
      polys.push({
        points: [
          { x: a.screenX, y: a.screenY },
          { x: b.screenX, y: b.screenY },
          { x: c.screenX, y: c.screenY },
          { x: d.screenX, y: d.screenY }
        ],
        fill,
        alpha,
        stroke,
        strokeWidth
      });
      return true;
    };
    const pFront = m7.project(sf.x - sf.tx * 12, sf.y - sf.ty * 12, 0);
    const pBack = m7.project(sf.x + sf.tx * 12, sf.y + sf.ty * 12, 0);
    const faceSign = pFront.depth <= pBack.depth ? -1 : 1;
    const nearAlong = faceSign * 9;
    const farAlong = -faceSign * 9;
    const innerPillarIn = hw + 14;
    const innerPillarOut = hw + 34;
    const gateIn = hw + 34;
    const gateOut = hw + 96;
    const outerPillarIn = hw + 96;
    const outerPillarOut = hw + 116;
    const wingOuter = hw + 132;
    const pillarTopZ = 142;
    const gateTopZ = 66;
    const beamBotZ = 72;
    const beamTopZ = 90;
    const canopyTopZ = 104;
    const addSlattedPillar = (side, latIn, latOut, topZ) => {
      const l0 = side * latIn;
      const l1 = side * latOut;
      const minL = Math.min(l0, l1);
      const maxL = Math.max(l0, l1);
      const innerEdgeLat = side * latIn;
      pushQuad(innerEdgeLat, innerEdgeLat, farAlong, nearAlong, 0, topZ, 1976635);
      pushQuad(innerEdgeLat, innerEdgeLat, farAlong * 0.72, nearAlong * 0.72, 6, topZ - 4, 14251782);
      pushQuad(minL, maxL, nearAlong, nearAlong, 0, topZ, 988970);
      const trimW = (maxL - minL) * 0.16;
      pushQuad(minL, minL + trimW, nearAlong, nearAlong, 0, topZ, 3359061);
      pushQuad(maxL - trimW, maxL, nearAlong, nearAlong, 0, topZ, 4674921);
      pushQuad(minL + trimW, maxL - trimW, nearAlong, nearAlong, 4, topZ - 3, 16096779);
      pushQuad(minL + trimW, minL + trimW + (maxL - minL) * 0.22, nearAlong, nearAlong, 4, topZ - 3, 16638023, 0.55);
      const slatCount = 11;
      for (let s = 1; s < slatCount; s++) {
        const zMid = s / slatCount * (topZ - 8) + 4;
        pushQuad(minL + trimW * 0.9, maxL - trimW * 0.9, nearAlong, nearAlong, zMid - 1.6, zMid + 1.6, 4528643, 0.92);
      }
      pushQuad(minL - 2, maxL + 2, nearAlong, nearAlong, 0, 12, 13358561);
      pushQuad(minL - 2, maxL + 2, nearAlong, nearAlong, 0, 4, 6583435);
    };
    const addGatehouse = (side) => {
      const l0 = side * gateIn;
      const l1 = side * gateOut;
      const minL = Math.min(l0, l1);
      const maxL = Math.max(l0, l1);
      const span = maxL - minL;
      pushQuad(minL, maxL, nearAlong, nearAlong, 0, gateTopZ, 1976635);
      pushQuad(minL, maxL, nearAlong, nearAlong, 0, 14, 14078929);
      pushQuad(minL, maxL, nearAlong, nearAlong, 12, 15, 6583435);
      const bayPad = span * 0.1;
      const midL = (minL + maxL) * 0.5;
      const mulHalf = span * 0.04;
      const bays = [
        [minL + bayPad, midL - mulHalf],
        [midL + mulHalf, maxL - bayPad]
      ];
      for (const [b0, b1] of bays) {
        pushQuad(b0, b1, nearAlong, nearAlong, 16, gateTopZ - 6, 3718648, 0.95);
        pushQuad(b0, b1, nearAlong, nearAlong, 38, gateTopZ - 8, 12248829, 0.72);
        pushQuad(b0, b1, nearAlong, nearAlong, 36, 39, 988970);
      }
      pushQuad(minL - 2, maxL + 2, nearAlong, nearAlong, gateTopZ - 4, gateTopZ + 4, 3359061);
    };
    for (const side of [-1, 1]) {
      addGatehouse(side);
      addSlattedPillar(side, outerPillarIn, outerPillarOut, pillarTopZ * 0.92);
      addSlattedPillar(side, innerPillarIn, innerPillarOut, pillarTopZ);
    }
    pushQuad(-wingOuter, wingOuter, farAlong, nearAlong, beamBotZ, beamBotZ, 725280, 0.96);
    pushQuad(-wingOuter, wingOuter, nearAlong, nearAlong, beamBotZ, beamTopZ, 1976635);
    pushQuad(-wingOuter, wingOuter, nearAlong, nearAlong, beamTopZ - 3.5, beamTopZ, 6583435);
    pushQuad(-wingOuter, wingOuter, nearAlong, nearAlong, beamBotZ, beamBotZ + 2.8, 988970);
    const addCanopyFins = (side) => {
      const finCount = 5;
      const startLat = side * (hw + 16);
      const endLat = side * (wingOuter - 4);
      for (let f = 0; f < finCount; f++) {
        const t0 = f / finCount;
        const t1 = (f + 0.68) / finCount;
        const latA = phaser_global_shim_default.Math.Linear(startLat, endLat, t0);
        const latB = phaser_global_shim_default.Math.Linear(startLat, endLat, t1);
        const latTop = latB + side * 7;
        const p0 = proj(latA, nearAlong, beamTopZ);
        const p1 = proj(latB, nearAlong, beamTopZ);
        const p2 = proj(latTop, nearAlong, canopyTopZ);
        const p3 = proj(latA + side * 7, nearAlong, canopyTopZ);
        if (p0 && p1 && p2 && p3) {
          polys.push({
            points: [
              { x: p0.screenX, y: p0.screenY },
              { x: p1.screenX, y: p1.screenY },
              { x: p2.screenX, y: p2.screenY },
              { x: p3.screenX, y: p3.screenY }
            ],
            fill: 16498468,
            stroke: 7877903,
            strokeWidth: 1.2
          });
        }
      }
    };
    addCanopyFins(-1);
    addCanopyFins(1);
    const signHalfW = hw * 0.86;
    const signBotZ = beamBotZ + 1;
    const signTopZ = beamTopZ + 14;
    pushQuad(-signHalfW, signHalfW, nearAlong, nearAlong, signBotZ, signTopZ, 988970, 0.98, 16436245, 2.2);
    pushQuad(-signHalfW + 4, signHalfW - 4, nearAlong, nearAlong, signBotZ + 1.5, signBotZ + 4, 1409085, 0.95);
    pushQuad(-signHalfW + 4, signHalfW - 4, nearAlong, nearAlong, signTopZ - 3.5, signTopZ - 1.5, 16436245, 0.95);
    const pPodL = proj(-26, nearAlong, beamBotZ);
    const pPodR = proj(26, nearAlong, beamBotZ);
    const pPodBotL = proj(-26, nearAlong, beamBotZ - 11);
    const pPodBotR = proj(26, nearAlong, beamBotZ - 11);
    if (pPodL && pPodR && pPodBotL && pPodBotR) {
      polys.push({
        points: [
          { x: pPodL.screenX, y: pPodL.screenY },
          { x: pPodR.screenX, y: pPodR.screenY },
          { x: pPodBotR.screenX, y: pPodBotR.screenY },
          { x: pPodBotL.screenX, y: pPodBotL.screenY }
        ],
        fill: 988970,
        stroke: 4674921,
        strokeWidth: 1.2
      });
      const podH = Math.max(4, Math.abs(pPodBotL.screenY - pPodL.screenY));
      const lampR = Math.max(1.8, podH * 0.28);
      for (let l = 0; l < 3; l++) {
        const t = (l + 1) / 4;
        const lx = phaser_global_shim_default.Math.Linear(pPodL.screenX, pPodR.screenX, t);
        const ly = phaser_global_shim_default.Math.Linear((pPodL.screenY + pPodBotL.screenY) * 0.5, (pPodR.screenY + pPodBotR.screenY) * 0.5, t);
        let lampCol = 3359061;
        if (phase === "playing") {
          lampCol = 4906624;
        } else if (phase === "countdown") {
          const litCount = 4 - lastCountdownStep;
          if (l < litCount) lampCol = l === 2 ? 16436245 : 15680580;
        }
        lamps.push({ x: lx, y: ly, r: lampR, color: lampCol });
      }
    }
    const pSignL = proj(-signHalfW, nearAlong, (signBotZ + signTopZ) * 0.5);
    const pSignR = proj(signHalfW, nearAlong, (signBotZ + signTopZ) * 0.5);
    const pSignTop = proj(0, nearAlong, signTopZ);
    const pSignBot = proj(0, nearAlong, signBotZ);
    let signX = 0;
    let signY = 0;
    let signSpanW = 0;
    let signPlaqueH = 0;
    if (pSignL && pSignR && pSignTop && pSignBot) {
      signX = (pSignL.screenX + pSignR.screenX) * 0.5;
      signY = (pSignL.screenY + pSignR.screenY) * 0.5;
      signSpanW = Math.hypot(pSignR.screenX - pSignL.screenX, pSignR.screenY - pSignL.screenY);
      signPlaqueH = Math.abs(pSignBot.screenY - pSignTop.screenY);
    }
    return {
      polys,
      lamps,
      result: {
        drawn: true,
        avgDepth,
        signX,
        signY,
        signSpanW,
        signPlaqueH
      }
    };
  }
  function drawTangamangaArchPhaser(gfx, signText, m7, track, phase, lastCountdownStep, depthOrderFn) {
    const { polys, lamps, result } = buildTangamangaArchGeometry(
      m7,
      track,
      phase,
      lastCountdownStep,
      1,
      1
    );
    if (!result.drawn) return false;
    const order = depthOrderFn(result.avgDepth);
    gfx.setDepth(order);
    for (const poly of polys) {
      gfx.fillStyle(poly.fill, poly.alpha ?? 1);
      gfx.beginPath();
      for (let i = 0; i < poly.points.length; i++) {
        const pt = poly.points[i];
        if (i === 0) gfx.moveTo(pt.x, pt.y);
        else gfx.lineTo(pt.x, pt.y);
      }
      gfx.closePath();
      gfx.fillPath();
      if (poly.stroke !== void 0) {
        gfx.lineStyle(poly.strokeWidth ?? 1.2, poly.stroke, 1);
        gfx.strokePath();
      }
    }
    for (const lamp of lamps) {
      gfx.fillStyle(lamp.color, 1);
      gfx.fillCircle(lamp.x, lamp.y, lamp.r);
    }
    if (result.signSpanW > 54) {
      if (signText.text !== "TANGAMANGA") {
        signText.setText("TANGAMANGA");
      }
      const fontPx = Math.max(8, Math.min(28, Math.round(Math.min(result.signSpanW / 9.2, result.signPlaqueH * 0.72))));
      signText.setFontSize(`${fontPx}px`).setColor("#fde047").setPosition(result.signX, result.signY).setDepth(order + 1).setVisible(true);
    }
    return true;
  }
  function buildTangamangaArchSplitItem(m7, track, phase, lastCountdownStep, sx, sy) {
    const { polys, lamps, result } = buildTangamangaArchGeometry(
      m7,
      track,
      phase,
      lastCountdownStep,
      sx,
      sy
    );
    if (!result.drawn) return null;
    return {
      depth: result.avgDepth,
      draw: (c) => {
        for (const poly of polys) {
          c.fillStyle = hexToCss(poly.fill, poly.alpha ?? 1);
          c.beginPath();
          for (let i = 0; i < poly.points.length; i++) {
            const pt = poly.points[i];
            if (i === 0) c.moveTo(pt.x, pt.y);
            else c.lineTo(pt.x, pt.y);
          }
          c.closePath();
          c.fill();
          if (poly.stroke !== void 0) {
            c.strokeStyle = hexToCss(poly.stroke, 1);
            c.lineWidth = poly.strokeWidth ?? 1.2;
            c.stroke();
          }
        }
        for (const lamp of lamps) {
          c.fillStyle = hexToCss(lamp.color, 1);
          c.beginPath();
          c.arc(lamp.x, lamp.y, lamp.r, 0, Math.PI * 2);
          c.fill();
        }
        if (result.signSpanW > 46) {
          const fontPx = Math.max(7, Math.min(20, Math.round(Math.min(result.signSpanW / 9.2, result.signPlaqueH * 0.72))));
          c.save();
          c.font = `700 ${fontPx}px Silkscreen, monospace`;
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.lineWidth = Math.max(2, fontPx * 0.18);
          c.strokeStyle = "#0f172a";
          c.strokeText("TANGAMANGA", result.signX, result.signY);
          c.fillStyle = "#fde047";
          c.fillText("TANGAMANGA", result.signX, result.signY);
          c.restore();
        }
      }
    };
  }

  // src/tiendaWalls.ts
  var TIENDA_WALL_OFFSET_EXTRA = 24;
  var TIENDA_WALL_HEIGHT = 136;
  var NEAR_Z = 14;
  var MAX_WALL_DEPTH = 1950;
  var WALL_TILE_WORLD_LEN = TIENDA_WALL_HEIGHT * 4;
  function buildTiendaWallSegments(track) {
    if (track.theme !== "tienda_constanzo" || track.points.length < 4) return [];
    const pts = track.points;
    const n = pts.length;
    const wallOffset = track.roadHalfWidth + CURB_WIDTH + TIENDA_WALL_OFFSET_EXTRA;
    const minClearance = track.roadHalfWidth + CURB_WIDTH + 16;
    const segments = [];
    for (const side of [-1, 1]) {
      const ring = new Array(n);
      for (let i = 0; i < n; i++) {
        const p = pts[i];
        ring[i] = {
          x: p.x + p.nx * side * wallOffset,
          y: p.y + p.ny * side * wallOffset
        };
      }
      for (let pass = 0; pass < 3; pass++) {
        const nextRing = new Array(n);
        for (let i = 0; i < n; i++) {
          const prev = ring[(i - 1 + n) % n];
          const curr = ring[i];
          const next = ring[(i + 1) % n];
          let sx = prev.x * 0.24 + curr.x * 0.52 + next.x * 0.24;
          let sy = prev.y * 0.24 + curr.y * 0.52 + next.y * 0.24;
          const p = pts[i];
          const dx = sx - p.x;
          const dy = sy - p.y;
          const lat = dx * p.nx * side + dy * p.ny * side;
          if (lat < minClearance) {
            const push = minClearance - lat;
            sx += p.nx * side * push;
            sy += p.ny * side * push;
          }
          nextRing[i] = { x: sx, y: sy };
        }
        for (let i = 0; i < n; i++) {
          ring[i] = nextRing[i];
        }
      }
      let accumS = side === 1 ? WALL_TILE_WORLD_LEN * 0.45 : 0;
      for (let i = 0; i < n; i++) {
        const a = ring[i];
        const b = ring[(i + 1) % n];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (len < 3) continue;
        let nx = -dy / len;
        let ny = dx / len;
        const midP = pts[i];
        const toRoadX = midP.x - (a.x + b.x) * 0.5;
        const toRoadY = midP.y - (a.y + b.y) * 0.5;
        if (nx * toRoadX + ny * toRoadY < 0) {
          nx = -nx;
          ny = -ny;
        }
        const u0 = accumS / WALL_TILE_WORLD_LEN;
        accumS += len;
        const u1 = accumS / WALL_TILE_WORLD_LEN;
        segments.push({
          x0: a.x,
          y0: a.y,
          x1: b.x,
          y1: b.y,
          u0,
          u1,
          nx,
          ny,
          side
        });
      }
    }
    return segments;
  }
  function drawStoreCeiling(ctx, w, horizonY, camAngle) {
    const ceilH = Math.max(2, Math.ceil(horizonY) + 2);
    const grad = ctx.createLinearGradient(0, 0, 0, ceilH);
    grad.addColorStop(0, "#d8be98");
    grad.addColorStop(0.55, "#ead4b2");
    grad.addColorStop(1, "#f3e2c4");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, ceilH);
    ctx.fillStyle = "#c4a478";
    ctx.fillRect(0, ceilH - 3, w, 3);
    const normAngle = (camAngle % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const scrollPx = normAngle / (Math.PI * 2) * w * 3;
    const beamSpacing = Math.max(64, w * 0.22);
    const firstIdx = Math.floor(scrollPx / beamSpacing) - 1;
    const count = Math.ceil(w / beamSpacing) + 3;
    for (let i = 0; i < count; i++) {
      const idx = firstIdx + i;
      const bx = idx * beamSpacing - scrollPx;
      const topX = bx;
      const botX = w * 0.5 + (bx - w * 0.5) * 0.42;
      ctx.strokeStyle = "#6f4222";
      ctx.lineWidth = Math.max(3, w * 0.013);
      ctx.beginPath();
      ctx.moveTo(topX, 0);
      ctx.lineTo(botX, ceilH);
      ctx.stroke();
      ctx.strokeStyle = "#925b33";
      ctx.lineWidth = Math.max(1.2, w * 4e-3);
      ctx.beginPath();
      ctx.moveTo(topX - 1, 0);
      ctx.lineTo(botX - 1, ceilH);
      ctx.stroke();
      const lampX = bx + beamSpacing * 0.5;
      if (lampX < -40 || lampX > w + 40) continue;
      const isNearRow = (idx % 2 + 2) % 2 === 0;
      const cordLen = isNearRow ? ceilH * 0.34 : ceilH * 0.48;
      const domeW = isNearRow ? Math.max(18, w * 0.056) : Math.max(12, w * 0.036);
      const domeH = domeW * 0.42;
      const glowR = domeW * 1.45;
      const glow = ctx.createRadialGradient(lampX, cordLen + domeH, 1, lampX, cordLen + domeH, glowR);
      glow.addColorStop(0, "rgba(255, 244, 196, 0.55)");
      glow.addColorStop(0.5, "rgba(253, 224, 138, 0.18)");
      glow.addColorStop(1, "rgba(253, 224, 138, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(lampX - glowR, cordLen, glowR * 2, glowR * 1.4);
      ctx.fillStyle = "#292524";
      ctx.fillRect(lampX - 2.5, 0, 5, 3);
      ctx.fillRect(lampX - 1, 0, 2, cordLen);
      ctx.fillStyle = "#1c1917";
      ctx.beginPath();
      ctx.moveTo(lampX - domeW * 0.22, cordLen);
      ctx.lineTo(lampX + domeW * 0.22, cordLen);
      ctx.lineTo(lampX + domeW * 0.5, cordLen + domeH);
      ctx.lineTo(lampX - domeW * 0.5, cordLen + domeH);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#57534e";
      ctx.fillRect(lampX - domeW * 0.18, cordLen + 2, domeW * 0.14, Math.max(2, domeH * 0.5));
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(lampX - domeW * 0.42, cordLen + domeH - 1.5, domeW * 0.84, Math.max(2, domeH * 0.22));
      ctx.fillStyle = "#fffbeb";
      ctx.fillRect(lampX - domeW * 0.2, cordLen + domeH - 1, domeW * 0.4, Math.max(1.5, domeH * 0.18));
    }
  }
  function createTiendaWallScratch(numCols) {
    return {
      numCols,
      colDepth: new Float32Array(numCols),
      colU: new Float32Array(numCols),
      colTopY: new Float32Array(numCols),
      colBotY: new Float32Array(numCols),
      colShade: new Float32Array(numCols)
    };
  }
  function renderTiendaWallsToContext(ctx, cam, segments, wallImg, scratch, destX, destY, destW, destH) {
    const numCols = scratch.numCols;
    const colDepth = scratch.colDepth;
    const colU = scratch.colU;
    const colTopY = scratch.colTopY;
    const colBotY = scratch.colBotY;
    const colShade = scratch.colShade;
    for (let c = 0; c < numCols; c++) {
      colDepth[c] = Infinity;
    }
    const sxScale = destW / Math.max(1, cam.viewW);
    const syScale = destH / Math.max(1, cam.viewH);
    const bufHorizonY = (cam.horizonY - cam.viewY) * syScale;
    const halfCols = numCols * 0.5;
    const focalCols = cam.focalScreen * (numCols / Math.max(1, cam.viewW));
    const focalY = cam.focalScreen * syScale;
    const camZ = cam.camZ;
    const topRelZ = camZ - TIENDA_WALL_HEIGHT;
    ctx.save();
    ctx.translate(destX, destY);
    drawStoreCeiling(ctx, destW, bufHorizonY, cam.camAngle);
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const rx0 = seg.x0 - cam.camX;
      const ry0 = seg.y0 - cam.camY;
      const rx1 = seg.x1 - cam.camX;
      const ry1 = seg.y1 - cam.camY;
      let d0 = rx0 * cam.cosA + ry0 * cam.sinA;
      let d1 = rx1 * cam.cosA + ry1 * cam.sinA;
      if (d0 <= NEAR_Z && d1 <= NEAR_Z) continue;
      if (d0 > MAX_WALL_DEPTH && d1 > MAX_WALL_DEPTH) continue;
      let l0 = rx0 * cam.rightX + ry0 * cam.rightY;
      let l1 = rx1 * cam.rightX + ry1 * cam.rightY;
      let u0 = seg.u0;
      let u1 = seg.u1;
      if (d0 < NEAR_Z) {
        const t = (NEAR_Z - d0) / (d1 - d0);
        d0 = NEAR_Z;
        l0 = l0 + (l1 - l0) * t;
        u0 = u0 + (u1 - u0) * t;
      } else if (d1 < NEAR_Z) {
        const t = (NEAR_Z - d1) / (d0 - d1);
        d1 = NEAR_Z;
        l1 = l1 + (l0 - l1) * t;
        u1 = u1 + (u0 - u1) * t;
      }
      let px0 = halfCols + l0 * focalCols / d0;
      let px1 = halfCols + l1 * focalCols / d1;
      if (px0 > px1) {
        const tmpP = px0;
        px0 = px1;
        px1 = tmpP;
        const tmpD = d0;
        d0 = d1;
        d1 = tmpD;
        const tmpU = u0;
        u0 = u1;
        u1 = tmpU;
      }
      if (px1 < 0 || px0 >= numCols) continue;
      const span = px1 - px0;
      if (span < 0.25) continue;
      const cStart = Math.max(0, Math.floor(px0));
      const cEnd = Math.min(numCols - 1, Math.ceil(px1));
      const invD0 = 1 / d0;
      const invD1 = 1 / d1;
      const uOverD0 = u0 * invD0;
      const uOverD1 = u1 * invD1;
      const shade = 0.86 + 0.14 * Math.abs(seg.nx * 0.65 + seg.ny * 0.76);
      for (let c = cStart; c <= cEnd; c++) {
        let t = (c + 0.5 - px0) / span;
        if (t < 0) t = 0;
        else if (t > 1) t = 1;
        const invD = invD0 + (invD1 - invD0) * t;
        const depth = 1 / invD;
        if (depth > MAX_WALL_DEPTH || depth >= colDepth[c]) continue;
        colDepth[c] = depth;
        colU[c] = (uOverD0 + (uOverD1 - uOverD0) * t) * depth;
        colTopY[c] = bufHorizonY + topRelZ * focalY * invD;
        colBotY[c] = bufHorizonY + camZ * focalY * invD;
        colShade[c] = shade;
      }
    }
    const stripW = destW / numCols;
    const texW = wallImg ? wallImg.width || 2048 : 0;
    const texH = wallImg ? wallImg.height || 512 : 0;
    for (let c = 0; c < numCols; c++) {
      const depth = colDepth[c];
      if (depth >= MAX_WALL_DEPTH) continue;
      const x = c * stripW;
      const topY = colTopY[c];
      const botY = colBotY[c];
      const h = botY - topY;
      if (h <= 0.5) continue;
      if (wallImg && texW > 0 && texH > 0) {
        let u = colU[c] % 1;
        if (u < 0) u += 1;
        const srcX = Math.min(texW - 2, Math.floor(u * texW));
        ctx.drawImage(wallImg, srcX, 0, 2, texH, x, topY, stripW + 0.65, h);
      } else {
        ctx.fillStyle = "#ecd8b6";
        ctx.fillRect(x, topY, stripW + 0.65, h * 0.62);
        ctx.fillStyle = "#7c4724";
        ctx.fillRect(x, topY + h * 0.62, stripW + 0.65, h * 0.38);
      }
      const trimH = Math.max(1.2, Math.min(4, h * 0.025));
      ctx.fillStyle = "rgba(54, 26, 10, 0.55)";
      ctx.fillRect(x, topY, stripW + 0.65, trimH);
      ctx.fillRect(x, botY - trimH, stripW + 0.65, trimH + 0.8);
      const distFog = depth > 620 ? Math.min(0.36, (depth - 620) / (MAX_WALL_DEPTH - 620) * 0.36) : 0;
      const shadeDark = 1 - colShade[c];
      if (shadeDark > 0.02) {
        ctx.fillStyle = `rgba(48, 22, 8, ${shadeDark.toFixed(3)})`;
        ctx.fillRect(x, topY, stripW + 0.65, h);
      }
      if (distFog > 0.01) {
        ctx.fillStyle = `rgba(238, 218, 186, ${distFog.toFixed(3)})`;
        ctx.fillRect(x, topY, stripW + 0.65, h);
      }
    }
    ctx.restore();
  }
  var TIENDA_WALLS_TEX_KEY = "tienda_walls_layer_tex";
  var BUF_W2 = 480;
  var BUF_H2 = 270;
  var NUM_COLS = 240;
  var TiendaWallLayer = class {
    constructor(scene) {
      __publicField(this, "scene");
      __publicField(this, "canvasTex");
      __publicField(this, "ctx");
      __publicField(this, "image");
      __publicField(this, "segments", []);
      __publicField(this, "scratch", createTiendaWallScratch(NUM_COLS));
      __publicField(this, "viewX", 0);
      __publicField(this, "viewY", 0);
      __publicField(this, "viewW", 1280);
      __publicField(this, "viewH", 720);
      __publicField(this, "active", false);
      this.scene = scene;
      if (scene.textures.exists(TIENDA_WALLS_TEX_KEY)) {
        scene.textures.remove(TIENDA_WALLS_TEX_KEY);
      }
      this.canvasTex = scene.textures.createCanvas(TIENDA_WALLS_TEX_KEY, BUF_W2, BUF_H2);
      this.ctx = this.canvasTex.getContext();
      this.ctx.imageSmoothingEnabled = false;
      this.image = scene.add.image(0, 0, TIENDA_WALLS_TEX_KEY).setOrigin(0, 0).setDepth(3).setVisible(false);
      this.setViewport(0, 0, scene.scale.width, scene.scale.height);
    }
    rebuildForTrack(track) {
      this.segments = buildTiendaWallSegments(track);
      this.active = this.segments.length > 0;
      if (!this.active) {
        this.image.setVisible(false);
      }
    }
    setViewport(x, y, width, height) {
      this.viewX = Math.round(x);
      this.viewY = Math.round(y);
      this.viewW = Math.max(1, Math.round(width));
      this.viewH = Math.max(1, Math.round(height));
      this.image.setPosition(this.viewX, this.viewY).setDisplaySize(this.viewW, this.viewH);
    }
    setVisible(visible) {
      this.image.setVisible(visible && this.active);
    }
    render(cam) {
      if (!this.active) {
        this.image.setVisible(false);
        return;
      }
      this.image.setVisible(true);
      this.ctx.clearRect(0, 0, BUF_W2, BUF_H2);
      let wallImg = null;
      if (this.scene.textures.exists("tienda_constanzo_wall_strip")) {
        wallImg = this.scene.textures.get("tienda_constanzo_wall_strip").getSourceImage();
      }
      renderTiendaWallsToContext(
        this.ctx,
        cam,
        this.segments,
        wallImg,
        this.scratch,
        0,
        0,
        BUF_W2,
        BUF_H2
      );
      this.canvasTex.refresh();
    }
    /**
     * Returns true if a 3D world point at `(screenX, depth)` is occluded behind a closer store wall.
     */
    isOccluded(screenX, depth, tolerance = 24) {
      if (!this.active) return false;
      const norm = (screenX - this.viewX) / Math.max(1, this.viewW);
      const col = Math.floor(norm * NUM_COLS);
      if (col < 0 || col >= NUM_COLS) return false;
      return depth > this.scratch.colDepth[col] + tolerance;
    }
    destroy() {
      this.image.destroy();
    }
  };

  // src/slpWalls.ts
  var SLP_WALL_TEXTURE_LIST = [
    { key: "slp_wall_seg1_left", path: "assets/backgrounds/slp_wall_seg1_left.png" },
    { key: "slp_wall_seg1_right", path: "assets/backgrounds/slp_wall_seg1_right.png" },
    { key: "slp_wall_seg2_left", path: "assets/backgrounds/slp_wall_seg2_left.png" },
    { key: "slp_wall_seg2_right", path: "assets/backgrounds/slp_wall_seg2_right.png" },
    { key: "slp_wall_seg3_left", path: "assets/backgrounds/slp_wall_seg3_left.png" },
    { key: "slp_wall_seg4_left", path: "assets/backgrounds/slp_wall_seg4_left.png" },
    { key: "slp_wall_seg4_right", path: "assets/backgrounds/slp_wall_seg4_right.png" },
    { key: "slp_wall_seg5_left", path: "assets/backgrounds/slp_wall_seg5_left.png" },
    { key: "slp_wall_seg5_right", path: "assets/backgrounds/slp_wall_seg5_right.png" },
    { key: "slp_wall_seg6_right", path: "assets/backgrounds/slp_wall_seg6_right.png" },
    { key: "slp_wall_seg7_left", path: "assets/backgrounds/slp_wall_seg7_left.png" },
    { key: "slp_wall_seg7_right", path: "assets/backgrounds/slp_wall_seg7_right.png" },
    { key: "slp_wall_seg8_left", path: "assets/backgrounds/slp_wall_seg8_left.png" },
    { key: "slp_wall_seg8_right", path: "assets/backgrounds/slp_wall_seg8_right.png" },
    { key: "slp_wall_seg9_left", path: "assets/backgrounds/slp_wall_seg9_left.png" },
    { key: "slp_wall_seg9_right", path: "assets/backgrounds/slp_wall_seg9_right.png" }
  ];
  var SLP_WALL_OFFSET_EXTRA = 54;
  var SLP_WALL_HEIGHT = 160;
  var NEAR_Z2 = 14;
  var MAX_WALL_DEPTH2 = 2150;
  var WALL_TILE_WORLD_LEN2 = SLP_WALL_HEIGHT * 4;
  function pickSlpWallTexture(frac, side) {
    if (frac < 0.135 || frac >= 0.945) {
      return side === -1 ? "slp_wall_seg1_left" : "slp_wall_seg1_right";
    }
    if (frac < 0.215) {
      return side === -1 ? "slp_wall_seg2_left" : "slp_wall_seg2_right";
    }
    if (frac < 0.325) {
      return side === -1 ? "slp_wall_seg3_left" : "slp_wall_seg2_right";
    }
    if (frac < 0.435) {
      return side === -1 ? "slp_wall_seg4_left" : "slp_wall_seg4_right";
    }
    if (frac < 0.525) {
      return side === -1 ? "slp_wall_seg5_left" : "slp_wall_seg5_right";
    }
    if (frac < 0.64) {
      return side === -1 ? "slp_wall_seg4_left" : "slp_wall_seg6_right";
    }
    if (frac < 0.745) {
      return side === -1 ? "slp_wall_seg7_left" : "slp_wall_seg7_right";
    }
    if (frac < 0.85) {
      return side === -1 ? "slp_wall_seg8_left" : "slp_wall_seg8_right";
    }
    return side === -1 ? "slp_wall_seg9_left" : "slp_wall_seg9_right";
  }
  function buildSlpWallSegments(track) {
    if (track.theme !== "urban_slp" || track.points.length < 4) return [];
    const pts = track.points;
    const n = pts.length;
    const wallOffset = track.roadHalfWidth + CURB_WIDTH + SLP_WALL_OFFSET_EXTRA;
    const minClearance = track.roadHalfWidth + CURB_WIDTH + 42;
    const segments = [];
    for (const side of [-1, 1]) {
      const ring = new Array(n);
      for (let i = 0; i < n; i++) {
        const p = pts[i];
        ring[i] = {
          x: p.x + p.nx * side * wallOffset,
          y: p.y + p.ny * side * wallOffset
        };
      }
      for (let pass = 0; pass < 3; pass++) {
        const nextRing = new Array(n);
        for (let i = 0; i < n; i++) {
          const prev = ring[(i - 1 + n) % n];
          const curr = ring[i];
          const next = ring[(i + 1) % n];
          let sx = prev.x * 0.24 + curr.x * 0.52 + next.x * 0.24;
          let sy = prev.y * 0.24 + curr.y * 0.52 + next.y * 0.24;
          const p = pts[i];
          const dx = sx - p.x;
          const dy = sy - p.y;
          const lat = dx * p.nx * side + dy * p.ny * side;
          if (lat < minClearance) {
            const push = minClearance - lat;
            sx += p.nx * side * push;
            sy += p.ny * side * push;
          }
          nextRing[i] = { x: sx, y: sy };
        }
        for (let i = 0; i < n; i++) {
          ring[i] = nextRing[i];
        }
      }
      let accumS = 0;
      let prevTex = null;
      const gridBackOffset = 10;
      for (let step = 0; step < n; step++) {
        const i = (track.startIndex - gridBackOffset + step + n) % n;
        const a = ring[i];
        const b = ring[(i + 1) % n];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (len < 3) continue;
        let nx = -dy / len;
        let ny = dx / len;
        const midP = pts[i];
        const toRoadX = midP.x - (a.x + b.x) * 0.5;
        const toRoadY = midP.y - (a.y + b.y) * 0.5;
        if (nx * toRoadX + ny * toRoadY < 0) {
          nx = -nx;
          ny = -ny;
        }
        const relFromStart = (i - track.startIndex + n) % n;
        const frac = relFromStart / n;
        const texKey = pickSlpWallTexture(frac, side);
        if (texKey !== prevTex) {
          accumS = 0;
          prevTex = texKey;
        }
        const tileLen = texKey === "slp_wall_seg1_left" ? 1180 : WALL_TILE_WORLD_LEN2;
        const u0 = accumS / tileLen;
        accumS += len;
        const u1 = accumS / tileLen;
        segments.push({
          x0: a.x,
          y0: a.y,
          x1: b.x,
          y1: b.y,
          u0,
          u1,
          nx,
          ny,
          side,
          texKey,
          height: SLP_WALL_HEIGHT
        });
      }
    }
    return segments;
  }
  function createSlpWallScratch(numCols) {
    return {
      numCols,
      colDepth: new Float32Array(numCols),
      colU: new Float32Array(numCols),
      colTopY: new Float32Array(numCols),
      colBotY: new Float32Array(numCols),
      colTexIdx: new Int16Array(numCols)
    };
  }
  var TEX_KEY_TO_INDEX = {
    slp_wall_seg1_left: 0,
    slp_wall_seg1_right: 1,
    slp_wall_seg2_left: 2,
    slp_wall_seg2_right: 3,
    slp_wall_seg3_left: 4,
    slp_wall_seg4_left: 5,
    slp_wall_seg4_right: 6,
    slp_wall_seg5_left: 7,
    slp_wall_seg5_right: 8,
    slp_wall_seg6_right: 9,
    slp_wall_seg7_left: 10,
    slp_wall_seg7_right: 11,
    slp_wall_seg8_left: 12,
    slp_wall_seg8_right: 13,
    slp_wall_seg9_left: 14,
    slp_wall_seg9_right: 15
  };
  var INDEX_TO_TEX_KEY = [
    "slp_wall_seg1_left",
    "slp_wall_seg1_right",
    "slp_wall_seg2_left",
    "slp_wall_seg2_right",
    "slp_wall_seg3_left",
    "slp_wall_seg4_left",
    "slp_wall_seg4_right",
    "slp_wall_seg5_left",
    "slp_wall_seg5_right",
    "slp_wall_seg6_right",
    "slp_wall_seg7_left",
    "slp_wall_seg7_right",
    "slp_wall_seg8_left",
    "slp_wall_seg8_right",
    "slp_wall_seg9_left",
    "slp_wall_seg9_right"
  ];
  function renderSlpWallsToContext(ctx, cam, segments, resolveTexture, scratch, destX, destY, destW, destH) {
    const numCols = scratch.numCols;
    const colDepth = scratch.colDepth;
    const colU = scratch.colU;
    const colTopY = scratch.colTopY;
    const colBotY = scratch.colBotY;
    const colTexIdx = scratch.colTexIdx;
    for (let c = 0; c < numCols; c++) {
      colDepth[c] = Infinity;
      colTexIdx[c] = -1;
    }
    const syScale = destH / Math.max(1, cam.viewH);
    const bufHorizonY = (cam.horizonY - cam.viewY) * syScale;
    const halfCols = numCols * 0.5;
    const focalCols = cam.focalScreen * (numCols / Math.max(1, cam.viewW));
    const focalY = cam.focalScreen * syScale;
    const camZ = cam.camZ;
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const rx0 = seg.x0 - cam.camX;
      const ry0 = seg.y0 - cam.camY;
      const rx1 = seg.x1 - cam.camX;
      const ry1 = seg.y1 - cam.camY;
      let d0 = rx0 * cam.cosA + ry0 * cam.sinA;
      let d1 = rx1 * cam.cosA + ry1 * cam.sinA;
      if (d0 <= NEAR_Z2 && d1 <= NEAR_Z2) continue;
      if (d0 > MAX_WALL_DEPTH2 && d1 > MAX_WALL_DEPTH2) continue;
      let l0 = rx0 * cam.rightX + ry0 * cam.rightY;
      let l1 = rx1 * cam.rightX + ry1 * cam.rightY;
      let u0 = seg.u0;
      let u1 = seg.u1;
      if (d0 < NEAR_Z2) {
        const t = (NEAR_Z2 - d0) / (d1 - d0);
        d0 = NEAR_Z2;
        l0 = l0 + (l1 - l0) * t;
        u0 = u0 + (u1 - u0) * t;
      } else if (d1 < NEAR_Z2) {
        const t = (NEAR_Z2 - d1) / (d0 - d1);
        d1 = NEAR_Z2;
        l1 = l1 + (l0 - l1) * t;
        u1 = u1 + (u0 - u1) * t;
      }
      let px0 = halfCols + l0 * focalCols / d0;
      let px1 = halfCols + l1 * focalCols / d1;
      if (px0 > px1) {
        const tmpP = px0;
        px0 = px1;
        px1 = tmpP;
        const tmpD = d0;
        d0 = d1;
        d1 = tmpD;
        const tmpU = u0;
        u0 = u1;
        u1 = tmpU;
      }
      if (px1 < 0 || px0 >= numCols) continue;
      const span = px1 - px0;
      if (span < 0.25) continue;
      const cStart = Math.max(0, Math.floor(px0));
      const cEnd = Math.min(numCols - 1, Math.ceil(px1));
      const invD0 = 1 / d0;
      const invD1 = 1 / d1;
      const uOverD0 = u0 * invD0;
      const uOverD1 = u1 * invD1;
      const topRelZ = camZ - seg.height;
      const texIdx = TEX_KEY_TO_INDEX[seg.texKey];
      for (let c = cStart; c <= cEnd; c++) {
        let t = (c + 0.5 - px0) / span;
        if (t < 0) t = 0;
        else if (t > 1) t = 1;
        const invD = invD0 + (invD1 - invD0) * t;
        const depth = 1 / invD;
        if (depth > MAX_WALL_DEPTH2 || depth >= colDepth[c]) continue;
        colDepth[c] = depth;
        colU[c] = (uOverD0 + (uOverD1 - uOverD0) * t) * depth;
        colTopY[c] = bufHorizonY + topRelZ * focalY * invD;
        colBotY[c] = bufHorizonY + camZ * focalY * invD;
        colTexIdx[c] = texIdx;
      }
    }
    const texCache = INDEX_TO_TEX_KEY.map(
      (k) => resolveTexture(k)
    );
    ctx.save();
    ctx.translate(destX, destY);
    const stripW = destW / numCols;
    for (let c = 0; c < numCols; c++) {
      const depth = colDepth[c];
      const texIdx = colTexIdx[c];
      if (depth >= MAX_WALL_DEPTH2 || texIdx < 0) continue;
      const x = c * stripW;
      const topY = colTopY[c];
      const botY = colBotY[c];
      const h = botY - topY;
      if (h <= 0.5) continue;
      const wallImg = texCache[texIdx];
      const texW = wallImg ? wallImg.width || 2048 : 0;
      const texH = wallImg ? wallImg.height || 512 : 0;
      const alpha = depth > 1750 ? Math.max(0, 1 - (depth - 1750) / (MAX_WALL_DEPTH2 - 1750)) : 1;
      if (alpha < 0.02) continue;
      if (alpha < 0.99) {
        ctx.globalAlpha = alpha;
      } else if (ctx.globalAlpha !== 1) {
        ctx.globalAlpha = 1;
      }
      if (wallImg && texW > 0 && texH > 0) {
        let u = texIdx === 0 ? Math.max(0, Math.min(0.998, colU[c])) : colU[c] % 1;
        if (u < 0) u += 1;
        if (texIdx === 1) {
          u = 1 - u;
        }
        const srcX = Math.min(texW - 2, Math.floor(u * texW));
        ctx.drawImage(wallImg, srcX, 0, 2, texH, x, topY, stripW + 0.65, h);
      } else {
        ctx.fillStyle = "#e7d5b8";
        ctx.fillRect(x, topY + h * 0.22, stripW + 0.65, h * 0.78);
      }
      const baseShadowH = Math.max(1.2, Math.min(3.5, h * 0.022));
      ctx.fillStyle = "rgba(28, 25, 23, 0.48)";
      ctx.fillRect(x, botY - baseShadowH, stripW + 0.65, baseShadowH + 0.8);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  var SLP_WALLS_TEX_KEY = "slp_walls_layer_tex";
  var BUF_W3 = 480;
  var BUF_H3 = 270;
  var NUM_COLS2 = 240;
  var SlpWallLayer = class {
    constructor(scene) {
      __publicField(this, "scene");
      __publicField(this, "canvasTex");
      __publicField(this, "ctx");
      __publicField(this, "image");
      __publicField(this, "segments", []);
      __publicField(this, "scratch", createSlpWallScratch(NUM_COLS2));
      __publicField(this, "viewX", 0);
      __publicField(this, "viewY", 0);
      __publicField(this, "viewW", 1280);
      __publicField(this, "viewH", 720);
      __publicField(this, "active", false);
      this.scene = scene;
      if (scene.textures.exists(SLP_WALLS_TEX_KEY)) {
        scene.textures.remove(SLP_WALLS_TEX_KEY);
      }
      this.canvasTex = scene.textures.createCanvas(SLP_WALLS_TEX_KEY, BUF_W3, BUF_H3);
      this.ctx = this.canvasTex.getContext();
      this.ctx.imageSmoothingEnabled = false;
      this.image = scene.add.image(0, 0, SLP_WALLS_TEX_KEY).setOrigin(0, 0).setDepth(3).setVisible(false);
      this.setViewport(0, 0, scene.scale.width, scene.scale.height);
    }
    rebuildForTrack(track) {
      this.segments = buildSlpWallSegments(track);
      this.active = this.segments.length > 0;
      if (!this.active) {
        this.image.setVisible(false);
      }
    }
    setViewport(x, y, width, height) {
      this.viewX = Math.round(x);
      this.viewY = Math.round(y);
      this.viewW = Math.max(1, Math.round(width));
      this.viewH = Math.max(1, Math.round(height));
      this.image.setPosition(this.viewX, this.viewY).setDisplaySize(this.viewW, this.viewH);
    }
    setVisible(visible) {
      this.image.setVisible(visible && this.active);
    }
    render(cam) {
      if (!this.active) {
        this.image.setVisible(false);
        return;
      }
      this.image.setVisible(true);
      this.ctx.clearRect(0, 0, BUF_W3, BUF_H3);
      renderSlpWallsToContext(
        this.ctx,
        cam,
        this.segments,
        (key) => {
          if (!this.scene.textures.exists(key)) return null;
          return this.scene.textures.get(key).getSourceImage();
        },
        this.scratch,
        0,
        0,
        BUF_W3,
        BUF_H3
      );
      this.canvasTex.refresh();
    }
    /**
     * Returns true if a 3D world point at `(screenX, depth)` is occluded behind a closer street wall.
     */
    isOccluded(screenX, depth, tolerance = 24) {
      if (!this.active) return false;
      const norm = (screenX - this.viewX) / Math.max(1, this.viewW);
      const col = Math.floor(norm * NUM_COLS2);
      if (col < 0 || col >= NUM_COLS2) return false;
      return depth > this.scratch.colDepth[col] + tolerance;
    }
    destroy() {
      this.image.destroy();
    }
  };

  // src/cosmicSetpieces.ts
  function drawBoostPadsPhaser(gfx, m7, pads, elapsedClock) {
    const phase = elapsedClock * 3.2 % 1;
    for (const pad of pads) {
      const pMid = m7.project(pad.x, pad.y, 1);
      if (!pMid.visible || pMid.depth <= 24 || pMid.depth > 1650) continue;
      const hl = pad.halfLen;
      const hw = pad.halfWidth * 0.84;
      const lineW = Math.max(2, Math.min(8, pMid.scale * 3.6));
      const colors = pad.mega ? [16723603, 16347926, 16638023] : [2282478, 4906624, 16638023];
      for (let c = 0; c < 3; c++) {
        const t = (c / 3 + phase) % 1;
        const tailA = -hl * 0.82 + t * (hl * 1.45);
        const tipA = tailA + hl * 0.34;
        const pL = m7.project(pad.x + pad.tx * tailA - pad.nx * hw, pad.y + pad.ty * tailA - pad.ny * hw, 1.5);
        const pT = m7.project(pad.x + pad.tx * tipA, pad.y + pad.ty * tipA, 1.5);
        const pR = m7.project(pad.x + pad.tx * tailA + pad.nx * hw, pad.y + pad.ty * tailA + pad.ny * hw, 1.5);
        if (pL.depth <= 18 || pT.depth <= 18 || pR.depth <= 18) continue;
        gfx.lineStyle(lineW * 1.35, colors[c], 0.92);
        gfx.beginPath();
        gfx.moveTo(pL.screenX, pL.screenY);
        gfx.lineTo(pT.screenX, pT.screenY);
        gfx.lineTo(pR.screenX, pR.screenY);
        gfx.strokePath();
        gfx.lineStyle(Math.max(1.2, lineW * 0.5), 16777215, 0.9);
        gfx.beginPath();
        gfx.moveTo(pL.screenX, pL.screenY);
        gfx.lineTo(pT.screenX, pT.screenY);
        gfx.lineTo(pR.screenX, pR.screenY);
        gfx.strokePath();
      }
    }
  }
  function drawBoostPadCanvas(ctx, m7, pad, elapsedClock, sx, sy) {
    const phase = elapsedClock * 3.2 % 1;
    const pMid = m7.project(pad.x, pad.y, 1);
    if (!pMid.visible || pMid.depth <= 24 || pMid.depth > 1650) return;
    const hl = pad.halfLen;
    const hw = pad.halfWidth * 0.84;
    const lineW = Math.max(1.5, Math.min(7, pMid.scale * 3.4 * sx));
    const colors = pad.mega ? ["#ff2e93", "#f97316", "#fde047"] : ["#22d3ee", "#4ade80", "#fde047"];
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "miter";
    for (let c = 0; c < 3; c++) {
      const t = (c / 3 + phase) % 1;
      const tailA = -hl * 0.82 + t * (hl * 1.45);
      const tipA = tailA + hl * 0.34;
      const pL = m7.project(pad.x + pad.tx * tailA - pad.nx * hw, pad.y + pad.ty * tailA - pad.ny * hw, 1.5);
      const pT = m7.project(pad.x + pad.tx * tipA, pad.y + pad.ty * tipA, 1.5);
      const pR = m7.project(pad.x + pad.tx * tailA + pad.nx * hw, pad.y + pad.ty * tailA + pad.ny * hw, 1.5);
      if (pL.depth <= 18 || pT.depth <= 18 || pR.depth <= 18) continue;
      ctx.strokeStyle = colors[c];
      ctx.lineWidth = lineW * 1.3;
      ctx.beginPath();
      ctx.moveTo(pL.screenX * sx, pL.screenY * sy);
      ctx.lineTo(pT.screenX * sx, pT.screenY * sy);
      ctx.lineTo(pR.screenX * sx, pR.screenY * sy);
      ctx.stroke();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(1, lineW * 0.45);
      ctx.stroke();
    }
    ctx.restore();
  }
  function evaluateCosmicHazards(track, elapsedClock) {
    const out = [];
    for (const spec of track.cosmicHazards) {
      const pt = track.points[spec.trackIndex];
      if (!pt) continue;
      if (spec.kind === "orbit_star") {
        const lat = spec.baseLat + Math.sin(elapsedClock * spec.speed + spec.phase) * spec.ampLat;
        const bob = Math.sin(elapsedClock * 4.5 + spec.phase) * 3.5;
        out.push({
          spec,
          x: pt.x + pt.nx * lat,
          y: pt.y + pt.ny * lat,
          z: spec.heightZ + bob,
          radius: spec.radius,
          activeSide: 0,
          switching: false,
          trackX: pt.x,
          trackY: pt.y,
          nx: pt.nx,
          ny: pt.ny,
          halfWidth: pt.halfWidth
        });
      } else if (spec.kind === "energy_gate") {
        const cycle = (elapsedClock * spec.speed + spec.phase) % (Math.PI * 2);
        const wave = Math.sin(cycle);
        const switching = Math.abs(wave) < 0.22;
        const activeSide = switching ? 0 : wave >= 0 ? 1 : -1;
        const centerLat = activeSide * (pt.halfWidth * 0.5);
        out.push({
          spec,
          x: pt.x + pt.nx * centerLat,
          y: pt.y + pt.ny * centerLat,
          z: spec.heightZ,
          radius: spec.radius,
          activeSide,
          switching,
          trackX: pt.x,
          trackY: pt.y,
          nx: pt.nx,
          ny: pt.ny,
          halfWidth: pt.halfWidth
        });
      } else {
        const bob = Math.sin(elapsedClock * 3 + spec.phase) * 2.5;
        out.push({
          spec,
          x: pt.x + pt.nx * spec.baseLat,
          y: pt.y + pt.ny * spec.baseLat,
          z: spec.heightZ + bob,
          radius: spec.radius,
          activeSide: 0,
          switching: false,
          trackX: pt.x,
          trackY: pt.y,
          nx: pt.nx,
          ny: pt.ny,
          halfWidth: pt.halfWidth
        });
      }
    }
    return out;
  }
  function drawJumpRampsPhaser(gfx, m7, ramps, elapsedClock) {
    const pulse = 0.72 + 0.28 * Math.sin(elapsedClock * 8.5);
    for (const r of ramps) {
      const pMid = m7.project(r.x, r.y, 6);
      if (!pMid.visible || pMid.depth <= 26 || pMid.depth > 2100) continue;
      const topZ = r.isMega ? 24 : 16;
      const hl = r.halfLen;
      const hw = r.halfWidth;
      const bL = m7.project(r.x - r.tx * hl - r.nx * hw, r.y - r.ty * hl - r.ny * hw, 0);
      const bR = m7.project(r.x - r.tx * hl + r.nx * hw, r.y - r.ty * hl + r.ny * hw, 0);
      const tL = m7.project(r.x + r.tx * hl - r.nx * hw, r.y + r.ty * hl - r.ny * hw, topZ);
      const tR = m7.project(r.x + r.tx * hl + r.nx * hw, r.y + r.ty * hl + r.ny * hw, topZ);
      const gL = m7.project(r.x + r.tx * hl - r.nx * hw, r.y + r.ty * hl - r.ny * hw, 0);
      const gR = m7.project(r.x + r.tx * hl + r.nx * hw, r.y + r.ty * hl + r.ny * hw, 0);
      if (bL.depth <= 16 || bR.depth <= 16 || tL.depth <= 16 || tR.depth <= 16) continue;
      gfx.fillStyle(r.isMega ? 15485081 : 3718648, 0.34 * pulse);
      gfx.beginPath();
      gfx.moveTo(bL.screenX, bL.screenY);
      gfx.lineTo(bR.screenX, bR.screenY);
      gfx.lineTo(tR.screenX, tR.screenY);
      gfx.lineTo(tL.screenX, tL.screenY);
      gfx.closePath();
      gfx.fillPath();
      const railW = Math.max(2, Math.min(8, pMid.scale * 3.8));
      gfx.lineStyle(railW, 16638023, 0.95);
      gfx.beginPath();
      gfx.moveTo(bL.screenX, bL.screenY);
      gfx.lineTo(tL.screenX, tL.screenY);
      gfx.lineTo(gL.screenX, gL.screenY);
      gfx.moveTo(bR.screenX, bR.screenY);
      gfx.lineTo(tR.screenX, tR.screenY);
      gfx.lineTo(gR.screenX, gR.screenY);
      gfx.strokePath();
      gfx.lineStyle(Math.max(2.5, railW * 1.15), 2282478, 0.98);
      gfx.beginPath();
      gfx.moveTo(tL.screenX, tL.screenY);
      gfx.lineTo(tR.screenX, tR.screenY);
      gfx.strokePath();
      const frac = 0.25 + elapsedClock * 1.8 % 0.65;
      const cBaseX = r.x + r.tx * (-hl + hl * 2 * frac);
      const cBaseY = r.y + r.ty * (-hl + hl * 2 * frac);
      const cTipX = r.x + r.tx * (-hl + hl * 2 * Math.min(1, frac + 0.22));
      const cTipY = r.y + r.ty * (-hl + hl * 2 * Math.min(1, frac + 0.22));
      const pCL = m7.project(cBaseX - r.nx * (hw * 0.62), cBaseY - r.ny * (hw * 0.62), topZ * frac + 2);
      const pCR = m7.project(cBaseX + r.nx * (hw * 0.62), cBaseY + r.ny * (hw * 0.62), topZ * frac + 2);
      const pCT = m7.project(cTipX, cTipY, topZ * Math.min(1, frac + 0.22) + 2);
      if (pCL.depth > 16 && pCR.depth > 16 && pCT.depth > 16) {
        gfx.lineStyle(Math.max(2, railW * 0.95), 16777215, 0.92);
        gfx.beginPath();
        gfx.moveTo(pCL.screenX, pCL.screenY);
        gfx.lineTo(pCT.screenX, pCT.screenY);
        gfx.lineTo(pCR.screenX, pCR.screenY);
        gfx.strokePath();
      }
    }
  }
  function drawJumpRampCanvas(ctx, m7, r, elapsedClock, sx, sy) {
    const pulse = 0.72 + 0.28 * Math.sin(elapsedClock * 8.5);
    const topZ = r.isMega ? 24 : 16;
    const hl = r.halfLen;
    const hw = r.halfWidth;
    const bL = m7.project(r.x - r.tx * hl - r.nx * hw, r.y - r.ty * hl - r.ny * hw, 0);
    const bR = m7.project(r.x - r.tx * hl + r.nx * hw, r.y - r.ty * hl + r.ny * hw, 0);
    const tL = m7.project(r.x + r.tx * hl - r.nx * hw, r.y + r.ty * hl - r.ny * hw, topZ);
    const tR = m7.project(r.x + r.tx * hl + r.nx * hw, r.y + r.ty * hl + r.ny * hw, topZ);
    const gL = m7.project(r.x + r.tx * hl - r.nx * hw, r.y + r.ty * hl - r.ny * hw, 0);
    const gR = m7.project(r.x + r.tx * hl + r.nx * hw, r.y + r.ty * hl + r.ny * hw, 0);
    if (bL.depth <= 16 || bR.depth <= 16 || tL.depth <= 16 || tR.depth <= 16) return;
    ctx.save();
    ctx.fillStyle = r.isMega ? `rgba(236, 72, 153, ${(0.34 * pulse).toFixed(2)})` : `rgba(56, 189, 248, ${(0.34 * pulse).toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(bL.screenX * sx, bL.screenY * sy);
    ctx.lineTo(bR.screenX * sx, bR.screenY * sy);
    ctx.lineTo(tR.screenX * sx, tR.screenY * sy);
    ctx.lineTo(tL.screenX * sx, tL.screenY * sy);
    ctx.closePath();
    ctx.fill();
    const railW = Math.max(1.5, Math.min(7, (bL.scale + bR.scale) * 0.5 * 3.5 * sx));
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = railW;
    ctx.beginPath();
    ctx.moveTo(bL.screenX * sx, bL.screenY * sy);
    ctx.lineTo(tL.screenX * sx, tL.screenY * sy);
    ctx.lineTo(gL.screenX * sx, gL.screenY * sy);
    ctx.moveTo(bR.screenX * sx, bR.screenY * sy);
    ctx.lineTo(tR.screenX * sx, tR.screenY * sy);
    ctx.lineTo(gR.screenX * sx, gR.screenY * sy);
    ctx.stroke();
    ctx.strokeStyle = "#22d3ee";
    ctx.lineWidth = Math.max(2, railW * 1.15);
    ctx.beginPath();
    ctx.moveTo(tL.screenX * sx, tL.screenY * sy);
    ctx.lineTo(tR.screenX * sx, tR.screenY * sy);
    ctx.stroke();
    ctx.restore();
  }
  function drawCosmicHazardsPhaser(gfx, m7, hazards, elapsedClock) {
    for (const h of hazards) {
      if (h.spec.kind === "orbit_star") {
        const pG = m7.project(h.x, h.y, 0);
        const p = m7.project(h.x, h.y, h.z);
        if (!p.visible || p.depth <= 22 || p.depth > 1850) continue;
        const rad = Math.max(5, Math.min(54, p.scale * 19));
        if (pG.visible) {
          gfx.fillStyle(725536, 0.42);
          gfx.fillEllipse(pG.screenX, pG.screenY, rad * 1.6, rad * 0.48);
        }
        gfx.fillStyle(16723603, 0.28);
        gfx.fillCircle(p.screenX, p.screenY, rad * 1.32);
        gfx.lineStyle(Math.max(1.5, rad * 0.14), 3718648, 0.9);
        gfx.strokeCircle(p.screenX, p.screenY, rad * 1.08);
        const rot = elapsedClock * 5.2 + h.spec.phase;
        gfx.fillStyle(16638023, 0.98);
        gfx.beginPath();
        for (let i = 0; i < 10; i++) {
          const ang = rot + i * Math.PI / 5;
          const rr = i % 2 === 0 ? rad : rad * 0.44;
          const sx = p.screenX + Math.cos(ang) * rr;
          const sy = p.screenY + Math.sin(ang) * rr;
          if (i === 0) gfx.moveTo(sx, sy);
          else gfx.lineTo(sx, sy);
        }
        gfx.closePath();
        gfx.fillPath();
        gfx.fillStyle(16777215, 0.95);
        gfx.fillCircle(p.screenX, p.screenY, rad * 0.34);
      } else if (h.spec.kind === "energy_gate") {
        const hw = h.halfWidth;
        const pC = m7.project(h.trackX, h.trackY, 18);
        if (!pC.visible || pC.depth <= 24 || pC.depth > 1900) continue;
        const pylonOffsets = [-hw - 8, 0, hw + 8];
        const pylonTops = [];
        for (const off of pylonOffsets) {
          const px = h.trackX + h.nx * off;
          const py = h.trackY + h.ny * off;
          const pB = m7.project(px, py, 0);
          const pT = m7.project(px, py, 46);
          const ok = pB.depth > 18 && pT.depth > 18;
          pylonTops.push({ x: pT.screenX, y: pT.screenY, scale: pB.scale, ok });
          if (ok) {
            const pw = Math.max(2.5, Math.min(12, pB.scale * 4.8));
            gfx.fillStyle(988970, 0.95);
            gfx.fillRect(pB.screenX - pw * 0.6, pT.screenY, pw * 1.2, Math.max(3, pB.screenY - pT.screenY));
            gfx.fillStyle(off === 0 ? 16436245 : 3718648, 0.95);
            gfx.fillRect(pB.screenX - pw * 0.3, pT.screenY, pw * 0.6, Math.max(3, pB.screenY - pT.screenY));
            gfx.fillStyle(16777215, 0.95);
            gfx.fillCircle(pT.screenX, pT.screenY, pw * 0.75);
          }
        }
        const beamSide = h.activeSide;
        const drawHalfBeam = (side, active) => {
          const x0 = h.trackX + h.nx * (side < 0 ? -hw - 4 : 4);
          const y0 = h.trackY + h.ny * (side < 0 ? -hw - 4 : 4);
          const x1 = h.trackX + h.nx * (side < 0 ? -4 : hw + 4);
          const y1 = h.trackY + h.ny * (side < 0 ? -4 : hw + 4);
          const zs = [10, 22, 34];
          const flicker = Math.sin(elapsedClock * 34) > 0;
          const beamW = Math.max(2, Math.min(10, pC.scale * 4.2));
          for (const wz of zs) {
            const pa = m7.project(x0, y0, wz);
            const pb = m7.project(x1, y1, wz);
            if (pa.depth <= 18 || pb.depth <= 18) continue;
            if (active) {
              gfx.lineStyle(beamW * 2.1, 16723603, 0.42);
              gfx.beginPath();
              gfx.moveTo(pa.screenX, pa.screenY);
              gfx.lineTo(pb.screenX, pb.screenY);
              gfx.strokePath();
              gfx.lineStyle(beamW * 0.9, 16777215, 0.95);
              gfx.beginPath();
              gfx.moveTo(pa.screenX, pa.screenY);
              gfx.lineTo(pb.screenX, pb.screenY);
              gfx.strokePath();
            } else if (h.switching && flicker) {
              gfx.lineStyle(beamW * 0.8, 16638023, 0.45);
              gfx.beginPath();
              gfx.moveTo(pa.screenX, pa.screenY);
              gfx.lineTo(pb.screenX, pb.screenY);
              gfx.strokePath();
            }
          }
        };
        drawHalfBeam(-1, beamSide === -1);
        drawHalfBeam(1, beamSide === 1);
      } else if (h.spec.kind === "meteor_crystal") {
        const pG = m7.project(h.x, h.y, 0);
        if (!pG.visible || pG.depth <= 22 || pG.depth > 1800) continue;
        const pulse = 0.8 + 0.2 * Math.sin(elapsedClock * 7 + h.spec.phase);
        const rx = Math.max(6, Math.min(62, pG.scale * 24 * pulse));
        const ry = rx * 0.34;
        gfx.lineStyle(Math.max(1.5, rx * 0.12), 16723603, 0.88);
        gfx.strokeEllipse(pG.screenX, pG.screenY, rx * 2, ry * 2);
        gfx.fillStyle(12616956, 0.24);
        gfx.fillEllipse(pG.screenX, pG.screenY, rx * 1.7, ry * 1.7);
      }
    }
  }
  function drawCosmicHazardCanvas(ctx, m7, h, elapsedClock, sx, sy, crystalImg) {
    if (h.spec.kind === "orbit_star") {
      const pG = m7.project(h.x, h.y, 0);
      const p = m7.project(h.x, h.y, h.z);
      if (!p.visible || p.depth <= 22 || p.depth > 1850) return;
      const rad = Math.max(4, Math.min(48, p.scale * 18 * Math.min(sx, sy)));
      ctx.save();
      if (pG.visible) {
        ctx.fillStyle = "rgba(11, 18, 32, 0.42)";
        ctx.beginPath();
        ctx.ellipse(pG.screenX * sx, pG.screenY * sy, rad * 0.85, rad * 0.26, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const cx = p.screenX * sx;
      const cy = p.screenY * sy;
      ctx.fillStyle = "rgba(255, 46, 147, 0.3)";
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = Math.max(1.2, rad * 0.14);
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 1.06, 0, Math.PI * 2);
      ctx.stroke();
      const rot = elapsedClock * 5.2 + h.spec.phase;
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = rot + i * Math.PI / 5;
        const rr = i % 2 === 0 ? rad : rad * 0.44;
        const x = cx + Math.cos(ang) * rr;
        const y = cy + Math.sin(ang) * rr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (h.spec.kind === "energy_gate") {
      const hw = h.halfWidth;
      const pC = m7.project(h.trackX, h.trackY, 18);
      if (!pC.visible || pC.depth <= 24 || pC.depth > 1900) return;
      ctx.save();
      for (const off of [-hw - 8, 0, hw + 8]) {
        const px = h.trackX + h.nx * off;
        const py = h.trackY + h.ny * off;
        const pB = m7.project(px, py, 0);
        const pT = m7.project(px, py, 46);
        if (pB.depth <= 18 || pT.depth <= 18) continue;
        const pw = Math.max(2, Math.min(10, pB.scale * 4.5 * sx));
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(pB.screenX * sx - pw * 0.6, pT.screenY * sy, pw * 1.2, Math.max(2, (pB.screenY - pT.screenY) * sy));
        ctx.fillStyle = off === 0 ? "#facc15" : "#38bdf8";
        ctx.fillRect(pB.screenX * sx - pw * 0.3, pT.screenY * sy, pw * 0.6, Math.max(2, (pB.screenY - pT.screenY) * sy));
      }
      const drawHalf = (side, active) => {
        const x0 = h.trackX + h.nx * (side < 0 ? -hw - 4 : 4);
        const y0 = h.trackY + h.ny * (side < 0 ? -hw - 4 : 4);
        const x1 = h.trackX + h.nx * (side < 0 ? -4 : hw + 4);
        const y1 = h.trackY + h.ny * (side < 0 ? -4 : hw + 4);
        const beamW = Math.max(1.5, Math.min(9, pC.scale * 3.8 * sx));
        for (const wz of [10, 22, 34]) {
          const pa = m7.project(x0, y0, wz);
          const pb = m7.project(x1, y1, wz);
          if (pa.depth <= 18 || pb.depth <= 18) continue;
          if (active) {
            ctx.strokeStyle = "rgba(255, 46, 147, 0.55)";
            ctx.lineWidth = beamW * 2;
            ctx.beginPath();
            ctx.moveTo(pa.screenX * sx, pa.screenY * sy);
            ctx.lineTo(pb.screenX * sx, pb.screenY * sy);
            ctx.stroke();
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = beamW * 0.8;
            ctx.stroke();
          }
        }
      };
      drawHalf(-1, h.activeSide === -1);
      drawHalf(1, h.activeSide === 1);
      ctx.restore();
    } else if (h.spec.kind === "meteor_crystal") {
      const pG = m7.project(h.x, h.y, 0);
      const p = m7.project(h.x, h.y, h.z);
      if (!p.visible || p.depth <= 22 || p.depth > 1800) return;
      ctx.save();
      if (pG.visible) {
        const rx = Math.max(5, Math.min(54, pG.scale * 22 * sx));
        ctx.strokeStyle = "#ff2e93";
        ctx.lineWidth = Math.max(1.5, rx * 0.12);
        ctx.beginPath();
        ctx.ellipse(pG.screenX * sx, pG.screenY * sy, rx, rx * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (crystalImg) {
        const sc = p.scale * 46 / 256;
        const dw = (crystalImg.width || 256) * sc * sx;
        const dh = (crystalImg.height || 256) * sc * sy;
        ctx.drawImage(crystalImg, p.screenX * sx - dw * 0.5, p.screenY * sy - dh * 0.92, dw, dh);
      }
      ctx.restore();
    }
  }
  function drawSpeedLinesPhaser(gfx, viewW, viewH, intensity, elapsedClock) {
    if (intensity <= 0.02) return;
    const cx = viewW * 0.5;
    const cy = viewH * 0.44;
    const outerR = Math.hypot(viewW, viewH) * 0.58;
    const innerR = Math.min(viewW, viewH) * (0.34 - intensity * 0.06);
    const count = 18;
    const alpha = Math.min(0.62, intensity * 0.58);
    for (let i = 0; i < count; i++) {
      const ang = i / count * Math.PI * 2 + Math.sin(elapsedClock * 24 + i * 1.7) * 0.05;
      const flicker = 0.55 + 0.45 * Math.sin(elapsedClock * 42 + i * 2.9);
      const r0 = innerR + (i * 37 + Math.floor(elapsedClock * 180)) % 60;
      const x0 = cx + Math.cos(ang) * r0;
      const y0 = cy + Math.sin(ang) * r0;
      const x1 = cx + Math.cos(ang) * outerR;
      const y1 = cy + Math.sin(ang) * outerR;
      const col = i % 3 === 0 ? 2282478 : i % 3 === 1 ? 16638023 : 16777215;
      gfx.lineStyle(2 + intensity * 2.2, col, alpha * flicker);
      gfx.beginPath();
      gfx.moveTo(x0, y0);
      gfx.lineTo(x1, y1);
      gfx.strokePath();
    }
  }
  function drawSpeedLinesCanvas(ctx, vx, vy, vw, vh, intensity, elapsedClock) {
    if (intensity <= 0.02) return;
    const cx = vx + vw * 0.5;
    const cy = vy + vh * 0.45;
    const outerR = Math.hypot(vw, vh) * 0.58;
    const innerR = Math.min(vw, vh) * (0.35 - intensity * 0.06);
    const count = 14;
    const alpha = Math.min(0.55, intensity * 0.52);
    ctx.save();
    for (let i = 0; i < count; i++) {
      const ang = i / count * Math.PI * 2 + Math.sin(elapsedClock * 24 + i * 1.7) * 0.05;
      const flicker = 0.55 + 0.45 * Math.sin(elapsedClock * 42 + i * 2.9);
      const r0 = innerR + (i * 29 + Math.floor(elapsedClock * 150)) % 45;
      ctx.strokeStyle = i % 3 === 0 ? `rgba(34, 211, 238, ${(alpha * flicker).toFixed(2)})` : i % 3 === 1 ? `rgba(253, 224, 71, ${(alpha * flicker).toFixed(2)})` : `rgba(255, 255, 255, ${(alpha * flicker).toFixed(2)})`;
      ctx.lineWidth = 1.6 + intensity * 1.8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ctx.lineTo(cx + Math.cos(ang) * outerR, cy + Math.sin(ang) * outerR);
      ctx.stroke();
    }
    ctx.restore();
  }

  // src/panchis.ts
  var PANCHIS_WORLD_SCALE = 76;
  var DETECT_RADIUS_TRACK = 270;
  var DETECT_RADIUS_ITEM = 290;
  var HIT_RADIUS = 64;
  var CHARGE_HIT_RADIUS = 74;
  var CHARGE_DURATION = 2.75;
  var CHARGE_SPEED = 660;
  var ALERT_DURATION = 0.4;
  var FREE_CHASE_DURATION = 4;
  var CHAIN_LUNGE_DURATION = 1.05;
  var COOLDOWN_DURATION = 1.5;
  var STUNNED_DURATION = 3;
  function createTrackPanchis(spawn, idx) {
    return {
      id: `panchis_track_${idx}`,
      isItemDeployed: false,
      ownerGraceTimer: 0,
      lifeTimer: -1,
      anchored: true,
      chargeTimer: 0,
      chargeTrackIndex: spawn.trackIndex,
      chargeSegDist: 0,
      chargeLatOffset: 0,
      chargeBarkTimer: 0,
      chargeDustTimer: 0,
      postX: spawn.postX,
      postY: spawn.postY,
      x: spawn.postX,
      y: spawn.postY,
      z: 0,
      vx: 0,
      vy: 0,
      facingFlip: spawn.side > 0,
      state: "IDLE",
      stateTimer: 0,
      chainMaxLen: spawn.chainMaxLen,
      chainSnapped: false,
      targetKartIndex: -1,
      hopPhase: idx * 1.7,
      barkTextTimer: 0,
      hitCooldowns: /* @__PURE__ */ new Map()
    };
  }
  function createItemPanchis(startX, startY, track, ownerId, seqId) {
    const q = track.query(startX, startY);
    const maxLat = Math.max(16, q.halfWidth - 28);
    const latOffset = Math.max(-maxLat, Math.min(maxLat, q.signedOffset));
    return {
      id: `panchis_item_${seqId}`,
      isItemDeployed: true,
      ownerId,
      ownerGraceTimer: 2.2,
      lifeTimer: -1,
      // persistent chained guard-pug after forward charge
      anchored: false,
      chargeTimer: CHARGE_DURATION,
      chargeTrackIndex: q.index,
      chargeSegDist: 0,
      chargeLatOffset: latOffset,
      chargeBarkTimer: 0.45,
      chargeDustTimer: 0,
      postX: startX,
      postY: startY,
      x: startX,
      y: startY,
      z: 16,
      vx: 0,
      vy: 0,
      facingFlip: false,
      state: "CHARGING",
      stateTimer: CHARGE_DURATION,
      chainMaxLen: Math.min(200, q.halfWidth + 52),
      chainSnapped: false,
      targetKartIndex: -1,
      hopPhase: Math.random() * Math.PI * 2,
      barkTextTimer: 0.9,
      hitCooldowns: /* @__PURE__ */ new Map()
    };
  }
  function updatePanchisEntity(p, dt, elapsedClock, track, karts, playing, cb) {
    p.hopPhase += dt;
    if (p.ownerGraceTimer > 0) p.ownerGraceTimer = Math.max(0, p.ownerGraceTimer - dt);
    if (p.barkTextTimer > 0) p.barkTextTimer = Math.max(0, p.barkTextTimer - dt);
    for (const [kId, t] of p.hitCooldowns.entries()) {
      if (t - dt <= 0) p.hitCooldowns.delete(kId);
      else p.hitCooldowns.set(kId, t - dt);
    }
    if (p.isItemDeployed && p.lifeTimer >= 0) {
      p.lifeTimer -= dt;
      if (p.lifeTimer <= 0) {
        for (let s = 0; s < 8; s++) {
          const ang = Math.PI * 2 * s / 8;
          cb.onSpawnParticle(p.x, p.y, 12, Math.cos(ang) * 75, Math.sin(ang) * 75, 36, 4, 16707722, 0.3);
        }
        return true;
      }
    }
    const findNearestTarget = (maxRadius) => {
      let bestIdx = -1;
      let bestDist = maxRadius;
      for (let i = 0; i < karts.length; i++) {
        const k = karts[i];
        if (k.rescueTimer > 0) continue;
        if (p.ownerId && k.id === p.ownerId && p.ownerGraceTimer > 0) continue;
        if (p.hitCooldowns.has(k.id)) continue;
        const d = Math.hypot(k.x - p.x, k.y - p.y);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      return { index: bestIdx, dist: bestDist };
    };
    if (p.state === "CHARGING") {
      p.chargeTimer -= dt;
      p.stateTimer = Math.max(0, p.chargeTimer);
      const pts = track.points;
      const n = pts.length;
      if (n > 1) {
        let advance = CHARGE_SPEED * dt;
        let idx = (p.chargeTrackIndex % n + n) % n;
        let segDist = p.chargeSegDist + advance;
        let guard = 0;
        while (guard < n) {
          const curr2 = pts[idx];
          const nextIdx = (idx + 1) % n;
          const next2 = pts[nextIdx];
          const segLen2 = Math.hypot(next2.x - curr2.x, next2.y - curr2.y) || 1;
          if (segDist >= segLen2) {
            segDist -= segLen2;
            idx = nextIdx;
            guard++;
          } else {
            break;
          }
        }
        p.chargeTrackIndex = idx;
        p.chargeSegDist = segDist;
        const curr = pts[idx];
        const next = pts[(idx + 1) % n];
        const segLen = Math.hypot(next.x - curr.x, next.y - curr.y) || 1;
        const frac = Math.max(0, Math.min(1, segDist / segLen));
        const cx = curr.x + (next.x - curr.x) * frac;
        const cy = curr.y + (next.y - curr.y) * frac;
        const nx = curr.nx + (next.nx - curr.nx) * frac;
        const ny = curr.ny + (next.ny - curr.ny) * frac;
        const nLen = Math.hypot(nx, ny) || 1;
        const unx = nx / nLen;
        const uny = ny / nLen;
        const tx = curr.tx + (next.tx - curr.tx) * frac;
        const ty = curr.ty + (next.ty - curr.ty) * frac;
        const tLen = Math.hypot(tx, ty) || 1;
        const utx = tx / tLen;
        const uty = ty / tLen;
        let desiredLat = 0;
        let bestAhead = 380;
        for (let i = 0; i < karts.length; i++) {
          const k = karts[i];
          if (k.rescueTimer > 0 || p.ownerId && k.id === p.ownerId || p.hitCooldowns.has(k.id)) continue;
          const dx = k.x - p.x;
          const dy = k.y - p.y;
          const ahead = dx * utx + dy * uty;
          const side = dx * unx + dy * uny;
          if (ahead > -10 && ahead < bestAhead && Math.abs(side) < curr.halfWidth) {
            bestAhead = ahead;
            desiredLat = side + p.chargeLatOffset;
          }
        }
        const maxLat = Math.max(16, curr.halfWidth - 28);
        desiredLat = Math.max(-maxLat, Math.min(maxLat, desiredLat));
        const latDelta = desiredLat - p.chargeLatOffset;
        const latStep = Math.sign(latDelta) * Math.min(Math.abs(latDelta), 195 * dt);
        p.chargeLatOffset = Math.max(-maxLat, Math.min(maxLat, p.chargeLatOffset + latStep));
        const prevX = p.x;
        const prevY = p.y;
        p.x = cx + unx * p.chargeLatOffset;
        p.y = cy + uny * p.chargeLatOffset;
        p.vx = (p.x - prevX) / Math.max(1e-3, dt);
        p.vy = (p.y - prevY) / Math.max(1e-3, dt);
        p.z = Math.abs(Math.sin(elapsedClock * 16 + p.hopPhase)) * 18;
        p.facingFlip = Math.sin(elapsedClock * 11 + p.hopPhase) > 0;
        p.chargeDustTimer -= dt;
        if (p.chargeDustTimer <= 0) {
          p.chargeDustTimer = 0.055;
          for (let d = 0; d < 2; d++) {
            const sideOff = (d === 0 ? -1 : 1) * (14 + Math.random() * 14);
            cb.onSpawnParticle(
              p.x - utx * 20 + unx * sideOff,
              p.y - uty * 20 + uny * sideOff,
              4,
              -utx * (75 + Math.random() * 45) + (Math.random() - 0.5) * 40,
              -uty * (75 + Math.random() * 45) + (Math.random() - 0.5) * 40,
              26 + Math.random() * 24,
              6.8,
              d === 0 ? 14071176 : 16707722,
              0.34
            );
          }
        }
        p.chargeBarkTimer -= dt;
        if (p.chargeBarkTimer <= 0) {
          p.chargeBarkTimer = 0.65;
          p.barkTextTimer = 0.45;
          const nearPlayer = karts.some(
            (k) => k.isPlayer && Math.hypot(k.x - p.x, k.y - p.y) < 820
          );
          cb.onBark(p.x, p.y, nearPlayer);
        }
        if (playing) {
          for (let i = 0; i < karts.length; i++) {
            const k = karts[i];
            if (k.rescueTimer > 0 || k.jumpZ > 26) continue;
            if (p.ownerId && k.id === p.ownerId) continue;
            if (p.hitCooldowns.has(k.id)) continue;
            if (Math.hypot(k.x - p.x, k.y - p.y) < CHARGE_HIT_RADIUS) {
              p.hitCooldowns.set(k.id, 1.8);
              if (k.starTimer > 0) {
                cb.onHitKartInvincible(i, p.x, p.y);
              } else {
                cb.onHitKartNormal(i, p.x, p.y);
                for (let s = 0; s < 8; s++) {
                  const ang = Math.PI * 2 * s / 8;
                  cb.onSpawnParticle(
                    k.x,
                    k.y,
                    16,
                    Math.cos(ang) * (120 + Math.random() * 45),
                    Math.sin(ang) * (120 + Math.random() * 45),
                    56 + Math.random() * 24,
                    6.2,
                    s % 2 === 0 ? 16486972 : 16707722,
                    0.42
                  );
                }
              }
            }
          }
        }
        if (p.chargeTimer <= 0 && !curr.isGap) {
          p.postX = p.x;
          p.postY = p.y;
          p.anchored = true;
          p.chainSnapped = false;
          p.chainMaxLen = Math.min(200, curr.halfWidth + 52);
          p.state = "IDLE";
          p.stateTimer = 0;
          p.z = 0;
          p.vx = 0;
          p.vy = 0;
          p.barkTextTimer = 0.85;
          for (let s = 0; s < 14; s++) {
            const ang = Math.PI * 2 * s / 14;
            cb.onSpawnParticle(
              p.postX,
              p.postY,
              10,
              Math.cos(ang) * (105 + Math.random() * 40),
              Math.sin(ang) * (105 + Math.random() * 40),
              44 + Math.random() * 26,
              6.5,
              s % 3 === 0 ? 16436245 : s % 3 === 1 ? 14071176 : 15680580,
              0.46
            );
          }
          const nearPlayer = karts.some(
            (k) => k.isPlayer && Math.hypot(k.x - p.postX, k.y - p.postY) < 820
          );
          cb.onAnchor?.(p.postX, p.postY, nearPlayer);
        }
      }
      return false;
    }
    if (p.state === "STUNNED") {
      p.stateTimer -= dt;
      p.z = Math.max(0, p.z - 42 * dt);
      if (Math.random() < 0.25) {
        const ang = elapsedClock * 7 + p.hopPhase;
        cb.onSpawnParticle(
          p.x + Math.cos(ang) * 28,
          p.y + Math.sin(ang) * 28,
          38,
          0,
          0,
          14,
          4.6,
          16638023,
          0.24
        );
      }
      if (p.stateTimer <= 0) {
        p.state = "COOLDOWN";
        p.stateTimer = 0.6;
        p.chainSnapped = false;
      }
      return false;
    }
    if (p.state === "IDLE") {
      const homeDist = Math.hypot(p.x - p.postX, p.y - p.postY);
      if (homeDist > 12) {
        const toX = p.postX - p.x;
        const toY = p.postY - p.y;
        const step = Math.min(homeDist, 220 * dt);
        p.x += toX / homeDist * step;
        p.y += toY / homeDist * step;
        p.z = Math.abs(Math.sin(elapsedClock * 9 + p.hopPhase)) * 9;
      } else {
        const pace = Math.sin(elapsedClock * 2.2 + p.hopPhase) * 12;
        p.x = p.postX + pace;
        p.y = p.postY;
        p.z = Math.abs(Math.sin(elapsedClock * 5.2 + p.hopPhase)) * 8;
      }
      if (playing) {
        const detectR = p.isItemDeployed ? DETECT_RADIUS_ITEM : DETECT_RADIUS_TRACK;
        const target = findNearestTarget(detectR);
        if (target.index >= 0) {
          p.state = "ALERT";
          p.stateTimer = ALERT_DURATION;
          p.targetKartIndex = target.index;
          p.barkTextTimer = 0.6;
          const tk = karts[target.index];
          p.facingFlip = tk.x < p.x;
          const nearPlayer = karts.some(
            (k) => k.isPlayer && Math.hypot(k.x - p.x, k.y - p.y) < 700
          );
          cb.onBark(p.x, p.y, nearPlayer);
        }
      }
    } else if (p.state === "ALERT") {
      p.stateTimer -= dt;
      p.z = Math.abs(Math.sin(elapsedClock * 18)) * 12;
      const tk = karts[p.targetKartIndex];
      if (tk) {
        p.facingFlip = tk.x < p.x;
      }
      if (p.stateTimer <= 0) {
        const targetLap = tk ? tk.lap : 1;
        const shouldSnap = targetLap >= 2 || Math.random() < 0.12;
        p.state = "CHASE";
        p.chainSnapped = shouldSnap;
        p.stateTimer = shouldSnap ? FREE_CHASE_DURATION : CHAIN_LUNGE_DURATION;
        if (shouldSnap) {
          cb.onChainSnap(p.x, p.y);
          for (let s = 0; s < 12; s++) {
            const ang = Math.PI * 2 * s / 12;
            const midX = (p.postX + p.x) * 0.5;
            const midY = (p.postY + p.y) * 0.5;
            cb.onSpawnParticle(
              midX,
              midY,
              16,
              Math.cos(ang) * (105 + Math.random() * 55),
              Math.sin(ang) * (105 + Math.random() * 55),
              54 + Math.random() * 30,
              5.6,
              s % 3 === 0 ? 16638023 : s % 3 === 1 ? 9741240 : 15680580,
              0.44
            );
          }
        }
      }
    } else if (p.state === "CHASE") {
      p.stateTimer -= dt;
      let tk = karts[p.targetKartIndex];
      if (p.chainSnapped || !tk || tk.rescueTimer > 0) {
        const nearest = findNearestTarget(560);
        if (nearest.index >= 0) {
          p.targetKartIndex = nearest.index;
          tk = karts[nearest.index];
        }
      }
      const chaseSpeed = p.chainSnapped ? 410 : 375;
      if (tk) {
        const dx = tk.x - p.x;
        const dy = tk.y - p.y;
        const dist = Math.hypot(dx, dy) || 1;
        p.vx = dx / dist * chaseSpeed;
        p.vy = dy / dist * chaseSpeed;
        p.facingFlip = dx < 0;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z = Math.abs(Math.sin(elapsedClock * 13 + p.hopPhase)) * 15;
      if (!p.chainSnapped) {
        const distFromPost = Math.hypot(p.x - p.postX, p.y - p.postY);
        if (distFromPost >= p.chainMaxLen) {
          const nx = (p.x - p.postX) / distFromPost;
          const ny = (p.y - p.postY) / distFromPost;
          p.x = p.postX + nx * p.chainMaxLen;
          p.y = p.postY + ny * p.chainMaxLen;
          p.state = "COOLDOWN";
          p.stateTimer = COOLDOWN_DURATION;
        }
      } else {
        const q = track.query(p.x, p.y);
        const maxLat = q.halfWidth + 42;
        if (q.dist > maxLat && !q.isGap) {
          const pt = track.points[q.index];
          const sgn = Math.sign(q.signedOffset) || 1;
          p.x = pt.x + pt.nx * sgn * maxLat;
          p.y = pt.y + pt.ny * sgn * maxLat;
        }
      }
      if (p.stateTimer <= 0) {
        p.state = "COOLDOWN";
        p.stateTimer = COOLDOWN_DURATION;
      }
    } else if (p.state === "COOLDOWN") {
      p.stateTimer -= dt;
      p.z = Math.abs(Math.sin(elapsedClock * 4.5)) * 3.5;
      if (Math.random() < 0.14) {
        cb.onSpawnParticle(p.x, p.y, 26, (Math.random() - 0.5) * 34, (Math.random() - 0.5) * 34, 26, 3.8, 14870768, 0.24);
      }
      if (p.stateTimer <= 0) {
        const distHome = Math.hypot(p.postX - p.x, p.postY - p.y);
        if (distHome > 18) {
          const step = Math.min(distHome, 290 * dt);
          p.x += (p.postX - p.x) / distHome * step;
          p.y += (p.postY - p.y) / distHome * step;
          p.z = Math.abs(Math.sin(elapsedClock * 10)) * 9;
        } else {
          p.x = p.postX;
          p.y = p.postY;
          p.chainSnapped = false;
          p.state = "IDLE";
        }
      }
    }
    if (playing && (p.state === "IDLE" || p.state === "ALERT" || p.state === "CHASE")) {
      for (let i = 0; i < karts.length; i++) {
        const k = karts[i];
        if (k.rescueTimer > 0 || k.jumpZ > 24) continue;
        if (p.ownerId && k.id === p.ownerId && p.ownerGraceTimer > 0) continue;
        if (p.hitCooldowns.has(k.id)) continue;
        if (Math.hypot(k.x - p.x, k.y - p.y) < HIT_RADIUS) {
          p.hitCooldowns.set(k.id, 2.2);
          const isInvincibleOrTurbo = k.starTimer > 0 || k.boostTimer > 0;
          if (isInvincibleOrTurbo) {
            p.state = "STUNNED";
            p.stateTimer = STUNNED_DURATION;
            p.z = 22;
            cb.onHitKartInvincible(i, p.x, p.y);
          } else {
            cb.onHitKartNormal(i, p.x, p.y);
            p.state = "COOLDOWN";
            p.stateTimer = COOLDOWN_DURATION;
          }
          break;
        }
      }
    }
    return false;
  }
  function drawPanchisChainPhaser(gfx, m7, entities) {
    for (const p of entities) {
      if (!p.anchored) continue;
      const pPostBase = m7.project(p.postX, p.postY, 0);
      const pPostTop = m7.project(p.postX, p.postY, 36);
      if (pPostBase.visible && pPostBase.depth > 20 && pPostBase.depth <= 1950 && pPostTop.depth > 18) {
        const pw = Math.max(4, Math.min(22, pPostBase.scale * 8.5));
        gfx.fillStyle(1976635, 0.96);
        gfx.fillRect(pPostBase.screenX - pw * 0.65, pPostTop.screenY, pw * 1.3, Math.max(5, pPostBase.screenY - pPostTop.screenY));
        gfx.fillStyle(p.isItemDeployed ? 15680580 : 11817737, 0.96);
        gfx.fillRect(pPostBase.screenX - pw * 0.4, pPostTop.screenY, pw * 0.8, Math.max(4, pPostBase.screenY - pPostTop.screenY));
        gfx.fillStyle(16436245, 0.98);
        gfx.fillCircle(pPostTop.screenX, pPostTop.screenY, pw * 0.72);
      }
      if (p.chainSnapped) continue;
      const links = 7;
      for (let l = 1; l <= links; l++) {
        const t = l / (links + 1);
        const lx = p.postX + (p.x - p.postX) * t;
        const ly = p.postY + (p.y - p.postY) * t;
        const sag = Math.sin(t * Math.PI) * 7;
        const lz = Math.max(3, 20 * (1 - t) + (p.z + 24) * t - sag);
        const pr = m7.project(lx, ly, lz);
        if (!pr.visible || pr.depth <= 18 || pr.depth > 1900) continue;
        const r = Math.max(3, Math.min(16, pr.scale * 6));
        gfx.fillStyle(988970, 0.95);
        gfx.fillCircle(pr.screenX, pr.screenY, r * 1.15);
        gfx.fillStyle(l % 2 === 0 ? 9741240 : 6583435, 0.96);
        gfx.fillCircle(pr.screenX, pr.screenY, r * 0.78);
        gfx.fillStyle(16317180, 0.85);
        gfx.fillCircle(pr.screenX - r * 0.25, pr.screenY - r * 0.25, r * 0.28);
      }
    }
  }
  function drawPanchisCanvas(ctx, m7, p, elapsedClock, sx, sy, pugImg) {
    if (p.anchored) {
      const pPostBase = m7.project(p.postX, p.postY, 0);
      const pPostTop = m7.project(p.postX, p.postY, 36);
      if (pPostBase.visible && pPostBase.depth > 20 && pPostBase.depth <= 1900 && pPostTop.depth > 18) {
        const pw = Math.max(3.5, Math.min(18, pPostBase.scale * 7.8 * sx));
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(
          pPostBase.screenX * sx - pw * 0.65,
          pPostTop.screenY * sy,
          pw * 1.3,
          Math.max(4, (pPostBase.screenY - pPostTop.screenY) * sy)
        );
        ctx.fillStyle = p.isItemDeployed ? "#ef4444" : "#b45309";
        ctx.fillRect(
          pPostBase.screenX * sx - pw * 0.4,
          pPostTop.screenY * sy,
          pw * 0.8,
          Math.max(3, (pPostBase.screenY - pPostTop.screenY) * sy)
        );
        ctx.fillStyle = "#facc15";
        ctx.beginPath();
        ctx.arc(pPostTop.screenX * sx, pPostTop.screenY * sy, pw * 0.68, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!p.chainSnapped) {
        const links = 7;
        for (let l = 1; l <= links; l++) {
          const t = l / (links + 1);
          const lx = p.postX + (p.x - p.postX) * t;
          const ly = p.postY + (p.y - p.postY) * t;
          const sag = Math.sin(t * Math.PI) * 7;
          const lz = Math.max(3, 20 * (1 - t) + (p.z + 24) * t - sag);
          const pr = m7.project(lx, ly, lz);
          if (!pr.visible || pr.depth <= 18 || pr.depth > 1900) continue;
          const r = Math.max(2.6, Math.min(14, pr.scale * 5.5 * sx));
          ctx.fillStyle = "#0f172a";
          ctx.beginPath();
          ctx.arc(pr.screenX * sx, pr.screenY * sy, r * 1.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = l % 2 === 0 ? "#94a3b8" : "#64748b";
          ctx.beginPath();
          ctx.arc(pr.screenX * sx, pr.screenY * sy, r * 0.78, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    const pG = m7.project(p.x, p.y, 0);
    const pBody = m7.project(p.x, p.y, p.z);
    if (!pBody.visible || pBody.depth <= 20 || pBody.depth > 1950 || !pugImg) return;
    const sc = pBody.scale * PANCHIS_WORLD_SCALE / 256;
    const isCharging = p.state === "CHARGING";
    const gallopStretch = isCharging ? 1 + Math.sin(elapsedClock * 20 + p.hopPhase) * 0.1 : 1;
    const breath = p.state === "COOLDOWN" ? 1 + Math.sin(elapsedClock * 12) * 0.07 : gallopStretch;
    const dw = (pugImg.width || 256) * sc * (isCharging ? 2 - gallopStretch : 1) * sx;
    const dh = (pugImg.height || 256) * sc * breath * sy;
    const dx = pBody.screenX * sx;
    const dy = pBody.screenY * sy;
    const tilt = isCharging ? Math.sin(elapsedClock * 18 + p.hopPhase) * 0.14 : p.state === "CHASE" ? Math.sin(elapsedClock * 15 + p.hopPhase) * 0.09 : 0;
    ctx.save();
    if (pG.visible) {
      const elevScale = Math.max(0.45, 1 - p.z / 75);
      ctx.fillStyle = `rgba(11, 18, 32, ${(0.44 * elevScale).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(
        pG.screenX * sx,
        pG.screenY * sy - 1,
        Math.max(4, dw * 0.44 * elevScale),
        Math.max(2, dh * 0.14 * elevScale),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    if (p.state === "STUNNED") {
      ctx.globalAlpha = Math.sin(elapsedClock * 24) > 0 ? 0.95 : 0.55;
    }
    ctx.translate(dx, dy);
    if (tilt !== 0) ctx.rotate(tilt);
    if (p.facingFlip) ctx.scale(-1, 1);
    ctx.drawImage(pugImg, -dw * 0.5, -dh * 0.94, dw, dh);
    ctx.restore();
    if (p.state === "ALERT" || p.barkTextTimer > 0 || p.state === "STUNNED" || isCharging) {
      const label = p.state === "STUNNED" ? "★ ATURDIDO ★" : isCharging ? "¡GUAU! ¡A UN LADO!" : "! ¡BARK!";
      const fontPx = Math.max(10, Math.min(22, Math.round(dw * 0.22)));
      ctx.save();
      ctx.font = `bold ${fontPx}px Silkscreen, monospace`;
      ctx.textAlign = "center";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#0f172a";
      ctx.strokeText(label, dx, dy - dh - 4);
      ctx.fillStyle = p.state === "STUNNED" ? "#fde047" : isCharging ? "#fb923c" : "#ff4d6d";
      ctx.fillText(label, dx, dy - dh - 4);
      ctx.restore();
    }
  }

  // src/splitRenderer.ts
  var SPLIT_TEX_KEY = "split_billboard_overlay";
  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }
  function angleDiff(target, current) {
    return wrapAngle(target - current);
  }
  var SplitBillboardRenderer = class {
    constructor(scene) {
      __publicField(this, "scene");
      __publicField(this, "canvasTex");
      __publicField(this, "ctx");
      __publicField(this, "overlayImage");
      __publicField(this, "texW", 960);
      __publicField(this, "texH", 540);
      __publicField(this, "screenW", 1280);
      __publicField(this, "screenH", 720);
      __publicField(this, "imgCache", /* @__PURE__ */ new Map());
      __publicField(this, "tiendaWallScratch", createTiendaWallScratch(200));
      __publicField(this, "slpWallScratch", createSlpWallScratch(200));
      this.scene = scene;
      if (scene.textures.exists(SPLIT_TEX_KEY)) {
        scene.textures.remove(SPLIT_TEX_KEY);
      }
      this.canvasTex = scene.textures.createCanvas(SPLIT_TEX_KEY, this.texW, this.texH);
      this.ctx = this.canvasTex.getContext();
      this.ctx.imageSmoothingEnabled = false;
      this.overlayImage = scene.add.image(0, 0, SPLIT_TEX_KEY).setOrigin(0, 0).setDepth(5e3).setVisible(false);
      this.resize(scene.scale.width, scene.scale.height);
    }
    setVisible(visible) {
      this.overlayImage.setVisible(visible);
    }
    resize(width, height) {
      this.screenW = Math.max(320, Math.round(width));
      this.screenH = Math.max(240, Math.round(height));
      const scale = Math.min(1, 960 / this.screenW, 540 / this.screenH);
      const nextW = Math.max(320, Math.round(this.screenW * scale));
      const nextH = Math.max(240, Math.round(this.screenH * scale));
      if (nextW !== this.texW || nextH !== this.texH) {
        this.texW = nextW;
        this.texH = nextH;
        this.canvasTex.setSize(this.texW, this.texH);
        this.ctx = this.canvasTex.getContext();
        this.ctx.imageSmoothingEnabled = false;
      }
      this.overlayImage.setPosition(0, 0).setDisplaySize(this.screenW, this.screenH);
    }
    getSourceImg(key) {
      let img = this.imgCache.get(key);
      if (!img && this.scene.textures.exists(key)) {
        img = this.scene.textures.get(key).getSourceImage();
        if (img) this.imgCache.set(key, img);
      }
      return img ?? null;
    }
    render(m7Top, camAngleTop, m7Bot, camAngleBot, dataTop, dataBot) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.texW, this.texH);
      const sx = this.texW / this.screenW;
      const sy = this.texH / this.screenH;
      this.renderViewport(ctx, m7Top, camAngleTop, dataTop, sx, sy);
      this.renderViewport(ctx, m7Bot, camAngleBot, dataBot, sx, sy);
      this.canvasTex.refresh();
    }
    renderViewport(ctx, m7, camAngle, data, sx, sy) {
      const vp = m7.getViewport();
      ctx.save();
      ctx.beginPath();
      ctx.rect(vp.x * sx, vp.y * sy, vp.width * sx, vp.height * sy);
      ctx.clip();
      const hasTiendaWalls = data.track.theme === "tienda_constanzo" && Boolean(data.tiendaWalls && data.tiendaWalls.length > 0);
      const hasSlpWalls = data.track.theme === "urban_slp" && Boolean(data.slpWalls && data.slpWalls.length > 0);
      if (hasTiendaWalls && data.tiendaWalls) {
        const wallImg = this.getSourceImg("tienda_constanzo_wall_strip");
        renderTiendaWallsToContext(
          ctx,
          m7.getCameraState(),
          data.tiendaWalls,
          wallImg,
          this.tiendaWallScratch,
          vp.x * sx,
          vp.y * sy,
          vp.width * sx,
          vp.height * sy
        );
      } else if (hasSlpWalls && data.slpWalls) {
        renderSlpWallsToContext(
          ctx,
          m7.getCameraState(),
          data.slpWalls,
          (key) => this.getSourceImg(key),
          this.slpWallScratch,
          vp.x * sx,
          vp.y * sy,
          vp.width * sx,
          vp.height * sy
        );
      }
      const isWallOccluded = (screenX, depth) => {
        if (hasTiendaWalls) {
          const norm = (screenX - vp.x) / Math.max(1, vp.width);
          const col = Math.floor(norm * this.tiendaWallScratch.numCols);
          if (col < 0 || col >= this.tiendaWallScratch.numCols) return false;
          return depth > this.tiendaWallScratch.colDepth[col] + 24;
        }
        if (hasSlpWalls) {
          const norm = (screenX - vp.x) / Math.max(1, vp.width);
          const col = Math.floor(norm * this.slpWallScratch.numCols);
          if (col < 0 || col >= this.slpWallScratch.numCols) return false;
          return depth > this.slpWallScratch.colDepth[col] + 24;
        }
        return false;
      };
      const items = [];
      const hw = data.track.roadHalfWidth;
      if (data.track.theme === "meadow") {
        const tangaItem = buildTangamangaArchSplitItem(
          m7,
          data.track,
          data.phase,
          data.lastCountdownStep,
          sx,
          sy
        );
        if (tangaItem) {
          items.push(tangaItem);
        }
      } else {
        const sf = data.track.points[data.track.startIndex];
        const leftX = sf.x - sf.nx * (hw + 24);
        const leftY = sf.y - sf.ny * (hw + 24);
        const rightX = sf.x + sf.nx * (hw + 24);
        const rightY = sf.y + sf.ny * (hw + 24);
        const pL = m7.project(leftX, leftY, 0);
        const pR = m7.project(rightX, rightY, 0);
        const pLTop = m7.project(leftX, leftY, 84);
        const pRTop = m7.project(rightX, rightY, 84);
        if ((pL.visible || pR.visible) && pL.depth > 28 && pR.depth > 28 && pL.depth <= 1750 && pR.depth <= 1750) {
          const avgDepth = (pL.depth + pR.depth) * 0.5;
          items.push({
            depth: avgDepth,
            draw: (c) => {
              const lx = pL.screenX * sx;
              const ly = pL.screenY * sy;
              const lty = pLTop.screenY * sy;
              const rx = pR.screenX * sx;
              const ry = pR.screenY * sy;
              const rty = pRTop.screenY * sy;
              const pwL = Math.max(3, Math.min(24, pL.scale * 13 * sx));
              const pwR = Math.max(3, Math.min(24, pR.scale * 13 * sx));
              const avgScale = (pL.scale + pR.scale) * 0.5;
              const bannerH = Math.max(5, Math.min(34, avgScale * 18 * sy));
              c.fillStyle = "#0f172a";
              c.fillRect(lx - pwL * 0.6, lty, pwL * 1.2, Math.max(2, ly - lty));
              c.fillRect(rx - pwR * 0.6, rty, pwR * 1.2, Math.max(2, ry - rty));
              c.fillStyle = data.track.theme === "cosmic_arcoiris" ? "#facc15" : data.track.theme === "chocolate_constanzo" ? "#d97706" : data.track.theme === "tienda_constanzo" ? "#b91c1c" : data.track.theme === "tianguis_fierreros" ? "#16a34a" : "#dc2626";
              c.fillRect(lx - pwL * 0.35, lty, pwL * 0.7, Math.max(2, ly - lty));
              c.fillRect(rx - pwR * 0.35, rty, pwR * 0.7, Math.max(2, ry - rty));
              const segs = 10;
              for (let i = 0; i < segs; i++) {
                const t0 = i / segs;
                const t1 = (i + 1) / segs;
                const x0 = lx + (rx - lx) * t0;
                const y0 = lty + (rty - lty) * t0;
                const x1 = lx + (rx - lx) * t1;
                const y1 = lty + (rty - lty) * t1;
                c.fillStyle = data.track.theme === "chocolate_constanzo" ? i % 2 === 0 ? "#fde047" : "#78350f" : data.track.theme === "tienda_constanzo" ? i % 2 === 0 ? "#dc2626" : "#fef3c7" : data.track.theme === "tianguis_fierreros" ? ["#ef4444", "#facc15", "#06b6d4", "#ec4899", "#22c55e"][i % 5] : i % 2 === 0 ? "#facc15" : "#111827";
                c.beginPath();
                c.moveTo(x0, y0);
                c.lineTo(x1, y1);
                c.lineTo(x1, y1 + bannerH);
                c.lineTo(x0, y0 + bannerH);
                c.closePath();
                c.fill();
              }
            }
          });
        }
      }
      if (data.track.rainbowArches.length > 0) {
        const neonBands = ["#ef4444", "#facc15", "#4ade80", "#38bdf8", "#c084fc"];
        for (const arch of data.track.rainbowArches) {
          const pt = data.track.points[arch.index];
          if (!pt) continue;
          const pCenter = m7.project(pt.x, pt.y, 0);
          if (!pCenter.visible || pCenter.depth <= 34 || pCenter.depth > 2e3) continue;
          const segCount = 12;
          const pts2d = [];
          let ok = true;
          for (let s = 0; s <= segCount; s++) {
            const theta = s / segCount * Math.PI;
            const lat = -Math.cos(theta) * (hw + 22);
            const wz = Math.sin(theta) * 116;
            const pr = m7.project(pt.x + pt.nx * lat, pt.y + pt.ny * lat, wz);
            if (pr.depth <= 20) {
              ok = false;
              break;
            }
            pts2d.push({ x: pr.screenX * sx, y: pr.screenY * sy });
          }
          if (!ok || pts2d.length < 2) continue;
          const lineBaseW = Math.max(2, Math.min(14, pCenter.scale * 7 * sx));
          items.push({
            depth: pCenter.depth,
            draw: (c) => {
              c.save();
              c.lineCap = "round";
              c.lineJoin = "round";
              for (let b = 0; b < neonBands.length; b++) {
                c.strokeStyle = neonBands[b];
                c.lineWidth = Math.max(1.5, lineBaseW * (1 - b * 0.14));
                c.beginPath();
                const yOff = (b - 2) * (lineBaseW * 0.42);
                for (let k = 0; k < pts2d.length; k++) {
                  if (k === 0) c.moveTo(pts2d[k].x, pts2d[k].y + yOff);
                  else c.lineTo(pts2d[k].x, pts2d[k].y + yOff);
                }
                c.stroke();
              }
              c.restore();
            }
          });
        }
      }
      if (data.track.powerLines.length > 0) {
        for (const span of data.track.powerLines) {
          const pMid = m7.project((span.x0 + span.x1) * 0.5, (span.y0 + span.y1) * 0.5, span.z);
          if (!pMid.visible || pMid.depth <= 28 || pMid.depth > 1850) continue;
          const segs = 8;
          const pts2d = [];
          let ok = true;
          for (let s = 0; s <= segs; s++) {
            const t = s / segs;
            const wx = span.x0 + (span.x1 - span.x0) * t;
            const wy = span.y0 + (span.y1 - span.y0) * t;
            const wz = span.z - Math.sin(t * Math.PI) * span.sag;
            const pr = m7.project(wx, wy, wz);
            if (pr.depth <= 18) {
              ok = false;
              break;
            }
            pts2d.push({ x: pr.screenX * sx, y: pr.screenY * sy });
          }
          if (!ok || pts2d.length < 2) continue;
          const lineW = Math.max(1, Math.min(2.4, pMid.scale * 0.55 * sx));
          items.push({
            depth: pMid.depth,
            draw: (c) => {
              c.save();
              c.strokeStyle = "rgba(15, 23, 42, 0.85)";
              c.lineWidth = lineW;
              c.beginPath();
              for (let k = 0; k < pts2d.length; k++) {
                if (k === 0) c.moveTo(pts2d[k].x, pts2d[k].y);
                else c.lineTo(pts2d[k].x, pts2d[k].y);
              }
              c.stroke();
              c.restore();
            }
          });
        }
      }
      for (let ti = 0; ti < data.trees.length; ti++) {
        const tree = data.trees[ti];
        const p = m7.project(tree.x, tree.y, 0);
        if (!p.visible || p.depth > 1950 || isWallOccluded(p.screenX, p.depth)) continue;
        const img = this.getSourceImg(tree.texKey);
        if (!img) continue;
        const worldH = 158 * tree.scale;
        const sc = p.scale * worldH / 256;
        const dw = (img.width || 256) * sc * sx;
        const dh = (img.height || 256) * sc * sy;
        const dx = p.screenX * sx;
        const dy = p.screenY * sy;
        const alpha = p.depth > 1520 ? Math.max(0, 1 - (p.depth - 1520) / 430) : 1;
        items.push({
          depth: p.depth,
          draw: (c) => {
            c.save();
            c.globalAlpha = alpha;
            c.fillStyle = "rgba(11, 26, 11, 0.36)";
            c.beginPath();
            c.ellipse(dx, dy - 1, Math.max(2, dw * 0.38), Math.max(1, dh * 0.11), 0, 0, Math.PI * 2);
            c.fill();
            c.drawImage(img, dx - dw * 0.5, dy - dh * 0.96, dw, dh);
            c.restore();
          }
        });
      }
      for (let pi = 0; pi < data.scenery.length; pi++) {
        const prop = data.scenery[pi];
        const floatZ = prop.texKey === "prop_cosmic_crystal" ? 12 + Math.sin(data.elapsedClock * 2.4 + pi * 1.1) * 7 : 0;
        const p = m7.project(prop.x, prop.y, floatZ);
        if (!p.visible || p.depth > prop.maxDepth || isWallOccluded(p.screenX, p.depth)) continue;
        const img = this.getSourceImg(prop.texKey);
        if (!img) continue;
        const sc = p.scale * prop.worldH / prop.texH;
        const dw = (img.width || 256) * sc * sx;
        const dh = (img.height || 256) * sc * sy;
        const dx = p.screenX * sx;
        const dy = p.screenY * sy;
        const fadeStart = prop.maxDepth * 0.78;
        const alpha = p.depth > fadeStart ? Math.max(0, 1 - (p.depth - fadeStart) / (prop.maxDepth - fadeStart)) : 1;
        items.push({
          depth: p.depth,
          draw: (c) => {
            c.save();
            c.globalAlpha = alpha;
            if (prop.flipX) {
              c.translate(dx, dy);
              c.scale(-1, 1);
              c.drawImage(img, -dw * 0.5, -dh * 0.96, dw, dh);
            } else {
              c.drawImage(img, dx - dw * 0.5, dy - dh * 0.96, dw, dh);
            }
            c.restore();
          }
        });
      }
      for (const box of data.itemBoxes) {
        if (box.respawnTimer > 0) continue;
        const bobZ = 10 + Math.sin(box.phase) * 3.8;
        const pGround = m7.project(box.x, box.y, 0);
        const pBox = m7.project(box.x, box.y, bobZ);
        if (!pBox.visible || pBox.depth > 1550 || isWallOccluded(pBox.screenX, pBox.depth)) continue;
        const radiusPx = pBox.scale * 9.8 * Math.min(sx, sy);
        const dx = pBox.screenX * sx;
        const dy = pBox.screenY * sy;
        const gx = pGround.screenX * sx;
        const gy = pGround.screenY * sy;
        items.push({
          depth: pBox.depth,
          draw: (c) => {
            c.fillStyle = "rgba(11, 18, 32, 0.36)";
            c.beginPath();
            c.ellipse(gx, gy - 1, Math.max(2, radiusPx * 1.1), Math.max(1, radiusPx * 0.34), 0, 0, Math.PI * 2);
            c.fill();
            draw3DItemBoxCanvas(c, dx, dy, radiusPx, box.phase);
          }
        });
      }
      for (const m of data.mudHazards) {
        const p = m7.project(m.x, m.y, 0);
        if (!p.visible || p.depth > 1450 || isWallOccluded(p.screenX, p.depth)) continue;
        const isWrapper = m.kind === "wrapper";
        const isPuddle = m.kind === "chocolate_puddle";
        const img = this.getSourceImg(
          isPuddle ? "prop_tienda_puddle" : isWrapper ? "item_wrapper" : "item_mud"
        );
        if (!img) continue;
        const sc = p.scale * (isPuddle ? 30 : isWrapper ? 19 : 26) / 256;
        const dw = (img.width || 256) * sc * sx;
        const dh = (img.height || (isPuddle ? 128 : 256)) * sc * (isPuddle ? 0.62 : isWrapper ? 0.86 : 0.45) * sy;
        const dx = p.screenX * sx;
        const dy = p.screenY * sy;
        items.push({
          depth: p.depth + 0.5,
          draw: (c) => {
            c.drawImage(img, dx - dw * 0.5, dy - dh * 0.72, dw, dh);
          }
        });
      }
      const bookFlapKey = Math.floor(data.elapsedClock * 10) % 2 === 0 ? "item_book_open1" : "item_book_open2";
      for (const proj of data.projectiles) {
        const p = m7.project(proj.x, proj.y, proj.z);
        if (!p.visible || p.depth > 1600 || isWallOccluded(p.screenX, p.depth)) continue;
        const texKey = proj.kind === "book" ? bookFlapKey : "item_acorn";
        const img = this.getSourceImg(texKey);
        if (!img) continue;
        const worldSz = proj.kind === "book" ? 23 : 16;
        const sc = p.scale * worldSz / 256;
        const dw = (img.width || 256) * sc * sx;
        const dh = (img.height || 256) * sc * sy;
        const dx = p.screenX * sx;
        const dy = p.screenY * sy;
        items.push({
          depth: p.depth,
          draw: (c) => {
            c.drawImage(img, dx - dw * 0.5, dy - dh * 0.5, dw, dh);
          }
        });
      }
      if (data.track.boostPads.length > 0) {
        for (const pad of data.track.boostPads) {
          drawBoostPadCanvas(ctx, m7, pad, data.elapsedClock, sx, sy);
        }
      }
      if (data.track.jumpRamps.length > 0) {
        for (const ramp of data.track.jumpRamps) {
          const pMid = m7.project(ramp.x, ramp.y, 6);
          if (!pMid.visible || pMid.depth <= 26 || pMid.depth > 2050) continue;
          items.push({
            depth: pMid.depth + 2,
            draw: (c) => {
              drawJumpRampCanvas(c, m7, ramp, data.elapsedClock, sx, sy);
            }
          });
        }
      }
      if (data.cosmicHazards && data.cosmicHazards.length > 0) {
        const crystalImg = this.getSourceImg("prop_cosmic_crystal");
        for (const h of data.cosmicHazards) {
          const p = m7.project(h.x, h.y, h.z);
          if (!p.visible || p.depth <= 22 || p.depth > 1900) continue;
          items.push({
            depth: p.depth,
            draw: (c) => {
              drawCosmicHazardCanvas(c, m7, h, data.elapsedClock, sx, sy, crystalImg);
            }
          });
        }
      }
      if (data.panchisEntities && data.panchisEntities.length > 0) {
        const pugImg = this.getSourceImg("prop_panchis_pug");
        for (const pan of data.panchisEntities) {
          const p = m7.project(pan.x, pan.y, pan.z);
          if (!p.visible || p.depth <= 20 || p.depth > 1950) continue;
          items.push({
            depth: p.depth,
            draw: (c) => {
              drawPanchisCanvas(c, m7, pan, data.elapsedClock, sx, sy, pugImg);
            }
          });
        }
      }
      const rainbowCss = ["#ff3b30", "#ff9500", "#ffe600", "#34c759", "#38bdf8", "#c084fc"];
      for (const k of data.karts) {
        const hopZ = k.hopTimer > 0 ? Math.sin(k.hopTimer / 0.16 * Math.PI) * 14 : 0;
        const jumpZ = k.jumpZ ?? 0;
        const rumbleZ = jumpZ > 1 ? 0 : k.offRoad && Math.abs(k.speed) > 60 ? Math.abs(Math.sin(data.elapsedClock * 32)) * 2.2 : Math.abs(k.speed) > 100 ? Math.abs(Math.sin(data.elapsedClock * 20)) * 0.7 : 0;
        const rescueZ = k.rescueZ ?? 0;
        const totalZ = hopZ + rumbleZ + jumpZ + rescueZ;
        const pGround = m7.project(k.x, k.y, 0);
        const pKart = m7.project(k.x, k.y, totalZ);
        if (!pKart.visible || pKart.depth > 1750) continue;
        if (!k.isFocusPlayer && isWallOccluded(pKart.screenX, pKart.depth)) continue;
        const steerYaw = k.stunTimer > 0 ? 0 : k.steerVisual * 0.52 + k.visualSlip * 1.25;
        const visualHeading = wrapAngle(k.angle + steerYaw + k.spinAngle);
        const relAngle = angleDiff(visualHeading, camAngle);
        const persp = resolveKartPerspective(k.angles, relAngle);
        const img = this.getSourceImg(persp.textureKey);
        if (!img) continue;
        const starPulse = k.starTimer > 0 ? 1.05 + Math.sin(data.elapsedClock * 24) * 0.045 : 1;
        const sc = pKart.scale * 22.5 * starPulse * k.shrinkScale / 256;
        const dw = (img.width || 256) * sc * sx;
        const dh = (img.height || 256) * sc * (k.hopTimer > 0 || jumpZ > 4 ? 1.06 : 1) * sy;
        const driftShiftX = k.isFocusPlayer ? k.visualSlip * 22 * sx : 0;
        const dx = pKart.screenX * sx + driftShiftX;
        const dy = pKart.screenY * sy;
        const gx = pGround.screenX * sx + driftShiftX;
        const gy = pGround.screenY * sy;
        const shieldImg = k.shieldTimer > 0 ? this.getSourceImg("item_shield") : null;
        const isStar = k.starTimer > 0;
        const starColor = rainbowCss[Math.floor(data.elapsedClock * 16) % rainbowCss.length];
        let kartAlpha = 1;
        if ((k.rescueTimer ?? 0) > 0 && !k.rescueRepositioned && k.rescueFallMode) {
          kartAlpha = Math.max(0.25, 1 + rescueZ / 42);
        } else if ((k.rescueTimer ?? 0) > 0 || (k.rescueFlashTimer ?? 0) > 0) {
          kartAlpha = Math.sin(data.elapsedClock * 28) > 0 ? 1 : 0.45;
        }
        const elevZ = Math.max(0, rescueZ + jumpZ);
        const shadowScale = elevZ > 0 ? Math.max(0.25, 1 - elevZ / 95) : 1;
        const showShadow = rescueZ > -2 && !k.overGap;
        items.push({
          depth: pKart.depth,
          draw: (c) => {
            if (showShadow) {
              c.fillStyle = `rgba(11, 18, 32, ${(0.42 * shadowScale).toFixed(3)})`;
              c.beginPath();
              c.ellipse(
                gx,
                gy - 1,
                Math.max(2, dw * (k.isMoto ? 0.3 : 0.42) * shadowScale),
                Math.max(1, dh * 0.11 * shadowScale),
                0,
                0,
                Math.PI * 2
              );
              c.fill();
            }
            if (isStar) {
              c.save();
              c.fillStyle = starColor;
              c.globalAlpha = 0.35;
              c.beginPath();
              c.ellipse(dx, dy - dh * 0.45, dw * 0.62, dh * 0.56, 0, 0, Math.PI * 2);
              c.fill();
              c.strokeStyle = "#ffffff";
              c.lineWidth = Math.max(1.5, dw * 0.045);
              c.globalAlpha = 0.85;
              c.stroke();
              c.restore();
            }
            c.save();
            c.globalAlpha = kartAlpha;
            if (persp.flipX) {
              c.translate(dx, dy);
              c.scale(-1, 1);
              c.drawImage(img, -dw * 0.5, -dh * 0.94, dw, dh);
            } else {
              c.drawImage(img, dx - dw * 0.5, dy - dh * 0.94, dw, dh);
            }
            c.restore();
            if (isStar) {
              c.save();
              c.globalCompositeOperation = "lighter";
              c.fillStyle = starColor;
              c.globalAlpha = 0.28;
              c.beginPath();
              c.ellipse(dx, dy - dh * 0.48, dw * 0.44, dh * 0.44, 0, 0, Math.PI * 2);
              c.fill();
              c.restore();
            }
            if (shieldImg) {
              const pulse = 1.22 + Math.sin(data.elapsedClock * 10) * 0.06;
              const sw = dw * pulse;
              const sh = dh * pulse;
              c.save();
              c.globalAlpha = 0.62;
              c.drawImage(shieldImg, dx - sw * 0.5, dy - dh * 0.48 - sh * 0.5, sw, sh);
              c.restore();
            }
          }
        });
      }
      items.sort((a, b) => b.depth - a.depth);
      for (const item of items) {
        item.draw(ctx);
      }
      for (const pt of data.particles) {
        const p = m7.project(pt.x, pt.y, pt.z);
        if (!p.visible || p.depth > 1350) continue;
        const alpha = Math.max(0, pt.life / pt.maxLife);
        const sz = Math.max(2, p.scale * pt.size * 0.45 * sx);
        const r = pt.color >> 16 & 255;
        const g = pt.color >> 8 & 255;
        const b = pt.color & 255;
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(2)})`;
        ctx.fillRect(p.screenX * sx - sz * 0.5, p.screenY * sy - sz * 0.5, sz, sz);
      }
      if (data.speedLineIntensity && data.speedLineIntensity > 0.02) {
        drawSpeedLinesCanvas(
          ctx,
          vp.x * sx,
          vp.y * sy,
          vp.width * sx,
          vp.height * sy,
          data.speedLineIntensity,
          data.elapsedClock
        );
      }
      if (data.lightningBolts && data.lightningBolts.length > 0) {
        const topY = vp.y * sy;
        for (const bolt of data.lightningBolts) {
          const p = m7.project(bolt.x, bolt.y, 6);
          if (!p.visible || p.depth > 1750) continue;
          const bx = p.screenX * sx;
          const by = p.screenY * sy;
          const lifeT = Math.max(0, Math.min(1, bolt.timer / Math.max(0.01, bolt.maxTimer)));
          const segs = 7;
          const jitter = Math.max(6, Math.min(26, p.scale * 14 * sx));
          ctx.save();
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.strokeStyle = `rgba(250, 204, 21, ${(lifeT * 0.9).toFixed(2)})`;
          ctx.lineWidth = Math.max(3, Math.min(12, p.scale * 6 * sx));
          ctx.beginPath();
          for (let s = 0; s <= segs; s++) {
            const frac = s / segs;
            const jag = s === 0 || s === segs ? 0 : Math.sin(bolt.seed + s * 2.7 + data.elapsedClock * 40) * jitter;
            const px = bx + jag;
            const py = topY + (by - topY) * frac;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.strokeStyle = `rgba(240, 253, 255, ${lifeT.toFixed(2)})`;
          ctx.lineWidth = Math.max(1.5, Math.min(5, p.scale * 2.5 * sx));
          ctx.stroke();
          ctx.restore();
        }
      }
      if (data.lightningFlashAlpha && data.lightningFlashAlpha > 0.01) {
        ctx.save();
        ctx.fillStyle = `rgba(254, 249, 195, ${Math.min(0.75, data.lightningFlashAlpha).toFixed(3)})`;
        ctx.fillRect(vp.x * sx, vp.y * sy, vp.width * sx, vp.height * sy);
        ctx.restore();
      }
      ctx.restore();
    }
    destroy() {
      this.overlayImage.destroy();
    }
  };

  // src/scenes/RaceScene.ts
  function wrapAngle2(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }
  function angleDiff2(target, current) {
    return wrapAngle2(target - current);
  }
  function depthToOrder(depth) {
    return 20 + Math.max(0, Math.min(9e3, 9e3 - depth * 3.5));
  }
  var MAX_AI_RACE_RACERS = 6;
  var ITEM_POOL = [
    "tea",
    "book",
    "chocolate",
    "trophy",
    "galaxia",
    "lightning"
  ];
  var RAINBOW_STAR_TINTS = [16731501, 16752412, 16770560, 3065014, 3718648, 12616956];
  var RACE_POINTS_TABLE = [10, 8, 6, 4, 3, 2, 1, 0];
  var RaceScene = class extends phaser_global_shim_default.Scene {
    constructor() {
      super({ key: "RaceScene" });
      __publicField(this, "track", new CircuitTrack("pradera"));
      __publicField(this, "audio", new RaceAudio());
      __publicField(this, "ui");
      __publicField(this, "mode7");
      __publicField(this, "mode7P2");
      __publicField(this, "tiendaWallLayer");
      __publicField(this, "slpWallLayer");
      __publicField(this, "splitRenderer");
      __publicField(this, "titleParade");
      __publicField(this, "online");
      __publicField(this, "gameMode", "solo");
      __publicField(this, "selectedTrackId", "pradera");
      __publicField(this, "phase", "attract");
      __publicField(this, "karts", []);
      __publicField(this, "cupPoints", /* @__PURE__ */ new Map());
      __publicField(this, "cupMode", false);
      __publicField(this, "activeCupId", null);
      __publicField(this, "cupRaceIndex", 0);
      __publicField(this, "cupRosterIds", []);
      __publicField(this, "cupProgress", {
        wonCups: [],
        bestPoints: {},
        polvoCosmicoUnlocked: false
      });
      __publicField(this, "lastRaceStandings", []);
      __publicField(this, "lastCupWonCopaCajeta", false);
      __publicField(this, "treeBillboards", []);
      __publicField(this, "sceneryBillboards", []);
      __publicField(this, "fierrerosTrainBillboard", null);
      __publicField(this, "fierrerosTrainProgress", 0.14);
      __publicField(this, "itemBoxes", []);
      __publicField(this, "mudHazards", []);
      __publicField(this, "projectiles", []);
      __publicField(this, "particles", []);
      __publicField(this, "lightningBolts", []);
      __publicField(this, "lightningFlashTimer", 0);
      __publicField(this, "liveCosmicHazards", []);
      __publicField(this, "meteorCrystalSprites", []);
      __publicField(this, "panchisEntities", []);
      __publicField(this, "panchisItemSeq", 0);
      __publicField(this, "remotePackets", /* @__PURE__ */ new Map());
      __publicField(this, "activeOnlinePeers", []);
      __publicField(this, "archGraphics");
      __publicField(this, "rampGraphics");
      __publicField(this, "cosmicHazardGfx");
      __publicField(this, "gantrySignText");
      __publicField(this, "fxGraphics");
      __publicField(this, "keys");
      __publicField(this, "camAngle", 0);
      __publicField(this, "camBackDist", CAM_BACK_DIST);
      __publicField(this, "camAngleP2", 0);
      __publicField(this, "camBackDistP2", CAM_BACK_DIST);
      __publicField(this, "countdownTimer", 0);
      __publicField(this, "lastCountdownStep", 4);
      __publicField(this, "raceTime", 0);
      __publicField(this, "localFinishGraceTimer", -1);
      __publicField(this, "lastStreetName", "");
      __publicField(this, "paused", false);
      __publicField(this, "racePaused", false);
      __publicField(this, "orientationBlocked", false);
      __publicField(this, "prevGamepadPause", false);
      __publicField(this, "prevDriftHeld", false);
      __publicField(this, "prevItemPressed", false);
      __publicField(this, "prevDriftHeldP2", false);
      __publicField(this, "prevItemPressedP2", false);
      __publicField(this, "elapsedClock", 0);
      __publicField(this, "domKeys", {
        left: false,
        right: false,
        accelW: false,
        accelUp: false,
        brake: false,
        drift: false,
        item: false,
        space: false
      });
      __publicField(this, "onWindowKeyDown", (e) => {
        this.setDomKeyState(e, true);
        this.handleTitleDomKeyDown(e);
      });
      __publicField(this, "onWindowKeyUp", (e) => {
        this.setDomKeyState(e, false);
      });
      __publicField(this, "onWindowBlur", () => {
        this.resetDomKeys();
      });
      __publicField(this, "handleResize", (gameSize) => {
        const w = Math.max(320, Math.round(gameSize ? gameSize.width : this.scale.width));
        const h = Math.max(240, Math.round(gameSize ? gameSize.height : this.scale.height));
        if (this.cameras?.main) {
          this.cameras.main.setViewport(0, 0, w, h);
        }
        this.applyViewportLayout(w, h);
        this.titleParade?.resize(w, h);
        if (this.phase === "attract" || this.phase === "main_menu" || this.phase === "online_lobby") {
          this.titleParade?.update(0);
        } else if (this.karts.length > 0) {
          this.syncVisuals(0);
        }
      });
    }
    handleTitleDomKeyDown(e) {
      if (this.phase !== "title" || this.paused || this.orientationBlocked) return;
      const activeTag = document.activeElement?.tagName;
      if (activeTag === "INPUT" || activeTag === "TEXTAREA") return;
      const code = e.code;
      const key = e.key ? e.key.toLowerCase() : "";
      if (this.gameMode === "local") {
        if (code === "KeyA" || key === "a") {
          e.preventDefault();
          this.ui.navigateGrid(-1, 0);
        } else if (code === "KeyD" || key === "d") {
          e.preventDefault();
          this.ui.navigateGrid(1, 0);
        } else if (code === "KeyW" || key === "w") {
          e.preventDefault();
          this.ui.navigateGrid(0, -1);
        } else if (code === "KeyS" || key === "s") {
          e.preventDefault();
          this.ui.navigateGrid(0, 1);
        }
        if (code === "ArrowLeft" || key === "arrowleft") {
          e.preventDefault();
          this.ui.navigateGridP2(-1, 0);
        } else if (code === "ArrowRight" || key === "arrowright") {
          e.preventDefault();
          this.ui.navigateGridP2(1, 0);
        } else if (code === "ArrowUp" || key === "arrowup") {
          e.preventDefault();
          this.ui.navigateGridP2(0, -1);
        } else if (code === "ArrowDown" || key === "arrowdown") {
          e.preventDefault();
          this.ui.navigateGridP2(0, 1);
        }
      } else {
        if (code === "ArrowLeft" || key === "arrowleft" || code === "KeyA" || key === "a") {
          e.preventDefault();
          this.ui.navigateGrid(-1, 0);
        } else if (code === "ArrowRight" || key === "arrowright" || code === "KeyD" || key === "d") {
          e.preventDefault();
          this.ui.navigateGrid(1, 0);
        } else if (code === "ArrowUp" || key === "arrowup" || code === "KeyW" || key === "w") {
          e.preventDefault();
          this.ui.navigateGrid(0, -1);
        } else if (code === "ArrowDown" || key === "arrowdown" || code === "KeyS" || key === "s") {
          e.preventDefault();
          this.ui.navigateGrid(0, 1);
        }
      }
    }
    resetDomKeys() {
      this.domKeys.left = false;
      this.domKeys.right = false;
      this.domKeys.accelW = false;
      this.domKeys.accelUp = false;
      this.domKeys.brake = false;
      this.domKeys.drift = false;
      this.domKeys.item = false;
      this.domKeys.space = false;
    }
    setDomKeyState(e, down) {
      const code = e.code;
      const key = e.key ? e.key.toLowerCase() : "";
      if (code === "ArrowLeft" || key === "arrowleft" || code === "KeyA" || key === "a") {
        this.domKeys.left = down;
      } else if (code === "ArrowRight" || key === "arrowright" || code === "KeyD" || key === "d") {
        this.domKeys.right = down;
      } else if (code === "KeyW" || key === "w") {
        this.domKeys.accelW = down;
      } else if (code === "ArrowUp" || key === "arrowup") {
        this.domKeys.accelUp = down;
      } else if (code === "ArrowDown" || key === "arrowdown" || code === "KeyS" || key === "s") {
        this.domKeys.brake = down;
      } else if (code === "Space" || key === " " || key === "space" || key === "spacebar") {
        this.domKeys.drift = down;
        this.domKeys.space = down;
      } else if (code === "ShiftLeft" || code === "ShiftRight" || key === "shift") {
        this.domKeys.drift = down;
      } else if (code === "KeyE" || key === "e" || code === "KeyX" || key === "x") {
        this.domKeys.item = down;
      }
    }
    preload() {
      const loadFill = document.getElementById("loading-bar-fill");
      const loadPct = document.getElementById("loading-pct");
      this.load.on("progress", (value) => {
        const pct = Math.max(4, Math.min(100, Math.round(value * 100)));
        if (loadFill) loadFill.style.width = `${pct}%`;
        if (loadPct) loadPct.textContent = `${pct}%`;
      });
      this.load.on("loaderror", (file) => {
        console.warn("[RangelKart] Error cargando recurso:", file?.key, file?.src);
      });
      this.load.image("grass_tile", "assets/backgrounds/grass_tile.png");
      this.load.image("sky_horizon", "assets/backgrounds/sky_horizon.png");
      this.load.image("sky_slp_horizon", "assets/backgrounds/sky_slp_horizon.png");
      this.load.image("sky_arcoiris_horizon", "assets/backgrounds/sky_arcoiris_horizon.png");
      this.load.image("sky_constanzo_horizon", "assets/backgrounds/sky_constanzo_horizon.png");
      this.load.image("sky_tienda_constanzo_horizon", "assets/backgrounds/sky_tienda_constanzo_horizon.png");
      this.load.image("tienda_constanzo_wall_strip", "assets/backgrounds/tienda_constanzo_wall_strip.png");
      this.load.image("sky_fierreros_horizon", "assets/backgrounds/sky_fierreros_horizon.png");
      this.load.image("title_house_bg", "assets/backgrounds/title_house_bg.png");
      this.load.image("tree_upright", "assets/sprites/tree_upright.png");
      this.load.image("prop_tree_rich", "assets/sprites/prop_tree_rich.png");
      this.load.image("prop_bush", "assets/sprites/prop_bush.png");
      this.load.image("prop_grandstand", "assets/sprites/prop_grandstand.png");
      this.load.image("prop_chevron", "assets/sprites/prop_chevron.png");
      this.load.image("prop_barrier", "assets/sprites/prop_barrier.png");
      this.load.image("prop_slp_house_a", "assets/sprites/prop_slp_house_a.png");
      this.load.image("prop_slp_house_b", "assets/sprites/prop_slp_house_b.png");
      this.load.image("prop_slp_streetlight", "assets/sprites/prop_slp_streetlight.png");
      this.load.image("prop_slp_turn_sign", "assets/sprites/prop_slp_turn_sign.png");
      this.load.image("prop_slp_seg1_fence_warehouse", "assets/sprites/prop_slp_seg1_fence_warehouse.png");
      this.load.image("prop_slp_seg1_white_truck", "assets/sprites/prop_slp_seg1_white_truck.png");
      this.load.image("prop_slp_seg1_white_building", "assets/sprites/prop_slp_seg1_white_building.png");
      this.load.image("prop_slp_seg1_stone_house", "assets/sprites/prop_slp_seg1_stone_house.png");
      this.load.image("prop_slp_seg1_utility_pole", "assets/sprites/prop_slp_seg1_utility_pole.png");
      this.load.image("prop_slp_seg3_food_cart", "assets/sprites/prop_slp_seg3_food_cart.png");
      this.load.image("prop_slp_car_red_suv", "assets/sprites/prop_slp_car_red_suv.png");
      this.load.image("prop_slp_car_red_beetle", "assets/sprites/prop_slp_car_red_beetle.png");
      this.load.image("prop_slp_car_blue_mini", "assets/sprites/prop_slp_car_blue_mini.png");
      this.load.image("prop_slp_car_sedan", "assets/sprites/prop_slp_car_sedan.png");
      this.load.image("prop_slp_dark_van", "assets/sprites/prop_slp_dark_van.png");
      this.load.image("prop_slp_white_suv", "assets/sprites/prop_slp_white_suv.png");
      this.load.image("prop_slp_school_bus", "assets/sprites/prop_slp_school_bus.png");
      this.load.image("prop_slp_alto_sign", "assets/sprites/prop_slp_alto_sign.png");
      for (const wallTex of SLP_WALL_TEXTURE_LIST) {
        this.load.image(wallTex.key, wallTex.path);
      }
      this.load.image("prop_star_pillar", "assets/sprites/prop_star_pillar.png");
      this.load.image("prop_cosmic_crystal", "assets/sprites/prop_cosmic_crystal.png");
      this.load.image("prop_constanzo_vat", "assets/sprites/prop_constanzo_vat.png");
      this.load.image("prop_constanzo_conveyor", "assets/sprites/prop_constanzo_conveyor.png");
      this.load.image("prop_constanzo_sacks", "assets/sprites/prop_constanzo_sacks.png");
      this.load.image("prop_tienda_display_case", "assets/sprites/prop_tienda_display_case.png");
      this.load.image("prop_tienda_shelf", "assets/sprites/prop_tienda_shelf.png");
      this.load.image("prop_tienda_counter", "assets/sprites/prop_tienda_counter.png");
      this.load.image("prop_tienda_fountain", "assets/sprites/prop_tienda_fountain.png");
      this.load.image("prop_tienda_dispenser", "assets/sprites/prop_tienda_dispenser.png");
      this.load.image("prop_tienda_cone", "assets/sprites/prop_tienda_cone.png");
      this.load.image("prop_tienda_puddle", "assets/sprites/prop_tienda_puddle.png");
      this.load.image("prop_tienda_candy", "assets/sprites/prop_tienda_candy.png");
      this.load.image("prop_fierreros_books", "assets/sprites/prop_fierreros_books.png");
      this.load.image("prop_fierreros_fruit", "assets/sprites/prop_fierreros_fruit.png");
      this.load.image("prop_fierreros_clothes", "assets/sprites/prop_fierreros_clothes.png");
      this.load.image("prop_fierreros_train", "assets/sprites/prop_fierreros_train.png");
      this.load.image("prop_fierreros_tires", "assets/sprites/prop_fierreros_tires.png");
      this.load.image("item_box", "assets/sprites/item_box.png");
      this.load.image("item_tea", "assets/sprites/item_tea.png");
      this.load.image("item_chocolate", "assets/sprites/item_chocolate.png");
      this.load.image("item_wrapper", "assets/sprites/item_wrapper.png");
      this.load.image("item_trophy", "assets/sprites/item_trophy.png");
      this.load.image("item_galaxia", "assets/sprites/item_galaxia.png");
      this.load.image("item_lightning", "assets/sprites/item_lightning.png");
      this.load.image("item_berry", "assets/sprites/item_berry.png");
      this.load.image("item_acorn", "assets/sprites/item_acorn.png");
      this.load.image("item_mud", "assets/sprites/item_mud.png");
      this.load.image("item_shield", "assets/sprites/item_shield.png");
      this.load.image("item_book", "assets/sprites/item_book.png");
      this.load.image("item_book_open1", "assets/sprites/item_book_open1.png");
      this.load.image("item_book_open2", "assets/sprites/item_book_open2.png");
      this.load.image("prop_panchis_pug", "assets/sprites/prop_panchis_pug.png");
      this.load.image("item_panchis", "assets/sprites/item_panchis.png");
      const loadedKeys = /* @__PURE__ */ new Set();
      const loadAngles = (a) => {
        const pairs = [
          [a.backKey, a.backPath],
          [a.back34Key, a.back34Path],
          [a.sideKey, a.sidePath],
          [a.front34Key, a.front34Path],
          [a.frontKey, a.frontPath]
        ];
        for (const [key, path] of pairs) {
          if (!loadedKeys.has(key)) {
            loadedKeys.add(key);
            this.load.image(key, path);
          }
        }
      };
      for (const r of RACERS) {
        loadAngles(r.angles);
        if (r.outfits) {
          for (const o of r.outfits) {
            loadAngles(o.angles);
          }
        }
      }
    }
    create() {
      this.gameMode = "solo";
      this.selectedTrackId = "pradera";
      this.track = new CircuitTrack(this.selectedTrackId);
      this.phase = "attract";
      this.paused = false;
      this.racePaused = false;
      this.orientationBlocked = false;
      this.prevGamepadPause = false;
      this.raceTime = 0;
      this.localFinishGraceTimer = -1;
      this.lastStreetName = "";
      this.countdownTimer = 0;
      this.lastCountdownStep = 4;
      this.karts = [];
      this.treeBillboards = [];
      this.sceneryBillboards = [];
      this.itemBoxes = [];
      this.mudHazards = [];
      this.projectiles = [];
      this.particles = [];
      this.lightningBolts = [];
      this.lightningFlashTimer = 0;
      this.liveCosmicHazards = [];
      this.meteorCrystalSprites = [];
      this.remotePackets.clear();
      this.activeOnlinePeers = [];
      this.audio.preload();
      this.mode7 = new Mode7Renderer(this, this.track, "mode7_ground_tex");
      this.mode7P2 = new Mode7Renderer(
        this,
        this.track,
        "mode7_ground_p2_tex",
        this.mode7.getSharedBuffers()
      );
      this.mode7P2.setVisible(false);
      this.tiendaWallLayer = new TiendaWallLayer(this);
      this.tiendaWallLayer.setVisible(false);
      this.slpWallLayer = new SlpWallLayer(this);
      this.slpWallLayer.setVisible(false);
      this.splitRenderer = new SplitBillboardRenderer(this);
      this.splitRenderer.setVisible(false);
      this.rampGraphics = this.add.graphics().setDepth(32);
      this.archGraphics = this.add.graphics().setDepth(50);
      this.cosmicHazardGfx = this.add.graphics().setDepth(9520);
      this.gantrySignText = this.add.text(0, 0, "FÁBRICA CONSTANZO", {
        fontFamily: "Silkscreen, monospace",
        fontSize: "18px",
        fontStyle: "bold",
        color: "#fde047",
        stroke: "#451a03",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setVisible(false).setDepth(51);
      this.ensureParkLampTexture();
      this.buildTrackBillboards();
      this.fxGraphics = this.add.graphics().setDepth(9600);
      this.titleParade = new TitleParade(this);
      this.titleParade.setVisible(true);
      this.online = new OnlineSession({
        onLobbyChanged: (snap) => {
          if (this.phase === "online_lobby") {
            if (snap.trackId !== this.selectedTrackId) {
              this.applyTrackSelection(snap.trackId, false);
            }
            this.ui.updateOnlineLobby(snap);
          }
        },
        onRaceStart: (payload) => {
          this.startOnlineRaceFromPayload(payload);
        },
        onRemoteKartState: (packet) => {
          this.remotePackets.set(packet.peerId, packet);
        },
        onRemoteItemEvent: (packet) => {
          this.spawnRemoteItemEvent(packet);
        },
        onRemoteRaceFinish: (payload) => {
          const remoteKart = this.karts.find((k) => k.remotePeerId === payload.peerId);
          if (remoteKart) {
            remoteKart.finished = true;
            remoteKart.lap = Math.max(remoteKart.lap, payload.lap);
            if (payload.finishTime > 0) {
              remoteKart.finishTime = payload.finishTime;
            }
          }
        }
      });
      const kb = this.input.keyboard;
      this.keys = {
        up: kb.addKey(phaser_global_shim_default.Input.Keyboard.KeyCodes.UP),
        down: kb.addKey(phaser_global_shim_default.Input.Keyboard.KeyCodes.DOWN),
        left: kb.addKey(phaser_global_shim_default.Input.Keyboard.KeyCodes.LEFT),
        right: kb.addKey(phaser_global_shim_default.Input.Keyboard.KeyCodes.RIGHT),
        w: kb.addKey(phaser_global_shim_default.Input.Keyboard.KeyCodes.W),
        s: kb.addKey(phaser_global_shim_default.Input.Keyboard.KeyCodes.S),
        a: kb.addKey(phaser_global_shim_default.Input.Keyboard.KeyCodes.A),
        d: kb.addKey(phaser_global_shim_default.Input.Keyboard.KeyCodes.D),
        space: kb.addKey(phaser_global_shim_default.Input.Keyboard.KeyCodes.SPACE),
        shift: kb.addKey(phaser_global_shim_default.Input.Keyboard.KeyCodes.SHIFT),
        e: kb.addKey(phaser_global_shim_default.Input.Keyboard.KeyCodes.E),
        x: kb.addKey(phaser_global_shim_default.Input.Keyboard.KeyCodes.X),
        enter: kb.addKey(phaser_global_shim_default.Input.Keyboard.KeyCodes.ENTER),
        esc: kb.addKey(phaser_global_shim_default.Input.Keyboard.KeyCodes.ESC),
        p: kb.addKey(phaser_global_shim_default.Input.Keyboard.KeyCodes.P),
        r: kb.addKey(phaser_global_shim_default.Input.Keyboard.KeyCodes.R),
        tab: kb.addKey(phaser_global_shim_default.Input.Keyboard.KeyCodes.TAB)
      };
      if (!this.ui) {
        this.ui = new RaceUI({
          onOpenMainMenu: () => this.openMainMenu(),
          onBackToTitle: () => this.returnToTitleScreen(),
          onSelectMode: (mode) => this.selectModeFromMainMenu(mode),
          onSelectTrack: (trackId) => this.applyTrackSelection(trackId, true),
          onSelectCup: () => {
            this.audio.unlockAndStartBgm();
            this.audio.playSfx("click");
          },
          onStartCup: (cupId) => this.startCup(cupId),
          onNextCupRace: () => this.advanceCupRace(),
          onOpenTrackSelect: () => this.openModeOrTrackSelect(),
          onSoloModeSelected: (isCupMode) => this.selectSoloSubMode(isCupMode),
          onSoloModeBackToMainMenu: () => this.returnToMainMenuFromModeSelect(),
          onTrackBackToSelect: () => this.handleTrackSelectBack(),
          onBackToAttract: () => this.returnToAttract(),
          onSelectRacer: (racerId) => {
            this.audio.unlockAndStartBgm();
            this.audio.playSfx("click");
            this.setPlayerRacer(racerId);
          },
          onSelectRacerP2: () => {
            this.audio.unlockAndStartBgm();
            this.audio.playSfx("click");
          },
          onToggleOutfit: (racerId, outfitIndex) => {
            this.audio.unlockAndStartBgm();
            this.audio.playSfx("click");
            this.titleParade?.setRacerOutfit(racerId, outfitIndex);
            if (this.phase === "title") {
              this.spawnKarts(this.ui.getSelectedRacerId());
            }
          },
          onSecretUnlocked: (racerId) => {
            this.audio.unlockAndStartBgm();
            this.audio.playSfx("finish", { volume: 0.72 });
            const cfg = RACERS.find((r) => r.id === racerId);
            if (cfg) {
              this.titleParade?.addRacer(cfg);
            }
            if (this.phase === "title") {
              this.spawnKarts(this.ui.getSelectedRacerId());
            }
          },
          onOrientationBlocked: (blocked) => {
            this.orientationBlocked = blocked;
            if (blocked) {
              this.audio.updateEngine(0, false, false);
              setTouchControls(null);
            } else if (!this.racePaused && (this.phase === "playing" || this.phase === "countdown")) {
              this.enableRaceTouchControls();
            }
          },
          onStart: () => {
            this.cupMode = false;
            this.activeCupId = null;
            this.cupRaceIndex = 0;
            this.cupRosterIds = [];
            this.cupPoints.clear();
            this.startRace();
          },
          onRestart: () => {
            if (this.gameMode === "online" && this.online.isHosting()) {
              const payload = this.online.startOnlineRace();
              if (payload) this.startOnlineRaceFromPayload(payload);
            } else if (this.cupMode && this.activeCupId) {
              this.startCup(this.activeCupId);
            } else {
              this.startRace();
            }
          },
          onReturnToSelect: () => {
            if (this.gameMode === "online") {
              this.returnToOnlineLobby();
            } else {
              this.returnToTitle();
            }
          },
          onReturnToMainMenu: () => this.returnToAttractFromRace(),
          onUseItem: () => this.triggerPlayerItem(),
          onToggleMute: () => this.audio.toggleMute(),
          onPauseToggle: () => this.toggleRacePause(),
          onPauseResume: () => this.setRacePaused(false),
          onPauseRestart: () => {
            if (this.gameMode === "online" && this.online.isHosting()) {
              const payload = this.online.startOnlineRace();
              if (payload) this.startOnlineRaceFromPayload(payload);
            } else {
              this.startRace();
            }
          },
          onPauseToSelect: () => {
            if (this.gameMode === "online") {
              this.returnToOnlineLobby();
            } else {
              this.returnToTitle();
            }
          },
          onPauseToTitle: () => this.returnToAttractFromRace(),
          onOnlineCreateRoom: () => {
            this.audio.unlockAndStartBgm();
            this.audio.playSfx("click");
            const rId = this.ui.getSelectedRacerId();
            this.online.createRoom(rId, this.ui.getSelectedOutfitIndex(rId), this.selectedTrackId);
          },
          onOnlineJoinRoom: (code) => {
            this.audio.unlockAndStartBgm();
            this.audio.playSfx("click");
            const rId = this.ui.getSelectedRacerId();
            this.online.joinRoom(code, rId, this.ui.getSelectedOutfitIndex(rId));
          },
          onOnlineLeaveRoom: () => {
            this.audio.playSfx("click");
            this.online.leaveRoom(true);
          },
          onOnlineStartRace: () => {
            if (!this.online.isHosting()) return;
            const payload = this.online.startOnlineRace();
            if (payload) {
              this.startOnlineRaceFromPayload(payload);
            }
          },
          onOnlineBackToMenu: () => {
            this.online.leaveRoom(false);
            this.returnToAttractFromRace();
          },
          onOnlineSelectRacer: (racerId) => {
            this.audio.playSfx("click");
            this.online.updateLocalRacer(racerId, this.ui.getSelectedOutfitIndex(racerId));
          },
          onOnlineConfigureServer: (serverUrl) => {
            this.audio.unlockAndStartBgm();
            this.audio.playSfx("click");
            this.online.configureServer(serverUrl);
          },
          onOnlineSetNickname: (nickname) => {
            this.online.setNickname(nickname);
          },
          onOnlineToggleReady: () => {
            this.audio.playSfx("click");
            this.online.toggleReady();
          },
          onOnlineSetCup: (cupId) => {
            this.audio.playSfx("click");
            this.online.setCup(cupId, 0);
          }
        });
      }
      this.loadCupProgress();
      this.ui.setCupProgress(this.cupProgress);
      this.ui.setMutedIcon(this.audio.isMuted());
      const itemIconSources = {};
      for (const [itemId, meta] of Object.entries(ITEMS)) {
        if (this.textures.exists(meta.textureKey)) {
          const srcImg = this.textures.get(meta.textureKey).getSourceImage();
          if (srcImg && "currentSrc" in srcImg) {
            const url = srcImg.currentSrc || srcImg.src;
            if (url && !url.startsWith("blob:")) {
              itemIconSources[itemId] = url;
            }
          }
        }
      }
      this.ui.registerItemIconSources(itemIconSources);
      this.spawnKarts(this.ui.getSelectedRacerId());
      this.resetDomKeys();
      window.addEventListener("keydown", this.onWindowKeyDown);
      window.addEventListener("keyup", this.onWindowKeyUp);
      window.addEventListener("blur", this.onWindowBlur);
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", () => {
        window.removeEventListener("keydown", this.onWindowKeyDown);
        window.removeEventListener("keyup", this.onWindowKeyUp);
        window.removeEventListener("blur", this.onWindowBlur);
        this.resetDomKeys();
        this.scale.off("resize", this.handleResize, this);
        this.online?.dispose();
        this.audio?.stopTrackBolero(false);
        this.titleParade?.destroy();
        this.splitRenderer?.destroy();
        this.tiendaWallLayer?.destroy();
        this.slpWallLayer?.destroy();
        this.mode7?.destroy();
        this.mode7P2?.destroy();
        setTouchControls(null);
      });
      this.ui.showAttract();
      this.ui.setStartReady(true);
      setTouchControls(null);
      this.handleResize();
      const loadingEl = document.getElementById("loading-screen");
      if (loadingEl) {
        loadingEl.classList.add("hidden");
      }
      this.syncVisuals(0.016);
      this.titleParade.update(0.016);
      this.registerGameHandle();
    }
    ensureParkLampTexture() {
      const key = "prop_park_lamp";
      if (this.textures.exists(key)) return;
      const canvasTex = this.textures.createCanvas(key, 64, 192);
      if (!canvasTex) return;
      const ctx = canvasTex.getContext();
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 64, 192);
      const grad = ctx.createRadialGradient(32, 34, 4, 32, 34, 30);
      grad.addColorStop(0, "rgba(254, 240, 138, 0.78)");
      grad.addColorStop(0.5, "rgba(250, 204, 21, 0.28)");
      grad.addColorStop(1, "rgba(250, 204, 21, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 68);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(20, 174, 24, 16);
      ctx.fillStyle = "#475569";
      ctx.fillRect(22, 176, 20, 4);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(24, 158, 16, 16);
      ctx.fillStyle = "#334155";
      ctx.fillRect(26, 160, 4, 12);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(28, 48, 8, 112);
      ctx.fillStyle = "#475569";
      ctx.fillRect(30, 50, 2, 108);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(20, 54, 24, 5);
      ctx.fillStyle = "#facc15";
      ctx.fillRect(25, 46, 14, 4);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(20, 20, 24, 26);
      ctx.fillStyle = "#fde047";
      ctx.fillRect(22, 22, 20, 22);
      ctx.fillStyle = "#fef9c3";
      ctx.fillRect(25, 24, 10, 16);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(31, 22, 2, 22);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(18, 16, 28, 5);
      ctx.fillRect(24, 11, 16, 5);
      ctx.fillRect(30, 6, 4, 5);
      canvasTex.refresh();
    }
    buildTrackBillboards() {
      for (const t of this.treeBillboards) {
        t.sprite.destroy();
        t.shadow.destroy();
      }
      this.treeBillboards = [];
      for (const s of this.sceneryBillboards) {
        s.sprite.destroy();
        s.shadow?.destroy();
      }
      this.sceneryBillboards = [];
      for (const b of this.itemBoxes) {
        b.gfx.destroy();
        b.shadow.destroy();
      }
      this.itemBoxes = [];
      for (const tree of this.track.trees) {
        const shadow = this.add.ellipse(0, 0, 44, 16, 727563, 0.38).setVisible(false);
        const texKey = tree.variant === "rich" ? "prop_tree_rich" : "tree_upright";
        const sprite = this.add.image(0, 0, texKey).setOrigin(0.5, 0.96).setVisible(false);
        this.treeBillboards.push({
          x: tree.x,
          y: tree.y,
          scale: tree.scale,
          texKey,
          sprite,
          shadow
        });
      }
      for (const stand of this.track.grandstands) {
        const shadow = this.add.ellipse(0, 0, 120, 26, 725536, 0.34).setVisible(false);
        const sprite = this.add.image(0, 0, "prop_grandstand").setOrigin(0.5, 0.96).setVisible(false);
        this.sceneryBillboards.push({
          x: stand.x,
          y: stand.y,
          worldH: 96 * stand.scale,
          texH: 216,
          texKey: "prop_grandstand",
          shadowW: 360,
          shadowH: 64,
          maxDepth: 2100,
          sprite,
          shadow
        });
      }
      for (const bush of this.track.bushes) {
        const shadow = this.add.ellipse(0, 0, 32, 12, 727563, 0.34).setVisible(false);
        const sprite = this.add.image(0, 0, "prop_bush").setOrigin(0.5, 0.94).setVisible(false);
        this.sceneryBillboards.push({
          x: bush.x,
          y: bush.y,
          worldH: 68 * bush.scale,
          texH: 256,
          texKey: "prop_bush",
          shadowW: 210,
          shadowH: 52,
          maxDepth: 1650,
          sprite,
          shadow
        });
      }
      for (const chev of this.track.chevrons) {
        const shadow = this.add.ellipse(0, 0, 26, 10, 725536, 0.32).setVisible(false);
        const sprite = this.add.image(0, 0, "prop_chevron").setOrigin(0.5, 0.96).setFlipX(chev.flipX).setVisible(false);
        this.sceneryBillboards.push({
          x: chev.x,
          y: chev.y,
          worldH: 34,
          texH: 256,
          texKey: "prop_chevron",
          flipX: chev.flipX,
          shadowW: 160,
          shadowH: 42,
          maxDepth: 1750,
          sprite,
          shadow
        });
      }
      for (const bar of this.track.barriers) {
        const sprite = this.add.image(0, 0, "prop_barrier").setOrigin(0.5, 0.96).setVisible(false);
        this.sceneryBillboards.push({
          x: bar.x,
          y: bar.y,
          worldH: 22,
          texH: 144,
          texKey: "prop_barrier",
          shadowW: 0,
          shadowH: 0,
          maxDepth: 1550,
          sprite,
          shadow: null
        });
      }
      for (const lamp of this.track.roadsideLamps) {
        const shadow = this.add.ellipse(0, 0, 20, 8, 727563, 0.34).setVisible(false);
        const sprite = this.add.image(0, 0, "prop_park_lamp").setOrigin(0.5, 0.96).setVisible(false);
        this.sceneryBillboards.push({
          x: lamp.x,
          y: lamp.y,
          worldH: 64,
          texH: 192,
          texKey: "prop_park_lamp",
          shadowW: 54,
          shadowH: 18,
          maxDepth: 1750,
          sprite,
          shadow
        });
      }
      for (const u of this.track.urbanProps) {
        let texKey = "prop_slp_streetlight";
        let worldH = 108 * u.scale;
        let texH = 256;
        let isPole = false;
        let shadowW = 280;
        let shadowH = 52;
        switch (u.kind) {
          case "house_a":
            texKey = "prop_slp_house_a";
            worldH = 118 * u.scale;
            texH = 256;
            break;
          case "house_b":
            texKey = "prop_slp_house_b";
            worldH = 68 * u.scale;
            texH = 128;
            break;
          case "streetlight":
            texKey = "prop_slp_streetlight";
            worldH = 108 * u.scale;
            texH = 256;
            isPole = true;
            shadowW = 75;
            shadowH = 24;
            break;
          case "seg1_fence_warehouse":
            texKey = "prop_slp_seg1_fence_warehouse";
            worldH = 172 * u.scale;
            texH = 256;
            shadowW = 340;
            shadowH = 56;
            break;
          case "seg1_white_truck":
            texKey = "prop_slp_seg1_white_truck";
            worldH = 110 * u.scale;
            texH = 512;
            shadowW = 240;
            shadowH = 50;
            break;
          case "seg1_white_building":
            texKey = "prop_slp_seg1_white_building";
            worldH = 142 * u.scale;
            texH = 256;
            shadowW = 340;
            shadowH = 54;
            break;
          case "seg1_stone_house":
            texKey = "prop_slp_seg1_stone_house";
            worldH = 148 * u.scale;
            texH = 256;
            shadowW = 300;
            shadowH = 54;
            break;
          case "seg1_utility_pole":
            texKey = "prop_slp_seg1_utility_pole";
            worldH = 136 * u.scale;
            texH = 256;
            isPole = true;
            shadowW = 68;
            shadowH = 22;
            break;
          case "seg3_food_cart":
            texKey = "prop_slp_seg3_food_cart";
            worldH = 62 * u.scale;
            texH = 256;
            shadowW = 190;
            shadowH = 44;
            break;
          case "car_red_suv":
            texKey = "prop_slp_car_red_suv";
            worldH = 52 * u.scale;
            texH = 256;
            shadowW = 220;
            shadowH = 48;
            break;
          case "car_red_beetle":
            texKey = "prop_slp_car_red_beetle";
            worldH = 46 * u.scale;
            texH = 256;
            shadowW = 200;
            shadowH = 46;
            break;
          case "car_blue_mini":
            texKey = "prop_slp_car_blue_mini";
            worldH = 46 * u.scale;
            texH = 256;
            shadowW = 200;
            shadowH = 46;
            break;
          case "car_sedan":
            texKey = "prop_slp_car_sedan";
            worldH = 46 * u.scale;
            texH = 256;
            shadowW = 210;
            shadowH = 46;
            break;
          case "car_dark_van":
            texKey = "prop_slp_dark_van";
            worldH = 52 * u.scale;
            texH = 256;
            shadowW = 220;
            shadowH = 48;
            break;
          case "car_white_suv":
            texKey = "prop_slp_white_suv";
            worldH = 52 * u.scale;
            texH = 220;
            shadowW = 220;
            shadowH = 48;
            break;
          case "school_bus":
            texKey = "prop_slp_school_bus";
            worldH = 74 * u.scale;
            texH = 248;
            shadowW = 250;
            shadowH = 56;
            break;
          case "alto_sign":
            texKey = "prop_slp_alto_sign";
            worldH = 66 * u.scale;
            texH = 256;
            isPole = true;
            shadowW = 54;
            shadowH = 18;
            break;
        }
        const shadow = isPole ? this.add.ellipse(0, 0, 18, 8, 725536, 0.28).setVisible(false) : this.add.ellipse(0, 0, 110, 24, 725536, 0.32).setVisible(false);
        const sprite = this.add.image(0, 0, texKey).setOrigin(0.5, 0.96).setFlipX(Boolean(u.flipX)).setVisible(false);
        this.sceneryBillboards.push({
          x: u.x,
          y: u.y,
          worldH,
          texH,
          texKey,
          flipX: Boolean(u.flipX),
          shadowW,
          shadowH,
          maxDepth: 2200,
          sprite,
          shadow
        });
      }
      for (const sign of this.track.turnSigns) {
        const shadow = this.add.ellipse(0, 0, 20, 8, 725536, 0.3).setVisible(false);
        const sprite = this.add.image(0, 0, "prop_slp_turn_sign").setOrigin(0.5, 0.96).setFlipX(sign.flipX).setVisible(false);
        this.sceneryBillboards.push({
          x: sign.x,
          y: sign.y,
          worldH: 48,
          texH: 256,
          texKey: "prop_slp_turn_sign",
          flipX: sign.flipX,
          shadowW: 90,
          shadowH: 28,
          maxDepth: 1800,
          sprite,
          shadow
        });
      }
      for (const c of this.track.cosmicProps) {
        const isPillar = c.kind === "star_pillar";
        const texKey = isPillar ? "prop_star_pillar" : "prop_cosmic_crystal";
        const sprite = this.add.image(0, 0, texKey).setOrigin(0.5, 0.96).setVisible(false);
        this.sceneryBillboards.push({
          x: c.x,
          y: c.y,
          worldH: isPillar ? 46 * c.scale : 112 * c.scale,
          texH: 256,
          texKey,
          shadowW: 0,
          shadowH: 0,
          maxDepth: isPillar ? 1900 : 2300,
          sprite,
          shadow: null
        });
      }
      for (const f of this.track.factoryProps) {
        const texKey = f.kind === "vat" ? "prop_constanzo_vat" : f.kind === "conveyor" ? "prop_constanzo_conveyor" : "prop_constanzo_sacks";
        const worldH = f.kind === "vat" ? 98 * f.scale : f.kind === "conveyor" ? 76 * f.scale : 72 * f.scale;
        const shadow = this.add.ellipse(0, 0, 96, 22, 2822662, 0.36).setVisible(false);
        const sprite = this.add.image(0, 0, texKey).setOrigin(0.5, 0.96).setFlipX(Boolean(f.flipX)).setVisible(false);
        this.sceneryBillboards.push({
          x: f.x,
          y: f.y,
          worldH,
          texH: 256,
          texKey,
          flipX: Boolean(f.flipX),
          shadowW: 210,
          shadowH: 46,
          maxDepth: 2200,
          sprite,
          shadow
        });
      }
      for (const tp of this.track.tiendaProps) {
        const texKey = tp.kind === "display_case" ? "prop_tienda_display_case" : tp.kind === "shelf" ? "prop_tienda_shelf" : tp.kind === "counter" ? "prop_tienda_counter" : tp.kind === "fountain" ? "prop_tienda_fountain" : tp.kind === "dispenser" ? "prop_tienda_dispenser" : tp.kind === "cone" ? "prop_tienda_cone" : "prop_tienda_candy";
        const isCone = tp.kind === "cone";
        const isCandy = tp.kind === "candy";
        const worldH = tp.kind === "shelf" ? 96 * tp.scale : tp.kind === "fountain" ? 84 * tp.scale : tp.kind === "dispenser" ? 70 * tp.scale : tp.kind === "display_case" ? 66 * tp.scale : tp.kind === "counter" ? 62 * tp.scale : isCone ? 28 * tp.scale : 16 * tp.scale;
        const texH = isCandy ? 128 : 256;
        const shadow = isCandy ? null : this.add.ellipse(0, 0, isCone ? 28 : 96, isCone ? 9 : 22, 2822662, 0.34).setVisible(false);
        const sprite = this.add.image(0, 0, texKey).setOrigin(0.5, isCandy ? 0.85 : 0.96).setFlipX(Boolean(tp.flipX)).setVisible(false);
        this.sceneryBillboards.push({
          x: tp.x,
          y: tp.y,
          worldH,
          texH,
          texKey,
          flipX: Boolean(tp.flipX),
          shadowW: isCone ? 52 : tp.kind === "display_case" || tp.kind === "counter" ? 230 : 175,
          shadowH: isCone ? 15 : 42,
          maxDepth: isCone || isCandy ? 1750 : 2200,
          sprite,
          shadow
        });
      }
      this.fierrerosTrainBillboard = null;
      for (const tp of this.track.tianguisProps) {
        const texKey = tp.kind === "books" ? "prop_fierreros_books" : tp.kind === "fruit" ? "prop_fierreros_fruit" : tp.kind === "clothes" ? "prop_fierreros_clothes" : "prop_fierreros_tires";
        const isTires = tp.kind === "tires";
        const worldH = isTires ? 30 * tp.scale : 84 * tp.scale;
        const shadow = this.add.ellipse(0, 0, isTires ? 36 : 98, isTires ? 10 : 24, 1841431, 0.36).setVisible(false);
        const sprite = this.add.image(0, 0, texKey).setOrigin(0.5, 0.96).setFlipX(Boolean(tp.flipX)).setVisible(false);
        this.sceneryBillboards.push({
          x: tp.x,
          y: tp.y,
          worldH,
          texH: 256,
          texKey,
          flipX: Boolean(tp.flipX),
          shadowW: isTires ? 58 : 196,
          shadowH: isTires ? 16 : 44,
          maxDepth: isTires ? 1850 : 2250,
          sprite,
          shadow
        });
      }
      if (this.track.theme === "tianguis_fierreros" && this.track.points.length > 0) {
        const pt0 = this.track.points[0];
        const railOff = this.track.roadHalfWidth + 18 + 34;
        const shadow = this.add.ellipse(0, 0, 128, 30, 988970, 0.44).setVisible(false);
        const sprite = this.add.image(0, 0, "prop_fierreros_train").setOrigin(0.5, 0.96).setVisible(false);
        this.fierrerosTrainBillboard = {
          x: pt0.x + pt0.nx * railOff,
          y: pt0.y + pt0.ny * railOff,
          worldH: 94,
          texH: 256,
          texKey: "prop_fierreros_train",
          shadowW: 220,
          shadowH: 48,
          maxDepth: 2350,
          sprite,
          shadow
        };
        this.sceneryBillboards.push(this.fierrerosTrainBillboard);
      }
      for (let i = 0; i < this.track.itemBoxSpawns.length; i++) {
        const sp = this.track.itemBoxSpawns[i];
        const shadow = this.add.ellipse(0, 0, 26, 10, 725536, 0.35).setVisible(false);
        const gfx = this.add.graphics().setVisible(false);
        this.itemBoxes.push({
          x: sp.x,
          y: sp.y,
          gfx,
          shadow,
          respawnTimer: 0,
          phase: i * 0.7
        });
      }
      for (const s of this.meteorCrystalSprites) {
        s.destroy();
      }
      this.meteorCrystalSprites = [];
      for (const h of this.track.cosmicHazards) {
        if (h.kind === "meteor_crystal") {
          const sprite = this.add.image(0, 0, "prop_cosmic_crystal").setOrigin(0.5, 0.92).setVisible(false);
          this.meteorCrystalSprites.push(sprite);
        }
      }
      this.tiendaWallLayer?.rebuildForTrack(this.track);
      this.slpWallLayer?.rebuildForTrack(this.track);
      this.spawnTrackStaticHazards();
      this.spawnTrackPanchis();
    }
    clearPanchisEntities() {
      for (const p of this.panchisEntities) {
        p.sprite?.destroy();
        p.shadow?.destroy();
        p.alertText?.destroy();
      }
      this.panchisEntities = [];
    }
    attachPanchisVisuals(p) {
      p.shadow = this.add.ellipse(0, 0, 36, 12, 725536, 0.42).setVisible(false);
      p.sprite = this.add.image(0, 0, "prop_panchis_pug").setOrigin(0.5, 0.94).setVisible(false);
      p.alertText = this.add.text(0, 0, "! ¡BARK!", {
        fontFamily: "Silkscreen, monospace",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#ff4d6d",
        stroke: "#0f172a",
        strokeThickness: 4
      }).setOrigin(0.5, 1).setVisible(false);
    }
    spawnTrackPanchis() {
      this.clearPanchisEntities();
      const sp = this.track.panchisSpawns[0];
      if (sp) {
        const entity = createTrackPanchis(sp, 0);
        this.attachPanchisVisuals(entity);
        this.panchisEntities.push(entity);
      }
    }
    spawnItemPanchis(kart) {
      for (const prev of this.panchisEntities) {
        for (let s = 0; s < 8; s++) {
          const ang = Math.PI * 2 * s / 8;
          this.spawnParticle(
            prev.x,
            prev.y,
            14,
            Math.cos(ang) * 75,
            Math.sin(ang) * 75,
            36,
            4.2,
            16707722,
            0.3
          );
        }
      }
      this.clearPanchisEntities();
      const cos = Math.cos(kart.angle);
      const sin = Math.sin(kart.angle);
      const startX = phaser_global_shim_default.Math.Clamp(kart.x + cos * 62, 90, this.track.worldWidth - 90);
      const startY = phaser_global_shim_default.Math.Clamp(kart.y + sin * 62, 90, this.track.worldHeight - 90);
      const entity = createItemPanchis(
        startX,
        startY,
        this.track,
        kart.config.id,
        ++this.panchisItemSeq
      );
      this.attachPanchisVisuals(entity);
      this.panchisEntities.push(entity);
    }
    spawnTrackStaticHazards() {
      for (let i = this.mudHazards.length - 1; i >= 0; i--) {
        if (this.mudHazards[i].persistent) {
          this.mudHazards[i].sprite.destroy();
          this.mudHazards.splice(i, 1);
        }
      }
      for (const pud of this.track.tiendaPuddles) {
        const sprite = this.add.image(0, 0, "prop_tienda_puddle").setOrigin(0.5, 0.72).setVisible(false);
        this.mudHazards.push({
          kind: "chocolate_puddle",
          x: pud.x,
          y: pud.y,
          ownerId: "__track__",
          graceTimer: 0,
          persistent: true,
          kartCooldowns: /* @__PURE__ */ new Map(),
          sprite
        });
      }
    }
    applyTrackSelection(trackId, notifyOnline) {
      if (this.selectedTrackId === trackId) return;
      this.selectedTrackId = trackId;
      this.audio.playSfx("click");
      this.track = new CircuitTrack(trackId);
      this.mode7.rebuildTrack(this.track);
      this.mode7P2.rebuildTrack(this.track, this.mode7.getSharedBuffers());
      this.buildTrackBillboards();
      if (notifyOnline && this.gameMode === "online" && this.online?.isHosting()) {
        this.online.setTrackId(trackId);
      }
      if (this.phase === "title") {
        this.spawnKarts(this.ui.getSelectedRacerId());
        this.syncVisuals(0.016);
      }
    }
    applyViewportLayout(width, height) {
      const isSplitRace = this.gameMode === "local" && (this.phase === "countdown" || this.phase === "playing" || this.phase === "gameover");
      if (isSplitRace) {
        const halfH = Math.floor(height * 0.5);
        this.mode7?.setViewport(0, 0, width, halfH);
        this.mode7?.setVisible(true);
        this.mode7P2?.setViewport(0, halfH, width, height - halfH);
        this.mode7P2?.setVisible(true);
        this.tiendaWallLayer?.setVisible(false);
        this.slpWallLayer?.setVisible(false);
        this.splitRenderer?.resize(width, height);
        this.splitRenderer?.setVisible(true);
        this.hideSinglePlayerBillboards();
      } else {
        this.mode7?.setViewport(0, 0, width, height);
        this.mode7?.setVisible(true);
        this.mode7P2?.setVisible(false);
        this.tiendaWallLayer?.setViewport(0, 0, width, height);
        this.tiendaWallLayer?.setVisible(this.track.theme === "tienda_constanzo");
        this.slpWallLayer?.setViewport(0, 0, width, height);
        this.slpWallLayer?.setVisible(this.track.theme === "urban_slp");
        this.splitRenderer?.setVisible(false);
      }
    }
    hideSinglePlayerBillboards() {
      this.rampGraphics?.clear();
      this.archGraphics.clear();
      this.cosmicHazardGfx?.clear();
      this.fxGraphics.clear();
      for (const s of this.meteorCrystalSprites) {
        s.setVisible(false);
      }
      for (const p of this.panchisEntities) {
        p.sprite?.setVisible(false);
        p.shadow?.setVisible(false);
        p.alertText?.setVisible(false);
      }
      for (const t of this.treeBillboards) {
        t.sprite.setVisible(false);
        t.shadow.setVisible(false);
      }
      for (const s of this.sceneryBillboards) {
        s.sprite.setVisible(false);
        s.shadow?.setVisible(false);
      }
      for (const b of this.itemBoxes) {
        b.gfx.clear();
        b.gfx.setVisible(false);
        b.shadow.setVisible(false);
      }
      for (const m of this.mudHazards) m.sprite.setVisible(false);
      for (const p of this.projectiles) p.sprite.setVisible(false);
      for (const k of this.karts) {
        k.sprite.setVisible(false);
        k.shadow.setVisible(false);
        k.shieldSprite.setVisible(false);
      }
    }
    spawnKarts(playerRacerId) {
      for (const k of this.karts) {
        k.sprite.destroy();
        k.shadow.destroy();
        k.shieldSprite.destroy();
      }
      this.karts = [];
      const activeRacers = this.ui ? this.ui.getVisibleRacers() : RACERS.filter((r) => !r.hidden);
      const p2RacerId = this.ui ? this.ui.getSelectedRacerP2Id() : activeRacers[1]?.id ?? activeRacers[0].id;
      const shufflePool = (arr) => {
        const copy = [...arr];
        for (let i = copy.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
      };
      const slots = [];
      const p1Cfg = activeRacers.find((r) => r.id === playerRacerId) ?? activeRacers[0];
      slots.push({ cfg: p1Cfg, isPlayer: true, playerSlot: 1 });
      if (this.gameMode === "local") {
        const p2Cfg = activeRacers.find((r) => r.id === p2RacerId) ?? activeRacers[1] ?? activeRacers[0];
        slots.push({ cfg: p2Cfg, isPlayer: true, playerSlot: 2 });
        const aiNeeded = Math.max(0, MAX_AI_RACE_RACERS - slots.length);
        if (this.cupMode && this.cupRosterIds.length > 0) {
          for (const rid of this.cupRosterIds) {
            if (slots.length >= MAX_AI_RACE_RACERS) break;
            if (rid === p1Cfg.id || rid === p2Cfg.id) continue;
            const cfg = activeRacers.find((r) => r.id === rid);
            if (cfg) slots.push({ cfg, isPlayer: false });
          }
        }
        if (slots.length < MAX_AI_RACE_RACERS) {
          const used = new Set(slots.map((s) => s.cfg.id));
          const aiPool = shufflePool(activeRacers.filter((r) => !used.has(r.id)));
          for (const r of aiPool.slice(0, aiNeeded - (slots.length - 2))) {
            slots.push({ cfg: r, isPlayer: false });
          }
        }
        if (this.cupMode && this.cupRosterIds.length === 0) {
          this.cupRosterIds = slots.map((s) => s.cfg.id);
        }
      } else if (this.gameMode === "online" && this.activeOnlinePeers.length > 0) {
        const usedIds = /* @__PURE__ */ new Set([p1Cfg.id]);
        for (const peer of this.activeOnlinePeers) {
          if (peer.peerId === this.online.localPeerId) continue;
          const cfg = RACERS.find((r) => r.id === peer.racerId) ?? activeRacers[0];
          usedIds.add(cfg.id);
          slots.push({
            cfg,
            isPlayer: false,
            remotePeerId: peer.peerId,
            remoteNickname: peer.nickname,
            outfitIdx: peer.outfitIndex
          });
        }
        const targetTotal = Math.max(slots.length, MAX_AI_RACE_RACERS);
        for (const r of activeRacers) {
          if (slots.length >= targetTotal) break;
          if (usedIds.has(r.id)) continue;
          slots.push({ cfg: r, isPlayer: false });
        }
      } else {
        const aiNeeded = Math.max(0, MAX_AI_RACE_RACERS - slots.length);
        if (this.cupMode && this.cupRosterIds.length > 0) {
          for (const rid of this.cupRosterIds) {
            if (slots.length >= MAX_AI_RACE_RACERS) break;
            if (rid === p1Cfg.id) continue;
            const cfg = activeRacers.find((r) => r.id === rid);
            if (cfg) slots.push({ cfg, isPlayer: false });
          }
        }
        if (slots.length < MAX_AI_RACE_RACERS) {
          const used = new Set(slots.map((s) => s.cfg.id));
          const aiPool = shufflePool(activeRacers.filter((r) => !used.has(r.id)));
          for (const r of aiPool.slice(0, aiNeeded - (slots.length - 1))) {
            slots.push({ cfg: r, isPlayer: false });
          }
        }
        if (this.cupMode && this.cupRosterIds.length === 0) {
          this.cupRosterIds = slots.map((s) => s.cfg.id);
        }
      }
      this.ui?.setTotalRacers(slots.length);
      const sf = this.track.points[this.track.startIndex];
      const totalRacers = slots.length;
      const gridSlots = slots.map((_, idx) => ({
        back: 48 + (totalRacers - 1 - idx) * 38,
        lat: idx % 2 === 0 ? -52 : 52
      }));
      const aiLanes = [0, -52, 46, -20, 24, -4, 34, -34, 12, -44, 40, -14, 28, -26, 18, -38, 8, -30];
      const aiSkills = [1, 0.96, 0.95, 0.93, 0.92, 0.91, 0.9, 0.89, 0.88, 0.87, 0.86, 0.85, 0.84, 0.83, 0.82, 0.81, 0.8, 0.79];
      slots.forEach((entry, idx) => {
        const cfg = entry.cfg;
        const slot = gridSlots[idx];
        const x = sf.x - sf.tx * slot.back + sf.nx * slot.lat;
        const y = sf.y - sf.ty * slot.back + sf.ny * slot.lat;
        const outfitIdx = entry.outfitIdx !== void 0 ? entry.outfitIdx : this.ui ? this.ui.getSelectedOutfitIndex(cfg.id) : 0;
        const outfit = getRacerOutfit(cfg, outfitIdx);
        const shadow = this.add.ellipse(0, 0, 56, 18, 725536, 0.42).setVisible(false);
        const sprite = this.add.image(0, 0, outfit.angles.backKey).setOrigin(0.5, 0.94).setVisible(false);
        const shieldSprite = this.add.image(0, 0, "item_shield").setOrigin(0.5, 0.5).setAlpha(0.68).setVisible(false);
        const q = this.track.query(x, y);
        this.karts.push({
          config: cfg,
          angles: outfit.angles,
          iconPath: outfit.iconPath,
          isPlayer: entry.isPlayer,
          playerSlot: entry.playerSlot,
          remotePeerId: entry.remotePeerId,
          remoteNickname: entry.remoteNickname,
          sprite,
          shadow,
          shieldSprite,
          x,
          y,
          vx: 0,
          vy: 0,
          angle: sf.angle,
          steerVisual: 0,
          visualSlip: 0,
          spinAngle: 0,
          bumpSpinVel: 0,
          perspectiveSector: 0,
          speed: 0,
          drifting: false,
          driftDir: 0,
          driftCharge: 0,
          driftStage: 0,
          hopTimer: 0,
          jumpZ: 0,
          jumpVz: 0,
          airborne: false,
          overGap: false,
          boostPadCooldown: 0,
          rampCooldown: 0,
          speedLineTimer: 0,
          cosmicHazardCooldown: 0,
          boostTimer: 0,
          shieldTimer: 0,
          starTimer: 0,
          shrinkTimer: 0,
          shrinkScale: 1,
          stunTimer: 0,
          offRoad: false,
          item: null,
          lap: 1,
          maxSector: 0,
          lastProgress: q.progress,
          progress: q.progress,
          finished: false,
          finishTime: 0,
          rank: slots.length - idx,
          aiLaneOffset: aiLanes[idx] ?? 0,
          aiSkill: aiSkills[idx] ?? 0.9,
          aiItemCooldown: 2 + idx * 0.8,
          sparkAccum: 0,
          rescueTimer: 0,
          rescueFlashTimer: 0,
          rescueZ: 0,
          rescueTargetX: x,
          rescueTargetY: y,
          rescueTargetAngle: sf.angle,
          rescueRepositioned: false,
          rescueFallMode: false
        });
      });
      const p1 = this.getPlayerKart(1);
      if (p1) {
        this.camAngle = p1.angle;
        this.camBackDist = CAM_BACK_DIST;
      }
      const p2 = this.getPlayerKart(2);
      if (p2) {
        this.camAngleP2 = p2.angle;
        this.camBackDistP2 = CAM_BACK_DIST;
      }
    }
    setPlayerRacer(racerId) {
      if (this.phase !== "title") return;
      this.spawnKarts(racerId);
    }
    openMainMenu() {
      if (this.phase !== "attract") return;
      if (document.activeElement instanceof HTMLElement && document.activeElement.tagName !== "INPUT") {
        document.activeElement.blur();
      }
      this.phase = "main_menu";
      this.audio.unlockAndStartBgm();
      this.audio.playSfx("click");
      this.titleParade?.setVisible(true);
      this.ui.showMainMenu();
    }
    returnToTitleScreen() {
      if (this.phase !== "main_menu") return;
      this.phase = "attract";
      this.audio.playSfx("click");
      this.titleParade?.setVisible(true);
      this.ui.showAttract();
      this.titleParade?.update(0.016);
    }
    /**
     * Modes are selected from the dedicated Main Menu (also accepts attract for script shortcuts).
     */
    selectModeFromMainMenu(mode) {
      if (this.phase !== "main_menu" && this.phase !== "attract") return;
      if (document.activeElement instanceof HTMLElement && document.activeElement.tagName !== "INPUT") {
        document.activeElement.blur();
      }
      this.gameMode = mode;
      this.audio.unlockAndStartBgm();
      this.audio.playSfx("click");
      this.titleParade?.setVisible(false);
      if (mode === "online") {
        this.phase = "online_lobby";
        this.applyViewportLayout(this.scale.width, this.scale.height);
        this.ui.showOnlineLobby(this.online.getSnapshot());
        return;
      }
      this.phase = "title";
      this.applyViewportLayout(this.scale.width, this.scale.height);
      this.spawnKarts(this.ui.getSelectedRacerId());
      this.ui.showTitle(mode);
      this.syncVisuals(0.016);
    }
    openModeOrTrackSelect() {
      if (this.phase !== "title") return;
      if (this.gameMode === "solo") {
        this.phase = "mode_select";
        this.audio.unlockAndStartBgm();
        this.audio.playSfx("click");
        this.ui.showSoloModeSelect();
        return;
      }
      this.openTrackSelect();
    }
    selectSoloSubMode(isCupMode) {
      if (this.phase !== "mode_select") return;
      this.audio.unlockAndStartBgm();
      this.audio.playSfx("click");
      this.ui.setTrackSelectionTab(isCupMode);
      this.phase = "track_select";
      this.ui.showTrackSelect();
    }
    returnToMainMenuFromModeSelect() {
      if (this.phase !== "mode_select") return;
      this.phase = "main_menu";
      this.audio.playSfx("click");
      this.applyViewportLayout(this.scale.width, this.scale.height);
      this.titleParade?.setVisible(true);
      this.ui.showMainMenu();
      this.titleParade?.update(0.016);
    }
    handleTrackSelectBack() {
      if (this.gameMode === "solo") {
        this.phase = "mode_select";
        this.audio.playSfx("click");
        this.ui.showSoloModeSelect();
        return;
      }
      this.returnToTitle();
    }
    openTrackSelect() {
      if (this.phase !== "title" && this.phase !== "mode_select") return;
      this.phase = "track_select";
      this.audio.unlockAndStartBgm();
      this.audio.playSfx("click");
      this.ui.showTrackSelect();
    }
    returnToAttract() {
      if (this.phase !== "title" && this.phase !== "online_lobby") return;
      this.online?.leaveRoom(false);
      this.phase = "main_menu";
      this.audio.playSfx("click");
      this.applyViewportLayout(this.scale.width, this.scale.height);
      this.titleParade?.setVisible(true);
      this.ui.showMainMenu();
      this.titleParade?.update(0.016);
    }
    loadCupProgress() {
      try {
        const raw = window.localStorage?.getItem(STORAGE_CUP_PROGRESS_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        const validIds = new Set(CUPS.map((c) => c.id));
        const wonCups = Array.isArray(parsed.wonCups) ? parsed.wonCups.filter((id) => typeof id === "string" && validIds.has(id)) : [];
        const bestPoints = {};
        if (parsed.bestPoints && typeof parsed.bestPoints === "object") {
          for (const [k, v] of Object.entries(parsed.bestPoints)) {
            if (validIds.has(k) && typeof v === "number" && Number.isFinite(v)) {
              bestPoints[k] = v;
            }
          }
        }
        const allStandardWon = STANDARD_CUP_IDS.every((id) => wonCups.includes(id));
        this.cupProgress = {
          wonCups,
          bestPoints,
          polvoCosmicoUnlocked: Boolean(parsed.polvoCosmicoUnlocked) || allStandardWon
        };
      } catch {
      }
    }
    saveCupProgress() {
      try {
        window.localStorage?.setItem(STORAGE_CUP_PROGRESS_KEY, JSON.stringify(this.cupProgress));
      } catch {
      }
    }
    startCup(cupId) {
      const cup = CUPS.find((c) => c.id === cupId);
      if (!cup) return;
      if (cup.unlockable && !this.cupProgress.polvoCosmicoUnlocked) return;
      this.cupMode = true;
      this.activeCupId = cup.id;
      this.cupRaceIndex = 0;
      this.cupRosterIds = [];
      this.cupPoints.clear();
      const firstTrack = cup.tracks[0] ?? "pradera";
      this.ui.selectTrack(firstTrack, false);
      this.applyTrackSelection(firstTrack, false);
      this.startRace();
    }
    advanceCupRace() {
      if (!this.cupMode || !this.activeCupId) {
        this.startRace();
        return;
      }
      const cup = CUPS.find((c) => c.id === this.activeCupId);
      if (!cup) {
        this.startRace();
        return;
      }
      if (this.gameMode === "online") {
        if (!this.online?.isHosting()) {
          return;
        }
        const nextIdx2 = this.cupRaceIndex + 1;
        if (nextIdx2 >= cup.tracks.length) {
          this.online.setCup(cup.id, 0);
          const payload2 = this.online.startOnlineRace();
          if (payload2) this.startOnlineRaceFromPayload(payload2);
          return;
        }
        this.online.setCup(cup.id, nextIdx2);
        const payload = this.online.startOnlineRace();
        if (payload) this.startOnlineRaceFromPayload(payload);
        return;
      }
      const nextIdx = this.cupRaceIndex + 1;
      if (nextIdx >= cup.tracks.length) {
        this.startCup(cup.id);
        return;
      }
      this.cupRaceIndex = nextIdx;
      const nextTrack = cup.tracks[nextIdx];
      this.ui.selectTrack(nextTrack, false);
      this.applyTrackSelection(nextTrack, false);
      this.startRace();
    }
    returnToAttractFromRace() {
      this.racePaused = false;
      this.paused = false;
      this.phase = "main_menu";
      this.online?.leaveRoom(false);
      this.activeOnlinePeers = [];
      this.remotePackets.clear();
      this.cupMode = false;
      this.activeCupId = null;
      this.cupRaceIndex = 0;
      this.cupRosterIds = [];
      this.cupPoints.clear();
      this.lastRaceStandings = [];
      this.audio.stopTrackBolero(true);
      this.audio.playSfx("click");
      this.audio.updateEngine(0, false, false);
      setTouchControls(null);
      for (const m of this.mudHazards) m.sprite.destroy();
      this.mudHazards = [];
      for (const p of this.projectiles) p.sprite.destroy();
      this.projectiles = [];
      this.particles = [];
      this.lightningBolts = [];
      this.lightningFlashTimer = 0;
      this.fxGraphics.clear();
      this.applyViewportLayout(this.scale.width, this.scale.height);
      this.spawnKarts(this.ui.getSelectedRacerId());
      this.titleParade?.setVisible(true);
      this.ui.showMainMenu();
      this.titleParade?.update(0.016);
    }
    returnToOnlineLobby() {
      this.racePaused = false;
      this.paused = false;
      this.phase = "online_lobby";
      this.cupMode = false;
      this.activeCupId = null;
      this.cupRaceIndex = 0;
      this.cupRosterIds = [];
      this.audio.stopTrackBolero(true);
      this.audio.playSfx("click");
      this.audio.updateEngine(0, false, false);
      this.titleParade?.setVisible(false);
      setTouchControls(null);
      for (const m of this.mudHazards) m.sprite.destroy();
      this.mudHazards = [];
      for (const p of this.projectiles) p.sprite.destroy();
      this.projectiles = [];
      this.particles = [];
      this.lightningBolts = [];
      this.lightningFlashTimer = 0;
      this.fxGraphics.clear();
      this.applyViewportLayout(this.scale.width, this.scale.height);
      this.ui.showOnlineLobby(this.online.getSnapshot());
    }
    returnToTitle() {
      this.racePaused = false;
      this.paused = false;
      this.phase = "title";
      this.cupMode = false;
      this.activeCupId = null;
      this.cupRaceIndex = 0;
      this.cupRosterIds = [];
      this.cupPoints.clear();
      this.audio.stopTrackBolero(true);
      this.audio.playSfx("click");
      this.audio.updateEngine(0, false, false);
      this.titleParade?.setVisible(false);
      setTouchControls(null);
      for (const m of this.mudHazards) m.sprite.destroy();
      this.mudHazards = [];
      for (const p of this.projectiles) p.sprite.destroy();
      this.projectiles = [];
      this.particles = [];
      this.lightningBolts = [];
      this.lightningFlashTimer = 0;
      this.fxGraphics.clear();
      this.applyViewportLayout(this.scale.width, this.scale.height);
      this.spawnKarts(this.ui.getSelectedRacerId());
      this.ui.showTitle(this.gameMode);
    }
    enableRaceTouchControls() {
      if (this.gameMode === "local") {
        setTouchControls(null);
        return;
      }
      setTouchControls({
        dpad: "arrows",
        a: { label: "ACELERAR", key: "W" },
        b: { label: "DERRAPE", key: "Space" },
        x: { label: "OBJETO", key: "E" }
      });
    }
    toggleRacePause() {
      if (this.phase !== "playing" && this.phase !== "countdown") return;
      this.setRacePaused(!this.racePaused);
    }
    setRacePaused(paused) {
      if (paused && this.phase !== "playing" && this.phase !== "countdown") return;
      if (this.racePaused === paused) return;
      this.racePaused = paused;
      this.paused = paused;
      this.audio.playSfx("click");
      if (paused) {
        this.resetDomKeys();
        this.audio.updateEngine(0, false, false);
        setTouchControls(null);
        this.ui.showPause(true, this.gameMode);
      } else {
        this.ui.showPause(false, this.gameMode);
        if (this.phase === "playing" || this.phase === "countdown") {
          this.enableRaceTouchControls();
        }
      }
    }
    startOnlineRaceFromPayload(payload) {
      this.gameMode = "online";
      this.activeOnlinePeers = payload.peers;
      this.remotePackets.clear();
      const cupId = payload.cupId ?? null;
      const cup = cupId ? CUPS.find((c) => c.id === cupId) : void 0;
      if (cup) {
        this.cupMode = true;
        this.activeCupId = cup.id;
        this.cupRaceIndex = Math.max(0, Math.min(payload.cupRaceIndex ?? 0, cup.tracks.length - 1));
        if (this.cupRaceIndex === 0) {
          this.cupPoints.clear();
        }
        this.cupRosterIds = payload.peers.map((p) => p.racerId);
      } else {
        this.cupMode = false;
        this.activeCupId = null;
        this.cupRaceIndex = 0;
        this.cupRosterIds = [];
        this.cupPoints.clear();
      }
      const cupTrack = cup ? cup.tracks[this.cupRaceIndex] : void 0;
      const targetTrack = cupTrack ?? payload.trackId;
      if (targetTrack && targetTrack !== this.selectedTrackId) {
        this.ui.selectTrack(targetTrack, false);
        this.applyTrackSelection(targetTrack, false);
      }
      this.startRace();
      if (typeof payload.countdownMs === "number" && payload.countdownMs > 0) {
        this.countdownTimer = phaser_global_shim_default.Math.Clamp(payload.countdownMs / 1e3, 0.9, 5);
        this.lastCountdownStep = Math.min(3, Math.max(1, Math.ceil(this.countdownTimer / 0.9)));
      }
    }
    spawnRemoteItemEvent(packet) {
      if (this.phase !== "playing") return;
      if (packet.item === "lightning") {
        const caster = this.karts.find(
          (k) => k.remotePeerId === packet.peerId || k.config.id === packet.racerId
        );
        this.triggerLightningStrike(packet.racerId, caster);
        return;
      }
      if (packet.item === "mud" || packet.item === "wrapper") {
        const isWrapper = packet.item === "wrapper";
        const sprite = this.add.image(0, 0, isWrapper ? "item_wrapper" : "item_mud").setOrigin(0.5, isWrapper ? 0.72 : 0.7).setVisible(false);
        this.mudHazards.push({
          kind: isWrapper ? "wrapper" : "mud",
          x: packet.x,
          y: packet.y,
          ownerId: packet.racerId,
          graceTimer: 0.7,
          sprite
        });
      } else if (packet.item === "acorn" || packet.item === "book") {
        const speed = packet.item === "book" ? 640 : 690;
        const sprite = this.add.image(0, 0, packet.item === "book" ? "item_book_open1" : "item_acorn").setOrigin(0.5, 0.5).setVisible(false);
        this.projectiles.push({
          kind: packet.item,
          x: packet.x,
          y: packet.y,
          z: packet.item === "book" ? 10 : 7,
          vx: Math.cos(packet.angle) * speed,
          vy: Math.sin(packet.angle) * speed,
          vz: packet.item === "book" ? 85 : 0,
          ownerId: packet.racerId,
          life: 3.5,
          sprite
        });
      }
    }
    startRace(racerId) {
      if (racerId) {
        this.ui.selectRacer(racerId);
      }
      this.racePaused = false;
      this.paused = false;
      this.resetDomKeys();
      this.audio.playTrackBolero(this.selectedTrackId);
      this.audio.playSfx("click");
      this.titleParade?.setVisible(false);
      for (const m of this.mudHazards) m.sprite.destroy();
      this.mudHazards = [];
      this.spawnTrackStaticHazards();
      this.spawnTrackPanchis();
      for (const p of this.projectiles) p.sprite.destroy();
      this.projectiles = [];
      this.particles = [];
      this.lightningBolts = [];
      this.lightningFlashTimer = 0;
      this.fxGraphics.clear();
      for (const box of this.itemBoxes) {
        box.respawnTimer = 0;
      }
      this.spawnKarts(this.ui.getSelectedRacerId());
      this.lastRaceStandings = [];
      this.phase = "countdown";
      this.countdownTimer = 2.7;
      this.lastCountdownStep = 3;
      this.raceTime = 0;
      this.localFinishGraceTimer = -1;
      this.lastStreetName = "";
      this.prevDriftHeld = false;
      this.prevItemPressed = false;
      this.prevDriftHeldP2 = false;
      this.prevItemPressedP2 = false;
      this.applyViewportLayout(this.scale.width, this.scale.height);
      const activeCup = this.cupMode && this.activeCupId ? CUPS.find((c) => c.id === this.activeCupId) : void 0;
      const cupBadgeText = activeCup ? `${activeCup.name} • ${this.cupRaceIndex + 1}/${activeCup.tracks.length}` : void 0;
      this.ui.showRaceHud(this.gameMode, this.online?.getRoomCode(), cupBadgeText);
      this.ui.hideBanner();
      this.ui.showSemaphore(3);
      this.audio.playRaceStartFanfare();
      this.audio.playCountdownBeep(3);
      if (this.track.theme === "urban_slp") {
        this.ui.showToast("INICIO: GARCÍA DIEGO 130 • SAN LUIS POTOSÍ", 2200, 1);
      }
      this.enableRaceTouchControls();
    }
    getPlayerKart(slot = 1) {
      return this.karts.find((k) => k.isPlayer && (k.playerSlot ?? 1) === slot);
    }
    readGamepadPause() {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const pad of pads) {
        if (!pad) continue;
        if (pad.buttons[9]?.pressed) return true;
        break;
      }
      return false;
    }
    update(_time, delta) {
      const gpPause = this.readGamepadPause();
      const gpPauseJustDown = gpPause && !this.prevGamepadPause;
      this.prevGamepadPause = gpPause;
      if (this.phase === "playing" || this.phase === "countdown") {
        if (phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.esc) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.p) || gpPauseJustDown) {
          this.toggleRacePause();
        }
      }
      if (this.paused || this.orientationBlocked) return;
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.elapsedClock += dt;
      if (this.phase === "attract") {
        this.titleParade.update(dt);
        const gp = this.readGamepad(0);
        if (phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.enter) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.space) || gp.accel) {
          this.openMainMenu();
        }
        return;
      }
      if (this.phase === "main_menu") {
        this.titleParade.update(dt);
        const gp = this.readGamepad(0);
        if (phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.left) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.a) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.up) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.w)) {
          this.audio.playSfx("click");
          this.ui.stepModeFocus(-1);
        } else if (phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.right) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.d) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.down) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.s)) {
          this.audio.playSfx("click");
          this.ui.stepModeFocus(1);
        } else if (phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.enter) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.space) || gp.accel) {
          this.ui.confirmFocusedMode();
        } else if (phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.esc)) {
          this.returnToTitleScreen();
        }
        return;
      }
      if (this.phase === "online_lobby") {
        if (phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.esc)) {
          const activeTag = document.activeElement?.tagName;
          if (activeTag !== "INPUT") {
            this.online.leaveRoom(false);
            this.returnToAttractFromRace();
          }
        }
        return;
      }
      if (this.phase === "title") {
        if (phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.r) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.tab)) {
          this.ui.toggleSelectedOutfit();
        } else if (phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.enter) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.space)) {
          this.openModeOrTrackSelect();
          return;
        } else if (phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.esc)) {
          this.returnToAttract();
          return;
        }
      }
      if (this.phase === "mode_select") {
        if (phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.left) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.a) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.right) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.d)) {
          this.audio.playSfx("click");
          this.ui.stepSoloModeFocus(1);
        } else if (phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.enter) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.space)) {
          this.ui.confirmSoloMode();
          return;
        } else if (phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.esc)) {
          this.returnToMainMenuFromModeSelect();
          return;
        }
        return;
      }
      if (this.phase === "track_select") {
        if (phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.up) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.w) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.left) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.a)) {
          this.ui.stepTrackSelection(-1);
        } else if (phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.down) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.s) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.right) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.d)) {
          this.ui.stepTrackSelection(1);
        } else if (phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.enter) || phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.space)) {
          if (this.ui.isCupModeSelected()) {
            this.startCup(this.ui.getSelectedCupId());
          } else {
            this.cupMode = false;
            this.activeCupId = null;
            this.cupRaceIndex = 0;
            this.cupRosterIds = [];
            this.cupPoints.clear();
            this.startRace();
          }
          return;
        } else if (phaser_global_shim_default.Input.Keyboard.JustDown(this.keys.esc)) {
          this.handleTrackSelectBack();
          return;
        }
        return;
      }
      if (this.phase === "countdown") {
        this.countdownTimer -= dt;
        const step = Math.ceil(this.countdownTimer / 0.9);
        if (step < this.lastCountdownStep && step > 0) {
          this.lastCountdownStep = step;
          const clampedStep = step === 3 ? 3 : step === 2 ? 2 : 1;
          this.ui.showSemaphore(clampedStep);
          this.audio.playCountdownBeep(clampedStep);
        }
        if (this.countdownTimer <= 0) {
          this.phase = "playing";
          this.ui.showSemaphore("go", 950);
          this.audio.playRaceGoHorn();
        } else {
          const p1Rev = this.keys.up.isDown || this.keys.w.isDown || this.domKeys.accelW || this.domKeys.accelUp || this.readGamepad(0).accel;
          this.audio.updateCountdownRev(p1Rev, true);
        }
        this.updateItemBoxes(dt);
        this.syncVisuals(dt);
        this.syncHud();
        return;
      }
      if (this.phase === "playing") {
        this.raceTime += dt;
        if (this.gameMode === "local" && this.localFinishGraceTimer > 0) {
          this.localFinishGraceTimer -= dt;
          if (this.localFinishGraceTimer <= 0) {
            this.onPlayerFinished();
            return;
          }
        }
      }
      for (const kart of this.karts) {
        if (kart.remotePeerId && this.phase === "playing") {
          this.updateRemotePeerKart(kart, dt);
          continue;
        }
        if (kart.rescueTimer > 0) {
          this.updateKartRescue(kart, dt);
          continue;
        }
        if (this.phase === "title" || !kart.isPlayer || kart.finished) {
          this.updateAiKart(kart, dt);
        } else if (this.phase === "playing") {
          this.updatePlayerKart(kart, dt, kart.playerSlot ?? 1);
        }
        this.integrateKart(kart, dt);
      }
      if (this.phase === "playing" && this.gameMode === "online" && this.online?.isActive()) {
        const p1 = this.getPlayerKart(1);
        if (p1) {
          this.online.sendKartState({
            racerId: p1.config.id,
            x: p1.x,
            y: p1.y,
            vx: p1.vx,
            vy: p1.vy,
            angle: p1.angle,
            speed: p1.speed,
            steerVisual: p1.steerVisual,
            visualSlip: p1.visualSlip,
            spinAngle: p1.spinAngle,
            drifting: p1.drifting,
            driftStage: p1.driftStage,
            hopTimer: p1.hopTimer,
            boostTimer: p1.boostTimer,
            shieldTimer: p1.shieldTimer,
            starTimer: p1.starTimer,
            shrinkTimer: p1.shrinkTimer,
            stunTimer: p1.stunTimer,
            heldItem: p1.item,
            lap: p1.lap,
            progress: p1.progress,
            finished: p1.finished,
            finishTime: p1.finishTime
          });
        }
      }
      this.resolveKartCollisions();
      this.updateItemBoxes(dt);
      this.updateProjectiles(dt);
      this.updateMudHazards(dt);
      this.updateCosmicHazards();
      this.updatePanchisEntities(dt);
      this.updateParticles(dt);
      this.updateStandings();
      this.syncVisuals(dt);
      this.syncHud();
    }
    updateRemotePeerKart(kart, dt) {
      const packet = kart.remotePeerId ? this.remotePackets.get(kart.remotePeerId) : void 0;
      if (!packet) {
        this.updateAiKart(kart, dt);
        this.integrateKart(kart, dt);
        return;
      }
      const lerp = Math.min(1, dt * 14);
      kart.x = phaser_global_shim_default.Math.Linear(kart.x, packet.x, lerp);
      kart.y = phaser_global_shim_default.Math.Linear(kart.y, packet.y, lerp);
      kart.vx = packet.vx;
      kart.vy = packet.vy;
      kart.angle = wrapAngle2(kart.angle + angleDiff2(packet.angle, kart.angle) * lerp);
      kart.speed = packet.speed;
      kart.steerVisual = packet.steerVisual;
      kart.visualSlip = packet.visualSlip;
      kart.spinAngle = packet.spinAngle;
      kart.drifting = packet.drifting;
      kart.driftStage = packet.driftStage;
      kart.hopTimer = packet.hopTimer;
      kart.boostTimer = packet.boostTimer;
      kart.shieldTimer = packet.shieldTimer;
      kart.starTimer = packet.starTimer ?? 0;
      kart.shrinkTimer = packet.shrinkTimer ?? 0;
      const targetScale = kart.shrinkTimer > 0 ? kart.shrinkTimer < 1 ? 0.55 + Math.sin(this.elapsedClock * 26) * 0.045 : 0.55 : 1;
      kart.shrinkScale = phaser_global_shim_default.Math.Linear(kart.shrinkScale, targetScale, Math.min(1, dt * 11));
      kart.stunTimer = packet.stunTimer;
      kart.lap = packet.lap;
      kart.progress = packet.progress;
      kart.finished = packet.finished;
      kart.finishTime = packet.finishTime;
      this.emitKartEffects(kart, dt);
    }
    readGamepad(padIndex = 0) {
      const out = { steer: 0, accel: false, brake: false, drift: false, item: false };
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const connected = Array.from(pads).filter((p) => Boolean(p));
      const pad = connected[padIndex];
      if (!pad) return out;
      const ax = pad.axes[0] ?? 0;
      if (Math.abs(ax) > 0.2) out.steer = ax;
      if (pad.buttons[14]?.pressed) out.steer = -1;
      if (pad.buttons[15]?.pressed) out.steer = 1;
      if (pad.buttons[0]?.pressed || pad.buttons[7]?.pressed) out.accel = true;
      if (pad.buttons[1]?.pressed || pad.buttons[6]?.pressed) out.brake = true;
      if (pad.buttons[4]?.pressed || pad.buttons[5]?.pressed) out.drift = true;
      if (pad.buttons[2]?.pressed || pad.buttons[3]?.pressed) out.item = true;
      return out;
    }
    updatePlayerKart(kart, dt, slot = 1) {
      const isLocalSplit = this.gameMode === "local";
      const gp = this.readGamepad(slot - 1);
      let steer = gp.steer;
      let accel = gp.accel;
      let brake = gp.brake;
      let driftHeld = gp.drift;
      let itemPressed = gp.item;
      if (isLocalSplit && slot === 1) {
        if (this.keys.a.isDown) steer = -1;
        else if (this.keys.d.isDown) steer = 1;
        accel = accel || this.keys.w.isDown;
        brake = brake || this.keys.s.isDown;
        driftHeld = driftHeld || this.keys.space.isDown;
        itemPressed = itemPressed || this.keys.e.isDown || this.keys.space.isDown;
      } else if (isLocalSplit && slot === 2) {
        if (this.keys.left.isDown) steer = -1;
        else if (this.keys.right.isDown) steer = 1;
        accel = accel || this.keys.up.isDown;
        brake = brake || this.keys.down.isDown;
        driftHeld = driftHeld || this.keys.shift.isDown;
        itemPressed = itemPressed || this.keys.enter.isDown;
      } else {
        if (this.keys.left.isDown || this.keys.a.isDown || this.domKeys.left) steer = -1;
        else if (this.keys.right.isDown || this.keys.d.isDown || this.domKeys.right) steer = 1;
        accel = accel || this.keys.up.isDown || this.keys.w.isDown || this.domKeys.accelW || this.domKeys.accelUp;
        brake = brake || this.keys.down.isDown || this.keys.s.isDown || this.domKeys.brake;
        driftHeld = driftHeld || this.keys.space.isDown || this.keys.shift.isDown || this.domKeys.drift;
        itemPressed = itemPressed || this.keys.e.isDown || this.keys.x.isDown || this.keys.space.isDown || this.domKeys.item || this.domKeys.space;
      }
      kart.steerVisual = phaser_global_shim_default.Math.Linear(kart.steerVisual, steer, Math.min(1, dt * 12));
      const prevItem = slot === 2 ? this.prevItemPressedP2 : this.prevItemPressed;
      if (itemPressed && !prevItem) {
        this.triggerPlayerItem(slot);
      }
      if (slot === 2) this.prevItemPressedP2 = itemPressed;
      else this.prevItemPressed = itemPressed;
      const prevDrift = slot === 2 ? this.prevDriftHeldP2 : this.prevDriftHeld;
      if (kart.stunTimer > 0) {
        kart.drifting = false;
        kart.driftCharge = 0;
        kart.driftStage = 0;
        if (slot === 2) this.prevDriftHeldP2 = driftHeld;
        else this.prevDriftHeld = driftHeld;
        return;
      }
      if (!kart.airborne && driftHeld && !prevDrift) {
        kart.hopTimer = 0.16;
        this.audio.playSfx("hop", { volume: 0.5 });
        if (kart.speed > 130 && Math.abs(steer) > 0.1) {
          kart.drifting = true;
          kart.driftDir = Math.sign(steer);
          kart.driftCharge = 0;
          kart.driftStage = 0;
        }
      }
      if (!kart.airborne && driftHeld && !kart.drifting && kart.speed > 140 && Math.abs(steer) > 0.1) {
        kart.drifting = true;
        kart.driftDir = Math.sign(steer);
        kart.driftCharge = 0;
        kart.driftStage = 0;
      }
      if (!driftHeld && kart.drifting) {
        if (kart.driftStage >= 2) {
          this.applyBoost(kart, 1.35);
          this.ui.showToast("¡SÚPER MINI-TURBO!", 900, slot);
        } else if (kart.driftStage === 1) {
          this.applyBoost(kart, 0.78);
          this.ui.showToast("¡MINI-TURBO!", 750, slot);
        }
        kart.drifting = false;
        kart.driftDir = 0;
        kart.driftCharge = 0;
        kart.driftStage = 0;
      }
      if (slot === 2) this.prevDriftHeldP2 = driftHeld;
      else this.prevDriftHeld = driftHeld;
      const maxSpd = this.getEffectiveMaxSpeed(kart);
      const hasPowerSpeed = kart.boostTimer > 0 || kart.starTimer > 0;
      if (accel) {
        kart.speed += kart.config.accel * (hasPowerSpeed ? 1.75 : 1) * dt;
      } else if (brake) {
        if (kart.speed > 20) {
          kart.speed -= 520 * dt;
        } else {
          kart.speed -= 210 * dt;
        }
      } else {
        kart.speed *= Math.pow(0.28, dt);
        if (Math.abs(kart.speed) < 6) kart.speed = 0;
      }
      if (hasPowerSpeed) {
        kart.speed = Math.max(kart.speed, maxSpd * 0.92);
      }
      kart.speed = phaser_global_shim_default.Math.Clamp(kart.speed, -140, maxSpd);
      const speedFactor = phaser_global_shim_default.Math.Clamp(Math.abs(kart.speed) / 140, 0.25, 1);
      const reverseSign = kart.speed < -5 ? -1 : 1;
      if (!kart.airborne && kart.drifting && kart.speed > 95) {
        const emergencyMult = brake ? 1.45 : 1;
        const steerBias = kart.driftDir * 0.52 + steer * 0.44;
        kart.angle = wrapAngle2(kart.angle + steerBias * kart.config.turnRate * 0.92 * emergencyMult * dt);
        kart.visualSlip = phaser_global_shim_default.Math.Linear(kart.visualSlip, kart.driftDir * 0.34 * emergencyMult, dt * 10);
        const chargeRate = (0.85 + Math.max(0, steer * kart.driftDir) * 0.55) * (brake ? 1.2 : 1);
        kart.driftCharge += dt * chargeRate;
        const prevStage = kart.driftStage;
        if (kart.driftCharge >= 1.25) kart.driftStage = 2;
        else if (kart.driftCharge >= 0.55) kart.driftStage = 1;
        if (kart.driftStage > prevStage) {
          this.audio.playSfx("drift_spark", {
            volume: 0.65,
            rate: kart.driftStage === 2 ? 1.28 : 1
          });
        }
      } else {
        if (kart.airborne) {
          kart.drifting = false;
          kart.driftCharge = 0;
          kart.driftStage = 0;
        } else {
          kart.drifting = false;
          kart.driftCharge = 0;
          kart.driftStage = 0;
        }
        const airTurnMult = kart.airborne ? 0.34 : 0.85;
        kart.angle = wrapAngle2(kart.angle + steer * kart.config.turnRate * airTurnMult * speedFactor * reverseSign * dt);
        kart.visualSlip = phaser_global_shim_default.Math.Linear(kart.visualSlip, 0, dt * 10);
      }
    }
    updateAiKart(kart, dt) {
      if (kart.stunTimer > 0) {
        kart.drifting = false;
        return;
      }
      const q = this.track.query(kart.x, kart.y);
      const n = this.track.points.length;
      const lookAhead = 7;
      const targetIdx = (q.index + lookAhead) % n;
      const targetPt = this.track.points[targetIdx];
      const maxSafeLat = Math.max(22, targetPt.halfWidth * 0.56);
      let desiredLat = phaser_global_shim_default.Math.Clamp(kart.aiLaneOffset, -maxSafeLat, maxSafeLat);
      let lockedToRamp = false;
      if (this.track.jumpRamps.length > 0) {
        for (const ramp of this.track.jumpRamps) {
          const ahead = (ramp.trackIndex - q.index + n) % n;
          if (ahead >= 1 && ahead <= 22) {
            desiredLat = ramp.latOffset;
            lockedToRamp = true;
            break;
          }
        }
      }
      if (!lockedToRamp && this.track.boostPads.length > 0) {
        for (const pad of this.track.boostPads) {
          const ahead = (pad.trackIndex - q.index + n) % n;
          if (ahead >= 2 && ahead <= 16) {
            const latDelta = Math.abs(pad.latOffset - desiredLat);
            if (latDelta < 88 || pad.mega) {
              const aimWeight = pad.mega ? 0.92 : Math.min(0.85, kart.aiSkill * 0.82);
              desiredLat = phaser_global_shim_default.Math.Linear(desiredLat, pad.latOffset, aimWeight);
              break;
            }
          }
        }
      }
      if (!lockedToRamp && this.liveCosmicHazards.length > 0) {
        for (const h of this.liveCosmicHazards) {
          const ahead = (h.spec.trackIndex - q.index + n) % n;
          if (ahead >= 1 && ahead <= 14) {
            if (h.spec.kind === "energy_gate" && h.activeSide !== 0) {
              desiredLat = -h.activeSide * (h.halfWidth * 0.45);
              break;
            } else if (h.spec.kind === "meteor_crystal" || h.spec.kind === "orbit_star") {
              const hLat = (h.x - h.trackX) * h.nx + (h.y - h.trackY) * h.ny;
              if (Math.abs(desiredLat - hLat) < h.radius + 26) {
                const dodgeDir = hLat >= 0 ? -1 : 1;
                desiredLat = phaser_global_shim_default.Math.Clamp(hLat + dodgeDir * (h.radius + 42), -maxSafeLat, maxSafeLat);
                break;
              }
            }
          }
        }
      }
      const target = this.track.getPointAtOffset(targetIdx, desiredLat);
      const desiredAngle = Math.atan2(target.y - kart.y, target.x - kart.x);
      const diff = angleDiff2(desiredAngle, kart.angle);
      let paceMult = kart.aiSkill;
      const player = this.getPlayerKart();
      if (this.phase === "playing" && player && !kart.isPlayer) {
        const kartProg = kart.lap - 1 + kart.progress;
        const playerProg = player.lap - 1 + player.progress;
        const gap = kartProg - playerProg;
        if (gap > 0.16) paceMult *= 0.91;
        else if (gap < -0.14) paceMult *= 1.07;
      } else if (this.phase === "title") {
        paceMult = 0.82;
      }
      const sharpTurn = !kart.airborne && Math.abs(diff) > 0.42 && kart.speed > 240;
      kart.drifting = sharpTurn;
      kart.driftDir = sharpTurn ? Math.sign(diff) : 0;
      kart.visualSlip = phaser_global_shim_default.Math.Linear(kart.visualSlip, sharpTurn ? kart.driftDir * 0.28 : 0, dt * 8);
      const turnAmt = phaser_global_shim_default.Math.Clamp(diff * 3.4, -1, 1);
      kart.steerVisual = phaser_global_shim_default.Math.Linear(kart.steerVisual, turnAmt, Math.min(1, dt * 8));
      const airMult = kart.airborne ? 0.35 : sharpTurn ? 1.18 : 1;
      kart.angle = wrapAngle2(kart.angle + turnAmt * kart.config.turnRate * airMult * dt);
      const cornerSlow = Math.abs(diff) > 0.65 && !lockedToRamp ? 0.84 : 1;
      const maxSpd = this.getEffectiveMaxSpeed(kart) * paceMult * cornerSlow;
      kart.speed += kart.config.accel * 0.95 * dt;
      if (kart.boostTimer > 0) {
        kart.speed = Math.max(kart.speed, maxSpd * 1.15);
      }
      kart.speed = phaser_global_shim_default.Math.Clamp(kart.speed, 0, maxSpd);
      if (this.phase === "playing" && !kart.isPlayer && kart.item) {
        kart.aiItemCooldown -= dt;
        if (kart.aiItemCooldown <= 0) {
          this.activateItem(kart);
          kart.aiItemCooldown = 2.4 + Math.random() * 2.2;
        }
      }
    }
    getEffectiveMaxSpeed(kart) {
      let maxSpd = kart.config.topSpeed;
      if (this.track.theme === "cosmic_arcoiris") {
        maxSpd *= 1.06;
      }
      if (kart.starTimer > 0) {
        maxSpd += 185;
      } else if (kart.boostTimer > 0) {
        maxSpd += 185;
      } else if (kart.offRoad) {
        maxSpd *= 0.56;
      }
      if (kart.shrinkTimer > 0 && kart.starTimer <= 0) {
        maxSpd *= 0.72;
      }
      return maxSpd;
    }
    integrateKart(kart, dt) {
      if (kart.hopTimer > 0) kart.hopTimer = Math.max(0, kart.hopTimer - dt);
      if (kart.boostTimer > 0) kart.boostTimer = Math.max(0, kart.boostTimer - dt);
      if (kart.shieldTimer > 0) kart.shieldTimer = Math.max(0, kart.shieldTimer - dt);
      if (kart.starTimer > 0) kart.starTimer = Math.max(0, kart.starTimer - dt);
      if (kart.rescueFlashTimer > 0) kart.rescueFlashTimer = Math.max(0, kart.rescueFlashTimer - dt);
      if (kart.boostPadCooldown > 0) kart.boostPadCooldown = Math.max(0, kart.boostPadCooldown - dt);
      if (kart.rampCooldown > 0) kart.rampCooldown = Math.max(0, kart.rampCooldown - dt);
      if (kart.speedLineTimer > 0) kart.speedLineTimer = Math.max(0, kart.speedLineTimer - dt);
      if (kart.cosmicHazardCooldown > 0) {
        kart.cosmicHazardCooldown = Math.max(0, kart.cosmicHazardCooldown - dt);
      }
      const JUMP_GRAVITY = 310;
      if (kart.airborne || kart.jumpZ > 0 || kart.jumpVz > 0) {
        const prevVz = kart.jumpVz;
        kart.jumpZ += kart.jumpVz * dt;
        kart.jumpVz -= JUMP_GRAVITY * dt;
        if (kart.jumpZ <= 0) {
          kart.jumpZ = 0;
          kart.jumpVz = 0;
          kart.airborne = false;
          kart.hopTimer = Math.max(kart.hopTimer, 0.12);
          if (kart.isPlayer && this.phase === "playing") {
            this.audio.playJumpLand();
            if (prevVz < -150) {
              this.cameras.main.shake(120, 5e-3);
              navigator.vibrate?.(16);
            }
          }
          for (let s = 0; s < 8; s++) {
            const ang = Math.PI * 2 * s / 8;
            this.spawnParticle(
              kart.x,
              kart.y,
              4,
              Math.cos(ang) * 85,
              Math.sin(ang) * 85,
              26,
              3.8,
              s % 2 === 0 ? 2282478 : 16638023,
              0.26
            );
          }
        }
      }
      const wasShrunk = kart.shrinkTimer > 0;
      if (kart.shrinkTimer > 0) {
        kart.shrinkTimer = Math.max(0, kart.shrinkTimer - dt);
        if (kart.shrinkTimer <= 0 && wasShrunk) {
          kart.hopTimer = Math.max(kart.hopTimer, 0.14);
          if (kart.isPlayer && this.phase === "playing") {
            this.audio.playGrowBack();
            this.ui.showToast("¡TAMAÑO NORMAL RECUPERADO!", 950, kart.playerSlot ?? 1);
          }
          for (let s = 0; s < 8; s++) {
            const ang = Math.PI * 2 * s / 8;
            this.spawnParticle(
              kart.x,
              kart.y,
              10,
              Math.cos(ang) * 75,
              Math.sin(ang) * 75,
              36,
              4,
              16707722,
              0.28
            );
          }
        }
      }
      const targetShrinkScale = kart.shrinkTimer > 0 ? kart.shrinkTimer < 1 ? 0.55 + Math.sin(this.elapsedClock * 26) * 0.045 : 0.55 : 1;
      kart.shrinkScale = phaser_global_shim_default.Math.Linear(
        kart.shrinkScale,
        targetShrinkScale,
        Math.min(1, dt * (kart.shrinkTimer > 0 ? 12 : 9.5))
      );
      if (kart.stunTimer > 0) {
        kart.stunTimer = Math.max(0, kart.stunTimer - dt);
        kart.speed *= Math.pow(0.18, dt);
        kart.spinAngle = wrapAngle2(kart.spinAngle + dt * 11.8);
        kart.bumpSpinVel = 0;
        if (kart.stunTimer <= 0) {
          kart.spinAngle = 0;
          kart.visualSlip = 0;
        }
      } else {
        if (Math.abs(kart.bumpSpinVel) > 0.01 || Math.abs(kart.spinAngle) > 0.01) {
          kart.spinAngle = wrapAngle2(kart.spinAngle + kart.bumpSpinVel * dt);
          kart.bumpSpinVel *= Math.pow(0.06, dt);
          kart.spinAngle = phaser_global_shim_default.Math.Linear(kart.spinAngle, 0, Math.min(1, dt * 6.5));
          if (Math.abs(kart.spinAngle) < 0.02 && Math.abs(kart.bumpSpinVel) < 0.05) {
            kart.spinAngle = 0;
            kart.bumpSpinVel = 0;
          }
        }
      }
      const moveAngle = kart.angle - kart.visualSlip * (kart.stunTimer > 0 ? 0 : 0.35);
      const targetVx = Math.cos(moveAngle) * kart.speed;
      const targetVy = Math.sin(moveAngle) * kart.speed;
      const grip = kart.airborne ? 2.2 : kart.drifting ? 6.5 : 13;
      kart.vx = phaser_global_shim_default.Math.Linear(kart.vx, targetVx, Math.min(1, grip * dt));
      kart.vy = phaser_global_shim_default.Math.Linear(kart.vy, targetVy, Math.min(1, grip * dt));
      const nextX = kart.x + kart.vx * dt;
      const nextY = kart.y + kart.vy * dt;
      const hitWorldEdge = nextX <= 88 || nextX >= this.track.worldWidth - 88 || nextY <= 88 || nextY >= this.track.worldHeight - 88;
      kart.x = phaser_global_shim_default.Math.Clamp(nextX, 70, this.track.worldWidth - 70);
      kart.y = phaser_global_shim_default.Math.Clamp(nextY, 70, this.track.worldHeight - 70);
      if (kart.jumpZ <= 8 && kart.boostPadCooldown <= 0 && this.track.boostPads.length > 0) {
        for (const pad of this.track.boostPads) {
          const dx = kart.x - pad.x;
          const dy = kart.y - pad.y;
          const along = dx * pad.tx + dy * pad.ty;
          const lat = dx * pad.nx + dy * pad.ny;
          if (Math.abs(along) <= pad.halfLen + 14 && Math.abs(lat) <= pad.halfWidth + 14) {
            kart.boostPadCooldown = 0.38;
            const dur = pad.mega ? 1.45 : 1.05;
            kart.boostTimer = Math.max(kart.boostTimer, dur);
            const surge = this.getEffectiveMaxSpeed(kart) + (pad.mega ? 85 : 55);
            kart.speed = Math.max(kart.speed, surge);
            kart.vx = Math.cos(kart.angle) * kart.speed;
            kart.vy = Math.sin(kart.angle) * kart.speed;
            kart.speedLineTimer = Math.max(kart.speedLineTimer, pad.mega ? 0.95 : 0.65);
            const burstCols = pad.mega ? [16723603, 16347926, 16638023, 16777215] : [2282478, 4906624, 16638023, 16777215];
            for (let s = 0; s < 10; s++) {
              const spread = (Math.random() - 0.5) * 1.1;
              const bAng = kart.angle + Math.PI + spread;
              this.spawnParticle(
                kart.x - Math.cos(kart.angle) * 14,
                kart.y - Math.sin(kart.angle) * 14,
                6 + Math.random() * 6,
                Math.cos(bAng) * (95 + Math.random() * 85),
                Math.sin(bAng) * (95 + Math.random() * 85),
                28 + Math.random() * 24,
                4.4,
                burstCols[s % burstCols.length],
                0.3
              );
            }
            if (kart.isPlayer && this.phase === "playing") {
              this.audio.playBoostPad(Boolean(pad.mega));
              navigator.vibrate?.(pad.mega ? 26 : 18);
            }
            break;
          }
        }
      }
      if (kart.jumpZ <= 8 && kart.rampCooldown <= 0 && this.track.jumpRamps.length > 0) {
        for (const ramp of this.track.jumpRamps) {
          const dx = kart.x - ramp.x;
          const dy = kart.y - ramp.y;
          const along = dx * ramp.tx + dy * ramp.ty;
          const lat = dx * ramp.nx + dy * ramp.ny;
          if (Math.abs(along) <= ramp.halfLen + 12 && Math.abs(lat) <= ramp.halfWidth + 10) {
            kart.rampCooldown = 0.65;
            kart.airborne = true;
            kart.drifting = false;
            kart.driftCharge = 0;
            kart.driftStage = 0;
            const speedRatio = phaser_global_shim_default.Math.Clamp(Math.abs(kart.speed) / 360, 0.85, 1.18);
            kart.jumpVz = ramp.launchVz * speedRatio;
            kart.jumpZ = Math.max(kart.jumpZ, 6);
            kart.boostTimer = Math.max(kart.boostTimer, ramp.isMega ? 1.25 : 0.85);
            const launchSpd = Math.max(
              kart.speed + ramp.boostSpeed,
              this.getEffectiveMaxSpeed(kart) + (ramp.isMega ? 75 : 40)
            );
            kart.speed = launchSpd;
            kart.vx = Math.cos(kart.angle) * kart.speed;
            kart.vy = Math.sin(kart.angle) * kart.speed;
            kart.speedLineTimer = Math.max(kart.speedLineTimer, ramp.isMega ? 1.1 : 0.7);
            for (let s = 0; s < 14; s++) {
              const ang = Math.PI * 2 * s / 14;
              this.spawnParticle(
                kart.x,
                kart.y,
                10,
                Math.cos(ang) * 105,
                Math.sin(ang) * 105,
                52 + Math.random() * 28,
                5,
                RAINBOW_STAR_TINTS[s % RAINBOW_STAR_TINTS.length],
                0.42
              );
            }
            if (kart.isPlayer && this.phase === "playing") {
              this.audio.playJumpLaunch(Boolean(ramp.isMega));
              navigator.vibrate?.(ramp.isMega ? 32 : 20);
              if (ramp.isMega) {
                this.ui.showToast("¡SALTO ESTELAR!", 950, kart.playerSlot ?? 1);
              }
            }
            break;
          }
        }
      }
      for (const tree of this.track.trees) {
        const dx = kart.x - tree.x;
        const dy = kart.y - tree.y;
        const minDist = 24 + 42 * tree.scale;
        const distSq = dx * dx + dy * dy;
        if (distSq < minDist * minDist && distSq > 0.01) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;
          kart.x = tree.x + nx * minDist;
          kart.y = tree.y + ny * minDist;
          const impactSpd = Math.abs(kart.speed);
          kart.speed *= 0.55;
          if (impactSpd > 65 && kart.stunTimer <= 0) {
            const cross = Math.cos(kart.angle) * ny - Math.sin(kart.angle) * nx;
            const spinSign = cross >= 0 ? 1 : -1;
            kart.bumpSpinVel = spinSign * Math.min(12.5, 5.5 + impactSpd * 0.018);
            kart.hopTimer = Math.max(kart.hopTimer, 0.14);
            if (kart.isPlayer) {
              this.audio.playSfx("hit", { volume: 0.45, rate: 1.2 });
            }
          }
        }
      }
      let q = this.track.query(kart.x, kart.y);
      if (this.track.theme === "tienda_constanzo" || this.track.theme === "urban_slp") {
        const wallExtra = this.track.theme === "tienda_constanzo" ? TIENDA_WALL_OFFSET_EXTRA : SLP_WALL_OFFSET_EXTRA;
        const maxCorridorLat = this.track.roadHalfWidth + CURB_WIDTH + wallExtra - 18;
        if (Math.abs(q.signedOffset) > maxCorridorLat) {
          const sideSign = Math.sign(q.signedOffset) || 1;
          const pt = this.track.points[q.index];
          kart.x = pt.x + pt.nx * sideSign * maxCorridorLat;
          kart.y = pt.y + pt.ny * sideSign * maxCorridorLat;
          const outNx = pt.nx * sideSign;
          const outNy = pt.ny * sideSign;
          const outwardVel = kart.vx * outNx + kart.vy * outNy;
          if (outwardVel > 0) {
            kart.vx -= outNx * outwardVel * 1.15;
            kart.vy -= outNy * outwardVel * 1.15;
          }
          kart.speed *= 0.88;
          if (outwardVel > 58 && kart.stunTimer <= 0) {
            kart.hopTimer = Math.max(kart.hopTimer, 0.1);
            if (kart.isPlayer) {
              this.audio.playSfx("hit", { volume: 0.34, rate: 1.32 });
            }
            for (let s = 0; s < 4; s++) {
              this.spawnParticle(
                kart.x + outNx * 10,
                kart.y + outNy * 10,
                8,
                -outNx * (40 + Math.random() * 45) + (Math.random() - 0.5) * 40,
                -outNy * (40 + Math.random() * 45) + (Math.random() - 0.5) * 40,
                26 + Math.random() * 20,
                3.4,
                s % 2 === 0 ? 16638023 : 16115404,
                0.22
              );
            }
          }
          q = this.track.query(kart.x, kart.y);
        }
      }
      kart.overGap = q.isGap;
      kart.offRoad = !kart.airborne && !q.onRoad;
      if ((this.phase === "playing" || this.phase === "title") && !kart.finished) {
        const fellIntoChasm = this.track.theme === "cosmic_arcoiris" && q.isGap && kart.jumpZ < 8;
        const edgeLimit = q.hasGuardrail ? q.halfWidth + CURB_WIDTH + 18 : q.halfWidth + 8;
        const fellOffRainbow = this.track.theme === "cosmic_arcoiris" && !q.isGap && q.dist > edgeLimit && kart.jumpZ < 10;
        const tooFarOffTrack = q.dist > q.halfWidth + 320;
        if (fellIntoChasm || fellOffRainbow || tooFarOffTrack || hitWorldEdge) {
          this.triggerKartRescue(kart, q, fellIntoChasm || fellOffRainbow);
          return;
        }
      }
      const sector = Math.min(3, Math.floor(q.progress * 4));
      if (sector === kart.maxSector + 1) {
        kart.maxSector = sector;
      }
      if (this.phase === "playing" && !kart.finished && kart.lastProgress > 0.8 && q.progress < 0.2 && kart.maxSector >= 2) {
        kart.lap += 1;
        kart.maxSector = 0;
        if (kart.lap > TOTAL_LAPS) {
          kart.finished = true;
          kart.finishTime = this.raceTime;
          if (kart.isPlayer) {
            this.onPlayerFinished();
          }
        } else if (kart.isPlayer) {
          this.audio.playSfx("lap");
          const msg = kart.lap === TOTAL_LAPS ? "¡ÚLTIMA VUELTA!" : `¡VUELTA ${kart.lap} / ${TOTAL_LAPS}!`;
          this.ui.showBanner(msg, 1200, kart.lap === TOTAL_LAPS ? "#fb923c" : "#ffe066");
        }
      }
      kart.lastProgress = q.progress;
      kart.progress = q.progress;
      this.emitKartEffects(kart, dt);
    }
    triggerKartRescue(kart, q, fallMode) {
      const safePt = this.track.findSafeRescuePoint(q.index);
      kart.rescueTimer = 0.92;
      kart.rescueRepositioned = false;
      kart.rescueFallMode = fallMode;
      kart.rescueZ = 0;
      kart.jumpZ = 0;
      kart.jumpVz = 0;
      kart.airborne = false;
      kart.overGap = false;
      kart.rescueTargetX = safePt.x;
      kart.rescueTargetY = safePt.y;
      kart.rescueTargetAngle = safePt.angle;
      kart.drifting = false;
      kart.driftDir = 0;
      kart.driftCharge = 0;
      kart.driftStage = 0;
      kart.stunTimer = 0;
      kart.bumpSpinVel = 0;
      kart.visualSlip = 0;
      kart.steerVisual = 0;
      kart.speed *= fallMode ? 0.35 : 0.2;
      if (kart.isPlayer && this.phase === "playing") {
        this.audio.playSfx("hop", { volume: 0.72, rate: fallMode ? 0.72 : 0.9 });
        if (this.gameMode !== "local" || (kart.playerSlot ?? 1) === 1) {
          this.ui.showBanner("¡RESCATE EN PISTA!", 850, "#38bdf8");
        }
      }
    }
    updateKartRescue(kart, dt) {
      if (kart.hopTimer > 0) kart.hopTimer = Math.max(0, kart.hopTimer - dt);
      if (kart.boostTimer > 0) kart.boostTimer = Math.max(0, kart.boostTimer - dt);
      if (kart.shieldTimer > 0) kart.shieldTimer = Math.max(0, kart.shieldTimer - dt);
      if (kart.starTimer > 0) kart.starTimer = Math.max(0, kart.starTimer - dt);
      if (kart.shrinkTimer > 0) kart.shrinkTimer = Math.max(0, kart.shrinkTimer - dt);
      kart.shrinkScale = phaser_global_shim_default.Math.Linear(
        kart.shrinkScale,
        kart.shrinkTimer > 0 ? 0.55 : 1,
        Math.min(1, dt * 10)
      );
      const dropPhaseDur = 0.56;
      const prePhaseDur = 0.36;
      kart.rescueTimer = Math.max(0, kart.rescueTimer - dt);
      if (kart.rescueTimer > dropPhaseDur) {
        const t1 = phaser_global_shim_default.Math.Clamp(1 - (kart.rescueTimer - dropPhaseDur) / prePhaseDur, 0, 1);
        if (kart.rescueFallMode) {
          kart.rescueZ = -34 * t1 * t1;
          kart.spinAngle = wrapAngle2(kart.spinAngle + dt * 9.5);
          kart.x = phaser_global_shim_default.Math.Clamp(kart.x + kart.vx * dt * 0.35, 30, this.track.worldWidth - 30);
          kart.y = phaser_global_shim_default.Math.Clamp(kart.y + kart.vy * dt * 0.35, 30, this.track.worldHeight - 30);
        } else {
          kart.rescueZ = 44 * Math.sin(t1 * Math.PI * 0.5);
        }
        return;
      }
      if (!kart.rescueRepositioned) {
        kart.rescueRepositioned = true;
        kart.x = kart.rescueTargetX;
        kart.y = kart.rescueTargetY;
        kart.angle = kart.rescueTargetAngle;
        kart.vx = 0;
        kart.vy = 0;
        kart.speed = 0;
        kart.spinAngle = 0;
        kart.offRoad = false;
        kart.rescueZ = 56;
        const q = this.track.query(kart.x, kart.y);
        kart.lastProgress = q.progress;
        kart.progress = q.progress;
        for (let i = 0; i < 10; i++) {
          const ang = Math.PI * 2 * i / 10;
          this.spawnParticle(
            kart.x,
            kart.y,
            28,
            Math.cos(ang) * 75,
            Math.sin(ang) * 75,
            24,
            4.2,
            i % 2 === 0 ? 3718648 : 16638023,
            0.35
          );
        }
      }
      const t2 = phaser_global_shim_default.Math.Clamp(1 - kart.rescueTimer / dropPhaseDur, 0, 1);
      const easeOut = 1 - (1 - t2) * (1 - t2);
      kart.rescueZ = 56 * (1 - easeOut);
      kart.angle = kart.rescueTargetAngle;
      if (kart.rescueTimer <= 0) {
        kart.rescueTimer = 0;
        kart.rescueZ = 0;
        kart.rescueRepositioned = false;
        kart.rescueFallMode = false;
        kart.hopTimer = 0.14;
        kart.rescueFlashTimer = 1.15;
        if (kart.isPlayer && this.phase === "playing") {
          this.audio.playSfx("hop", { volume: 0.58, rate: 1.25 });
        }
        for (let i = 0; i < 8; i++) {
          const ang = Math.PI * 2 * i / 8;
          this.spawnParticle(
            kart.x,
            kart.y,
            6,
            Math.cos(ang) * 65,
            Math.sin(ang) * 65,
            36,
            3.8,
            8246268,
            0.28
          );
        }
      }
    }
    emitKartEffects(kart, dt) {
      const cos = Math.cos(kart.angle);
      const sin = Math.sin(kart.angle);
      const rx = -sin;
      const ry = cos;
      const rearX = kart.x - cos * 16;
      const rearY = kart.y - sin * 16;
      const leftX = rearX - rx * 11;
      const leftY = rearY - ry * 11;
      const rightX = rearX + rx * 11;
      const rightY = rearY + ry * 11;
      if (kart.drifting && kart.speed > 120 && kart.stunTimer <= 0) {
        kart.sparkAccum += dt;
        if (kart.sparkAccum >= 0.032) {
          kart.sparkAccum = 0;
          const sparkColor = kart.driftStage >= 2 ? 16743168 : kart.driftStage === 1 ? 3718648 : 16707722;
          for (const [sx, sy] of [
            [leftX, leftY],
            [rightX, rightY]
          ]) {
            this.spawnParticle(
              sx,
              sy,
              4,
              -cos * (45 + Math.random() * 45) + (Math.random() - 0.5) * 65,
              -sin * (45 + Math.random() * 45) + (Math.random() - 0.5) * 65,
              24 + Math.random() * 28,
              kart.driftStage >= 2 ? 4.2 : 3,
              sparkColor,
              0.24
            );
          }
        }
      }
      if (kart.starTimer > 0) {
        for (let i = 0; i < 2; i++) {
          const col = RAINBOW_STAR_TINTS[Math.floor(Math.random() * RAINBOW_STAR_TINTS.length)];
          this.spawnParticle(
            kart.x + (Math.random() - 0.5) * 26,
            kart.y + (Math.random() - 0.5) * 26,
            6 + Math.random() * 14,
            -cos * (55 + Math.random() * 65) + (Math.random() - 0.5) * 70,
            -sin * (55 + Math.random() * 65) + (Math.random() - 0.5) * 70,
            24 + Math.random() * 26,
            5.2,
            col,
            0.32
          );
        }
      }
      if (kart.shrinkTimer > 0 && Math.random() < 0.24) {
        this.spawnParticle(
          kart.x + (Math.random() - 0.5) * 18,
          kart.y + (Math.random() - 0.5) * 18,
          5 + Math.random() * 8,
          (Math.random() - 0.5) * 55,
          (Math.random() - 0.5) * 55,
          24 + Math.random() * 18,
          3.2,
          Math.random() < 0.5 ? 16638023 : 3718648,
          0.22
        );
      }
      if (kart.boostTimer > 0) {
        const colors = [16733986, 16761095, 16773494];
        this.spawnParticle(
          rearX + (Math.random() - 0.5) * 8,
          rearY + (Math.random() - 0.5) * 8,
          6,
          -cos * (70 + Math.random() * 60) + (Math.random() - 0.5) * 28,
          -sin * (70 + Math.random() * 60) + (Math.random() - 0.5) * 28,
          14 + Math.random() * 18,
          4.6,
          colors[Math.floor(Math.random() * colors.length)],
          0.2
        );
      }
      if (kart.offRoad && Math.abs(kart.speed) > 90 && Math.random() < 0.35) {
        this.spawnParticle(
          rearX + (Math.random() - 0.5) * 14,
          rearY + (Math.random() - 0.5) * 14,
          3,
          (Math.random() - 0.5) * 40,
          (Math.random() - 0.5) * 40,
          22 + Math.random() * 16,
          3.5,
          4906624,
          0.28
        );
      }
    }
    spawnParticle(x, y, z, vx, vy, vz, size, color, life) {
      if (this.particles.length > 160) return;
      this.particles.push({ x, y, z, vx, vy, vz, size, color, life, maxLife: life });
    }
    resolveKartCollisions() {
      for (let i = 0; i < this.karts.length; i++) {
        for (let j = i + 1; j < this.karts.length; j++) {
          const a = this.karts[i];
          const b = this.karts[j];
          if (a.rescueTimer > 0 || b.rescueTimer > 0 || a.rescueFlashTimer > 0 || b.rescueFlashTimer > 0) {
            continue;
          }
          const minDist = 38 * Math.max(0.65, (a.shrinkScale + b.shrinkScale) * 0.5);
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < minDist * minDist && dSq > 0.01) {
            const dist = Math.sqrt(dSq);
            const overlap = (minDist - dist) * 0.52;
            const nx = dx / dist;
            const ny = dy / dist;
            if (a.starTimer > 0 && b.starTimer <= 0) {
              b.x += nx * (overlap * 2.4 + 14);
              b.y += ny * (overlap * 2.4 + 14);
              b.vx += nx * 210;
              b.vy += ny * 210;
              if (b.stunTimer <= 0) {
                this.stunKart(b, 1.35);
              }
              for (let s = 0; s < 10; s++) {
                const ang = Math.PI * 2 * s / 10;
                this.spawnParticle(
                  b.x,
                  b.y,
                  12,
                  Math.cos(ang) * 115,
                  Math.sin(ang) * 115,
                  46,
                  5,
                  RAINBOW_STAR_TINTS[s % RAINBOW_STAR_TINTS.length],
                  0.35
                );
              }
              continue;
            }
            if (b.starTimer > 0 && a.starTimer <= 0) {
              a.x -= nx * (overlap * 2.4 + 14);
              a.y -= ny * (overlap * 2.4 + 14);
              a.vx -= nx * 210;
              a.vy -= ny * 210;
              if (a.stunTimer <= 0) {
                this.stunKart(a, 1.35);
              }
              for (let s = 0; s < 10; s++) {
                const ang = Math.PI * 2 * s / 10;
                this.spawnParticle(
                  a.x,
                  a.y,
                  12,
                  Math.cos(ang) * 115,
                  Math.sin(ang) * 115,
                  46,
                  5,
                  RAINBOW_STAR_TINTS[s % RAINBOW_STAR_TINTS.length],
                  0.35
                );
              }
              continue;
            }
            const sep = (minDist - dist) * 0.5;
            a.x -= nx * sep;
            a.y -= ny * sep;
            b.x += nx * sep;
            b.y += ny * sep;
            const pushStrength = Math.min(24, 10 + sep * 1.4);
            a.vx -= nx * pushStrength;
            a.vy -= ny * pushStrength;
            b.vx += nx * pushStrength;
            b.vy += ny * pushStrength;
            const avgSpeed = (a.speed + b.speed) * 0.5;
            a.speed = phaser_global_shim_default.Math.Linear(a.speed, avgSpeed, 0.14) * 0.988;
            b.speed = phaser_global_shim_default.Math.Linear(b.speed, avgSpeed, 0.14) * 0.988;
            const aSide = Math.cos(a.angle) * ny - Math.sin(a.angle) * nx;
            const bSide = Math.cos(b.angle) * -ny - Math.sin(b.angle) * -nx;
            if (a.stunTimer <= 0 && Math.abs(a.bumpSpinVel) < 2.2) {
              const dirA = aSide >= 0 ? -1 : 1;
              a.bumpSpinVel = dirA * 2.4;
              a.visualSlip = phaser_global_shim_default.Math.Clamp(a.visualSlip + dirA * 0.08, -0.55, 0.55);
            }
            if (b.stunTimer <= 0 && Math.abs(b.bumpSpinVel) < 2.2) {
              const dirB = bSide >= 0 ? -1 : 1;
              b.bumpSpinVel = dirB * 2.4;
              b.visualSlip = phaser_global_shim_default.Math.Clamp(b.visualSlip + dirB * 0.08, -0.55, 0.55);
            }
            const mx = (a.x + b.x) * 0.5;
            const my = (a.y + b.y) * 0.5;
            for (let s = 0; s < 3; s++) {
              const ang = Math.random() * Math.PI * 2;
              this.spawnParticle(mx, my, 6, Math.cos(ang) * 58, Math.sin(ang) * 58, 16, 3, 16707722, 0.18);
            }
          }
        }
      }
    }
    updateItemBoxes(dt) {
      for (const box of this.itemBoxes) {
        if (box.respawnTimer > 0) {
          box.respawnTimer -= dt;
          continue;
        }
        box.phase += dt * 3.4;
        if (this.phase !== "playing") continue;
        for (const kart of this.karts) {
          if (Math.hypot(kart.x - box.x, kart.y - box.y) < 38) {
            box.respawnTimer = 4.5;
            for (let s = 0; s < 10; s++) {
              const ang = Math.PI * 2 * s / 10;
              this.spawnParticle(
                box.x,
                box.y,
                14,
                Math.cos(ang) * 95,
                Math.sin(ang) * 95,
                45,
                4.6,
                RAINBOW_STAR_TINTS[s % RAINBOW_STAR_TINTS.length],
                0.34
              );
            }
            if (!kart.item) {
              let chosen;
              const rareRoll = Math.random();
              if (rareRoll < 0.05) {
                chosen = "panchis";
              } else if (kart.rank >= 3) {
                const r = Math.random();
                if (r < 0.28) chosen = "tea";
                else if (r < 0.5) chosen = "chocolate";
                else if (r < 0.72) chosen = "lightning";
                else chosen = ITEM_POOL[Math.floor(Math.random() * ITEM_POOL.length)];
              } else {
                chosen = ITEM_POOL[Math.floor(Math.random() * ITEM_POOL.length)];
              }
              kart.item = chosen;
              if (kart.isPlayer) {
                this.audio.playSfx("item_pickup");
                this.ui.triggerItemRoulette(kart.playerSlot ?? 1);
                const meta = ITEMS[chosen];
                this.ui.showToast(`${meta.name}! — ${meta.shortDesc}`, 1400, kart.playerSlot ?? 1);
              }
            }
            break;
          }
        }
      }
    }
    triggerPlayerItem(slot = 1) {
      if (this.phase !== "playing") return;
      const player = this.getPlayerKart(slot);
      if (!player || !player.item) return;
      this.activateItem(player);
    }
    activateItem(kart) {
      const item = kart.item;
      if (!item) return;
      kart.item = null;
      const slot = kart.playerSlot ?? 1;
      if (item === "tea") {
        this.applyBoost(kart, 2.05);
        for (let s = 0; s < 10; s++) {
          const ang = Math.PI * 2 * s / 10;
          this.spawnParticle(
            kart.x,
            kart.y,
            12,
            Math.cos(ang) * 65,
            Math.sin(ang) * 65,
            48 + Math.random() * 20,
            4.6,
            s % 2 === 0 ? 16707722 : 16096779,
            0.36
          );
        }
        if (kart.isPlayer) {
          this.ui.showToast("¡TAZA DE TÉ DE LIMÓN! ¡TURBO!", 1200, slot);
        }
      } else if (item === "chocolate") {
        kart.starTimer = 6.5;
        kart.stunTimer = 0;
        kart.shrinkTimer = 0;
        kart.speed = Math.max(kart.speed, kart.config.topSpeed + 185);
        for (let s = 0; s < 16; s++) {
          const ang = Math.PI * 2 * s / 16;
          this.spawnParticle(
            kart.x,
            kart.y,
            14,
            Math.cos(ang) * 125,
            Math.sin(ang) * 125,
            56,
            5.6,
            RAINBOW_STAR_TINTS[s % RAINBOW_STAR_TINTS.length],
            0.42
          );
        }
        const bx = kart.x - Math.cos(kart.angle) * 44;
        const by = kart.y - Math.sin(kart.angle) * 44;
        const wrapperSprite = this.add.image(0, 0, "item_wrapper").setOrigin(0.5, 0.72).setVisible(false);
        this.mudHazards.push({
          kind: "wrapper",
          x: bx,
          y: by,
          ownerId: kart.config.id,
          graceTimer: 0.75,
          sprite: wrapperSprite
        });
        if (kart.isPlayer) {
          this.audio.playSfx("boost", { rate: 1.22 });
          navigator.vibrate?.(28);
          this.ui.showToast("¡CHOCOLATE CONSTANZO! ¡PODER Y ENVOLTURA!", 1500, slot);
          if (this.gameMode === "online" && this.online?.isActive()) {
            this.online.sendItemEvent({
              racerId: kart.config.id,
              item: "wrapper",
              x: bx,
              y: by,
              angle: kart.angle
            });
          }
        }
      } else if (item === "trophy") {
        kart.shieldTimer = 6;
        this.applyBoost(kart, 2.35);
        for (let s = 0; s < 14; s++) {
          const ang = Math.PI * 2 * s / 14;
          this.spawnParticle(
            kart.x,
            kart.y,
            14,
            Math.cos(ang) * 110,
            Math.sin(ang) * 110,
            52,
            5.2,
            s % 2 === 0 ? 16638023 : 16777215,
            0.42
          );
        }
        if (kart.isPlayer) {
          this.audio.playSfx("shield", { rate: 1.15 });
          this.ui.showToast("¡TROFEO DE CORREDOR! ¡ESCUDO Y MEGA TURBO!", 1500, slot);
        }
      } else if (item === "galaxia") {
        this.applyBoost(kart, 2.25);
        for (let s = 0; s < 14; s++) {
          const ang = Math.PI * 2 * s / 14;
          const cols = [3718648, 2450411, 16638023, 14251782];
          this.spawnParticle(
            kart.x,
            kart.y,
            13,
            Math.cos(ang) * 95,
            Math.sin(ang) * 95,
            48,
            4.8,
            cols[s % cols.length],
            0.38
          );
        }
        if (kart.isPlayer) {
          this.audio.playSfx("boost", { rate: 1.12 });
          this.ui.showToast("¡BARRA GALÁCTICA! ¡TURBO CARAMELO!", 1400, slot);
        }
      } else if (item === "lightning") {
        this.triggerLightningStrike(kart.config.id, kart);
        if (kart.isPlayer && this.gameMode === "online" && this.online?.isActive()) {
          this.online.sendItemEvent({
            racerId: kart.config.id,
            item: "lightning",
            x: kart.x,
            y: kart.y,
            angle: kart.angle
          });
        }
      } else if (item === "panchis") {
        this.spawnItemPanchis(kart);
        for (let s = 0; s < 10; s++) {
          const ang = Math.PI * 2 * s / 10;
          this.spawnParticle(
            kart.x,
            kart.y,
            12,
            Math.cos(ang) * 95,
            Math.sin(ang) * 95,
            44,
            4.6,
            s % 2 === 0 ? 15680580 : 16638023,
            0.35
          );
        }
        if (kart.isPlayer) {
          this.audio.playPugBark();
          navigator.vibrate?.(24);
          this.ui.showToast("🐶 ¡PANCHIS GIGANTE AL ATAQUE!", 1450, slot);
        }
      } else if (item === "berry") {
        this.applyBoost(kart, 1.65);
        if (kart.isPlayer) {
          this.ui.showToast("¡BAYA TURBO ACTIVADA!", 1100, slot);
        }
      } else if (item === "shield") {
        kart.shieldTimer = 5.2;
        if (kart.isPlayer) {
          this.audio.playSfx("shield");
          this.ui.showToast("¡ESCUDO BURBUJA ACTIVO!", 1200, slot);
        }
      } else if (item === "mud") {
        const bx = kart.x - Math.cos(kart.angle) * 40;
        const by = kart.y - Math.sin(kart.angle) * 40;
        const sprite = this.add.image(0, 0, "item_mud").setOrigin(0.5, 0.7).setVisible(false);
        this.mudHazards.push({
          kind: "mud",
          x: bx,
          y: by,
          ownerId: kart.config.id,
          graceTimer: 0.7,
          sprite
        });
        if (kart.isPlayer) {
          this.audio.playSfx("mud");
          this.ui.showToast("¡CHARCO DE BARRO LANZADO!", 1100, slot);
          if (this.gameMode === "online" && this.online?.isActive()) {
            this.online.sendItemEvent({ racerId: kart.config.id, item: "mud", x: bx, y: by, angle: kart.angle });
          }
        }
      } else if (item === "acorn") {
        const fx = kart.x + Math.cos(kart.angle) * 38;
        const fy = kart.y + Math.sin(kart.angle) * 38;
        const speed = 690;
        const sprite = this.add.image(0, 0, "item_acorn").setOrigin(0.5, 0.5).setVisible(false);
        this.projectiles.push({
          kind: "acorn",
          x: fx,
          y: fy,
          z: 7,
          vx: Math.cos(kart.angle) * speed,
          vy: Math.sin(kart.angle) * speed,
          vz: 0,
          ownerId: kart.config.id,
          life: 3.4,
          sprite
        });
        if (kart.isPlayer) {
          this.audio.playSfx("acorn_toss");
          this.ui.showToast("¡BELLOTA VELOZ LANZADA!", 1e3, slot);
          if (this.gameMode === "online" && this.online?.isActive()) {
            this.online.sendItemEvent({ racerId: kart.config.id, item: "acorn", x: fx, y: fy, angle: kart.angle });
          }
        }
      } else if (item === "book") {
        const fx = kart.x + Math.cos(kart.angle) * 40;
        const fy = kart.y + Math.sin(kart.angle) * 40;
        const speed = 640;
        const sprite = this.add.image(0, 0, "item_book_open1").setOrigin(0.5, 0.5).setVisible(false);
        this.projectiles.push({
          kind: "book",
          x: fx,
          y: fy,
          z: 10,
          vx: Math.cos(kart.angle) * speed,
          vy: Math.sin(kart.angle) * speed,
          vz: 85,
          ownerId: kart.config.id,
          life: 3.8,
          sprite
        });
        if (kart.isPlayer) {
          this.audio.playSfx("acorn_toss", { rate: 0.82 });
          this.ui.showToast("¡LIBRO VOLADOR LANZADO!", 1100, slot);
          if (this.gameMode === "online" && this.online?.isActive()) {
            this.online.sendItemEvent({ racerId: kart.config.id, item: "book", x: fx, y: fy, angle: kart.angle });
          }
        }
      }
    }
    triggerLightningStrike(ownerId, casterKart) {
      this.lightningFlashTimer = 0.55;
      this.audio.playLightningStrike();
      this.cameras.main.shake(260, 0.012);
      navigator.vibrate?.(45);
      if (casterKart?.isPlayer) {
        const casterSlot = casterKart.playerSlot ?? 1;
        this.ui.showToast("⚡ ¡RAYO! ¡TODOS LOS RIVALES ENCOGIDOS!", 1600, casterSlot);
        if (this.gameMode === "local") {
          const otherSlot = casterSlot === 1 ? 2 : 1;
          this.ui.showToast("⚡ ¡TE ALCANZÓ UN RAYO!", 1600, otherSlot);
        }
      } else {
        this.ui.showBanner("⚡ ¡RAYO ENCOGEDOR!", 1200, "#fde047");
      }
      for (const k of this.karts) {
        if (casterKart ? k === casterKart : k.config.id === ownerId) continue;
        if (k.starTimer > 0) {
          for (let s = 0; s < 8; s++) {
            const ang = Math.PI * 2 * s / 8;
            this.spawnParticle(
              k.x,
              k.y,
              12,
              Math.cos(ang) * 95,
              Math.sin(ang) * 95,
              40,
              4.5,
              RAINBOW_STAR_TINTS[s % RAINBOW_STAR_TINTS.length],
              0.28
            );
          }
          continue;
        }
        if (k.shieldTimer > 0) {
          k.shieldTimer = 0;
          if (k.isPlayer) {
            this.audio.playSfx("shield", { rate: 1.3 });
            this.ui.showToast("¡ESCUDO BLOQUEÓ EL RAYO!", 1200, k.playerSlot ?? 1);
          }
          continue;
        }
        k.shrinkTimer = 5.5;
        k.hopTimer = Math.max(k.hopTimer, 0.16);
        k.drifting = false;
        k.driftCharge = 0;
        k.driftStage = 0;
        k.speed *= 0.62;
        k.bumpSpinVel = (Math.random() < 0.5 ? -1 : 1) * 7.5;
        this.lightningBolts.push({
          x: k.x,
          y: k.y,
          timer: 0.48,
          maxTimer: 0.48,
          seed: Math.random() * 100
        });
        const zapCols = [16638023, 16777215, 3718648, 16436245];
        for (let s = 0; s < 12; s++) {
          const ang = Math.PI * 2 * s / 12;
          this.spawnParticle(
            k.x,
            k.y,
            12,
            Math.cos(ang) * 115,
            Math.sin(ang) * 115,
            48 + Math.random() * 22,
            4.8,
            zapCols[s % zapCols.length],
            0.38
          );
        }
      }
    }
    applyBoost(kart, duration) {
      kart.boostTimer = Math.max(kart.boostTimer, duration);
      kart.speed = Math.max(kart.speed, kart.config.topSpeed + 165);
      if (kart.isPlayer) {
        this.audio.playSfx("boost");
        navigator.vibrate?.(18);
      }
    }
    stunKart(kart, duration) {
      if (kart.starTimer > 0) {
        for (let s = 0; s < 6; s++) {
          const ang = Math.PI * 2 * s / 6;
          this.spawnParticle(
            kart.x,
            kart.y,
            12,
            Math.cos(ang) * 90,
            Math.sin(ang) * 90,
            38,
            4.5,
            RAINBOW_STAR_TINTS[s % RAINBOW_STAR_TINTS.length],
            0.26
          );
        }
        return;
      }
      if (kart.shieldTimer > 0) {
        kart.shieldTimer = 0;
        if (kart.isPlayer) {
          this.audio.playSfx("shield", { rate: 1.3 });
          this.ui.showToast("¡ESCUDO BLOQUEÓ EL GOLPE!", 1100);
        }
        return;
      }
      kart.stunTimer = duration;
      kart.spinAngle = 0;
      kart.bumpSpinVel = 0;
      kart.hopTimer = Math.max(kart.hopTimer, 0.16);
      kart.drifting = false;
      kart.driftCharge = 0;
      kart.driftStage = 0;
      kart.speed *= 0.35;
      if (kart.isPlayer) {
        this.audio.playSfx("hit");
        this.cameras.main.shake(180, 8e-3);
        navigator.vibrate?.(30);
      }
    }
    updateProjectiles(dt) {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        p.life -= dt;
        let bestTarget = null;
        let bestDist = p.kind === "book" ? 350 : 320;
        const pAngle = Math.atan2(p.vy, p.vx);
        for (const k of this.karts) {
          if (k.config.id === p.ownerId) continue;
          const d = Math.hypot(k.x - p.x, k.y - p.y);
          if (d < bestDist) {
            const toTarget = Math.atan2(k.y - p.y, k.x - p.x);
            if (Math.abs(angleDiff2(toTarget, pAngle)) < 0.7) {
              bestDist = d;
              bestTarget = k;
            }
          }
        }
        if (bestTarget) {
          const speed = Math.hypot(p.vx, p.vy);
          const desired = Math.atan2(bestTarget.y - p.y, bestTarget.x - p.x);
          const turnRate = p.kind === "book" ? 2.8 : 3.2;
          const newAngle = pAngle + phaser_global_shim_default.Math.Clamp(angleDiff2(desired, pAngle), -turnRate * dt, turnRate * dt);
          p.vx = Math.cos(newAngle) * speed;
          p.vy = Math.sin(newAngle) * speed;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === "book") {
          p.z += p.vz * dt;
          p.vz -= 260 * dt;
          if (p.z < 5) {
            p.z = 5;
            p.vz = 74;
          }
        }
        let remove = p.life <= 0 || p.x < 40 || p.x > this.track.worldWidth - 40 || p.y < 40 || p.y > this.track.worldHeight - 40;
        if (!remove) {
          for (const k of this.karts) {
            if (k.config.id === p.ownerId) continue;
            if (Math.hypot(k.x - p.x, k.y - p.y) < (p.kind === "book" ? 38 : 34)) {
              this.stunKart(k, p.kind === "book" ? 1.35 : 1.2);
              const burstColors = p.kind === "book" ? [16317180, 16707722, 9584654] : [16638023];
              for (let s = 0; s < (p.kind === "book" ? 14 : 10); s++) {
                const a = Math.PI * 2 * s / (p.kind === "book" ? 14 : 10);
                const col = burstColors[s % burstColors.length];
                this.spawnParticle(k.x, k.y, 12, Math.cos(a) * 115, Math.sin(a) * 115, 50, 4.8, col, 0.42);
              }
              remove = true;
              break;
            }
          }
        }
        if (remove) {
          p.sprite.destroy();
          this.projectiles.splice(i, 1);
        }
      }
    }
    updateMudHazards(dt) {
      for (let i = this.mudHazards.length - 1; i >= 0; i--) {
        const m = this.mudHazards[i];
        if (m.graceTimer > 0) m.graceTimer -= dt;
        if (m.kartCooldowns) {
          for (const [kId, t] of m.kartCooldowns.entries()) {
            if (t - dt <= 0) m.kartCooldowns.delete(kId);
            else m.kartCooldowns.set(kId, t - dt);
          }
        }
        for (const k of this.karts) {
          if (k.jumpZ > 12) continue;
          if (k.config.id === m.ownerId && m.graceTimer > 0) continue;
          if (m.kartCooldowns?.has(k.config.id)) continue;
          const hitRadius = m.kind === "chocolate_puddle" ? 36 : 34;
          if (Math.hypot(k.x - m.x, k.y - m.y) < hitRadius) {
            const isWrapper = m.kind === "wrapper";
            const isPuddle = m.kind === "chocolate_puddle";
            this.stunKart(k, isWrapper ? 1.15 : isPuddle ? 0.95 : 1);
            if (isWrapper && k.isPlayer && k.starTimer <= 0) {
              this.ui.showToast("¡RESBALASTE CON UNA ENVOLTURA!", 1100, k.playerSlot ?? 1);
            } else if (isPuddle && k.isPlayer && k.starTimer <= 0) {
              this.audio.playSfx("mud", { volume: 0.65 });
              this.ui.showToast("¡CHARCO DE CHOCOLATE!", 1100, k.playerSlot ?? 1);
            }
            const cols = isWrapper ? [15680580, 16436245, 16707722] : isPuddle ? [4858125, 7025174, 13143381] : [7162945];
            for (let s = 0; s < 10; s++) {
              const a = Math.random() * Math.PI * 2;
              this.spawnParticle(
                m.x,
                m.y,
                8,
                Math.cos(a) * 95,
                Math.sin(a) * 95,
                38,
                4.2,
                cols[s % cols.length],
                0.34
              );
            }
            if (m.persistent) {
              m.kartCooldowns?.set(k.config.id, 2);
            } else {
              m.sprite.destroy();
              this.mudHazards.splice(i, 1);
              break;
            }
          }
        }
      }
    }
    updateCosmicHazards() {
      if (this.track.cosmicHazards.length === 0) {
        this.liveCosmicHazards = [];
        return;
      }
      this.liveCosmicHazards = evaluateCosmicHazards(this.track, this.elapsedClock);
      if (this.phase !== "playing") return;
      for (const h of this.liveCosmicHazards) {
        const pt = this.track.points[h.spec.trackIndex];
        if (!pt) continue;
        for (const k of this.karts) {
          if (k.rescueTimer > 0 || k.cosmicHazardCooldown > 0 || k.jumpZ > 24) continue;
          let hit = false;
          if (h.spec.kind === "energy_gate") {
            if (h.activeSide !== 0) {
              const dx = k.x - pt.x;
              const dy = k.y - pt.y;
              const along = dx * pt.tx + dy * pt.ty;
              const lat = dx * pt.nx + dy * pt.ny;
              if (Math.abs(along) < 26 && lat * h.activeSide > -6 && Math.abs(lat) < h.halfWidth + 10) {
                hit = true;
              }
            }
          } else {
            if (Math.hypot(k.x - h.x, k.y - h.y) < h.radius + 16) {
              hit = true;
            }
          }
          if (hit) {
            k.cosmicHazardCooldown = 1.25;
            if (k.starTimer > 0) {
              for (let s = 0; s < 10; s++) {
                const ang = Math.PI * 2 * s / 10;
                this.spawnParticle(
                  k.x,
                  k.y,
                  14,
                  Math.cos(ang) * 115,
                  Math.sin(ang) * 115,
                  46,
                  5,
                  RAINBOW_STAR_TINTS[s % RAINBOW_STAR_TINTS.length],
                  0.34
                );
              }
              continue;
            }
            this.stunKart(k, 1.05);
            const pushDx = k.x - h.x;
            const pushDy = k.y - h.y;
            const pushLen = Math.hypot(pushDx, pushDy) || 1;
            k.vx = pushDx / pushLen * 140;
            k.vy = pushDy / pushLen * 140;
            const cols = h.spec.kind === "orbit_star" ? [16638023, 16723603, 3718648] : h.spec.kind === "energy_gate" ? [16723603, 16777215, 16638023] : [12616956, 3718648, 16723603];
            for (let s = 0; s < 12; s++) {
              const ang = Math.PI * 2 * s / 12;
              this.spawnParticle(
                k.x,
                k.y,
                12,
                Math.cos(ang) * 110,
                Math.sin(ang) * 110,
                44,
                4.6,
                cols[s % cols.length],
                0.36
              );
            }
            if (k.isPlayer) {
              const msg = h.spec.kind === "orbit_star" ? "¡BARRERA ESTELAR!" : h.spec.kind === "energy_gate" ? "¡RAYO DE ENERGÍA!" : "¡CRISTAL CÓSMICO!";
              this.ui.showToast(msg, 1100, k.playerSlot ?? 1);
            }
          }
        }
      }
    }
    updatePanchisEntities(dt) {
      if (this.panchisEntities.length === 0) return;
      const kartViews = this.karts.map((k) => ({
        id: k.config.id,
        x: k.x,
        y: k.y,
        jumpZ: k.jumpZ,
        lap: k.lap,
        isPlayer: k.isPlayer,
        playerSlot: k.playerSlot,
        starTimer: k.starTimer,
        boostTimer: k.boostTimer,
        rescueTimer: k.rescueTimer,
        stunTimer: k.stunTimer
      }));
      const isPlaying = this.phase === "playing";
      for (let i = this.panchisEntities.length - 1; i >= 0; i--) {
        const p = this.panchisEntities[i];
        const expired = updatePanchisEntity(
          p,
          dt,
          this.elapsedClock,
          this.track,
          kartViews,
          isPlaying,
          {
            onBark: (_x, _y, isNearPlayer) => {
              if (isNearPlayer) {
                this.audio.playPugBark();
              }
            },
            onChainSnap: (x, y) => {
              const nearPlayer = this.karts.some(
                (k) => k.isPlayer && Math.hypot(k.x - x, k.y - y) < 750
              );
              if (nearPlayer) {
                this.audio.playChainSnap();
                this.audio.playPugBark();
                this.ui.showToast("⛓️ ¡PANCHIS ROMPIÓ LA CADENA!", 1200, 1);
              }
            },
            onAnchor: (_x, _y, isNearPlayer) => {
              if (isNearPlayer) {
                this.audio.playChainSnap();
                this.audio.playPugBark();
              }
            },
            onHitKartNormal: (kartIdx, px, py) => {
              const k = this.karts[kartIdx];
              if (!k) return;
              this.stunKart(k, 1.15);
              const dx = k.x - px;
              const dy = k.y - py;
              const len = Math.hypot(dx, dy) || 1;
              k.vx = dx / len * 120;
              k.vy = dy / len * 120;
              for (let c = 0; c < 6; c++) {
                const ang = Math.PI * 2 * c / 6 + Math.random() * 0.4;
                this.spawnParticle(
                  k.x,
                  k.y,
                  14,
                  Math.cos(ang) * (85 + Math.random() * 45),
                  Math.sin(ang) * (85 + Math.random() * 45),
                  62 + Math.random() * 28,
                  5.4,
                  c % 2 === 0 ? 16638023 : 16096779,
                  0.55
                );
              }
              if (k.isPlayer) {
                this.audio.playPugBark();
                this.audio.playCoinDrop();
                this.ui.showToast("🐶 ¡PANCHIS TE MORDIÓ! ¡MONEDAS CAÍDAS!", 1300, k.playerSlot ?? 1);
              }
            },
            onHitKartInvincible: (kartIdx, px, py) => {
              const k = this.karts[kartIdx];
              for (let s = 0; s < 12; s++) {
                const ang = Math.PI * 2 * s / 12;
                this.spawnParticle(
                  px,
                  py,
                  14,
                  Math.cos(ang) * 115,
                  Math.sin(ang) * 115,
                  52,
                  4.8,
                  s % 2 === 0 ? 16638023 : 3718648,
                  0.38
                );
              }
              if (k?.isPlayer) {
                this.audio.playSfx("hit", { volume: 0.65, rate: 1.3 });
                navigator.vibrate?.(22);
                this.ui.showToast("★ ¡ATURDISTE A PANCHIS!", 1100, k.playerSlot ?? 1);
              }
            },
            onSpawnParticle: (x, y, z, vx, vy, vz, size, color, life) => {
              this.spawnParticle(x, y, z, vx, vy, vz, size, color, life);
            }
          }
        );
        if (expired) {
          p.sprite?.destroy();
          p.shadow?.destroy();
          p.alertText?.destroy();
          this.panchisEntities.splice(i, 1);
        }
      }
    }
    updateParticles(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z = Math.max(0, p.z + p.vz * dt);
        p.vz -= 75 * dt;
      }
    }
    getTotalProgress(k) {
      const lapProg = k.progress > 0.8 && k.maxSector === 0 ? k.progress - 1 : k.progress;
      return k.lap - 1 + lapProg;
    }
    updateStandings() {
      const sorted = [...this.karts].sort((a, b) => {
        if (a.finished && b.finished) return a.finishTime - b.finishTime;
        if (a.finished) return -1;
        if (b.finished) return 1;
        return this.getTotalProgress(b) - this.getTotalProgress(a);
      });
      sorted.forEach((k, idx) => {
        k.rank = idx + 1;
      });
    }
    onPlayerFinished() {
      this.phase = "gameover";
      this.updateStandings();
      if (this.gameMode === "online" && this.online?.isActive()) {
        const p1 = this.getPlayerKart(1);
        if (p1) {
          this.online.sendRaceFinish(
            p1.finishTime > 0 ? p1.finishTime : this.raceTime,
            p1.lap,
            p1.config.id,
            p1.rank
          );
        }
      }
      this.audio.playSfx("finish");
      this.audio.updateEngine(0, false, false);
      setTouchControls(null);
      const sorted = [...this.karts].sort((a, b) => a.rank - b.rank);
      let prevTime = 0;
      const standings = sorted.map((k, idx) => {
        const rank = idx + 1;
        k.rank = rank;
        let displayTime;
        if (k.finished && k.finishTime > 0) {
          displayTime = k.finishTime;
        } else {
          const totalProg = Math.max(0.05, this.getTotalProgress(k));
          const remaining = Math.max(0.01, TOTAL_LAPS - totalProg);
          const avgLapSec = phaser_global_shim_default.Math.Clamp(
            this.raceTime / Math.max(0.25, totalProg),
            22,
            52
          );
          const jitter = 0.087 + (idx * 173 + k.config.id.charCodeAt(0) * 31) % 340 / 1e3;
          displayTime = this.raceTime + remaining * avgLapSec + jitter;
        }
        if (prevTime > 0 && displayTime <= prevTime) {
          const stepGap = 0.143 + idx * 97 % 211 / 1e3;
          displayTime = prevTime + stepGap;
        }
        prevTime = displayTime;
        const pointsGained = RACE_POINTS_TABLE[rank - 1] ?? 0;
        const prevCup = this.cupPoints.get(k.config.id) ?? 0;
        const totalPoints = prevCup + pointsGained;
        this.cupPoints.set(k.config.id, totalPoints);
        return {
          id: k.config.id,
          name: k.config.name,
          iconPath: k.iconPath,
          kartFrontPath: k.angles.frontPath,
          isPlayer: k.isPlayer,
          playerSlot: k.playerSlot,
          playerLabel: k.remoteNickname,
          rank,
          lap: Math.min(k.lap, TOTAL_LAPS),
          finished: k.finished,
          finishTime: k.finishTime,
          displayTime,
          pointsGained,
          totalPoints,
          progress: this.getTotalProgress(k)
        };
      });
      let finalStandings = standings;
      let cupInfo;
      this.lastCupWonCopaCajeta = false;
      if (this.cupMode && this.activeCupId) {
        const cup = CUPS.find((c) => c.id === this.activeCupId);
        if (cup) {
          const isCupFinal = this.cupRaceIndex >= cup.tracks.length - 1;
          let bannerText;
          let wonCopaCajeta = false;
          let championName;
          let championPoints;
          let unlockedCosmic = false;
          if (isCupFinal) {
            finalStandings = [...standings].sort((a, b) => {
              if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
              return a.rank - b.rank;
            }).map((entry, idx) => ({
              ...entry,
              rank: idx + 1
            }));
            const topPoints = finalStandings[0]?.totalPoints ?? 0;
            const playerEntries = finalStandings.filter((s) => s.isPlayer);
            const bestPlayer = playerEntries[0];
            const playerPts = bestPlayer?.totalPoints ?? 0;
            const prevBest = this.cupProgress.bestPoints[cup.id] ?? 0;
            if (playerPts > prevBest) {
              this.cupProgress.bestPoints[cup.id] = playerPts;
            }
            const earnedHighestTotal = Boolean(
              bestPlayer && (bestPlayer.rank === 1 || bestPlayer.totalPoints >= topPoints && topPoints > 0)
            );
            if (earnedHighestTotal) {
              wonCopaCajeta = true;
              this.lastCupWonCopaCajeta = true;
              championName = bestPlayer?.name;
              championPoints = playerPts;
              if (!this.cupProgress.wonCups.includes(cup.id)) {
                this.cupProgress.wonCups.push(cup.id);
              }
              const allStandardWon = STANDARD_CUP_IDS.every(
                (id) => this.cupProgress.wonCups.includes(id)
              );
              const justUnlockedCosmic = allStandardWon && !this.cupProgress.polvoCosmicoUnlocked;
              if (justUnlockedCosmic) {
                this.cupProgress.polvoCosmicoUnlocked = true;
                unlockedCosmic = true;
                bannerText = "🏆 ¡GANASTE LA COPA CAJETA! • ★ ¡NUEVA COPA DESBLOQUEADA: POLVO CÓSMICO! ★";
              } else {
                bannerText = `🏆 ¡GANASTE LA COPA CAJETA! • CAMPEÓN DE ${cup.name} (${playerPts} PTS)`;
              }
            } else {
              bannerText = `COPA FINALIZADA • ${bestPlayer ? `${bestPlayer.rank}° LUGAR (${playerPts} PTS)` : ""}`;
            }
            this.saveCupProgress();
            this.ui.setCupProgress(this.cupProgress);
          }
          cupInfo = {
            cupName: cup.name,
            raceIndex: this.cupRaceIndex,
            totalRaces: cup.tracks.length,
            isCupFinal,
            bannerText,
            wonCopaCajeta,
            championName,
            championPoints,
            unlockedCosmic
          };
        }
      }
      this.lastRaceStandings = finalStandings;
      const player = this.getPlayerKart(1);
      this.ui.showFinish(finalStandings, player?.rank ?? 1, this.gameMode, cupInfo);
    }
    getStandingsSnapshot() {
      if (this.phase === "gameover" && this.lastRaceStandings.length > 0) {
        return this.lastRaceStandings;
      }
      return [...this.karts].sort((a, b) => a.rank - b.rank).map((k) => ({
        id: k.config.id,
        name: k.config.name,
        iconPath: k.iconPath,
        kartFrontPath: k.angles.frontPath,
        isPlayer: k.isPlayer,
        playerSlot: k.playerSlot,
        playerLabel: k.remoteNickname,
        rank: k.rank,
        lap: Math.min(k.lap, TOTAL_LAPS),
        finished: k.finished,
        finishTime: k.finishTime,
        displayTime: k.finished ? k.finishTime : this.raceTime,
        pointsGained: RACE_POINTS_TABLE[k.rank - 1] ?? 0,
        totalPoints: this.cupPoints.get(k.config.id) ?? 0,
        progress: this.getTotalProgress(k)
      }));
    }
    drawStartFinishArch() {
      this.archGraphics.clear();
      this.gantrySignText.setVisible(false);
      const hw = this.track.roadHalfWidth;
      if (this.track.rainbowArches.length > 0) {
        const neonBands = [15680580, 16436245, 4906624, 3718648, 12616956];
        let nearestArchDepth = 9999;
        for (const arch of this.track.rainbowArches) {
          const pt = this.track.points[arch.index];
          if (!pt) continue;
          const pCenter = this.mode7.project(pt.x, pt.y, 0);
          if (!pCenter.visible || pCenter.depth <= 34 || pCenter.depth > 2100) continue;
          if (pCenter.depth < nearestArchDepth) nearestArchDepth = pCenter.depth;
          const segCount = 12;
          const pts2d = [];
          let ok = true;
          for (let s = 0; s <= segCount; s++) {
            const theta = s / segCount * Math.PI;
            const lat = -Math.cos(theta) * (hw + 22);
            const wz = Math.sin(theta) * 116;
            const pr = this.mode7.project(pt.x + pt.nx * lat, pt.y + pt.ny * lat, wz);
            if (pr.depth <= 20) {
              ok = false;
              break;
            }
            pts2d.push({ x: pr.screenX, y: pr.screenY });
          }
          if (!ok || pts2d.length < 2) continue;
          const baseW = Math.max(2, Math.min(15, pCenter.scale * 7.5));
          for (let b = 0; b < neonBands.length; b++) {
            this.archGraphics.lineStyle(Math.max(1.5, baseW * (1 - b * 0.14)), neonBands[b], 0.92);
            this.archGraphics.beginPath();
            const yOff = (b - 2) * (baseW * 0.45);
            for (let k = 0; k < pts2d.length; k++) {
              if (k === 0) this.archGraphics.moveTo(pts2d[k].x, pts2d[k].y + yOff);
              else this.archGraphics.lineTo(pts2d[k].x, pts2d[k].y + yOff);
            }
            this.archGraphics.strokePath();
          }
        }
        if (nearestArchDepth < 9999) {
          this.archGraphics.setDepth(depthToOrder(nearestArchDepth));
        }
      }
      if (this.track.papelPicadoBanners.length > 0) {
        const papelColors = [15485081, 16436245, 440020, 16347926, 2278750, 15680580, 11032055];
        let nearestBannerDepth = 9999;
        for (const banner of this.track.papelPicadoBanners) {
          const pt = this.track.points[banner.index];
          if (!pt) continue;
          const pCenter = this.mode7.project(pt.x, pt.y, 0);
          if (!pCenter.visible || pCenter.depth <= 34 || pCenter.depth > 1850) continue;
          const spanHalf = hw + 28;
          const pL2 = this.mode7.project(pt.x - pt.nx * spanHalf, pt.y - pt.ny * spanHalf, 74);
          const pR2 = this.mode7.project(pt.x + pt.nx * spanHalf, pt.y + pt.ny * spanHalf, 74);
          if (pL2.depth <= 20 || pR2.depth <= 20) continue;
          if (pCenter.depth < nearestBannerDepth) nearestBannerDepth = pCenter.depth;
          const flagCount2 = 9;
          const avgSc = (pL2.scale + pR2.scale) * 0.5;
          const flagH2 = Math.max(5, Math.min(28, avgSc * 14));
          const sagMax = flagH2 * 0.55;
          this.archGraphics.lineStyle(Math.max(1.2, avgSc * 1.4), 16317180, 0.85);
          this.archGraphics.beginPath();
          for (let s = 0; s <= flagCount2; s++) {
            const t = s / flagCount2;
            const sx = phaser_global_shim_default.Math.Linear(pL2.screenX, pR2.screenX, t);
            const sy = phaser_global_shim_default.Math.Linear(pL2.screenY, pR2.screenY, t) + Math.sin(t * Math.PI) * sagMax;
            if (s === 0) this.archGraphics.moveTo(sx, sy);
            else this.archGraphics.lineTo(sx, sy);
          }
          this.archGraphics.strokePath();
          for (let f = 0; f < flagCount2; f++) {
            const t0 = (f + 0.12) / flagCount2;
            const t1 = (f + 0.88) / flagCount2;
            const tm = (t0 + t1) * 0.5;
            const x0 = phaser_global_shim_default.Math.Linear(pL2.screenX, pR2.screenX, t0);
            const y0 = phaser_global_shim_default.Math.Linear(pL2.screenY, pR2.screenY, t0) + Math.sin(t0 * Math.PI) * sagMax;
            const x1 = phaser_global_shim_default.Math.Linear(pL2.screenX, pR2.screenX, t1);
            const y1 = phaser_global_shim_default.Math.Linear(pL2.screenY, pR2.screenY, t1) + Math.sin(t1 * Math.PI) * sagMax;
            const flutter = Math.sin(this.elapsedClock * 5.2 + banner.index + f * 0.9) * (flagH2 * 0.14);
            const col = papelColors[(f + banner.index) % papelColors.length];
            this.archGraphics.fillStyle(col, 0.94);
            this.archGraphics.beginPath();
            this.archGraphics.moveTo(x0, y0);
            this.archGraphics.lineTo(x1, y1);
            this.archGraphics.lineTo(x1 + flutter, y1 + flagH2);
            this.archGraphics.lineTo(phaser_global_shim_default.Math.Linear(x0, x1, 0.5) + flutter, phaser_global_shim_default.Math.Linear(y0, y1, 0.5) + flagH2 * 0.78);
            this.archGraphics.lineTo(x0 + flutter, y0 + flagH2);
            this.archGraphics.closePath();
            this.archGraphics.fillPath();
          }
        }
        if (nearestBannerDepth < 9999) {
          this.archGraphics.setDepth(depthToOrder(nearestBannerDepth));
        }
      }
      if (this.track.powerLines.length > 0) {
        let nearestLineDepth = 9999;
        for (const span of this.track.powerLines) {
          const pMid = this.mode7.project(
            (span.x0 + span.x1) * 0.5,
            (span.y0 + span.y1) * 0.5,
            span.z
          );
          if (!pMid.visible || pMid.depth <= 28 || pMid.depth > 1950) continue;
          const segs2 = 8;
          const pts2d = [];
          let ok = true;
          for (let s = 0; s <= segs2; s++) {
            const t = s / segs2;
            const wx = span.x0 + (span.x1 - span.x0) * t;
            const wy = span.y0 + (span.y1 - span.y0) * t;
            const wz = span.z - Math.sin(t * Math.PI) * span.sag;
            const pr = this.mode7.project(wx, wy, wz);
            if (pr.depth <= 18) {
              ok = false;
              break;
            }
            pts2d.push({ x: pr.screenX, y: pr.screenY });
          }
          if (!ok || pts2d.length < 2) continue;
          if (pMid.depth < nearestLineDepth) nearestLineDepth = pMid.depth;
          const lineW = Math.max(1.2, Math.min(2.8, pMid.scale * 0.65));
          this.archGraphics.lineStyle(lineW, 988970, 0.86);
          this.archGraphics.beginPath();
          for (let k = 0; k < pts2d.length; k++) {
            if (k === 0) this.archGraphics.moveTo(pts2d[k].x, pts2d[k].y);
            else this.archGraphics.lineTo(pts2d[k].x, pts2d[k].y);
          }
          this.archGraphics.strokePath();
        }
        if (nearestLineDepth < 9999) {
          this.archGraphics.setDepth(depthToOrder(nearestLineDepth));
        }
      }
      if (this.track.theme === "meadow") {
        drawTangamangaArchPhaser(
          this.archGraphics,
          this.gantrySignText,
          this.mode7,
          this.track,
          this.phase,
          this.lastCountdownStep,
          depthToOrder
        );
        return;
      }
      const sf = this.track.points[this.track.startIndex];
      const leftX = sf.x - sf.nx * (hw + 24);
      const leftY = sf.y - sf.ny * (hw + 24);
      const rightX = sf.x + sf.nx * (hw + 24);
      const rightY = sf.y + sf.ny * (hw + 24);
      const pL = this.mode7.project(leftX, leftY, 0);
      const pR = this.mode7.project(rightX, rightY, 0);
      const pLTop = this.mode7.project(leftX, leftY, 84);
      const pRTop = this.mode7.project(rightX, rightY, 84);
      if (!pL.visible && !pR.visible) return;
      if (pL.depth <= 28 || pR.depth <= 28 || pL.depth > 1750 || pR.depth > 1750) return;
      const avgDepth = (pL.depth + pR.depth) * 0.5;
      this.archGraphics.setDepth(depthToOrder(avgDepth));
      const postWL = Math.max(4, Math.min(30, pL.scale * 13));
      const postWR = Math.max(4, Math.min(30, pR.scale * 13));
      const avgScale = (pL.scale + pR.scale) * 0.5;
      const drawTower = (bx, by, ty, pw) => {
        const h = Math.max(4, by - ty);
        this.archGraphics.fillStyle(988970, 1);
        this.archGraphics.fillRect(bx - pw * 0.65, ty, pw * 1.3, h);
        const bands = 6;
        const bandH = h / bands;
        for (let b = 0; b < bands; b++) {
          this.archGraphics.fillStyle(b % 2 === 0 ? 14427686 : 16317180, 1);
          this.archGraphics.fillRect(bx - pw * 0.48, ty + b * bandH, pw * 0.96, bandH + 0.5);
        }
        this.archGraphics.fillStyle(16777215, 0.35);
        this.archGraphics.fillRect(bx - pw * 0.36, ty, pw * 0.2, h);
        const baseH = Math.max(3, h * 0.14);
        this.archGraphics.fillStyle(3359061, 1);
        this.archGraphics.fillRect(bx - pw * 0.9, by - baseH, pw * 1.8, baseH);
        this.archGraphics.fillStyle(16436245, 1);
        this.archGraphics.fillRect(bx - pw * 0.9, by - baseH, pw * 1.8, Math.max(2, baseH * 0.25));
      };
      drawTower(pL.screenX, pL.screenY, pLTop.screenY, postWL);
      drawTower(pR.screenX, pR.screenY, pRTop.screenY, postWR);
      const bannerH = Math.max(6, Math.min(44, avgScale * 18));
      const trimH = Math.max(2, bannerH * 0.16);
      const segs = 12;
      this.archGraphics.fillStyle(988970, 1);
      this.archGraphics.beginPath();
      this.archGraphics.moveTo(pLTop.screenX - postWL * 0.65, pLTop.screenY - trimH);
      this.archGraphics.lineTo(pRTop.screenX + postWR * 0.65, pRTop.screenY - trimH);
      this.archGraphics.lineTo(pRTop.screenX + postWR * 0.65, pRTop.screenY + bannerH + trimH);
      this.archGraphics.lineTo(pLTop.screenX - postWL * 0.65, pLTop.screenY + bannerH + trimH);
      this.archGraphics.closePath();
      this.archGraphics.fillPath();
      for (let row = 0; row < 2; row++) {
        const yOff0 = row * (bannerH * 0.5);
        const yOff1 = (row + 1) * (bannerH * 0.5);
        for (let i = 0; i < segs; i++) {
          const t0 = i / segs;
          const t1 = (i + 1) / segs;
          const x0 = phaser_global_shim_default.Math.Linear(pLTop.screenX, pRTop.screenX, t0);
          const y0 = phaser_global_shim_default.Math.Linear(pLTop.screenY, pRTop.screenY, t0);
          const x1 = phaser_global_shim_default.Math.Linear(pLTop.screenX, pRTop.screenX, t1);
          const y1 = phaser_global_shim_default.Math.Linear(pLTop.screenY, pRTop.screenY, t1);
          const isLight = (i + row) % 2 === 0;
          this.archGraphics.fillStyle(isLight ? row === 0 ? 16436245 : 16317180 : 1120295, 1);
          this.archGraphics.beginPath();
          this.archGraphics.moveTo(x0, y0 + yOff0);
          this.archGraphics.lineTo(x1, y1 + yOff0);
          this.archGraphics.lineTo(x1, y1 + yOff1);
          this.archGraphics.lineTo(x0, y0 + yOff1);
          this.archGraphics.closePath();
          this.archGraphics.fillPath();
        }
      }
      const flagColors = [15680580, 3718648, 16436245, 4906624, 16020150];
      const flagCount = 5;
      const flagH = Math.max(4, Math.min(22, avgScale * 9));
      const flagW = flagH * 1.15;
      for (let f = 0; f < flagCount; f++) {
        const tf = (f + 0.5) / flagCount;
        const fx = phaser_global_shim_default.Math.Linear(pLTop.screenX, pRTop.screenX, tf);
        const fy = phaser_global_shim_default.Math.Linear(pLTop.screenY, pRTop.screenY, tf) - trimH;
        const wave = Math.sin(this.elapsedClock * 6 + f * 1.4) * (flagH * 0.2);
        this.archGraphics.fillStyle(14870768, 1);
        this.archGraphics.fillRect(fx - 1, fy - flagH, 2, flagH);
        this.archGraphics.fillStyle(flagColors[f % flagColors.length], 1);
        this.archGraphics.beginPath();
        this.archGraphics.moveTo(fx + 1, fy - flagH);
        this.archGraphics.lineTo(fx + 1 + flagW, fy - flagH * 0.65 + wave);
        this.archGraphics.lineTo(fx + 1, fy - flagH * 0.3);
        this.archGraphics.closePath();
        this.archGraphics.fillPath();
      }
      const midX = (pLTop.screenX + pRTop.screenX) * 0.5;
      const midY = (pLTop.screenY + pRTop.screenY) * 0.5 + bannerH + trimH;
      const boxW = Math.max(12, Math.min(72, avgScale * 26));
      const boxH = Math.max(5, Math.min(22, avgScale * 9));
      this.archGraphics.fillStyle(988970, 1);
      this.archGraphics.fillRect(midX - boxW * 0.5, midY, boxW, boxH);
      const lampR = Math.max(1.8, boxH * 0.3);
      for (let l = 0; l < 3; l++) {
        const lx = midX + (l - 1) * (boxW * 0.28);
        const ly = midY + boxH * 0.5;
        let lampCol = 3359061;
        if (this.phase === "playing") {
          lampCol = 4906624;
        } else if (this.phase === "countdown") {
          const litCount = 4 - this.lastCountdownStep;
          if (l < litCount) lampCol = l === 2 ? 16436245 : 15680580;
        }
        this.archGraphics.fillStyle(lampCol, 1);
        this.archGraphics.fillCircle(lx, ly, lampR);
      }
      if (this.track.theme === "chocolate_constanzo" || this.track.theme === "tienda_constanzo" || this.track.theme === "tianguis_fierreros") {
        const spanW = Math.hypot(pRTop.screenX - pLTop.screenX, pRTop.screenY - pLTop.screenY);
        if (spanW > 75) {
          const isFierreros = this.track.theme === "tianguis_fierreros";
          const isTienda = this.track.theme === "tienda_constanzo";
          const signX = (pLTop.screenX + pRTop.screenX) * 0.5;
          const signY = (pLTop.screenY + pRTop.screenY) * 0.5 + bannerH * 0.5;
          const plaqueW = Math.min(spanW * 0.88, Math.max(96, spanW * 0.72));
          const plaqueH = Math.max(14, bannerH * 1.18);
          this.archGraphics.fillStyle(isFierreros ? 10033947 : isTienda ? 10033947 : 4528643, 0.96);
          this.archGraphics.fillRect(signX - plaqueW * 0.5, signY - plaqueH * 0.5, plaqueW, plaqueH);
          this.archGraphics.lineStyle(
            Math.max(2, bannerH * 0.12),
            isFierreros ? 2278750 : 16638023,
            1
          );
          this.archGraphics.strokeRect(signX - plaqueW * 0.5, signY - plaqueH * 0.5, plaqueW, plaqueH);
          const desiredText = isFierreros ? "LOS FIERREROS" : isTienda ? "TIENDA CONSTANZO" : "FÁBRICA CONSTANZO";
          if (this.gantrySignText.text !== desiredText) {
            this.gantrySignText.setText(desiredText);
          }
          const fontPx = Math.max(8, Math.min(22, Math.round(plaqueW / (isFierreros ? 11.5 : 13.5))));
          this.gantrySignText.setFontSize(`${fontPx}px`).setPosition(signX, signY).setDepth(depthToOrder(avgDepth) + 1).setVisible(true);
        }
      }
    }
    syncVisuals(dt) {
      const player = this.getPlayerKart(1);
      if (!player) return;
      if (this.lightningFlashTimer > 0) {
        this.lightningFlashTimer = Math.max(0, this.lightningFlashTimer - dt);
      }
      for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
        this.lightningBolts[i].timer -= dt;
        if (this.lightningBolts[i].timer <= 0) {
          this.lightningBolts.splice(i, 1);
        }
      }
      const flashAlpha = this.lightningFlashTimer > 0 ? Math.min(0.72, this.lightningFlashTimer / 0.55 * (0.55 + 0.45 * Math.abs(Math.sin(this.elapsedClock * 42)))) : 0;
      if (this.fierrerosTrainBillboard && this.track.theme === "tianguis_fierreros" && this.track.points.length > 0) {
        this.fierrerosTrainProgress = (this.fierrerosTrainProgress + dt * 0.022) % 1;
        const n = this.track.points.length;
        const fIdx = this.fierrerosTrainProgress * n;
        const i0 = Math.floor(fIdx) % n;
        const i1 = (i0 + 1) % n;
        const frac = fIdx - Math.floor(fIdx);
        const p0 = this.track.points[i0];
        const p1 = this.track.points[i1];
        const railOff = this.track.roadHalfWidth + 18 + 34;
        const cx = phaser_global_shim_default.Math.Linear(p0.x, p1.x, frac);
        const cy = phaser_global_shim_default.Math.Linear(p0.y, p1.y, frac);
        const nx = phaser_global_shim_default.Math.Linear(p0.nx, p1.nx, frac);
        const ny = phaser_global_shim_default.Math.Linear(p0.ny, p1.ny, frac);
        this.fierrerosTrainBillboard.x = cx + nx * railOff;
        this.fierrerosTrainBillboard.y = cy + ny * railOff;
      }
      const followSpeed = this.phase === "countdown" ? 14 : 8.5;
      this.camAngle = wrapAngle2(this.camAngle + angleDiff2(player.angle, this.camAngle) * Math.min(1, dt * followSpeed));
      const targetBackDist = player.boostTimer > 0 || player.starTimer > 0 ? CAM_BACK_DIST + 12 : CAM_BACK_DIST;
      this.camBackDist = phaser_global_shim_default.Math.Linear(this.camBackDist, targetBackDist, Math.min(1, dt * 6));
      let camX = player.x - Math.cos(this.camAngle) * this.camBackDist;
      let camY = player.y - Math.sin(this.camAngle) * this.camBackDist;
      if (this.track.theme === "tienda_constanzo" || this.track.theme === "urban_slp") {
        const cq = this.track.query(camX, camY);
        const wallExtra = this.track.theme === "tienda_constanzo" ? TIENDA_WALL_OFFSET_EXTRA : SLP_WALL_OFFSET_EXTRA;
        const maxCamLat = this.track.roadHalfWidth + CURB_WIDTH + wallExtra - 14;
        if (Math.abs(cq.signedOffset) > maxCamLat) {
          const pt = this.track.points[cq.index];
          const sgn = Math.sign(cq.signedOffset) || 1;
          camX = pt.x + pt.nx * sgn * maxCamLat;
          camY = pt.y + pt.ny * sgn * maxCamLat;
        }
      }
      const camZ1 = CAM_HEIGHT + Math.min(28, player.jumpZ * 0.38);
      this.mode7.renderGround(camX, camY, this.camAngle, camZ1);
      if (this.track.cosmicHazards.length > 0 && this.liveCosmicHazards.length === 0) {
        this.liveCosmicHazards = evaluateCosmicHazards(this.track, this.elapsedClock);
      }
      const isSplitRace = this.gameMode === "local" && (this.phase === "countdown" || this.phase === "playing" || this.phase === "gameover");
      if (isSplitRace) {
        this.tiendaWallLayer.setVisible(false);
        this.slpWallLayer.setVisible(false);
        const player2 = this.getPlayerKart(2) ?? player;
        this.camAngleP2 = wrapAngle2(
          this.camAngleP2 + angleDiff2(player2.angle, this.camAngleP2) * Math.min(1, dt * followSpeed)
        );
        const targetBackDistP2 = player2.boostTimer > 0 || player2.starTimer > 0 ? CAM_BACK_DIST + 12 : CAM_BACK_DIST;
        this.camBackDistP2 = phaser_global_shim_default.Math.Linear(this.camBackDistP2, targetBackDistP2, Math.min(1, dt * 6));
        let camX2 = player2.x - Math.cos(this.camAngleP2) * this.camBackDistP2;
        let camY2 = player2.y - Math.sin(this.camAngleP2) * this.camBackDistP2;
        if (this.track.theme === "tienda_constanzo" || this.track.theme === "urban_slp") {
          const cq2 = this.track.query(camX2, camY2);
          const wallExtra = this.track.theme === "tienda_constanzo" ? TIENDA_WALL_OFFSET_EXTRA : SLP_WALL_OFFSET_EXTRA;
          const maxCamLat = this.track.roadHalfWidth + CURB_WIDTH + wallExtra - 14;
          if (Math.abs(cq2.signedOffset) > maxCamLat) {
            const pt2 = this.track.points[cq2.index];
            const sgn2 = Math.sign(cq2.signedOffset) || 1;
            camX2 = pt2.x + pt2.nx * sgn2 * maxCamLat;
            camY2 = pt2.y + pt2.ny * sgn2 * maxCamLat;
          }
        }
        const camZ2 = CAM_HEIGHT + Math.min(28, player2.jumpZ * 0.38);
        this.mode7P2.renderGround(camX2, camY2, this.camAngleP2, camZ2);
        const baseData = {
          track: this.track,
          elapsedClock: this.elapsedClock,
          phase: this.phase,
          lastCountdownStep: this.lastCountdownStep,
          tiendaWalls: this.tiendaWallLayer.segments,
          slpWalls: this.slpWallLayer.segments,
          trees: this.treeBillboards,
          scenery: this.sceneryBillboards,
          itemBoxes: this.itemBoxes,
          mudHazards: this.mudHazards,
          projectiles: this.projectiles,
          particles: this.particles,
          cosmicHazards: this.liveCosmicHazards,
          panchisEntities: this.panchisEntities,
          lightningFlashAlpha: flashAlpha,
          lightningBolts: this.lightningBolts
        };
        const mapKarts = (focusSlot) => this.karts.map((k) => ({
          x: k.x,
          y: k.y,
          angle: k.angle,
          speed: k.speed,
          steerVisual: k.steerVisual,
          visualSlip: k.visualSlip,
          spinAngle: k.spinAngle,
          hopTimer: k.hopTimer,
          jumpZ: k.jumpZ,
          overGap: k.overGap,
          offRoad: k.offRoad,
          stunTimer: k.stunTimer,
          shieldTimer: k.shieldTimer,
          starTimer: k.starTimer,
          shrinkTimer: k.shrinkTimer,
          shrinkScale: k.shrinkScale,
          isMoto: k.config.vehicleType === "motorcycle",
          isFocusPlayer: k.isPlayer && (k.playerSlot ?? 1) === focusSlot,
          rescueZ: k.rescueZ,
          rescueTimer: k.rescueTimer,
          rescueFlashTimer: k.rescueFlashTimer,
          rescueFallMode: k.rescueFallMode,
          rescueRepositioned: k.rescueRepositioned,
          angles: k.angles
        }));
        const speedLines1 = Math.max(
          Math.min(1, player.speedLineTimer * 1.4),
          player.jumpZ > 16 ? Math.min(0.8, (player.jumpZ - 16) / 50) : 0
        );
        const speedLines2 = Math.max(
          Math.min(1, player2.speedLineTimer * 1.4),
          player2.jumpZ > 16 ? Math.min(0.8, (player2.jumpZ - 16) / 50) : 0
        );
        this.splitRenderer.render(
          this.mode7,
          this.camAngle,
          this.mode7P2,
          this.camAngleP2,
          { ...baseData, karts: mapKarts(1), speedLineIntensity: speedLines1 },
          { ...baseData, karts: mapKarts(2), speedLineIntensity: speedLines2 }
        );
        const maxNormSpd = Math.max(
          Math.abs(player.speed) / player.config.topSpeed,
          Math.abs(player2.speed) / player2.config.topSpeed
        );
        this.audio.updateEngine(
          maxNormSpd,
          player.drifting || player2.drifting,
          this.phase === "playing",
          player.shrinkTimer > 0 && player2.shrinkTimer > 0
        );
        return;
      }
      if (this.track.theme === "tienda_constanzo") {
        this.tiendaWallLayer.render(this.mode7.getCameraState());
        this.slpWallLayer.setVisible(false);
      } else if (this.track.theme === "urban_slp") {
        this.slpWallLayer.render(this.mode7.getCameraState());
        this.tiendaWallLayer.setVisible(false);
      } else {
        this.tiendaWallLayer.setVisible(false);
        this.slpWallLayer.setVisible(false);
      }
      this.rampGraphics.clear();
      if (this.track.boostPads.length > 0) {
        drawBoostPadsPhaser(this.rampGraphics, this.mode7, this.track.boostPads, this.elapsedClock);
      }
      if (this.track.jumpRamps.length > 0) {
        drawJumpRampsPhaser(this.rampGraphics, this.mode7, this.track.jumpRamps, this.elapsedClock);
      }
      if (this.panchisEntities.length > 0) {
        drawPanchisChainPhaser(this.rampGraphics, this.mode7, this.panchisEntities);
      }
      const isWallOccluded = (screenX, depth) => this.tiendaWallLayer.isOccluded(screenX, depth) || this.slpWallLayer.isOccluded(screenX, depth);
      this.drawStartFinishArch();
      const hazeColor = this.track.theme === "cosmic_arcoiris" ? { r: 72, g: 58, b: 148 } : this.track.theme === "tienda_constanzo" ? { r: 236, g: 218, b: 188 } : this.track.theme === "chocolate_constanzo" ? { r: 214, g: 162, b: 112 } : { r: 196, g: 232, b: 248 };
      const computeDepthTint = (depth, maxD) => {
        const t = phaser_global_shim_default.Math.Clamp((depth - 520) / (maxD - 520), 0, 0.42);
        if (t <= 0.01) return 16777215;
        const r = Math.round(255 + (hazeColor.r - 255) * t);
        const g = Math.round(255 + (hazeColor.g - 255) * t);
        const b = Math.round(255 + (hazeColor.b - 255) * t);
        return r << 16 | g << 8 | b;
      };
      for (let ti = 0; ti < this.treeBillboards.length; ti++) {
        const tree = this.treeBillboards[ti];
        const p = this.mode7.project(tree.x, tree.y, 0);
        if (!p.visible || p.depth > 1950 || isWallOccluded(p.screenX, p.depth)) {
          tree.sprite.setVisible(false);
          tree.shadow.setVisible(false);
          continue;
        }
        const worldH = 158 * tree.scale;
        const sc = p.scale * worldH / 256;
        const ord = depthToOrder(p.depth);
        const alpha = p.depth > 1520 ? Math.max(0, 1 - (p.depth - 1520) / 430) : 1;
        const sway = Math.sin(this.elapsedClock * 1.85 + ti * 1.37) * 0.022;
        tree.sprite.setVisible(true).setPosition(p.screenX, p.screenY).setScale(sc).setRotation(sway).setAlpha(alpha).setTint(computeDepthTint(p.depth, 1950)).setDepth(ord);
        tree.shadow.setVisible(true).setPosition(p.screenX, p.screenY - 1).setDisplaySize(sc * 195, sc * 54).setAlpha(0.38 * alpha).setDepth(ord - 0.5);
      }
      for (let pi = 0; pi < this.sceneryBillboards.length; pi++) {
        const prop = this.sceneryBillboards[pi];
        const floatZ = prop.texKey === "prop_cosmic_crystal" ? 12 + Math.sin(this.elapsedClock * 2.4 + pi * 1.1) * 7 : 0;
        const p = this.mode7.project(prop.x, prop.y, floatZ);
        if (!p.visible || p.depth > prop.maxDepth || isWallOccluded(p.screenX, p.depth)) {
          prop.sprite.setVisible(false);
          prop.shadow?.setVisible(false);
          continue;
        }
        const sc = p.scale * prop.worldH / prop.texH;
        const ord = depthToOrder(p.depth);
        const fadeStart = prop.maxDepth * 0.78;
        const alpha = p.depth > fadeStart ? Math.max(0, 1 - (p.depth - fadeStart) / (prop.maxDepth - fadeStart)) : 1;
        const bushSway = prop.texKey === "prop_bush" ? Math.sin(this.elapsedClock * 2.1 + pi * 0.9) * 0.018 : 0;
        prop.sprite.setVisible(true).setPosition(p.screenX, p.screenY).setScale(sc).setRotation(bushSway).setAlpha(alpha).setTint(computeDepthTint(p.depth, prop.maxDepth)).setDepth(ord);
        if (prop.shadow) {
          const pGround = floatZ > 0 ? this.mode7.project(prop.x, prop.y, 0) : p;
          prop.shadow.setVisible(true).setPosition(pGround.screenX, pGround.screenY - 1).setDisplaySize(sc * prop.shadowW, sc * prop.shadowH).setAlpha(0.34 * alpha).setDepth(ord - 0.5);
        }
      }
      for (const box of this.itemBoxes) {
        if (box.respawnTimer > 0) {
          box.gfx.clear();
          box.gfx.setVisible(false);
          box.shadow.setVisible(false);
          continue;
        }
        const bobZ = 10 + Math.sin(box.phase) * 3.8;
        const pGround = this.mode7.project(box.x, box.y, 0);
        const pBox = this.mode7.project(box.x, box.y, bobZ);
        if (!pBox.visible || pBox.depth > 1600 || isWallOccluded(pBox.screenX, pBox.depth)) {
          box.gfx.clear();
          box.gfx.setVisible(false);
          box.shadow.setVisible(false);
          continue;
        }
        const radiusPx = pBox.scale * 9.8;
        const ord = depthToOrder(pBox.depth);
        box.gfx.setVisible(true).setDepth(ord);
        draw3DItemBoxPhaser(box.gfx, pBox.screenX, pBox.screenY, radiusPx, box.phase);
        box.shadow.setVisible(true).setPosition(pGround.screenX, pGround.screenY).setDisplaySize(radiusPx * 2.2, radiusPx * 0.68).setDepth(ord - 0.5);
      }
      for (const m of this.mudHazards) {
        const p = this.mode7.project(m.x, m.y, 0);
        if (!p.visible || p.depth > 1500 || isWallOccluded(p.screenX, p.depth)) {
          m.sprite.setVisible(false);
          continue;
        }
        const isWrapper = m.kind === "wrapper";
        const isPuddle = m.kind === "chocolate_puddle";
        const sc = p.scale * (isPuddle ? 30 : isWrapper ? 19 : 26) / 256;
        m.sprite.setVisible(true).setPosition(p.screenX, p.screenY).setScale(sc, sc * (isPuddle ? 0.62 : isWrapper ? 0.86 : 0.45)).setDepth(depthToOrder(p.depth) - 1);
      }
      const bookFlapKey = Math.floor(this.elapsedClock * 10) % 2 === 0 ? "item_book_open1" : "item_book_open2";
      for (const proj of this.projectiles) {
        const p = this.mode7.project(proj.x, proj.y, proj.z);
        if (!p.visible || p.depth > 1650 || isWallOccluded(p.screenX, p.depth)) {
          proj.sprite.setVisible(false);
          continue;
        }
        const worldSz = proj.kind === "book" ? 23 : 16;
        const sc = p.scale * worldSz / 256;
        if (proj.kind === "book") {
          if (proj.sprite.texture.key !== bookFlapKey) {
            proj.sprite.setTexture(bookFlapKey);
          }
          proj.sprite.setVisible(true).setPosition(p.screenX, p.screenY).setScale(sc).setRotation(Math.sin(this.elapsedClock * 12) * 0.22).setDepth(depthToOrder(p.depth));
        } else {
          proj.sprite.setVisible(true).setPosition(p.screenX, p.screenY).setScale(sc).setRotation(this.elapsedClock * 12).setDepth(depthToOrder(p.depth));
        }
      }
      this.cosmicHazardGfx.clear();
      if (this.liveCosmicHazards.length > 0) {
        drawCosmicHazardsPhaser(
          this.cosmicHazardGfx,
          this.mode7,
          this.liveCosmicHazards,
          this.elapsedClock
        );
        let crystalIdx = 0;
        for (const h of this.liveCosmicHazards) {
          if (h.spec.kind !== "meteor_crystal") continue;
          const spr = this.meteorCrystalSprites[crystalIdx++];
          if (!spr) continue;
          const p = this.mode7.project(h.x, h.y, h.z);
          if (!p.visible || p.depth <= 22 || p.depth > 1850) {
            spr.setVisible(false);
            continue;
          }
          const sc = p.scale * 46 / 256;
          spr.setVisible(true).setPosition(p.screenX, p.screenY).setScale(sc).setDepth(depthToOrder(p.depth));
        }
      } else {
        for (const spr of this.meteorCrystalSprites) spr.setVisible(false);
      }
      for (const p of this.panchisEntities) {
        if (!p.sprite || !p.shadow || !p.alertText) continue;
        const pG = this.mode7.project(p.x, p.y, 0);
        const pBody = this.mode7.project(p.x, p.y, p.z);
        if (!pBody.visible || pBody.depth <= 20 || pBody.depth > 1950 || isWallOccluded(pBody.screenX, pBody.depth)) {
          p.sprite.setVisible(false);
          p.shadow.setVisible(false);
          p.alertText.setVisible(false);
          continue;
        }
        const sc = pBody.scale * PANCHIS_WORLD_SCALE / 256;
        const ord = depthToOrder(pBody.depth);
        const isCharging = p.state === "CHARGING";
        const gallopStretch = isCharging ? 1 + Math.sin(this.elapsedClock * 20 + p.hopPhase) * 0.1 : 1;
        const breath = p.state === "COOLDOWN" ? 1 + Math.sin(this.elapsedClock * 12) * 0.07 : gallopStretch;
        const tilt = isCharging ? Math.sin(this.elapsedClock * 18 + p.hopPhase) * 0.14 : p.state === "CHASE" ? Math.sin(this.elapsedClock * 15 + p.hopPhase) * 0.09 : 0;
        const alpha = p.state === "STUNNED" ? Math.sin(this.elapsedClock * 24) > 0 ? 0.95 : 0.55 : 1;
        p.sprite.setVisible(true).setPosition(pBody.screenX, pBody.screenY).setScale(sc * (isCharging ? 2 - gallopStretch : 1), sc * breath).setFlipX(p.facingFlip).setRotation(tilt).setAlpha(alpha).setDepth(ord);
        if (pG.visible) {
          const elevScale = Math.max(0.45, 1 - p.z / 75);
          p.shadow.setVisible(true).setPosition(pG.screenX, pG.screenY - 1).setDisplaySize(sc * 220 * elevScale, sc * 68 * elevScale).setAlpha(0.44 * elevScale).setDepth(ord - 0.5);
        } else {
          p.shadow.setVisible(false);
        }
        if (p.state === "ALERT" || p.barkTextTimer > 0 || p.state === "STUNNED" || isCharging) {
          const label = p.state === "STUNNED" ? "★ ATURDIDO ★" : isCharging ? "¡GUAU! ¡A UN LADO!" : "! ¡BARK!";
          const fontPx = Math.max(11, Math.min(24, Math.round(sc * 256 * 0.22)));
          p.alertText.setText(label).setFontSize(`${fontPx}px`).setColor(p.state === "STUNNED" ? "#fde047" : isCharging ? "#fb923c" : "#ff4d6d").setPosition(pBody.screenX, pBody.screenY - sc * 256 * breath - 4).setVisible(true).setDepth(ord + 0.6);
        } else {
          p.alertText.setVisible(false);
        }
      }
      const starAuras = [];
      for (const k of this.karts) {
        const hopZ = k.hopTimer > 0 ? Math.sin(k.hopTimer / 0.16 * Math.PI) * 14 : 0;
        const rumbleZ = k.jumpZ > 1 ? 0 : k.offRoad && Math.abs(k.speed) > 60 ? Math.abs(Math.sin(this.elapsedClock * 32)) * 2.2 : Math.abs(k.speed) > 100 ? Math.abs(Math.sin(this.elapsedClock * 20)) * 0.7 : 0;
        const pGround = this.mode7.project(k.x, k.y, 0);
        const pKart = this.mode7.project(k.x, k.y, hopZ + rumbleZ + k.jumpZ + k.rescueZ);
        if (!pKart.visible || pKart.depth > 1800 || !k.isPlayer && isWallOccluded(pKart.screenX, pKart.depth)) {
          k.sprite.setVisible(false);
          k.shadow.setVisible(false);
          k.shieldSprite.setVisible(false);
          continue;
        }
        const starPulse = k.starTimer > 0 ? 1.05 + Math.sin(this.elapsedClock * 24) * 0.045 : 1;
        const sc = pKart.scale * 22.5 * starPulse * k.shrinkScale / 256;
        const ord = depthToOrder(pKart.depth);
        const steerYaw = k.stunTimer > 0 ? 0 : k.steerVisual * 0.52 + k.visualSlip * 1.25;
        const visualHeading = wrapAngle2(k.angle + steerYaw + k.spinAngle);
        const relAngle = angleDiff2(visualHeading, this.camAngle);
        const persp = resolveKartPerspective(k.angles, relAngle);
        k.perspectiveSector = persp.sector;
        if (k.sprite.texture.key !== persp.textureKey) {
          k.sprite.setTexture(persp.textureKey);
        }
        k.sprite.setFlipX(persp.flipX);
        const isMoto = k.config.vehicleType === "motorcycle";
        let tilt = 0;
        const scaleX = sc;
        const scaleY = sc * (k.hopTimer > 0 || k.jumpZ > 4 ? 1.06 : 1);
        if (k.stunTimer > 0) {
          tilt = Math.sin(this.elapsedClock * 20) * 0.14;
        } else if (isMoto) {
          tilt = k.steerVisual * 0.16 + k.visualSlip * 0.3;
        } else {
          tilt = k.steerVisual * 0.08 + k.visualSlip * 0.2;
        }
        const driftShiftX = k.isPlayer ? k.visualSlip * 26 : 0;
        if (k.starTimer > 0) {
          const tintIdx = Math.floor(this.elapsedClock * 16) % RAINBOW_STAR_TINTS.length;
          const tintColor = RAINBOW_STAR_TINTS[tintIdx];
          k.sprite.setTint(tintColor);
          starAuras.push({
            x: pKart.screenX + driftShiftX,
            y: pKart.screenY - sc * 110,
            rx: sc * 138,
            ry: sc * 124,
            color: tintColor
          });
        } else {
          k.sprite.clearTint();
        }
        let kartAlpha = 1;
        if (k.rescueTimer > 0 && !k.rescueRepositioned && k.rescueFallMode) {
          kartAlpha = Math.max(0.25, 1 + k.rescueZ / 42);
        } else if (k.rescueTimer > 0 || k.rescueFlashTimer > 0) {
          kartAlpha = Math.sin(this.elapsedClock * 28) > 0 ? 1 : 0.45;
        }
        k.sprite.setVisible(true).setAlpha(kartAlpha).setPosition(pKart.screenX + driftShiftX, pKart.screenY).setScale(scaleX, scaleY).setRotation(tilt).setDepth(ord);
        const elevZ = Math.max(0, k.rescueZ + k.jumpZ);
        const shadowScale = elevZ > 0 ? Math.max(0.25, 1 - elevZ / 95) : 1;
        if (k.rescueZ <= -2 || k.overGap) {
          k.shadow.setVisible(false);
        } else {
          k.shadow.setVisible(true).setAlpha(0.42 * shadowScale).setPosition(pGround.screenX + driftShiftX, pGround.screenY - 1).setDisplaySize(sc * (isMoto ? 156 : 215) * shadowScale, sc * (isMoto ? 52 : 58) * shadowScale).setDepth(ord - 0.5);
        }
        if (k.shieldTimer > 0) {
          const pulse = sc * (1.28 + Math.sin(this.elapsedClock * 10) * 0.08);
          k.shieldSprite.setVisible(true).setPosition(pKart.screenX + driftShiftX, pKart.screenY - sc * 110).setScale(pulse).setDepth(ord + 0.5);
        } else {
          k.shieldSprite.setVisible(false);
        }
      }
      this.fxGraphics.clear();
      for (const aura of starAuras) {
        this.fxGraphics.lineStyle(3.5, aura.color, 0.85);
        this.fxGraphics.strokeEllipse(aura.x, aura.y, aura.rx * 2, aura.ry * 2);
        this.fxGraphics.lineStyle(1.8, 16777215, 0.75);
        this.fxGraphics.strokeEllipse(aura.x, aura.y, aura.rx * 1.72, aura.ry * 1.72);
      }
      for (const pt of this.particles) {
        const p = this.mode7.project(pt.x, pt.y, pt.z);
        if (!p.visible || p.depth > 1400) continue;
        const alpha = Math.max(0, pt.life / pt.maxLife);
        const sz = Math.max(2, p.scale * pt.size * 0.45);
        this.fxGraphics.fillStyle(pt.color, alpha);
        this.fxGraphics.fillRect(p.screenX - sz * 0.5, p.screenY - sz * 0.5, sz, sz);
      }
      const speedLineIntensity = Math.max(
        Math.min(1, player.speedLineTimer * 1.4),
        player.jumpZ > 16 ? Math.min(0.85, (player.jumpZ - 16) / 50) : 0
      );
      if (speedLineIntensity > 0.02) {
        drawSpeedLinesPhaser(
          this.fxGraphics,
          this.scale.width,
          this.scale.height,
          speedLineIntensity,
          this.elapsedClock
        );
      }
      for (const bolt of this.lightningBolts) {
        const p = this.mode7.project(bolt.x, bolt.y, 6);
        if (!p.visible || p.depth > 1800) continue;
        const lifeT = phaser_global_shim_default.Math.Clamp(bolt.timer / Math.max(0.01, bolt.maxTimer), 0, 1);
        const segs = 7;
        const jitter = phaser_global_shim_default.Math.Clamp(p.scale * 14, 7, 30);
        const pts = [];
        for (let s = 0; s <= segs; s++) {
          const frac = s / segs;
          const jag = s === 0 || s === segs ? 0 : Math.sin(bolt.seed + s * 2.7 + this.elapsedClock * 40) * jitter;
          pts.push({ x: p.screenX + jag, y: p.screenY * frac });
        }
        this.fxGraphics.lineStyle(phaser_global_shim_default.Math.Clamp(p.scale * 6.5, 4, 14), 16436245, lifeT * 0.92);
        this.fxGraphics.beginPath();
        for (let s = 0; s < pts.length; s++) {
          if (s === 0) this.fxGraphics.moveTo(pts[s].x, pts[s].y);
          else this.fxGraphics.lineTo(pts[s].x, pts[s].y);
        }
        this.fxGraphics.strokePath();
        this.fxGraphics.lineStyle(phaser_global_shim_default.Math.Clamp(p.scale * 2.8, 2, 6), 14742270, lifeT);
        this.fxGraphics.beginPath();
        for (let s = 0; s < pts.length; s++) {
          if (s === 0) this.fxGraphics.moveTo(pts[s].x, pts[s].y);
          else this.fxGraphics.lineTo(pts[s].x, pts[s].y);
        }
        this.fxGraphics.strokePath();
      }
      if (flashAlpha > 0.01) {
        this.fxGraphics.fillStyle(16710083, flashAlpha);
        this.fxGraphics.fillRect(0, 0, this.scale.width, this.scale.height);
      }
      this.audio.updateEngine(
        Math.abs(player.speed) / player.config.topSpeed,
        player.drifting,
        this.phase === "playing",
        player.shrinkTimer > 0
      );
    }
    syncHud() {
      const player = this.getPlayerKart(1);
      if (!player) return;
      if (this.phase === "playing" || this.phase === "countdown") {
        if (this.gameMode === "local") {
          const player2 = this.getPlayerKart(2) ?? player;
          this.ui.updateSplitHud({
            raceTime: this.raceTime,
            totalLaps: TOTAL_LAPS,
            p1: {
              rank: player.rank,
              lap: player.lap,
              speedKmh: Math.abs(player.speed) * 0.28,
              item: player.item
            },
            p2: {
              rank: player2.rank,
              lap: player2.lap,
              speedKmh: Math.abs(player2.speed) * 0.28,
              item: player2.item
            }
          });
        } else {
          this.ui.updateHud({
            rank: player.rank,
            lap: player.lap,
            totalLaps: TOTAL_LAPS,
            raceTime: this.raceTime,
            speedKmh: Math.abs(player.speed) * 0.28,
            driftChargeNorm: Math.min(1, player.driftCharge / 1.25),
            driftStage: player.driftStage,
            item: player.item
          });
        }
        this.ui.drawMinimap(
          this.track,
          this.karts.map((k) => ({
            x: k.x,
            y: k.y,
            cssColor: k.config.cssColor,
            isPlayer: k.isPlayer,
            playerSlot: k.playerSlot
          }))
        );
      }
    }
    getStateSnapshot() {
      const player = this.getPlayerKart(1);
      const player2 = this.gameMode === "local" ? this.getPlayerKart(2) : void 0;
      const screen2 = this.phase === "attract" || this.phase === "main_menu" || this.phase === "title" || this.phase === "mode_select" || this.phase === "track_select" || this.phase === "online_lobby" ? "title" : this.phase === "gameover" ? "gameover" : "playing";
      const selectedRacerId = this.ui ? this.ui.getSelectedRacerId() : RACERS[0].id;
      const activeCup = this.cupMode && this.activeCupId ? CUPS.find((c) => c.id === this.activeCupId) : void 0;
      const unlockedCups = CUPS.filter(
        (c) => !c.unlockable || this.cupProgress.polvoCosmicoUnlocked
      ).map((c) => c.id);
      return {
        screen: screen2,
        phase: this.phase,
        gameMode: this.gameMode,
        selectedTrackId: this.selectedTrackId,
        cupMode: this.cupMode,
        activeCupId: this.activeCupId,
        cupRaceIndex: this.cupRaceIndex,
        cupTotalRaces: activeCup ? activeCup.tracks.length : 1,
        unlockedCups,
        wonCups: [...this.cupProgress.wonCups],
        copaCajetaAwarded: this.lastCupWonCopaCajeta,
        activeBoleroTrackId: this.audio.getActiveBoleroTrackId(),
        trackLength: Math.round(this.track.totalLength),
        score: player ? Math.max(0, Math.round(this.getTotalProgress(player) * 1e3)) : 0,
        lives: TOTAL_LAPS,
        lap: player ? Math.min(player.lap, TOTAL_LAPS) : 1,
        totalLaps: TOTAL_LAPS,
        rank: player?.rank ?? 1,
        item: player?.item ?? null,
        raceTime: Number(this.raceTime.toFixed(2)),
        selectedRacerId,
        selectedRacerP2Id: this.gameMode === "local" ? this.ui?.getSelectedRacerP2Id() : void 0,
        selectedOutfitId: this.ui ? this.ui.getSelectedOutfitId(selectedRacerId) : void 0,
        unlockedSecretIds: this.ui ? this.ui.getUnlockedSecretIds() : [],
        onlineRoomCode: this.online?.getRoomCode() || void 0,
        player: {
          x: Math.round(player?.x ?? 0),
          y: Math.round(player?.y ?? 0),
          speed: Math.round(player?.speed ?? 0),
          angle: Number((player?.angle ?? 0).toFixed(3)),
          drifting: Boolean(player?.drifting),
          driftCharge: Number((player?.driftCharge ?? 0).toFixed(2)),
          boostTimer: Number((player?.boostTimer ?? 0).toFixed(2)),
          shieldTimer: Number((player?.shieldTimer ?? 0).toFixed(2)),
          starTimer: Number((player?.starTimer ?? 0).toFixed(2)),
          shrinkTimer: Number((player?.shrinkTimer ?? 0).toFixed(2)),
          stunTimer: Number((player?.stunTimer ?? 0).toFixed(2)),
          offRoad: Boolean(player?.offRoad),
          perspectiveSector: player?.perspectiveSector ?? 0,
          jumpZ: Number((player?.jumpZ ?? 0).toFixed(1)),
          airborne: Boolean(player?.airborne)
        },
        player2: player2 ? {
          x: Math.round(player2.x),
          y: Math.round(player2.y),
          speed: Math.round(player2.speed),
          angle: Number(player2.angle.toFixed(3)),
          lap: Math.min(player2.lap, TOTAL_LAPS),
          rank: player2.rank,
          item: player2.item,
          shrinkTimer: Number(player2.shrinkTimer.toFixed(2))
        } : void 0,
        standings: this.getStandingsSnapshot()
      };
    }
    registerGameHandle() {
      const scene = this;
      window.game = {
        get state() {
          return scene.getStateSnapshot();
        },
        sim(seconds) {
          const step = 1 / 60;
          const steps = Math.max(1, Math.round(seconds / step));
          for (let i = 0; i < steps; i++) {
            scene.stepSimulation(step);
          }
        },
        pause() {
          scene.paused = true;
          scene.audio.updateEngine(0, false, false);
        },
        resume() {
          scene.paused = false;
        },
        startRace(racerId) {
          scene.startRace(racerId);
        },
        restartRace() {
          scene.startRace();
        },
        selectRacer(racerId) {
          scene.ui.selectRacer(racerId);
        },
        selectTrack(trackId) {
          scene.ui.selectTrack(trackId);
        },
        selectCup(cupId) {
          scene.ui.selectCup(cupId);
        },
        startCup(cupId) {
          scene.startCup(cupId);
        },
        nextCupRace() {
          scene.advanceCupRace();
        },
        selectMode(mode) {
          scene.selectModeFromMainMenu(mode);
        },
        toggleOutfit() {
          scene.ui.toggleSelectedOutfit();
        },
        useItem() {
          scene.triggerPlayerItem(1);
        },
        giveItem(item) {
          const p = scene.getPlayerKart(1);
          if (p) {
            p.item = item;
            scene.syncHud();
          }
        },
        finishRace() {
          const player = scene.getPlayerKart(1);
          if (!player) return;
          if (scene.raceTime < 5) {
            scene.raceTime = 139.583;
          }
          player.lap = TOTAL_LAPS + 1;
          player.finished = true;
          player.finishTime = scene.raceTime;
          scene.onPlayerFinished();
        }
      };
    }
  };

  // src/main.ts
  function getContainerSize() {
    const container = document.getElementById("game-container");
    const rect = container?.getBoundingClientRect();
    const width = Math.max(320, Math.round(rect?.width || window.innerWidth || 1280));
    const height = Math.max(240, Math.round(rect?.height || window.innerHeight || 720));
    return { width, height };
  }
  function bootGame() {
    const { width, height } = getContainerSize();
    const isFileProtocol = window.location.protocol === "file:";
    const config = {
      type: isFileProtocol ? phaser_global_shim_default.CANVAS : phaser_global_shim_default.AUTO,
      parent: "game-container",
      backgroundColor: "#2e7d32",
      ...isFileProtocol ? {
        loader: {
          imageLoadType: "HTMLImageElement"
        }
      } : {},
      scale: {
        mode: phaser_global_shim_default.Scale.RESIZE,
        width,
        height,
        autoCenter: phaser_global_shim_default.Scale.CENTER_BOTH
      },
      render: {
        pixelArt: true,
        antialias: false,
        roundPixels: true
      },
      scene: [RaceScene]
    };
    const game = new phaser_global_shim_default.Game(config);
    const syncScaleToContainer = () => {
      if (!game || !game.isBooted || !game.canvas || !game.scale) return;
      const next = getContainerSize();
      if (game.scale.width !== next.width || game.scale.height !== next.height) {
        game.scale.resize(next.width, next.height);
      }
    };
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
      syncScaleToContainer();
    });
    window.addEventListener("resize", syncScaleToContainer);
    window.addEventListener("orientationchange", () => {
      window.setTimeout(syncScaleToContainer, 120);
    });
    const container = document.getElementById("game-container");
    if (container && typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(() => syncScaleToContainer());
      ro.observe(container);
    }
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(bootGame, bootGame);
  } else {
    bootGame();
  }
})();
