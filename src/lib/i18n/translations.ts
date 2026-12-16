export type Locale = "es" | "en";

export interface Translations {
  meta: {
    title: string;
    description: string;
  };
  a11y: {
    skipToContent: string;
    mainNav: string;
    languageSwitcher: string;
    openMenu: string;
    closeMenu: string;
    mobileNavTitle: string;
    mobileNavDescription: string;
    officialSocials: string;
    streamDeskTabs: string;
    communityFilterTabs: string;
    splitModeSwitcher: string;
    morphModeSwitcher: string;
    closeDialog: string;
    toastRegion: string;
    brandHome: string;
    canvas3dLabel: string;
  };
  nav: {
    live: string;
    stream: string;
    community: string;
    socials: string;
    awards: string;
    watchKick: string;
  };
  status: {
    live: string;
    offline: string;
    checking: string;
    viewersSingular: string;
    viewersPlural: string;
    unknownTitle: string;
  };
  hero: {
    headline: string;
    standfirst: string;
    primaryCta: string;
    liveLinePrefix: string;
    scrollHint: string;
    logoAlt: string;
    copiedLink: string;
    copiedDescription: string;
  };
  morphStage: {
    eyebrow: string;
    heading: string;
    subheading: string;
    cardHeader: string;
    modeStreamer: string;
    modeFdn: string;
    tabs: {
      all: string;
      challenges: string;
      gaming: string;
      reactions: string;
    };
    totalLabelLive: string;
    totalLabelOffline: string;
    offlineValue: string;
    lineItemsSuffix: string;
    viewChannel: string;
    goToKick: string;
  };
  splitSlab: {
    eyebrow: string;
    headingLive: string;
    headingCommunity: string;
    tabLive: string;
    tabCommunity: string;
    liveItems: readonly {
      id: string;
      title: string;
      points: readonly string[];
    }[];
    communityItems: readonly {
      id: string;
      title: string;
      points: readonly string[];
    }[];
    communityCardEyebrow: string;
    communityCardTitle: string;
    communityCardBody: string;
    communityCardCta: string;
    communityCardMeta: string;
  };
  stage: {
    playerTitle: string;
    skeletonLabel: string;
    fallbackTitle: string;
    fallbackBody: string;
    fallbackCta: string;
    loadPlayerCta: string;
    openKick: string;
    copyChannel: string;
  };
  pillars: {
    eyebrow: string;
    heading: string;
    items: readonly {
      id: string;
      title: string;
      description: string;
      cta: string;
    }[];
  };
  community: {
    eyebrow: string;
    heading: string;
    description: string;
    submitCta: string;
    badgeOfficial: string;
    badgeFan: string;
    visitCta: string;
    filters: {
      all: string;
      instagram: string;
      tiktok: string;
      discord: string;
    };
    emptyTitle: string;
    emptyBody: string;
    emptyCta: string;
    dialog: {
      title: string;
      description: string;
      stepsTitle: string;
      steps: readonly string[];
      templateLabel: string;
      templateBody: string;
      copyTemplate: string;
      copiedTemplate: string;
      openDiscord: string;
      openX: string;
      close: string;
    };
  };
  socialsSlab: {
    eyebrow: string;
    heading: string;
    lead: string;
    cta: string;
  };
  closing: {
    heading: string;
    cta: string;
    emblemAlt: string;
  };
  footer: {
    rights: string;
    builtBy: string;
  };
  awards: {
    eyebrow: string;
    loading: string;
    loadError: string;
    retry: string;
    backHome: string;
    totalVotersSingular: string;
    totalVotersPlural: string;
    hiddenResultsNote: string;
    signInWithKick: string;
    signedInAs: string;
    logout: string;
    votedProgress: string;
    votingClosedTitle: string;
    votingClosedBody: string;
    authNeededHint: string;
    authErrorPrefix: string;
    authErrors: {
      cancelled: string;
      invalid_state: string;
      config: string;
      generic: string;
    };
    categoryNavLabel: string;
    categoryVotesSingular: string;
    categoryVotesPlural: string;
    statusOpen: string;
    statusVoted: string;
    statusIpLocked: string;
    statusClosed: string;
    ipLockedNotice: string;
    votedNotice: string;
    selectCandidate: string;
    selectedCandidate: string;
    confirmVote: string;
    submittingVote: string;
    cancelSelection: string;
    immutableWarning: string;
    yourVoteBadge: string;
    viewCandidateLink: string;
    voteSuccessTitle: string;
    voteSuccessBody: string;
    voteErrorAccount: string;
    voteErrorIp: string;
    voteErrorGeneric: string;
    emptyTitle: string;
    emptyBody: string;
  };
}

