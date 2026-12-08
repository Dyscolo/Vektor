(function (global) {
  "use strict";

  const SESSIONS = [
    {
      id: "s1",
      code: "S1",
      name: "Sesión 1 · Torso",
      shortName: "Torso",
      focus: "Tren superior completo y control antirrotacional",
      estimatedMinutes: 58,
      exerciseIds: [
        "s1_incline_db_press",
        "s1_chest_supported_row",
        "s1_unilateral_lat_pulldown",
        "s1_seated_db_ohp",
        "s1_cable_lateral_raise",
        "s1_pallof_press"
      ]
    },
    {
      id: "s2",
      code: "S2",
      name: "Sesión 2 · Pierna A (Cuádriceps)",
      shortName: "Pierna A",
      focus: "Dominante de rodilla, estabilidad pélvica y core anterior",
      estimatedMinutes: 60,
      exerciseIds: [
        "s2_leg_press",
        "s2_bulgarian_split_squat",
        "s2_leg_extension",
        "s2_seated_leg_curl",
        "s2_calf_raise",
        "s2_dead_bug"
      ]
    },
    {
      id: "s3",
      code: "S3",
      name: "Sesión 3 · Empuje",
      shortName: "Empuje",
      focus: "Pectoral, deltoides lateral y extensión de tríceps",
      estimatedMinutes: 52,
      exerciseIds: [
        "s3_flat_db_press",
        "s3_cable_fly",
        "s3_low_cable_lateral_raise",
        "s3_triceps_pushdown",
        "s3_overhead_triceps_ext"
      ]
    },
    {
      id: "s4",
      code: "S4",
      name: "Sesión 4 · Tracción",
      shortName: "Tracción",
      focus: "Dorsal, retracción escapular y flexores de codo",
      estimatedMinutes: 56,
      exerciseIds: [
        "s4_neutral_lat_pulldown",
        "s4_unilateral_seated_row",
        "s4_cable_pullover",
        "s4_face_pulls",
        "s4_incline_db_curl",
        "s4_cable_hammer_curl"
      ]
    },
    {
      id: "s5",
      code: "S5",
      name: "Sesión 5 · Pierna B (Cadena Posterior)",
      shortName: "Pierna B",
      focus: "Glúteo, bisagra de cadera, estabilidad unilateral y antiflexión lateral",
      estimatedMinutes: 58,
      exerciseIds: [
        "s5_hip_thrust",
        "s5_db_rdl",
        "s5_unilateral_leg_press",
        "s5_lying_leg_curl",
        "s5_suitcase_carry"
      ]
    }
  ];

  const EXERCISES = {
    /* ============================
       SESIÓN 1 · TORSO
       ============================ */
    s1_incline_db_press: {
      id: "s1_incline_db_press",
      sessionId: "s1",
      name: "Press inclinado con mancuernas 30°",
      sets: 3,
      repMin: 8,
      repMax: 12,
      repsDisplay: "8–12",
      warmups: 2,
      unit: "kg/mano",
      unilateral: false,
      isTimeBased: false,
      restSeconds: 150,
      primaryMuscles: ["Pectoral superior (clavicular)", "Deltoides anterior"],
      secondaryMuscles: ["Tríceps braquial", "Serrato anterior"],
      youtubeQuery: "press inclinado con mancuernas 30 grados tecnica correcta shorts",
      guide: {
        setup: "Banco a 30°, pies firmes empujando el suelo y escápulas retraídas a la misma altura antes de despegar las mancuernas.",
        lumbarCue: "Mantén las costillas bajas y el contacto uniforme de espalda alta y glúteos sin arquear en exceso la zona media.",
        commonMistake: "Elevar un hombro más que el otro al empujar o abrir los codos a 90° en lugar de mantener un ángulo de 45°."
      },
      variants: [
        {
          variantId: "s1_incline_db_press__base",
          name: "Press inclinado con mancuernas 30°",
          unit: "kg/mano",
          unilateral: false,
          primaryMuscles: ["Pectoral superior (clavicular)", "Deltoides anterior"],
          secondaryMuscles: ["Tríceps braquial", "Serrato anterior"],
          youtubeQuery: "press inclinado con mancuernas 30 grados tecnica correcta shorts",
          guide: {
            setup: "Banco a 30°, pies firmes empujando el suelo y escápulas retraídas a la misma altura antes de despegar las mancuernas.",
            lumbarCue: "Mantén las costillas bajas y el contacto uniforme de espalda alta y glúteos sin arquear en exceso la zona media.",
            commonMistake: "Elevar un hombro más que el otro al empujar o abrir los codos a 90° en lugar de mantener un ángulo de 45°."
          }
        }
      ]
    },

    s1_chest_supported_row: {
      id: "s1_chest_supported_row",
      sessionId: "s1",
      name: "Remo con apoyo de pecho en máquina o banco",
      sets: 3,
      repMin: 8,
      repMax: 12,
      repsDisplay: "8–12",
      warmups: 1,
      unit: "kg totales",
      unilateral: false,
      isTimeBased: false,
      restSeconds: 120,
      primaryMuscles: ["Dorsal ancho", "Romboides", "Trapecio medio"],
      secondaryMuscles: ["Deltoides posterior", "Bíceps braquial", "Braquial"],
      youtubeQuery: "remo con apoyo de pecho maquina tecnica correcta shorts",
      guide: {
        setup: "Ajusta la almohadilla para que el esternón quede apoyado completo y ambos hombros inicien deprimidos al mismo nivel.",
        lumbarCue: "Presiona el pecho contra el soporte durante todo el tirón para descargar la espalda baja y evitar extensión compensatoria.",
        commonMistake: "Despegar el pecho al final de la repetición o encoger el trapecio superior en uno de los lados."
      },
      variants: [
        {
          variantId: "s1_chest_supported_row__base",
          name: "Remo con apoyo de pecho en máquina o banco",
          unit: "kg totales",
          unilateral: false,
          primaryMuscles: ["Dorsal ancho", "Romboides", "Trapecio medio"],
          secondaryMuscles: ["Deltoides posterior", "Bíceps braquial", "Braquial"],
          youtubeQuery: "remo con apoyo de pecho maquina tecnica correcta shorts",
          guide: {
            setup: "Ajusta la almohadilla para que el esternón quede apoyado completo y ambos hombros inicien deprimidos al mismo nivel.",
            lumbarCue: "Presiona el pecho contra el soporte durante todo el tirón para descargar la espalda baja y evitar extensión compensatoria.",
            commonMistake: "Despegar el pecho al final de la repetición o encoger el trapecio superior en uno de los lados."
          }
        }
      ]
    },

    s1_unilateral_lat_pulldown: {
      id: "s1_unilateral_lat_pulldown",
      sessionId: "s1",
      name: "Jalón al pecho unilateral en polea",
      sets: 3,
      repMin: 8,
      repMax: 12,
      repsDisplay: "8–12",
      warmups: 0,
      unit: "kg/lado",
      unilateral: true,
      isTimeBased: false,
      restSeconds: 90,
      primaryMuscles: ["Dorsal ancho", "Redondo mayor"],
      secondaryMuscles: ["Trapecio inferior", "Bíceps braquial", "Oblicuos"],
      youtubeQuery: "jalon unilateral en polea tecnica correcta dorsal shorts",
      guide: {
        setup: "Inicia siempre por el brazo menos dominante; rodillas fijas o rodilla contraria apoyada y agarre neutro alineado con el codo.",
        lumbarCue: "Aprieta el abdomen para evitar inclinarte lateralmente hacia el lado que tira; el tronco permanece vertical y estable.",
        commonMistake: "Dejar que el hombro suba hacia la oreja en el estiramiento o rotar el torso para completar las últimas repeticiones."
      },
      variants: [
        {
          variantId: "s1_unilateral_lat_pulldown__base",
          name: "Jalón al pecho unilateral en polea",
          unit: "kg/lado",
          unilateral: true,
          primaryMuscles: ["Dorsal ancho", "Redondo mayor"],
          secondaryMuscles: ["Trapecio inferior", "Bíceps braquial", "Oblicuos"],
          youtubeQuery: "jalon unilateral en polea tecnica correcta dorsal shorts",
          guide: {
            setup: "Inicia siempre por el brazo menos dominante; rodillas fijas o rodilla contraria apoyada y agarre neutro alineado con el codo.",
            lumbarCue: "Aprieta el abdomen para evitar inclinarte lateralmente hacia el lado que tira; el tronco permanece vertical y estable.",
            commonMistake: "Dejar que el hombro suba hacia la oreja en el estiramiento o rotar el torso para completar las últimas repeticiones."
          }
        }
      ]
    },

    s1_seated_db_ohp: {
      id: "s1_seated_db_ohp",
      sessionId: "s1",
      name: "Press de hombro sentado con mancuernas 75°",
      sets: 3,
      repMin: 8,
      repMax: 12,
      repsDisplay: "8–12",
      warmups: 0,
      unit: "kg/mano",
      unilateral: false,
      isTimeBased: false,
      restSeconds: 120,
      primaryMuscles: ["Deltoides anterior", "Deltoides lateral"],
      secondaryMuscles: ["Tríceps braquial", "Trapecio superior", "Core"],
      youtubeQuery: "press militar sentado mancuernas banco 75 grados tecnica shorts",
      guide: {
        setup: "Respaldo un punto por debajo de 90° (75°), codos ligeramente adelantados en plano escapular (~30°) y muñecas neutras.",
        lumbarCue: "Pega la espalda media y baja al respaldo exhalando antes de empujar; no despegues las costillas para ganar recorrido.",
        commonMistake: "Bloqueo asimétrico arriba con un brazo más adelantado o hiperextender la espalda baja por falta de tensión abdominal."
      },
      variants: [
        {
          variantId: "s1_seated_db_ohp__base",
          name: "Press de hombro sentado con mancuernas 75°",
          unit: "kg/mano",
          unilateral: false,
          primaryMuscles: ["Deltoides anterior", "Deltoides lateral"],
          secondaryMuscles: ["Tríceps braquial", "Trapecio superior", "Core"],
          youtubeQuery: "press militar sentado mancuernas banco 75 grados tecnica shorts",
          guide: {
            setup: "Respaldo un punto por debajo de 90° (75°), codos ligeramente adelantados en plano escapular (~30°) y muñecas neutras.",
            lumbarCue: "Pega la espalda media y baja al respaldo exhalando antes de empujar; no despegues las costillas para ganar recorrido.",
            commonMistake: "Bloqueo asimétrico arriba con un brazo más adelantado o hiperextender la espalda baja por falta de tensión abdominal."
          }
        }
      ]
    },

    s1_cable_lateral_raise: {
      id: "s1_cable_lateral_raise",
      sessionId: "s1",
      name: "Elevaciones laterales en polea unilateral",
      sets: 3,
      repMin: 12,
      repMax: 15,
      repsDisplay: "12–15",
      warmups: 0,
      unit: "kg/lado",
      unilateral: true,
      isTimeBased: false,
      restSeconds: 75,
      primaryMuscles: ["Deltoides lateral"],
      secondaryMuscles: ["Supraespinoso", "Trapecio superior"],
      youtubeQuery: "elevaciones laterales en polea unilateral tecnica correcta shorts",
      guide: {
        setup: "Polea a la altura de la muñeca o muslo medio; sujeta la estructura con la mano libre y nivela ambos hombros antes de elevar.",
        lumbarCue: "Bloquea la pelvis en línea neutra sin balancear la cadera hacia afuera para iniciar el movimiento.",
        commonMistake: "Tirar con el cuello encogiendo el hombro dominante o sobrepasar la altura del hombro perdiendo tensión lateral."
      },
      variants: [
        {
          variantId: "s1_cable_lateral_raise__base",
          name: "Elevaciones laterales en polea unilateral",
          unit: "kg/lado",
          unilateral: true,
          primaryMuscles: ["Deltoides lateral"],
          secondaryMuscles: ["Supraespinoso", "Trapecio superior"],
          youtubeQuery: "elevaciones laterales en polea unilateral tecnica correcta shorts",
          guide: {
            setup: "Polea a la altura de la muñeca o muslo medio; sujeta la estructura con la mano libre y nivela ambos hombros antes de elevar.",
            lumbarCue: "Bloquea la pelvis en línea neutra sin balancear la cadera hacia afuera para iniciar el movimiento.",
            commonMistake: "Tirar con el cuello encogiendo el hombro dominante o sobrepasar la altura del hombro perdiendo tensión lateral."
          }
        }
      ]
    },

    s1_pallof_press: {
      id: "s1_pallof_press",
      sessionId: "s1",
      name: "Pallof Press en polea",
      sets: 3,
      repMin: 12,
      repMax: 12,
      repsDisplay: "12",
      warmups: 0,
      unit: "kg/lado",
      unilateral: true,
      isTimeBased: false,
      restSeconds: 60,
      primaryMuscles: ["Oblicuos internos y externos", "Transverso abdominal"],
      secondaryMuscles: ["Glúteo medio", "Recto abdominal", "Estabilizadores escapulares"],
      youtubeQuery: "pallof press en polea tecnica correcta core shorts",
      guide: {
        setup: "Polea a la altura del esternón, pies al ancho de hombros, rodillas suaves y hombros relajados lejos de las orejas.",
        lumbarCue: "Exhala al extender los brazos al frente manteniendo costillas apiladas sobre la pelvis; resiste cualquier giro o inclinación lateral.",
        commonMistake: "Desplazar el peso a una sola pierna o usar demasiada carga provocando rotación del torso hacia la polea."
      },
      variants: [
        {
          variantId: "s1_pallof_press__base",
          name: "Pallof Press en polea",
          unit: "kg/lado",
          unilateral: true,
          primaryMuscles: ["Oblicuos internos y externos", "Transverso abdominal"],
          secondaryMuscles: ["Glúteo medio", "Recto abdominal", "Estabilizadores escapulares"],
          youtubeQuery: "pallof press en polea tecnica correcta core shorts",
          guide: {
            setup: "Polea a la altura del esternón, pies al ancho de hombros, rodillas suaves y hombros relajados lejos de las orejas.",
            lumbarCue: "Exhala al extender los brazos al frente manteniendo costillas apiladas sobre la pelvis; resiste cualquier giro o inclinación lateral.",
            commonMistake: "Desplazar el peso a una sola pierna o usar demasiada carga provocando rotación del torso hacia la polea."
          }
        }
      ]
    },

    /* ============================
       SESIÓN 2 · PIERNA A (CUÁDRICEPS)
       ============================ */
    s2_leg_press: {
      id: "s2_leg_press",
      sessionId: "s2",
      name: "Prensa inclinada",
      sets: 3,
      repMin: 8,
      repMax: 12,
      repsDisplay: "8–12",
      warmups: 2,
      unit: "kg totales",
      unilateral: false,
      isTimeBased: false,
      restSeconds: 150,
      primaryMuscles: ["Cuádriceps"],
      secondaryMuscles: ["Glúteo mayor", "Aductores"],
      youtubeQuery: "prensa inclinada tecnica correcta pies y espalda shorts",
      guide: {
        setup: "Pies simétricos en la mitad inferior de la plataforma, agarra las asas laterales con fuerza para anclar la cadera al asiento.",
        lumbarCue: "Detén la bajada justo antes de que el sacro se despegue del respaldo; el glúteo debe quedar pegado en todo el recorrido.",
        commonMistake: "Bajar demasiado perdiendo el apoyo lumbar o empujar con una pierna ligeramente adelantada respecto a la otra."
      },
      variants: [
        {
          variantId: "s2_leg_press__incline",
          name: "Prensa inclinada",
          unit: "kg totales",
          unilateral: false,
          primaryMuscles: ["Cuádriceps"],
          secondaryMuscles: ["Glúteo mayor", "Aductores"],
          youtubeQuery: "prensa inclinada tecnica correcta pies y espalda shorts",
          guide: {
            setup: "Pies simétricos en la mitad inferior de la plataforma, agarra las asas laterales con fuerza para anclar la cadera al asiento.",
            lumbarCue: "Detén la bajada justo antes de que el sacro se despegue del respaldo; el glúteo debe quedar pegado en todo el recorrido.",
            commonMistake: "Bajar demasiado perdiendo el apoyo lumbar o empujar con una pierna ligeramente adelantada respecto a la otra."
          }
        },
        {
          variantId: "s2_leg_press__hack_squat",
          name: "Hack Squat",
          unit: "kg totales",
          unilateral: false,
          primaryMuscles: ["Cuádriceps"],
          secondaryMuscles: ["Glúteo mayor", "Core"],
          youtubeQuery: "hack squat tecnica correcta cuadriceps shorts",
          guide: {
            setup: "Hombros bien centrados bajo las almohadillas distribuyendo presión pareja en ambos lados; pies firmes al ancho de cadera.",
            lumbarCue: "Aplica bracing abdominal 360° y mantén toda la espalda pegada al carro durante el descenso y el arranque desde abajo.",
            commonMistake: "Despegar los talones al fondo o cargar más peso sobre un hombro generando inclinación del torso."
          }
        }
      ]
    },

    s2_bulgarian_split_squat: {
      id: "s2_bulgarian_split_squat",
      sessionId: "s2",
      name: "Sentadilla búlgara con mancuernas",
      sets: 3,
      repMin: 8,
      repMax: 10,
      repsDisplay: "8–10",
      warmups: 0,
      unit: "kg/mano",
      unilateral: true,
      isTimeBased: false,
      restSeconds: 120,
      primaryMuscles: ["Cuádriceps", "Glúteo mayor"],
      secondaryMuscles: ["Glúteo medio", "Aductores", "Core"],
      youtubeQuery: "sentadilla bulgara con mancuernas tecnica correcta shorts",
      guide: {
        setup: "Apoya el empeine atrás a altura moderada (banco bajo o rodillo), brazos largos a los lados con hombros nivelados y mirada fija.",
        lumbarCue: "Mantén ligera inclinación neutra del torso en bloque con la cadera cuadrada al frente; evita que la pelvis caiga hacia el lado libre.",
        commonMistake: "Apoyar el pie trasero demasiado alto provocando arqueo lumbar o dejar que la rodilla delantera colapse hacia adentro."
      },
      variants: [
        {
          variantId: "s2_bulgarian_split_squat__base",
          name: "Sentadilla búlgara con mancuernas",
          unit: "kg/mano",
          unilateral: true,
          primaryMuscles: ["Cuádriceps", "Glúteo mayor"],
          secondaryMuscles: ["Glúteo medio", "Aductores", "Core"],
          youtubeQuery: "sentadilla bulgara con mancuernas tecnica correcta shorts",
          guide: {
            setup: "Apoya el empeine atrás a altura moderada (banco bajo o rodillo), brazos largos a los lados con hombros nivelados y mirada fija.",
            lumbarCue: "Mantén ligera inclinación neutra del torso en bloque con la cadera cuadrada al frente; evita que la pelvis caiga hacia el lado libre.",
            commonMistake: "Apoyar el pie trasero demasiado alto provocando arqueo lumbar o dejar que la rodilla delantera colapse hacia adentro."
          }
        }
      ]
    },

    s2_leg_extension: {
      id: "s2_leg_extension",
      sessionId: "s2",
      name: "Extensión de cuádriceps en máquina",
      sets: 3,
      repMin: 12,
      repMax: 15,
      repsDisplay: "12–15",
      warmups: 0,
      unit: "kg totales",
      unilateral: false,
      isTimeBased: false,
      restSeconds: 90,
      primaryMuscles: ["Cuádriceps (recto femoral y vastos)"],
      secondaryMuscles: ["Tibial anterior"],
      youtubeQuery: "extension de cuadriceps en maquina tecnica correcta shorts",
      guide: {
        setup: "Alinea el eje de la máquina con tus rodillas y coloca el rodillo justo por encima del tobillo; sujeta firme las asas.",
        lumbarCue: "Tracciona hacia abajo con las manos para fijar la pelvis al asiento y mantener la zona lumbar neutra y relajada.",
        commonMistake: "Patear con impulso despegando la cadera del asiento o soltar la bajada sin control."
      },
      variants: [
        {
          variantId: "s2_leg_extension__base",
          name: "Extensión de cuádriceps en máquina",
          unit: "kg totales",
          unilateral: false,
          primaryMuscles: ["Cuádriceps (recto femoral y vastos)"],
          secondaryMuscles: ["Tibial anterior"],
          youtubeQuery: "extension de cuadriceps en maquina tecnica correcta shorts",
          guide: {
            setup: "Alinea el eje de la máquina con tus rodillas y coloca el rodillo justo por encima del tobillo; sujeta firme las asas.",
            lumbarCue: "Tracciona hacia abajo con las manos para fijar la pelvis al asiento y mantener la zona lumbar neutra y relajada.",
            commonMistake: "Patear con impulso despegando la cadera del asiento o soltar la bajada sin control."
          }
        }
      ]
    },

    s2_seated_leg_curl: {
      id: "s2_seated_leg_curl",
      sessionId: "s2",
      name: "Curl femoral sentado en máquina",
      sets: 3,
      repMin: 10,
      repMax: 12,
      repsDisplay: "10–12",
      warmups: 0,
      unit: "kg totales",
      unilateral: false,
      isTimeBased: false,
      restSeconds: 90,
      primaryMuscles: ["Isquiosurales"],
      secondaryMuscles: ["Gastrocnemio"],
      youtubeQuery: "curl femoral sentado en maquina tecnica correcta shorts",
      guide: {
        setup: "Ajusta la almohadilla superior bien ceñida sobre los muslos y el rodillo inferior sobre el tendón de Aquiles.",
        lumbarCue: "Espalda completamente apoyada y pelvis fija en el respaldo; la flexión ocurre solo en la rodilla sin redondear la zona baja.",
        commonMistake: "Inclinarse hacia adelante al flexionar o dejar holgura en el soporte de muslos perdiendo estabilidad pélvica."
      },
      variants: [
        {
          variantId: "s2_seated_leg_curl__base",
          name: "Curl femoral sentado en máquina",
          unit: "kg totales",
          unilateral: false,
          primaryMuscles: ["Isquiosurales"],
          secondaryMuscles: ["Gastrocnemio"],
          youtubeQuery: "curl femoral sentado en maquina tecnica correcta shorts",
          guide: {
            setup: "Ajusta la almohadilla superior bien ceñida sobre los muslos y el rodillo inferior sobre el tendón de Aquiles.",
            lumbarCue: "Espalda completamente apoyada y pelvis fija en el respaldo; la flexión ocurre solo en la rodilla sin redondear la zona baja.",
            commonMistake: "Inclinarse hacia adelante al flexionar o dejar holgura en el soporte de muslos perdiendo estabilidad pélvica."
          }
        }
      ]
    },

    s2_calf_raise: {
      id: "s2_calf_raise",
      sessionId: "s2",
      name: "Elevación de talones en prensa o máquina",
      sets: 3,
      repMin: 12,
      repMax: 15,
      repsDisplay: "12–15",
      warmups: 0,
      unit: "kg totales",
      unilateral: false,
      isTimeBased: false,
      restSeconds: 75,
      primaryMuscles: ["Gastrocnemio", "Sóleo"],
      secondaryMuscles: ["Estabilizadores de tobillo"],
      youtubeQuery: "elevacion de talones en prensa gemelos tecnica correcta shorts",
      guide: {
        setup: "Apoya los metatarsos de forma simétrica con las rodillas en microflexión controlada; prioriza prensa para evitar carga axial directa.",
        lumbarCue: "Mantén la cadera y la espalda apoyadas con presión uniforme sin empujar con la zona lumbar al extender el tobillo.",
        commonMistake: "Rebotar en la parte baja sin pausa de 1 segundo en estiramiento o desviar el empuje hacia el borde externo del pie."
      },
      variants: [
        {
          variantId: "s2_calf_raise__base",
          name: "Elevación de talones en prensa o máquina",
          unit: "kg totales",
          unilateral: false,
          primaryMuscles: ["Gastrocnemio", "Sóleo"],
          secondaryMuscles: ["Estabilizadores de tobillo"],
          youtubeQuery: "elevacion de talones en prensa gemelos tecnica correcta shorts",
          guide: {
            setup: "Apoya los metatarsos de forma simétrica con las rodillas en microflexión controlada; prioriza prensa para evitar carga axial directa.",
            lumbarCue: "Mantén la cadera y la espalda apoyadas con presión uniforme sin empujar con la zona lumbar al extender el tobillo.",
            commonMistake: "Rebotar en la parte baja sin pausa de 1 segundo en estiramiento o desviar el empuje hacia el borde externo del pie."
          }
        }
      ]
    },

    s2_dead_bug: {
      id: "s2_dead_bug",
      sessionId: "s2",
      name: "Dead bug controlado",
      sets: 3,
      repMin: 10,
      repMax: 10,
      repsDisplay: "10",
      warmups: 0,
      unit: "peso corporal",
      unilateral: true,
      isTimeBased: false,
      restSeconds: 60,
      primaryMuscles: ["Transverso abdominal", "Recto abdominal"],
      secondaryMuscles: ["Oblicuos", "Flexores profundos de cadera"],
      youtubeQuery: "dead bug ejercicio core tecnica correcta shorts",
      guide: {
        setup: "Tumbado boca arriba con rodillas a 90° sobre la cadera y brazos extendidos al techo; ambos omóplatos apoyados por igual.",
        lumbarCue: "Exhala lento al extender brazo y pierna contrarios manteniendo un contacto suave y constante de la espalda baja contra la colchoneta.",
        commonMistake: "Bajar la pierna demasiado rápido dejando que se forme un hueco lumbar o contener la respiración."
      },
      variants: [
        {
          variantId: "s2_dead_bug__base",
          name: "Dead bug controlado",
          unit: "peso corporal",
          unilateral: true,
          primaryMuscles: ["Transverso abdominal", "Recto abdominal"],
          secondaryMuscles: ["Oblicuos", "Flexores profundos de cadera"],
          youtubeQuery: "dead bug ejercicio core tecnica correcta shorts",
          guide: {
            setup: "Tumbado boca arriba con rodillas a 90° sobre la cadera y brazos extendidos al techo; ambos omóplatos apoyados por igual.",
            lumbarCue: "Exhala lento al extender brazo y pierna contrarios manteniendo un contacto suave y constante de la espalda baja contra la colchoneta.",
            commonMistake: "Bajar la pierna demasiado rápido dejando que se forme un hueco lumbar o contener la respiración."
          }
        }
      ]
    },

    /* ============================
       SESIÓN 3 · EMPUJE
       ============================ */
    s3_flat_db_press: {
      id: "s3_flat_db_press",
      sessionId: "s3",
      name: "Press plano con mancuernas",
      sets: 3,
      repMin: 8,
      repMax: 12,
      repsDisplay: "8–12",
      warmups: 2,
      unit: "kg/mano",
      unilateral: false,
      isTimeBased: false,
      restSeconds: 150,
      primaryMuscles: ["Pectoral mayor (porción esternal)"],
      secondaryMuscles: ["Deltoides anterior", "Tríceps braquial"],
      youtubeQuery: "press plano con mancuernas tecnica correcta pecho shorts",
      guide: {
        setup: "Apoya cabeza, escápulas niveladas y glúteos en el banco con pies simétricos; baja las mancuernas con codos a ~45° del torso.",
        lumbarCue: "Mantén un arco torácico natural y controlado activando el abdomen; evita despegar el glúteo o torsionar la pelvis al empujar.",
        commonMistake: "Dejar que un hombro se adelante al final del empuje o rebotar las mancuernas en el punto más bajo."
      },
      variants: [
        {
          variantId: "s3_flat_db_press__db",
          name: "Press plano con mancuernas",
          unit: "kg/mano",
          unilateral: false,
          primaryMuscles: ["Pectoral mayor (porción esternal)"],
          secondaryMuscles: ["Deltoides anterior", "Tríceps braquial"],
          youtubeQuery: "press plano con mancuernas tecnica correcta pecho shorts",
          guide: {
            setup: "Apoya cabeza, escápulas niveladas y glúteos en el banco con pies simétricos; baja las mancuernas con codos a ~45° del torso.",
            lumbarCue: "Mantén un arco torácico natural y controlado activando el abdomen; evita despegar el glúteo o torsionar la pelvis al empujar.",
            commonMistake: "Dejar que un hombro se adelante al final del empuje o rebotar las mancuernas en el punto más bajo."
          }
        },
        {
          variantId: "s3_flat_db_press__convergent",
          name: "Press en máquina convergente",
          unit: "kg totales",
          unilateral: false,
          primaryMuscles: ["Pectoral mayor (porción esternal)"],
          secondaryMuscles: ["Deltoides anterior", "Tríceps braquial"],
          youtubeQuery: "press pecho maquina convergente tecnica correcta shorts",
          guide: {
            setup: "Regula el asiento para que los agarres queden a la altura media del pecho; presiona ambos omóplatos por igual contra el respaldo.",
            lumbarCue: "Respaldo y glúteo firmes durante todo el empuje; controla la fase excéntrica sin despegar la espalda baja.",
            commonMistake: "Empujar con el hombro adelantado al extender o acelerar el brazo dominante dejando el otro retrasado."
          }
        }
      ]
    },

    s3_cable_fly: {
      id: "s3_cable_fly",
      sessionId: "s3",
      name: "Aperturas en polea",
      sets: 3,
      repMin: 12,
      repMax: 15,
      repsDisplay: "12–15",
      warmups: 0,
      unit: "kg/lado",
      unilateral: false,
      isTimeBased: false,
      restSeconds: 90,
      primaryMuscles: ["Pectoral mayor"],
      secondaryMuscles: ["Deltoides anterior", "Bíceps (estabilizador)"],
      youtubeQuery: "aperturas en polea pecho tecnica correcta shorts",
      guide: {
        setup: "Coloca las poleas a la altura de los hombros, da un paso controlado al frente con base estable y mantén los hombros deprimidos.",
        lumbarCue: "Alterna la pierna adelantada entre series y activa el abdomen para evitar hiperextensión lumbar en la apertura.",
        commonMistake: "Convertir la apertura en un press flexionando demasiado los codos o adelantar los hombros al juntar las manos."
      },
      variants: [
        {
          variantId: "s3_cable_fly__cable",
          name: "Aperturas en polea",
          unit: "kg/lado",
          unilateral: false,
          primaryMuscles: ["Pectoral mayor"],
          secondaryMuscles: ["Deltoides anterior", "Bíceps (estabilizador)"],
          youtubeQuery: "aperturas en polea pecho tecnica correcta shorts",
          guide: {
            setup: "Coloca las poleas a la altura de los hombros, da un paso controlado al frente con base estable y mantén los hombros deprimidos.",
            lumbarCue: "Alterna la pierna adelantada entre series y activa el abdomen para evitar hiperextensión lumbar en la apertura.",
            commonMistake: "Convertir la apertura en un press flexionando demasiado los codos o adelantar los hombros al juntar las manos."
          }
        },
        {
          variantId: "s3_cable_fly__peck_deck",
          name: "Peck Deck",
          unit: "kg totales",
          unilateral: false,
          primaryMuscles: ["Pectoral mayor"],
          secondaryMuscles: ["Deltoides anterior"],
          youtubeQuery: "peck deck contractor pecho tecnica correcta shorts",
          guide: {
            setup: "Asiento ajustado para que muñecas, codos y hombros formen una línea horizontal; escápulas apoyadas de forma pareja.",
            lumbarCue: "Mantén el respaldo en contacto constante con la espalda media y baja sin arquearte al cerrar los brazos.",
            commonMistake: "Abrir los brazos más allá de tu rango cómodo tirando del hombro anterior o golpear las placas al volver."
          }
        }
      ]
    },

    s3_low_cable_lateral_raise: {
      id: "s3_low_cable_lateral_raise",
      sessionId: "s3",
      name: "Elevaciones laterales en polea baja",
      sets: 4,
      repMin: 12,
      repMax: 15,
      repsDisplay: "12–15",
      warmups: 0,
      unit: "kg/lado",
      unilateral: true,
      isTimeBased: false,
      restSeconds: 75,
      primaryMuscles: ["Deltoides lateral"],
      secondaryMuscles: ["Supraespinoso", "Trapecio superior"],
      youtubeQuery: "elevaciones laterales polea baja tecnica correcta hombro shorts",
      guide: {
        setup: "Cable pasando por delante o detrás del muslo, brazo libre sujetando el poste y hombro de trabajo relajado antes de iniciar.",
        lumbarCue: "Mantén la columna erguida con costillas neutras; evita inclinar el tronco hacia el lado contrario para levantar más peso.",
        commonMistake: "Elevar la mano más alta que el codo o usar impulso de cadera en las últimas repeticiones."
      },
      variants: [
        {
          variantId: "s3_low_cable_lateral_raise__base",
          name: "Elevaciones laterales en polea baja",
          unit: "kg/lado",
          unilateral: true,
          primaryMuscles: ["Deltoides lateral"],
          secondaryMuscles: ["Supraespinoso", "Trapecio superior"],
          youtubeQuery: "elevaciones laterales polea baja tecnica correcta hombro shorts",
          guide: {
            setup: "Cable pasando por delante o detrás del muslo, brazo libre sujetando el poste y hombro de trabajo relajado antes de iniciar.",
            lumbarCue: "Mantén la columna erguida con costillas neutras; evita inclinar el tronco hacia el lado contrario para levantar más peso.",
            commonMistake: "Elevar la mano más alta que el codo o usar impulso de cadera en las últimas repeticiones."
          }
        }
      ]
    },

    s3_triceps_pushdown: {
      id: "s3_triceps_pushdown",
      sessionId: "s3",
      name: "Extensión de tríceps en polea barra V o cuerda",
      sets: 3,
      repMin: 10,
      repMax: 12,
      repsDisplay: "10–12",
      warmups: 0,
      unit: "kg totales",
      unilateral: false,
      isTimeBased: false,
      restSeconds: 90,
      primaryMuscles: ["Tríceps braquial (cabeza lateral y medial)"],
      secondaryMuscles: ["Ancóneo", "Core (estabilizador)"],
      youtubeQuery: "extension de triceps en polea barra v cuerda tecnica correcta shorts",
      guide: {
        setup: "Pies simétricos, ligera bisagra de cadera, codos pegados a las costillas y ambos hombros atrás y abajo al mismo nivel.",
        lumbarCue: "Bloquea el abdomen para que el tronco no se flexione ni balancee hacia adelante al empujar la carga.",
        commonMistake: "Abrir los codos hacia afuera o cargar con un brazo más fuerte haciendo que la barra se incline."
      },
      variants: [
        {
          variantId: "s3_triceps_pushdown__base",
          name: "Extensión de tríceps en polea barra V o cuerda",
          unit: "kg totales",
          unilateral: false,
          primaryMuscles: ["Tríceps braquial (cabeza lateral y medial)"],
          secondaryMuscles: ["Ancóneo", "Core (estabilizador)"],
          youtubeQuery: "extension de triceps en polea barra v cuerda tecnica correcta shorts",
          guide: {
            setup: "Pies simétricos, ligera bisagra de cadera, codos pegados a las costillas y ambos hombros atrás y abajo al mismo nivel.",
            lumbarCue: "Bloquea el abdomen para que el tronco no se flexione ni balancee hacia adelante al empujar la carga.",
            commonMistake: "Abrir los codos hacia afuera o cargar con un brazo más fuerte haciendo que la barra se incline."
          }
        }
      ]
    },

    s3_overhead_triceps_ext: {
      id: "s3_overhead_triceps_ext",
      sessionId: "s3",
      name: "Extensión de tríceps sobre la cabeza en polea",
      sets: 3,
      repMin: 12,
      repMax: 15,
      repsDisplay: "12–15",
      warmups: 0,
      unit: "kg totales",
      unilateral: false,
      isTimeBased: false,
      restSeconds: 90,
      primaryMuscles: ["Tríceps braquial (cabeza larga)"],
      secondaryMuscles: ["Core", "Estabilizadores escapulares"],
      youtubeQuery: "extension triceps sobre la cabeza en polea cuerda tecnica correcta shorts",
      guide: {
        setup: "De espaldas a la polea a altura media-baja, paso firme al frente, codos apuntando arriba-adelante con apertura simétrica.",
        lumbarCue: "Aprieta glúteos y abdomen para mantener las costillas abajo; evita arquear la espalda baja cuando los brazos van atrás.",
        commonMistake: "Mover los hombros durante la extensión o sobrecargar el peso provocando torsión lateral del tronco."
      },
      variants: [
        {
          variantId: "s3_overhead_triceps_ext__base",
          name: "Extensión de tríceps sobre la cabeza en polea",
          unit: "kg totales",
          unilateral: false,
          primaryMuscles: ["Tríceps braquial (cabeza larga)"],
          secondaryMuscles: ["Core", "Estabilizadores escapulares"],
          youtubeQuery: "extension triceps sobre la cabeza en polea cuerda tecnica correcta shorts",
          guide: {
            setup: "De espaldas a la polea a altura media-baja, paso firme al frente, codos apuntando arriba-adelante con apertura simétrica.",
            lumbarCue: "Aprieta glúteos y abdomen para mantener las costillas abajo; evita arquear la espalda baja cuando los brazos van atrás.",
            commonMistake: "Mover los hombros durante la extensión o sobrecargar el peso provocando torsión lateral del tronco."
          }
        }
      ]
    },

    /* ============================
       SESIÓN 4 · TRACCIÓN
       ============================ */
    s4_neutral_lat_pulldown: {
      id: "s4_neutral_lat_pulldown",
      sessionId: "s4",
      name: "Jalón al pecho agarre neutro",
      sets: 3,
      repMin: 8,
      repMax: 12,
      repsDisplay: "8–12",
      warmups: 2,
      unit: "kg totales",
      unilateral: false,
      isTimeBased: false,
      restSeconds: 120,
      primaryMuscles: ["Dorsal ancho", "Redondo mayor"],
      secondaryMuscles: ["Romboides", "Trapecio inferior", "Bíceps braquial"],
      youtubeQuery: "jalon al pecho agarre neutro tecnica correcta espalda shorts",
      guide: {
        setup: "Agarre neutro al ancho de hombros, muslos bien fijos bajo los rodillos y depresión escapular pareja al iniciar el tirón.",
        lumbarCue: "Mantén ligera inclinación atrás (~10–15°) fija desde el inicio; no te balancees hacia atrás para cerrar la repetición.",
        commonMistake: "Tirar primero con los bíceps encogiendo los hombros o bajar el agarre de forma desigual entre ambos lados."
      },
      variants: [
        {
          variantId: "s4_neutral_lat_pulldown__base",
          name: "Jalón al pecho agarre neutro",
          unit: "kg totales",
          unilateral: false,
          primaryMuscles: ["Dorsal ancho", "Redondo mayor"],
          secondaryMuscles: ["Romboides", "Trapecio inferior", "Bíceps braquial"],
          youtubeQuery: "jalon al pecho agarre neutro tecnica correcta espalda shorts",
          guide: {
            setup: "Agarre neutro al ancho de hombros, muslos bien fijos bajo los rodillos y depresión escapular pareja al iniciar el tirón.",
            lumbarCue: "Mantén ligera inclinación atrás (~10–15°) fija desde el inicio; no te balancees hacia atrás para cerrar la repetición.",
            commonMistake: "Tirar primero con los bíceps encogiendo los hombros o bajar el agarre de forma desigual entre ambos lados."
          }
        }
      ]
    },

    s4_unilateral_seated_row: {
      id: "s4_unilateral_seated_row",
      sessionId: "s4",
      name: "Remo unilateral en polea sentado",
      sets: 3,
      repMin: 10,
      repMax: 12,
      repsDisplay: "10–12",
      warmups: 0,
      unit: "kg/lado",
      unilateral: true,
      isTimeBased: false,
      restSeconds: 90,
      primaryMuscles: ["Dorsal ancho", "Romboides", "Trapecio medio"],
      secondaryMuscles: ["Oblicuos", "Bíceps braquial", "Deltoides posterior"],
      youtubeQuery: "remo unilateral en polea sentado tecnica correcta dorsal shorts",
      guide: {
        setup: "Empieza por el lado menos dominante, pies firmes, pecho erguido y dirige el codo cerca de la cadera sin levantar el hombro.",
        lumbarCue: "Mantén el esternón mirando al frente y activa el core para evitar rotar o flexionar lateralmente la columna lumbar.",
        commonMistake: "Girar el torso como si arrancaras una motosierra o redondear la espalda baja en la fase de estiramiento."
      },
      variants: [
        {
          variantId: "s4_unilateral_seated_row__base",
          name: "Remo unilateral en polea sentado",
          unit: "kg/lado",
          unilateral: true,
          primaryMuscles: ["Dorsal ancho", "Romboides", "Trapecio medio"],
          secondaryMuscles: ["Oblicuos", "Bíceps braquial", "Deltoides posterior"],
          youtubeQuery: "remo unilateral en polea sentado tecnica correcta dorsal shorts",
          guide: {
            setup: "Empieza por el lado menos dominante, pies firmes, pecho erguido y dirige el codo cerca de la cadera sin levantar el hombro.",
            lumbarCue: "Mantén el esternón mirando al frente y activa el core para evitar rotar o flexionar lateralmente la columna lumbar.",
            commonMistake: "Girar el torso como si arrancaras una motosierra o redondear la espalda baja en la fase de estiramiento."
          }
        }
      ]
    },

    s4_cable_pullover: {
      id: "s4_cable_pullover",
      sessionId: "s4",
      name: "Pullover en polea alta con cuerda",
      sets: 3,
      repMin: 12,
      repMax: 15,
      repsDisplay: "12–15",
      warmups: 0,
      unit: "kg totales",
      unilateral: false,
      isTimeBased: false,
      restSeconds: 90,
      primaryMuscles: ["Dorsal ancho", "Redondo mayor"],
      secondaryMuscles: ["Tríceps (cabeza larga)", "Serrato anterior", "Core"],
      youtubeQuery: "pullover en polea alta con cuerda tecnica correcta dorsal shorts",
      guide: {
        setup: "Da dos pasos atrás, realiza una bisagra de cadera controlada (~30°) con brazos semiextendidos y hombros deprimidos.",
        lumbarCue: "Sostén la tensión abdominal durante el estiramiento arriba para impedir que las costillas se abran y la zona baja se arquee.",
        commonMistake: "Flexionar los codos convirtiéndolo en tríceps o enderezar el tronco con cada tirón."
      },
      variants: [
        {
          variantId: "s4_cable_pullover__base",
          name: "Pullover en polea alta con cuerda",
          unit: "kg totales",
          unilateral: false,
          primaryMuscles: ["Dorsal ancho", "Redondo mayor"],
          secondaryMuscles: ["Tríceps (cabeza larga)", "Serrato anterior", "Core"],
          youtubeQuery: "pullover en polea alta con cuerda tecnica correcta dorsal shorts",
          guide: {
            setup: "Da dos pasos atrás, realiza una bisagra de cadera controlada (~30°) con brazos semiextendidos y hombros deprimidos.",
            lumbarCue: "Sostén la tensión abdominal durante el estiramiento arriba para impedir que las costillas se abran y la zona baja se arquee.",
            commonMistake: "Flexionar los codos convirtiéndolo en tríceps o enderezar el tronco con cada tirón."
          }
        }
      ]
    },

    s4_face_pulls: {
      id: "s4_face_pulls",
      sessionId: "s4",
      name: "Face pulls en polea",
      sets: 3,
      repMin: 15,
      repMax: 15,
      repsDisplay: "15",
      warmups: 0,
      unit: "kg totales",
      unilateral: false,
      isTimeBased: false,
      restSeconds: 75,
      primaryMuscles: ["Deltoides posterior", "Manguito rotador externo"],
      secondaryMuscles: ["Trapecio medio e inferior", "Romboides"],
      youtubeQuery: "face pull en polea tecnica correcta hombro postura shorts",
      guide: {
        setup: "Polea a la altura de la frente con cuerda; tira separando los extremos hacia las orejas con rotación externa pareja en ambos brazos.",
        lumbarCue: "Aprieta glúteos y abdomen para permanecer erguido sin inclinarte hacia atrás al finalizar el recorrido.",
        commonMistake: "Usar demasiado peso tirando con el trapecio superior o llevar los codos más altos que las muñecas sin rotar externamente."
      },
      variants: [
        {
          variantId: "s4_face_pulls__base",
          name: "Face pulls en polea",
          unit: "kg totales",
          unilateral: false,
          primaryMuscles: ["Deltoides posterior", "Manguito rotador externo"],
          secondaryMuscles: ["Trapecio medio e inferior", "Romboides"],
          youtubeQuery: "face pull en polea tecnica correcta hombro postura shorts",
          guide: {
            setup: "Polea a la altura de la frente con cuerda; tira separando los extremos hacia las orejas con rotación externa pareja en ambos brazos.",
            lumbarCue: "Aprieta glúteos y abdomen para permanecer erguido sin inclinarte hacia atrás al finalizar el recorrido.",
            commonMistake: "Usar demasiado peso tirando con el trapecio superior o llevar los codos más altos que las muñecas sin rotar externamente."
          }
        }
      ]
    },

    s4_incline_db_curl: {
      id: "s4_incline_db_curl",
      sessionId: "s4",
      name: "Curl de bíceps en banco inclinado con mancuernas",
      sets: 3,
      repMin: 10,
      repMax: 12,
      repsDisplay: "10–12",
      warmups: 0,
      unit: "kg/mano",
      unilateral: false,
      isTimeBased: false,
      restSeconds: 90,
      primaryMuscles: ["Bíceps braquial (cabeza larga)"],
      secondaryMuscles: ["Braquial", "Flexores de antebrazo"],
      youtubeQuery: "curl biceps banco inclinado mancuernas tecnica correcta shorts",
      guide: {
        setup: "Banco a 45–60°, cabeza y espalda apoyadas, brazos colgando detrás del plano del torso con ambos hombros bajos y simétricos.",
        lumbarCue: "Mantén la espalda pegada al respaldo durante toda la flexión; el apoyo del banco evita el balanceo lumbar.",
        commonMistake: "Adelantar los codos al subir o encoger un hombro para superar el punto de estancamiento."
      },
      variants: [
        {
          variantId: "s4_incline_db_curl__base",
          name: "Curl de bíceps en banco inclinado con mancuernas",
          unit: "kg/mano",
          unilateral: false,
          primaryMuscles: ["Bíceps braquial (cabeza larga)"],
          secondaryMuscles: ["Braquial", "Flexores de antebrazo"],
          youtubeQuery: "curl biceps banco inclinado mancuernas tecnica correcta shorts",
          guide: {
            setup: "Banco a 45–60°, cabeza y espalda apoyadas, brazos colgando detrás del plano del torso con ambos hombros bajos y simétricos.",
            lumbarCue: "Mantén la espalda pegada al respaldo durante toda la flexión; el apoyo del banco evita el balanceo lumbar.",
            commonMistake: "Adelantar los codos al subir o encoger un hombro para superar el punto de estancamiento."
          }
        }
      ]
    },

    s4_cable_hammer_curl: {
      id: "s4_cable_hammer_curl",
      sessionId: "s4",
      name: "Curl martillo en polea con cuerda",
      sets: 3,
      repMin: 10,
      repMax: 12,
      repsDisplay: "10–12",
      warmups: 0,
      unit: "kg totales",
      unilateral: false,
      isTimeBased: false,
      restSeconds: 75,
      primaryMuscles: ["Braquial", "Braquiorradial"],
      secondaryMuscles: ["Bíceps braquial"],
      youtubeQuery: "curl martillo en polea con cuerda tecnica correcta shorts",
      guide: {
        setup: "Polea baja con cuerda en agarre neutro (pulgares arriba), codos anclados junto al torso y hombros estables al mismo nivel.",
        lumbarCue: "Activa abdomen y glúteos manteniendo la columna vertical; evita dar tirones hacia atrás con la zona baja.",
        commonMistake: "Balancear el cuerpo para subir la cuerda o desviar el codo hacia atrás perdiendo tensión en el braquial."
      },
      variants: [
        {
          variantId: "s4_cable_hammer_curl__base",
          name: "Curl martillo en polea con cuerda",
          unit: "kg totales",
          unilateral: false,
          primaryMuscles: ["Braquial", "Braquiorradial"],
          secondaryMuscles: ["Bíceps braquial"],
          youtubeQuery: "curl martillo en polea con cuerda tecnica correcta shorts",
          guide: {
            setup: "Polea baja con cuerda en agarre neutro (pulgares arriba), codos anclados junto al torso y hombros estables al mismo nivel.",
            lumbarCue: "Activa abdomen y glúteos manteniendo la columna vertical; evita dar tirones hacia atrás con la zona baja.",
            commonMistake: "Balancear el cuerpo para subir la cuerda o desviar el codo hacia atrás perdiendo tensión en el braquial."
          }
        }
      ]
    },

    /* ============================
       SESIÓN 5 · PIERNA B (CADENA POSTERIOR)
       ============================ */
    s5_hip_thrust: {
      id: "s5_hip_thrust",
      sessionId: "s5",
      name: "Hip Thrust en máquina",
      sets: 3,
      repMin: 8,
      repMax: 12,
      repsDisplay: "8–12",
      warmups: 2,
      unit: "kg totales",
      unilateral: false,
      isTimeBased: false,
      restSeconds: 150,
      primaryMuscles: ["Glúteo mayor"],
      secondaryMuscles: ["Isquiosurales", "Cuádriceps", "Core"],
      youtubeQuery: "hip thrust en maquina tecnica correcta gluteo shorts",
      guide: {
        setup: "Apoya la base inferior de las escápulas en el respaldo, pies simétricos buscando tibias verticales en el punto alto y cinturón ceñido.",
        lumbarCue: "Mira al frente con el mentón recogido y haz una leve retroversión pélvica arriba; extiende desde la cadera sin hiperextender la zona lumbar.",
        commonMistake: "Mirar al techo arqueando la espalda baja o empujar más fuerte con una pierna girando la pelvis."
      },
      variants: [
        {
          variantId: "s5_hip_thrust__machine",
          name: "Hip Thrust en máquina",
          unit: "kg totales",
          unilateral: false,
          primaryMuscles: ["Glúteo mayor"],
          secondaryMuscles: ["Isquiosurales", "Cuádriceps", "Core"],
          youtubeQuery: "hip thrust en maquina tecnica correcta gluteo shorts",
          guide: {
            setup: "Apoya la base inferior de las escápulas en el respaldo, pies simétricos buscando tibias verticales en el punto alto y cinturón ceñido.",
            lumbarCue: "Mira al frente con el mentón recogido y haz una leve retroversión pélvica arriba; extiende desde la cadera sin hiperextender la zona lumbar.",
            commonMistake: "Mirar al techo arqueando la espalda baja o empujar más fuerte con una pierna girando la pelvis."
          }
        },
        {
          variantId: "s5_hip_thrust__barbell",
          name: "Hip Thrust con barra",
          unit: "kg totales",
          unilateral: false,
          primaryMuscles: ["Glúteo mayor"],
          secondaryMuscles: ["Isquiosurales", "Cuádriceps", "Core"],
          youtubeQuery: "hip thrust con barra tecnica correcta gluteo shorts",
          guide: {
            setup: "Banco estable a la altura de las rodillas, barra centrada con almohadilla sobre el pliegue de la cadera y agarre equidistante.",
            lumbarCue: "Bloquea costillas y pelvis como una sola tabla rígida al subir; pausa 1 segundo arriba apretando glúteos sin arquear.",
            commonMistake: "Colocar los pies demasiado lejos cargando isquios o dejar que la barra se incline hacia un lado."
          }
        }
      ]
    },

    s5_db_rdl: {
      id: "s5_db_rdl",
      sessionId: "s5",
      name: "Peso muerto rumano con mancuernas",
      sets: 3,
      repMin: 8,
      repMax: 12,
      repsDisplay: "8–12",
      warmups: 1,
      unit: "kg/mano",
      unilateral: false,
      isTimeBased: false,
      restSeconds: 150,
      primaryMuscles: ["Isquiosurales", "Glúteo mayor"],
      secondaryMuscles: ["Erectores espinales", "Aductor mayor", "Trapecio"],
      youtubeQuery: "peso muerto rumano con mancuernas tecnica correcta shorts",
      guide: {
        setup: "Mancuernas pegadas a los muslos, escápulas activas hacia atrás-abajo de forma pareja y rodillas desbloqueadas en ángulo fijo.",
        lumbarCue: "Aplica bracing abdominal antes de bajar y empuja la cadera hacia atrás; detén el descenso apenas la cadera deje de retroceder.",
        commonMistake: "Bajar buscando tocar el suelo redondeando la espalda baja o alejar las mancuernas de las piernas."
      },
      variants: [
        {
          variantId: "s5_db_rdl__base",
          name: "Peso muerto rumano con mancuernas",
          unit: "kg/mano",
          unilateral: false,
          primaryMuscles: ["Isquiosurales", "Glúteo mayor"],
          secondaryMuscles: ["Erectores espinales", "Aductor mayor", "Trapecio"],
          youtubeQuery: "peso muerto rumano con mancuernas tecnica correcta shorts",
          guide: {
            setup: "Mancuernas pegadas a los muslos, escápulas activas hacia atrás-abajo de forma pareja y rodillas desbloqueadas en ángulo fijo.",
            lumbarCue: "Aplica bracing abdominal antes de bajar y empuja la cadera hacia atrás; detén el descenso apenas la cadera deje de retroceder.",
            commonMistake: "Bajar buscando tocar el suelo redondeando la espalda baja o alejar las mancuernas de las piernas."
          }
        }
      ]
    },

    s5_unilateral_leg_press: {
      id: "s5_unilateral_leg_press",
      sessionId: "s5",
      name: "Prensa unilateral a una pierna",
      sets: 3,
      repMin: 10,
      repMax: 12,
      repsDisplay: "10–12",
      warmups: 0,
      unit: "kg/lado",
      unilateral: true,
      isTimeBased: false,
      restSeconds: 105,
      primaryMuscles: ["Glúteo mayor", "Cuádriceps"],
      secondaryMuscles: ["Isquiosurales", "Aductores"],
      youtubeQuery: "prensa unilateral a una pierna tecnica correcta gluteo shorts",
      guide: {
        setup: "Inicia con la pierna menos dominante; pie en zona media-alta de la plataforma alineado con tu cadera y agarre firme en las asas.",
        lumbarCue: "Mantén ambos lados de la pelvis apoyados por igual en el asiento; frena la bajada antes de cualquier giro o despegue lumbar.",
        commonMistake: "Rotar la cadera hacia el lado libre al empujar o bloquear la rodilla con brusquedad en la extensión."
      },
      variants: [
        {
          variantId: "s5_unilateral_leg_press__base",
          name: "Prensa unilateral a una pierna",
          unit: "kg/lado",
          unilateral: true,
          primaryMuscles: ["Glúteo mayor", "Cuádriceps"],
          secondaryMuscles: ["Isquiosurales", "Aductores"],
          youtubeQuery: "prensa unilateral a una pierna tecnica correcta gluteo shorts",
          guide: {
            setup: "Inicia con la pierna menos dominante; pie en zona media-alta de la plataforma alineado con tu cadera y agarre firme en las asas.",
            lumbarCue: "Mantén ambos lados de la pelvis apoyados por igual en el asiento; frena la bajada antes de cualquier giro o despegue lumbar.",
            commonMistake: "Rotar la cadera hacia el lado libre al empujar o bloquear la rodilla con brusquedad en la extensión."
          }
        }
      ]
    },

    s5_lying_leg_curl: {
      id: "s5_lying_leg_curl",
      sessionId: "s5",
      name: "Curl femoral tumbado",
      sets: 3,
      repMin: 12,
      repMax: 15,
      repsDisplay: "12–15",
      warmups: 0,
      unit: "kg totales",
      unilateral: false,
      isTimeBased: false,
      restSeconds: 90,
      primaryMuscles: ["Isquiosurales"],
      secondaryMuscles: ["Gastrocnemio", "Glúteo mayor (estabilizador)"],
      youtubeQuery: "curl femoral tumbado en maquina tecnica correcta shorts",
      guide: {
        setup: "Rodillas justo en el borde del banco, rodillo sobre la parte baja de los gemelos y antebrazos apoyados relajando los hombros.",
        lumbarCue: "Presiona la pelvis y el pubis contra el banco durante toda la flexión; contrae suave el glúteo para impedir que la cadera suba.",
        commonMistake: "Levantar la cadera del banco al flexionar generando arqueo lumbar o soltar la bajada con rebote."
      },
      variants: [
        {
          variantId: "s5_lying_leg_curl__lying",
          name: "Curl femoral tumbado",
          unit: "kg totales",
          unilateral: false,
          primaryMuscles: ["Isquiosurales"],
          secondaryMuscles: ["Gastrocnemio", "Glúteo mayor (estabilizador)"],
          youtubeQuery: "curl femoral tumbado en maquina tecnica correcta shorts",
          guide: {
            setup: "Rodillas justo en el borde del banco, rodillo sobre la parte baja de los gemelos y antebrazos apoyados relajando los hombros.",
            lumbarCue: "Presiona la pelvis y el pubis contra el banco durante toda la flexión; contrae suave el glúteo para impedir que la cadera suba.",
            commonMistake: "Levantar la cadera del banco al flexionar generando arqueo lumbar o soltar la bajada con rebote."
          }
        },
        {
          variantId: "s5_lying_leg_curl__seated",
          name: "Curl femoral sentado",
          unit: "kg totales",
          unilateral: false,
          primaryMuscles: ["Isquiosurales"],
          secondaryMuscles: ["Gastrocnemio"],
          youtubeQuery: "curl femoral sentado tecnica correcta isquios shorts",
          guide: {
            setup: "Almohadilla firme sobre los muslos y eje alineado con las rodillas; espalda y hombros apoyados simétricamente.",
            lumbarCue: "Mantén la pelvis fija contra el respaldo sin inclinarte hacia adelante ni redondear la zona lumbar.",
            commonMistake: "Acortar el recorrido superior o empujar de forma desigual entre pierna izquierda y derecha."
          }
        }
      ]
    },

    s5_suitcase_carry: {
      id: "s5_suitcase_carry",
      sessionId: "s5",
      name: "Suitcase carry / Paseo de granjero a una mano",
      sets: 3,
      repMin: 35,
      repMax: 35,
      repsDisplay: "35s",
      warmups: 0,
      unit: "kg/mano",
      unilateral: true,
      isTimeBased: true,
      restSeconds: 75,
      primaryMuscles: ["Cuadrado lumbar", "Oblicuos", "Glúteo medio"],
      secondaryMuscles: ["Antebrazos (agarre)", "Trapecio", "Transverso abdominal"],
      youtubeQuery: "suitcase carry paseo de granjero a una mano tecnica correcta shorts",
      guide: {
        setup: "Toma una mancuerna o kettlebell con una sola mano manteniendo ambos hombros estrictamente a la misma altura horizontal.",
        lumbarCue: "Camina lento con pasos cortos y costillas apiladas; resiste la inclinación lateral hacia el peso y también la sobrecompensación al lado opuesto.",
        commonMistake: "Dejar caer el hombro cargado, caminar demasiado rápido o inclinar el torso para contrabalancear la carga."
      },
      variants: [
        {
          variantId: "s5_suitcase_carry__base",
          name: "Suitcase carry / Paseo de granjero a una mano",
          unit: "kg/mano",
          unilateral: true,
          primaryMuscles: ["Cuadrado lumbar", "Oblicuos", "Glúteo medio"],
          secondaryMuscles: ["Antebrazos (agarre)", "Trapecio", "Transverso abdominal"],
          youtubeQuery: "suitcase carry paseo de granjero a una mano tecnica correcta shorts",
          guide: {
            setup: "Toma una mancuerna o kettlebell con una sola mano manteniendo ambos hombros estrictamente a la misma altura horizontal.",
            lumbarCue: "Camina lento con pasos cortos y costillas apiladas; resiste la inclinación lateral hacia el peso y también la sobrecompensación al lado opuesto.",
            commonMistake: "Dejar caer el hombro cargado, caminar demasiado rápido o inclinar el torso para contrabalancear la carga."
          }
        }
      ]
    }
  };

  const MOBILITY = [
    {
      id: "mob_cat_camel",
      name: "Gato-camello",
      prescription: "2×8 ciclos lentos",
      durationSeconds: 90,
      focus: "Movilidad segmentaria de columna y lubricación articular",
      youtubeQuery: "gato camello movilidad columna tecnica correcta shorts",
      guide: {
        setup: "En cuadrupedia con manos bajo los hombros y rodillas bajo las caderas; peso repartido por igual en los cuatro apoyos.",
        lumbarCue: "Alterna flexión y extensión suaves acompañando con la respiración; busca fluidez sin forzar los extremos del rango.",
        commonMistake: "Mover demasiado rápido o colapsar los hombros hacia las orejas durante la extensión."
      }
    },
    {
      id: "mob_thread_needle",
      name: "Thread the needle",
      prescription: "2×6 reps por lado",
      durationSeconds: 90,
      focus: "Rotación torácica y descarga escapular",
      youtubeQuery: "thread the needle movilidad toracica tecnica correcta shorts",
      guide: {
        setup: "Desde cuadrupedia, desliza un brazo por debajo del torso apoyando hombro y sien suavemente mientras la otra mano estabiliza.",
        lumbarCue: "Mantén la cadera centrada sobre las rodillas para que el giro nazca en la espalda alta y no en la zona baja.",
        commonMistake: "Desplazar la pelvis lateralmente para llegar más lejos o contener la exhalación al rotar."
      }
    },
    {
      id: "mob_side_plank",
      name: "Plancha lateral",
      prescription: "2×25–30s por lado",
      durationSeconds: 90,
      focus: "Estabilidad lateral del tronco y alineación pélvica",
      youtubeQuery: "plancha lateral core tecnica correcta shorts",
      guide: {
        setup: "Antebrazo alineado justo debajo del hombro, piernas extendidas (o rodillas dobladas si buscas menos intensidad) y cuerpo en línea recta.",
        lumbarCue: "Eleva la cadera manteniendo costillas cerradas y pelvis perpendicular al suelo; iguala el tiempo y calidad en ambos lados.",
        commonMistake: "Dejar caer la cadera hacia el piso o hundir el hombro de apoyo acercándolo a la oreja."
      }
    },
    {
      id: "mob_bird_dog",
      name: "Bird-dog",
      prescription: "2×8 reps por lado (pausa 2s)",
      durationSeconds: 90,
      focus: "Control antirrotacional y coordinación cruzada",
      youtubeQuery: "bird dog ejercicio estabilidad lumbar tecnica correcta shorts",
      guide: {
        setup: "En cuadrupedia neutra, empuja el suelo con las manos para estabilizar escápulas antes de despegar brazo y pierna opuestos.",
        lumbarCue: "Extiende el talón hacia atrás sin subir la pierna por encima de la línea de la cadera; imagina equilibrar un vaso sobre la espalda baja.",
        commonMistake: "Rotar la pelvis hacia el lado de la pierna elevada o arquear la zona lumbar al estirar."
      }
    }
  ];

  const DEFAULT_FOODS = [
    {
      id: "food_oatmeal_bowl",
      name: "Bowl Avena Quaker (60g) + Yogurt Natural Chivería (150g) + Creatina",
      kcal: 320,
      protein: 13.5,
      carbs: 48,
      fiber: 6.0,
      satFat: 3.5
    },
    {
      id: "food_yogurt_natural",
      name: "Yogurt Natural Chivería (150g)",
      kcal: 95,
      protein: 5.5,
      carbs: 8,
      fiber: 0.0,
      satFat: 2.8
    },
    {
      id: "food_yogurt_griego_000",
      name: "Yogurt Griego Triple Cero Chivería (150g)",
      kcal: 85,
      protein: 14.0,
      carbs: 6,
      fiber: 0.0,
      satFat: 0.0
    },
    {
      id: "food_kobe_acevichado",
      name: "Rollo acevichado de Kobe (1 porción)",
      kcal: 540,
      protein: 22.0,
      carbs: 62,
      fiber: 3.0,
      satFat: 5.5
    },
    {
      id: "food_encebollado",
      name: "Encebollado tradicional (1 plato)",
      kcal: 460,
      protein: 34.0,
      carbs: 52,
      fiber: 4.5,
      satFat: 2.2
    },
    {
      id: "food_arroz_con_pollo",
      name: "Arroz con pollo casero (1 plato)",
      kcal: 520,
      protein: 32.0,
      carbs: 64,
      fiber: 3.5,
      satFat: 3.2
    },
    {
      id: "food_chicken_breast",
      name: "Pechuga de pollo a la plancha (170g)",
      kcal: 280,
      protein: 52.0,
      carbs: 0,
      fiber: 0.0,
      satFat: 1.7
    },
    {
      id: "food_eggs_whites",
      name: "2 huevos enteros + 3 claras",
      kcal: 195,
      protein: 23.4,
      carbs: 1.5,
      fiber: 0.0,
      satFat: 3.2
    },
    {
      id: "food_tuna_sardines",
      name: "Lata de atún en agua / sardinas",
      kcal: 145,
      protein: 28.0,
      carbs: 0,
      fiber: 0.0,
      satFat: 0.9
    },
    {
      id: "food_chochos_lentils",
      name: "Chochos o lentejas cocidas (1 taza)",
      kcal: 220,
      protein: 18.0,
      carbs: 32,
      fiber: 11.0,
      satFat: 0.5
    }
  ];

  /* ========================================================
     GENERADOR DETERMINISTA DE 6 SEMANAS PARA MODO DEMO
     (Anclado a la fecha actual del dispositivo)
     ======================================================== */
  function buildDemoData() {
    const TOTAL_DAYS = 42;
    const now = new Date();
    const anchor = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);

    function formatDate(dateObj) {
      const y = dateObj.getFullYear();
      const m = String(dateObj.getMonth() + 1).padStart(2, "0");
      const d = String(dateObj.getDate()).padStart(2, "0");
      return y + "-" + m + "-" + d;
    }

    function addDays(base, delta) {
      const copy = new Date(base.getTime());
      copy.setDate(copy.getDate() + delta);
      return copy;
    }

    function round1(n) {
      return Math.round(n * 10) / 10;
    }

    function roundHalf(n) {
      return Math.round(n * 2) / 2;
    }

    // Cargas base y progresión realista por variantId (6 ciclos de progreso)
    const progressionMap = {
      s1_incline_db_press__base: { start: 22, step: 1, repsBase: 9 },
      s1_chest_supported_row__base: { start: 55, step: 2.5, repsBase: 10 },
      s1_unilateral_lat_pulldown__base: { start: 27.5, step: 1.5, repsBase: 10 },
      s1_seated_db_ohp__base: { start: 16, step: 1, repsBase: 9 },
      s1_cable_lateral_raise__base: { start: 7.5, step: 0.5, repsBase: 13 },
      s1_pallof_press__base: { start: 12.5, step: 1, repsBase: 12 },

      s2_leg_press__incline: { start: 140, step: 7.5, repsBase: 10 },
      s2_leg_press__hack_squat: { start: 80, step: 5, repsBase: 9 },
      s2_bulgarian_split_squat__base: { start: 14, step: 1, repsBase: 8 },
      s2_leg_extension__base: { start: 55, step: 2.5, repsBase: 13 },
      s2_seated_leg_curl__base: { start: 50, step: 2.5, repsBase: 11 },
      s2_calf_raise__base: { start: 110, step: 5, repsBase: 13 },
      s2_dead_bug__base: { start: 0, step: 0, repsBase: 10 },

      s3_flat_db_press__db: { start: 24, step: 1, repsBase: 9 },
      s3_flat_db_press__convergent: { start: 65, step: 2.5, repsBase: 10 },
      s3_cable_fly__cable: { start: 12.5, step: 0.5, repsBase: 13 },
      s3_cable_fly__peck_deck: { start: 45, step: 2.5, repsBase: 13 },
      s3_low_cable_lateral_raise__base: { start: 7.5, step: 0.5, repsBase: 13 },
      s3_triceps_pushdown__base: { start: 25, step: 1.5, repsBase: 11 },
      s3_overhead_triceps_ext__base: { start: 22.5, step: 1, repsBase: 13 },

      s4_neutral_lat_pulldown__base: { start: 60, step: 2.5, repsBase: 10 },
      s4_unilateral_seated_row__base: { start: 30, step: 1.5, repsBase: 11 },
      s4_cable_pullover__base: { start: 25, step: 1, repsBase: 13 },
      s4_face_pulls__base: { start: 20, step: 1, repsBase: 15 },
      s4_incline_db_curl__base: { start: 12, step: 0.5, repsBase: 10 },
      s4_cable_hammer_curl__base: { start: 22.5, step: 1.5, repsBase: 11 },

      s5_hip_thrust__machine: { start: 120, step: 7.5, repsBase: 10 },
      s5_hip_thrust__barbell: { start: 100, step: 5, repsBase: 10 },
      s5_db_rdl__base: { start: 22, step: 1.5, repsBase: 10 },
      s5_unilateral_leg_press__base: { start: 65, step: 2.5, repsBase: 10 },
      s5_lying_leg_curl__lying: { start: 42.5, step: 2.5, repsBase: 12 },
      s5_lying_leg_curl__seated: { start: 47.5, step: 2.5, repsBase: 13 },
      s5_suitcase_carry__base: { start: 22, step: 1.5, repsBase: 35 }
    };

    const foodById = {};
    DEFAULT_FOODS.forEach(function (f) {
      foodById[f.id] = f;
    });

    // Plantillas diarias realistas (equilibrio fibra alta vs grasa saturada controlada)
    const mealTemplates = [
      {
        label: "Día de entrenamiento limpio",
        ids: ["food_oatmeal_bowl", "food_encebollado", "food_yogurt_griego_000", "food_chicken_breast", "food_chochos_lentils"],
        extra: { kcal: 340, protein: 8, carbs: 58, fiber: 8.5, satFat: 1.8 }
      },
      {
        label: "Día alto en proteína y fibra",
        ids: ["food_oatmeal_bowl", "food_arroz_con_pollo", "food_yogurt_griego_000", "food_eggs_whites", "food_chochos_lentils"],
        extra: { kcal: 290, protein: 6, carbs: 46, fiber: 7.0, satFat: 1.5 }
      },
      {
        label: "Día de oficina práctico",
        ids: ["food_oatmeal_bowl", "food_arroz_con_pollo", "food_yogurt_natural", "food_tuna_sardines", "food_chochos_lentils"],
        extra: { kcal: 380, protein: 10, carbs: 54, fiber: 6.5, satFat: 2.4 }
      },
      {
        label: "Día de carga moderada",
        ids: ["food_oatmeal_bowl", "food_encebollado", "food_chicken_breast", "food_eggs_whites", "food_chochos_lentils"],
        extra: { kcal: 310, protein: 7, carbs: 50, fiber: 7.5, satFat: 1.9 }
      },
      {
        label: "Sábado flexible con sushi",
        ids: ["food_oatmeal_bowl", "food_kobe_acevichado", "food_yogurt_griego_000", "food_chicken_breast"],
        extra: { kcal: 320, protein: 8, carbs: 44, fiber: 5.5, satFat: 4.8 }
      },
      {
        label: "Domingo de rodada (reposición)",
        ids: ["food_oatmeal_bowl", "food_encebollado", "food_yogurt_griego_000", "food_eggs_whites", "food_chochos_lentils"],
        extra: { kcal: 460, protein: 10, carbs: 78, fiber: 9.0, satFat: 2.5 }
      }
    ];

    const sundayRideRoutes = [
      { title: "Fondo suave Z2 · Ruta plana", distanceKm: 32.4, durationMin: 88, elevationM: 310, rpe: 6, lumbarAfter: "green" },
      { title: "Rodada de cadencia · Circuito valle", distanceKm: 38.6, durationMin: 104, elevationM: 460, rpe: 7, lumbarAfter: "green" },
      { title: "Ascenso progresivo · Tramo largo", distanceKm: 44.2, durationMin: 126, elevationM: 690, rpe: 8, lumbarAfter: "yellow" },
      { title: "Rodada regenerativa · Ciclopaseo", distanceKm: 28.5, durationMin: 76, elevationM: 240, rpe: 5, lumbarAfter: "green" },
      { title: "Fondo mixto · Ritmo constante Z2", distanceKm: 41.8, durationMin: 112, elevationM: 540, rpe: 7, lumbarAfter: "green" },
      { title: "Rodada larga dominical · Tempo final", distanceKm: 46.5, durationMin: 124, elevationM: 610, rpe: 7.5, lumbarAfter: "green" }
    ];

    const workouts = [];
    const bodyweight = [];
    const nutrition = [];
    const lumbarLog = [];
    const bikeRides = [];

    // Frecuencia flexible: 4 a 5 sesiones/semana (Lun, Mar, Jue, Vie y la mayoría de Sábados)
    const sessionRunCount = { s1: 0, s2: 0, s3: 0, s4: 0, s5: 0 };
    let queueCursor = 0;
    let sundayCounter = 0;

    // Semáforo lumbar: días específicos con aviso amarillo para demostrar trazabilidad real
    const yellowDayOffsets = { 11: "Ligera rigidez tras jornada larga sentado; se priorizó calentamiento y bracing.", 18: "Fatiga acumulada post-rodada con desnivel; movilidad extra antes de entrenar.", 29: "Sensación de carga leve en zona baja; se mantuvo RIR 2 en bisagra de cadera.", 36: "Rigidez matutina leve; desapareció tras Gato-camello y Dead bug." };
    const redDayOffsets = { 19: "Tensión lumbar alta al despertar; día de descanso activo y bloque de movilidad." };

    for (let dayIdx = 0; dayIdx < TOTAL_DAYS; dayIdx++) {
      const offsetFromToday = dayIdx - (TOTAL_DAYS - 1);
      const currentDate = addDays(anchor, offsetFromToday);
      const dateStr = formatDate(currentDate);
      const weekday = currentDate.getDay(); // 0=Dom, 1=Lun, ..., 6=Sab
      const weekIndex = Math.floor(dayIdx / 7); // 0..5

      // 1. Semáforo lumbar diario
      let lumbarStatus = "green";
      let stiffness = 1;
      let lumbarNote = "Zona lumbar suelta y sin molestias.";
      if (redDayOffsets[dayIdx]) {
        lumbarStatus = "red";
        stiffness = 4;
        lumbarNote = redDayOffsets[dayIdx];
      } else if (yellowDayOffsets[dayIdx]) {
        lumbarStatus = "yellow";
        stiffness = 3;
        lumbarNote = yellowDayOffsets[dayIdx];
      } else if (weekday === 1 && weekIndex % 2 === 1) {
        stiffness = 2;
        lumbarNote = "Carga normal tras rodada dominical; buena respuesta al movimiento.";
      }

      lumbarLog.push({
        date: dateStr,
        status: lumbarStatus,
        stiffness: stiffness,
        note: lumbarNote
      });

      // 2. Peso corporal (5 registros por semana con fluctuación natural y tendencia controlada)
      if (weekday !== 3 && weekday !== 6) {
        const trendKg = 72.4 - (dayIdx * 0.031);
        const dailyWave = ((dayIdx % 5) - 2) * 0.14 + (weekday === 1 ? 0.25 : 0);
        bodyweight.push({
          date: dateStr,
          kg: round1(trendKg + dailyWave)
        });
      }

      // 3. Nutrición diaria (fibra vs grasa saturada)
      let tpl;
      if (weekday === 0) {
        tpl = mealTemplates[5];
      } else if (weekday === 6) {
        tpl = mealTemplates[4];
      } else {
        tpl = mealTemplates[(dayIdx + weekIndex) % 4];
      }

      const totals = {
        kcal: tpl.extra.kcal,
        protein: tpl.extra.protein,
        carbs: tpl.extra.carbs,
        fiber: tpl.extra.fiber,
        satFat: tpl.extra.satFat
      };
      const loggedItems = tpl.ids.map(function (fid) {
        const f = foodById[fid];
        totals.kcal += f.kcal;
        totals.protein += f.protein;
        totals.carbs += f.carbs;
        totals.fiber += f.fiber;
        totals.satFat += f.satFat;
        return {
          foodId: f.id,
          name: f.name,
          servings: 1,
          kcal: f.kcal,
          protein: f.protein,
          carbs: f.carbs,
          fiber: f.fiber,
          satFat: f.satFat
        };
      });

      // Pequeña variación diaria determinista
      const fiberAdj = ((dayIdx % 3) - 1) * 1.6;
      const satFatAdj = ((dayIdx % 4) - 1) * 0.8;

      nutrition.push({
        date: dateStr,
        label: tpl.label,
        kcal: Math.round(totals.kcal + fiberAdj * 10),
        protein: round1(totals.protein),
        carbs: round1(totals.carbs + fiberAdj * 2),
        fiber: round1(Math.max(16, totals.fiber + fiberAdj)),
        satFat: round1(Math.max(7, totals.satFat + satFatAdj)),
        items: loggedItems
      });

      // 4. Rodadas de bicicleta de domingo
      if (weekday === 0) {
        const route = sundayRideRoutes[sundayCounter % sundayRideRoutes.length];
        sundayCounter += 1;
        bikeRides.push({
          id: "ride_" + dateStr,
          date: dateStr,
          title: route.title,
          distanceKm: route.distanceKm,
          durationMin: route.durationMin,
          elevationM: route.elevationM,
          rpe: route.rpe,
          lumbarAfter: route.lumbarAfter
        });
      }

      // 5. Entrenamientos en cola flexible (evita domingos, miércoles y el día rojo de descanso)
      const isTrainingDay =
        weekday !== 0 &&
        weekday !== 3 &&
        !(weekday === 6 && weekIndex % 2 === 1) &&
        lumbarStatus !== "red" &&
        dayIdx < TOTAL_DAYS - 1; // Deja "hoy" listo para iniciar la siguiente sesión

      if (isTrainingDay) {
        const sessionObj = SESSIONS[queueCursor];
        const runIdx = sessionRunCount[sessionObj.id];
        sessionRunCount[sessionObj.id] += 1;
        queueCursor = (queueCursor + 1) % SESSIONS.length;

        const entries = sessionObj.exerciseIds.map(function (exId) {
          const ex = EXERCISES[exId];
          // Alternar variantes en ciclos puntuales para demostrar historial separado de 1RM
          let selectedVariant = ex.variants[0];
          if (ex.variants.length > 1) {
            if (exId === "s2_leg_press" && (runIdx === 2 || runIdx === 4)) {
              selectedVariant = ex.variants[1];
            } else if (exId === "s3_flat_db_press" && (runIdx === 3)) {
              selectedVariant = ex.variants[1];
            } else if (exId === "s3_cable_fly" && (runIdx === 1 || runIdx === 4)) {
              selectedVariant = ex.variants[1];
            } else if (exId === "s5_hip_thrust" && (runIdx === 2 || runIdx === 4)) {
              selectedVariant = ex.variants[1];
            } else if (exId === "s5_lying_leg_curl" && (runIdx === 3)) {
              selectedVariant = ex.variants[1];
            }
          }

          const prog = progressionMap[selectedVariant.variantId];
          const yellowFactor = lumbarStatus === "yellow" ? 0.92 : 1;
          const workingWeight =
            prog.start === 0
              ? 0
              : roundHalf((prog.start + prog.step * runIdx) * yellowFactor);

          const setsData = [];

          // Series de aproximación (warmups)
          for (let w = 0; w < ex.warmups; w++) {
            const pct = w === 0 ? 0.55 : 0.78;
            setsData.push({
              setNumber: w + 1,
              isWarmup: true,
              weight: workingWeight === 0 ? 0 : roundHalf(workingWeight * pct),
              reps: w === 0 ? 8 : 5,
              rir: null,
              completed: true
            });
          }

          // Series efectivas
          for (let s = 0; s < ex.sets; s++) {
            let targetReps;
            if (ex.isTimeBased) {
              targetReps = Math.min(40, ex.repMin + Math.floor(runIdx / 2) * 2);
            } else {
              const repBump = runIdx % 3;
              const fatigueDrop = s === ex.sets - 1 ? 1 : 0;
              targetReps = Math.max(
                ex.repMin,
                Math.min(ex.repMax, prog.repsBase + repBump - fatigueDrop)
              );
            }

            setsData.push({
              setNumber: s + 1,
              isWarmup: false,
              weight: workingWeight,
              reps: targetReps,
              rir: lumbarStatus === "yellow" ? 2 : s === ex.sets - 1 ? 1 : 2,
              completed: true
            });
          }

          return {
            exerciseId: ex.id,
            variantId: selectedVariant.variantId,
            variantName: selectedVariant.name,
            unit: selectedVariant.unit,
            unilateral: selectedVariant.unilateral,
            isTimeBased: ex.isTimeBased,
            sets: setsData
          };
        });

        workouts.push({
          id: "wk_" + dateStr + "_" + sessionObj.id,
          date: dateStr,
          sessionId: sessionObj.id,
          sessionName: sessionObj.name,
          durationMin: sessionObj.estimatedMinutes + ((runIdx % 3) * 3 - 2),
          lumbarStatus: lumbarStatus,
          mobilityDone: lumbarStatus === "yellow" || runIdx % 2 === 0,
          notes:
            lumbarStatus === "yellow"
              ? "Sesión controlada con foco en bracing y RIR conservador."
              : "Buena estabilidad de hombros y progresión limpia.",
          entries: entries
        });
      }
    }

    return {
      generatedAt: formatDate(anchor),
      weeksCovered: 6,
      nextQueueIndex: queueCursor,
      nextSessionId: SESSIONS[queueCursor].id,
      workouts: workouts,
      bodyweight: bodyweight,
      nutrition: nutrition,
      lumbarLog: lumbarLog,
      bikeRides: bikeRides
    };
  }

  global.VEKTOR_DATA = {
    version: "1.0.0",
    SESSIONS: SESSIONS,
    EXERCISES: EXERCISES,
    MOBILITY: MOBILITY,
    DEFAULT_FOODS: DEFAULT_FOODS,
    DEMO_DATA: buildDemoData(),
    buildDemoData: buildDemoData
  };
})(window);