<script lang="ts">
  import { onDestroy } from "svelte";
  import {
    createToaster,
    Toast,
    ToastDescription,
    ToastRegion,
    ToastTitle,
  } from "@ui-sdk/svelte/toast";
  import AwardsPage from "./lib/components/AwardsPage.svelte";
  import ClosingCta from "./lib/components/ClosingCta.svelte";
  import CommunityHub from "./lib/components/CommunityHub.svelte";
  import Footer from "./lib/components/Footer.svelte";
  import HeroAndMorphStage from "./lib/components/HeroAndMorphStage.svelte";
  import LiveAndVibeSlab from "./lib/components/LiveAndVibeSlab.svelte";
  import Navbar from "./lib/components/Navbar.svelte";
  import OfficialSocialsSlab from "./lib/components/OfficialSocialsSlab.svelte";
  import StreamPillars from "./lib/components/StreamPillars.svelte";
  import { KICK_URL } from "./lib/data/feeden";
  import { createI18nStore, setI18n } from "./lib/i18n/store.svelte";
  import {
    createUnknownStatus,
    fetchKickStatus,
    type KickStreamStatus,
  } from "./lib/utils/kickStatus";

  const i18n = setI18n(createI18nStore());
  const toaster = createToaster({ duration: 3200 });

  let status = $state<KickStreamStatus>(createUnknownStatus());
  let checking = $state(true);
  let pathname = $state(
    typeof window !== "undefined" ? window.location.pathname : "/",
  );

  const isAwardsRoute = $derived(
    pathname === "/awards" || pathname.startsWith("/awards/"),
  );

  onDestroy(() => {
    toaster.dismiss();
  });

  $effect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const onPopState = () => {
      pathname = window.location.pathname;
    };
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
    };
  });

  function navigate(targetPath: string) {
    if (typeof window === "undefined") {
      return;
    }
    const hashIndex = targetPath.indexOf("#");
    const nextPath = hashIndex >= 0 ? targetPath.slice(0, hashIndex) || "/" : targetPath;
    const hash = hashIndex >= 0 ? targetPath.slice(hashIndex + 1) : "";

    window.history.pushState({}, "", targetPath);
    pathname = nextPath;

    if (hash) {
      requestAnimationFrame(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: "smooth" });
      });
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }

  $effect(() => {
    let active = true;

    async function refreshStatus() {
      const next = await fetchKickStatus();
      if (!active) {
        return;
      }
      status = next;
      checking = false;
    }

    refreshStatus();
    const timer = setInterval(refreshStatus, 60_000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  });

  async function copyText(text: string, title: string, description?: string) {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      return;
    }
    toaster.success(title, description ? { description } : undefined);
  }

  function handleCopyChannel() {
    void copyText(
      KICK_URL,
      i18n.t.hero.copiedLink,
      i18n.t.hero.copiedDescription,
    );
  }

  function handleCopyTemplate(template: string) {
    void copyText(template, i18n.t.community.dialog.copiedTemplate);
  }

  function handleVoteSuccess(categoryTitle: string) {
    toaster.success(i18n.t.awards.voteSuccessTitle, {
      description: `${i18n.t.awards.voteSuccessBody} (${categoryTitle})`,
    });
  }

  function handleVoteError(message: string) {
    toaster.error(message);
  }
</script>

<a class="skip-link" href="#contenido-principal">{i18n.t.a11y.skipToContent}</a>

<Navbar {status} {checking} currentPath={pathname} onNavigate={navigate} />

<div class="fdn-sheet fdn-rails">
  <main id="contenido-principal">
    {#if isAwardsRoute}
      <AwardsPage
        onNavigateHome={() => navigate("/")}
        onVoteSuccess={handleVoteSuccess}
        onVoteError={handleVoteError}
      />
    {:else}
      <HeroAndMorphStage {status} />
      <LiveAndVibeSlab onCopyChannel={handleCopyChannel} />
      <StreamPillars />
      <CommunityHub onCopyTemplate={handleCopyTemplate} />
      <OfficialSocialsSlab />
      <ClosingCta />
    {/if}
  </main>
</div>

<Footer />

<ToastRegion {toaster} aria-label={i18n.t.a11y.toastRegion}>
  <Toast>
    <div class="min-w-0">
      <ToastTitle class="font-mono text-xs font-medium tracking-[0.04em] text-fdn-lime uppercase" />
      <ToastDescription class="mt-0.5 font-sans text-xs text-body-ink" />
    </div>
  </Toast>
</ToastRegion>