export const translations: Record<Locale, Translations> = {
  es: {
    meta: {
      title: "Feeden (FDN) | Streamer argentino en vivo en Kick",
      description:
        "Sitio oficial de Feeden (FDN), streamer argentino en Kick. Just Chatting, reacciones, retos y partidas de Fortnite, Clash of Clans y GTA VI en vivo, YouTube y comunidad.",
    },
    a11y: {
      skipToContent: "Ir al contenido principal",
      mainNav: "Navegación principal",
      languageSwitcher: "Cambiar idioma",
      openMenu: "Abrir menú de navegación",
      closeMenu: "Cerrar menú de navegación",
      mobileNavTitle: "Feeden",
      mobileNavDescription: "Navegación principal del sitio de Feeden.",
      officialSocials: "Redes oficiales de Feeden",
      streamDeskTabs: "Categorías de videos de YouTube de Feeden",
      communityFilterTabs: "Filtrar cuentas de la comunidad por plataforma",
      splitModeSwitcher: "Cambiar entre el stream en vivo y el Discord de la comunidad",
      morphModeSwitcher: "Alternar modo del modelo 3D entre Feeden y Yoda FDN",
      closeDialog: "Cerrar ventana",
      toastRegion: "Notificaciones",
      brandHome: "Feeden inicio",
      canvas3dLabel: "Modelo 3D interactivo de Feeden transformándose en el emblema Yoda FDN",
    },
    nav: {
      live: "Videos",
      stream: "En vivo",
      community: "Comunidad",
      socials: "Redes",
      awards: "Premios",
      watchKick: "Ver en Kick",
    },
    status: {
      live: "En vivo",
      offline: "Offline",
      checking: "Verificando",
      viewersSingular: "viewer",
      viewersPlural: "viewers",
      unknownTitle: "Stream en Kick",
    },
    hero: {
      headline: "Prendé el stream, sumate a la FDN.",
      standfirst:
        "Just Chatting, reacciones, desafíos y partidas de Fortnite, Clash of Clans y GTA VI desde Argentina. Todo lo de Feeden en Kick, YouTube y la comunidad.",
      primaryCta: "Ver en Kick",
      liveLinePrefix: "Ahora en Kick",
      scrollHint: "Ver los últimos videos",
      logoAlt: "Emblema oficial de Feeden FDN",
      copiedLink: "Link copiado",
      copiedDescription: "kick.com/feeden listo para compartir.",
    },
    morphStage: {
      eyebrow: "YOUTUBE · @FEEDEN_",
      heading: "Lo último en YouTube.",
      subheading:
        "Retos, reacciones y las mejores partidas del stream, directo del canal oficial.",
      cardHeader: "ÚLTIMOS VIDEOS",
      modeStreamer: "Feeden",
      modeFdn: "Modo FDN",
      tabs: {
        all: "Todo",
        challenges: "Retos",
        gaming: "Gaming",
        reactions: "Chat",
      },
      totalLabelLive: "EN VIVO EN KICK",
      totalLabelOffline: "CANAL DE YOUTUBE",
      offlineValue: "@Feeden_",
      lineItemsSuffix: "videos recientes",
      viewChannel: "Ver canal",
      goToKick: "Ir a Kick",
    },
    splitSlab: {
      eyebrow: "KICK Y DISCORD",
      headingLive: "Qué pasa cuando Feeden prende.",
      headingCommunity: "La FDN sigue en Discord.",
      tabLive: "En vivo en Kick",
      tabCommunity: "Comunidad FDN",
      liveItems: [
        {
          id: "chatting",
          title: "Just Chatting y reacciones",
          points: [
            "Charlas largas con el chat, anécdotas y humor sin filtro",
            "Reacciones en vivo a videos virales, tráilers y los TikToks más raros que manda la gente",
            "Ida y vuelta constante con la comunidad durante todo el vivo",
          ],
        },
        {
          id: "gaming",
          title: "Fortnite, Clash of Clans y GTA VI",
          points: [
            "Partidas de Fortnite y Clash of Clans jugando con el chat",
            "GTA VI en vivo explorando todo junto a la FDN",
            "Salas privadas y desafíos en directo con la comunidad",
          ],
        },
        {
          id: "challenges",
          title: "Retos del canal",
          points: [
            "Retos como el de la PS5 y el GTA VI en 80 días",
            "Apuestas y dinámicas que define el chat en el momento",
            "Los mejores momentos después suben en videos, shorts y clips",
          ],
        },
      ],
      communityItems: [
        {
          id: "discord",
          title: "El Discord de la FDN",
          points: [
            "Te enterás al toque cada vez que Feeden prende en Kick",
            "Salas de voz, memes, gaming y charla todo el día",
            "Proponé ideas de retos y mandá videos para reaccionar en vivo",
          ],
        },
        {
          id: "fanpages",
          title: "Clips, shorts y fanpages",
          points: [
            "Clips y shorts diarios en Instagram y TikTok armados por la gente",
            "Los mejores momentos del chat guardados para volver a verlos",
            "Si tenés una cuenta fan de Feeden, podés sumarla en el directorio",
          ],
        },
        {
          id: "vibe",
          title: "Reglas simples del chat",
          points: [
            "Buena onda siempre, cero spam ni links raros",
            "Traé tus mejores TikToks, memes e ideas para el stream",
            "Respeto en el chat para pasarla bien en cada vivo",
          ],
        },
      ],
      communityCardEyebrow: "DISCORD OFICIAL",
      communityCardTitle: "Pasate por el Discord de la FDN.",
      communityCardBody:
        "Avisos apenas prende Feeden, memes, partidas con el chat y canales para mandar tus videos, shorts y clips.",
      communityCardCta: "Entrar al Discord",
      communityCardMeta: "Abierto a toda la comunidad FDN",
    },
    stage: {
      playerTitle: "Stream en vivo de Feeden en Kick",
      skeletonLabel: "Cargando Kick…",
      fallbackTitle: "Ver el vivo directo en Kick",
      fallbackBody:
        "Si tu navegador bloquea el reproductor acá, abrí el canal directamente en Kick.",
      fallbackCta: "Abrir kick.com/feeden",
      loadPlayerCta: "Reintentar",
      openKick: "Abrir en Kick",
      copyChannel: "Copiar link",
    },
    pillars: {
      eyebrow: "QUÉ PASA EN EL VIVO",
      heading: "Todo en un mismo stream.",
      items: [
        {
          id: "gaming",
          title: "Gaming en vivo",
          description:
            "Partidas de Fortnite, aldeas de Clash of Clans y GTA VI jugando en directo con todo el chat.",
          cta: "Ver en Kick",
        },
        {
          id: "reactions",
          title: "Reacciones y virales",
          description:
            "Tráilers, TikToks bizarros que manda el chat y videos virales reaccionados sin filtro en vivo.",
          cta: "Ver en YouTube",
        },
        {
          id: "just-chatting",
          title: "Just Chatting y humor",
          description:
            "Charlas largas, anécdotas y el ida y vuelta diario con la gente que banca el stream desde el principio.",
          cta: "Ir al vivo",
        },
        {
          id: "challenges",
          title: "Retos",
          description:
            "Retos como los 80 días por la PS5 y el GTA VI, apuestas en vivo y dinámicas con el chat.",
          cta: "Ver en TikTok",
        },
        {
          id: "community-clips",
          title: "Comunidad 24/7",
          description:
            "Discord activo todo el día y fanpages que suben los mejores clips y shorts de cada stream.",
          cta: "Explorar comunidad",
        },
      ],
    },
    community: {
      eyebrow: "COMUNIDAD FDN",
      heading: "Fanpages y cuentas de clips.",
      description:
        "Las cuentas de Instagram, TikTok y Discord que arma la gente alrededor de cada vivo.",
      submitCta: "Sumar tu cuenta",
      badgeOfficial: "Oficial",
      badgeFan: "Fanpage",
      visitCta: "Visitar",
      filters: {
        all: "Todos",
        instagram: "Instagram",
        tiktok: "TikTok",
        discord: "Discord",
      },
      emptyTitle: "Todavía no hay cuentas en esta categoría",
      emptyBody: "¿Manejás una cuenta de clips o shorts de Feeden? Mandanos el link y la sumamos.",
      emptyCta: "Enviar mi cuenta",
      dialog: {
        title: "Sumar cuenta de la comunidad",
        description:
          "Si manejás una fanpage o cuenta de clips y shorts de Feeden, copiá esta plantilla y enviala por Discord o X para sumarla acá.",
        stepsTitle: "CÓMO PARTICIPAR",
        steps: [
          "Copiá la plantilla con el nombre de tu cuenta, plataforma y link directo.",
          "Enviala en el Discord oficial de la FDN o por mensaje a @Feeden_ en X.",
          "Una vez revisada, aparece publicada en esta sección.",
        ],
        templateLabel: "PLANTILLA DE ENVÍO",
        templateBody:
          "Nombre de la cuenta:\nPlataforma (Instagram / TikTok / YouTube / X):\nUsuario (@handle):\nLink del perfil:\nDescripción corta:",
        copyTemplate: "Copiar plantilla",
        copiedTemplate: "Plantilla copiada",
        openDiscord: "Abrir Discord",
        openX: "Ir a @Feeden_",
        close: "Cerrar",
      },
    },
    socialsSlab: {
      eyebrow: "REDES OFICIALES",
      heading: "Dónde encontrar a Feeden.",
      lead:
        "Todas las cuentas oficiales de Feeden en un solo lugar para no perderte ningún vivo, video ni short.",
      cta: "Entrar al Discord",
    },
    closing: {
      heading: "Nos vemos en el próximo vivo.",
      cta: "Ver en Kick",
      emblemAlt: "Emblema oficial FDN",
    },
    footer: {
      rights: "Feeden (FDN). Comunidad oficial en Kick.",
      builtBy: "Hecho por kbtale",
    },
    awards: {
      eyebrow: "PREMIOS FDN",
      loading: "Cargando ternas y candidatos…",
      loadError: "No pudimos cargar la votación en este momento.",
      retry: "Reintentar",
      backHome: "Volver al inicio",
      totalVotersSingular: "persona ya votó",
      totalVotersPlural: "personas ya votaron",
      hiddenResultsNote: "Los porcentajes y ganadores quedan ocultos hasta la entrega en vivo con Feeden.",
      signInWithKick: "Iniciar sesión con Kick",
      signedInAs: "Conectado como",
      logout: "Cerrar sesión",
      votedProgress: "categorías votadas",
      votingClosedTitle: "La votación está cerrada",
      votingClosedBody: "Feeden cerró las urnas para esta edición. Seguí el vivo en Kick para conocer a los ganadores.",
      authNeededHint: "Iniciá sesión con tu cuenta de Kick para votar. Un voto definitivo por categoría y por conexión.",
      authErrorPrefix: "No pudimos completar el ingreso con Kick:",
      authErrors: {
        cancelled: "cancelaste la autorización en Kick.",
        invalid_state: "la sesión de ingreso expiró. Intentá de nuevo.",
        config: "falta completar las credenciales de Kick en el servidor.",
        generic: "hubo un problema al validar tu cuenta. Probá otra vez.",
      },
      categoryNavLabel: "Categorías de los Premios FDN",
      categoryVotesSingular: "voto en esta terna",
      categoryVotesPlural: "votos en esta terna",
      statusOpen: "Abierta",
      statusVoted: "Tu voto registrado",
      statusIpLocked: "Bloqueada en esta conexión",
      statusClosed: "Cerrada",
      ipLockedNotice: "Ya se registró un voto en esta categoría desde esta conexión (límite de un voto por IP por terna).",
      votedNotice: "Voto confirmado y definitivo. No se puede modificar.",
      selectCandidate: "Elegir",
      selectedCandidate: "Seleccionado",
      confirmVote: "Confirmar voto definitivo",
      submittingVote: "Enviando voto…",
      cancelSelection: "Cambiar antes de confirmar",
      immutableWarning: "Una vez confirmado, el voto es definitivo y no se puede cambiar.",
      yourVoteBadge: "Tu voto",
      viewCandidateLink: "Ver referencia",
      voteSuccessTitle: "Voto registrado",
      voteSuccessBody: "Tu voto quedó guardado para la terna.",
      voteErrorAccount: "Tu cuenta de Kick ya votó en esta categoría.",
      voteErrorIp: "Ya existe un voto en esta categoría desde esta IP.",
      voteErrorGeneric: "No se pudo guardar tu voto. Intentá de nuevo.",
      emptyTitle: "Todavía no hay categorías activas",
      emptyBody: "Cuando Feeden cargue las ternas en la planilla, van a aparecer acá al toque.",
    },
  },
  en: {
    meta: {
      title: "Feeden (FDN) | Argentine Kick Streamer",
      description:
        "Official site for Feeden (FDN), Argentine streamer on Kick. Just Chatting, reactions, challenges, Fortnite, Clash of Clans, GTA VI, YouTube uploads, and the FDN community.",
    },
    a11y: {
      skipToContent: "Skip to main content",
      mainNav: "Main navigation",
      languageSwitcher: "Switch language",
      openMenu: "Open navigation menu",
      closeMenu: "Close navigation menu",
      mobileNavTitle: "Feeden",
      mobileNavDescription: "Primary navigation for Feeden.",
      officialSocials: "Feeden official social links",
      streamDeskTabs: "Feeden YouTube video categories",
      communityFilterTabs: "Filter community accounts by platform",
      splitModeSwitcher: "Switch between live stream and community Discord",
      morphModeSwitcher: "Toggle 3D model between Feeden streamer and FDN Yoda mode",
      closeDialog: "Close dialog",
      toastRegion: "Notifications",
      brandHome: "Feeden home",
      canvas3dLabel: "Interactive 3D Feeden sculpture morphing into the FDN Yoda mascot",
    },
    nav: {
      live: "Videos",
      stream: "Live",
      community: "Community",
      socials: "Socials",
      awards: "Awards",
      watchKick: "Watch on Kick",
    },
    status: {
      live: "Live",
      offline: "Offline",
      checking: "Checking",
      viewersSingular: "viewer",
      viewersPlural: "viewers",
      unknownTitle: "Kick Stream",
    },
    hero: {
      headline: "Tune in live, join the FDN.",
      standfirst:
        "Just Chatting, live reactions, challenges, and Fortnite, Clash of Clans, and GTA VI from Argentina. Everything Feeden across Kick, YouTube, and the community.",
      primaryCta: "Watch on Kick",
      liveLinePrefix: "Live now on Kick",
      scrollHint: "See latest uploads",
      logoAlt: "Feeden FDN official emblem",
      copiedLink: "Link copied",
      copiedDescription: "kick.com/feeden is ready to share.",
    },
    morphStage: {
      eyebrow: "YOUTUBE · @FEEDEN_",
      heading: "Latest on YouTube.",
      subheading:
        "Challenges, live reactions, and the best moments from stream, straight from the official channel.",
      cardHeader: "LATEST VIDEOS",
      modeStreamer: "Feeden",
      modeFdn: "FDN Mode",
      tabs: {
        all: "All",
        challenges: "Challenges",
        gaming: "Gaming",
        reactions: "Chat",
      },
      totalLabelLive: "LIVE ON KICK",
      totalLabelOffline: "YOUTUBE CHANNEL",
      offlineValue: "@Feeden_",
      lineItemsSuffix: "recent uploads",
      viewChannel: "Open channel",
      goToKick: "Go to Kick",
    },
    splitSlab: {
      eyebrow: "KICK & DISCORD",
      headingLive: "What happens when Feeden goes live.",
      headingCommunity: "The FDN hangs out on Discord.",
      tabLive: "Live on Kick",
      tabCommunity: "FDN Community",
      liveItems: [
        {
          id: "chatting",
          title: "Just Chatting & reactions",
          points: [
            "Unfiltered hangouts, stories, and daily banter with chat",
            "Live reactions to viral videos, trailers, and the weirdest TikToks sent by viewers",
            "Non-stop back-and-forth with the community all stream long",
          ],
        },
        {
          id: "gaming",
          title: "Fortnite, Clash of Clans & GTA VI",
          points: [
            "Fortnite matches and Clash of Clans sessions with chat",
            "Live GTA VI gameplay exploring everything with the FDN",
            "Custom lobbies and live challenges with subscribers",
          ],
        },
        {
          id: "challenges",
          title: "Challenges",
          points: [
            "Challenges like the 80-day PS5 and GTA VI run",
            "Live bets and twists decided by chat on the spot",
            "Top stream highlights land in YouTube uploads, shorts, and clips",
          ],
        },
      ],
      communityItems: [
        {
          id: "discord",
          title: "The FDN Discord",
          points: [
            "Get notified right away the second Feeden goes live on Kick",
            "Voice rooms, memes, gaming squads, and 24/7 chat",
            "Pitch challenge ideas and drop videos for live reactions",
          ],
        },
        {
          id: "fanpages",
          title: "Clips, shorts & fanpages",
          points: [
            "Daily clips and shorts on Instagram and TikTok made by fans",
            "All the best chat moments saved so you never miss them",
            "Run a Feeden clip or shorts page? Submit it below to get listed",
          ],
        },
        {
          id: "vibe",
          title: "Simple chat rules",
          points: [
            "Good vibes only, no spam or shady links",
            "Bring your best TikToks, memes, and ideas for stream",
            "Keep chat respectful so every broadcast stays fun",
          ],
        },
      ],
      communityCardEyebrow: "OFFICIAL DISCORD",
      communityCardTitle: "Drop into the FDN Discord.",
      communityCardBody:
        "Instant live pings when Feeden starts streaming, memes, games with chat, and channels to share videos, shorts, and clips.",
      communityCardCta: "Join Discord",
      communityCardMeta: "Open to the whole FDN community",
    },
    stage: {
      playerTitle: "Feeden live stream on Kick",
      skeletonLabel: "Loading Kick…",
      fallbackTitle: "Watch directly on Kick",
      fallbackBody:
        "If your browser blocks the player here, open the channel straight on Kick.",
      fallbackCta: "Open kick.com/feeden",
      loadPlayerCta: "Retry",
      openKick: "Open on Kick",
      copyChannel: "Copy link",
    },
    pillars: {
      eyebrow: "WHAT HAPPENS LIVE",
      heading: "Everything inside one stream.",
      items: [
        {
          id: "gaming",
          title: "Live gaming",
          description:
            "Fortnite sessions, Clash of Clans raids, and live GTA VI playthroughs with chat driving the pace.",
          cta: "Watch on Kick",
        },
        {
          id: "reactions",
          title: "Reactions & viral clips",
          description:
            "Trailers, weird TikToks sent by chat, and unfiltered live reactions every stream.",
          cta: "Watch on YouTube",
        },
        {
          id: "just-chatting",
          title: "Just Chatting & banter",
          description:
            "Unscripted hangouts, stories, and daily back-and-forth with the regulars who built the FDN community.",
          cta: "Go to live",
        },
        {
          id: "challenges",
          title: "Challenges",
          description:
            "Challenges like the 80-day PS5 and GTA VI run, live dares, and chat-powered events.",
          cta: "Watch on TikTok",
        },
        {
          id: "community-clips",
          title: "24/7 community clips",
          description:
            "An always-on Discord plus fanpages posting the best clips and shorts from every stream.",
          cta: "Explore community",
        },
      ],
    },
    community: {
      eyebrow: "FDN COMMUNITY",
      heading: "Fanpages & clip accounts.",
      description:
        "The Instagram, TikTok, and Discord pages built by fans around every stream.",
      submitCta: "Submit your page",
      badgeOfficial: "Official",
      badgeFan: "Fanpage",
      visitCta: "Visit",
      filters: {
        all: "All",
        instagram: "Instagram",
        tiktok: "TikTok",
        discord: "Discord",
      },
      emptyTitle: "No accounts listed in this category yet",
      emptyBody: "Run a Feeden clips or shorts page? Send your link and we will add it.",
      emptyCta: "Submit my page",
      dialog: {
        title: "Submit a community account",
        description:
          "If you run an FDN fanpage or clips and shorts channel, copy this template and share it via Discord or X to get listed here.",
        stepsTitle: "HOW TO GET LISTED",
        steps: [
          "Copy the template with your account name, platform, and profile link.",
          "Share it inside the official FDN Discord or message @Feeden_ on X.",
          "Once reviewed, your account is published in this section.",
        ],
        templateLabel: "SUBMISSION TEMPLATE",
        templateBody:
          "Account name:\nPlatform (Instagram / TikTok / YouTube / X):\nHandle (@user):\nProfile link:\nShort description:",
        copyTemplate: "Copy template",
        copiedTemplate: "Template copied",
        openDiscord: "Open Discord",
        openX: "Message @Feeden_",
        close: "Close",
      },
    },
    socialsSlab: {
      eyebrow: "OFFICIAL CHANNELS",
      heading: "Where to find Feeden.",
      lead:
        "Every official Feeden profile in one place so you never miss a stream, upload, or short.",
      cta: "Join Discord",
    },
    closing: {
      heading: "See you in the next stream.",
      cta: "Watch on Kick",
      emblemAlt: "Official FDN emblem",
    },
    footer: {
      rights: "Feeden (FDN). Official Kick community.",
      builtBy: "Built by kbtale",
    },
    awards: {
      eyebrow: "FDN AWARDS",
      loading: "Loading categories and nominees…",
      loadError: "Could not load the awards ballot right now.",
      retry: "Retry",
      backHome: "Back to home",
      totalVotersSingular: "person has voted",
      totalVotersPlural: "people already voted",
      hiddenResultsNote: "Candidate vote counts and percentages stay hidden until Feeden reveals winners live on stream.",
      signInWithKick: "Sign in with Kick",
      signedInAs: "Signed in as",
      logout: "Log out",
      votedProgress: "categories voted",
      votingClosedTitle: "Voting is currently closed",
      votingClosedBody: "Polls for this edition are closed. Tune in live on Kick for the winners reveal.",
      authNeededHint: "Sign in with your Kick account to cast one final vote per category and per network IP.",
      authErrorPrefix: "Kick sign-in did not complete:",
      authErrors: {
        cancelled: "authorization on Kick was cancelled.",
        invalid_state: "the login session expired. Please try again.",
        config: "Kick OAuth credentials are not configured yet on the server.",
        generic: "there was a problem verifying your Kick account. Please try again.",
      },
      categoryNavLabel: "FDN Awards categories",
      categoryVotesSingular: "vote in this category",
      categoryVotesPlural: "votes in this category",
      statusOpen: "Open",
      statusVoted: "Vote recorded",
      statusIpLocked: "Locked on this connection",
      statusClosed: "Closed",
      ipLockedNotice: "A vote has already been cast in this category from this IP address (limit 1 per IP per category).",
      votedNotice: "Final vote recorded. Votes cannot be changed.",
      selectCandidate: "Select",
      selectedCandidate: "Selected",
      confirmVote: "Confirm final vote",
      submittingVote: "Submitting vote…",
      cancelSelection: "Change before confirming",
      immutableWarning: "Once confirmed, your vote is final and cannot be changed.",
      yourVoteBadge: "Your vote",
      viewCandidateLink: "Open link",
      voteSuccessTitle: "Vote recorded",
      voteSuccessBody: "Your final vote has been saved.",
      voteErrorAccount: "Your Kick account has already voted in this category.",
      voteErrorIp: "A vote from this IP address was already recorded for this category.",
      voteErrorGeneric: "Could not save your vote. Please try again.",
      emptyTitle: "No active categories yet",
      emptyBody: "Once Feeden publishes categories in the sheet, they will appear here automatically.",
    },
  },
};
